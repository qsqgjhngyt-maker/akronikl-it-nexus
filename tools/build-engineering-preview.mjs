import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { renderC4Er } from './engineering-visual-c4-er.mjs';
import { editorialDiagram } from './engineering-visual-editorial.mjs';
import { renderQ1 } from './engineering-visual-q1.mjs';
import { renderWorkshop, workshopIllustration } from './engineering-workshop-illustration.mjs';
import { designBpmn } from './design-methods-bpmn.mjs';
import { prototypeWireframe } from './prototype-wireframe.mjs';
import { ENGINEERING_PREVIEW_COURSE, DESIGN_METHODS_PREVIEW_COURSE, FOUNDATIONS_PREVIEW_COURSE, TOOLS_PREVIEW_COURSE, GIT_PREVIEW_COURSE, engineeringPreviewModules, engineeringPrototypeFile }
  from '../core/engineering-preview-access.mjs';

const args = process.argv.slice(2);
const courseId = args[0] === '--course' ? args.splice(0, 2)[1] : ENGINEERING_PREVIEW_COURSE;
const modules = engineeringPreviewModules(courseId);
assert(modules, 'Unknown engineering preview course: ' + courseId);
const topics = modules.flatMap(module => module.topics);
const root = new URL('../courses/' + courseId + '/', import.meta.url);
const output = new URL('preview/', root);
const locales = ['ru', 'en'];
const sha = value => createHash('sha256').update(value).digest('hex');
const canonicalText = text => text.replace(/\r\n/g, '\n');
const starterArtifacts = ['workshop-case', 'portfolio-template', 'portfolio-example'];
const artifactSets = courseId === ENGINEERING_PREVIEW_COURSE ? [
  starterArtifacts,
  ['workshop-structure-case', 'structure-lab-template', 'structure-lab-example'],
  ['workshop-interface-case', 'interface-lab-template', 'interface-lab-example'],
  ['workshop-state-case', 'data-lab-template', 'data-lab-example'],
  ['workshop-quality-case', 'quality-lab-template', 'quality-lab-example'],
  ['workshop-defense-case', 'defense-lab-template', 'defense-lab-example'],
] : courseId === FOUNDATIONS_PREVIEW_COURSE ? [
  ['workshop-lifecycle-case', 'lifecycle-lab-template', 'lifecycle-lab-example'],
  ['workshop-delivery-case', 'delivery-lab-template', 'delivery-lab-example'],
  ['workshop-implementation-case', 'implementation-lab-template', 'implementation-lab-example'],
  ['workshop-quality-case', 'quality-lab-template', 'quality-lab-example'],
  ['workshop-release-case', 'release-lab-template', 'release-lab-example'],
  ['workshop-capstone-case', 'capstone-lab-template', 'capstone-lab-example'],
] : courseId === TOOLS_PREVIEW_COURSE ? [
  ['workshop-environment-case', 'workspace-passport-template', 'workspace-passport-example'],
  ['workshop-terminal-case', 'terminal-run-template', 'terminal-run-example'],
  ['workshop-ide-case', 'ide-change-template', 'ide-change-example'],
  ['workshop-dependencies-case', 'dependency-passport-template', 'dependency-passport-example'],
  ['workshop-debug-profile-case', 'debug-profile-template', 'debug-profile-example'],
  ['workshop-workspace-handoff-case', 'workspace-handoff-template', 'workspace-handoff-example'],
] : courseId === GIT_PREVIEW_COURSE ? [
  starterArtifacts,
] : [
  starterArtifacts,
  ['workshop-process-case', 'process-lab-template', 'process-lab-example'],
  ['workshop-specification-case', 'specification-lab-template', 'specification-lab-example'],
  ['workshop-data-model-case', 'model-lab-template', 'model-lab-example'],
  ['workshop-prototype-case', 'prototype-lab-template', 'prototype-lab-example'],
  ['workshop-capstone-case', 'capstone-lab-template', 'capstone-lab-example'],
];
const artifacts = artifactSets.flatMap(([brief, template, example], index) => {
  const prefix = index === 0 ? '' : 'm' + (index + 1) + '-';
  return [
    { id: prefix + 'brief', stem: brief },
    { id: prefix + 'template', stem: 'artifacts/' + template, editable: true },
    { id: prefix + 'example', stem: 'artifacts/' + example },
  ];
});
if (courseId === DESIGN_METHODS_PREVIEW_COURSE) artifacts.push(
  { id: 'm6-variants', stem: 'artifacts/capstone-variants' },
  { id: 'm6-variants-review', stem: 'artifacts/capstone-variants-review' },
);
if (courseId === FOUNDATIONS_PREVIEW_COURSE) artifacts.push(
  { id: 'm6-variants', stem: 'artifacts/capstone-variants' },
);
const lessonStem = id => 'lessons/' + id.split('.').at(-1);
const lessonSources = new Map(topics.flatMap(id =>
  locales.map(locale => [lessonStem(id) + '.' + locale + '.md', { locale, lesson: id }])));
