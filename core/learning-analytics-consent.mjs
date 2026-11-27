import {controlMessage} from './account-control-api.js';
import {accountSessionStorage} from './account-storage.js';
import {ACTIVITY_CONSENT,CONSENT_VERSION,RESEARCH_SIGNUP_KEY,validResearchCode} from './learning-analytics-contract.mjs';
import {learningAnalyticsRequest} from './learning-analytics-client.mjs';

const messages={
  ru:{title:'Помогите улучшить курсы Nexus', yes:'Согласиться', later:'Не сейчас', settings:'Настройки участия',
    activity:'Учебная статистика', allowed:'Вы разрешили сбор учебной статистики.', inactive:'Сбор учебной статистики выключен.',
    research:'Участие в исследованиях', invitation:'Код приглашения', read:'Открыть условия', join:'Согласиться и участвовать',
    revoke:'Отозвать согласие', revokeConfirm:'Отзыв удалит данные, собранные по этому согласию на сервере. Продолжить?',
    purpose:'Условия участия', window:'Окно повторной проверки, ч', topic:'Учебная тема',
    consent:'Я прочитал(а) условия и согласен (согласна) участвовать в этом исследовании.',
    scope:'Команда видит ваш случайный код участника, действия в назначенной теме и баллы проверок. Согласие можно отозвать. Доступ к урокам сохранится при любом выборе.',
    confirmed:'Решение сохранено.', pending:'Сохраняем решение…', loading:'Проверяем настройки участия…',
    failed:'Не удалось подтвердить действие. Попробуйте ещё раз.'},
  en:{title:'Help improve Nexus courses',yes:'I agree',later:'Not now',settings:'Participation settings',
    activity:'Learning statistics',allowed:'You chose to share learning statistics.',inactive:'Learning statistics are turned off.',
    research:'Research participation',invitation:'Invitation code',read:'View the terms',join:'Agree and participate',
    revoke:'Withdraw consent',revokeConfirm:'Withdrawal deletes the server data collected under this consent. Continue?',
    purpose:'Study terms',window:'Follow-up window, hours',topic:'Learning topic',
    consent:'I have read the terms and agree to participate in this study.',
    scope:'The team sees your randomly assigned participant code, activity in the assigned lesson, and assessment scores. You can withdraw. Your choice does not affect course access.',
    confirmed:'Your choice was saved.',pending:'Saving your choice…',loading:'Checking participation settings…',
    failed:'The action could not be confirmed. Try again.'}
};
const strings=locale=>messages[locale]||messages.ru;
function node(tag,text,attrs={}) {
  const element=document.createElement(tag);
  if (text!==null) element.textContent=text;
  for (const [name,value] of Object.entries(attrs)) element.setAttribute(name,value);
  return element;
}
const button=(text,style='')=>node('button',text,{type:'button',class:'btn'+(style?' '+style:'')});
const choice=()=>({phase:'activity-opt-in',consent:CONSENT_VERSION});
const errorText=(error,locale,t)=>locale==='en'?t.failed:controlMessage(error);

export async function showLearningConsentBanner(host,{client,locale}) {
  if (!host || host.querySelector('[data-consent-banner]') || client.isDismissed()) return;
  const result=await client.refresh().catch(()=>null);
  if (!result || !host.isConnected || host.querySelector('[data-consent-banner]')
      || client.isDismissed() || result.enrollments.some(item=>item.kind==='activity')) return;
  const t=strings(locale),panel=node('aside',null,{class:'account-panel glass-panel','data-consent-banner':'','aria-label':t.title});
  const status=node('p','',{role:'status'}),actions=node('div',null,{class:'account-actions'});
  const agree=button(t.yes,'primary'),later=button(t.later),settings=node('a',t.settings,{class:'btn',href:'#view=account&tab=participation'});
  actions.append(agree,later,settings);
  panel.append(node('h2',t.title),node('p',ACTIVITY_CONSENT[locale]||ACTIVITY_CONSENT.ru),actions,status);
  agree.addEventListener('click',async()=>{
    agree.disabled=later.disabled=true;status.textContent=t.pending;
    try {await client.change(choice());panel.remove()}
    catch(error) {status.textContent=errorText(error,locale,t);agree.disabled=later.disabled=false}
  });
  later.addEventListener('click',()=>{client.dismiss();panel.remove()});
  host.prepend(panel);
}

