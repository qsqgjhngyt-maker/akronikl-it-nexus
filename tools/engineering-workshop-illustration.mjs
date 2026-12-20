const light = {
  paper: '#f0f5fa', floor: '#e4edf3', grid: '#c1d2de', ink: '#172d43', muted: '#405a70',
  panel: '#fff', teal: '#247e83', tealFace: '#77b7b2', tealTint: '#d7ece9',
  blue: '#315573', blueFace: '#789ab2', amber: '#9f481d', warm: '#f5dcba',
  wood: '#c99870', woodFace: '#926a53',
};
const dark = {
  paper: '#0e1b27', floor: '#182d3d', grid: '#354f61', ink: '#f0f8fe', muted: '#b7ccdb',
  panel: '#152838', teal: '#89ddd4', tealFace: '#348a85', tealTint: '#2e696c',
  blue: '#9bc3df', blueFace: '#496b89', amber: '#ffbc8b', warm: '#72513f',
  wood: '#bf8c68', woodFace: '#806259',
};

export function workshopIllustration(locale) {
  return locale === 'ru' ? {
    type: 'diagram',
    title: 'Учебная мастерская · от оборудования к карточке',
    description: 'Сотрудник замечает шум у установки A-17. Координатор ищет карточку R-101 по номеру. Где возникла проблема, известно от сотрудника, а факт записи проверяется в сервисе заявок.',
  } : {
    type: 'diagram',
    title: 'Training workshop · from equipment to a request record',
    description: 'An employee notices a noise from equipment A-17. The coordinator looks up R-101 by number. The employee identifies the problem and the request service is used to verify the saved record.',
  };
}