const artifactSources = new Map(artifacts.flatMap(({ id, stem }) =>
  locales.map(locale => [stem + '.' + locale + '.md', { locale, asset: id }])));
const artifactFiles = new Set((await readdir(new URL('artifacts/', root), { withFileTypes: true }))
  .filter(entry => entry.isFile() && /^[a-z0-9][a-z0-9.-]*\.(?:mjs|sql|json)$/.test(entry.name))
  .map(entry => 'artifacts/' + entry.name));
const rendering = args[0] === '--render';
const checking = args[0] === '--check';
assert(!args.length || checking && args.length === 1 || rendering && args.length === 4,
  'Usage: build-engineering-preview.mjs [--course COURSE] [--check | --render MERMAID_BUNDLE PLAYWRIGHT_MODULE CHROME]');
const diagrams = new Map();
const nativeDiagrams = new Map();

function link(text, href, source, locale) {
  if (href.startsWith('https://')) {
    const url = new URL(href);
    assert(url.protocol === 'https:' && !url.username && !url.password && !/[\s\\]/u.test(href),
      'Unsafe external link in ' + source + ': ' + href);
    return { kind: 'link', text, external: href };
  }
  assert(/^(?:\.\.\/)?(?:[a-z0-9-]+\/)*[A-Za-z0-9][A-Za-z0-9.-]*$/.test(href),
    'Unsupported local link in ' + source + ': ' + href);
  const target = path.posix.normalize(path.posix.join(path.posix.dirname(source), href));
  const lesson = lessonSources.get(target);
  const artifact = artifactSources.get(target);
  if (lesson?.locale === locale) return { kind: 'link', text, lesson: lesson.lesson };
  if (artifact?.locale === locale) return { kind: 'link', text, asset: artifact.asset };
  if (artifactFiles.has(target)) return { kind: 'link', text, file: target };
  if (courseId === DESIGN_METHODS_PREVIEW_COURSE && target === engineeringPrototypeFile(locale))
    return {kind:'link', text, prototype:true};
  assert.equal(target, 'README.md', 'Unrecognized lesson link in ' + source + ': ' + target);
  return { kind: 'link', text, outline: true };
}

function inline(text, source, locale) {
  const tokens = [];
  let cursor = 0;
  for (const match of text.matchAll(/`([^`]+)`|\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)]+)\)/g)) {
    if (match.index > cursor) tokens.push({ text: text.slice(cursor, match.index) });
    if (match[1]) tokens.push({ kind: 'code', text: match[1] });
    else if (match[2]) tokens.push({ kind: 'strong', text: match[2] });
    else tokens.push(link(match[3], match[4], source, locale));
    cursor = match.index + match[0].length;
  }
  if (cursor < text.length) tokens.push({ text: text.slice(cursor) });
  return tokens;
}

function parseBlocks(lines, source, locale, addDiagram) {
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
      blocks.push({ type: 'details', summary: tokens(summary[1]), blocks: parseBlocks(inner, source, locale, addDiagram) });
    } else if (line.startsWith('```')) {
      const language = line.slice(3);
      const close = lines.indexOf('```');
      assert(close >= 0, 'Code fence is incomplete: ' + source);
      const text = lines.splice(0, close).join('\n');
      lines.shift();
      if (language === 'mermaid') {
        assert(addDiagram, 'Diagram needs a lesson edition: ' + source);
        const title = /^\s*accTitle:\s*(.+)$/m.exec(text)?.[1].trim()
          ?? (/^xychart-beta\b/.test(text) ? /^\s*title\s+"([^"]+)"$/m.exec(text)?.[1] : undefined);
        const description = /^\s*accDescr:\s*(.+)$/m.exec(text)?.[1].trim();
        blocks.push({ type: 'diagram', id: addDiagram(text), source: text,
          ...(title ? { title } : {}), ...(description ? { description } : {}) });
      } else {
        assert(['sh', 'powershell', 'cmd', 'python', 'sql', 'json', 'text'].includes(language), 'Unsupported code fence in ' + source + ': ' + language);
        blocks.push({ type: 'code', text, language });
      }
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

