import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {ENGINEERING_PREVIEW_COURSE, engineeringPreviewModules} from '../core/engineering-preview-access.mjs';

const [workArgument, playwrightArgument, chrome, python, courseId = ENGINEERING_PREVIEW_COURSE, selectedModule] = process.argv.slice(2);
assert(workArgument && playwrightArgument && chrome && python && engineeringPreviewModules(courseId),
  'Usage: build-engineering-documents.mjs WORK_DIR PLAYWRIGHT_MODULE CHROME PYTHON [COURSE [MODULE]]');
const work = path.resolve(workArgument);
const root = fileURLToPath(new URL('../courses/' + courseId + '/', import.meta.url));
const out = path.join(root, 'preview', 'documents');
const parse = async file => JSON.parse(await readFile(file, 'utf8'));
const hash = content => createHash('sha256').update(content).digest('hex');
const esc = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[char]));
const read = file => readFile(path.join(root, file));
const {modules} = await parse(path.join(root, 'curriculum.json'));
const selected = selectedModule ? modules.filter(module => module.id === courseId + '.' + selectedModule) : modules;
assert(selected.length, 'Unknown module: ' + selectedModule);
const diagramIndex = await parse(path.join(root, 'preview', 'diagrams.json'));
const topics = new Set(modules.flatMap(module => module.topics.map(topic => topic.id.split('.').at(-1))));
const {chromium} = await import(pathToFileURL(path.resolve(playwrightArgument)));
await mkdir(work, {recursive:true});
await mkdir(out, {recursive:true});

const layout = `
@page { size: A4; margin: 20mm 21mm 19mm; }
* { box-sizing: border-box; }
body { margin: 0; color: #1c2937; font: 11pt/1.38 "Segoe UI", sans-serif; }
main section + section { break-before: page; }
.kicker { margin: 0 0 3mm; font-size: 9pt; font-weight: 650; color: #22665e; }
h1, h2 { margin: 0 0 3.5mm; line-height: 1.12; color: #132d44; break-after: avoid; }
h1 { font-size: 24pt; } h2 { font-size: 18pt; }
.subtitle { color: #455b70; margin-bottom: 9mm; }
p { margin: 0 0 3mm; }
table { border-collapse: collapse; table-layout: fixed; width: 100%; margin: 3mm 0 4mm; font-size: 9.5pt; }
thead { display: table-header-group; }
th, td { text-align: start; vertical-align: top; border: .25mm solid #cbd8e2; padding: 2mm 2.4mm; overflow-wrap: break-word; }
th { background: #1d3b55; color: #fff; font-weight: 650; }
tr { break-inside: avoid; } tbody tr:nth-child(even) { background: #f1f6fa; }
figure { margin: 4mm 0; break-inside: avoid; }
figure img { display: block; margin-inline: auto; max-width: 100%; max-height: 83mm; }
figcaption { text-align: center; color: #435a6c; font-size: 9pt; margin-top: 1.8mm; }
.cover { padding-top: 13mm; }
.cover ol { margin: 0; padding: 0; list-style: none; }
.cover li { display: flex; justify-content: space-between; gap: 6mm; padding: 2.3mm 0; border-bottom: .2mm solid #dce6ee; }
.cover a { color: #1d475e; text-decoration: none; }
.identifier { white-space: nowrap; }
`;

function tableWidths(block) {
  const weights = block.headers.map((header, index) => {
    const mean = [header, ...block.rows.map(row => row[index])].reduce((length, cell) => length + cell.length, 0) / (block.rows.length + 1);
    return Math.max(8, Math.min(75, mean)) ** .65;
  });
  const floor = Math.min(20, 65 / weights.length);
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  return weights.map(weight => floor + (100 - floor * weights.length) * weight / total);
}

