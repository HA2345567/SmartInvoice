const fs=require('node:fs'),dotenv=require('dotenv'),{spawnSync}=require('node:child_process');
const env=dotenv.parse(fs.readFileSync('.env.local'));
for(const key of ['POLAR_ACCESS_TOKEN','POLAR_WEBHOOK_SECRET','POLAR_SOLO_PRODUCT_ID','POLAR_TEAM_PRODUCT_ID'])if(!env[key])throw new Error(`Missing ${key}`);
const values={POLAR_ACCESS_TOKEN:env.POLAR_ACCESS_TOKEN,POLAR_WEBHOOK_SECRET:env.POLAR_WEBHOOK_SECRET,POLAR_ENVIRONMENT:env.POLAR_ENVIRONMENT||'production',POLAR_SOLO_PRODUCT_ID:env.POLAR_SOLO_PRODUCT_ID,POLAR_TEAM_PRODUCT_ID:env.POLAR_TEAM_PRODUCT_ID,BILLING_ENFORCE_SUBSCRIPTIONS:'true'};
for(const [key,value] of Object.entries(values)){
 const result=spawnSync('rtk',['proxy','vercel','env','add',key,'--environment','preview,production','--force',key.includes('TOKEN')||key.includes('SECRET')?'--sensitive':'--no-sensitive','--scope','harsh-bhardwajs-projects-4d0346d1','--yes'],{input:value+'\n',encoding:'utf8',windowsHide:true});
 if(result.status!==0)throw new Error(`Could not configure ${key}; provider output withheld.`);
 console.log(`Configured ${key} for preview and production; value withheld.`);
}
