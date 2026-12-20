import {engineeringPrototypeFile, GIT_PREVIEW_COURSE, isEngineeringRelease} from './engineering-preview-access.mjs';

export const escapeMaterial = value => String(value ?? '').replace(/[&<>"']/g, character =>
  ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[character]));

const esc = escapeMaterial;

export function engineeringReleaseButton(file, label, format, view = false, primary = false) {
  const attribute = format ? 'data-engineering-document="' + esc(format) + '"' : 'data-engineering-prototype-download';
  return '<button type="button" class="btn' + (primary ? ' primary' : '') + '" ' + attribute +
    ' data-engineering-file="' + esc(file) + '" data-engineering-document-action="' + (view ? 'view' : 'download') +
    '">' + esc(label) + '</button>';
}

export function engineeringTableMarkup(headers, rows, t) {
  const width = headers.map(value => /^(?:ID|PK|FK|Код|Status)$/.test(value) ? ' class="engineering-table-key"' : '');
  return '<div class="engineering-table-frame"><p class="engineering-table-cue" hidden>' +
    t('Прокрутите таблицу по горизонтали, чтобы увидеть остальные столбцы.', 'Scroll the table horizontally to see the remaining columns.') +
    '</p><div class="engineering-table" tabindex="0" role="region" aria-label="' +
    t('Таблица с прокруткой', 'Scrollable table') + '"><table><thead><tr>' +
    headers.map((value, index) => '<th scope="col"' + width[index] + '>' + value + '</th>').join('') +
    '</tr></thead><tbody>' + rows.map(row => '<tr>' +
      row.map((value, index) => '<td' + width[index] + '>' + value + '</td>').join('') + '</tr>').join('') + '</tbody></table></div></div>';
}

export function engineeringDocumentLinks(moduleId, locale, base, t, indexedFiles) {
  const edition = moduleId.split('.').at(-1);
  const prefix = edition + '.' + locale + '-';
  const archives = /^m[1-6]$/.test(edition);
  const defense = ['is-design-methods.m6', 'se-foundations.m6'].includes(moduleId);
  const link = (format, label, view = false) => {
    const file = prefix + format;
    if (indexedFiles && !indexedFiles.has(file)) return '';
    if (isEngineeringRelease()) return engineeringReleaseButton('documents/' + file, label, format, view);
    return '<a class="btn" href="' + esc(new URL('documents/' + file, base).href) +
      '" data-engineering-document="' + format + '" data-engineering-document-action="' + (view ? 'view' : 'download') + '" ' +
      (view ? 'target="_blank" rel="noopener noreferrer"' : 'download') + '>' + label + '</a>';
  };
  const actions = links => '<div class="engineering-lesson-actions engineering-document-actions">' + links + '</div>';
  return {
    starter: actions(link('template.docx', t('Скачать шаблон Word', 'Download Word template')) +
      (archives ? link('starter.zip', t('Скачать заготовки и исходные данные', 'Download starters and inputs')) : '') +
      (['se-tools.m6', GIT_PREVIEW_COURSE + '.m1'].includes(moduleId) ?
        link('starter.sha256.txt', t('Скачать SHA-256 заготовки', 'Download starter SHA-256')) : '') +
      (defense ? link('defense-template.pptx', t('Скачать шаблон защиты (PPTX)', 'Download defense template (PPTX)')) : '')),
    example: actions(link('example.pdf', t('Просмотреть PDF', 'View PDF'), true) +
      link('example.pdf', t('Скачать PDF', 'Download PDF')) +
      link('example.docx', t('Скачать эталон Word', 'Download Word example')) +
      (archives ? link('sources.zip', t('Скачать инженерные исходники', 'Download engineering sources')) : '') +
      (defense ? link('defense.pptx', t('Скачать пример защиты (PPTX)', 'Download defense example (PPTX)')) +
        link('defense.pdf', t('Посмотреть пример защиты (PDF)', 'View defense example (PDF)'), true) : '')),
  };
}

function engineeringMatrixLinks(edition, matrices, locale, base, indexedFiles, template = false) {
  const suffix = template ? '-template.csv' : '.csv';
  return '<div class="engineering-lesson-actions engineering-document-actions">' + matrices.map(([kind, title]) => {
    const file = edition + '.' + locale + '-' + kind + suffix;
    if (indexedFiles && !indexedFiles.has(file)) return '';
    if (isEngineeringRelease()) return engineeringReleaseButton('documents/' + file, title + ' (CSV)', kind + suffix);
    return '<a class="btn" data-engineering-document="' + kind + suffix + '" data-engineering-document-action="download" href="' +
      esc(new URL('documents/' + file, base).href) + '" download>' + title + ' (CSV)</a>';
  }).join('') + '</div>';
}

