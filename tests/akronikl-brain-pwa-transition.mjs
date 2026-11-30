import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {authenticatedFixture} from './helpers/akronikl-authenticated-fixture.mjs';

const baseline=path.resolve(process.env.NEXUS_ROLLBACK_DIR);
const candidate=path.resolve(process.env.NEXUS_FRONTEND_DIR);
const output=path.resolve(process.env.NEXUS_BROWSER_RESULT);
const lesson='cpp.data-types';
const practice='#course=cpp&lesson='+lesson+'&stage=practice&locale=ru';
const explanation='#course=cpp&lesson='+lesson+'&stage=explanation&locale=ru';
const draft='// SYNTHETIC_PWA_BRAIN_DRAFT\nint main() { return 0; }\n';
const goal='SYNTHETIC_PWA_BRAIN_GOAL';
const checks=[], timings=[], workerErrors=[];
const fixture=await authenticatedFixture(baseline,{alternateFrontend:candidate});
const {origin}=fixture;
const readStatus=page=>page.evaluate(()=>new Promise(resolve=>{
  const worker=navigator.serviceWorker.controller;
  if(!worker){resolve(null);return;}
  const channel=new MessageChannel();
  const timer=setTimeout(()=>{channel.port1.close();resolve(null)},8000);
  channel.port1.onmessage=event=>{
    clearTimeout(timer);channel.port1.close();resolve(event.data);
  };
  worker.postMessage({type:'nexus-pwa-status'},[channel.port2]);
}));
async function waitGeneration(page,generation){
  const limit=Date.now()+120_000;
  let proof;
  while(Date.now()<limit){
    proof=await readStatus(page);
    if(proof?.generation===generation&&proof.publicReady&&proof.protocol==='nexus-verified-public-v1')return;
    await page.waitForTimeout(200);
  }
  throw Error('PWA_GENERATION_TIMEOUT '+JSON.stringify({expected:generation,proof}));
}
const shellGeneration=page=>page.evaluate(()=>
  document.querySelector('script[src*="/core/bootstrap.js"]')?.src.match(/\/releases\/([^/]+)\//)?.[1]??null);
const lessonReady=page=>page.waitForFunction(()=>
  document.querySelector('#app')?.dataset.akroniklRoute===location.hash);
async function writeProgressAndPreferences(page,generation){
  await page.evaluate(async({generation,lesson})=>{
    const store=await import('/releases/'+generation+'/core/storage.js');
    await store.withCourseStateWriter(()=>store.toggleLesson(lesson,true));
    store.savePrefs({...store.loadPrefs(),effectsQuality:'off'});
  },{generation,lesson});
}
async function readProgressAndPreferences(page,generation){
  return page.evaluate(async({generation,lesson})=>{
    const store=await import('/releases/'+generation+'/core/storage.js');
    const {verifiedAccount}=await import('/releases/'+generation+'/core/account-storage.js');
    return {account:verifiedAccount()?.accountId,completed:store.lessonState(lesson).completed===true,
      effectsQuality:store.loadPrefs().effectsQuality};
  },{generation,lesson});
}
async function observePreserved(page,generation){
  assert.equal(await shellGeneration(page),generation);
  assert.deepEqual(await readProgressAndPreferences(page,generation),
    {account:'synthetic-owner',completed:true,effectsQuality:'off'});
  await page.locator('#editor').waitFor();
  assert.equal(await page.locator('#editor').inputValue(),draft);
  assert.equal(await page.locator('#stdin').inputValue(),'37 2');
}
async function check(label,run){
  const start=performance.now();
  await run();
  const row={label,status:'PASS',milliseconds:Math.round(performance.now()-start)};
  checks.push(row);console.log(JSON.stringify(row));
}
async function openMemory(page){
  await lessonReady(page);
  await page.locator('[data-akronikl-open],#askAkronikl').filter({visible:true}).first().click();
  const panel=page.locator('[data-akronikl-panel]');
  await panel.locator('[data-akronikl-settings]').click();
  await panel.locator('button[aria-controls=ak-settings-privacy]').click();
  return panel.locator('[data-ak-brain-memory]');
}
async function moveThroughUpdater(page,other,alternate){
  const before=await shellGeneration(page),target=fixture.activateBuild(alternate);
  await page.locator('[data-interface-update-check]').filter({visible:true}).first().click();
  const updater=page.locator('.nexus-interface-update');
  const apply=updater.getByRole('button',{name:'Сохранить работу и обновить',exact:true});
  await waitGeneration(page,target.assetGeneration);
  await waitGeneration(other,target.assetGeneration);
  if(!await apply.isVisible()){
    await updater.getByRole('button',{name:'Проверить обновление',exact:true}).click();
  }
  await apply.waitFor();
  assert.equal(await shellGeneration(page),before,'update must not auto-reload the editor');
  assert.equal(await other.evaluate(()=>window.retainedPwaDocument),true);
  await Promise.all([page.waitForEvent('domcontentloaded'),apply.click()]);
  await lessonReady(page);
  await observePreserved(page,target.assetGeneration);
  assert.equal(await readStatus(page).then(proof=>proof.generation),target.assetGeneration);
  return target.assetGeneration;
}

let error, candidateGeneration;
try{
  const page=await fixture.launch();
  const ownerKey=await fixture.enrollOwner(page);
  const session=await fixture.context.newCDPSession(page);
  await session.send('ServiceWorker.enable');
  session.on('ServiceWorker.workerErrorReported',event=>workerErrors.push(event.errorMessage?.errorMessage??'WORKER_ERROR'));
  const rollbackGeneration=fixture.build.assetGeneration;
  assert.match(fixture.build.version,/\.10\.24\.7$/);
  await check('10.24.7 установлен под реальным Service Worker, черновик и настройки сохранены',async()=>{
    const started=performance.now();
    await page.goto(origin+'/index.html'+practice);
    await lessonReady(page);
    await waitGeneration(page,rollbackGeneration);
    timings.push({generation:rollbackGeneration,condition:'first practice document with authenticated baseline and ready SW',milliseconds:Math.round(performance.now()-started)});
    await page.locator('#editor').fill(draft);
    await page.locator('#stdin').fill('37 2');
    await page.waitForFunction(()=>document.querySelector('[data-r3-save]')?.dataset.state==='saved');
    await writeProgressAndPreferences(page,rollbackGeneration);
    await observePreserved(page,rollbackGeneration);
  });
  const other=await fixture.context.newPage();
  await other.goto(origin+'/index.html#view=home');
  await other.locator('.visual-home').waitFor();
  await other.evaluate(()=>window.retainedPwaDocument=true);
  await check('10.24.7 → кандидат через действие обновления, сохранены код, ввод, прогресс и настройка',async()=>{
    candidateGeneration=await moveThroughUpdater(page,other,true);
  });
  await check('личная цель доступна только вошедшему автору, после отзыва исчезает в другой вкладке',async()=>{
    await page.goto(origin+'/index.html'+explanation);
    await other.goto(origin+'/index.html'+explanation);
    const memory=await openMemory(page);
    await memory.locator('[data-ak-brain-memory-enable]').click();
    await memory.locator('[data-ak-brain-goal-input]').fill(goal);
    await memory.locator('form button[type=submit]').click();
    await memory.getByText(goal,{exact:true}).waitFor();
    const otherMemory=await openMemory(other);
    await otherMemory.getByText(goal,{exact:true}).waitFor();
    await memory.locator('[data-ak-brain-memory-disable]').click();
    await otherMemory.locator('[data-ak-brain-memory-enable]').waitFor();
    assert.equal(await otherMemory.getByText(goal,{exact:true}).count(),0);
    await memory.locator('[data-ak-brain-memory-enable]').click();
    assert.equal(await memory.getByText(goal,{exact:true}).count(),0,'revoked target must not return on re-enable');
    await memory.locator('[data-ak-brain-goal-input]').fill(goal);
    await memory.locator('form button[type=submit]').click();
    await memory.getByText(goal,{exact:true}).waitFor();
    await page.goto(origin+'/index.html#view=account');
    await page.locator('[data-unified-account] button[data-unified-logout]').last().click();
    await page.waitForURL('**/account/entry/**');
    const gate=await page.evaluate(async()=>({
      account:(await fetch('/api/v2/account',{cache:'no-store'})).status,
      shell:(await fetch('/nexus-shell.html',{cache:'no-store'})).status
    }));
    assert.deepEqual(gate,{account:401,shell:401});
    assert.equal(await page.locator('[data-ak-brain-memory]').count(),0);
    assert.equal(await page.getByText(goal,{exact:true}).count(),0);
    await ownerKey.cdp.send('WebAuthn.setAutomaticPresenceSimulation',{authenticatorId:ownerKey.authenticatorId,enabled:false});
    const memberKey=await ownerKey.cdp.send('WebAuthn.addVirtualAuthenticator',{options:{
      protocol:'ctap2',transport:'internal',hasResidentKey:true,hasUserVerification:true,
      isUserVerified:true,automaticPresenceSimulation:true
    }});
    await page.goto(origin+'/account/access/');
    const form=page.locator('#public-register');
    await form.waitFor();
    await form.locator('[name=username]').fill('brain.transition');
    await form.locator('[name=displayName]').fill('Синтетический второй ученик');
    await form.locator('[type=submit]').click();
    await page.locator('#status').filter({hasText:'Аккаунт и ключ созданы'}).waitFor();
    const otherId=fixture.backend.db.prepare('SELECT account_id FROM nexus_account_profiles WHERE username=?').get('brain.transition')?.account_id;
    assert(otherId&&otherId!=='synthetic-owner');
    await page.locator('#login').click();
    await page.locator('.visual-home').waitFor();
    await page.goto(origin+'/index.html'+explanation);
    const secondMemory=await openMemory(page);
    await secondMemory.locator('[data-ak-brain-memory-enable]').waitFor();
    assert.deepEqual(await readProgressAndPreferences(page,candidateGeneration),
      {account:otherId,completed:false,effectsQuality:'auto'});
    assert.equal(await secondMemory.getByText(goal,{exact:true}).count(),0);
    await page.goto(origin+'/index.html#view=account');
    await page.locator('[data-unified-account] button[data-unified-logout]').last().click();
    await page.waitForURL('**/account/entry/**');
    await ownerKey.cdp.send('WebAuthn.removeVirtualAuthenticator',{authenticatorId:memberKey.authenticatorId});
    await ownerKey.cdp.send('WebAuthn.setAutomaticPresenceSimulation',{authenticatorId:ownerKey.authenticatorId,enabled:true});
  });
  await check('возврат на 10.24.7 через действие обновления с сохранением данных исходного аккаунта',async()=>{
    await page.goto(origin+'/account/access/');
    await page.locator('#login').click();
    await page.locator('.visual-home').waitFor();
    await page.goto(origin+'/index.html'+practice);
    await observePreserved(page,candidateGeneration);
    await other.goto(origin+'/index.html#view=home');
    await other.locator('.visual-home').waitFor();
    await other.evaluate(()=>window.retainedPwaDocument=true);
    assert.equal(await moveThroughUpdater(page,other,false),rollbackGeneration);
    await page.goto(origin+'/index.html'+explanation);
    const baselineMemory=await openMemory(page);
    assert.equal(await baselineMemory.count(),0);
    assert.equal(await page.getByText(goal,{exact:true}).count(),0);
  });
  assert.deepEqual(workerErrors,[]);
  assert.deepEqual(fixture.errors,[]);
  assert.equal(fixture.network.some(row=>row.path==='[foreign-host-denied]'),false);
}catch(failure){error=failure;console.error(failure);}
finally{
  await fixture.close();
  await mkdir(path.dirname(output),{recursive:true});
  await writeFile(output,JSON.stringify({status:error?'FAIL':'PASS',checks,timings,
    failure:error?.message,stack:error?.stack?.split('\n').slice(0,7),workerErrors,errors:fixture.errors,
    rollback:fixture.build.assetGeneration,candidate:candidateGeneration,
    physical:false,authenticator:'disposable CTAP2',production:false,realServiceWorker:true},null,2)+'\n',{flag:'wx'});
  if(error)process.exitCode=1;
}
