import assert from 'node:assert/strict';

const palettes = {
  day: {
    paper: '#eef4f8', surface: '#ffffff', panel: '#e5eef7', ink: '#152a43', muted: '#405a74',
    edge: '#526c87', rule: '#a3b5c8', role: '#284c83', roleTint: '#e6edfb', system: '#00675f',
    systemTint: '#d9f3ee', external: '#753c18', externalTint: '#f7eadd', primary: '#563e8d',
    primaryTint: '#efe7fc', foreign: '#0b5378', foreignTint: '#e1f1fa', issue: '#a32946', issueTint: '#fbe6ea',
  },
  night: {
    paper: '#111e30', surface: '#172940', panel: '#1b314c', ink: '#eff5fc', muted: '#b3c5d9',
    edge: '#a2b9d2', rule: '#637e99', role: '#bfd2ff', roleTint: '#263c62', system: '#92ebd8',
    systemTint: '#174741', external: '#ffd0a9', externalTint: '#4d362e', primary: '#ded0ff',
    primaryTint: '#49386b', foreign: '#aee0ff', foreignTint: '#24465d', issue: '#ffa8bc', issueTint: '#4c293a',
  },
};

const iconPaths = {
  person: 'M15 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zm-8 12v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2',
  system: 'M4 6h22v17H4zM4 10h22M9 15h5m-5 4h11M20 15h1',
  external: 'M5 8h20v14H5zM5 9l10 8L25 9',
  data: 'M5 5h20v20H5zM5 11h20M5 18h20M12 11v14',
};

function xml(text) {
  return String(text).replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;',
  })[ch]);
}

function label(x, y, content, { fill, size = 17, bold = false, center = false, mono = false } = {}) {
  return '<text x="' + x + '" y="' + y + '" fill="' + fill + '" font-size="' + size +
    '" font-weight="' + (bold ? 700 : 500) + '"' + (center ? ' text-anchor="middle"' : '') +
    (mono ? ' font-family="Consolas, Liberation Mono, monospace"' : '') + '>' + xml(content) + '</text>';
}

function rect(x, y, width, height, radius, fill, stroke) {
  return '<rect x="' + x + '" y="' + y + '" width="' + width + '" height="' + height +
    '" rx="' + radius + '" fill="' + fill + '"' + (stroke ? ' stroke="' + stroke + '"' : '') + '/>';
}

function line(path, stroke, dashed = false, width = 2) {
  return '<path d="' + path + '" fill="none" stroke="' + stroke + '" stroke-width="' + width +
    '" stroke-linecap="round" stroke-linejoin="round"' + (dashed ? ' stroke-dasharray="5 4"' : '') + '/>';
}

function badge(x, y, width, content, fill, ink, height = 24) {
  return rect(x, y, width, height, height / 2, fill) +
    label(x + width / 2, y + height / 2 + 5, content, { fill: ink, center: true, size: 13, bold: true });
}

function icon(x, y, type, color, background, scale = 1) {
  return '<g transform="translate(' + x + ' ' + y + ') scale(' + scale + ')">' +
    rect(0, 0, 42, 42, 11, background) +
    '<path d="' + iconPaths[type] + '" transform="translate(6 6)" fill="none" stroke="' + color +
    '" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></g>';
}

function page(width, height, locale, title, description, palette, body) {
  return '<svg xmlns="http://www.w3.org/2000/svg" width="' + width + '" height="' + height +
    '" viewBox="0 0 ' + width + ' ' + height + '" role="img" lang="' + locale +
    '" aria-labelledby="diagram-title diagram-description">' +
    '<title id="diagram-title">' + xml(title) + '</title><desc id="diagram-description">' + xml(description) +
    '</desc><g font-family="Segoe UI, Arial, sans-serif">' +
    rect(0, 0, width, height, 19, palette.paper) + body + '</g></svg>';
}

function metadata(model) {
  return {
    title: model.match(/^\s*accTitle:\s*(.+)$/m)?.[1],
    description: model.match(/^\s*accDescr:\s*(.+)$/m)?.[1],
  };
}