export function engineeringModuleDocuments(moduleId, locale, base, t, indexedFiles, topic) {
  const links = engineeringDocumentLinks(moduleId, locale, base, t, indexedFiles);
  if (moduleId === GIT_PREVIEW_COURSE + '.m1') {
    return engineeringDocumentPack(links, t, t('Пример протокола после самостоятельной попытки (PDF)',
      'Sample report after your own attempt (PDF)'));
  }
  const foundationsMatrices = {
    m2:[
      ['backlog', t('Бэклог', 'Backlog')],
      ['iteration', t('План итерации', 'Iteration plan')],
      ['risks', t('Реестр рисков', 'Risk register')],
      ['traceability', t('Матрица требований и задач', 'Requirements and tasks matrix')],
      ['changes', t('Журнал изменений', 'Change log')],
    ],
    m3:[
      ['traceability', t('Матрица требований и кода', 'Requirements and code matrix')],
      ['checks', t('Матрица проверок', 'Verification matrix')],
    ],
    m4:[
      ['plan', t('План тестирования', 'Test plan')],
      ['traceability', t('Матрица требований и тестов', 'Requirements and tests matrix')],
      ['defects', t('Реестр дефектов', 'Defect register')],
      ['review', t('Замечания к коду', 'Code review findings')],
      ['checks', t('Отчёт о тестировании', 'Test report')],
      ['changes', t('Журнал исправлений', 'Fix log')],
      ['debt', t('Реестр технического долга', 'Technical debt register')],
      ['acceptance', t('Критерии готовности', 'Readiness criteria')],
    ],
    m5:[
      ['plan', t('План выпуска', 'Release plan')],
      ['acceptance', t('Критерии допуска', 'Release acceptance criteria')],
      ['releases', t('Журнал выпусков', 'Release history')],
      ['compatibility', t('Совместимость редакций', 'Release compatibility')],
      ['incident', t('Отчёт об инциденте', 'Incident report')],
      ['limits', t('Известные ограничения', 'Known limitations')],
      ['checks', t('Протокол проверок', 'Verification record')],
    ],
    m6:[
      ['plan', t('План проекта', 'Project plan')],
      ['traceability', t('Матрица трассировки', 'Traceability matrix')],
      ['verification', t('Протокол проверок', 'Verification record')],
      ['defects', t('Реестр дефектов', 'Defect register')],
      ['changes', t('Журнал изменений', 'Change log')],
      ['variants', t('Варианты проекта', 'Project variants')],
      ['acceptance', t('Критерии защиты', 'Defense criteria')],
    ],
  };
  const [courseId, edition] = moduleId.split('.');
  const foundations = courseId === 'se-foundations' && Object.hasOwn(foundationsMatrices, edition);
  if (foundations) {
    const matrices = foundationsMatrices[edition];
    const blanks = matrices.map(([kind, label]) => [kind, t('Шаблон', 'Template') + ' · ' + label]);
    return engineeringDocumentPack({
      starter:links.starter + engineeringMatrixLinks(edition, blanks, locale, base, indexedFiles, true),
      example:links.example + engineeringMatrixLinks(edition, matrices, locale, base, indexedFiles),
    }, t);
  }
  if (moduleId === 'is-design-methods.m6') {
    const matrices = [
      ['traceability', t('Матрица трассировки', 'Traceability matrix')],
      ['verification', t('Журнал проверок', 'Verification log')],
      ['changes', t('Журнал изменений', 'Change log')],
    ];
    return engineeringDocumentPack({...links, example:links.example +
      engineeringMatrixLinks('m6', matrices, locale, base, indexedFiles)}, t);
  }
  if (moduleId === 'is-design-methods.m5') {
    const matrices = [
      ['traceability', t('Матрица трассировки', 'Traceability matrix')],
      ['tool-matrix', t('Сравнение инструментов', 'Tool comparison')],
      ['verification', t('План проверки', 'Verification plan')],
    ];
    const label = t('Скачать прототип (HTML)', 'Download prototype (HTML)');
    const download = isEngineeringRelease() ? engineeringReleaseButton(engineeringPrototypeFile(locale), label) :
      '<a class="btn" data-engineering-prototype-download href="' +
      esc(new URL(engineeringPrototypeFile(locale), base).href) + '" download>' + label + '</a>';
    return engineeringDocumentPack({...links, example:links.example +
      engineeringMatrixLinks('m5', matrices, locale, base, indexedFiles) +
      '<div class="engineering-lesson-actions engineering-document-actions">' + download + '</div>'}, t);
  }
  if (moduleId === 'is-design-methods.m4') {
    const matrices = [
      ['data-dictionary', t('Словарь данных', 'Data dictionary')],
      ['constraints', t('Каталог ограничений', 'Constraint catalog')],
      ['crud', t('Матрица CRUD', 'CRUD matrix')],
      ['traceability', t('Матрица трассировки', 'Traceability matrix')],
    ];
    return engineeringDocumentPack({...links, example:links.example +
      engineeringMatrixLinks('m4', matrices, locale, base, indexedFiles)}, t);
  }
  if (moduleId === 'se-tools.m5') {
    return engineeringDocumentPack({
      starter:links.starter + engineeringMatrixLinks('m5', [['measurements', t('Шаблон замеров', 'Measurement template')]], locale, base, indexedFiles, true),
      example:links.example + engineeringMatrixLinks('m5', [['measurements', t('Исходные замеры', 'Raw measurements')]], locale, base, indexedFiles),
    }, t);
  }
  if (moduleId === 'se-tools.m6') {
    const matrices = [['verification', t('Протокол воспроизведения', 'Replay record')]];
    return engineeringDocumentPack({
      starter:links.starter + engineeringMatrixLinks('m6', matrices, locale, base, indexedFiles, true),
      example:links.example + engineeringMatrixLinks('m6', matrices, locale, base, indexedFiles),
    }, t);
  }
  if (moduleId !== 'is-design-methods.m3') return engineeringDocumentPack(links, t);
  const sections = [
    ['technical-assignment', 'm3-tz', t('Техническое задание', 'Technical assignment')],
    ['requirements-specification', 'm3-srs', t('Спецификация требований (SRS)', 'Requirements specification (SRS)')],
  ];
  const packs = sections.filter(([id]) => !topic || topic === id).map(([, edition, title]) =>
    '<section><h4>' + title + '</h4>' +
    engineeringDocumentPack(engineeringDocumentLinks(edition, locale, base, t, indexedFiles), t) + '</section>').join('');
  if (topic && topic !== 'quality-acceptance') return packs;
  const matrices = [
    ['register', t('Реестр требований', 'Requirements register')],
    ['traceability', t('Матрица трассировки', 'Traceability matrix')],
    ['acceptance', t('Матрица приёмки', 'Acceptance matrix')],
  ];
  return packs + '<section><h4>' + t('Реестры, матрицы и согласование', 'Registers, matrices and approval') + '</h4>' +
    engineeringDocumentPack({...links, example:links.example +
      engineeringMatrixLinks('m3', matrices, locale, base, indexedFiles)}, t) + '</section>';
}

