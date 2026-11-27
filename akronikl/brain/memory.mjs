import {accountLocalStorage,accountStoragePrefix,BRAIN_MEMORY_KEY,verifiedAccount} from '../../core/account-storage.js';

export {BRAIN_MEMORY_KEY};
export const BRAIN_MEMORY_CONSENT_KEY=BRAIN_MEMORY_KEY+':consent';
export const BRAIN_MEMORY_PROGRESS_KEY=BRAIN_MEMORY_KEY+':progress';
export const BRAIN_MEMORY_EPOCH_KEY=BRAIN_MEMORY_KEY+':epoch';
export const BRAIN_MEMORY_GOAL_LIMIT=6;
export const BRAIN_MEMORY_GOAL_LENGTH=160;
export const BRAIN_EXPLANATION_STYLES=Object.freeze(['balanced','simple','step-by-step','concise']);

const accountPattern=/^[A-Za-z0-9][A-Za-z0-9._:-]{0,159}$/u;
const idPattern=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/u;
const error=code=>Object.assign(new Error(code),{code});
const empty=()=>({goals:[],explanation:'balanced',useProgress:false});
const validId=value=>typeof value==='string'&&idPattern.test(value);
const validStyle=value=>BRAIN_EXPLANATION_STYLES.includes(value);

function goalText(raw){
  if(typeof raw!=='string')return null;
  const value=raw.normalize('NFC').trim();
  return value.length>0&&value.length<=BRAIN_MEMORY_GOAL_LENGTH&&!/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u.test(value)?value:null;
}

function parseData(raw){
  if(typeof raw!=='string'||raw.length>4096)return null;
  try{return JSON.parse(raw)}catch{return null}
}

function readPayload(raw,accountId,scope,epoch){
  const value=parseData(raw);
  if(!value||value.version!==1||value.accountId!==accountId||value.scope!==scope||value.epoch!==epoch||
      !validStyle(value.explanation)||
      !Array.isArray(value.goals)||value.goals.length>BRAIN_MEMORY_GOAL_LIMIT)return empty();
  const goals=[];
  for(const row of value.goals){
    const text=goalText(row?.text);
    if(!text||!validId(row.id)||goals.some(previous=>previous.id===row.id))return empty();
    goals.push({id:row.id,text});
  }
  return {goals,explanation:value.explanation,useProgress:false};
}

function present(available,enabled,state=empty()){
  const goals=Object.freeze(state.goals.map(goal=>Object.freeze(goal)));
  return Object.freeze({available,enabled,goals,explanation:state.explanation,useProgress:state.useProgress});
}

