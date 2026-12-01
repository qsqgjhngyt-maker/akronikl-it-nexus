export const escapeMaterial = value => String(value ?? '').replace(/[&<>"']/g, character =>
  ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[character]));

const esc = escapeMaterial;

export function engineeringTableMarkup(headers, rows, t) {
  const width = headers.map(value => /^(?:ID|PK|FK|Код|Status)$/.test(value) ? ' class="engineering-table-key"' : '');
  return '<div class="engineering-table" tabindex="0" role="region" aria-label="' +
    t('Таблица с прокруткой', 'Scrollable table') + '"><table><thead><tr>' +
    headers.map((value, index) => '<th scope="col"' + width[index] + '>' + value + '</th>').join('') +
    '</tr></thead><tbody>' + rows.map(row => '<tr>' +
      row.map((value, index) => '<td' + width[index] + '>' + value + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>';
}

export function engineeringDocumentLinks(moduleId, locale, base, t, indexedFiles) {
  const prefix = moduleId.split('.').at(-1) + '.' + locale + '-';
  const link = (format, label, view = false) => {
    const file = prefix + format;
    if (indexedFiles && !indexedFiles.has(file)) return '';
    return '<a class="btn" href="' + esc(new URL('documents/' + file, base).href) +
      '" data-engineering-document="' + format + '" data-engineering-document-action="' + (view ? 'view' : 'download') + '" ' +
      (view ? 'target="_blank" rel="noopener noreferrer"' : 'download') + '>' + label + '</a>';
  };
  const actions = links => '<div class="engineering-lesson-actions engineering-document-actions">' + links + '</div>';
  return {
    starter: actions(link('template.docx', t('Скачать шаблон Word', 'Download Word template')) +
      link('starter.zip', t('Скачать заготовки и исходные данные', 'Download starters and inputs'))),
    example: actions(link('example.pdf', t('Просмотреть PDF', 'View PDF'), true) +
      link('example.pdf', t('Скачать PDF', 'Download PDF')) +
      link('example.docx', t('Скачать эталон Word', 'Download Word example')) +
      link('sources.zip', t('Скачать инженерные исходники', 'Download engineering sources'))),
  };
}

export function engineeringDocumentPack(links, t) {
  return links.starter + '<details data-engineering-document-examples><summary>' +
    t('Эталоны после самостоятельной попытки (PDF, Word и исходники)', 'Worked examples after your attempt (PDF, Word and sources)') +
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