export function engineeringDocumentPack(links, t, exampleLabel = t('Эталоны после самостоятельной попытки (PDF, Word и исходники)',
  'Worked examples after your attempt (PDF, Word and sources)')) {
  return links.starter + '<details data-engineering-document-examples><summary>' +
    exampleLabel +
    '</summary>' + links.example + '</details>';
}

const methods = ['get', 'post', 'put', 'patch', 'delete', 'head', 'options', 'trace'];
const localSchema = schema => schema?.$ref?.split('/').at(-1) ?? schema?.type ?? '—';
const schemaName = content => localSchema(content?.['application/json']?.schema);
const code = value => '<code>' + esc(value) + '</code>';

export function engineeringOpenApiMarkup(payload, t) {
  const spec = JSON.parse(payload);
  if (typeof spec.openapi !== 'string' || !spec.info?.title || !spec.paths || typeof spec.paths !== 'object') {
    throw Error('ENGINEERING_OPENAPI_INVALID');
  }
  const label = (ru, en) => esc(t(ru, en));
  const required = value => value ? t('Да', 'Yes') : t('Нет', 'No');
  const operations = Object.entries(spec.paths).flatMap(([path, item]) => methods.filter(method => item[method]).map(method => {
    const operation = item[method];
    const request = operation.requestBody ? '<p>' + label('Тело запроса', 'Request body') + ' ' +
      code(schemaName(operation.requestBody.content)) + '</p>' : '';
    const parameters = (operation.parameters ?? []).map(parameter => [code(parameter.name), code(parameter.in),
      required(parameter.required), code(localSchema(parameter.schema)), code(parameter.example ?? '—')]);
    const responses = Object.entries(operation.responses ?? {}).map(([status, response]) => [code(status),
      esc(response.description) + (response.headers ? '<br>' + label('Заголовки', 'Headers') + ' ' +
        Object.keys(response.headers).map(code).join(', ') : ''), code(schemaName(response.content))]);
    return '<section class="engineering-openapi-operation" data-engineering-operation="' + method + '"><h3>' +
      code(method.toUpperCase() + ' ' + path) + '</h3><p>' + esc(operation.summary) + '</p>' +
      (operation.description ? '<p>' + esc(operation.description) + '</p>' : '') + request +
      (parameters.length ? '<h4>' + label('Параметры', 'Parameters') + '</h4>' + engineeringTableMarkup([
        label('Имя', 'Name'), label('Где передаётся', 'Location'), label('Обязательный', 'Required'), label('Тип', 'Type'), label('Пример', 'Example'),
      ], parameters, t) : '') + '<h4>' + label('Ответы', 'Responses') + '</h4>' + engineeringTableMarkup([
        label('Код', 'Status'), label('Значение', 'Meaning'), label('Схема', 'Schema'),
      ], responses, t) + '</section>';
  }));
  return '<div data-engineering-openapi><p><strong>' + esc(spec.info.title) + '</strong> · OpenAPI ' + esc(spec.openapi) + '</p>' +
    '<div class="engineering-lesson-actions"><button class="btn" type="button" data-engineering-download>' +
    label('Скачать JSON', 'Download JSON') + '</button></div>' + operations.join('') +
    '<details data-engineering-openapi-source><summary>' + label('Исходный JSON', 'Raw JSON') + '</summary><pre><code>' +
    esc(payload) + '</code></pre></details></div>';
}
