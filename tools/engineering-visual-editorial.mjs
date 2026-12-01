// Editorial captions call out the distinction a learner needs to spot in the original SVG.
const notes = {
  'container-responsibilities': [
    ['КОНТЕЙНЕРЫ C4 · C2', 'C4 CONTAINERS · C2'],
    ['Браузер, API и хранилище находятся внутри границы сервиса.', 'The browser, API and store sit inside the service boundary.'],
  ],
  'architectural-styles': [
    ['ВАРИАНТЫ РАЗВЁРТЫВАНИЯ', 'DEPLOYMENT OPTIONS'],
    ['Отдельный выпуск меняет границу, внутри которой согласованы изменения.', 'Independent release changes the boundary within which changes are coordinated.'],
  ],
  'component-boundaries.2': [
    ['КАРТА КОДА · ЗАВИСИМОСТИ', 'CODE MAP · DEPENDENCIES'],
    ['Операция опирается на контракт. Адаптер реализует тот же контракт.', 'The operation depends on the contract. The adapter implements it.'],
  ],
  'component-boundaries.3': [
    ['ТРАССА · ИСПОЛНЕНИЕ', 'TRACE · RUNTIME'],
    ['Во время работы вызов идёт в реализацию, выбранную при настройке.', 'At runtime, the call reaches the implementation chosen at configuration.'],
  ],
  'async-notifications.2': [
    ['СЦЕНАРИЙ I6 · ДО ПРИЁМА', 'CASE I6 · BEFORE ACCEPTANCE'],
    ['Поставщик не получил запрос. Отправка остаётся PENDING.', 'The provider did not receive the request. Dispatch stays PENDING.'],
  ],
  'async-notifications.3': [
    ['СЦЕНАРИЙ I7 · ПОСЛЕ ПРИЁМА', 'CASE I7 · AFTER ACCEPTANCE'],
    ['Поставщик принял запрос. Без подтверждения отправка остаётся PENDING.', 'The provider accepted the request. Without acknowledgement, dispatch stays PENDING.'],
  ],
  'request-lifecycle': [
    ['СОСТОЯНИЯ · РЕМОНТ', 'STATES · REPAIR'],
    ['Действие меняет этап ремонта и версию заявки.', 'An accepted action changes the repair state and the request version.'],
  ],
  'request-lifecycle.2': [
    ['СОСТОЯНИЯ · ОТПРАВКА', 'STATES · DISPATCH'],
    ['Приём меняет отдельную задачу отправки. Версия заявки сохраняется.', 'Acceptance affects a separate dispatch job. The request version is unchanged.'],
  ],
  'atomic-updates': [
    ['ТРАНЗАКЦИЯ · ДВЕ ЗАПИСИ', 'TRANSACTION · TWO RECORDS'],
    ['Успешная фиксация сохраняет обе строки, откат убирает обе.', 'A successful commit saves both rows, and a rollback removes both.'],
  ],
  'trust-boundaries': [
    ['ДОСТУП · ГРАНИЦЫ ДОВЕРИЯ', 'ACCESS · TRUST BOUNDARIES'],
    ['Сверьте права на действие и состав данных на каждой границе.', 'Check permissions and the data crossing each boundary.'],
  ],
  'reliability-observability.2': [
    ['СЦЕНАРИЙ Q6 · СВЕРКА', 'CASE Q6 · RECONCILIATION'],
    ['Подтверждение из учебной сверки завершает задачу без новой отправки.', 'The exercise supplies confirmation and closes the job without a new attempt.'],
  ],
  'architecture-package': [
    ['КОМПЛЕКТ · СОГЛАСОВАННОСТЬ', 'PACKAGE · CONSISTENCY'],
    ['Разные представления связываются через один наблюдаемый сценарий.', 'Different views connect through the same observable scenario.'],
  ],
  'traceability-review': [
    ['ПРОВЕРКА · ТРАССИРУЕМОСТЬ', 'REVIEW · TRACEABILITY'],
    ['Наблюдение подтверждает конкретное правило и относится к указанной среде.', 'An observation supports a specific rule in a stated environment.'],
  ],
  'architecture-defense': [
    ['ЗАЩИТА · УСПЕХ И ОТКАЗ', 'DEFENSE · SUCCESS AND FAILURE'],
    ['После отказа обе записи отсутствуют. Повтор сохраняет заявку и задачу.', 'The failed attempt leaves neither row. A retry saves the request and dispatch job.'],
  ],
};

