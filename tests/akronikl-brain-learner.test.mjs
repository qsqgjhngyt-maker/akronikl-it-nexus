import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {accountStoragePrefix,initializeAccountStorage,verifiedAccount} from '../core/account-storage.js';
import {clarityContentRevision} from '../core/cpp-clarity-r3-state.mjs';
import {deriveLearnerProfile,LEARNER_MODEL_VERSION,loadLearnerGraph,readLearnerEvidence} from '../akronikl/brain/learner.mjs';

const courseCounts = {cpp:67,c:65,onec:52,'1c-enterprise':32,python:80};
const fetchLocal = async url => ({ok:true,json:async()=>JSON.parse(await readFile(url,'utf8'))});
const courseJson = (course,file) => readFile(new URL('../courses/'+course+'/'+file,import.meta.url),'utf8').then(JSON.parse);
const graph = (id,locale='ru') => loadLearnerGraph(id,locale,{fetchImpl:fetchLocal});

test('all shipped topics keep their identifiers, reviewed objectives and route continuity in RU and EN',async () => {
  for (const [courseId,count] of Object.entries(courseCounts)) {
    const [ru,en] = await Promise.all([graph(courseId),graph(courseId,'en')]);
    assert.equal(ru.topics.length,count);
    assert.equal(en.revision,ru.revision);
    const ids=new Set(ru.topics.map(topic=>topic.id));
    assert.equal(ids.size,count);
    assert.deepEqual(en.topics.map(topic=>topic.id),[...ids]);
    for (const [index,topic] of ru.topics.entries()) {
      assert(topic.objectives.length);
      assert(en.topics[index].objectives.length);
      assert.deepEqual(topic.prerequisites,en.topics[index].prerequisites);
      const earlier=new Set(ru.topics.slice(0,index).map(prev=>prev.id));
      assert(topic.prerequisites.every(id=>earlier.has(id)),topic.id);
      assert.deepEqual(
        Object.fromEntries(new URLSearchParams(topic.practiceHref.slice(1))),
        {course:courseId,lesson:topic.id,locale:'ru',stage:'practice'}
      );
      if (courseId==='c'||courseId==='cpp') for (const [locale,row] of [['ru',topic],['en',en.topics[index]]]) {
        const authoring=courseId==='c'?'c':topic.id==='cpp.programming-process'?'cpp-clarity-r3':'clarity';
        const authored=await courseJson(authoring,'lessons/'+topic.id+'.'+locale+'.json');
        assert.equal(row.objectives[0],authored.goal,topic.id);
        assert.equal(row.revision,authored.contentRevision,topic.id);
        if(courseId==='cpp')assert.equal(row.revision,clarityContentRevision(topic.id));
      }
      if (courseId==='python') for (const [locale,row] of [['ru',topic],['en',en.topics[index]]]) {
        const authored=await courseJson('python','lessons/'+topic.id+'.'+locale+'.json');
        assert.equal(row.objectives[0],authored.goal,topic.id);
        assert.equal(row.revision,authored.contentRevision,topic.id);
        assert.ok(row.skillIds.includes(authored.skill.id),topic.id+' lesson skill is reachable');
      }
    }
  }
  const c=await graph('c'),assembly=c.topics.find(topic=>topic.id==='c.capstone-implementation');
  assert.deepEqual(assembly.prerequisites,['c.capstone-contract','c.module-layout']);
  assert.ok(c.topics.find(topic=>topic.id==='c.compiler-diagnostics').unmappedPrerequisites.includes('c.variables-types'));
  await assert.rejects(loadLearnerGraph('other','ru',{fetchImpl:fetchLocal}),/BRAIN_COURSE_UNAVAILABLE/);
  await assert.rejects(loadLearnerGraph('cpp','es',{fetchImpl:fetchLocal}),/BRAIN_COURSE_UNAVAILABLE/);
});

test('study marks, practice, confirmed assessment and expired evidence remain separate',async () => {
  const course=await graph('cpp');
  const [unknown,studied,practised,mastered,review]=course.topics;
  const evidence=[
    {topicId:unknown.id,kind:'stage-open',revision:unknown.revision,time:2500000},
    {topicId:unknown.id,kind:'hint',revision:unknown.revision},
    {topicId:unknown.id,kind:'assessment-confirmed',revision:unknown.revision,source:'learning-analytics'},
    {topicId:'c.what-is-c',kind:'marked-studied'},
    {topicId:studied.id,kind:'marked-studied'},
    {topicId:practised.id,kind:'practice-record',revision:practised.revision},
    {topicId:mastered.id,kind:'assessment-confirmed',revision:mastered.revision,source:'independent-assessment'},
    {topicId:review.id,kind:'practice-record',revision:'prior-revision-v1'},
  ];
  const profile=deriveLearnerProfile(course,evidence);
  assert.equal(profile.algorithmVersion,LEARNER_MODEL_VERSION);
  assert.deepEqual(profile.topics.slice(0,5).map(({status,basis})=>[status,basis]),[
    ['unknown','none'],['studied','declared-study'],['practised','revision-practice'],
    ['mastered','verified-assessment'],['review','stale-revision'],
  ]);
  assert(!JSON.stringify(profile).includes('2500000'));
  assert.equal(deriveLearnerProfile(course).topics[0].status,'unknown');
});

