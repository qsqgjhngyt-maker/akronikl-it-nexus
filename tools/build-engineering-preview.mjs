import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ENGINEERING_PREVIEW_COURSE as courseId, ENGINEERING_PREVIEW_TOPICS as topics }
  from '../core/engineering-preview-access.mjs';

const root = new URL('../courses/is-architecture/', import.meta.url);
const output = new URL('preview/', root);
const locales = ['ru', 'en'];
const sha = value => createHash('sha256').update(value).digest('hex');
const canonicalText = text => text.replace(/\r\n/g, '\n');
const artifacts = {
  brief: 'workshop-case',
  template: 'artifacts/portfolio-template',
  example: 'artifacts/portfolio-example',
};
const args = process.argv.slice(2);
const rendering = args[0] === '--render';
const checking = args[0] === '--check';
assert(!args.length || checking && args.length === 1 || rendering && args.length === 4,
  'Usage: build-engineering-preview.mjs [--check | --render MERMAID_BUNDLE PLAYWRIGHT_MODULE CHROME]');
const diagrams = new Map();

function inline(text, source, locale) {
  const tokens = [];
  let cursor = 0;
  for (const match of text.matchAll(/`([^`]+)`|\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)]+)\)/g)) {
    if (match.index > cursor) tokens.push({ text: text.slice(cursor, match.index) });
    if (match[1]) tokens.push({ kind: 'code', text: match[1] });
    else if (match[2]) tokens.push({ kind: 'strong', text: match[2] });
    else {
      const target = path.posix.normalize(path.posix.join(path.posix.dirname(source), match[4]));
      const asset = Object.keys(artifacts).find(id => target === artifacts[id] + '.' + locale + '.md');
      const lesson = topics.find(id => target === 'lessons/' + id.split('.').at(-1) + '.' + locale + '.md');
      assert(lesson || asset || target === 'README.md', 'Unrecognized lesson link in ' + source + ': ' + target);
      tokens.push({ kind: 'link', text: match[3], ...(lesson ? { lesson } : asset ? { asset } : { outline: true }) });
    }
    cursor = match.index + match[0].length;
  }
  if (cursor < text.length) tokens.push({ text: text.slice(cursor) });
  return tokens;
}

function parseBlocks(lines, source, locale, edition) {
  const blocks = [];
  const tokens = line => inline(line, source, locale);
  const rows = () => lines.shift().trim().slice(1, -1).split('|').map(cell => tokens(cell.trim()));
  const listLead = /^(\d+\.|-)\s+(.+)$/;
  const special = line => /^#{2,3} |^```|^\||^<details>$/.test(line) || listLead.test(line);
  while (lines.length) {
    const line = lines.shift().trim();
    if (!line) continue;
    if (line === '<details>') {
      while (lines[0]?.trim() === '') lines.shift();
      const summary = /^<summary>(.+)<\/summary>$/.exec(lines.shift()?.trim() ?? '');
      const close = lines.indexOf('</details>');
      assert(summary && close >= 0, 'Disclosure is incomplete: ' + source);
      const inner = lines.splice(0, close);
      lines.shift();
      blocks.push({ type: 'details', summary: tokens(summary[1]), blocks: parseBlocks(inner, source, locale, edition) });
    } else if (line === '```mermaid') {
      const close = lines.indexOf('```');
      assert(close >= 0, 'Diagram is incomplete: ' + source);
      const model = lines.splice(0, close).join('\n');
      lines.shift();
      assert(edition && !diagrams.has(edition), 'Expected one diagram for ' + source);
      diagrams.set(edition, model);
      blocks.push({ type: 'diagram', id: edition });
    } else if (line.startsWith('|')) {
      const header = line.slice(1, -1).split('|').map(cell => tokens(cell.trim()));
      assert(/^\|(?:\s*:?-+:?\s*\|)+$/.test(lines.shift()?.trim() ?? ''), 'Table header is incomplete: ' + source);
      const data = [];
      while (lines[0]?.startsWith('|')) data.push(rows());
      assert(data.every(row => row.length === header.length), 'Table has uneven columns: ' + source);
      blocks.push({ type: 'table', header, rows: data });
    } else if (/^#{2,3} /.test(line)) {
      const split = line.indexOf(' ');
      blocks.push({ type: 'heading', level: split, text: tokens(line.slice(split + 1)) });
    } else if (listLead.test(line)) {
      const [, marker, lead] = listLead.exec(line);
      const ordered = marker !== '-';
      const items = [tokens(lead)];
      while (lines.length) {
        const next = listLead.exec(lines[0]);
        if (!next || (next[1] !== '-') !== ordered) break;
        lines.shift();
        items.push(tokens(next[2]));
      }
      blocks.push({ type: 'list', ordered, items });
    } else {
      assert(!line.startsWith('<') && !line.startsWith('```'), 'Unsupported structural markup in ' + source);
      let paragraph = line;
      while (lines[0]?.trim() && !special(lines[0]) && !lines[0].startsWith('<')) {
        paragraph += ' ' + lines.shift().trim();
      }
      blocks.push({ type: 'paragraph', text: tokens(paragraph) });
    }
  }
  return blocks;
}

