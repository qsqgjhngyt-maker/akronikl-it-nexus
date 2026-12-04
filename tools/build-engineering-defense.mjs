import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const [packages, chrome, evidence, courseId = 'is-design-methods'] = process.argv.slice(2);
assert(packages && chrome && evidence && ['is-design-methods', 'se-foundations'].includes(courseId),
  'Usage: build-engineering-defense.mjs NODE_MODULES CHROME EVIDENCE_DIR [COURSE]');
const moduleDirectory = path.resolve(packages);
const require = createRequire(path.join(moduleDirectory, 'nexus-defense.cjs'));
const { Presentation, PresentationFile } = await import(pathToFileURL(require.resolve('@oai/artifact-tool')).href);
const { chromium } = require('playwright');
const course = fileURLToPath(new URL('../courses/' + courseId + '/', import.meta.url));
const foundations = courseId === 'se-foundations';
const out = path.join(course, 'preview', 'documents');
const evidenceDirectory = path.resolve(evidence);
const slideSize = { width: 1280, height: 720 };
const colors = { night: '#10263A', nightText: '#EDF8F9', tealLight: '#86E2D4', paper: '#F7FAFC',
  ink: '#152D43', body: '#31485A', teal: '#216C65', rule: '#C5D6DF', trace: '#ECF5F5' };
