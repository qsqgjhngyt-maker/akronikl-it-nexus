import {accountLocalStorage,verifiedAccount} from './account-storage.js';
import {accountControlRequest} from './account-control-api.js';
import {isServerAccountOrigin} from './server-account-origin.js';
import {ANALYTICS_KEY,ANALYTICS_PATH,CONSENT_VERSION,EVENT_BATCH,EVENT_LIFETIME_MS,validEvent,uuid} from './learning-analytics-contract.mjs';

const CACHE_KEY = ANALYTICS_KEY+':consent';
const DISMISS_KEY = ANALYTICS_KEY+':dismissed';
const QUEUE_LIMIT = 320;
const STATUS_TTL = 120000;
const BATCH_DELAY = 9000;
const cleanQueue = (queue,now) => (Array.isArray(queue)?queue:[])
  .filter(row => uuid(row?.participant) && validEvent(row.event) && row.event.at >= now-EVENT_LIFETIME_MS).slice(-QUEUE_LIMIT);

export function createLearningOutbox(indexedDB=globalThis.indexedDB) {
  let opening;
  function open() {
    if (!opening) {
      opening = new Promise((resolve,reject) => {
        const request = indexedDB.open('nexus-learning-outbox-v1',1);
        request.onupgradeneeded = () => request.result.createObjectStore('queues');
        request.onsuccess = () => {
          const db = request.result;
          db.onversionchange = () => {db.close(); opening=null};
          resolve(db);
        };
        request.onerror = () => reject(request.error);
        request.onblocked = () => reject(Error('OUTBOX_UNAVAILABLE'));
      }).catch(error => {opening=null;throw error});
    }
    return opening;
  }
  async function access(owner,update) {
    const db = await open();
    const tx = db.transaction('queues',update?'readwrite':'readonly');
    const store = tx.objectStore('queues');
    return new Promise((resolve,reject) => {
      let result;
      const request = store.get(owner);
      request.onsuccess = () => {
        const queue = cleanQueue(request.result || [],Date.now());
        if (!update) {result=queue;return}
        try {
          const next = update(queue);
          if (next.length) store.put(next,owner);
          else store.delete(owner);
        } catch {tx.abort()}
      };
      tx.oncomplete = () => resolve(result);
      tx.onerror = tx.onabort = () => reject(tx.error || Error('OUTBOX_UNAVAILABLE'));
    });
  }
  return {ready:open, read:owner => access(owner), write:access};
}

export const learningAnalyticsRequest = body => accountControlRequest(ANALYTICS_PATH,{method:'POST',body});
export const eraseLearningOutbox = accountId => createLearningOutbox().write(accountId,()=>[]);
function readBrowserChoice(key) {try {return accountLocalStorage().getItem(key)} catch {return null}}
function storeBrowserChoice(key,value) {
  try {
    const storage=accountLocalStorage();
    if (value===null) storage.removeItem(key); else storage.setItem(key,value);
  } catch {}
}

