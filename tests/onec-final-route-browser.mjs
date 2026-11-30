import assert from'node:assert/strict';import fs from'node:fs/promises';import path from'node:path';import http from'node:http';import{fileURLToPath,pathToFileURL}from'node:url';import{goOnec,launchOnecBrowser,createOfflineOnecContext}from'./onec-browser-engine.mjs';import{buildOnecOffline}from'../tools/build-onec-offline.mjs';
const root=path.resolve(fileURLToPath(new URL('../',import.meta.url))),out=path.resolve(process.env.ONEC_EVIDENCE||'onec-final-route-evidence');await fs.mkdir(out,{recursive:true});
const server=http.createServer(async(req,res)=>{try{const file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://fixture').pathname));if(!file.startsWith(root+path.sep))throw Error('PATH');res.setHeader('content-type',({'.html':'text/html; charset=utf-8','.mjs':'text/javascript','.js':'text/javascript','.json':'application/json','.css':'text/css'})[path.extname(file)]||'application/octet-stream');res.end(await fs.readFile(file));}catch{res.writeHead(404);res.end();}});await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port,pw=await import(pathToFileURL(process.env.NEXUS_PLAYWRIGHT_MODULE)),browser=await launchOnecBrowser(pw),checks=[],errors=[];
async function check(page,base,offline){
 for(const course of['onec','1c-enterprise'])for(const locale of['ru','en']){
  const other=course==='onec'?'1c-enterprise':'onec',priorLocale=locale==='ru'?'en':'ru';await goOnec(page,base+`#course=${other}&locale=${priorLocale}&assessment=final`);await page.locator('[data-final-portfolio]').fill('PRESERVED prior '+other+' '+priorLocale);await page.waitForFunction(()=>document.querySelector('[data-final-status]')?.dataset.error==='false');
  await goOnec(page,base+`#course=${course}&locale=${locale}&assessment=final`);assert.equal(await page.locator('[data-final-assessment]').getAttribute('data-final-assessment'),course);assert.equal(await page.locator('[data-course-locale]').getAttribute('data-course-locale'),locale);
  const key='akronikl:it-nexus:onec-final:v1:'+course,otherKey='akronikl:it-nexus:onec-final:v1:'+other,before=await page.evaluate(({key,otherKey})=>({target:localStorage.getItem(key),other:localStorage.getItem(otherKey)}),{key,otherKey});
  await page.evaluate(key=>{window.__routeSet=Storage.prototype.setItem;window.__routeRejected=0;Storage.prototype.setItem=function(k,v){if(k===key){window.__routeRejected++;throw Error('synthetic exact-target quota')}return window.__routeSet.call(this,k,v)}},key);
  const note='UNSAVED exact target '+course+' '+locale;await page.locator('[data-final-portfolio]').fill(note);await page.waitForFunction(()=>window.__routeRejected>0);await page.locator('[data-final-status][data-error=true]').waitFor();assert.equal(await page.locator('[data-final-portfolio]').inputValue(),note);assert.deepEqual(await page.evaluate(({key,otherKey})=>({target:localStorage.getItem(key),other:localStorage.getItem(otherKey)}),{key,otherKey}),before);
  await page.evaluate(()=>{Storage.prototype.setItem=window.__routeSet});checks.push({course,locale,offline,status:'PASS',correctRenderedCourseAndLocale:true,exactTargetFailureObserved:true,unsavedTextIntact:true,bothHistoriesUnchanged:true});
 }
}
try{
 const c=await browser.newContext({viewport:{width:390,height:844}}),p=await c.newPage();
 p.on('pageerror',e=>errors.push(e.message));
 const online=origin+'/courses/onec-education/index.html',target=online+'#course=onec&locale=ru&assessment=final';
 await goOnec(p,online+'#course=1c-enterprise&locale=en&assessment=final');
 // Удерживаем данные новой работы до проверки формы предыдущего курса.
 const targetSpec='**/courses/onec/final-assessment.json';
 let release;
 const held=new Promise(resolve=>{release=resolve;});
 await p.route(targetSpec,async route=>{await held;await route.continue();},{times:1});
 try{
  await Promise.all([p.waitForRequest(targetSpec),p.goto(target)]);
  await p.locator('[data-final-form]').waitFor();
  assert.equal(await p.locator('[data-final-assessment]').getAttribute('data-final-assessment'),'1c-enterprise','Negative control: an existing form belongs to the previous course while the new course data is pending');
 }finally{release();}
 await goOnec(p,target);
 assert.equal(await p.locator('[data-final-assessment]').getAttribute('data-final-assessment'),'onec');
 await check(p,online,false);
 await c.close();
 await buildOnecOffline(path.join(out,'final-route-offline'));
 const cold=await createOfflineOnecContext(browser,{viewport:{width:390,height:844}},origin+'/network-denial'),q=await cold.newPage();
 q.on('pageerror',e=>errors.push(e.message));
 let httpRequests=0;
 q.on('request',r=>{if(/^https?:/.test(r.url()))httpRequests++});
 await check(q,pathToFileURL(path.join(out,'final-route-offline/onec-offline.html')).href,true);
 await cold.close();
 assert.equal(httpRequests,0);
 assert.deepEqual(errors,[]);
 await fs.writeFile(path.join(out,'FINAL_ROUTE_BROWSER_RESULT.json'),JSON.stringify({status:'AUTOMATED PASS',checks,oldAnyFormReadinessRejectedByNegativeControl:true,targetResponseHeld:true,offlineHttpRequests:httpRequests,errors,realAccountUsed:false,productionChanged:false},null,2)+'\n');
 console.log(JSON.stringify({status:'AUTOMATED PASS',checks:checks.length,exactTargetQuotaAndPreservation:true,negativeControl:true}));
}finally{await browser.close();await new Promise(r=>server.close(r));}