function stageBounds(lines, locale) {
  const words = locale === 'ru'
    ? ['## Самопроверка', '## Практика для портфолио', '## Лабораторная работа']
    : ['## Self-check', '## Portfolio practice', '## Lab'];
  const selfcheck = lines.indexOf(words[0]);
  const practice = lines.findIndex(line => line === words[1] || line === words[2]);
  assert(selfcheck > 0 && practice > selfcheck, 'Lesson stages are missing');
  return { selfcheck, practice, lab: lines[practice] === words[2] };
}

async function save(file, value) {
  const url = new URL(file, output);
  const bytes = JSON.stringify(value, null, 2) + '\n';
  if (checking) assert.equal(canonicalText(await readFile(url, 'utf8')), bytes, 'Preview content drift: ' + file);
  else {
    await mkdir(new URL('./', url), { recursive: true });
    await writeFile(url, bytes);
  }
}

const curriculum = JSON.parse(await readFile(new URL('curriculum.json', root), 'utf8'));
const module = curriculum.modules.find(item => item.id === courseId + '.m1');
assert.deepEqual(module.topics.map(item => item.id), topics);
for (const topic of module.topics) for (const locale of locales) {
  const edition = topic.id.split('.').at(-1) + '.' + locale;
  const file = 'lessons/' + edition + '.md';
  const markdown = canonicalText(await readFile(new URL(file, root), 'utf8'));
  const lines = markdown.trim().split('\n');
  assert.equal(lines.shift(), '# ' + topic.title[locale], file);
  const { selfcheck, practice, lab } = stageBounds(lines, locale);
  const blocks = section => parseBlocks(section, file, locale, edition);
  await save('lessons/' + edition + '.json', {
    schemaVersion: 1, courseId, lessonId: topic.id, locale, title: topic.title[locale],
    sourceSha256: sha(markdown), lab, stages: {
      explanation: blocks(lines.slice(0, selfcheck)),
      selfcheck: blocks(lines.slice(selfcheck + 1, practice)),
      practice: blocks(lines.slice(practice + 1)),
    },
  });
}
for (const [id, stem] of Object.entries(artifacts)) for (const locale of locales) {
  const file = stem + '.' + locale + '.md';
  const markdown = canonicalText(await readFile(new URL(file, root), 'utf8'));
  const lines = markdown.trim().split('\n');
  const title = lines.shift();
  assert(title.startsWith('# '), file);
  await save('artifacts/' + id + '.' + locale + '.json', {
    schemaVersion: 1, id, locale, title: title.slice(2), sourceSha256: sha(markdown),
    blocks: parseBlocks(lines, file, locale), ...(id === 'template' ? { markdown } : {}),
  });
}

async function renderDiagrams([bundle, playwright, chrome]) {
  const { chromium } = await import(pathToFileURL(path.resolve(playwright)));
  const browser = await chromium.launch({ headless: true, executablePath: chrome,
    args: ['--disable-background-networking', '--disable-sync', '--disable-component-update'] });
  try {
    const page = await browser.newPage();
    await page.route('**/*', route => route.abort());
    await page.setContent('<!doctype html><html lang="ru"><body></body></html>');
    await page.addScriptTag({ path: bundle });
    return await page.evaluate(async input => {
      const files = {};
      for (const [theme, name] of [['default','day'], ['dark','night']]) {
        mermaid.initialize({ startOnLoad: false, securityLevel: 'strict', deterministicIds: true,
          theme, htmlLabels: false, flowchart: { htmlLabels: false } });
        for (const [id, model] of input) {
          const { svg } = await mermaid.render('diagram-' + id.replaceAll('.', '-') + '-' + name, model);
          files[id + '.' + name] = svg;
        }
      }
      return files;
    }, [...diagrams]);
  } finally {
    await browser.close();
  }
}

function validateSvg(svg, id) {
  assert(/^<svg\b/.test(svg) && svg.includes('viewBox=') &&
    !/<(?:script|foreignObject)\b|\son[a-z]+=|\b(?:href|xlink:href)\s*=\s*["'](?!#)|@import/i.test(svg),
  'Unsafe diagram: ' + id);
}

assert.equal(diagrams.size, 6);
const rendered = rendering ? await renderDiagrams(args.slice(1)) : null;
const index = {};
for (const [id, model] of diagrams) {
  const record = { sourceSha256: sha(model) };
  for (const theme of ['day', 'night']) {
    const file = new URL('diagrams/' + id + '.' + theme + '.svg', output);
    const svg = rendered ? rendered[id + '.' + theme] : canonicalText(await readFile(file, 'utf8'));
    validateSvg(svg, id);
    record[theme] = sha(svg);
    if (rendered) {
      await mkdir(new URL('./', file), { recursive: true });
      await writeFile(file, svg);
    }
  }
  index[id] = record;
}
if (!rendered) {
  const previous = JSON.parse(await readFile(new URL('diagrams.json', output), 'utf8'));
  assert.deepEqual(index, previous, 'Diagram drift: render diagrams from current author sources');
}
await save('diagrams.json', index);
console.log(JSON.stringify({ status: checking ? 'PREVIEW_GENERATION_CHECKED' : 'PREVIEW_GENERATED',
  lessons: topics.length * locales.length, artifacts: Object.keys(artifacts).length * locales.length,
  diagrams: diagrams.size * 2 }));
