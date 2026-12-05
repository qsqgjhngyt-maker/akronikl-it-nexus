import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import vm from 'node:vm';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const [playwright, chrome, python] = process.argv.slice(2);
assert(playwright && chrome && python,
  'Usage: node tools/render-tools-m6-documents.mjs <playwright/index.mjs> <chromium> <python>');

const course = 'courses/se-tools';
const output = course + '/preview/documents';
const locales = ['ru', 'en'];
const source = await readFile('tools/build-engineering-documents.mjs', 'utf8');
const esc = value => String(value).replace(/[&<>"']/g,
  char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const render = vm.runInNewContext(
  source.slice(source.indexOf('const layout ='), source.indexOf('const browser =')) + '\nhtml',
  { esc },
);

function csv(rows) {
  const quote = cell => '"' + cell.replaceAll('"', '""') + '"';
  return '\uFEFF' + rows.map(row => row.map(quote).join(',')).join('\r\n') + '\r\n';
}

const { chromium } = await import(pathToFileURL(path.resolve(playwright)));
const browser = await chromium.launch({
  executablePath: chrome,
  args: ['--disable-background-networking', '--disable-sync', '--disable-component-update'],
});
try {
  const page = await browser.newPage();
  await page.route(/^https?:/, route => route.abort());
  for (const locale of locales) {
    const { template, verification, ...example } = JSON.parse(
      await readFile(course + '/documentation/m6.' + locale + '.json', 'utf8'),
    );
    const label = locale === 'ru' ? 'ЗАПОЛНЕННЫЙ ПРИМЕР' : 'WORKED EXAMPLE';
    await page.setContent(render(example, locale, 'NEXUS ACADEMY  /  M6  /  ' + label));
    await page.evaluate(() => document.fonts.ready);
    await page.pdf({
      path: output + '/m6.' + locale + '-example.pdf',
      preferCSSPageSize: true,
      printBackground: true,
      displayHeaderFooter: true,
      tagged: true,
      outline: true,
      headerTemplate: '<span></span>',
      footerTemplate: '<div style="width:100%;padding:0 21mm;color:#435a6c;font-size:9px;display:flex;justify-content:space-between"><span>Nexus Academy</span><span class="pageNumber"></span></div>',
    });

    const { headers, rows } = verification;
    assert(rows.every(row => row.length === headers.length && row.every(cell => typeof cell === 'string')));
    assert.equal(new Set(rows.map(row => row[0])).size, rows.length);
    const authorRows = [headers, ...rows];
    const templateRows = [headers, ...rows.map(row => [...row.slice(0, 5), '', '', ''])];
    await writeFile(output + '/m6.' + locale + '-verification.csv', csv(authorRows), 'utf8');
    await writeFile(output + '/m6.' + locale + '-verification-template.csv', csv(templateRows), 'utf8');
  }
} finally {
  await browser.close();
}

const wordBuilder = [
  'import json, runpy',
  'from pathlib import Path',
  "build_word = runpy.run_path('tools/build-engineering-word.py')['build_word']",
  "course = Path('courses/se-tools')",
  "for locale in ('ru', 'en'):",
  "    source = course / 'documentation' / f'm6.{locale}.json'",
  "    example = json.loads(source.read_text(encoding='utf-8'))",
  "    template = example.pop('template')",
  "    example.pop('verification')",
  "    labels = ('ШАБЛОН', 'ЗАПОЛНЕННЫЙ ПРИМЕР') if locale == 'ru' else ('TEMPLATE', 'WORKED EXAMPLE')",
  "    for (kind, edition), label in zip((('template', template), ('example', example)), labels):",
  "        output = course / 'preview' / 'documents' / f'm6.{locale}-{kind}.docx'",
  "        build_word(edition, 'NEXUS ACADEMY  /  M6  /  ' + label, locale, output)",
].join('\n');
const result = spawnSync(python, ['-X', 'utf8', '-B', '-c', wordBuilder], { stdio: 'inherit' });
if (result.error) throw result.error;
if (result.status !== 0) process.exit(result.status ?? 1);
