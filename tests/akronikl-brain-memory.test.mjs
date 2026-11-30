import assert from 'node:assert/strict';
import test from 'node:test';
import {accountStoragePrefix,createAccountStorageController} from '../core/account-storage.js';
import {
  BRAIN_MEMORY_CONSENT_KEY,BRAIN_MEMORY_EPOCH_KEY,BRAIN_MEMORY_GOAL_LENGTH,BRAIN_MEMORY_GOAL_LIMIT,
  BRAIN_MEMORY_KEY,BRAIN_MEMORY_PROGRESS_KEY,createBrainMemory
} from '../akronikl/brain/memory.mjs';

class LocalStorage {
  #rows=new Map();
  get length(){return this.#rows.size}
  key(index){return [...this.#rows.keys()][index]??null}
  getItem(key){return this.#rows.get(key)??null}
  setItem(key,value){this.#rows.set(key,String(value))}
  removeItem(key){this.#rows.delete(key)}
}

function setup(accountId='user-memory-a',localStorage=new LocalStorage(),openStorage){
  const account=createAccountStorageController({localStorage,sessionStorage:new LocalStorage(),legacyOwnerAccountId:accountId});
  account.initializeAccountStorage({accountId,status:'active'});
  const memory=createBrainMemory({readIdentity:account.verifiedAccount,openStorage:openStorage??account.accountLocalStorage});
  const rawKey=key=>accountStoragePrefix(accountId)+key;
  return {account,memory,localStorage,rawKey};
}

test('гость и неподтверждённый аккаунт не открывают локальное хранилище',()=>{
  for(const identity of [null,{accountId:'user-memory-a'},{accountId:'user-memory-a',status:'locked'}]){
    let opens=0;
    const memory=createBrainMemory({readIdentity:()=>identity,openStorage(){opens++;return new LocalStorage()}});
    assert.equal(memory.snapshot().available,false);
    assert.equal(memory.snapshot().useProgress,false);
    assert.throws(()=>memory.enable(),{code:'BRAIN_MEMORY_ACCOUNT_REQUIRED'});
    assert.equal(opens,0);
  }
});

test('обе настройки выключены по умолчанию, прогресс требует отдельного согласия',()=>{
  const {memory,localStorage,rawKey}=setup();
  assert.deepEqual(memory.snapshot(),{available:true,enabled:false,goals:[],explanation:'balanced',useProgress:false});
  assert.throws(()=>memory.addGoal('Синтетическая цель'),{code:'BRAIN_MEMORY_DISABLED'});
  assert.throws(()=>memory.setUseProgress(true),{code:'BRAIN_MEMORY_DISABLED'});
  assert.equal(localStorage.getItem(rawKey(BRAIN_MEMORY_KEY)),null);
  assert.equal(localStorage.getItem(rawKey(BRAIN_MEMORY_CONSENT_KEY)),null);
  assert.equal(memory.enable().enabled,true);
  assert.equal(memory.snapshot().useProgress,false);
  assert.equal(memory.setUseProgress(true).useProgress,true);
  assert.equal(memory.setUseProgress(false).useProgress,false);
  assert.equal(localStorage.getItem(rawKey(BRAIN_MEMORY_PROGRESS_KEY)),null);
});

test('цели и способ объяснения восстанавливаются, меняются и удаляются по одной',()=>{
  const {memory,account}=setup();
  memory.enable();
  const goal=memory.addGoal('  Пройти тему C++  ').goals[0];
  assert.equal(goal.text,'Пройти тему C++');
  memory.setExplanation('step-by-step');
  const reopened=createBrainMemory({readIdentity:account.verifiedAccount,openStorage:account.accountLocalStorage});
  assert.equal(reopened.snapshot().explanation,'step-by-step');
  assert.deepEqual(reopened.snapshot().goals,[goal]);
  reopened.editGoal(goal.id,'Пройти тему 1С');
  assert.equal(reopened.snapshot().goals[0].text,'Пройти тему 1С');
  assert.throws(()=>{reopened.snapshot().goals[0].text='Изменение'},TypeError);
  assert.deepEqual(reopened.removeGoal(goal.id).goals,[]);
  assert.throws(()=>reopened.removeGoal(goal.id),{code:'BRAIN_MEMORY_GOAL_MISSING'});
});

test('очистка снимает доступ к прогрессу, а отключение удаляет память и согласие',()=>{
  const {memory,localStorage,rawKey}=setup();
  memory.enable();
  memory.addGoal('Синтетическая цель');
  memory.setExplanation('simple');
  memory.setUseProgress(true);
  const before=localStorage.getItem(rawKey(BRAIN_MEMORY_CONSENT_KEY));
  assert.deepEqual(memory.clear(),{available:true,enabled:true,goals:[],explanation:'balanced',useProgress:false});
  assert.equal(localStorage.getItem(rawKey(BRAIN_MEMORY_CONSENT_KEY)),before);
  assert.notEqual(localStorage.getItem(rawKey(BRAIN_MEMORY_EPOCH_KEY)),null);
  memory.addGoal('Новая цель');
  memory.setUseProgress(true);
  assert.equal(memory.disable().enabled,false);
  for(const key of [BRAIN_MEMORY_KEY,BRAIN_MEMORY_CONSENT_KEY,BRAIN_MEMORY_PROGRESS_KEY,BRAIN_MEMORY_EPOCH_KEY]){
    assert.equal(localStorage.getItem(rawKey(key)),null);
  }
  assert.throws(()=>memory.setUseProgress(true),{code:'BRAIN_MEMORY_DISABLED'});
  assert.equal(memory.enable().useProgress,false);
});

test('новые ключи не участвуют в legacy adoption, аккаунты и сессии изолированы',()=>{
  const raw=new LocalStorage();
  raw.setItem(BRAIN_MEMORY_KEY,'unscoped private value');
  raw.setItem(BRAIN_MEMORY_CONSENT_KEY,crypto.randomUUID());
  const a=setup('user-memory-a',raw),b=setup('user-memory-b',raw);
  assert.equal(a.memory.snapshot().enabled,false);
  assert.equal(b.memory.snapshot().enabled,false);
  a.memory.enable();
  a.memory.addGoal('Синтетическая цель A');
  a.memory.setUseProgress(true);
  assert.equal(b.memory.snapshot().useProgress,false);
  assert.deepEqual(b.memory.snapshot().goals,[]);
  assert.equal(a.memory.acceptsStorageEvent(b.rawKey(BRAIN_MEMORY_CONSENT_KEY)),false);
  assert.equal(a.memory.acceptsStorageEvent(a.rawKey(BRAIN_MEMORY_PROGRESS_KEY)),true);
  a.account.lockAccountStorage();
  assert.equal(a.memory.snapshot().available,false);
  assert.throws(()=>a.memory.addGoal('Устаревшее окно'),{code:'BRAIN_MEMORY_ACCOUNT_REQUIRED'});
  assert.equal(raw.getItem(BRAIN_MEMORY_KEY),'unscoped private value');
});

test('отзыв при сохранении в соседней вкладке очищает устаревшую запись',()=>{
  const raw=new LocalStorage(),a=setup('user-memory-a',raw),b=setup('user-memory-a',raw);
  a.memory.enable();
  const scoped=a.account.accountLocalStorage();
  const stale=createBrainMemory({readIdentity:a.account.verifiedAccount,openStorage:()=>({
    ...scoped,setItem(key,value){
      scoped.setItem(key,value);
      if(key===BRAIN_MEMORY_KEY)b.memory.disable();
    }
  })});
  assert.throws(()=>stale.addGoal('Синтетическая устаревшая запись'),{code:'BRAIN_MEMORY_PERMISSION_CHANGED'});
  assert.deepEqual(stale.snapshot().goals,[]);
  assert.equal(raw.getItem(a.rawKey(BRAIN_MEMORY_KEY)),null);
  assert.equal(raw.getItem(a.rawKey(BRAIN_MEMORY_CONSENT_KEY)),null);
});

test('редактирование цели не восстанавливает доступ к результатам после отзыва в соседней вкладке',()=>{
  const raw=new LocalStorage(),a=setup('user-memory-a',raw),b=setup('user-memory-a',raw);
  a.memory.enable();
  a.memory.setUseProgress(true);
  const scoped=a.account.accountLocalStorage();
  const writer=createBrainMemory({readIdentity:a.account.verifiedAccount,openStorage:()=>({
    ...scoped,setItem(key,value){
      if(key===BRAIN_MEMORY_KEY)b.memory.setUseProgress(false);
      scoped.setItem(key,value);
    }
  })});
  const result=writer.addGoal('Синтетическая цель');
  assert.equal(result.useProgress,false);
  assert.equal(raw.getItem(a.rawKey(BRAIN_MEMORY_PROGRESS_KEY)),null);
  assert.equal(Object.hasOwn(JSON.parse(raw.getItem(a.rawKey(BRAIN_MEMORY_KEY))),'useProgress'),false);
  assert.equal(writer.snapshot().goals.length,1);
});

test('очистка после отзыва в соседней вкладке не возобновляет согласие',()=>{
  const raw=new LocalStorage(),a=setup('user-memory-a',raw),b=setup('user-memory-a',raw);
  a.memory.enable();
  a.memory.addGoal('Синтетическая цель');
  const scoped=a.account.accountLocalStorage();
  const writer=createBrainMemory({readIdentity:a.account.verifiedAccount,openStorage:()=>({
    ...scoped,setItem(key,value){
      if(key===BRAIN_MEMORY_EPOCH_KEY)b.memory.disable();
      scoped.setItem(key,value);
    }
  })});
  assert.throws(()=>writer.clear(),{code:'BRAIN_MEMORY_PERMISSION_CHANGED'});
  assert.equal(writer.snapshot().enabled,false);
  assert.equal(raw.getItem(a.rawKey(BRAIN_MEMORY_CONSENT_KEY)),null);
  assert.equal(raw.getItem(a.rawKey(BRAIN_MEMORY_EPOCH_KEY)),null);
});

test('очистка в соседней вкладке сбрасывает незавершённое сохранение цели',()=>{
  const raw=new LocalStorage(),a=setup('user-memory-a',raw),b=setup('user-memory-a',raw);
  a.memory.enable();
  const scoped=a.account.accountLocalStorage();
  const writer=createBrainMemory({readIdentity:a.account.verifiedAccount,openStorage:()=>({
    ...scoped,setItem(key,value){
      if(key===BRAIN_MEMORY_KEY)b.memory.clear();
      scoped.setItem(key,value);
    }
  })});
  assert.throws(()=>writer.addGoal('Устаревшая цель'),{code:'BRAIN_MEMORY_PERMISSION_CHANGED'});
  assert.equal(writer.snapshot().enabled,true);
  assert.deepEqual(writer.snapshot().goals,[]);
  assert.equal(raw.getItem(a.rawKey(BRAIN_MEMORY_KEY)),null);
});

test('лимиты и повреждённый формат не распространяют лишние данные',()=>{
  const {memory,localStorage,rawKey}=setup();
  memory.enable();
  assert.throws(()=>memory.addGoal('x'.repeat(BRAIN_MEMORY_GOAL_LENGTH+1)),{code:'BRAIN_MEMORY_GOAL_INVALID'});
  assert.throws(()=>memory.addGoal('Строка\nс переносом'),{code:'BRAIN_MEMORY_GOAL_INVALID'});
  assert.throws(()=>memory.setExplanation('other'),{code:'BRAIN_MEMORY_PREFERENCE_INVALID'});
  for(let index=0;index<BRAIN_MEMORY_GOAL_LIMIT;index++)memory.addGoal('Цель '+index);
  assert.throws(()=>memory.addGoal('Лишняя цель'),{code:'BRAIN_MEMORY_GOAL_LIMIT'});
  const stored=JSON.parse(localStorage.getItem(rawKey(BRAIN_MEMORY_KEY)));
  assert.deepEqual(Object.keys(stored).sort(),['accountId','epoch','explanation','goals','scope','version']);
  localStorage.setItem(rawKey(BRAIN_MEMORY_KEY),JSON.stringify({...stored,accountId:'another-account'}));
  assert.deepEqual(memory.snapshot().goals,[]);
  localStorage.setItem(rawKey(BRAIN_MEMORY_CONSENT_KEY),'invalid');
  assert.equal(memory.snapshot().enabled,false);
  memory.dispose();
  assert.equal(memory.snapshot().available,false);
});
