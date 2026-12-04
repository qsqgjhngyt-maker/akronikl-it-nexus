import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir, readFile, writeFile} from 'node:fs/promises';

const args = process.argv.slice(2);
const [mode, language] = args;
const check = mode === '--check';
const standalone = mode === '--standalone';
assert(args.length === 0 || (check && args.length === 1) ||
  (standalone && args.length === 2 && ['ru','en'].includes(language)),
  'Usage: node build-engineering-prototype.mjs [--check | --standalone ru|en]');
const source = new URL(standalone ? './' : '../courses/is-design-methods/documentation/m5-prototype/', import.meta.url);
const target = new URL(standalone ? '../' : '../courses/is-design-methods/preview/prototype/', import.meta.url);
const read = file => readFile(new URL(file, source), 'utf8');
const hash = value => "'sha256-" + createHash('sha256').update(value).digest('base64') + "'";
const escape = value => value.replace(/[&<>"']/g, char =>
  ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[char]));
const [template, style, app] = await Promise.all(['screen.html', 'screen.css', 'screen.js'].map(read));
assert(!/<\/script/i.test(app) && !/<\/style/i.test(style));
if (!check) await mkdir(target, {recursive:true});
for (const locale of standalone ? [language] : ['ru','en']) {
  const copy = JSON.parse(await read('copy.' + locale + '.json'));
  const script = 'const copy = ' + JSON.stringify(copy).replaceAll('<', '\\u003c') + ';\n' + app;
  const policy = "default-src 'none'; style-src " + hash(style) + '; script-src ' + hash(script) +
    "; base-uri 'none'; form-action 'none'; object-src 'none'";
  const raw = {style,script,policy,locale};
  const html = template.replace(/{{([a-zA-Z]+)}}/g, (_, key) => {
    if (Object.hasOwn(raw, key)) return raw[key];
    assert(typeof copy[key] === 'string' && copy[key].length > 0, 'Missing prototype text: ' + key);
    return escape(copy[key]);
  });
  const file = new URL('service-desk.' + locale + '.html', target);
  if (check) assert.equal(await readFile(file,'utf8'), html, 'Prototype output drift: ' + locale);
  else await writeFile(file, html);
}
console.log(check ? 'Verified standalone prototypes' : 'Prepared standalone prototypes');
