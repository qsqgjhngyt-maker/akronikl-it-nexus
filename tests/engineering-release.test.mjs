import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {readAcademyCardCatalog,engineeringGeneration} from '../tools/academy-card-catalog.mjs';
import {academyCourseCards} from '../core/academy-course-cards.js';
import {auditGuestPresentation} from '../tools/nexus-audit-guest.mjs';
import {engineeringDrafts} from '../core/engineering-drafts.mjs';
import {initializeAccountStorage,lockAccountStorage,accountStoragePrefix} from '../core/account-storage.js';
import {isEngineeringPreview,isEngineeringRelease} from '../core/engineering-preview-access.mjs';

const ids=['is-architecture','is-design-methods','se-foundations','se-tools','git-collaboration'];
const generation='ui1a-p4q-engineering-123456789abc';
test('Выпуск открывает только 93 согласованные темы и сохраняет остальные карточки',()=>{
 const original=JSON.parse(readAcademyCardCatalog('.'));
 const current=JSON.parse(readAcademyCardCatalog('.',{engineeringRelease:true}));
 assert.deepEqual(current.courses.filter(c=>!ids.includes(c.id)),original.courses.filter(c=>!ids.includes(c.id)));
 assert.deepEqual(ids.map(id=>current.courseCardCounts[id].topics),[18,23,24,24,4]);
 const active=academyCourseCards(current).filter(c=>c.status==='available-alpha');
 assert.equal(active.length,10);
 assert.equal(active.reduce((sum,c)=>sum+c.profile.topics,0),389);
 for(const id of ids){
   const card=active.find(c=>c.id===id);
   assert.equal(card.route,'#course='+id);
   for(const language of ['ru','en'])assert.ok(card.profile.outcome[language].trim());
 }
 const git=active.find(c=>c.id===ids.at(-1)).profile;
 assert.equal(git.modules,1);
 assert.match(git.outcome.ru,/Доступен модуль 1 из 6/);
 assert.match(git.outcome.en,/Module 1 of 6/);
 const page=auditGuestPresentation(readFileSync('server-access/public/entry.html','utf8'),{generation,version:'0.1.7-alpha.2.4.6-ui1a.10.24.9-academy.3'});
 assert.match(page,/389 тем · RU \/ EN/);
 assert.match(page,/10 курсов/);
 assert.doesNotMatch(page,/academyPreview|localhost/);
});
test('Внешний URL не открывает локальный режим',()=>{
 assert.ok(engineeringGeneration.test(generation));
 assert.equal(isEngineeringRelease(),false);
 assert.equal(isEngineeringPreview(new URL('https://example.org/?academyPreview=engineering')),false);
 for(const id of [generation+'f',generation.slice(0,-1),'ui1a-engineering-preview-m1'])assert.equal(engineeringGeneration.test(id),false);
});
test('Черновики двух аккаунтов, гостевой вкладки и предпросмотра не смешиваются',()=>{
 const store=()=>{const data=new Map();return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),key:i=>[...data.keys()][i],get length(){return data.size}}};
 const local=globalThis.localStorage=store();
 globalThis.sessionStorage=store();
 const key='nexus:engineering-preview:lab:v1:template:ru';
 engineeringDrafts(false).setItem(key,'preview');
 const guest=engineeringDrafts(true);
 assert.equal(guest.getItem(key),null);
 guest.setItem(key,'guest');
 assert.equal(engineeringDrafts(true).getItem(key),'guest');
 const a={accountId:'synthetic-first',status:'active'}, b={accountId:'synthetic-second',status:'active'};
 const scoped=identity=>accountStoragePrefix(identity.accountId)+'akronikl:it-nexus:engineering:v1:'+key;
 local.setItem(scoped(b),'b');
 initializeAccountStorage(a);
 assert.throws(()=>guest.getItem(key),/ACCOUNT_CHANGED/);
 const mine=engineeringDrafts(true);
 assert.equal(mine.getItem(key),null);
 mine.setItem(key,'a');
 assert.equal(engineeringDrafts(true).getItem(key),'a');
 assert.equal(local.getItem(scoped(b)),'b');
 assert.equal(local.getItem(key),'preview');
 lockAccountStorage();
 assert.throws(()=>mine.setItem(key,'after logout'),/ACCOUNT_CHANGED/);
 assert.equal(engineeringDrafts(true).getItem(key),'guest');
});