function fakeStorage() {
  const values=new Map(),reads=[];
  let writes=0;
  return {
    getItem(key) {reads.push(key);return values.get(key) ?? null},
    setItem(key,value) {++writes;values.set(key,String(value))},
    removeItem(key) {++writes;values.delete(key)},
    key(index) {return [...values.keys()][index] ?? null},
    get length() {return values.size},
    get writes() {return writes},
    reads,
  };
}

test('the real course readers return only approved evidence from the current account',async () => {
  const previous=globalThis.localStorage,storage=fakeStorage();
  globalThis.localStorage=storage;
  try {
    initializeAccountStorage({accountId:'synthetic-brain-student',status:'active'});
    const current=verifiedAccount(),own=accountStoragePrefix(current.accountId),other=accountStoragePrefix('synthetic-other-account');
    const [cpp,c,onec,enterprise,python]=await Promise.all(Object.keys(courseCounts).map(id=>graph(id)));
    const cppId='cpp.programming-process',cppRevision=clarityContentRevision(cppId);
    storage.setItem(own+'akronikl:it-nexus:state:v1',JSON.stringify({
      schemaVersion:1,courses:{cpp:{lessons:{
        [cppId]:{completed:true,code:'SYNTHETIC_CODE_SHOULD_STAY_PRIVATE',clarityDraft:{
          topicId:cppId,contentRevision:cppRevision,stateRevision:1,
          answers:{'cpp-predict':{value:0,checked:true,contentRevision:cppRevision}},
        }},
      }}},
    }));
    storage.setItem(own+'akronikl:it-nexus:c-course:v1:studied',JSON.stringify(['c.what-is-c']));
    storage.setItem(own+'akronikl:it-nexus:c-course:v1:responses:c.first-program:ru',JSON.stringify({secret:'UNCONFIRMED_ANSWER'}));
    storage.setItem(other+'akronikl:it-nexus:c-course:v1:studied',JSON.stringify(['c.condition-foreign']));
    for (const course of [onec,enterprise]) {
      const topic=course.topics[0];
      storage.setItem(own+'akronikl:it-nexus:onec-candidate:v1:'+course.courseId,JSON.stringify({
        schemaVersion:1,courseId:course.courseId,projects:[],lessons:{
          [topic.id]:{completed:true,completionRevision:topic.revision,attempts:[{
            contentRevision:topic.revision,answers:['PRIVATE_SYNTHETIC_ANSWER'],
            grade:{kind:'local-self-check',passed:true,total:2,correct:2,codeVerifiedServer:false,credentialEligible:false},
          }]},
        },
      }));
    }
    const expectedWrites=storage.writes,readsBefore=storage.reads.length;
    assert.deepEqual(await readLearnerEvidence(cpp,{readIdentity:verifiedAccount}),[]);
    assert.deepEqual(await readLearnerEvidence(cpp,{readIdentity:()=>({...current}),allowProgress:true}),[]);
    assert.deepEqual(await readLearnerEvidence(cpp,{readIdentity:verifiedAccount,allowProgress:true,isCurrent:()=>false}),[]);
    let allow=true;
    const pending=readLearnerEvidence(cpp,{readIdentity:verifiedAccount,allowProgress:()=>allow});
    allow=false;
    assert.deepEqual(await pending,[]);
    assert.equal(storage.reads.length,readsBefore);
    const granted={readIdentity:verifiedAccount,allowProgress:true};
    const cppEvidence=await readLearnerEvidence(cpp,granted);
    const cEvidence=await readLearnerEvidence(c,granted);
    assert.deepEqual(await readLearnerEvidence(python,granted),[]);
    assert.equal(deriveLearnerProfile(cpp,cppEvidence).topics[0].status,'practised');
    assert.deepEqual(cEvidence,[{topicId:'c.what-is-c',kind:'marked-studied'}]);
    assert.equal(deriveLearnerProfile(c,cEvidence).topics[0].status,'studied');
    for (const course of [onec,enterprise]) {
      const evidence=await readLearnerEvidence(course,granted);
      assert.equal(deriveLearnerProfile(course,evidence).topics[0].status,'practised');
      assert(evidence.every(row=>Object.keys(row).sort().join(',')==='kind,revision,topicId'));
      assert(!JSON.stringify(evidence).includes('PRIVATE'));
    }
    assert(!JSON.stringify(cppEvidence).includes('SYNTHETIC_CODE'));
    assert(!storage.reads.includes(other+'akronikl:it-nexus:c-course:v1:studied'));
    assert(!storage.reads.some(key=>key.includes('responses:')));
    assert.equal(storage.writes,expectedWrites);
  } finally {
    if(previous===undefined)delete globalThis.localStorage;
    else globalThis.localStorage=previous;
  }
});