export function renderWorkshop(id, theme, model) {
  const match = /^system-context\.(ru|en)\.workshop$/.exec(id);
  if (!match) return undefined;
  const [, locale] = match;
  const copy = workshopIllustration(locale);
  if (model !== JSON.stringify(copy)) throw new Error('Workshop illustration source drift');
  const ru = locale === 'ru';
  const t = (russian, english) => ru ? russian : english;
  const c = theme === 'day' ? light : dark;
  const plate = (x, y, label, value, color) => '<g transform="translate(' + x + ' ' + y + ')"><rect width="220" height="61" rx="9" fill="' + c.panel +
    '" stroke="' + c.grid + '"/><rect x="9" y="11" width="4" height="39" rx="2" fill="' + color + '"/>' +
    '<text x="25" y="27" class="role">' + label + '</text><text x="25" y="47" class="label">' + value + '</text></g>';
  const person = (x, y, shirt) => '<g transform="translate(' + x + ' ' + y + ')">' +
    '<ellipse cy="97" rx="24" ry="9" fill="' + c.ink + '" opacity=".12"/>' +
    '<path d="M-9 61V89L-15 94M8 61V89L15 94" fill="none" stroke="' + c.blueFace + '" stroke-width="9" stroke-linecap="round"/>' +
    '<path d="M-19 35L-11 24H11L19 35L15 66H-15Z" fill="' + shirt + '"/>' +
    '<path d="M-15 36L-25 51M15 36L27 49" fill="none" stroke="' + shirt + '" stroke-width="8" stroke-linecap="round"/>' +
    '<path d="M-25 51L-28 56M27 49L31 50" fill="none" stroke="' + c.warm + '" stroke-width="6" stroke-linecap="round"/>' +
    '<circle cy="12" r="12" fill="' + c.warm + '"/><path d="M-12 13V8Q-10-5 3 0Q13 2 12 12H7Q3 7-6 9L-8 13Z" fill="' + c.ink + '"/></g>';

  return '<svg xmlns="http://www.w3.org/2000/svg" xml:lang="' + locale +
    '" viewBox="0 0 640 426" role="img" aria-labelledby="work-title work-desc">' +
    '<title id="work-title">' + copy.title + '</title><desc id="work-desc">' + copy.description + '</desc>' +
    '<style>text{font-family:Arial,sans-serif}.heading{fill:' + c.ink + ';font-size:28px;font-weight:700}' +
    '.role{fill:' + c.ink + ';font-size:18px;font-weight:700}.label{fill:' + c.muted + ';font-size:15px}</style>' +
    '<rect width="640" height="426" rx="23" fill="' + c.paper + '"/>' +
    '<text x="29" y="36" fill="' + c.teal + '" font-size="13" font-weight="700" letter-spacing="1.75">' +
    t('NEXUS / ПРЕДМЕТНАЯ ОБЛАСТЬ', 'NEXUS / WORKSHOP CONTEXT') + '</text>' +
    '<text x="29" y="73" class="heading">' + t('Что происходит в мастерской', 'What happens in the workshop') + '</text>' +
    '<path d="M48 225L310 100L594 233L332 350Z" fill="' + c.floor + '" stroke="' + c.grid + '" stroke-width="1.5"/>' +
    '<path d="M101 251L366 126M155 276L424 153M215 302L481 180M276 329L535 205M101 198L388 325M160 170L440 302M215 145L495 278M270 120L549 253" fill="none" stroke="' + c.grid + '" opacity=".65"/>' +
    '<path d="M132 237L229 282L325 237L227 192Z" fill="' + c.ink + '" opacity=".12"/>' +
    '<path d="M146 190L230 228L307 191L223 151Z" fill="' + c.wood + '" stroke="' + c.woodFace + '"/>' +
    '<path d="M146 190V202L230 240V228ZM230 228V240L307 203V191Z" fill="' + c.woodFace + '"/>' +
    '<path d="M152 201V229M231 239V267M301 203V229" stroke="' + c.woodFace + '" stroke-width="8" stroke-linecap="round"/>' +
    '<path d="M177 190L221 211L264 191L222 170Z" fill="' + c.tealFace + '" stroke="' + c.teal + '"/>' +
    '<path d="M187 166L217 183L251 168L222 152Z" fill="' + c.tealTint + '" stroke="' + c.teal + '"/>' +
    '<path d="M187 166V191L217 207V182Z" fill="' + c.tealFace + '" stroke="' + c.teal + '"/>' +
    '<path d="M217 183V206L251 190V168Z" fill="' + c.blueFace + '" stroke="' + c.teal + '"/>' +
    '<path d="M224 185L244 175M224 191L244 181M224 197L244 187" stroke="' + c.tealTint + '" stroke-width="1.5"/>' +
    '<path d="M180 159Q170 153 180 146M171 168Q154 156 169 139" stroke="' + c.amber + '" stroke-width="3" fill="none" stroke-linecap="round"/>' +
    '<rect x="244" y="147" width="49" height="24" rx="5" fill="' + c.panel + '" stroke="' + c.grid + '"/>' +
    '<text x="268" y="164" text-anchor="middle" fill="' + c.ink + '" font-size="14" font-weight="700">A-17</text>' +
    person(136, 203, c.tealFace) +
    '<path d="M347 260L425 304L516 260L439 217Z" fill="' + c.ink + '" opacity=".12"/>' +
    '<path d="M341 215L421 253L496 219L417 180Z" fill="' + c.wood + '" stroke="' + c.woodFace + '"/>' +
    '<path d="M341 215V226L421 264V253ZM421 253V264L496 230V219Z" fill="' + c.woodFace + '"/>' +
    '<path d="M348 226V254M421 264V293M491 230V256" stroke="' + c.woodFace + '" stroke-width="8" stroke-linecap="round"/>' +
    '<path d="M375 210L418 229L452 214L409 194Z" fill="' + c.blueFace + '" stroke="' + c.ink + '"/>' +
    '<path d="M375 210L418 229V199L375 179Z" fill="' + c.ink + '" stroke="' + c.blue + '"/>' +
    '<path d="M380 185L413 201V223L380 207Z" fill="' + c.tealTint + '"/>' +
    '<path d="M385 195L406 206M385 201L401 209" stroke="' + c.teal + '" stroke-width="2"/>' +
    '<rect x="445" y="176" width="57" height="24" rx="5" fill="' + c.panel + '" stroke="' + c.grid + '"/>' +
    '<text x="473" y="193" text-anchor="middle" fill="' + c.ink + '" font-size="14" font-weight="700">R-101</text>' +
    person(491, 224, c.blueFace) +
    plate(37, 349, t('Сотрудник', 'Employee'), t('Сообщает о шуме у A-17', 'Reports a noise from A-17'), c.teal) +
    plate(383, 349, t('Координатор', 'Coordinator'), t('Ищет запись R-101', 'Looks up record R-101'), c.blue) +
    '</svg>';
}
