import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {ANALYTICS_PATH} from '../core/learning-analytics-contract.mjs';
import {staticMime} from '../pwa/static-mime.js';
import {GATEWAY_ORIGIN as origin} from '../server-access/bff/account-read.mjs';
import {fixture} from './helpers/auth-fixture.mjs';

const {chromium} = await import(pathToFileURL(process.env.NEXUS_PLAYWRIGHT_MODULE));
const frontend = pathToFileURL(process.env.NEXUS_FRONTEND_DIR.replace(/[\\/]?$/, '/'));
const f = await fixture(frontend,{control:true});
const schema = new URL('../server-access/migrations/0021_learning_analytics.sql',import.meta.url);
f.db.exec(await readFile(schema,'utf8'));
Object.assign(f.env,{LEARNING_ANALYTICS_ENABLED:'true',BFF_LEARNING_ANALYTICS_ENABLED:'true'});

const browser = await chromium.launch({executablePath:process.env.NEXUS_CHROME_PATH,headless:true,
  proxy:{server:'http://127.0.0.1:9'},args:['--disable-background-networking','--disable-component-update']});
const profiles = [];

async function profile() {
  const context = await browser.newContext({serviceWorkers:'block'});
  const trace = [], errors = [];
  const faults = {proof:false,username:false};
  await context.route('**/*',async route=>{
    const request = route.request(), url = new URL(request.url());
    if (url.origin !== origin) return route.abort();
    try {
      const method = request.method(), body = request.postData(), headers = await request.allHeaders();
      if (url.pathname === ANALYTICS_PATH) trace.push({phase:JSON.parse(body).phase});
      if (url.pathname.endsWith('/register/options')) {
        trace.push({registrationFields:Object.keys(JSON.parse(body)).sort()});
      }
      const result = await f.dispatch(url.href,{method,headers,body});
      if (result) {
        if (url.pathname === '/api/v2/account' && result.status === 200) {
          if (faults.proof) return route.fulfill({status:401,json:{error:{code:'SESSION_REQUIRED'}}});
          trace.push({proof:true});
        }
        if (url.pathname === '/api/v2/account/profile' && result.status === 200) {
          trace.push({profile:true});
          if (faults.username) {
            const dto = JSON.parse(result.body);
            return route.fulfill({status:200,json:{...dto,username:'different.account'}});
          }
        }
        const responseHeaders = Object.fromEntries(Object.entries(result.headers)
          .map(([key,value])=>[key,Array.isArray(value)?value.join('\n'):String(value)]));
        return route.fulfill({status:result.status,headers:responseHeaders,body:result.body});
      }
      if (url.pathname === '/favicon.ico') return route.fulfill({status:204});
      if (url.pathname.startsWith('/api/')) return route.fulfill({status:503,json:{error:{code:'LOCAL_FIXTURE_DISABLED'}}});
      let file, mimePath = url.pathname;
      if (mimePath === '/account/access/' || mimePath.startsWith('/account/access/')) {
        mimePath = mimePath.slice('/account/access/'.length) || 'index.html';
        file = new URL('../server-access/public/'+mimePath,import.meta.url);
      } else if (mimePath.startsWith('/core/') || mimePath.startsWith('/pwa/')) {
        file = new URL('..'+mimePath,import.meta.url);
      } else {
        file = new URL(mimePath.slice(1),frontend);
      }
      return route.fulfill({body:await readFile(file),contentType:staticMime(mimePath)});
    } catch {
      return route.fulfill({status:404,body:''});
    }
  });
  const page = await context.newPage();
  page.setDefaultTimeout(14000);
  page.on('pageerror',error=>errors.push(error.name));
  const cdp = await context.newCDPSession(page);
  await cdp.send('WebAuthn.enable');
  await cdp.send('WebAuthn.addVirtualAuthenticator',{options:{protocol:'ctap2',transport:'internal',
    hasResidentKey:true,hasUserVerification:true,isUserVerified:true,automaticPresenceSimulation:true}});
  const result = {page,trace,errors,faults};
  profiles.push(result);
  return result;
}

const participantCount = accountId => f.db.prepare('SELECT count(*) n FROM nexus_learning_participants WHERE account_id=?').get(accountId).n;
const phases = context => context.trace.filter(row=>row.phase).map(row=>row.phase);

async function signup(context, username, {activity=false,code=null,checkPattern=false} = {}) {
  const {page} = context;
  await page.goto(origin+'/account/access/');
  const form = page.locator('#public-register');
  await form.waitFor({state:'visible'});
  const checkbox = form.locator('input[type=checkbox]');
  const research = form.getByLabel('Код приглашения в исследование (необязательно)');
  assert.equal(await checkbox.isChecked(),false);
  assert.equal(await research.getAttribute('required'),null);
  assert.equal(await research.inputValue(),'');
  if (checkPattern) {
    await research.fill('nla_'+ 'A'.repeat(42)+'#');
    assert.equal(await research.evaluate(input=>input.validity.patternMismatch),true);
    await research.fill('');
    assert.equal(await research.evaluate(input=>input.checkValidity()),true);
  }
  if (activity) await checkbox.check();
  if (code) await research.fill(code);
  await form.locator('[name=username]').fill(username);
  await form.locator('[name=displayName]').fill('Синтетический ученик');
  await form.locator('[type=submit]').click();
  await page.locator('#status').filter({hasText:'Аккаунт и ключ созданы'}).waitFor();
  const account = f.db.prepare('SELECT account_id FROM nexus_account_profiles WHERE username=?').get(username);
  assert(account?.account_id);
  assert.deepEqual(phases(context),[]);
  assert.equal(participantCount(account.account_id),0);
  assert.deepEqual(context.trace.find(row=>row.registrationFields)?.registrationFields,
    ['displayName','registration','username']);
  return account.account_id;
}

