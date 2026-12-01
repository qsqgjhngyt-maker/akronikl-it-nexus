import assert from 'node:assert/strict';

const colors = {
  day: {
    paper: '#f1f6f8', panel: '#fff', ink: '#122e3d', muted: '#45616d', line: '#b9cbd2',
    accent: '#176776', teal: '#347f8d', tint: '#dfeef2', beyond: '#a94028', warm: '#f8e8df',
  },
  night: {
    paper: '#0c1924', panel: '#142735', ink: '#edf8fc', muted: '#a9c1cd', line: '#465e6d',
    accent: '#a8e4e3', teal: '#5fbac4', tint: '#244150', beyond: '#ffc095', warm: '#492f29',
  },
};

export function renderQ1(id, theme, model) {
  const match = /^quality-attributes\.(ru|en)$/.exec(id);
  if (!match) return undefined;

  const [, lang] = match;
  const ru = lang === 'ru';
  const pick = (russian, english) => ru ? russian : english;
  const durations = model.match(/^\s*bar\s*\[([\d, ]+)\]\s*$/m)?.[1].split(',').map(Number);
  const thresholdLine = model.match(/^\s*line\s*\[([\d, ]+)\]\s*$/m)?.[1].split(',').map(Number);
  const cap = Number(model.match(/^\s*y-axis\s+"[^"]+"\s+0\s*-->\s*(\d+)\s*$/m)?.[1]);
  assert.deepEqual(durations, [75, 100, 120, 150, 200, 201], 'Review the Q1 presentation if the input changes');
  assert.deepEqual(thresholdLine, durations.map(() => 200), 'Review the Q1 threshold if the source changes');
  assert.equal(cap, 240);

  const threshold = thresholdLine[0];
  const inRange = durations.filter(time => time <= threshold).length;
  const percent = new Intl.NumberFormat(lang, { maximumFractionDigits: 1 }).format(inRange / durations.length * 100);
  const objective = 90;
  const c = colors[theme];
  const y = value => 495 - value / cap * 208;
  const thresholdY = y(threshold);
  const metrics = [
    [pick('РЕЗУЛЬТАТ SLI', 'OBSERVED SLI'), percent + '%'],
    [pick('ЦЕЛЬ SLO', 'SLO TARGET'), objective + '%'],
    [pick('В ПРЕДЕЛАХ', 'WITHIN LIMIT'), inRange + '/' + durations.length],
  ];
  const title = pick('Регистрация и чтение заявки', 'Request registration and readback');
  const description = pick(
    'Учебные длительности в мс: 75, 100, 120, 150, 200, 201. Пять из шести не превышают порог 200 мс. Результат 83,3 %, цель 90 % не достигнута.',
    'Synthetic times in ms: 75, 100, 120, 150, 200, 201. Five of six meet the 200 ms limit. The 83.3% result falls short of the 90% target.',
  );
  const axes = [0, 50, 100, 150].map(value => (
    '<path d="M54 ' + y(value) + 'H536" stroke="' + c.line + '" />' +
    '<text x="45" y="' + (y(value) + 5) + '" text-anchor="end" class="axis">' + value + '</text>'
  )).join('');
  const bars = durations.map((value, index) => {
    const x = 95 + 79 * index;
    const top = y(value);
    const passed = value <= threshold;
    const labelY = value >= threshold ? thresholdY - 15 : top - 9;
    return '<g class="attempt">' +
      '<rect x="' + (x - 21) + '" y="' + top + '" width="42" height="' + (495 - top) + '" rx="4" fill="' +
      (passed ? c.teal : c.beyond) + '"/>' +
      (passed ? '' : '<rect x="' + (x - 21) + '" y="' + top + '" width="42" height="' + (495 - top) + '" rx="4" fill="url(#over)"/>') +
      '<rect x="' + (x - 23) + '" y="' + (labelY - 17) + '" width="46" height="23" rx="5" fill="' + c.panel + '"/>' +
      '<text x="' + x + '" y="' + labelY + '" text-anchor="middle" class="number" fill="' + (passed ? c.ink : c.beyond) + '">' +
      value + '</text><text x="' + x + '" y="520" text-anchor="middle" class="axis">' + (index + 1) + '</text></g>';
  }).join('');

  return '<svg xmlns="http://www.w3.org/2000/svg" xml:lang="' + lang +
    '" viewBox="0 0 570 622" role="img" aria-labelledby="q1-title q1-desc">' +
    '<title id="q1-title">' + title + '</title><desc id="q1-desc">' + description + '</desc>' +
    '<defs><pattern id="over" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(28)">' +
    '<path d="M0 0V8" stroke="' + c.panel + '" stroke-opacity=".62" stroke-width="2"/></pattern></defs>' +
    '<style>text{font-family:Arial,sans-serif}.axis{fill:' + c.muted + ';font-size:16px}.number{font-size:17px;font-weight:700}' +
    '.kicker{fill:' + c.accent + ';font-weight:700;font-size:13px;letter-spacing:1.7px}.metric{fill:' + c.ink +
    ';font-size:32px;font-weight:700}.caption{fill:' + c.muted + ';font-size:16px}.title{fill:' + c.ink +
    ';font-size:29px;font-weight:700}</style>' +
    '<rect width="570" height="622" rx="24" fill="' + c.paper + '" />' +
    '<text x="28" y="35" class="kicker">NEXUS / ' + pick('НАБЛЮДАЕМОСТЬ', 'OBSERVABILITY') + ' / Q1</text>' +
    '<text x="28" y="77" class="title">' + title + '</text>' +
    metrics.map(([label, result], index) => {
      const x = 28 + index * 175;
      return '<rect x="' + x + '" y="103" width="164" height="86" rx="11" fill="' + c.panel + '" stroke="' + c.line + '" />' +
        '<text x="' + (x + 13) + '" y="129" class="kicker">' + label + '</text>' +
        '<text x="' + (x + 13) + '" y="170" class="metric">' + result + '</text>';
    }).join('') +
    '<rect x="28" y="201" width="514" height="35" rx="8" fill="' + c.warm + '" />' +
    '<text x="41" y="224" fill="' + c.beyond + '" font-size="17" font-weight="700">' +
    pick('Учебная цель не достигнута', 'Teaching target was not met') + '</text>' +
    '<rect x="28" y="250" width="514" height="311" rx="14" fill="' + c.panel + '" stroke="' + c.line + '" />' +
    '<text x="44" y="277" class="axis">' + pick('Время, мс', 'Time, ms') + '</text>' +
    '<text x="525" y="277" text-anchor="end" fill="' + c.beyond + '" class="number">' +
    pick('Порог 200 мс', '200 ms limit') + '</text>' +
    axes + bars + '<path d="M54 ' + thresholdY + 'H536" stroke="' + c.ink + '" stroke-width="2.4" stroke-dasharray="7 5" />' +
    '<rect x="65" y="539" width="14" height="14" rx="3" fill="' + c.teal + '"/><text x="86" y="551" class="axis">' +
    pick('До порога включительно', 'At or under limit') +
    '</text><rect x="337" y="539" width="14" height="14" rx="3" fill="' + c.beyond +
    '"/><rect x="337" y="539" width="14" height="14" rx="3" fill="url(#over)"/><text x="358" y="551" class="axis">' +
    pick('Выше порога', 'Above limit') + '</text>' +
    '<text x="28" y="592" class="caption">' +
    pick('Синтетические данные · не замеры рабочего Nexus', 'Synthetic data · not production Nexus measurements') +
    '</text></svg>';
}