const colors = {
  day: { paper: '#eff5f8', ink: '#152e42', muted: '#476476', accent: '#146979', rule: '#b6cbd6', panel: '#fff' },
  night: { paper: '#0d1b28', ink: '#eff8fd', muted: '#b1c7d7', accent: '#8addd5', rule: '#456476', panel: '#142737' },
};
const escape = value => value.replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;',
}[char]));

function wrap(text, limit) {
  const rows = [''];
  for (const word of text.split(/\s+/)) {
    const index = rows.length - 1;
    const line = rows[index] ? rows[index] + ' ' + word : word;
    if (line.length > limit && rows[index]) rows.push(word);
    else rows[index] = line;
  }
  return rows;
}

export function editorialDiagram(id, theme, model, svg) {
  const match = /^([a-z-]+)\.(ru|en)(\.\d+)?$/.exec(id);
  if (!match) return svg;
  const [, slug, locale, step = ''] = match;
  const notesForDiagram = notes[slug + step];
  if (!notesForDiagram) return svg;
  const sourceTag = /^<svg\b[^>]+>/.exec(svg)?.[0];
  const originalId = /\bid="([^"]+)"/.exec(sourceTag ?? '')?.[1];
  const viewBox = /\bviewBox="([^"]+)"/.exec(sourceTag ?? '')?.[1];
  const title = /^\s*accTitle:\s*(.+)$/m.exec(model)?.[1].trim();
  const description = /^\s*accDescr:\s*(.+)$/m.exec(model)?.[1].trim();
  if (!originalId || !viewBox || !title || !description) throw Error('Missing editorial diagram metadata: ' + id);
  const [, , originalWidth, originalHeight] = viewBox.split(/\s+/).map(Number);
  if (!(originalWidth > 0 && originalHeight > 0)) throw Error('Invalid diagram geometry: ' + id);

  const width = 610;
  const scale = Math.min((width - 64) / originalWidth, 570 / originalHeight);
  const diagramWidth = Math.ceil(originalWidth * scale);
  const diagramHeight = Math.ceil(originalHeight * scale);
  const c = colors[theme];
  const lang = Number(locale === 'en');
  const [label, takeaway] = notesForDiagram.map(row => row[lang]);
  const titleLines = wrap(title, 38);
  const summary = wrap(takeaway, 61);
  const graphTop = 85 + (titleLines.length - 1) * 29;
  const summaryTop = graphTop + diagramHeight + 45;
  const height = summaryTop + summary.length * 22 + 12;
  const x = (width - diagramWidth) / 2;
  const original = svg.replace(sourceTag, '<svg id="' + escape(originalId) + '" x="' + x + '" y="' +
    (graphTop + 8) + '" width="' + diagramWidth + '" height="' + diagramHeight + '" viewBox="' +
    escape(viewBox) + '" aria-hidden="true">');
  const row = (y, text, size, color, weight = 400) => '<text x="28" y="' + y + '" fill="' + color +
    '" font-family="Arial,sans-serif" font-size="' + size + '" font-weight="' + weight + '">' + escape(text) + '</text>';

  return '<svg xmlns="http://www.w3.org/2000/svg" xml:lang="' + locale +
    '" viewBox="0 0 ' + width + ' ' + height + '" role="img" aria-labelledby="frame-title frame-description">' +
    '<title id="frame-title">' + escape(title) + '</title><desc id="frame-description">' + escape(description) + '</desc>' +
    '<rect width="' + width + '" height="' + height + '" rx="18" fill="' + c.paper + '"/>' +
    row(30, label, 14, c.accent, 700) +
    titleLines.map((value, index) => row(64 + index * 29, value, 26, c.ink, 700)).join('') +
    '<rect x="19" y="' + graphTop + '" width="' + (width - 38) + '" height="' + (diagramHeight + 16) +
    '" rx="12" fill="' + c.panel + '" stroke="' + c.rule + '"/>' + original +
    summary.map((value, index) => row(summaryTop + index * 22, value, 16, c.muted)).join('') + '</svg>';
}