function stageBounds(lines, locale, source) {
  const titles = locale === 'ru' ? {
    selfcheck: ['Самопроверка'],
    practice: ['Практика для портфолио', 'Практика'],
    lab: ['Лабораторная работа', 'Самостоятельная лабораторная', 'Итоговая работа'],
  } : {
    selfcheck: ['Self-check', 'Check your understanding'],
    practice: ['Portfolio practice', 'Practice'],
    lab: ['Lab', 'Independent lab', 'Capstone'],
  };
  const selfcheck = lines.findIndex(line => titles.selfcheck.some(title => line === '## ' + title));
  const practice = lines.findIndex(line => [...titles.practice, ...titles.lab].some(title => line === '## ' + title));
  assert(selfcheck > 0 && practice > selfcheck, 'Lesson stages are missing or out of order: ' + source);
  const practiceTitle = lines[practice].slice(3);
  return { selfcheck, practice, practiceTitle, lab: titles.lab.includes(practiceTitle) };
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
assert.equal(curriculum.courseId, courseId);
assert.deepEqual(curriculum.modules.map(module => ({
  id: module.id, topics: module.topics.map(topic => topic.id),
})), modules);
assert.equal(artifactSets.length, modules.length);
for (const module of curriculum.modules) for (const topic of module.topics) for (const locale of locales) {
  const edition = topic.id.split('.').at(-1) + '.' + locale;
  const file = lessonStem(topic.id) + '.' + locale + '.md';
  const markdown = canonicalText(await readFile(new URL(file, root), 'utf8'));
  const lines = markdown.trim().split('\n');
  assert.equal(lines.shift(), '# ' + topic.title[locale], file);
  const goalHeading = locale === 'ru' ? '**Результат.** ' : '**Outcome.** ';
  const intro = lines.slice(0, lines.findIndex(line => line.startsWith('## ')));
  assert(intro.some(line => line.startsWith(goalHeading) && line.slice(goalHeading.length).trim()),
    'Lesson outcome required for Akronikl: ' + file);
  const { selfcheck, practice, practiceTitle, lab } = stageBounds(lines, locale, file);
  assert.equal(lab, topic.id === module.topics.at(-1).id, 'Module lab must close its module: ' + file);
  let diagramNumber = 0;
  const addDiagram = model => {
    diagramNumber += 1;
    const id = diagramNumber === 1 ? edition : edition + '.' + diagramNumber;
    diagrams.set(id, { model, moduleId: module.id });
    return id;
  };
  const blocks = section => parseBlocks(section, file, locale, addDiagram);
  const explanation = blocks(lines.slice(0, selfcheck));
  if (topic.id === courseId + '.system-context') {
    const illustration = workshopIllustration(locale);
    const id = edition + '.workshop';
    assert.equal(explanation[2]?.type, 'paragraph', 'Workshop introduction changed');
    diagrams.set(id, { model: JSON.stringify(illustration), moduleId: module.id });
    explanation.splice(3, 0, { ...illustration, id });
  }
  const native = courseId === 'is-design-methods' && designBpmn(topic.id.split('.').at(-1), locale);
  if (native) {
    const id = addDiagram(native.source);
    nativeDiagrams.set(id, native);
    explanation.splice(explanation.findIndex(block => block.type === 'diagram') + 1, 0, {
      type:'diagram', id, title:native.title, description:native.description, source:native.source, sourceFormat:'bpmn',
    });
    const nativeFile = new URL('documentation/bpmn/' + id + '.bpmn', root);
    if (checking) assert.equal(canonicalText(await readFile(nativeFile,'utf8')), native.source + '\n');
    else {
      await mkdir(new URL('./',nativeFile), {recursive:true});
      await writeFile(nativeFile,native.source + '\n');
    }
  }
  if (topic.id === DESIGN_METHODS_PREVIEW_COURSE + '.prototype-fidelity') {
    const wireframe = prototypeWireframe(locale);
    const id = addDiagram(wireframe.source);
    nativeDiagrams.set(id, wireframe);
    explanation.splice(explanation.findIndex(block => block.type === 'diagram') + 1, 0, {
      type:'diagram', id, title:wireframe.title, description:wireframe.description,
      source:wireframe.source, sourceFormat:'svg',
    });
  }
  const selfcheckBlocks = blocks(lines.slice(selfcheck + 1, practice));
  const practiceBlocks = blocks(lines.slice(practice + 1));
  assert(selfcheckBlocks.find(block => block.type === 'list' && block.ordered)?.items.length >= 3 &&
    selfcheckBlocks.some(block => block.type === 'details' && block.blocks.length), 'Self-check is incomplete: ' + file);
  assert(practiceBlocks.filter(block => block.type === 'heading').length >= 3 &&
    practiceBlocks.filter(block => block.type === 'details' && block.blocks.length).length >= 3,
  'Practice is missing an assignment, hints or a worked comparison: ' + file);
  await save('lessons/' + edition + '.json', {
    schemaVersion: 1, courseId, lessonId: topic.id, locale, title: topic.title[locale],
    sourceSha256: sha(markdown), lab,
    ...(module.id === courseId + '.m1' ? {} : { practiceTitle }),
    stages: {
      explanation,
      selfcheck: selfcheckBlocks,
      practice: practiceBlocks,
    },
  });
}
for (const { id, stem, editable } of artifacts) for (const locale of locales) {
  const file = stem + '.' + locale + '.md';
  const markdown = canonicalText(await readFile(new URL(file, root), 'utf8'));
  const lines = markdown.trim().split('\n');
  const title = lines.shift();
  assert(title.startsWith('# '), file);
  await save('artifacts/' + id + '.' + locale + '.json', {
    schemaVersion: 1, id, locale, title: title.slice(2), sourceSha256: sha(markdown),
    blocks: parseBlocks(lines, file, locale), ...(editable ? { markdown } : {}),
  });
}

async function renderDiagrams([bundle, playwright, chrome], authored) {
  const { chromium } = await import(pathToFileURL(path.resolve(playwright)));
  const browser = await chromium.launch({ headless: true, executablePath: chrome,
    args: ['--disable-background-networking', '--disable-sync', '--disable-component-update'] });
  try {
    const rendered = { ...authored };
    for (const module of modules) {
      // Mermaid keeps sequence-diagram counters across renders in a page.
      const input = [...diagrams].filter(([id, { moduleId }]) =>
        moduleId === module.id && !Object.hasOwn(authored, id + '.day'))
        .map(([id, { model }]) => [id, model]);
      const page = await browser.newPage();
      try {
        await page.route('**/*', route => route.abort());
        await page.setContent('<!doctype html><html lang="ru"><body></body></html>');
        await page.addScriptTag({ path: path.resolve(bundle) });
        const files = await page.evaluate(async models => {
          const palettes = {
            day: {
              background: '#ffffff', primaryColor: '#eaf4f6', primaryTextColor: '#132b3a',
              primaryBorderColor: '#397b83', secondaryColor: '#eef2fa', secondaryTextColor: '#192c4e',
              secondaryBorderColor: '#64799a', tertiaryColor: '#f6f8fb',
              lineColor: '#456274', textColor: '#132b3a', edgeLabelBackground: '#f6f8fb',
              clusterBkg: '#f6f8fb', clusterBorder: '#8098ac',
              actorBkg: '#eaf4f6', actorBorder: '#397b83', actorTextColor: '#132b3a',
              actorLineColor: '#8098ac', signalColor: '#395c70', signalTextColor: '#132b3a',
              noteBkgColor: '#fff4dc', noteBorderColor: '#ac7626', noteTextColor: '#4b3215',
              plotColorPalette: '#438b9f, #661927',
            },
            night: {
              darkMode: true, background: '#0f1e2d', primaryColor: '#183442',
              primaryTextColor: '#edfbff', primaryBorderColor: '#63b6b7',
              secondaryColor: '#243750', secondaryTextColor: '#eff6ff',
              secondaryBorderColor: '#8299bd', tertiaryColor: '#192a3e',
              lineColor: '#a6bccf', textColor: '#edfbff', edgeLabelBackground: '#192a3e',
              clusterBkg: '#152638', clusterBorder: '#91abbc',
              actorBkg: '#183442', actorBorder: '#63b6b7', actorTextColor: '#edfbff',
              actorLineColor: '#91abbc', signalColor: '#a6bccf', signalTextColor: '#edfbff',
              noteBkgColor: '#3f3422', noteBorderColor: '#cfa564', noteTextColor: '#ffedc9',
              plotColorPalette: '#337f92, #ffdf8c',
            },
          };
          const svgFiles = {};
          for (const [name, { plotColorPalette, ...palette }] of Object.entries(palettes)) {
            const text = palette.primaryTextColor;
            const line = palette.lineColor;
            const xyChart = {
              plotColorPalette, backgroundColor: palette.background, titleColor: text,
              xAxisLabelColor: text, xAxisTitleColor: text, xAxisTickColor: line, xAxisLineColor: line,
              yAxisLabelColor: text, yAxisTitleColor: text, yAxisTickColor: line, yAxisLineColor: line,
            };
            mermaid.initialize({ startOnLoad: false, securityLevel: 'strict', deterministicIds: true,
              handDrawnSeed: 1, theme: 'base',
              themeVariables: { fontFamily: 'Arial, sans-serif', fontSize: '16px', ...palette, xyChart },
              htmlLabels: false, flowchart: { htmlLabels: false, curve: 'linear' } });
            for (const [id, model] of models) {
              const svgId = 'diagram-' + id.replaceAll('.', '-') + '-' + name;
              const { svg } = await mermaid.render(svgId, model);
              // Mermaid's SVG-only ER label inherits the same fill for its background and text.
              const erLabels = '#' + svgId + ' .edgeLabel rect.background{fill:' + palette.edgeLabelBackground +
                '}#' + svgId + ' .edgeLabel text{fill:' + text + '}';
              svgFiles[id + '.' + name] = /^erDiagram\b/.test(model)
                ? svg.replace('</style>', erLabels + '</style>')
                : svg;
            }
          }
          return svgFiles;
        }, input);
        Object.assign(rendered, files);
      } finally {
        await page.close();
      }
    }
    return rendered;
  } finally {
    await browser.close();
  }
}

function validateSvg(svg, id) {
  assert(/^<svg\b[\s\S]*<\/svg>$/.test(svg) && svg.includes('viewBox='), 'Invalid diagram: ' + id);
  assert(!/<(?:script|foreignObject|iframe|image|object|embed|animate(?:Motion|Transform)?|set)\b/i.test(svg) &&
    !/\s(?:[\w.-]+:)?on[a-z]+\s*=/i.test(svg) &&
    !/\b(?:href|src)\s*=(?!\s*(["'])#[\w.:-]+\1)/i.test(svg) &&
    !/@import|url\((?!\s*#[\w.:-]+\s*\))/i.test(svg), 'Unsafe diagram: ' + id);
}

for (const id of diagrams.keys()) {
  const counterpart = id.replace(/\.(ru|en)(?=\.|$)/, (_, locale) => locale === 'ru' ? '.en' : '.ru');
  assert(diagrams.has(counterpart), 'Diagram is missing a localized counterpart: ' + id);
}
const authored = {};
for (const [id, { model }] of diagrams) for (const theme of ['day', 'night']) {
  const svg = nativeDiagrams.get(id)?.svg(theme) ?? renderC4Er(id, theme, model) ?? renderQ1(id, theme, model) ?? renderWorkshop(id, theme, model);
  if (svg) authored[id + '.' + theme] = svg;
}
const rendered = rendering ? await renderDiagrams(args.slice(1), authored) : null;
const index = {};
for (const [id, { model }] of diagrams) {
  const record = { sourceSha256: sha(model) };
  for (const theme of ['day', 'night']) {
    const file = new URL('diagrams/' + id + '.' + theme + '.svg', output);
    const variant = id + '.' + theme;
    const svg = rendered
      ? (authored[variant] ?? editorialDiagram(id, theme, model, rendered[variant]))
      : canonicalText(await readFile(file, 'utf8'));
    validateSvg(svg, id);
    if (authored[variant]) {
      assert.equal(svg, authored[variant], 'Editorial SVG drift: ' + variant);
    }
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
  lessons: topics.length * locales.length, artifacts: artifacts.length * locales.length,
  diagrams: diagrams.size * 2 }));
