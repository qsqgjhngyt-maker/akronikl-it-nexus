import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {authenticatedFixture} from './helpers/akronikl-authenticated-fixture.mjs';

const out=path.resolve(process.env.NEXUS_AKRONIKL_EVIDENCE);
await mkdir(out,{recursive:true});
const fixture=await authenticatedFixture(path.resolve(process.env.NEXUS_FRONTEND_DIR),{assistant:true});
const checks=[];
let failure;
const draft='Мой вопрос о типах данных.\nSYNTHETIC_I18N_DRAFT';
const goal='SYNTHETIC_I18N_GOAL';
const attachment='SYNTHETIC_I18N_ATTACHMENT';
const captions={
  ru:{mode:'Режим',modes:['Разговор','Учёба и справка Nexus'],voice:'Голос',attach:'Прикрепить файл',
    send:'Отправить',remove:'Убрать',sync:'Повторить синхронизацию',memory:'Память наставника',next:/по программе курса/iu},
  en:{mode:'Mode',modes:['Conversation','Study and Nexus help'],voice:'Voice',attach:'Attach file',
    send:'Send',remove:'Remove',sync:'Retry synchronization',memory:'Tutor memory',next:/in the curriculum/iu}
};

try {
  const page=await fixture.launch();
  await fixture.enrollOwner(page);
  const hash='#course=cpp&lesson=cpp.data-types&stage=explanation&locale=ru';
  await page.goto(fixture.origin+'/index.html'+hash);
  await page.waitForFunction(()=>document.querySelector('#app')?.dataset.akroniklRoute===location.hash);
  await page.locator('[data-akronikl-open],#askAkronikl').filter({visible:true}).first().click();
  const panel=page.locator('[data-akronikl-panel]');
  const box=panel.locator('[data-akronikl-message]');
  const send=panel.locator('[data-akronikl-send]');
  await box.waitFor();
  await page.waitForFunction(()=>document.querySelector('[data-ak-state-sync]')?.dataset.state==='saved');
  await panel.evaluate(node=>{node.dataset.i18nFixture='same-dialog';});

  async function tab(name) {
    const section=panel.locator('#ak-settings-'+name);
    if(!await panel.locator('#ak-chat-settings').isVisible())await panel.locator('[data-akronikl-settings]').click();
    if(!await section.isVisible())await panel.locator('button[aria-controls=ak-settings-'+name+']').click();
    await section.waitFor();
  }
  async function closeSettings(){
    await panel.locator('.ak-settings-heading .ak-back').click();
    await panel.locator('#ak-chat-settings').waitFor({state:'hidden'});
    assert.equal(await panel.getAttribute('data-i18n-fixture'),'same-dialog');
  }
  async function language(locale) {
    await tab('basics');
    await panel.locator('[data-ak-language]').selectOption(locale);
    assert.equal(await panel.getAttribute('lang'),locale);
    assert.equal(await panel.getAttribute('data-i18n-fixture'),'same-dialog');
  }
  async function checkMemory(locale) {
    await tab('privacy');
    const memory=panel.locator('[data-ak-brain-memory]');
    assert.equal(await memory.getAttribute('aria-label'),captions[locale].memory);
    assert.equal(await panel.locator('[data-ak-progress-consent]').isChecked(),false);
    assert.equal(await memory.locator('[data-ak-brain-use-progress]').isChecked(),false);
    assert.equal(await memory.locator('[data-ak-brain-explanation]').inputValue(),'concise');
    await memory.getByText(goal,{exact:true}).waitFor();
  }
  async function checkComposer(locale) {
    const labels=captions[locale];
    assert.equal(await panel.locator('.ak-chat-mode-label span').textContent(),labels.mode);
    assert.deepEqual(await panel.locator('[data-ak-chat-mode-select] option').allTextContents(),labels.modes);
    assert.match(await panel.locator('[data-ak-mic-toggle]').textContent(),new RegExp(labels.voice+'$'));
    assert.match(await panel.locator('[data-ak-chat-attach]').textContent(),new RegExp(labels.attach+'$'));
    assert.equal(await send.textContent(),labels.send);
    assert.equal(await panel.locator('[data-ak-retry-sync]').textContent(),labels.sync);
    assert.equal(await panel.locator('.ak-chat-files button').textContent(),labels.remove);
    assert.equal(await panel.locator('[data-ak-chat-mode-select]').inputValue(),'conversation');
    assert.equal(await panel.locator('[data-akronikl-connection-status]').getAttribute('data-connection-phase'),'connected');
    assert.deepEqual(await box.evaluate(node=>[node.value,node.selectionStart,node.selectionEnd]),[draft,4,12]);
    assert.equal(await send.isEnabled(),true);
    assert.equal(fixture.backend.chatRequests().length,0);
    assert.equal(new URL(page.url()).hash,hash);
  }
  async function recommend(locale) {
    await panel.locator('[data-ak-brain-actions] summary').click();
    await panel.locator('[data-ak-brain-intent=next]').click();
    const advice=panel.locator('[data-ak-brain-answer=next]').last();
    await advice.waitFor();
    assert.match(await advice.locator('.ak-message-text').textContent(),captions[locale].next);
    assert.match(await advice.textContent(),new RegExp(goal));
    assert.equal(await advice.locator('.ak-source').count(),1);
    assert.equal(new URL(page.url()).hash,hash);
    return advice.locator('[data-ak-brain-navigate]').first();
  }

  await language('ru');
  await tab('privacy');
  await panel.locator('[data-ak-progress-consent]').uncheck();
  const memory=panel.locator('[data-ak-brain-memory]');
  await memory.locator('[data-ak-brain-memory-enable]').click();
  await memory.locator('[data-ak-brain-explanation]').selectOption('concise');
  await memory.locator('[data-ak-brain-goal-input]').fill(goal);
  await memory.locator('form button[type=submit]').click();
  await checkMemory('ru');
  await tab('model');
  await panel.locator('[data-akronikl-model-profile]').selectOption('external');
  await panel.locator('[data-ak-cloud-model]').fill('qwen3.8-max');
  await panel.locator('[data-ak-cloud-key]').fill('SYNTHETIC_KEY_I18N_FIXTURE_ONLY');
  await panel.locator('[data-ak-cloud-connect]').click();
  await panel.locator('[data-akronikl-connection-status][data-connection-phase=connected]').waitFor();
  await closeSettings();

  await box.fill(draft);
  await box.evaluate(node=>node.setSelectionRange(4,12));
  await panel.locator('[data-ak-chat-upload]').setInputFiles({
    name:'i18n-fixture.txt',mimeType:'text/plain',buffer:Buffer.from(attachment)
  });
  await panel.locator('.ak-chat-files').getByText(/i18n-fixture\.txt/).waitFor();
  const modelCalls=fixture.backend.modelCalls();
  await page.setViewportSize({width:390,height:900});
  for(const locale of ['en','ru']){
    await language(locale);
    await checkMemory(locale);
    await closeSettings();
    await checkComposer(locale);
    assert.equal(fixture.backend.modelCalls(),modelCalls);
    await page.screenshot({path:path.join(out,'in-place-'+locale+'-390.png'),animations:'disabled'});
    checks.push('in-place '+locale+' localization, preserved draft, selection, attachment, provider and memory');
  }

  await send.click();
  await panel.locator('[data-tutor-answer]').filter({hasText:'SYNTHETIC_CHAT_ONLY_1'}).waitFor();
  const request=fixture.backend.chatRequests()[0];
  assert.equal(request.turns.at(-1).text,draft);
  assert.equal(request.turns.at(-1).attachments[0].data,attachment);
  assert(!JSON.stringify(request).includes(goal));
  checks.push('explicit send delivers only the selected attachment and draft to the synthetic provider');

  await recommend('ru');
  await language('en');
  await checkMemory('en');
  await closeSettings();
  const next=await recommend('en'),destination=await next.getAttribute('data-ak-brain-navigate');
  assert.equal(destination,'cpp.variables-scope');
  assert.equal(fixture.backend.chatRequests().length,1);
  await next.click();
  await panel.waitFor({state:'detached'});
  await page.waitForFunction(()=>document.querySelector('#app')?.dataset.akroniklRoute===location.hash);
  const params=new URLSearchParams(new URL(page.url()).hash.slice(1));
  assert.equal(params.get('lesson'),destination);
  assert.equal(params.get('locale'),'ru');
  assert.deepEqual(fixture.errors,[]);
  checks.push('local RU and EN recommendations, source and explicit navigation retain lesson locale');
} catch (error) {
  failure=error;
  throw error;
} finally {
  await fixture.close();
  await writeFile(path.join(out,'BRAIN-I18N-01.json'),JSON.stringify({
    status:failure?'FAIL':'PASS',generation:fixture.build.assetGeneration,checks,
    syntheticProvider:true,production:false,errors:fixture.errors,failure:failure?.message
  },null,2)+'\n');
}
