// Configure deployment values without placing credentials in shell arguments or logs.
const fs = require('node:fs');
const {randomBytes} = require('node:crypto');
const {spawnSync} = require('node:child_process');
const dotenv = require('dotenv');
const filename = '.env.local';
let contents = fs.readFileSync(filename, 'utf8');
const local = dotenv.parse(contents);
function save(key, value) {
  const line = `${key}=${JSON.stringify(value)}`;
  const pattern = new RegExp(`^${key}=.*$`, 'm');
  contents = pattern.test(contents) ? contents.replace(pattern, () => line) : contents + '\n' + line + '\n';
  local[key] = value;
}
save('RESEND_FROM', 'SmartInvoice <hello@smartinvoice.dev>');
if (!local.CRON_SECRET) save('CRON_SECRET', randomBytes(32).toString('hex'));
fs.writeFileSync(filename, contents);
function run(args, value) {
  const result = spawnSync('rtk', ['proxy', ...args], {input:value+'\n',encoding:'utf8',windowsHide:true});
  if (result.error || result.status !== 0) {
    // Provider output could include a submitted value. Keep errors generic.
    throw new Error(`Configuration failed for ${args[0]} ${args[2] || ''}; exit ${result.status}.`);
  }
}
const scope = 'harsh-bhardwajs-projects-4d0346d1';
if (process.argv.includes('--hosting')) {
  if (!local.RESEND_API_KEY) throw new Error('Local Resend key is missing.');
  for (const environment of ['production', 'preview']) {
    const values = {
      RESEND_API_KEY:local.RESEND_API_KEY,
      RESEND_FROM:local.RESEND_FROM,
      CRON_SECRET:local.CRON_SECRET,
      CRM_OWNER_EMAILS:'curiousharsh03@gmail.com',
    };
    for (const [key,value] of Object.entries(values)) {
      run(['vercel','env','add',key,environment,'--sensitive','--scope',scope,'--yes'],value);
      console.log(`Configured ${key} for ${environment}.`);
    }
  }
  run(['vercel','env','update','NEXT_PUBLIC_APP_URL','--environment','production','--type','config','--scope',scope,'--yes'],'https://smartinvoice.dev');
  console.log('Configured production app URL.');
}
if (process.argv.includes('--github')) {
  run(['gh','secret','set','SMARTINVOICE_CRON_SECRET','--repo','HA2345567/SmartInvoice'],local.CRON_SECRET);
  console.log('Configured GitHub scheduler secret.');
}
console.log('Local verified sender and cron secret are configured. Credential values withheld.');
