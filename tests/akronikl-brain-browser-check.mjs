import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {authenticatedFixture} from './helpers/akronikl-authenticated-fixture.mjs';
import {nativeOfflineFixture} from './helpers/native-offline-fixture.mjs';

const courses=[['cpp','cpp.data-types'],['c','c.read-input'],['onec','onec.p2.topic-1'],
  ['1c-enterprise','1c-enterprise.a2.topic-2']];
const prompts={
  simplify:['Объясни проще','Explain it more simply'],
  diagnostic:['Почему здесь ошибка?','Why is there an error here?'],
  similar:['Покажи похожий пример','Show me a similar example'],
  practiceHint:['Подскажи первый шаг','Give me a hint for the first step'],
  repeat:['Что мне повторить?','What should I review?'],
  next:['Какую тему изучать дальше?','Which topic should I study next?']
};
const route=(course,lesson,locale,stage='explanation')=>'#'+new URLSearchParams({course,lesson,stage,locale});
const dialog=page=>page.locator('[data-akronikl-panel]');
const ready=page=>page.waitForFunction(()=>{
  const root=document.querySelector('#offlineApp')||document.querySelector('#app');
  return root?.dataset.akroniklRoute===location.hash;
});
async function open(page){
  await ready(page);
  await page.locator('[data-akronikl-open],#askAkronikl').filter({visible:true}).first().click();
  await dialog(page).locator('[data-akronikl-message]').waitFor();
}
async function language(page,locale){
  if(await dialog(page).getAttribute('lang')===locale)return;
  await dialog(page).locator('[data-akronikl-settings]').click();
  await dialog(page).locator('[data-ak-language]').selectOption(locale);
  await page.keyboard.press('Escape');
}
async function ask(page,intent,locale,{baseline=false}={}){
  const modal=dialog(page),box=modal.locator('[data-akronikl-message]');
  await box.fill(prompts[intent][locale==='en'?1:0]);
  const start=performance.now();
  const count=await modal.locator('.ak-assistant').count();
  await modal.locator('[data-akronikl-send]').click();
  if(baseline){
    await page.waitForFunction(count=>document.querySelectorAll('[data-akronikl-panel] .ak-assistant').length>count,count);
    const item=modal.locator('.ak-assistant').last();
    return {text:(await item.locator('.ak-message-text').textContent()).slice(0,500),
      sources:await item.locator('.ak-source').count(),milliseconds:Math.round(performance.now()-start)};
  }
  const item=modal.locator('[data-ak-brain-answer="'+intent+'"]').last();
  await item.waitFor();
  const text=await item.locator('.ak-message-text').textContent();
  assert(text.trim().length>30);
  assert.equal(await item.locator('.ak-source').count(),1);
  assert.match(await item.locator('.ak-source small').textContent(),/ · [a-z0-9]/i);
  return {item,text:text.slice(0,500),sources:1,milliseconds:Math.round(performance.now()-start)};
}

