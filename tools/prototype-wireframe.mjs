const copy = {
  ru: {
    title:'Wireframe · регистрация и карточка заявки', description:'Слева форма и результат на широком экране. Справа поиск и сохранённая карточка на телефоне. Подписи полей видны до и после ввода.',
    wide:'Широкий экран · сотрудник', narrow:'Узкий экран · координатор', role:'Учебная роль',
    register:'Новая заявка', actor:'Сотрудник', code:'Код оборудования', details:'Описание неисправности',
    key:'Ключ операции', save:'Сохранить заявку', result:'Результат регистрации', message:'Номер или ошибка',
    search:'Поиск заявки', number:'Номер заявки', find:'Найти', card:'Сохранённая карточка',
    note:'Состояние уведомления', point:'После сохранения откройте карточку по номеру. Статус отправки показан отдельной строкой.',
  },
  en: {
    title:'Wireframe · Registration and request card', description:'A form and its result on a wide screen, then lookup and the saved card on a phone. Each field retains a visible label before and after input.',
    wide:'Wide screen · employee', narrow:'Narrow screen · coordinator', role:'Teaching role',
    register:'New request', actor:'Employee', code:'Equipment code', details:'Fault description',
    key:'Operation key', save:'Save request', result:'Registration result', message:'Number or error',
    search:'Find a request', number:'Request number', find:'Find', card:'Saved request',
    note:'Notification state', point:'Use the saved number to open the card. Its notification state appears on a separate line.',
  },
};
const escape = value => value.replace(/[&<>]/g, point => ({'&':'&amp;', '<':'&lt;', '>':'&gt;'}[point]));

export function prototypeWireframe(locale) {
  const value = copy[locale];
  function svg(theme) {
    const [ground, surface, control, ink, soft, border, accent] = theme === 'day' ?
      ['#edf3f8','#ffffff','#f1f6fa','#132b40','#354e65','#7890a4','#246f68'] :
      ['#0b1927','#11283a','#182f43','#ebf5ff','#acc9da','#648398','#91d9cc'];
    const box = (x,y,width,height,fill=surface,stroke=border,r=8) =>
      `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${r}" fill="${fill}" stroke="${stroke}"/>`;
    const text = (x,y,label,{size=17,weight=500,fill=ink}={}) =>
      `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${fill}">${escape(label)}</text>`;
    const field = (x,y,width,label,sample) =>
      text(x,y,label,{size:17,weight:650}) + box(x,y+10,width,36,control) + text(x+10,y+34,sample,{size:17,fill:soft});
    const button = (x,y,width,label) => box(x,y,width,36,control,accent) + text(x+11,y+24,label,{size:17,weight:650});
    return `<svg xmlns="http://www.w3.org/2000/svg" width="1010" height="538" viewBox="0 0 1010 538" role="img" lang="${locale}" aria-labelledby="title desc"><title id="title">${escape(value.title)}</title><desc id="desc">${escape(value.description)}</desc>
<rect width="1010" height="538" fill="${ground}"/><g font-family="Segoe UI, Arial, sans-serif">
${text(22,31,value.title,{size:22,weight:750})}
${box(22,54,602,424)}${box(645,54,343,424)}
${text(40,84,value.wide,{weight:700})}${text(663,84,value.narrow,{weight:700})}
${box(40,100,566,35,control)}${text(52,123,value.role + ' · ' + value.actor,{size:17,fill:soft})}
${box(663,100,307,35,control)}${text(675,123,value.role,{size:17,fill:soft})}
${box(40,151,330,309)}${box(387,151,219,309)}${box(663,151,307,309)}
${text(54,180,value.register,{size:19,weight:700})}
${field(54,210,142,value.actor,'staff-a')}${field(207,210,149,value.code,'A-17')}
${field(54,284,302,value.details,'…')}${field(54,358,302,value.key,'K-7')}
${button(54,414,181,value.save)}
${text(401,180,value.result,{size:17,weight:700})}
${box(401,202,191,54,control,accent)}${text(413,236,'R-101',{size:25,weight:750,fill:accent})}
${text(401,284,value.message,{size:17,fill:soft})}
${text(677,180,value.search,{size:19,weight:700})}
${field(677,208,190,value.number,'R-101')}${button(880,218,75,value.find)}
${box(677,271,278,172,control)}
${text(691,298,value.card,{weight:700})}${text(691,328,'R-101  ·  A-17',{size:20,weight:750})}
${text(691,364,value.details + ' …',{size:17,fill:soft})}
${text(691,391,value.note,{size:17,fill:soft})}
${box(691,400,95,28,surface,accent,5)}${text(702,420,'PENDING',{size:17,weight:700,fill:accent})}
${text(22,507,value.point,{size:17,fill:soft})}
</g></svg>`;
  }
  return {source:svg('day'), title:value.title, description:value.description, svg};
}
