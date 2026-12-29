// Read-only production snapshot, encrypted local backup, isolated restore verification.
const fs=require('node:fs');const path=require('node:path');const crypto=require('node:crypto');
const {spawn,spawnSync}=require('node:child_process');const {pipeline}=require('node:stream/promises');
require('dotenv').config({path:'.env.local'});const {Client}=require('pg');
const root=path.resolve(__dirname,'..'),dir=path.join(root,'.backups');fs.mkdirSync(dir,{recursive:true});
const stamp=new Date().toISOString().replace(/[:.]/g,'-'),name='smartinvoice-restore-'+crypto.randomBytes(5).toString('hex');
const dumpPath=path.join(dir,stamp+'.pgdump.aes'),manifestPath=dumpPath+'.json';
let key=process.env.DATABASE_BACKUP_KEY;
if(!key){key=crypto.randomBytes(32).toString('hex');fs.appendFileSync(path.join(root,'.env.local'),'\nDATABASE_BACKUP_KEY='+JSON.stringify(key)+'\n');}
if(!/^[a-f0-9]{64}$/i.test(key))throw new Error('DATABASE_BACKUP_KEY must contain 32 bytes as hex.');
const iv=crypto.randomBytes(12),started=Date.now();let source,local,container=false,snapshotOpen=false;
function run(args,env={}){const r=spawnSync('rtk',['proxy','docker',...args],{env:{...process.env,...env},encoding:'utf8',windowsHide:true,maxBuffer:1024*1024});if(r.status!==0)throw new Error('Docker '+args[0]+' failed; production database was not modified.');return r.stdout.trim();}
function child(args,env={}){const p=spawn('rtk',['proxy','docker',...args],{env:{...process.env,...env},windowsHide:true,stdio:['pipe','pipe','pipe']});let err='';p.stderr.on('data',data=>{err+=data.toString();});const done=new Promise((resolve,reject)=>{p.on('error',reject);p.on('exit',code=>code===0?resolve():reject(new Error('PostgreSQL operation failed: '+err.replace(/postgres(?:ql)?:\/\/\S+/g,'[connection withheld]').slice(-500))));});return {p,done};}
const quote=s=>'"'+s.replace(/"/g,'""')+'"';
async function inventory(client){const tables=(await client.query("SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename")).rows;const result=[];for(const {tablename} of tables){const rows=(await client.query(`SELECT to_jsonb(t)::text AS record FROM public.${quote(tablename)} t ORDER BY to_jsonb(t)::text`)).rows;const hash=crypto.createHash('sha256');for(const row of rows)hash.update(row.record+'\n');result.push({table:tablename,rows:rows.length,sha256:hash.digest('hex')});}return result;}
async function main(){try{
 const url=new URL(process.env.DATABASE_URL);url.hostname=url.hostname.replace('-pooler.','.');url.searchParams.set('sslmode','verify-full');
 source=new Client({connectionString:url.href,connectionTimeoutMillis:20000});await source.connect();
 const version=Number((await source.query('SHOW server_version_num')).rows[0].server_version_num),image='postgres:'+Math.floor(version/10000);console.log('Preparing matching PostgreSQL '+Math.floor(version/10000)+' recovery tools.');run(['pull',image]);
 await source.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');snapshotOpen=true;
 const snapshot=(await source.query('SELECT pg_export_snapshot() AS id')).rows[0].id;
 const expected=await inventory(source);
 const caPath=path.join(dir,'trusted-ca.pem');fs.writeFileSync(caPath,require('node:tls').rootCertificates.join('\n'));
 const pgEnv={PGHOST:url.hostname,PGPORT:url.port||'5432',PGDATABASE:decodeURIComponent(url.pathname.slice(1)),PGUSER:decodeURIComponent(url.username),PGPASSWORD:decodeURIComponent(url.password),PGSSLMODE:'verify-full',PGSSLROOTCERT:'/backup-ca.pem'};
 const dump=child(['run','--rm','--mount',`type=bind,source=${caPath},target=/backup-ca.pem,readonly`,...Object.keys(pgEnv).flatMap(k=>['--env',k]),image,'pg_dump','--format=custom','--no-owner','--no-acl','--schema=public','--snapshot='+snapshot],pgEnv);
 dump.p.stdin.end();const cipher=crypto.createCipheriv('aes-256-gcm',Buffer.from(key,'hex'),iv);
 await Promise.all([pipeline(dump.p.stdout,cipher,fs.createWriteStream(dumpPath,{mode:0o600})),dump.done]);
 await source.query('ROLLBACK');snapshotOpen=false;
 const manifest={format:'SmartInvoice PostgreSQL custom dump / AES-256-GCM',createdAt:new Date().toISOString(),sourceVersion:version,iv:iv.toString('hex'),tag:cipher.getAuthTag().toString('hex'),keyVariable:'DATABASE_BACKUP_KEY',tables:expected};fs.writeFileSync(manifestPath,JSON.stringify(manifest,null,2),{mode:0o600});
 const password=crypto.randomBytes(24).toString('hex');run(['run','--detach','--rm','--name',name,'--publish','127.0.0.1::5432','--env','POSTGRES_PASSWORD','--env','POSTGRES_DB=restore_check',image],{POSTGRES_PASSWORD:password});container=true;
 const port=Number(run(['port',name,'5432/tcp']).split(':').pop());
 for(let attempt=0;attempt<40;attempt++){const r=spawnSync('rtk',['proxy','docker','exec',name,'pg_isready','-h','127.0.0.1','-U','postgres'],{encoding:'utf8',windowsHide:true});if(r.status===0)break;if(attempt===39)throw new Error('Isolated restore database did not start');await new Promise(r=>setTimeout(r,500));}
 const restoreStarted=Date.now(),restore=child(['exec','--env','PGPASSWORD','-i',name,'pg_restore','--host=127.0.0.1','--username=postgres','--dbname=restore_check','--clean','--if-exists','--no-owner','--no-acl','--exit-on-error'],{PGPASSWORD:password});
 const decipher=crypto.createDecipheriv('aes-256-gcm',Buffer.from(key,'hex'),iv);decipher.setAuthTag(Buffer.from(manifest.tag,'hex'));
 await Promise.all([pipeline(fs.createReadStream(dumpPath),decipher,restore.p.stdin),restore.done]);
 local=new Client({host:'127.0.0.1',port,user:'postgres',password,database:'restore_check'});await local.connect();
 const actual=await inventory(local);if(JSON.stringify(actual)!==JSON.stringify(expected))throw new Error('Restored table counts/content hashes do not match the production snapshot.');
 const result={passed:true,checkedAt:new Date().toISOString(),tables:expected.length,rows:expected.reduce((n,t)=>n+t.rows,0),allTableHashesMatched:true,encryptedBackup:path.relative(root,dumpPath),backupBytes:fs.statSync(dumpPath).size,restoreSeconds:Math.round((Date.now()-restoreStarted)/100)/10,totalSeconds:Math.round((Date.now()-started)/100)/10,productionWrites:0,restoreTarget:'Disposable local PostgreSQL; loopback only',rpo:'Snapshot timestamp; recurring off-host backup policy still requires provider retention verification'};
 fs.mkdirSync(path.join(root,'artifacts/launch'),{recursive:true});fs.writeFileSync(path.join(root,'artifacts/launch/database-recovery.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result));
}finally{if(snapshotOpen&&source)await source.query('ROLLBACK').catch(()=>{});await local?.end().catch(()=>{});await source?.end().catch(()=>{});if(container)run(['stop',name]);}}
main().catch(error=>{console.error(error instanceof Error?error.message:'Recovery check failed');process.exitCode=1;});
