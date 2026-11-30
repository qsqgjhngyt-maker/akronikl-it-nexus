import test from 'node:test';import assert from 'node:assert/strict';import {withEarlyIntro} from '../core/startup-intro-early-html.js';
import {observeEntryIntroAuthIntent} from '../core/startup-intro-entry-return.js';
import {INTRO_HANDOFF_KEY,readIntroHandoff} from '../core/startup-intro-policy.js';
test('early launch is same-origin, idempotent and preserves login body and native cover',()=>{
 const html='<html><head></head><body><details data-startup-cover open><summary>Skip</summary></details><button data-login>Passkey</button></body></html>',out=withEarlyIntro(html,'ui1a-synthetic-20261030');assert.equal(withEarlyIntro(out,'ui1a-synthetic-20261030'),out);assert.ok(out.endsWith(html.slice(html.indexOf('<body>'))));assert.equal((out.match(/data-startup-intro-early/g)||[]).length,1);assert.match(out,/type="module" async fetchpriority="high"/);assert.doesNotMatch(out,/https?:|blob:|nonce|cookie/i);assert.throws(()=>withEarlyIntro(html,'../other'));
});
test('new generation replaces only its own early tags instead of loading two scenes',()=>{
 const html='<html><head><link href="/keep.css" rel="stylesheet"></head><body>Login</body></html>',old=withEarlyIntro(html,'ui1a-old'),next=withEarlyIntro(old,'ui1a-next');assert.doesNotMatch(next,/ui1a-old/);assert.equal((next.match(/ui1a-next/g)||[]).length,3);assert.match(next,/href="\/keep.css"/);assert.equal(withEarlyIntro(next,'ui1a-next'),next);
});
test('намерение войти сохраняется до загрузки заставки и передаётся один раз',()=>{
 const attributes=new Set(),clicks=[],pagehides=[],writes=new Map();
 const documentRef={
  documentElement:{hasAttribute:name=>attributes.has(name),setAttribute:name=>attributes.add(name)},
  addEventListener:(type,listener,options)=>{assert.equal(type,'click');assert.equal(options.capture,true);clicks.push(listener)},
 };
 const windowRef={
  addEventListener:(type,listener,options)=>{assert.equal(type,'pagehide');assert.equal(options.once,true);pagehides.push(listener)},
  sessionStorage:{getItem:key=>writes.get(key),setItem:(key,value)=>writes.set(key,value)},
 };
 let clock=1000;
 const environment={documentRef,windowRef,now:()=>clock};
 observeEntryIntroAuthIntent(environment);
 clicks[0]({target:{closest:()=>null}});
 assert.equal(attributes.has('data-nexus-entry-intro-auth-intent'),false);
 clicks[0]({target:{closest:selector=>selector.includes('[data-login]')}});
 observeEntryIntroAuthIntent(environment);
 assert.equal(clicks.length,1);
 assert.equal(pagehides.length,1);
 assert.equal(attributes.has('data-nexus-entry-intro-auth-intent'),true);
 assert.equal(writes.size,0);
 clock=2000;
 pagehides[0]();
 assert.deepEqual([...writes.keys()],[INTRO_HANDOFF_KEY]);
 assert.equal(readIntroHandoff(windowRef.sessionStorage,clock),true);
});