function contextDiagram(model, palette, locale, stage) {
  const english = locale === 'en';
  const { title, description } = metadata(model);
  const nodes = Object.fromEntries([...model.matchAll(/^\s*(\w+)\["(.+?)\s·\s(.+?)"\]\s*$/gm)]
    .map(([, id, name, role]) => [id, { name, role }]));
  const links = [...model.matchAll(/^\s*(\w+)\s*(-->|-\.->)\|"([^"]+)"\|\s*(\w+)\s*$/gm)]
    .map(([, from, arrow, text, to]) => {
      const [action, rule] = text.split(' · ');
      return { from, to, arrow, action, rule };
    });
  const boundary = model.match(/subgraph Team\["(.+?)"\]/)?.[1];
  const draft = stage === '3';
  assert(title && description && (draft || boundary), 'C4 context metadata is required');
  assert.deepEqual(Object.keys(nodes).sort(), draft ? ['C', 'D', 'E', 'N', 'S'] : ['C', 'E', 'N', 'S']);
  const expected = stage === '1' ? [] : draft ? ['E-->S', 'C-->S', 'E-.->N', 'S-.->D'] : ['E-->S', 'C-->S', 'S-->N'];
  assert.deepEqual(links.map(link => link.from + link.arrow + link.to), expected);

  const actor = (id, x) => {
    const { name, role } = nodes[id];
    return rect(x, 126, 252, 75, 14, palette.surface, palette.rule) +
      icon(x + 14, 142, 'person', palette.role, palette.roleTint) +
      label(x + 69, 157, name, { fill: palette.ink, size: 22, bold: true }) +
      label(x + 69, 179, role, { fill: palette.muted, size: 15 });
  };

  const card = (x, y, w, name, type, iconName, color, tint) => (
    rect(x, y, w, 71, 13, palette.surface, color) +
    icon(x + 15, y + 14, iconName, color, tint) +
    label(x + 72, y + 29, name, { fill: palette.ink, size: 24, bold: true }) +
    label(x + 72, y + 51, type, { fill: palette.muted, size: 15 })
  );

  const arrow = (x, y, stop) => line('M' + x + ' ' + y + 'V' + (stop - 5), palette.edge) +
    '<path d="M' + (x - 4) + ' ' + (stop - 7) + 'h8l-4 7z" fill="' + palette.edge + '"/>';

  const caption = (x, y, relation) => rect(x - 122, y, 244, 45, 8, palette.paper) +
    label(x, y + 16, relation.action, { fill: palette.ink, size: 17, center: true, bold: true }) +
    label(x, y + 35, relation.rule, { fill: palette.muted, size: 14, center: true });

  const header = label(24, 40, english ? 'C4 · LEVEL 1 / SYSTEM CONTEXT' : 'C4 · УРОВЕНЬ 1 / КОНТЕКСТ СИСТЕМЫ',
    { fill: palette.system, size: 14, bold: true }) +
    label(24, 80, 'Nexus Service Desk', { fill: palette.ink, size: 36, bold: true });
  const responsibility = y => '<rect x="24" y="' + y + '" width="528" height="130" rx="16" fill="' +
    palette.systemTint + '" stroke="' + palette.system + '" stroke-width="1.5" stroke-dasharray="6 4"/>' +
    badge(185, y + 6, 206, boundary, palette.system, palette.surface);
  const service = y => card(104, y, 368, nodes.S.name, nodes.S.role, 'system', palette.system, palette.systemTint);
  const provider = y => card(78, y, 420, english ? 'Notification provider' : 'Поставщик уведомлений',
    nodes.N.role, 'external', palette.external, palette.externalTint);

  if (stage === '1') {
    const body = header + label(24, 105, english ? 'Actors and team boundary' : 'Участники и граница ответственности',
      { fill: palette.muted, size: 18 }) + actor('E', 24) + actor('C', 300) +
      responsibility(229) + service(268) + provider(388);
    return page(576, 485, locale, title, description, palette, body);
  }

  if (draft) {
    const relation = (x, y, text, issue = false) => rect(x - 111, y - 17, 222, 25, 6,
      issue ? palette.issueTint : palette.paper) + label(x, y, text,
      { fill: issue ? palette.issue : palette.ink, size: 15, center: true, bold: true });
    const body = header + label(24, 105, english ? 'Incorrect draft · two errors' : 'Ошибочный черновик · две ошибки',
      { fill: palette.issue, size: 18, bold: true }) + actor('E', 24) + actor('C', 300) +
      arrow(154, 201, 315) + arrow(420, 201, 315) + relation(154, 255, links[0].action) +
      relation(420, 255, links[1].action) +
      line('M54 201V219H34V475H72M472 351H542V615H478', palette.issue, true) +
      '<path d="M71 471l7 4-7 4zM479 611l-7 4 7 4z" fill="' + palette.issue + '"/>' +
      service(315) + relation(147, 417, links[2].action, true) + provider(440) +
      relation(426, 550, links[3].action, true) +
      card(104, 580, 368, nodes.D.name, nodes.D.role, 'data', palette.issue, palette.issueTint);
    return page(576, 677, locale, title, description, palette, body);
  }

  const body = header + label(24, 105, english ? 'Actors and direct relationships' : 'Участники и прямые связи',
    { fill: palette.muted, size: 18 }) + responsibility(279) +
    actor('E', 24) + actor('C', 300) +
    line('M150 201V271H177V314M426 201V271H399V314', palette.edge) +
    '<path d="M173 311h8l-4 7zM395 311h8l-4 7z" fill="' + palette.edge + '"/>' +
    caption(150, 209, links[0]) + caption(426, 209, links[1]) +
    service(318) + arrow(288, 389, 483) + caption(288, 418, links[2]) + provider(483);

  return page(576, 580, locale, title, description, palette, body);
}