try {
  const owner = await profile();
  await owner.page.goto(origin+'/account/access/');
  await owner.page.evaluate(async token=>{
    await (await import('/account/access/passkey-client.js')).register(token);
  },f.invitation);
  f.enableControl();
  f.enablePublicRegistration();
  f.db.exec("UPDATE nexus_alpha_settings SET registration_mode='open',limit_enabled=0,version=version+1");
  const admin = async payload=>owner.page.evaluate(async ({path,payload})=>{
    const response = await fetch(path,{method:'POST',headers:{'content-type':'application/json',
      'x-nexus-account-expectation':'synthetic-owner','x-nexus-account-control':'1'},body:JSON.stringify(payload)});
    return {status:response.status,data:await response.json()};
  },{path:ANALYTICS_PATH,payload});

  const basic = await profile();
  const basicId = await signup(basic,'analytics.normal',{checkPattern:true});
  await basic.page.locator('#login').click();
  await basic.page.waitForURL('**/index.html#view=home');
  assert(!phases(basic).some(phase=>['activity-opt-in','invitation','join'].includes(phase)));
  assert.equal(participantCount(basicId),0);
  console.log('PASS обычная регистрация, необязательное поле и выключенный сбор');

  const mismatch = await profile();
  const mismatchId = await signup(mismatch,'analytics.mismatch',{activity:true});
  mismatch.faults.proof = true;
  await mismatch.page.locator('#login').click();
  await mismatch.page.waitForFunction(()=>!document.querySelector('#login').disabled);
  assert(new URL(mismatch.page.url()).pathname.endsWith('/account/access/'));
  assert.equal(phases(mismatch).includes('activity-opt-in'),false);
  assert.equal(mismatch.trace.some(row=>row.profile),false);
  mismatch.faults.proof = false;
  mismatch.faults.username = true;
  await mismatch.page.locator('#login').click();
  await mismatch.page.waitForURL('**/index.html#view=account&tab=participation');
  assert(mismatch.trace.some(row=>row.profile));
  assert.equal(phases(mismatch).includes('activity-opt-in'),false);
  assert.equal(participantCount(mismatchId),0);
  console.log('PASS нет записи до подтверждения аккаунта или при расхождении логина');

  const matching = await profile();
  const matchingId = await signup(matching,'analytics.matching',{activity:true});
  await matching.page.locator('#login').click();
  await matching.page.waitForURL('**/index.html#view=home');
  assert.equal(participantCount(matchingId),1);
  const proof = matching.trace.findIndex(row=>row.proof);
  const profileRead = matching.trace.findIndex(row=>row.profile);
  const consent = matching.trace.findIndex(row=>row.phase==='activity-opt-in');
  assert(proof >= 0 && profileRead > proof && consent > profileRead);
  assert.equal(phases(matching).filter(phase=>phase==='activity-opt-in').length,1);
  console.log('PASS выбранное согласие записывается после совпавшего профиля');

  const title = 'Синтетическое исследование Академии';
  const purpose = 'Сравнить учебную последовательность и результаты через сутки.';
  const study = await admin({phase:'admin-create-study',requestId:randomUUID(),title,purpose,
    baseline:'d78d7c16fb2662cd39c58da0bdea4d09fda82943',minHours:24,maxHours:72});
  assert.equal(study.status,200,JSON.stringify(study.data));
  const studyId = study.data.studyId;
  assert.equal((await admin({phase:'admin-state',studyId,version:1,state:'open'})).status,200);
  const invitation = await admin({phase:'admin-invite',studyId,courseId:'cpp',lessonId:'cpp.data-types',
    locale:'ru',group:'A',form:'X'});
  assert.equal(invitation.status,200);
  const research = await profile();
  const researchId = await signup(research,'analytics.research',{code:invitation.data.code});
  await research.page.locator('#login').click();
  await research.page.waitForURL('**/index.html#view=account&tab=participation');
  await research.page.getByRole('heading',{name:title}).waitFor();
  assert.equal(await research.page.getByText(purpose,{exact:true}).count(),1);
  assert(phases(research).includes('invitation'));
  assert.equal(phases(research).includes('join'),false);
  assert.equal(phases(research).includes('activity-opt-in'),false);
  assert.equal(participantCount(researchId),0);
  const join = research.page.getByRole('button',{name:'Согласиться и участвовать'});
  assert.equal(await join.isDisabled(),true);
  await research.page.getByLabel('Я прочитал(а) условия и согласен (согласна) участвовать в этом исследовании.').check();
  await join.click();
  await research.page.getByText('Решение сохранено.',{exact:true}).waitFor();
  assert.equal(phases(research).filter(phase=>phase==='join').length,1);
  assert.equal(participantCount(researchId),1);
  console.log('PASS код открывает условия, участие начинается только после отдельного согласия');

  assert.deepEqual(profiles.flatMap(context=>context.errors),[]);
} finally {
  await browser.close();
  f.close();
}