export function createLearningAnalyticsClient({
  readAccount=verifiedAccount,
  request=learningAnalyticsRequest,
  outbox=createLearningOutbox(),
  available=isServerAccountOrigin
}={}) {
  let owner=null,enrollments=[],checked=0,pendingStatus=null,sending=null,timer=0,stage=null,ticker=0,stopped=false;
  const publish = () => globalThis.dispatchEvent(new Event('nexus:learning-consent-changed'));
  const current = captured => !stopped && captured && captured===readAccount() && available();
  async function prune(captured,records) {
    const allowed = new Set(records.filter(item => item.state==='open').map(item => item.id));
    await outbox.write(captured.accountId,queue => queue.filter(row => allowed.has(row.participant)));
  }
  function context() {
    const account=readAccount();
    if (!current(account)) return null;
    if (owner!==account) {
      owner=account;checked=0;enrollments=[];stage=null;
      try {
        const saved=JSON.parse(readBrowserChoice(CACHE_KEY));
        if (saved?.version===CONSENT_VERSION && Array.isArray(saved.enrollments)) enrollments=saved.enrollments;
      } catch {}
    }
    return account;
  }
  function applyStatus(captured,result) {
    if (!current(captured)) return;
    const hadConsent=enrollments.length>0;
    enrollments=result.enrollments;
    checked=Date.now();
    storeBrowserChoice(CACHE_KEY,JSON.stringify({version:CONSENT_VERSION,enrollments}));
    if (enrollments.length) void outbox.ready().catch(()=>{});
    if (hadConsent) void prune(captured,enrollments).catch(()=>{});
    publish();
  }
  function refresh({force=false}={}) {
    const captured=context();
    if (!captured) return Promise.resolve(null);
    if (!force && checked && Date.now()-checked<STATUS_TTL) return Promise.resolve({enrollments});
    if (pendingStatus) return pendingStatus;
    if (globalThis.navigator?.onLine===false) return Promise.resolve(null);
    pendingStatus = request({phase:'status'}).then(result => {
      if (!current(captured)) return null;
      applyStatus(captured,result);
      return result;
    }).finally(() => {pendingStatus=null});
    return pendingStatus;
  }
  function schedule(delay=BATCH_DELAY) {
    if (timer || !enrollments.some(item=>item.state==='open') || globalThis.navigator?.onLine===false) return;
    timer=setTimeout(() => {timer=0;void flush()},delay);
  }
  async function flush() {
    const captured=context();
    if (!captured || sending || navigator.onLine===false || !enrollments.some(item=>item.state==='open')) return;
    const operation=(async()=>{
      await refresh();
      if (!current(captured)) return;
      await prune(captured,enrollments);
      let more=false;
      for (const item of enrollments.filter(row=>row.state==='open')) {
        if (!current(captured)) return;
        const queued=(await outbox.read(captured.accountId)).filter(row=>row.participant===item.id);
        const batch=queued.slice(0,EVENT_BATCH).map(row=>row.event);
        if (!batch.length || !current(captured)) continue;
        const reply=await request({phase:'ingest',consent:CONSENT_VERSION,participantId:item.id,events:batch});
        if (!current(captured)) return;
        const acknowledged=new Set([...reply.accepted,...reply.discarded]);
        await outbox.write(captured.accountId,queue=>queue.filter(row=>row.participant!==item.id || !acknowledged.has(row.event.id)));
        more ||= queued.length>batch.length;
      }
      if (more) schedule(1000);
    })();
    sending=operation;
    try {await operation}
    catch(error) {
      if (current(captured)) {
        if (error.code==='ANALYTICS_NOT_ENROLLED') {
          const result=await refresh({force:true}).catch(()=>null);
          if (result && current(captured)) schedule(1000);
        } else if (error.code!=='SESSION_REQUIRED') schedule(45000);
      }
    } finally {if(sending===operation)sending=null}
  }
  function record(detail,activeMs=null) {
    const captured=context();
    if (!captured || !enrollments.length) return;
    const {courseId,lessonId,stage,locale,kind}=detail;
    const event={id:crypto.randomUUID(),courseId,lessonId,stage,locale,kind,at:Date.now(),
      outcome:detail.outcome??null,activeMs,helpLevel:detail.helpLevel??null};
    if (!validEvent(event)) return;
    const scopes = enrollments.filter(item => item.state==='open' && event.at>=item.consentAt
      && (item.kind==='activity' || item.courseId===courseId && item.lessonId===lessonId && item.locale===locale));
    if (!scopes.length) return;
    void outbox.write(captured.accountId,queue=>current(captured)
      ? cleanQueue([...queue,...scopes.map(item=>({participant:item.id,event}))],Date.now()) : queue)
      .then(()=>schedule()).catch(()=>{});
  }
  function checkpoint() {
    if (!stage?.since) return;
    const now=performance.now(),elapsed=Math.min(30*60000,Math.floor(now-stage.since));
    stage.since=document.hidden?0:now;
    if (elapsed>=1000) record({...stage.detail,kind:'stage-time'},elapsed);
  }
  function endStage() {
    checkpoint();stage=null;clearInterval(ticker);ticker=0;
  }
  function onActivity({detail}) {
    if (!detail || !context() || !enrollments.some(row=>row.state==='open')) return;
    if (detail.kind==='stage-open') {
      const key=[detail.courseId,detail.lessonId,detail.stage,detail.locale].join(':');
      if (stage?.key===key) return;
      endStage();
      stage={detail,key,since:document.hidden?0:performance.now()};
      ticker=setInterval(checkpoint,60000);
    }
    record(detail);
  }
  async function change(body) {
    const captured=context();
    if (!captured) throw Error('SESSION_REQUIRED');
    if (pendingStatus) await pendingStatus.catch(()=>{});
    if (!current(captured)) throw Error('SESSION_REQUIRED');
    const result=await request(body);
    if (!current(captured)) throw Error('SESSION_REQUIRED');
    applyStatus(captured,result);
    if (body.phase === 'withdraw' || result.enrollments.length) await prune(captured,result.enrollments).catch(()=>{});
    return result;
  }
  function install() {
    addEventListener('nexus:learning-activity',onActivity);
    addEventListener('online',()=>{void refresh({force:true}).then(()=>schedule(1000)).catch(()=>{})});
    addEventListener('pagehide',endStage);
    addEventListener('storage',({key})=>{
      if (!key?.endsWith(CACHE_KEY) || !context()) return;
      try {const stored=JSON.parse(readBrowserChoice(CACHE_KEY));enrollments=stored?.version===CONSENT_VERSION&&Array.isArray(stored.enrollments)?stored.enrollments:[]}
      catch {enrollments=[]}
      if (!enrollments.some(item=>item.state==='open')) endStage();
      checked=0;publish();
    });
    document.addEventListener('visibilitychange',()=>{
      if (document.hidden) checkpoint();
      else if (stage) stage.since=performance.now();
    });
    for (const name of ['nexus:session-ending','nexus:session-ended']) addEventListener(name,()=>{
      stopped=true;owner=null;enrollments=[];clearTimeout(timer);timer=0;endStage();publish();
    });
  }
  return {install,refresh,change,endStage,flush,
    snapshot:()=>context()&&checked?{enrollments}:null,
    isDismissed:()=>readBrowserChoice(DISMISS_KEY)===CONSENT_VERSION,
    dismiss:()=>storeBrowserChoice(DISMISS_KEY,CONSENT_VERSION)};
}