const entityPositions = {
  ACCOUNT: { x: 22, y: 109, width: 240 },
  EQUIPMENT: { x: 338, y: 109, width: 240 },
  REQUEST: { x: 128, y: 310, width: 344 },
  DISPATCH_JOB: { x: 128, y: 605, width: 344 },
};

const optionalFields = new Set(['assignee_id', 'accepted_at']);

function parseDataModel(model) {
  const entities = [...model.matchAll(/^\s*(\w+) \{\s*\n([\s\S]+?)^\s*}/gm)]
    .map(([, name, fields]) => ({
      name,
      fields: fields.trim().split(/\n/).map(field => {
        const [, type, key, flags] = field.trim().match(/^(string|int)\s+(\w+)(?:\s+((?:PK|FK)(?:,\s*(?:PK|FK))?))?$/)
          ?? [];
        assert(type && key, 'Unknown ER field: ' + field);
        return { type: type === 'int' ? 'INTEGER' : 'TEXT', key, flags: flags?.split(/,\s*/) ?? [] };
      }),
    }));
  const links = [...model.matchAll(/^\s*(\w+) ([|o{]+)(\.\.|--)([|o{]+) (\w+) : "([^"]+)"$/gm)]
    .map(([, origin, left, connector, right, target, name]) => ({ origin, left, connector, right, target, name }));
  assert.deepEqual(entities.map(entity => entity.name), ['ACCOUNT', 'EQUIPMENT', 'REQUEST', 'DISPATCH_JOB']);
  assert.deepEqual(links.map(link => [link.origin, link.left, link.connector, link.right, link.target]), [
    ['ACCOUNT', '||', '..', 'o{', 'REQUEST'],
    ['ACCOUNT', '|o', '..', 'o{', 'REQUEST'],
    ['EQUIPMENT', '||', '..', 'o{', 'REQUEST'],
    ['REQUEST', '||', '--', 'o|', 'DISPATCH_JOB'],
  ]);
  return { entities, links };
}

function entityCard(entity, palette) {
  const { x, y, width } = entityPositions[entity.name];
  const headerHeight = 39;
  const rowHeight = 22;
  const height = headerHeight + entity.fields.length * rowHeight + 5;
  const primary = entity.name === 'REQUEST';
  const tint = primary ? palette.systemTint : palette.panel;
  const color = primary ? palette.system : palette.role;
  const fieldRows = entity.fields.map(({ key, type, flags }, index) => {
    const top = y + headerHeight + rowHeight * index;
    const flagsText = flags.map((flag, flagIndex) => {
      const left = x + width - 36 * (flags.length - flagIndex);
      const primaryKey = flag === 'PK';
      return badge(left, top + 1, 28, flag, primaryKey ? palette.primaryTint : palette.foreignTint,
        primaryKey ? palette.primary : palette.foreign, 19);
    }).join('');
    return (index ? line('M' + (x + 11) + ' ' + top + 'H' + (x + width - 11), palette.rule, false, 0.55) : '') +
      label(x + 13, top + 15, key, { fill: palette.ink, size: 15, mono: true, bold: flags.length > 0 }) +
      label(x + (width === 344 ? 165 : 120), top + 15, type + (optionalFields.has(key) ? ' · NULL' : ''),
        { fill: palette.muted, size: 13, mono: true }) + flagsText;
  }).join('');

  return rect(x, y, width, height, 11, palette.surface, palette.rule) +
    rect(x + 1, y + 1, width - 2, 36, 10, tint) +
    icon(x + 8, y + 6, 'data', color, tint, 0.62) +
    label(x + 40, y + 25, entity.name, { fill: color, mono: true, size: 18, bold: true }) +
    fieldRows;
}

function cardinality(symbol) {
  return { '||': '1', '|o': '0..1', 'o|': '0..1', 'o{': '0..N' }[symbol];
}

function relationshipsDiagram(model, palette, locale) {
  const english = locale === 'en';
  const { title, description } = metadata(model);
  assert(title && description, 'ER diagram metadata is required');
  const { entities, links } = parseDataModel(model);
  const edge = (index, path, start, mid, end, field) => {
    const link = links[index];
    const textX = mid[0];
    return line(path, palette.edge, link.connector === '..') +
      badge(start[0] - 22, start[1], 44, cardinality(link.left), palette.panel, palette.ink, 20) +
      badge(end[0] - 22, end[1], 44, cardinality(link.right), palette.panel, palette.ink, 20) +
      rect(textX - 63, mid[1] - 15, 126, field ? 35 : 25, 6, palette.paper) +
      label(textX, mid[1], link.name, { fill: palette.ink, size: 16, center: true, bold: true }) +
      (field ? label(textX, mid[1] + 15, field, { fill: palette.muted, size: 12, center: true, mono: true }) : '');
  };

  const body = label(22, 35, english ? 'M4 · LOGICAL DATA MODEL' : 'М4 · ЛОГИЧЕСКАЯ МОДЕЛЬ ДАННЫХ',
    { fill: palette.system, size: 14, bold: true }) +
    label(22, 70, english ? 'Requests and relationships' : 'Заявки и связи',
      { fill: palette.ink, size: 31, bold: true }) +
    label(22, 94, 'Nexus Service Desk / SQLite',
      { fill: palette.muted, size: 15 }) +
    edge(0, 'M66 197V247H152V310', [66, 208], [107, 247], [152, 287], 'reporter_id') +
    edge(1, 'M214 197V251H299V310', [214, 208], [258, 250], [299, 287], 'assignee_id') +
    edge(2, 'M468 175V247H446V310', [468, 188], [472, 247], [446, 287], 'asset_code') +
    edge(3, 'M300 530V605', [300, 535], [388, 572], [300, 582], '') +
    entities.map(entity => entityCard(entity, palette)).join('') +
    line('M22 722H578', palette.rule, false, 1) +
    badge(22, 731, 28, 'PK', palette.primaryTint, palette.primary, 20) +
    label(57, 746, english ? 'primary key' : 'первичный ключ', { fill: palette.ink, size: 14 }) +
    badge(227, 731, 28, 'FK', palette.foreignTint, palette.foreign, 20) +
    label(262, 746, english ? 'foreign key' : 'внешний ключ', { fill: palette.ink, size: 14 }) +
    label(22, 773, english ? '1 exactly one / 0..1 zero or one / 0..N zero or more'
      : '1 ровно один / 0..1 ноль или один / 0..N ноль и более', { fill: palette.muted, size: 15 }) +
    line('M22 795H47', palette.edge, true) +
    label(57, 800, english ? 'non-identifying' : 'неидентифицирующая', { fill: palette.muted, size: 14 }) +
    line('M227 795H252', palette.edge) +
    label(262, 800, english ? 'identifying' : 'идентифицирующая', { fill: palette.muted, size: 14 });

  return page(600, 819, locale, title, description, palette, body);
}

export function renderC4Er(id, theme, model) {
  const match = /^(?:system-context\.(ru|en)(?:\.([23]))?|data-relationships\.(ru|en))$/.exec(id);
  if (!match) return undefined;
  const palette = palettes[theme];
  assert(palette, 'Unknown engineering visual theme: ' + theme);
  return match[1] ? contextDiagram(model, palette, match[1], match[2] ?? '1') : relationshipsDiagram(model, palette, match[3]);
}
