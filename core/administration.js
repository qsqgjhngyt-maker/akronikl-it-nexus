import {verifiedAccount} from './account-storage.js';
import {controlMessage} from './account-control-api.js';
import {bindAdministrationNavigation} from './administration-navigation.js';
import {adminAccountMarkup,bindAccountControl} from './account-control.js';
import {contentEditorMarkup,bindContentEditor} from './content-editor.js';
import {moderationPageMarkup} from '../feedback/ui.js';
import {learningAnalyticsRequest} from './learning-analytics-client.mjs';
export function administrationMarkup(tab='users',locale='ru'){
 const analyticsName=locale==='en'?'Learning analytics':'Аналитика обучения';
 return '<section data-administration><header class="account-page-head glass-panel"><span class="eyebrow">КОМАНДА NEXUS</span><h1>Администрирование</h1><p data-administration-status role="status">Проверяем права команды…</p></header><nav class="account-tabs" data-administration-tabs hidden><a href="#view=admin&tab=users" data-team-users>Пользователи</a><a href="#view=admin&tab=feedback">Обращения и отзывы</a><a href="#view=admin&tab=content" data-team-content>Контент и блог</a><a href="#view=admin&tab=analytics" data-team-analytics>'+analyticsName+'</a></nav><div data-administration-body hidden data-unified-account>'+(tab==='feedback'?moderationPageMarkup():tab==='content'?contentEditorMarkup():tab==='analytics'?'<div data-analytics-shell></div>':adminAccountMarkup())+'</div></section>';
}
export async function bindAdministration({tab='users',locale='ru'}={}){
 const panel=document.querySelector('[data-administration]');
 try{
  const proof=await bindAdministrationNavigation();
  if(!proof||!panel?.isConnected||verifiedAccount()!==proof.account)return;
  const {caps}=proof;
  if(!caps.canManage&&!caps.canModerate){panel.querySelector('[data-administration-status]').textContent='Этот раздел доступен только команде Nexus.';panel.querySelector('[data-administration-body]').replaceChildren();return}
  panel.querySelector('[data-administration-tabs]').hidden=false;
  for(const node of panel.querySelectorAll('[data-team-users],[data-team-content],[data-team-analytics]'))node.hidden=!caps.canManage;
  const tabLink=Array.from(panel.querySelectorAll('[data-administration-tabs] a')).find(link=>link.hash.endsWith('tab='+tab));
  if(tabLink){tabLink.setAttribute('aria-current','page');tabLink.classList.add('active')}
  if(tab!=='feedback'&&!caps.canManage){panel.querySelector('[data-administration-status]').textContent='Вам доступна модерация обращений. Управление пользователями и контентом доступно администратору.';panel.querySelector('[data-administration-body]').replaceChildren();return}
  panel.querySelector('[data-administration-status]').textContent='Права подтверждены сервером.';
  panel.querySelector('[data-administration-body]').hidden=false;
  if(tab==='content')await bindContentEditor(panel.querySelector('[data-content-admin]'));
  else if(tab==='analytics'){
   const ui=await import('./learning-analytics-admin.mjs');
   if(!panel.isConnected||verifiedAccount()!==proof.account)return;
   if(!document.querySelector('[data-learning-analytics-styles]')){
    const css=document.createElement('link');css.rel='stylesheet';css.dataset.learningAnalyticsStyles='';
    css.href=new URL('../styles/learning-analytics.css',import.meta.url).href;document.head.append(css);
   }
   const mount=panel.querySelector('[data-analytics-shell]');mount.innerHTML=ui.learningAnalyticsAdminMarkup(locale);
   await ui.bindLearningAnalyticsAdmin(mount,{locale,request:learningAnalyticsRequest,readAccount:verifiedAccount});
  }
  else if(tab!=='feedback')await bindAccountControl();
 }catch(error){if(panel?.isConnected)panel.querySelector('[data-administration-status]').textContent=controlMessage(error)}
}