function html(document, locale, badge) {
  const contents = locale === 'ru' ? 'Содержание' : 'Contents';
  const cover = document.pages.length >= 4;
  const title = `<p class="kicker">${esc(badge)}</p><h1>${esc(document.title)}</h1><p class="subtitle">${esc(document.subtitle)}</p>`;
  const header = cover ? `<section class="cover">${title}<h2>${contents}</h2><ol>${document.pages.map((item, index) =>
    `<li><a href="#section-${index + 1}">${index + 1}. ${esc(item.title)}</a><span>${index + 2}</span></li>`).join('')}</ol></section>` : '';
  let figureNumber = 0;
  const cell = value => document.preserveIds ? esc(value).replace(/\b(?:UX|S|AC|CR)-\d{2}(?:[–/]\d{2})?/gu,
    '<span class="identifier">$&</span>') : esc(value);
  const body = document.pages.map((item, index) => `<section id="section-${index + 1}">${!cover && index === 0 ? title : ''}` +
    `<h2>${index + 1}. ${esc(item.title)}</h2>` + item.blocks.map(block => {
      if (block.type === 'p') return `<p>${esc(block.text)}</p>`;
      if (block.type === 'table') return `<table><colgroup>${block.widths.map(width => `<col style="width:${width}%">`).join('')}</colgroup><thead><tr>${block.headers.map(value => `<th scope="col">${esc(value)}</th>`).join('')}</tr></thead>` +
        `<tbody>${block.rows.map(row => `<tr>${row.map(value => `<td>${cell(value)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
      return `<figure><img src="${block.dataURI}" style="max-height:${block.heightMm}mm" alt="${esc(block.caption)}"><figcaption>${locale === 'ru' ? 'Рисунок' : 'Figure'} ${++figureNumber}. ${esc(block.caption)}</figcaption></figure>`;
    }).join('') + '</section>').join('');
  return `<!doctype html><html lang="${locale}"><head><meta charset="utf-8"><title>${esc(document.title)}</title>` +
    `<style>${layout}</style></head><body><main>${header}${body}</main></body></html>`;
}

const browser = await chromium.launch({headless:true, executablePath:chrome,
  args:['--disable-background-networking','--disable-sync','--disable-component-update']});
const pages = await browser.newContext({deviceScaleFactor:3});
await pages.route(/^https?:/, route => route.abort());
const print = await pages.newPage();
const raster = await pages.newPage();
const rendered = new Map();
const formats = ['template.docx', 'example.docx', 'example.pdf'];
const archiveFormats = ['starter.zip', 'sources.zip'];
const matrixNames = ['register', 'traceability', 'acceptance'];
const modelMatrices = ['data-dictionary', 'constraints', 'crud', 'traceability'];
const prototypeMatrices = ['traceability', 'tool-matrix', 'verification'];
const capstoneMatrices = ['traceability', 'verification', 'changes'];
const foundationsMatrixPages = {
  m2:{backlog:1, iteration:3, risks:4, traceability:5, changes:6},
  m3:{traceability:5, checks:6},
  m4:{plan:1, traceability:2, defects:3, review:4, checks:5, changes:6, debt:7, acceptance:8},
  m5:{plan:1, acceptance:2, releases:4, compatibility:6, incident:9, limits:13, checks:14},
  m6:{plan:1, traceability:3, verification:6, defects:7, changes:8, variants:10, acceptance:11},
};
const defenseFormats = ['defense.pptx', 'defense.pdf', 'defense-template.pptx'];
const figureHeightMm = {'data-relationships':134, 'technical-assignment':145, 'quality-acceptance':112, 'requirements-change-control':128,
  'conceptual-data-model':110, 'logical-data-model':134, 'physical-data-model':138, 'data-model-verification':120,
  'requirements-ui':115, 'prototype-fidelity':115, 'design-toolkit':125, 'prototype-validation':133,
  'testing-strategy':70, 'release-preparation':75, 'deployment-and-update':75,
    'operations-and-diagnosis':75, 'recovery-and-rollback':75,
    'capstone-planning':75, 'capstone-implementation':75, 'capstone-quality-release':75, 'capstone-defense':75};

function documentEditions(module, locale) {
  const id = module.id.split('.').at(-1);
  const specification = courseId === 'is-design-methods' && id === 'm3';
  const modeling = courseId === 'is-design-methods' && id === 'm4';
  const prototype = courseId === 'is-design-methods' && id === 'm5';
  const capstone = courseId === 'is-design-methods' && id === 'm6';
  const defense = id === 'm6' && ['is-design-methods', 'se-foundations'].includes(courseId);
  const matrixPages = courseId === 'se-foundations' ? foundationsMatrixPages[id] : undefined;
  const main = {name:id + '.' + locale, formats:[...formats, ...archiveFormats, ...(defense ? defenseFormats : [])],
    matrices:matrixPages ? Object.keys(matrixPages) : specification ? matrixNames : modeling ? modelMatrices : prototype ? prototypeMatrices : capstone ? capstoneMatrices : [],
    matrixPages,
    matrixPageOffset:modeling ? 4 : prototype || capstone ? 6 : 0};
  return specification ? ['tz','srs'].map(part => ({name:`m3-${part}.${locale}`, formats, matrices:[]}))
    .concat(main) : [main];
}

const csvCell = value => '"' + (/^[=+@-]/.test(value) ? "'" : '') + value.replaceAll('"', '""') + '"';

async function capturePrototype(block, locale) {
  assert(courseId === 'is-design-methods' && ['desktop','mobile'].includes(block.view) && block.caption);
  const mobile = block.view === 'mobile';
  const prototype = await read('preview/prototype/service-desk.' + locale + '.html');
  const page = await pages.newPage();
  try {
    await page.setViewportSize(mobile ? {width:390,height:780} : {width:1040,height:730});
    await page.setContent(prototype.toString('utf8'));
    await page.locator('#registration button[type=submit]').click();
    await page.locator('#registered-number').waitFor({timeout:5000});
    assert.equal(await page.locator('#registered-number').textContent(), 'R-101');
    if (mobile) {
      await page.locator('#go-to-record').click();
      await page.locator('#request-card').waitFor();
      assert.equal(await page.locator('#record-notification').textContent(), 'PENDING');
      await page.evaluate(() => {
        document.activeElement?.blur?.();
        window.scrollTo(0,0);
      });
    }
    block.png = path.join(work, 'prototype-' + block.view + '.' + locale + '.png');
    const image = await page.locator('main').screenshot({path:block.png,animations:'disabled'});
    block.dataURI = 'data:image/png;base64,' + image.toString('base64');
    block.heightMm = mobile ? 170 : 144;
  } finally {
    await page.close();
  }
}

async function prepare(document, locale) {
  assert(document.title && document.subtitle && document.pages?.length, 'Missing document fields');
  const figures = [];
  for (const section of document.pages) {
    assert(section.title && section.blocks?.length, 'Empty document section: ' + document.title);
    for (const block of section.blocks) {
      if (block.type === 'p') assert(typeof block.text === 'string' && block.text.trim(), document.title);
      else if (block.type === 'table') {
        assert(block.headers?.length && block.rows?.length && block.rows.every(row =>
          Array.isArray(row) && row.length === block.headers.length && row.every(cell => typeof cell === 'string')), document.title);
        block.widths = tableWidths(block);
      }
      else if (block.type === 'prototype') await capturePrototype(block, locale);
      else {
        assert(block.type === 'figure' && topics.has(block.topic) && block.caption, document.title);
        assert(block.diagram === undefined || Number.isInteger(block.diagram) && block.diagram >= 2, document.title);
        const id = block.topic + '.' + locale + (block.diagram ? '.' + block.diagram : '');
        assert(diagramIndex[id], 'Diagram missing: ' + id);
        const file = 'preview/diagrams/' + id + '.day.svg';
        const svg = await read(file);
        assert.equal(hash(svg.toString().replace(/\r\n/g, '\n')), diagramIndex[id].day, 'Diagram drift: ' + id);
        block.heightMm = figureHeightMm[block.topic] ?? 83;
        block.dataURI = 'data:image/svg+xml;base64,' + svg.toString('base64');
        if (!rendered.has(id)) {
          const png = path.join(work, id + '.png');
          await raster.setContent(`<style>body{margin:0}img{display:block;max-width:168mm;max-height:${block.heightMm}mm}</style><img src="${block.dataURI}">`);
          const image = raster.locator('img');
          await image.evaluate(element => element.decode());
          await image.screenshot({path:png});
          rendered.set(id, png);
        }
        block.png = rendered.get(id);
        const lesson = await parse(path.join(root, 'preview', 'lessons', block.topic + '.' + locale + '.json'));
        const diagram = Object.values(lesson.stages).flat().find(item => item.type === 'diagram' && item.id === id);
        assert.equal(typeof diagram?.source, 'string', id);
        assert.equal(hash(diagram.source), diagramIndex[id].sourceSha256, 'Diagram source drift: ' + id);
        figures.push({id, file, model:diagram.source, format:diagram.sourceFormat ?? 'mmd'});
      }
    }
  }
  return figures;
}

try {
  for (const locale of ['ru', 'en']) for (const {name, matrices, matrixPageOffset = 0, matrixPages} of selected.flatMap(module => documentEditions(module, locale))) {
    const source = 'documentation/' + name + '.json';
    const canonical = await read(source);
    const raw = JSON.parse(canonical);
    const {template, ...example} = raw;
    if (courseId === 'is-design-methods' && /^m[56]\./.test(name) || matrixPages) {
      example.preserveIds = true;
      template.preserveIds = true;
    }
    const figures = await prepare(example, locale);
    await prepare(template, locale);
    for (const [index, matrix] of matrices.entries()) {
      const block = example.pages[matrixPages?.[matrix] ?? matrixPageOffset + index]?.blocks[1];
      assert(block?.type === 'table', 'Matrix source missing: ' + matrix);
      const content = [block.headers, ...block.rows].map(row => row.map(csvCell).join(',')).join('\r\n');
      await writeFile(path.join(out, name + '-' + matrix + '.csv'), '\ufeff' + content + '\r\n');
      if (matrixPages) {
        const empty = [block.headers, block.headers.map(() => '')].map(row => row.map(csvCell).join(',')).join('\r\n');
        await writeFile(path.join(out, name + '-' + matrix + '-template.csv'), '\ufeff' + empty + '\r\n');
      }
    }
    const records = [];
    for (const [kind, document] of [['template', template], ['example', example]]) {
      const stem = name + '-' + kind;
      const badge = 'NEXUS SERVICE DESK  /  ' + name.slice(0, 2).toUpperCase() + '  /  ' +
        (kind === 'template' ? (locale === 'ru' ? 'ШАБЛОН' : 'TEMPLATE') : (locale === 'ru' ? 'ЭТАЛОН' : 'WORKED EXAMPLE')) + '  /  1.0';
      await print.setContent(html(document, locale, badge));
      await print.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map(image => image.decode())); });
      await print.pdf({path:path.join(kind === 'template' ? work : out, stem + '.pdf'), printBackground:true,
        preferCSSPageSize:true, displayHeaderFooter:true, tagged:true, outline:true, headerTemplate:'<span></span>',
        footerTemplate:'<div style="width:100%;padding:0 21mm;color:#435a6c;font-size:9px;display:flex;justify-content:space-between"><span>Nexus Academy</span><span class="pageNumber"></span></div>'});
      records.push({kind, badge, document});
    }
    const record = path.join(work, name + '.json');
    await writeFile(record, JSON.stringify({locale, name, source, sourceSha256:hash(canonical), figures, records, matrices}));
    execFileSync(python, [fileURLToPath(new URL('./build-engineering-word.py', import.meta.url)), record, root, out], {stdio:'inherit'});
  }
} finally {
  await browser.close();
}

const files = [];
for (const locale of ['ru', 'en']) for (const {name:edition, formats, matrices, matrixPages} of modules.flatMap(module => documentEditions(module, locale))) {
  const sourceSha256 = hash(await read('documentation/' + edition + '.json'));
  const blankTables = matrixPages ? matrices.map(name => name + '-template.csv') : [];
  for (const format of [...formats, ...matrices.map(name => name + '.csv'), ...blankTables]) {
    const file = edition + '-' + format;
    const bytes = await readFile(path.join(out, file));
    const authoredSha = defenseFormats.includes(format) ?
      hash(await read('documentation/capstone-defense.' + locale + '.json')) : sourceSha256;
    files.push({file, sourceSha256:authoredSha, bytes:bytes.length, sha256:hash(bytes)});
  }
}
await writeFile(path.join(out, 'index.json'), JSON.stringify({schemaVersion:1, files}, null, 2) + '\n');
console.log('Prepared ' + files.length + ' engineering documents and source archives');
