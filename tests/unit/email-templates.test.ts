import {expect,it} from 'bun:test';
import {EMAIL_TEMPLATES,renderEmailTemplate} from '../../lib/email-templates';
it('renders every template with complete values and no HTML or unresolved placeholders',()=>{
 for(const name of Object.keys(EMAIL_TEMPLATES) as Array<keyof typeof EMAIL_TEMPLATES>){
  const source=EMAIL_TEMPLATES[name];const values:Record<string,string>={};
  for(const match of Array.from((source.subject+'\n'+source.body).matchAll(/\{\{([a-z_]+)\}\}/g)))values[match[1]]='Example';
  const rendered=renderEmailTemplate(name,values);
  expect(rendered.subject.length).toBeGreaterThan(0);expect(/\{\{|<html|<table|<a\s/i.test(rendered.text)).toBe(false);
 }
});
it('requires template values and prevents multiline subjects',()=>{
 expect(()=>renderEmailTemplate('welcome',{})).toThrow('Missing email value');
 expect(renderEmailTemplate('welcome',{name:'Harsh\nBhardwaj',workspace_url:'https://example.com'}).subject).not.toContain('\n');
});