export function createBrainMemory({readIdentity=verifiedAccount,openStorage=accountLocalStorage}={}){
  let identity,storage,disposed=false;
  try{
    identity=readIdentity();
    if(identity?.status==='active'&&typeof identity.accountId==='string'&&accountPattern.test(identity.accountId)){
      storage=openStorage();
    }
  }catch{}
  const accountId=identity?.accountId;
  function assertCurrent(){
    if(disposed||!storage||readIdentity()!==identity||identity.accountId!==accountId||identity.status!=='active'){
      throw error('BRAIN_MEMORY_ACCOUNT_REQUIRED');
    }
  }
  function read(key){
    assertCurrent();
    const value=storage.getItem(key);
    assertCurrent();
    return value;
  }
  function write(key,value){
    assertCurrent();
    storage.setItem(key,value);
  }
  function remove(key){
    assertCurrent();
    storage.removeItem(key);
  }
  function grant(){
    const value=read(BRAIN_MEMORY_CONSENT_KEY);
    return validId(value)?value:null;
  }
  function clearEpoch(scope){
    const value=read(BRAIN_MEMORY_EPOCH_KEY);
    if(value===null)return scope;
    if(!validId(value))throw error('BRAIN_MEMORY_PERMISSION_CHANGED');
    return value;
  }
  function scopeCurrent(scope,epoch){
    return grant()===scope&&clearEpoch(scope)===epoch&&grant()===scope;
  }
  function scopeSnapshot(){
    const scope=grant();
    if(!scope)return null;
    const epoch=clearEpoch(scope);
    const state=readPayload(read(BRAIN_MEMORY_KEY),accountId,scope,epoch);
    state.useProgress=read(BRAIN_MEMORY_PROGRESS_KEY)===scope+':'+epoch;
    if(!scopeCurrent(scope,epoch))throw error('BRAIN_MEMORY_PERMISSION_CHANGED');
    return {scope,epoch,state};
  }
  function snapshot(){
    try{
      const session=scopeSnapshot();
      return session?present(true,true,session.state):present(true,false);
    }catch{return present(false,false)}
  }
  function permitted(){
    const session=scopeSnapshot();
    if(!session)throw error('BRAIN_MEMORY_DISABLED');
    return session;
  }
  function change(edit){
    const {scope,epoch,state}=permitted();
    edit(state);
    if(!scopeCurrent(scope,epoch))throw error('BRAIN_MEMORY_PERMISSION_CHANGED');
    write(BRAIN_MEMORY_KEY,JSON.stringify({version:1,accountId,scope,epoch,goals:state.goals,explanation:state.explanation}));
    if(!scopeCurrent(scope,epoch)){
      // Another window may revoke while this write is in progress.
      const saved=parseData(read(BRAIN_MEMORY_KEY));
      if(saved?.scope===scope&&saved.epoch===epoch)remove(BRAIN_MEMORY_KEY);
      throw error('BRAIN_MEMORY_PERMISSION_CHANGED');
    }
    return snapshot();
  }
  function requireGoal(state,id){
    const goal=state.goals.find(row=>row.id===id);
    if(!goal)throw error('BRAIN_MEMORY_GOAL_MISSING');
    return goal;
  }
  function readGoal(text){
    const value=goalText(text);
    if(!value)throw error('BRAIN_MEMORY_GOAL_INVALID');
    return value;
  }
  return Object.freeze({
    snapshot,
    acceptsStorageEvent(key){
      try{
        assertCurrent();
        const prefix=accountStoragePrefix(accountId);
        return key===null||[BRAIN_MEMORY_KEY,BRAIN_MEMORY_CONSENT_KEY,BRAIN_MEMORY_PROGRESS_KEY,BRAIN_MEMORY_EPOCH_KEY].some(item=>key===prefix+item);
      }catch{return false}
    },
    enable(){
      if(grant())return snapshot();
      remove(BRAIN_MEMORY_KEY);
      remove(BRAIN_MEMORY_PROGRESS_KEY);
      remove(BRAIN_MEMORY_EPOCH_KEY);
      write(BRAIN_MEMORY_CONSENT_KEY,crypto.randomUUID());
      return snapshot();
    },
    disable(){
      // A stale editor can update payload bytes but cannot recreate a grant.
      remove(BRAIN_MEMORY_CONSENT_KEY);
      remove(BRAIN_MEMORY_KEY);
      remove(BRAIN_MEMORY_PROGRESS_KEY);
      remove(BRAIN_MEMORY_EPOCH_KEY);
      return snapshot();
    },
    clear(){
      const {scope,epoch}=permitted();
      const next=crypto.randomUUID();
      if(!scopeCurrent(scope,epoch))throw error('BRAIN_MEMORY_PERMISSION_CHANGED');
      // Clearing entries must not renew consent after a concurrent revoke.
      write(BRAIN_MEMORY_EPOCH_KEY,next);
      if(!scopeCurrent(scope,next)){
        if(read(BRAIN_MEMORY_EPOCH_KEY)===next)remove(BRAIN_MEMORY_EPOCH_KEY);
        throw error('BRAIN_MEMORY_PERMISSION_CHANGED');
      }
      remove(BRAIN_MEMORY_KEY);
      remove(BRAIN_MEMORY_PROGRESS_KEY);
      return snapshot();
    },
    addGoal(text){
      return change(state=>{
        if(state.goals.length>=BRAIN_MEMORY_GOAL_LIMIT)throw error('BRAIN_MEMORY_GOAL_LIMIT');
        state.goals.push({id:crypto.randomUUID(),text:readGoal(text)});
      });
    },
    editGoal(id,text){return change(state=>{requireGoal(state,id).text=readGoal(text)})},
    removeGoal(id){return change(state=>{requireGoal(state,id);state.goals=state.goals.filter(row=>row.id!==id)})},
    setExplanation(explanation){
      if(!validStyle(explanation))throw error('BRAIN_MEMORY_PREFERENCE_INVALID');
      return change(state=>{state.explanation=explanation});
    },
    setUseProgress(useProgress){
      if(typeof useProgress!=='boolean')throw error('BRAIN_MEMORY_PREFERENCE_INVALID');
      const {scope,epoch}=permitted();
      const permit=scope+':'+epoch;
      if(!scopeCurrent(scope,epoch))throw error('BRAIN_MEMORY_PERMISSION_CHANGED');
      if(useProgress)write(BRAIN_MEMORY_PROGRESS_KEY,permit);
      else remove(BRAIN_MEMORY_PROGRESS_KEY);
      if(!scopeCurrent(scope,epoch)){
        if(read(BRAIN_MEMORY_PROGRESS_KEY)===permit)remove(BRAIN_MEMORY_PROGRESS_KEY);
        throw error('BRAIN_MEMORY_PERMISSION_CHANGED');
      }
      return snapshot();
    },
    dispose(){disposed=true;storage=null;identity=null}
  });
}
