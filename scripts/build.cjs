// Preserve Next's cache and avoid replacing an in-use Windows Prisma engine
// when the generated client already matches the application's schema.
const fs = require('node:fs');
const path = require('node:path');
const {spawnSync} = require('node:child_process');
const root = path.resolve(__dirname, '..');
const schemaPath = path.join(root, 'prisma', 'schema.prisma');
const generatedPath = path.join(root, 'node_modules', '.prisma', 'client', 'schema.prisma');
const {normalizeSchema:normalize} = require('./build-schema.cjs');
const generated = fs.existsSync(path.join(root, 'node_modules', '.prisma', 'client', 'index.js')) && fs.existsSync(generatedPath) &&
  normalize(fs.readFileSync(schemaPath, 'utf8')) === normalize(fs.readFileSync(generatedPath, 'utf8'));
if (process.argv.includes('--check-client')) { console.log(JSON.stringify({clientMatchesSchema:generated})); process.exit(generated ? 0 : 1); }
function run(script, args) {
  const result = spawnSync(process.execPath, [script, ...args], {cwd:root, env:process.env, stdio:'inherit', windowsHide:true});
  if (result.error) { console.error(result.error.message); process.exit(1); }
  if (result.status !== 0) process.exit(result.status || 1);
}
if (!generated) {
  console.log('Generating Prisma client for the current schema...');
  run(require.resolve('prisma/build/index.js'), ['generate']);
} else {
  console.log('Prisma client matches schema; preserving the existing engine.');
}
run(require.resolve('next/dist/bin/next'), ['build']);
