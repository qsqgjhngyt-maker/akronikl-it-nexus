import {INTRO_KEY,INTRO_ENTRY_AUTOPLAY_KEY,readIntroPreference,saveIntroPreference,introVariant,staticIntro,readIntroHandoff,consumeIntroHandoff,readEntryIntroAutoplay,saveEntryIntroAutoplay,shouldAutoplayEntryIntro} from './startup-intro-policy.js';
import {prepareIntroCover,releaseIntroCover,introCoverDismissed} from './startup-intro-cover.js';
import {INTRO_ASSETS as INTRO_MEDIA,INTRO_VIDEO_BASE,introVideoURL,introMediaQuality} from './startup-intro-assets.js';
import {waitForIntroBuffer,introBufferedAhead} from './startup-intro-buffer.js';
import {installIntroEntryReturn,consumeIntroEntryReturn,observeEntryIntroAuthIntent} from './startup-intro-entry-return.js';

let installed=false,active=null,stylesReady,mediaBase=INTRO_VIDEO_BASE;
const media=name=>new URL('../intro-media/'+INTRO_MEDIA[name.startsWith('mobile')?'mobile':'desktop'].version+'/'+name,import.meta.url).href;
const preference=()=>{try{return readIntroPreference(localStorage)}catch{return readIntroPreference({getItem(){throw Error()}})}};
const persist=value=>{try{return saveIntroPreference(localStorage,value)}catch{return false}};
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
function ensureStyles(){
 return stylesReady??=new Promise(resolve=>{
  const link=document.createElement('link');link.rel='stylesheet';link.dataset.startupIntroStyle='';link.fetchPriority='low';link.href=new URL('../styles/startup-intro.css',import.meta.url).href;
  const timer=setTimeout(()=>resolve(false),3000);link.onload=()=>{clearTimeout(timer);resolve(true)};link.onerror=()=>{clearTimeout(timer);resolve(false)};document.head.append(link);
 });
}
function showIntro({preview=false}={}){
 if(active||document.hidden)return;
 const setting=preference().value,bindings=new AbortController(),controls=new AbortController(),signal=bindings.signal,timers=new Set();
 let closing=false,removed=false,completion,played=false,variant=introVariant(innerWidth,innerHeight),startupDeadline,stallDeadline,limit,budget=30000,visibleAt=0;
 const later=(fn,ms)=>{const id=setTimeout(()=>{timers.delete(id);fn()},ms);timers.add(id);return id};
 const cancel=id=>{clearTimeout(id);timers.delete(id)};
 const root=document.createElement('dialog');root.className='nexus-intro';root.dataset.startupIntro='';root.dataset.variant=variant;root.setAttribute('aria-label','Стартовая заставка Nexus');
 root.innerHTML='<div class="nexus-intro-visual" aria-hidden="true"></div><div class="nexus-intro-top"><button type="button" class="btn nexus-intro-skip">Пропустить <span aria-hidden="true">↗</span></button></div><div class="nexus-intro-caption"><small role="status">Открываем Nexus</small></div>';
 const visual=root.querySelector('.nexus-intro-visual'),skip=root.querySelector('button'),status=root.querySelector('[role=status]');
 const wordmark=()=>{
  root.querySelector('.nexus-intro-wordmark')?.remove();if(variant!=='mobile')return;
  const label=document.createElement('div');label.className='nexus-intro-wordmark';label.setAttribute('aria-hidden','true');label.innerHTML='<svg viewBox="0 0 240 210" focusable="false"><defs><linearGradient id="nx-logo-white" x2=".9" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#c4e0ee"/></linearGradient><linearGradient id="nx-logo-cyan" x2=".1" y2="1"><stop stop-color="#d4effb"/><stop offset=".55" stop-color="#66c9ed"/><stop offset="1" stop-color="#0096d5"/></linearGradient></defs><path fill="url(#nx-logo-white)" d="M22 163 84 40Q95 18 112 18q18 0 30 23l29 57-32 18-29-57q-4-7-8 1l-37 74Z"/><path fill="url(#nx-logo-white)" d="m142 140 29-17 42 83h-32q-13 0-19-12Z"/><path fill="url(#nx-logo-cyan)" d="M9 206q-1-25 28-42c60-32 159-55 190-112-2 43-37 67-79 90L50 206Z"/></svg><strong>AKRONIKL</strong><span>IT NEXUS</span>';root.append(label);
 };wordmark();
 const makePlayer=()=>{
  const v=document.createElement('video');v.dataset.current='';v.crossOrigin='anonymous';v.muted=true;v.defaultMuted=true;v.playsInline=true;v.autoplay=true;v.setAttribute('muted','');v.setAttribute('playsinline','');v.setAttribute('webkit-playsinline','');v.preload='auto';v.disablePictureInPicture=true;v.tabIndex=-1;v.setAttribute('aria-hidden','true');visual.append(v);return v;
 };
 let quality=introMediaQuality(navigator,variant);root.dataset.quality=quality;
 let video=makePlayer(),playerEvents=new AbortController(),preparingSource='';
 // У логотипа только два состояния. Не переписываем DOM на каждом кадре.
 const syncLogo=()=>{const value=String(variant==='mobile'&&Number.isFinite(video.duration)&&video.currentTime>=Math.max(0,video.duration-2));if(root.dataset.logoVisible!==value)root.dataset.logoVisible=value};
 const stopVideo=()=>{video.pause();video.removeAttribute('src');video.load()};
 const cleanup=()=>{
  if(removed)return;removed=true;bindings.abort();controls.abort();playerEvents.abort();for(const id of timers)clearTimeout(id);timers.clear();
  stopVideo();active=null;root.close();root.remove();delete document.documentElement.dataset.nexusIntroActive;dispatchEvent(new Event('nexus:intro-statechange'));dispatchEvent(new CustomEvent('nexus:intro-finished',{detail:completion}));
 };
 const finish=(reason='skip',immediate=false)=>{
  if(removed)return;
  if(closing){if(reason!=='ended'){completion.reason=reason;cleanup()}return}
  closing=true;bindings.abort();for(const id of timers)clearTimeout(id);timers.clear();video.pause();
  completion={reason,variant,playedSeconds:video.currentTime,duration:Number.isFinite(video.duration)?video.duration:null,preview};
  if(immediate||reduced()){cleanup();return}
  if(reason==='ended'){
   // Все кадры уже проиграны. Финальный кадр и src сохраняются до конца
   // затухания: сначала видео в тёмный фон, затем фон открывает готовый Nexus.
   root.dataset.phase='hold';dispatchEvent(new CustomEvent('nexus:intro-video-ended',{detail:completion}));
   later(()=>{root.dataset.phase='fade-video';later(()=>{root.dataset.phase='reveal';later(cleanup,500)},900)},500);
  }else{root.dataset.phase='skip';root.style.pointerEvents='none';later(cleanup,180)}
 };
 skip.addEventListener('click',()=>finish('skip'),{signal:controls.signal});
 addEventListener('keydown',e=>{
  root.dataset.keyboard='';
  if(e.key==='Escape'){e.preventDefault();finish('escape')}
  if(e.key==='Tab'){e.preventDefault();skip.focus({preventScroll:true})}
 },{signal:controls.signal});
 addEventListener('pagehide',()=>finish('pagehide',true),{signal});
 addEventListener('nexus:session-ended',()=>finish('session-ended',true),{signal});
 const fallback=()=>{
  if(closing||root.dataset.playback==='poster')return;
  cancel(startupDeadline);cancel(stallDeadline);cancel(limit);playerEvents.abort();stopVideo();root.dataset.playback='poster';delete root.dataset.buffering;if(poster)setPoster(variant+'.jpg');status.textContent='Nexus готов к работе';later(()=>finish('fallback'),variant==='mobile'&&!preview?900:1400);
 };
 active={preview,finish,showPoster:fallback};
 let poster;
 const setPoster=(name=variant+'-start.jpg')=>{
  const mobile=variant==='mobile';poster.style.visibility='';
  poster.src=media(name);
  if(mobile){const source=poster.src;Promise.resolve(poster.decode?.()).then(()=>{if(!removed&&poster.src===source)poster.style.visibility=''}).catch(()=>{if(poster.src===source)poster.remove()})}
 };
 if(navigator.onLine!==false){poster=document.createElement('img');poster.alt='';poster.fetchPriority=variant==='mobile'?'auto':'low';poster.addEventListener('error',()=>poster.remove(),{once:true,signal});visual.prepend(poster);setPoster()}
 document.body.append(root);root.showModal();document.documentElement.dataset.nexusIntroActive='true';dispatchEvent(new Event('nexus:intro-statechange'));releaseIntroCover();root.addEventListener('cancel',e=>{e.preventDefault();finish('escape')},{signal:controls.signal});
 // Фоновые render, focus и изменение # при bootstrap не закрывают сцену.
 if(staticIntro({...setting,reducedMotion:reduced(),online:navigator.onLine,connection:navigator.connection})){fallback();return}
 const choose=variant=>[['mp4','video/mp4; codecs="'+(quality==='lite'?'avc1.4D401F':INTRO_MEDIA[variant].mp4Codec)+'"'],['webm','video/webm; codecs="vp9"']].find(([,type])=>video.canPlayType(type))??(video.canPlayType('video/mp4')?['mp4','video/mp4']:null);
 let selected=choose(variant);if(!selected){fallback();return}
 const play=({recover=false}={})=>{
  if(closing||document.hidden||root.dataset.playback==='poster')return;
  if(preparingSource)return;
  const targetVideo=video,targetSignal=playerEvents.signal;
  const nativePlay=()=>{try{const attempt=targetVideo.play();attempt?.catch(e=>{if(closing||targetSignal.aborted||video!==targetVideo||e.name==='AbortError')return;fallback();});}catch{fallback();}};
  // Safari may only preload metadata until play() is requested. Do not wait for a buffer before the first native play.
  if(!recover){nativePlay();return;}
  const target=video,source=target.src,attemptSignal=playerEvents.signal;preparingSource=source;
  if(recover){target.pause();root.dataset.buffering='true'}
  void waitForIntroBuffer(target,attemptSignal,{minimum:recover?1.5:1.25,timeout:recover?3500:6000,minReadyState:recover?3:2,minWaitMs:recover?200:0}).then(ready=>{
   if(preparingSource===source)preparingSource='';
   if(attemptSignal.aborted||target!==video||closing||document.hidden||video.src!==source||root.dataset.playback==='poster')return;
   if(!ready){fallback();return}
   nativePlay();
  });
 };
 const armLimit=()=>{if(visibleAt)return;visibleAt=performance.now();limit=later(()=>finish('deadline'),Math.max(0,budget))};
 const bindPlayer=()=>{
  const signal=playerEvents.signal;
  for(const type of ['timeupdate','seeked','loadedmetadata'])video.addEventListener(type,syncLogo,{signal});
  video.addEventListener('error',fallback,{signal});video.addEventListener('ended',()=>finish('ended'),{signal});
  video.addEventListener('playing',()=>{played=true;cancel(startupDeadline);cancel(stallDeadline);root.dataset.playback='video';delete root.dataset.buffering;status.textContent='';armLimit()},{signal});
  video.addEventListener('waiting',()=>{
   if(!played||closing||document.hidden)return;
   cancel(stallDeadline);
   // waiting бывает и при декодировании уже загруженных кадров.
   // Не создаём цикл pause/play: сначала даём нативному плееру восстановиться.
   stallDeadline=later(()=>{
    if(closing||document.hidden||video.readyState>=3)return;
    if(introBufferedAhead(video)<.75)play({recover:true});
    else stallDeadline=later(()=>{if(!closing&&!document.hidden&&video.readyState<3)fallback()},3500);
   },250);
  },{signal});
 };bindPlayer();
 const sourceURL=()=>introVideoURL(variant,selected[0],mediaBase,quality);
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden){video.pause();if(visibleAt)budget-=performance.now()-visibleAt;visibleAt=0;cancel(limit);cancel(stallDeadline);cancel(startupDeadline)}
  else{if(!played)startupDeadline=later(fallback,8000);armLimit();play()}
 },{signal});
 matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',fallback,{signal});
 addEventListener('offline',fallback,{signal});
 addEventListener('resize',()=>{
  const next=introVariant(innerWidth,innerHeight);if(next===variant||closing||root.dataset.playback==='poster')return;
  const fraction=Number.isFinite(video.duration)&&video.duration>0?Math.min(.94,video.currentTime/video.duration):0;
  stopVideo();playerEvents.abort();for(const element of visual.querySelectorAll('video'))element.remove();
  variant=next;root.dataset.variant=next;quality=introMediaQuality(navigator,variant);root.dataset.quality=quality;video=makePlayer();playerEvents=new AbortController();played=false;preparingSource='';delete root.dataset.playback;bindPlayer();cancel(startupDeadline);cancel(stallDeadline);startupDeadline=later(fallback,8000);wordmark();syncLogo();if(poster)setPoster();selected=choose(next);if(!selected){fallback();return}
  video.addEventListener('loadedmetadata',()=>{if(fraction)video.currentTime=fraction*video.duration;play()},{once:true,signal});
  video.src=sourceURL();play();
 },{signal});
 startupDeadline=later(fallback,8000);armLimit();video.src=sourceURL();play();
}
function controlsMarkup(entry){
 const entryToggle=entry?'<label class="nexus-switch"><span>Показывать заставку при открытии страницы входа</span><input type="checkbox" data-entry-intro-autoplay></label>':'';
 return '<legend>Запуск приложения</legend><label class="nexus-switch"><span>Показывать заставку в приложении</span><input type="checkbox" data-intro-enabled></label><label class="nexus-switch"><span>Упрощённый запуск</span><input type="checkbox" data-intro-simplified></label>'+entryToggle+'<p>На странице входа доступен ручной просмотр. Выбор сохраняется на этом устройстве.</p><button type="button" class="btn" data-intro-preview>Посмотреть заставку</button><p role="status" data-intro-save-status></p>';
}
function entryIntroPreference(){
 try{return readEntryIntroAutoplay(localStorage)}catch{return {enabled:false,writable:false}}
}
function renderSettings({app:{value,writable},entry}){
 for(const panel of document.querySelectorAll('[data-intro-settings]')){
  for(const name of ['enabled','simplified']){const input=panel.querySelector('[data-intro-'+name+']');input.checked=value[name];input.disabled=!writable}
  const input=panel.querySelector('[data-entry-intro-autoplay]');
  if(input&&entry){input.checked=entry.enabled;input.disabled=!entry.writable}
 }
}
function mountSettings(syncSettings){
 for(const host of document.querySelectorAll('#nexusSettingsPanel,.nexus-appearance-controls,[data-entry-intro-settings]')){
  if(host.querySelector('[data-intro-settings]'))continue;
  const panel=document.createElement('fieldset');panel.className='nexus-intro-settings';panel.dataset.introSettings='';panel.innerHTML=controlsMarkup(host.matches('[data-entry-intro-settings]'));
  for(const name of ['enabled','simplified'])panel.querySelector('[data-intro-'+name+']').addEventListener('change',e=>{
   const current=preference(),ok=current.writable&&persist({...current.value,[name]:e.target.checked});
   panel.querySelector('[data-intro-save-status]').textContent=ok?'Настройка сохранена.':'Не удалось сохранить настройку.';
   syncSettings();
  });
  panel.querySelector('[data-entry-intro-autoplay]')?.addEventListener('change',event=>{
   let ok=false;
   try{ok=saveEntryIntroAutoplay(localStorage,event.target.checked)}catch{}
   panel.querySelector('[data-intro-save-status]').textContent=ok?'Настройка сохранена.':'Не удалось сохранить настройку.';
   syncSettings();
  });
  panel.querySelector('[data-intro-preview]').addEventListener('click',()=>showIntro({preview:true}));host.append(panel);
 }
 syncSettings();
}
function entrySettings(mount){
 const footer=document.querySelector('.entry-footer');if(!footer||footer.querySelector('[data-entry-launch-settings]'))return;
 const button=document.createElement('button');button.type='button';button.className='motion-button';button.dataset.entryLaunchSettings='';button.textContent='Настройки запуска';
 button.addEventListener('click',()=>{
  const dialog=document.createElement('dialog');dialog.className='nexus-intro-preferences';dialog.dataset.entryIntroSettings='';
  dialog.setAttribute('aria-labelledby','nexus-entry-launch-title');
  dialog.innerHTML='<header><h2 id="nexus-entry-launch-title">Запуск Nexus</h2><button type="button" class="btn" data-intro-close>Закрыть</button></header>';
  document.body.append(dialog);mount();dialog.querySelector('[data-intro-close]').addEventListener('click',()=>dialog.close());dialog.addEventListener('close',()=>dialog.remove(),{once:true});dialog.showModal();
 });footer.append(button);
}
export async function installStartupIntro({surface=document.querySelector('#app')?'shell':'entry',videoBase=INTRO_VIDEO_BASE}={}){
 if(installed)return;installed=true;
 mediaBase=videoBase;
 installIntroEntryReturn({surface});
 prepareIntroCover();
 if(surface==='entry')observeEntryIntroAuthIntent();
 let handoff=false;try{handoff=surface==='shell'?consumeIntroHandoff(sessionStorage):(consumeIntroEntryReturn(sessionStorage)||readIntroHandoff(sessionStorage))}catch{}
 const entrySurface=surface==='entry';
 const readSettings=()=>({app:preference(),entry:entrySurface?entryIntroPreference():null});
 const authorized=state=>entrySurface?state.entry.enabled:state.app.value.enabled;
 // Включение в другой вкладке действует при следующем открытии.
 let automaticEligible=authorized(readSettings());
 const syncSettings=(revoked=false)=>{
  const state=readSettings(),enabled=authorized(state);
  automaticEligible&&=enabled&&!revoked;
  renderSettings(state);
  if(active&&!active.preview&&(!enabled||revoked))active.finish('settings',true);
  else if(state.app.value.simplified)active?.showPoster();
 };
 addEventListener('storage',event=>{
  try{if(event.storageArea!==localStorage)return}catch{return}
  if(event.key!==INTRO_KEY&&event.key!==INTRO_ENTRY_AUTOPLAY_KEY&&event.key!==null)return;
  const permissionKey=entrySurface?INTRO_ENTRY_AUTOPLAY_KEY:INTRO_KEY;
  const stored={getItem:()=>event.newValue};
  const revoked=event.key===permissionKey&&(entrySurface?!readEntryIntroAutoplay(stored).enabled:!readIntroPreference(stored).value.enabled);
  syncSettings(revoked||event.key===null&&entrySurface);
 });
 if(!await ensureStyles()){releaseIntroCover(true);return}
 const mount=()=>mountSettings(syncSettings);
 mount();if(entrySurface)entrySettings(mount);
 const observer=new MutationObserver(mount);
 const app=document.querySelector('#app');if(app)observer.observe(app,{childList:true});
 observer.observe(document.body,{childList:true});addEventListener('pagehide',()=>observer.disconnect(),{once:true});
 const start=()=>{
  prepareIntroCover();
  const enabled=automaticEligible&&authorized(readSettings());
  const autoplay=entrySurface?shouldAutoplayEntryIntro({
   enabled,handoff,authIntent:document.documentElement.hasAttribute('data-nexus-entry-intro-auth-intent'),
   hash:location.hash,navigationType:performance.getEntriesByType('navigation')[0]?.type,
  }):enabled&&!handoff&&!introCoverDismissed();
  if(autoplay)showIntro();
  else releaseIntroCover(true);
 };
 // Первый видимый запуск: фокус и отсутствие Web Locks не подавляют ролик ПК.
 if(document.hidden){
  const visible=()=>{if(document.hidden)return;document.removeEventListener('visibilitychange',visible);start()};
  document.addEventListener('visibilitychange',visible);
 }else start();
}
