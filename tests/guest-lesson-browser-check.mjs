import assert from 'node:assert/strict';
import https from 'node:https';
import path from 'node:path';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {GATEWAY_ORIGIN} from '../server-access/bff/account-read.mjs';
import {staticMime} from '../pwa/static-mime.js';
import {bindRuntimeTransport} from './helpers/runtime-transport.mjs';
import {bindIntroTransport} from './helpers/intro-transport.mjs';

const root=path.resolve(process.env.NEXUS_FRONTEND_DIR);
const output=path.resolve(process.env.NEXUS_NATIVE_EVIDENCE);
const cache=path.resolve(process.env.NEXUS_PINNED_RUNTIME_DIR);
const {chromium}=await import(pathToFileURL(process.env.NEXUS_PLAYWRIGHT_MODULE));
const {assetGeneration,files}=JSON.parse(await readFile(path.join(root,'BUILD_MANIFEST.json'),'utf8'));
const {sourceCommit}=JSON.parse(await readFile(path.join(root,'CLARITY_BUILD_SCOPE.json'),'utf8'));
const publicPaths=new Map(files.map(record=>[new URL(record.file,GATEWAY_ORIGIN+'/').pathname,record.file]));
const lessonPath='/releases/'+assetGeneration+'/courses/guest-cpp/index.html';
const entryPath='/account/entry/';
const entry=await readFile(path.join(root,'account/entry/index.html'));
const requests=[],checks=[],mediaRequests=[],runtimeRequests=[];
const send=(res,status,type,body,head=false,cacheControl='no-store')=>{
 res.writeHead(status,{'content-type':type,'cache-control':cacheControl,'x-content-type-options':'nosniff'});
 res.end(head?undefined:body);
};
const server=https.createServer({
 key:await readFile(path.join(cache,'qa-key.pem')),
 cert:await readFile(path.join(cache,'qa-cert.pem')),
},async(req,res)=>{
 const uri=new URL(req.url,GATEWAY_ORIGIN).pathname;
 requests.push({method:req.method,uri});
 try{
  if(!['GET','HEAD'].includes(req.method))return send(res,405,'text/plain','Read only');
  const head=req.method==='HEAD';
  if(uri===entryPath)return send(res,200,'text/html',entry,head);
  if(uri==='/favicon.ico')return send(res,204,'text/plain','',head);
  if(uri==='/api/v2/account/oauth/providers')return send(res,200,'application/json','{"providers":[]}',head);
  if(uri==='/api/v2/account'||uri==='/nexus-shell.html')return send(res,401,'application/json','{"error":{"code":"SESSION_REQUIRED"}}',head);
  const file=publicPaths.get(uri);
  if(!file)return send(res,404,'text/plain','Not found');
  return send(res,200,staticMime(file),await readFile(path.join(root,file)),head,'public, max-age=0');
 }catch{send(res,500,'text/plain','Fixture failure');}
});
const sockets=new Set();
server.on('connection',socket=>{sockets.add(socket);socket.once('close',()=>sockets.delete(socket))});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const host=new URL(GATEWAY_ORIGIN).hostname;
const browser=await chromium.launch({headless:true,executablePath:process.env.NEXUS_CHROME_PATH,args:[
 '--disable-background-networking','--no-proxy-server','--ignore-certificate-errors',
 '--host-resolver-rules=MAP '+host+' 127.0.0.1:'+server.address().port,
]});
await mkdir(output,{recursive:true});
const origin=GATEWAY_ORIGIN;
const select=key=>'[data-guest-'+key+']';
const record=(description,data={})=>{checks.push({description,...data});console.log('PASS '+description)};
const errors=[];
try{
 const ctx=await browser.newContext({ignoreHTTPSErrors:true,viewport:{width:1366,height:900}});
 await ctx.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
 await bindIntroTransport(ctx,{frontend:root,requests:mediaRequests});
 await bindRuntimeTransport(ctx);
 ctx.on('request',request=>{if(new URL(request.url()).hostname==='cdn.jsdelivr.net')runtimeRequests.push(new URL(request.url()).pathname)});
 const page=await ctx.newPage();
 page.setDefaultTimeout(35000);
 page.on('pageerror',error=>errors.push(error.message));
 const intro=page.locator('[data-startup-intro][open]');
 const settings=page.getByRole('button',{name:'Настройки запуска'});
 await page.goto(origin+entryPath,{waitUntil:'domcontentloaded'});
 await intro.waitFor();
 await intro.getByRole('button',{name:/Пропустить/}).click();
 await intro.waitFor({state:'detached'});
 await page.reload({waitUntil:'domcontentloaded'});
 await settings.waitFor();
 assert.equal(await intro.count(),0);
 await settings.click();
 const toggle=page.getByRole('checkbox',{name:'Показывать заставку при открытии страницы входа'});
 assert.equal(await toggle.isChecked(),true);
 await toggle.uncheck();
 await page.getByRole('button',{name:'Закрыть',exact:true}).click();
 await page.goto(origin+entryPath+'?fixture=fresh',{waitUntil:'domcontentloaded'});
 await settings.waitFor();
 assert.equal(await intro.count(),0);
 await settings.click();
 assert.equal(await toggle.isChecked(),false);
 await page.getByRole('button',{name:'Закрыть',exact:true}).click();
 record('Автопоказ при чистом открытии, пропуск при F5, сохранение выключения');
 await page.getByRole('link',{name:'Попробовать урок C++'}).click();
 const card=page.locator('#lesson-preview');
 assert.equal(await card.locator('img').count(),0);
 assert.equal(await card.getByRole('link',{name:'Пройти пробный урок'}).getAttribute('href'),lessonPath);
 assert.equal(runtimeRequests.length,0);
 await card.getByRole('link',{name:'Пройти пробный урок'}).click();
 await page.locator(select('content')).waitFor();
 assert.equal(new URL(page.url()).pathname,lessonPath);
 assert.equal((await ctx.request.get(origin+'/nexus-shell.html')).status(),401);
 const editor=page.getByRole('textbox',{name:'Редактор исходного кода'});
 const run=page.getByRole('button',{name:'Запустить код'});
 const result=page.locator(select('output'));
 const feedback=page.locator(select('feedback'));
 await editor.focus();
 await page.keyboard.press('Tab');
 assert.equal(await run.evaluate(button=>button===document.activeElement),true);
 await page.keyboard.press('Shift+Tab');
 assert.equal(await editor.evaluate(input=>input===document.activeElement),true);
 await page.screenshot({path:path.join(output,'lesson-1366.png'),fullPage:true});
 record('Урок открывается с входа, защищённая оболочка отвечает 401, Tab выходит из редактора');
 const storage=await page.evaluate(async()=>({
  local:Object.keys(localStorage).sort(),session:Object.keys(sessionStorage).sort(),
  databases:(await indexedDB.databases()).map(db=>db.name).sort(),
 }));
 async function compile(){
  await run.click();
  await page.waitForFunction(()=>!document.querySelector('[data-guest-run]').disabled,undefined,{timeout:180000});
  return (await result.textContent()).trim();
 }
 await page.getByRole('radio',{name:'Hello, Nexus!',exact:true}).check();
 const greeting=await editor.inputValue();
 assert.match(await compile(),/^Hello, Nexus!\s+Код завершения: 0$/);
 assert.match(await feedback.textContent(),/Прогноз совпал/);
 assert.equal(await page.evaluate(()=>!!navigator.serviceWorker.controller),true);
 record('Прогноз сверён с реальным выводом WASI в холодном гостевом профиле');
 await page.getByRole('button',{name:/Свой текст/}).click();
 const own=(await editor.inputValue()).replace('Hello, Nexus!','Welcome to the workshop!');
 await editor.fill(own);
 assert.match(await compile(),/^Welcome to the workshop!\s+Код завершения: 0$/);
 assert.match(await feedback.textContent(),/Вывод совпал/);
 record('Новая строка из изменённого исходника появилась в Code Studio');
 await page.getByRole('button',{name:/Исправление/}).click();
 assert.match(await compile(),/Ошибка компиляции|Ошибка синтаксиса/);
 assert.equal(await page.locator('#codeStudioProblems').isVisible(),true);
 await editor.fill(greeting);
 assert.match(await compile(),/^Hello, Nexus!\s+Код завершения: 0$/);
 await page.getByRole('button',{name:/Свой текст/}).click();
 assert.equal(await editor.inputValue(),own);
 record('Компилятор обнаружил синтаксическую ошибку. После исправления вывод появился, черновик соседнего задания сохранён в памяти');
 const after=await page.evaluate(async()=>({
  local:Object.keys(localStorage).sort(),session:Object.keys(sessionStorage).sort(),
  databases:(await indexedDB.databases()).map(db=>db.name).sort(),
 }));
 assert.deepEqual(after.local,storage.local);assert.deepEqual(after.session,storage.session);
 assert(after.databases.every(name=>storage.databases.includes(name)||name==='nexus-verified-public-assets-v1'),JSON.stringify(after.databases));
 assert.deepEqual(requests.filter(request=>request.method!=='GET'&&request.method!=='HEAD'),[]);
 assert.equal(requests.some(request=>request.uri.startsWith('/api/')&&!['/api/v2/account','/api/v2/account/oauth/providers'].includes(request.uri)),false);
 record('Нет записи аккаунта, прогресса, проекта или отправки текста на сервер');
 for(const width of [320,390]){
  await page.setViewportSize({width,height:844});
  await page.goto(origin+lessonPath,{waitUntil:'domcontentloaded'});
  await page.locator(select('content')).waitFor();
  const geometry=await page.evaluate(()=>({window:innerWidth,document:document.documentElement.scrollWidth,
   button:document.querySelector('[data-guest-run]').getBoundingClientRect().height}));
  assert(geometry.document<=width&&geometry.button>=44);
  await page.screenshot({path:path.join(output,'lesson-'+width+'.png'),fullPage:true});
  record('Урок и Code Studio доступны на '+width+' px',geometry);
 }
 await page.getByRole('link',{name:'На страницу входа'}).click();
 await page.locator('#lesson-preview').waitFor();
 await settings.waitFor();
 assert.equal(new URL(page.url()).hash,'#lesson-preview');
 assert.equal(await intro.count(),0);
 assert.deepEqual(errors,[]);
 const proof={status:'PASS',sourceCommit,assetGeneration,realCodeStudio:true,realServiceWorker:true,realClangWasi:true,production:false,checks,browser:browser.version(),runtimeTransport:'verified pinned compiler bytes served by QA fixture'};
 await writeFile(path.join(output,'GUEST_LESSON_PASS.json'),JSON.stringify(proof,null,2)+'\n');
 await ctx.close();
}finally{
 await browser.close();
 for(const socket of sockets)socket.destroy();
 await new Promise(resolve=>server.close(resolve));
}