const noLine = { style: 'solid', fill: 'none', width: 0 };
const staticPages = new WeakMap();
const escapeHtml = value => String(value).replace(/[&<>"']/gu, char =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

const sources = foundations ? [
  'appendices/INDEX.json',
  'appendices/is-architecture/artifacts/workshop-traceability.json; M6 REF-01',
  'examples/nexus-service-desk/capstone_report.py; M6 ADR',
  'examples/nexus-service-desk/capture_demo.py; evidence/demo.json',
  'examples/nexus-service-desk/packages/SHA256SUMS.txt; evidence/demo.json',
  'examples/nexus-service-desk/capstone_checks/; tables/m6.{locale}-verification.csv',
  'tables/m6.{locale}-acceptance.csv; appendices/INDEX.json',
] : [
  'M1 U1–U4, M2 AS-IS / TO-BE',
  'M3 R1–R4, F1–F8, AC-01–AC-04; M6 traceability',
  'M4 ER, DDL and workshop-data-checks.py',
  'M5 preview/prototype/service-desk.{locale}.html; M3 S2a/S2b/S3/S6',
  'IS_DESIGN_METHODS_M4_QA_05_RU.md; IS_DESIGN_METHODS_M5_QA_05_RU.md; M6 D6-01–D6-06',
  'M3 R4, Q1, Q2, CR-01; M6 CR-02',
  'M6 D6-06; M3 and M5 teaching scope',
];

function bounds(left, top, width, height) {
  return { left, top, width, height };
}

function textStyle(size, color, bold = false, alignment = 'left') {
  return { typeface: 'Arial', fontSize: size + 'pt', color, bold, alignment,
    verticalAlignment: 'top', insets: 0, wrap: 'square', autoFit: 'none' };
}

function text(slide, name, copy, position, style) {
  staticText(slide, copy, position, style);
  const shape = slide.shapes.add({ name, position, geometry: 'textbox', fill: 'none', line: noLine });
  shape.text = copy;
  shape.text.style = style;
}

function positionStyle({ left, top, width, height }) {
  return 'left:' + left + 'px;top:' + top + 'px;width:' + width + 'px;height:' + height + 'px;';
}

function staticText(slide, copy, position, style) {
  staticPages.get(slide).content.push('<div style="' + positionStyle(position) + 'font-size:' + style.fontSize
    + ';color:' + style.color + ';font-weight:' + (style.bold ? '700' : '400') + ';text-align:'
    + style.alignment + '">' + escapeHtml(copy) + '</div>');
}

function rect(slide, name, position, fill) {
  staticPages.get(slide).content.push('<div style="' + positionStyle(position) + 'background:' + fill + '"></div>');
  slide.shapes.add({ name, position, geometry: 'rect', fill, line: noLine });
}

function headingStyle(isCover) {
  return {
    titleBounds: isCover ? bounds(72, 198, 1120, 166) : bounds(72, 65, 1136, 64),
    titleStyle: isCover ? textStyle(52, colors.nightText, true) : textStyle(33, colors.ink, true),
    subtitleBounds: isCover ? bounds(75, 377, 1080, 64) : bounds(73, 137, 1132, 65),
    subtitleStyle: isCover ? textStyle(23, colors.tealLight) : textStyle(18, colors.body),
  };
}

function addHeadingLayout(deck, name, isCover) {
  const { titleBounds, titleStyle, subtitleBounds, subtitleStyle } = headingStyle(isCover);
  const master = deck.masters.add(name);
  const layout = deck.layouts.add(name);
  layout.setParentLayoutId(master.id);
  const title = layout.placeholders.add({ name: 'Title', type: 'title', index: 0, geometry: 'textbox',
    text: 'Title', position: titleBounds });
  title.text.style = titleStyle;
  const subtitle = layout.placeholders.add({ name: 'Subtitle', type: 'subtitle', index: 1, geometry: 'textbox',
    text: 'Subtitle', position: subtitleBounds });
  subtitle.text.style = subtitleStyle;
  return layout;
}

function heading(slide, title, subtitle, isCover = false) {
  const { titleBounds, titleStyle, subtitleBounds, subtitleStyle } = headingStyle(isCover);
  const subheading = subtitle.replace(/\.$/u, '');
  staticText(slide, title, titleBounds, titleStyle);
  staticText(slide, subheading, subtitleBounds, subtitleStyle);
  slide.placeholders.add({ name: 'Title', type: 'title', index: 0, text: title });
  slide.placeholders.add({ name: 'Subtitle', type: 'subtitle', index: 1, text: subheading });
}

function trace(slide, locale) {
  const labels = foundations ? (locale === 'ru'
    ? [['R1', 'Требование'], ['SQLite', 'Хранение'], ['find', 'Команда'], ['Сценарий', 'Проверка'], ['SHA-256', 'Выпуск']]
    : [['R1', 'Requirement'], ['SQLite', 'Storage'], ['find', 'Command'], ['Scenario', 'Check'], ['SHA-256', 'Release']])
    : locale === 'ru'
    ? [['U1/U2', 'Интервью'], ['R1', 'ТЗ и SRS'], ['UC-01/02', 'Сценарии'], ['S-01–03', 'Интерфейс'], ['AC-01', 'Проверка']]
    : [['U1/U2', 'Interviews'], ['R1', 'Specification'], ['UC-01/02', 'Use cases'], ['S-01–03', 'Interface'], ['AC-01', 'Check']];
  const start = 72;
  const step = 229;
  for (const [index, [id, label]] of labels.entries()) {
    const left = start + index * step;
    rect(slide, id + ' trace node', bounds(left, 225, 204, 106), colors.trace);
    text(slide, id + ' trace identifier', id, bounds(left + 8, 243, 188, 35), textStyle(21, colors.ink, true, 'center'));
    text(slide, id + ' trace artifact', label, bounds(left + 8, 285, 188, 31), textStyle(15.5, colors.teal, false, 'center'));
    if (index + 1 < labels.length) {
      text(slide, 'Trace arrow ' + (index + 1), '→', bounds(left + 204, 260, 25, 31), textStyle(16, colors.teal, true, 'center'));
    }
  }
  const reverse = foundations
    ? (locale === 'ru' ? 'Обратная сверка. Наблюдение find связано с сохранённой строкой и R1'
      : 'Reverse trace from the find response to a stored row and R1')
    : (locale === 'ru' ? 'Обратная сверка · от поля requestNumber через F7 к R4'
      : 'Reverse trace from requestNumber through F7 to R4');
  text(slide, 'Reverse trace', reverse, bounds(72, 348, 1100, 40), textStyle(16, colors.body));
}

function list(slide, entries, kind) {
  for (const [index, entry] of entries.entries()) {
    if (kind === 'prototype') {
      const top = 218 + index * 136;
      text(slide, 'Panel heading ' + (index + 1), entry.label, bounds(72, top, 408, 32), textStyle(16, colors.teal, true));
      text(slide, 'Evidence ' + (index + 1), entry.text, bounds(72, top + 35, 408, 93), textStyle(17.5, colors.ink));
      continue;
    }
    const compact = kind === 'flow';
    const top = (compact ? 425 : 238) + index * (compact ? 65 : 124);
    const label = 290;
    rect(slide, 'Entry divider ' + (index + 1), bounds(72, top, 1136, 1), colors.rule);
    text(slide, 'Panel heading ' + (index + 1), entry.label, bounds(72, top + 15, label, 55), textStyle(compact ? 15.5 : 17, colors.teal, true));
    text(slide, 'Evidence ' + (index + 1), entry.text, bounds(72 + label, top + 15, 846, compact ? 42 : 88),
      textStyle(compact ? 16.5 : 20, colors.ink));
  }
}

async function snapshot(browser, locale) {
  const context = await browser.newContext({ viewport: { width: 1000, height: 730 }, deviceScaleFactor: 1.5 });
  try {
    await context.route(/^https?:/, route => route.abort());
    const page = await context.newPage();
    await page.goto(pathToFileURL(path.join(course, 'preview', 'prototype', 'service-desk.' + locale + '.html')).href);
    await page.locator('#employee button[type="submit"]').click();
    await page.locator('[data-role="dispatcher"]').click();
    await page.locator('[data-action="unknown"]').click();
    await page.locator('#payload-section summary').click();
    assert.equal(await page.locator('#dispatch-badge').textContent(), 'PENDING');
    assert.deepEqual(JSON.parse(await page.locator('#payload').textContent()), { requestNumber: 'R-101' });
    assert.equal(await page.locator('[data-action="restore"]').isDisabled(), true);
    const image = await page.locator('#dispatcher').screenshot({ type: 'jpeg', quality: 96, animations: 'disabled', caret: 'hide' });
    await writeFile(path.join(evidenceDirectory, locale + '-prototype.jpg'), image);
    return new Uint8Array(image).buffer;
  } finally {
    await context.close();
  }
}

function compose(edition, locale, template, photo) {
  const presentation = Presentation.create({ slideSize });
  const cover = addHeadingLayout(presentation, 'Nexus cover', true);
  const main = addHeadingLayout(presentation, 'Nexus content', false);
  assert.equal(edition.slides.length, 7);
  for (const [index, slideData] of edition.slides.entries()) {
    const slide = presentation.slides.add({ layoutId: (index === 0 ? cover : main).id });
    staticPages.set(slide, { background: index === 0 ? colors.night : colors.paper, content: [] });
    if (index === 0) {
      slide.background.fill = colors.night;
      rect(slide, 'Title accent', bounds(75, 174, 55, 4), colors.tealLight);
      heading(slide, edition.title, edition.subtitle, true);
      text(slide, 'Opening focus', slideData.subtitle.replace(/\.$/u, ''), bounds(75, 465, 1000, 96), textStyle(18.5, colors.nightText));
    } else {
      slide.background.fill = colors.paper;
      heading(slide, slideData.title, slideData.subtitle);
      const figure = slideData.image ?? (foundations && index === 1 && !template ? 'flow' : undefined);
      if (figure === 'flow') trace(slide, locale);
      if (slideData.image === 'prototype') {
        const position = bounds(492, 207, 716, 390);
        const alt = locale === 'ru' ? 'Прототип М5. R-101 ожидает подтверждения после потери ответа'
          : 'M5 prototype. R-101 is pending after acknowledgement was lost';
        staticPages.get(slide).content.push('<img style="' + positionStyle(position) + '" alt="' + escapeHtml(alt)
          + '" src="data:image/jpeg;base64,' + Buffer.from(photo).toString('base64') + '">');
        slide.images.add({ blob: photo, contentType: 'image/jpeg', fit: 'contain',
          alt, position });
        text(slide, 'Prototype observation caption', locale === 'ru' ? 'Учебный прототип М5 · неизвестный исход для R-101'
          : 'M5 teaching prototype showing the unknown outcome for R-101', bounds(492, 603, 716, 29), textStyle(12, colors.body, false, 'center'));
      }
      list(slide, slideData.items, figure);
    }
    const notes = [slideData.notes];
    if (index === 0) notes.push(...slideData.items.map(item => item.label + '. ' + item.text));
    if (!template) notes.push('', (locale === 'ru' ? 'Материалы. ' : 'Sources. ') + sources[index].replace('{locale}', locale));
    slide.speakerNotes.text = notes;
  }
  return presentation;
}

async function printDeck(presentation, page, locale, file) {
  const sections = presentation.slides.items.map(slide => {
    const { background, content } = staticPages.get(slide);
    return '<section style="background:' + background + '">' + content.join('') + '</section>';
  });
  const layout = '<style>@page{size:1280px 720px;margin:0}html,body{margin:0;font-family:Arial,sans-serif}'
    + 'section{position:relative;width:1280px;height:720px}section+section{break-before:page}'
    + 'section>div,section>img{position:absolute}img{object-fit:contain}*{box-sizing:border-box}</style>';
  await page.setContent('<!doctype html><html lang="' + locale + '"><meta charset="utf-8">' + layout
    + '<body>' + sections.join('') + '</body></html>');
  await page.pdf({ path: file, preferCSSPageSize: true, printBackground: true, tagged: true });
}

await mkdir(out, { recursive: true });
await mkdir(evidenceDirectory, { recursive: true });
const browser = await chromium.launch({ executablePath: chrome, headless: true,
  args: ['--disable-background-networking', '--disable-sync', '--disable-component-update'] });
try {
  const printPage = await browser.newPage();
  for (const locale of ['ru', 'en']) {
    const source = JSON.parse(await readFile(path.join(course, 'documentation', 'capstone-defense.' + locale + '.json'), 'utf8'));
    const photo = [source, source.template].some(edition => edition.slides.some(slide => slide.image === 'prototype'))
      ? await snapshot(browser, locale) : undefined;
    for (const [template, edition] of [[false, source], [true, source.template]]) {
      const stem = 'm6.' + locale + '-defense' + (template ? '-template' : '');
      const presentation = compose(edition, locale, template, photo);
      const draft = path.join(evidenceDirectory, stem + '.pptx');
      const pptx = await PresentationFile.exportPptx(presentation);
      await pptx.save(draft);
      await printDeck(presentation, printPage, locale, path.join(template ? evidenceDirectory : out, stem + '.pdf'));
      await copyFile(draft, path.join(out, stem + '.pptx'));
    }
  }
} finally {
  await browser.close();
}
