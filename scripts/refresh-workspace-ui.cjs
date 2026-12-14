const fs = require('fs');
const pages = ['clients', 'invoices', 'expenses', 'proposals', 'settings', 'reports', 'analytics', 'reminders', 'tax', 'time'];
for (const page of pages) {
  const path = `app/dashboard/${page}/page.tsx`;
  let source = fs.readFileSync(path, 'utf8');
  const title = source.indexOf('<h1');
  if (title < 0) continue;
  const root = source.lastIndexOf('return ', title);
  const opening = source.indexOf('className="', root);
  if (opening >= 0 && opening < title) {
    const start = opening + 11;
    const end = source.indexOf('"', start);
    let classes = source.slice(start, end).replace(/max-w-(?:5xl|7xl)/g, 'max-w-none');
    if (!classes.includes('workspace-page')) classes = `workspace-page ${classes}`;
    source = source.slice(0, start) + classes + source.slice(end);
  }
  source = source.replace(/textTransform: 'uppercase', letterSpacing: '1.4px'/g, "textTransform: 'none', letterSpacing: 'normal'");
  source = source.replace(/text-4xl font-bold text-white/g, 'text-[28px] font-semibold tracking-tight text-white');
  source = source.replace(/text-2xl sm:text-3xl font-bold text-white/g, 'text-[28px] font-semibold tracking-tight text-white');
  fs.writeFileSync(path, source);
  console.log(`Updated ${page}`);
}
const path = 'app/dashboard/projects/page.tsx';
let source = fs.readFileSync(path, 'utf8');
source = source.replace("import { WorkspacePageHeader } from '../components/WorkspacePageHeader';", '');
source = source.replace('<div className="divide-y divide-zinc-800/80">', '<div className={view === \'grid\' ? \'workspace-project-grid\' : \'divide-y divide-zinc-800/80\'}>');
fs.writeFileSync(path, source);
