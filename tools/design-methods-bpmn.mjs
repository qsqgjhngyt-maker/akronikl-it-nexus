import assert from 'node:assert/strict';

const box = (id, type, lane, x, y, ru, en) => ({id, type, lane, x, y, ru, en,
  w:type === 'task' ? 152 : type.endsWith('Gateway') ? 44 : 32,
  h:type === 'task' ? 54 : type.endsWith('Gateway') ? 44 : 32});
const task = (id, ...args) => box(id, 'task', ...args);
const start = (id, ...args) => box(id, 'startEvent', ...args);
const end = (id, ...args) => box(id, 'endEvent', ...args);
const choice = (id, ...args) => box(id, 'exclusiveGateway', ...args);
const split = (id, ...args) => box(id, 'parallelGateway', ...args);
const waitForOutcome = (id, ...args) => box(id, 'eventBasedGateway', ...args);
const catchEvent = (id, event, ...args) => ({...box(id, 'intermediateCatchEvent', ...args), event});
const lane = (id, y, h, ru, en) => ({id, y, h, ru, en});
const edge = (from, to, points, ru = '', en = '', label = null) => ({from, to, points, ru, en, label});

const models = {
  'as-is-workflow': {
    title:{ru:'BPMN AS-IS · ручная регистрация и отправка',en:'BPMN AS-IS · Manual registration and dispatch'},
    description:{ru:'Три дорожки мастерской и внешний пул. Координатор ведёт бумажный журнал, диспетчер фиксирует ответ или отсутствие ответа.',
      en:'Three workshop lanes and an external pool. The coordinator keeps a paper log and the dispatcher records the answer or its absence.'},
    w:1235, providerY:493,
    lanes:[lane('Employee',32,110,'Сотрудник','Employee'),lane('Coordinator',142,110,'Координатор','Coordinator'),
      lane('Dispatcher',252,200,'Диспетчер','Dispatcher')],
    nodes:[start('Start','Employee',105,85,'',''),task('Report','Employee',244,85,'Сообщить код\nи описание','Report code\nand description'),
      task('Log','Coordinator',450,193,'Внести заявку\nв журнал','Enter request\nin the log'),
      task('Assign','Coordinator',630,193,'Назначить\nномер','Assign\na number'),
      task('Send','Dispatcher',789,303,'Передать номер\nпоставщику','Send the number\nto the provider'),
      choice('Reply','Dispatcher',921,303,'Есть ответ?','Reply received?'),
      task('NoteAck','Dispatcher',1053,285,'Отметить\nответ','Record\nthe reply'),
      task('NoteFailure','Dispatcher',1053,391,'Отметить\nсбой или ожидание','Note failure\nor waiting'),
      end('EndReply','Dispatcher',1180,285,'',''),end('EndFailure','Dispatcher',1180,391,'','')],
    flows:[edge('Start','Report',[[121,85],[168,85]]),edge('Report','Log',[[320,85],[353,85],[353,193],[374,193]]),
      edge('Log','Assign',[[526,193],[554,193]]),edge('Assign','Send',[[706,193],[709,193],[709,303],[713,303]]),
      edge('Send','Reply',[[865,303],[899,303]]),edge('Reply','NoteAck',[[943,303],[958,303],[958,285],[977,285]],'Да','Yes',[961,271]),
      edge('Reply','NoteFailure',[[921,325],[921,391],[977,391]],'Нет','No',[945,382]),
      edge('NoteAck','EndReply',[[1129,285],[1164,285]]),edge('NoteFailure','EndFailure',[[1129,391],[1164,391]])],
    messages:[edge('Send','Provider',[[789,330],[789,493]],'Номер заявки','Request number',[782,472])],
  },
  'to-be-process': {
    title:{ru:'BPMN TO-BE · регистрация, поиск и отправка',en:'BPMN TO-BE · Registration, lookup and dispatch'},
    description:{ru:'Повтор и конфликт идут отдельными ветвями. После совместной записи ответ о регистрации и отправка независимы. Диспетчер ждёт подтверждения, отказа до приёма или окончания ожидания. Поиск запускается отдельно.',
      en:'Replay and conflict follow separate branches. After joint commitment the registration reply and dispatch are independent. Dispatch waits for acknowledgement, rejection before acceptance, or expiry. Lookup starts separately.'},
    w:1525, providerY:838,
    lanes:[lane('Employee',32,100,'Сотрудник','Employee'),lane('Service',132,258,'Сервис','Service'),
      lane('Coordinator',390,104,'Координатор','Coordinator'),lane('Dispatcher',494,300,'Диспетчер','Dispatcher')],
    nodes:[start('Start','Employee',105,79,'',''),task('Submit','Employee',248,79,'Подать заявку\nс ключом','Submit a request\nwith a key'),
      task('Match','Service',410,249,'Сверить автора,\nключ и поля','Match actor, key\nand input fields'),
      choice('Result','Service',573,249,'Какой результат?','Which result?'),
      task('Replay','Service',794,166,'Вернуть\nпрежний номер','Return the\nprior number'),end('EndReplay','Service',914,166,'',''),
      task('Conflict','Service',794,237,'Вернуть отказ\nбез записи','Return a conflict\nwithout writing'),end('EndConflict','Service',914,237,'',''),
      task('Save','Service',794,334,'Сохранить заявку\nи задачу PENDING','Commit request\nand PENDING job'),
      split('Independent','Service',982,334,'',''),task('Reply','Service',1166,334,'Выдать\nномер заявки','Return the\nrequest number'),end('EndReply','Service',1310,334,'',''),
      start('LookupStart','Coordinator',108,440,'',''),task('Lookup','Coordinator',279,440,'Найти заявку\nпо номеру','Find a request\nby its number'),end('LookupEnd','Coordinator',430,440,'',''),
      task('Dispatch','Dispatcher',982,626,'Отправить\nтолько номер','Dispatch the\nnumber only'),
      waitForOutcome('Wait','Dispatcher',1100,626,'Ждать исхода','Wait for outcome'),
      catchEvent('Ack','message','Dispatcher',1213,535,'Есть подтверждение','Acknowledged'),
      catchEvent('Rejected','message','Dispatcher',1213,626,'Отказ до приёма','Rejected before acceptance'),
      catchEvent('Uncertain','timer','Dispatcher',1213,738,'Время ожидания истекло','Wait expired'),
      task('Accepted','Dispatcher',1330,535,'Записать\nACCEPTED','Record\nACCEPTED'),end('EndAck','Dispatcher',1440,535,'',''),
      task('Pending','Dispatcher',1330,626,'Оставить\nPENDING','Keep\nPENDING'),end('EndPending','Dispatcher',1440,626,'',''),
      task('Reconcile','Dispatcher',1330,738,'PENDING:\nначать сверку','PENDING:\nstart reconciliation'),end('EndUncertain','Dispatcher',1440,738,'','')],
    flows:[edge('Start','Submit',[[121,79],[172,79]]),edge('Submit','Match',[[324,79],[340,79],[340,209],[410,209],[410,222]]),
      edge('Match','Result',[[486,249],[551,249]]),edge('Result','Replay',[[573,227],[573,166],[718,166]],'Точный повтор','Exact replay',[646,157]),
      edge('Result','Conflict',[[595,249],[673,249],[673,237],[718,237]],'Поля отличаются','Different fields',[657,224]),
      edge('Result','Save',[[573,271],[573,334],[718,334]],'Новая операция','New operation',[646,325]),
      edge('Replay','EndReplay',[[870,166],[898,166]]),edge('Conflict','EndConflict',[[870,237],[898,237]]),
      edge('Save','Independent',[[870,334],[960,334]]),edge('Independent','Reply',[[1004,334],[1090,334]]),edge('Reply','EndReply',[[1242,334],[1294,334]]),
      edge('LookupStart','Lookup',[[124,440],[203,440]]),edge('Lookup','LookupEnd',[[355,440],[414,440]]),
      edge('Independent','Dispatch',[[982,356],[982,599]]),edge('Dispatch','Wait',[[1058,626],[1078,626]]),
      edge('Wait','Ack',[[1100,604],[1100,535],[1197,535]]),
      edge('Wait','Rejected',[[1122,626],[1197,626]]),
      edge('Wait','Uncertain',[[1100,648],[1100,738],[1197,738]]),
      edge('Ack','Accepted',[[1229,535],[1254,535]]),edge('Rejected','Pending',[[1229,626],[1254,626]]),
      edge('Uncertain','Reconcile',[[1229,738],[1254,738]]),
      edge('Accepted','EndAck',[[1406,535],[1424,535]]),edge('Pending','EndPending',[[1406,626],[1424,626]]),
      edge('Reconcile','EndUncertain',[[1406,738],[1424,738]])],
    messages:[edge('Dispatch','Provider',[[982,653],[982,838]],'Номер заявки','Request number',[976,823]),
      edge('Provider','Ack',[[1492,838],[1492,505],[1213,505],[1213,519]]),
      edge('Provider','Rejected',[[1478,838],[1478,585],[1213,585],[1213,610]])],
  },
};

