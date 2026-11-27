import {allowedHash} from '../platform/catalog.js';
import {createCloudSettingsBroker} from '../tutor/cloud-settings-broker.js';
import {SERVER_ACCOUNT_ORIGIN} from '../../core/server-account-origin.js';
import {brainLessonHash} from '../brain/bridge.mjs';
// Лёгкая точка интеграции. Core/индекс/CSS не входят в стартовый граф Nexus.
export function createAssistantBridge(options) {
  const {root, windowRef = globalThis.window, documentRef = globalThis.document,
    loadPanel = () => import('./panel.js')} = options;
  let generation = 0, active = null, disposed = false, opening = false;
  const listeners = new AbortController();
  const ready = () => {try {return options.readReady ? options.readReady() === true : true;} catch {return false;}};
  function invalidate() {
    generation++; opening = false;
    active?.dispose(); active = null;
    root.querySelectorAll('[data-akronikl-open]').forEach(button => button.removeAttribute('aria-busy'));
  }
  async function open(trigger) {
    if (disposed || opening || !root.isConnected || !ready()) return;
    if (active) {active.focus(); return;}
    const identity = options.readIdentity(), hash = windowRef.location.hash;
    if (!options.publicMode && identity == null) return;
    const currentGeneration = ++generation;
    opening = true; trigger?.setAttribute('aria-busy','true');
    try {
      const module = await loadPanel();
      if (disposed || currentGeneration !== generation || !root.isConnected || !ready() ||
          options.readIdentity() !== identity || windowRef.location.hash !== hash) return;
      const cloudBroker=options.cloudBroker??(!options.publicMode&&identity?.accountId&&windowRef.location.origin===SERVER_ACCOUNT_ORIGIN?createCloudSettingsBroker({origin:SERVER_ACCOUNT_ORIGIN,readIdentity:options.readIdentity,windowRef}):null);
      active = module.openAssistantPanel({...options,cloudBroker, trigger,
        onDispose:() => {active = null;}, onNavigate:target => {
          if (currentGeneration !== generation) return;
          if(target?.kind==='brain-lesson'){
            const hash=brainLessonHash(target);
            if(!hash)return false;
            invalidate();windowRef.location.hash=hash;return true;
          }
          invalidate();
          // target прошёл navigation.propose; только канонический маршрут, не URL источника.
          if(target?.kind==='platform' && allowedHash(target.hash)){windowRef.location.hash=target.hash;return true;}
          if (['onec','1c-enterprise'].includes(target?.courseId) && typeof target.lessonId==='string' && target.lessonId.startsWith(target.courseId+'.') && /^[a-z0-9.-]+$/.test(target.lessonId) && /^(overview|theory-[1-9][0-9]?|examples|walkthrough|practice|lab|diagnostics|review|diagram|step-[a-z0-9-]+)$/.test(target.sectionId||'overview')) {
            windowRef.location.hash='#'+new URLSearchParams({course:target.courseId,lesson:target.lessonId,section:target.sectionId||'overview'});return true;
          }
          if (target?.courseId === 'cpp' && /^cpp\.[a-z0-9.-]+$/.test(target.lessonId))
            windowRef.location.hash = '#course=cpp&lesson=' + encodeURIComponent(target.lessonId);
        }});
    } catch {
      if (currentGeneration === generation && trigger?.isConnected) {
        const notice = documentRef.createElement('p'); notice.setAttribute('role','status');
        notice.dataset.akroniklLoadError = '';
        notice.textContent = options.readLocale() === 'en' ? 'Assistant unavailable. Prepare offline resources or retry online.' : 'Помощник недоступен. Подготовьте офлайн-ресурсы или повторите при подключении.';
        root.querySelector('[data-akronikl-load-error]')?.remove(); trigger.after(notice);
      }
    } finally {if (currentGeneration === generation) opening = false; trigger?.removeAttribute('aria-busy');}
  }
  root.addEventListener('click', event => {
    const trigger = event.target.closest?.('[data-akronikl-open],#askAkronikl');
    if (!trigger || !root.contains(trigger) || trigger.disabled) return;
    event.preventDefault(); event.stopPropagation(); void open(trigger);
  }, {capture:true, signal:listeners.signal});
  for (const type of ['hashchange','pagehide','nexus:session-ended','nexus:context-invalidated'])
    windowRef.addEventListener(type, invalidate, {capture:true, signal:listeners.signal});
  // Смена языка, в том числе без hashchange, отменяет прежние результаты.
  documentRef.addEventListener('change', event => {
    if (['uiLocale','mentorLocale','courseLocale','materialLocale'].includes(event.target.id)) invalidate();
  }, {capture:true, signal:listeners.signal});
  return Object.freeze({open, invalidate, dispose(){disposed = true; invalidate(); listeners.abort();}});
}