export async function bindLearningConsentSettings(host,{client,locale}) {
  const t=strings(locale),status=node('p',t.loading,{role:'status'});
  const body=node('div',null);
  let signupCode=null;
  try {
    const storage=accountSessionStorage(),saved=JSON.parse(storage.getItem(RESEARCH_SIGNUP_KEY));
    storage.removeItem(RESEARCH_SIGNUP_KEY);
    if (saved?.expiresAt>Date.now() && validResearchCode(saved.code)) signupCode=saved.code;
  } catch {}
  host.replaceChildren(status,body);
  const paint=state=>{
    body.replaceChildren();
    const activity=state.enrollments.find(item=>item.kind==='activity');
    const activitySection=node('section',null,{class:'account-panel glass-panel'});
    activitySection.append(node('h2',t.activity),node('p',activity?t.allowed:t.inactive),
      node('p',ACTIVITY_CONSENT[locale]||ACTIVITY_CONSENT.ru));
    const activityButton=button(activity?t.revoke:t.yes,activity?'':'primary');
    activityButton.addEventListener('click',()=>{
      if (activity && !confirm(t.revokeConfirm)) return;
      void change(activityButton,activity?{phase:'withdraw',participantId:activity.id}:choice());
    });
    activitySection.append(activityButton);
    const research=node('section',null,{class:'account-panel glass-panel'});
    research.append(node('h2',t.research),node('p',t.scope));
    for (const item of state.enrollments.filter(row=>row.kind==='research')) {
      const row=node('p',null,{class:'account-actions'}),revoke=button(t.revoke);
      row.append(node('span',item.title),revoke);
      revoke.addEventListener('click',()=>{if(confirm(t.revokeConfirm))void change(revoke,{phase:'withdraw',participantId:item.id})});
      research.append(row);
    }
    const form=node('form',null,{class:'account-actions'}),field=node('input',null,{type:'text',required:'',name:'code',
      autocomplete:'off',spellcheck:'false',maxlength:'47',pattern:'nla_[A-Za-z0-9_\\-]{43}'});
    const label=node('label',t.invitation),show=node('button',t.read,{class:'btn',type:'submit'});
    label.append(field);form.append(label,show);
    const terms=node('div',null);
    field.addEventListener('input',()=>terms.replaceChildren());
    form.addEventListener('submit',async event=>{
      event.preventDefault();
      const token=field.value.trim();
      show.disabled=true;status.textContent=t.loading;terms.replaceChildren();
      try {
        const result=await learningAnalyticsRequest({phase:'invitation',code:token});
        if (!host.isConnected || field.value.trim()!==token) return;
        status.textContent='';
        const agree=node('input',null,{type:'checkbox'}),agreeLabel=node('label',null),join=button(t.join,'primary');
        agreeLabel.append(agree,document.createTextNode(' '+t.consent));join.disabled=true;
        agree.addEventListener('change',()=>{join.disabled=!agree.checked});
        join.addEventListener('click',()=>{if(agree.checked)void change(join,{phase:'join',code:token,consent:CONSENT_VERSION})});
        terms.append(node('h3',result.title),node('p',result.purpose),
          node('p',t.topic+' · '+result.lessonId+' · '+result.locale.toUpperCase()),
          node('p',t.window+' · '+result.minHours+'–'+result.maxHours),agreeLabel,join);
      } catch(error) {if(host.isConnected)status.textContent=errorText(error,locale,t)}
      finally {show.disabled=false}
    });
    research.append(form,terms);body.append(activitySection,research);
    if (signupCode) {field.value=signupCode;signupCode=null;form.requestSubmit()}
  };
  async function change(source,action) {
    source.disabled=true;status.textContent=t.pending;
    try {
      const result=await client.change(action);
      if (action.phase==='withdraw') client.dismiss();
      if (host.isConnected) {status.textContent=t.confirmed;paint(result)}
    } catch(error) {if(host.isConnected)status.textContent=errorText(error,locale,t)}
    finally {source.disabled=false}
  }
  try {
    const state=await client.refresh({force:true});
    if (!host.isConnected) return;
    if (!state) {status.textContent=t.failed;return}
    status.textContent='';paint(state);
  } catch(error) {if(host.isConnected)status.textContent=errorText(error,locale,t)}
}