const xml = value => String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&apos;'}[ch]));
const name = (item, locale) => (item[locale] || '').replaceAll('\n',' ');
const bounds = (x, y, w, h) => `<dc:Bounds x="${x}" y="${y}" width="${w}" height="${h}"/>`;
const shape = (id, x, y, w, h, horizontal = false) => `<bpmndi:BPMNShape id="DI_${id}" bpmnElement="${id}"${horizontal ? ' isHorizontal="true"' : ''}>${bounds(x,y,w,h)}</bpmndi:BPMNShape>`;

export function designBpmn(slug, locale) {
  const model = models[slug];
  if (!model) return null;
  const {nodes, lanes, flows, messages, w, providerY} = model;
  const title = model.title[locale], description = model.description[locale];
  const ids = new Set(nodes.map(node => node.id));
  assert.equal(ids.size,nodes.length);
  assert(flows.every(({from,to})=>ids.has(from)&&ids.has(to)));
  assert(messages.every(({from,to})=>(from==='Provider'&&ids.has(to))||(ids.has(from)&&to==='Provider')));
  const expandedFlows = flows.map((flow,index)=>({...flow,id:'Sequence'+(index+1)}));
  const expandedMessages = messages.map((flow,index)=>({...flow,id:'Message'+(index+1)}));
  const flowXml = (flow,type) => `<bpmn:${type} id="${flow.id}" sourceRef="${flow.from}" targetRef="${flow.to}"${name(flow,locale)?` name="${xml(name(flow,locale))}"`:''}/>`;
  const edgeXml = ({id,points}) => `<bpmndi:BPMNEdge id="DI_${id}" bpmnElement="${id}">${points.map(([x,y])=>`<di:waypoint x="${x}" y="${y}"/>`).join('')}</bpmndi:BPMNEdge>`;
  const outerHeight = lanes.at(-1).y + lanes.at(-1).h - 32;
  const source = `<?xml version="1.0" encoding="UTF-8"?>
<bpmn:definitions xmlns:bpmn="http://www.omg.org/spec/BPMN/20100524/MODEL" xmlns:bpmndi="http://www.omg.org/spec/BPMN/20100524/DI" xmlns:dc="http://www.omg.org/spec/DD/20100524/DC" xmlns:di="http://www.omg.org/spec/DD/20100524/DI" id="NexusDefinitions" targetNamespace="urn:nexus:design-methods:workshop">
 <bpmn:collaboration id="Collaboration">
  <bpmn:participant id="Workshop" name="Nexus Service Desk" processRef="Process"/>
  <bpmn:participant id="Provider" name="${locale==='ru'?'Поставщик уведомлений':'Notification provider'}"/>
  ${expandedMessages.map(flow=>flowXml(flow,'messageFlow')).join('\n  ')}
 </bpmn:collaboration>
 <bpmn:process id="Process" name="${xml(title)}" isExecutable="false">
  <bpmn:documentation>${xml(description)}</bpmn:documentation>
  <bpmn:laneSet id="LaneSet">
  ${lanes.map(item=>`<bpmn:lane id="${item.id}" name="${xml(name(item,locale))}">${nodes.filter(node=>node.lane===item.id).map(node=>`<bpmn:flowNodeRef>${node.id}</bpmn:flowNodeRef>`).join('')}</bpmn:lane>`).join('\n  ')}
  </bpmn:laneSet>
  ${nodes.map(node=>`<bpmn:${node.type} id="${node.id}" name="${xml(name(node,locale))}">${expandedFlows.filter(flow=>flow.to===node.id).map(flow=>`<bpmn:incoming>${flow.id}</bpmn:incoming>`).join('')}${expandedFlows.filter(flow=>flow.from===node.id).map(flow=>`<bpmn:outgoing>${flow.id}</bpmn:outgoing>`).join('')}${node.event ? `<bpmn:${node.event}EventDefinition/>` : ''}</bpmn:${node.type}>`).join('\n  ')}
  ${expandedFlows.map(flow=>flowXml(flow,'sequenceFlow')).join('\n  ')}
 </bpmn:process>
 <bpmndi:BPMNDiagram id="Diagram"><bpmndi:BPMNPlane id="Plane" bpmnElement="Collaboration">
  ${shape('Workshop',18,32,w-36,outerHeight,true)}
  ${shape('Provider',18,providerY,w-36,52,true)}
  ${lanes.map(item=>shape(item.id,49,item.y,w-67,item.h,true)).join('\n  ')}
  ${nodes.map(item=>shape(item.id,item.x-item.w/2,item.y-item.h/2,item.w,item.h)).join('\n  ')}
  ${[...expandedFlows,...expandedMessages].map(edgeXml).join('\n  ')}
 </bpmndi:BPMNPlane></bpmndi:BPMNDiagram>
</bpmn:definitions>`;
  return {source,title,description,svg(theme){
    const [bg,panel,stripe,ink,border,active,taskColor] = theme==='day' ?
      ['#f3f7fb','#ffffff','#edf4fa','#163249','#627f95','#276c68','#e5f4f2'] :
      ['#0b1927','#11283a','#142d42','#e7f4ff','#7793a6','#8bdccc','#1c4451'];
    const h = providerY + 77;
    const text = (x,y,value,extra='') => `<text x="${x}" y="${y}" ${extra}>${xml(value)}</text>`;
    const lines = (x,y,value) => value.split('\n').map((line,i,all)=>text(x,y+(i-(all.length-1)/2)*18+5,line,'font-size="16" font-weight="600"')).join('');
    const path = (item, message) => `<polyline points="${item.points.map(pair=>pair.join(',')).join(' ')}" fill="none" stroke="${message?active:border}" stroke-width="2" ${message?'stroke-dasharray="6 5" marker-start="url(#origin)" marker-end="url(#open)"':'marker-end="url(#arrow)"'}/>` +
      (item.label?text(...item.label,name(item,locale),'font-size="13" font-weight="650"'+(message?' text-anchor="end"':'')): '');
    const outlines = lanes.map((item,i)=>`<rect x="18" y="${item.y}" width="${w-36}" height="${item.h}" fill="${i%2?stripe:panel}" stroke="${border}"/>`+
      `<rect x="18" y="${item.y}" width="48" height="${item.h}" fill="${stripe}" stroke="${border}"/>`+
      text(42,item.y+item.h/2+4,name(item,locale),`font-size="13" font-weight="700" transform="rotate(-90 42 ${item.y+item.h/2})"`)).join('');
    const blocks = nodes.map(item=>{
      const {x,y,w,h,type}=item;
      if(type==='task') return `<rect x="${x-w/2}" y="${y-h/2}" width="${w}" height="${h}" rx="9" fill="${taskColor}" stroke="${active}" stroke-width="1.6"/>`+lines(x,y,item[locale]);
      if(type.endsWith('Event')) {
        const outer = `<circle cx="${x}" cy="${y}" r="16" fill="${panel}" stroke="${active}" stroke-width="${type==='endEvent'?3.5:1.8}"/>`;
        if (!item.event) return outer;
        const symbol = item.event==='timer' ?
          `<circle cx="${x}" cy="${y}" r="7" fill="none" stroke="${active}"/><path d="M${x},${y-4} v4 l3,2" fill="none" stroke="${active}"/>` :
          `<path d="M${x-7},${y-5} h14 v10 h-14 Z m0,0 l7,5 7,-5" fill="none" stroke="${active}"/>`;
        return outer+`<circle cx="${x}" cy="${y}" r="12" fill="none" stroke="${active}"/>`+symbol+
          text(x,y+34,item[locale],'font-size="13"');
      }
      return `<path d="M${x},${y-22} L${x+22},${y} L${x},${y+22} L${x-22},${y} Z" fill="${taskColor}" stroke="${active}" stroke-width="2"/>`+
        (type==='eventBasedGateway' ? `<circle cx="${x}" cy="${y}" r="12" fill="none" stroke="${active}"/><circle cx="${x}" cy="${y}" r="9" fill="none" stroke="${active}"/><path d="M${x},${y-6} l5,4 -2,6 h-6 l-2,-6 Z" fill="none" stroke="${active}"/>` : text(x,y+6,type==='parallelGateway'?'+':'×','font-size="22" font-weight="700"')) +
        (item[locale]?text(x-(type==='eventBasedGateway'?10:29),y+40,item[locale],'font-size="13" text-anchor="end"'):'');
    }).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" lang="${locale}" aria-labelledby="title description"><title id="title">${xml(title)}</title><desc id="description">${xml(description)}</desc><defs><marker id="arrow" markerWidth="8" markerHeight="7" refX="7" refY="3.5" orient="auto"><path d="M0 0L8 3.5L0 7Z" fill="${border}"/></marker><marker id="open" markerWidth="9" markerHeight="7" refX="8" refY="3.5" orient="auto"><path d="M1 1L8 3.5L1 6Z" fill="${panel}" stroke="${active}"/></marker><marker id="origin" markerWidth="8" markerHeight="8" refX="4" refY="4"><circle cx="4" cy="4" r="2.5" fill="${panel}" stroke="${active}"/></marker></defs><rect width="${w}" height="${h}" fill="${bg}"/><g fill="${ink}" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif">${text(w/2,23,title,'font-weight="700" font-size="18"')}${outlines}<rect x="18" y="${providerY}" width="${w-36}" height="52" rx="1" fill="${stripe}" stroke="${border}"/>${text(w/2,providerY+32,locale==='ru'?'Поставщик уведомлений':'Notification provider','font-weight="650" font-size="16"')}${flows.map(item=>path(item,false)).join('')}${messages.map(item=>path(item,true)).join('')}${blocks}</g></svg>`;
  }};
}