async function online(){
  const baseline=process.argv.includes('--baseline');
  const f=await authenticatedFixture(path.resolve(process.env.NEXUS_FRONTEND_DIR));
  const out=path.resolve(process.env.NEXUS_AKRONIKL_EVIDENCE);
  await mkdir(out,{recursive:true});
  const samples=[],permitted=[];
  let error;
  try{
    const page=await f.launch();
    await f.enrollOwner(page);
    page.on('request',request=>{
      if(request.method()==='POST'||request.method()==='PUT')permitted.push({
        path:new URL(request.url()).pathname,containsFixtureGoal:(request.postData()||'').includes('SYNTHETIC_BRAIN_GOAL')
      });
    });
    for(const [course,lesson] of courses){
      for(const locale of ['ru','en']){
        await page.setViewportSize({width:locale==='en'?390:1440,height:940});
        await page.goto(f.origin+'/index.html'+route(course,lesson,locale));
        await open(page);
        await language(page,locale);
        for(const intent of baseline?['simplify','diagnostic','next']:Object.keys(prompts)){
          const {item,...observed}=await ask(page,intent,locale,{baseline});
          samples.push({course,lesson,locale,intent,...observed});
          assert.equal(new URL(page.url()).hash,route(course,lesson,locale));
        }
        if(!baseline){
          const suggested=dialog(page).locator('[data-ak-brain-answer=next] [data-ak-brain-navigate]').first();
          const destination=await suggested.getAttribute('data-ak-brain-navigate');
          assert(destination?.startsWith(course+'.'));
          if(locale==='en'){
            await page.screenshot({path:path.join(out,course+'-en-390.png'),animations:'disabled'});
            await suggested.click();await dialog(page).waitFor({state:'detached'});await ready(page);
            assert.equal(new URLSearchParams(new URL(page.url()).hash.slice(1)).get('lesson'),destination);
          }
        }
      }
      console.log('PASS '+course+(baseline?' baseline':' RU/EN'));
    }
    if(!baseline){
      await page.setViewportSize({width:320,height:900});
      await page.goto(f.origin+'/index.html'+route('cpp','cpp.data-types','ru'));
      await open(page);
      const modal=dialog(page);
      await modal.locator('[data-akronikl-settings]').click();
      await modal.locator('button[aria-controls=ak-settings-privacy]').click();
      const memory=modal.locator('[data-ak-brain-memory]');
      await memory.waitFor();
      await memory.locator('[data-ak-brain-memory-enable]').click();
      assert.equal(await memory.locator('[data-ak-brain-use-progress]').isChecked(),false);
      await memory.locator('[data-ak-brain-explanation]').selectOption('concise');
      await memory.locator('[data-ak-brain-goal-input]').fill('SYNTHETIC_BRAIN_GOAL');
      await memory.locator('form button[type=submit]').click();
      await memory.getByText('SYNTHETIC_BRAIN_GOAL',{exact:true}).waitFor();
      await page.screenshot({path:path.join(out,'memory-320.png'),animations:'disabled'});
      await page.keyboard.press('Escape');
      const answer=await ask(page,'repeat','ru');
      assert.match(await answer.item.textContent(),/SYNTHETIC_BRAIN_GOAL/);
      await modal.locator('[data-akronikl-settings]').click();
      await modal.locator('button[aria-controls=ak-settings-privacy]').click();
      await memory.locator('[data-ak-brain-memory-disable]').click();
      assert.equal(await modal.locator('[data-ak-brain-answer]').count(),0);
      await page.keyboard.press('Escape');
      await ask(page,'simplify','ru');
      assert.equal(permitted.some(row=>row.containsFixtureGoal),false);
      assert.equal(permitted.some(row=>row.path.endsWith('/chat')),false);
      console.log('PASS memory opt-in, revoke, chat and provider boundary');
    }
    assert.deepEqual(f.errors,[]);
  }catch(e){error=e;throw e}
  finally{
    await f.close();
    await writeFile(path.join(out,'BROWSER.json'),JSON.stringify({
      status:error?'FAIL':'PASS',baseline,generation:f.build.assetGeneration,samples,errors:f.errors,
      failure:error?.message,authenticator:'synthetic CTAP2',production:false
    },null,2)+'\n');
  }
}

async function offline(){
  const f=await nativeOfflineFixture('akronikl-brain'),samples=[];
  let error;
  try{
    let page=await f.launch();
    await page.goto(f.origin+'/offline.html#view=academy');
    await f.waitReady();
    await f.closeBrowser();
    f.networkDown();page=await f.launch();await f.context.setOffline(true);
    for(const [course,lesson] of courses){
      await page.setViewportSize({width:390,height:844});
      const response=await page.goto(f.origin+'/offline.html'+route(course,lesson,'en'));
      if(response)assert.equal(response.fromServiceWorker(),true);
      assert.equal(await page.evaluate(()=>navigator.onLine),false);
      await open(page);await language(page,'en');
      const {item,...sample}=await ask(page,'simplify','en');
      assert.match(await item.textContent(),/Study tutor/);
      samples.push({course,lesson,...sample});
      await dialog(page).locator('[data-akronikl-settings]').click();
      await dialog(page).locator('button[aria-controls=ak-settings-privacy]').click();
      assert.equal(await dialog(page).locator('[data-ak-brain-memory]').count(),0);
      await page.keyboard.press('Escape');await page.keyboard.press('Escape');
      console.log('PASS '+course+' cold offline');
    }
    assert.deepEqual(f.errors,[]);
  }catch(e){error=e;throw e}
  finally{await f.finish({status:error?'FAIL':'PASS',samples,failure:error?.message,realServiceWorker:true})}
}

if(process.argv.includes('--offline'))await offline();else await online();
