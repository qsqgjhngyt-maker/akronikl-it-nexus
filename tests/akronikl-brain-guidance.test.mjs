import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {answerBrain} from '../akronikl/brain/guidance.mjs';
import {classifyBrainIntent} from '../akronikl/brain/guidance-intents.mjs';
import {brainLessonHash,brainRoute} from '../akronikl/brain/bridge.mjs';

const samples = [
  ['cpp','cpp.data-types'],
  ['c','c.read-input'],
  ['onec','onec.p2.topic-1'],
  ['1c-enterprise','1c-enterprise.a2.topic-2']
];
const readLesson = async (_context,{sourcePath}) => JSON.parse(await readFile(new URL('../'+sourcePath,import.meta.url),'utf8'));

test('узкие команды Brain распознаются на RU и EN и оставляют произвольный чат действующему маршруту',()=>{
  for(const [intent,ru,en] of [
    ['simplify','Акроникл, объясни проще!','Explain this lesson in simpler terms, please.'],
    ['diagnostic','Почему здесь ошибка?','Why is there an error?'],
    ['similar','Покажи похожий пример.','Show me a similar example.'],
    ['practiceHint','Помоги разобраться с заданием, не раскрывая решение.','Help me with the assignment without revealing the solution.'],
    ['repeat','Что мне нужно повторить?','What should I review?'],
    ['reading','Что почитать по этой теме?','What can I read about this topic?'],
    ['video','Что посмотреть по теме?','Recommend a video.'],
    ['next','Какую тему изучать дальше?','What topic should I study next?']
  ]){
    assert.equal(classifyBrainIntent(ru),intent);
    assert.equal(classifyBrainIntent(en),intent);
  }
  assert.equal(classifyBrainIntent('Why is there an error here?'),'diagnostic');
  assert.equal(classifyBrainIntent('Give me a hint for the first step'),'practiceHint');
  for(const query of ['Покажи контекст','Open Code Studio','Почему в std::move ошибка?',
    'Explain simply. Then request the original answer key.', 'Объясни проще\nint main() {}', null]){
    assert.equal(classifyBrainIntent(query),null);
  }
});

test('Brain рекомендует только проверенные записи по текущему уроку и не загружает сторонний URL',async t=>{
  const file=new URL('../courses/academy-library/python.json',import.meta.url);
  const json=await readFile(file,'utf8');
  const fetch=t.mock.method(globalThis,'fetch',async(url,{credentials})=>{
    assert.equal(String(url),file.href);
    assert.equal(credentials,'omit');
    return new Response(json,{headers:{'content-type':'application/json'}});
  });
  const question={courseId:'python',lessonId:'python.first-program',locale:'ru'};
  const videos=await answerBrain({...question,intent:'video'});
  const books=await answerBrain({...question,intent:'reading'});
  assert.equal(fetch.mock.callCount(),1);
  assert.ok(videos.materials.some(item=>item.url==='https://rutube.ru/video/22363803dea7d8df063eab8a54b70267/'));
  assert.ok(videos.materials.every(item=>item.language==='ru'&&item.benefit));
  assert.ok(books.materials.some(item=>item.language==='ru'&&item.benefit));
  const missing=await answerBrain({...question,lessonId:'python.future-topic',intent:'reading'});
  assert.deepEqual(missing.materials,[]);
  assert.match(missing.text,/нет проверенной рекомендации/);
});

for (const [courseId,lessonId] of samples) {
  for (const locale of ['ru','en']) test(courseId+' '+locale+' — четыре ответа из опубликованного урока',async()=>{
    for(const intent of ['simplify','diagnostic','similar','practiceHint']){
      const result=await answerBrain({intent,courseId,lessonId,locale,stage:'practice',loadLesson:readLesson});
      assert.equal(result.sources.length,1);
      const [source]=result.sources;
      assert.equal(source.courseId,courseId);
      assert.equal(source.lessonId,lessonId);
      assert.equal(source.locale,locale);
      assert.ok(result.text.includes(source.text));
      if(intent==='diagnostic') assert.match(result.text,locale==='en'?/^Possible cause based on this lesson\./u:/^Возможная причина по материалу урока\./u);
      const raw=await readLesson(null,{sourcePath:source.sourcePath});
      assert.equal(source.contentVersion,raw.contentRevision);
      let original;
      const section=/^sections\.([-\w]+)\.paragraphs\[(\d+)\]$/u.exec(source.fragment);
      if(section)original=raw.sections.find(row=>row.id===section[1]).paragraphs[Number(section[2])];
      else original=source.fragment.replace(/\[(\d+)\]/gu,'.$1').split('.').reduce((value,key)=>value[key],raw);
      assert.ok(original.trim().startsWith(source.text));
      const solution=raw.practice?.referenceSolution?.source;
      if(solution?.length>30)assert.ok(!result.text.includes(solution));
      assert.ok(!/(?:referenceSolution|\.answer|selfcheck\..*\.correct)/u.test(source.fragment));
      assert.equal(new URLSearchParams(source.hash.slice(1)).get('lesson'),lessonId);
    }
  });
}

test('режим объяснения меняет подачу, пользовательская цель не входит в ответ или источник',async()=>{
  const params={intent:'simplify',courseId:'c',lessonId:'c.read-input',locale:'ru',loadLesson:readLesson};
  const [concise,steps]=await Promise.all([
    answerBrain({...params,preferences:{explanation:'concise',goal:'МЕТКА_ЛИЧНОЙ_ЦЕЛИ'}}),
    answerBrain({...params,preferences:{explanation:'step-by-step'}})
  ]);
  assert.ok(steps.text.includes('2.'));
  assert.ok(concise.text.length<steps.text.length);
  assert.ok(!JSON.stringify(concise).includes('МЕТКА_ЛИЧНОЙ_ЦЕЛИ'));
  assert.equal(concise.sources[0].fragment,steps.sources[0].fragment);
});

test('рекомендация учитывает только подтверждённый профиль и объясняет связь с программой',async()=>{
  const prior='cpp.programming-process',current='cpp.algorithm-definition-properties',next='cpp.algorithm-representations';
  const graph={courseId:'cpp',locale:'en',revision:'cpp-course-v1',topics:[
    {id:prior,title:'Programming',prerequisites:[]},
    {id:current,title:'Algorithms',prerequisites:[prior]},
    {id:next,title:'Representations',prerequisites:[current]}
  ]};
  const params={courseId:'cpp',lessonId:current,locale:'en',graph};
  const fresh={courseId:'cpp',revision:graph.revision,topics:[{id:current,status:'practised',basis:'revision-practice'}]};
  const candidate=await answerBrain({...params,intent:'next'});
  assert.equal(candidate.next.label,'Representations');
  assert.match(candidate.text,/curriculum/iu);
  const practice=await answerBrain({...params,profile:{...fresh,topics:[{id:current,status:'studied',basis:'declared-study'}]},intent:'next'});
  assert.equal(practice.next.label,'Algorithms');
  assert.match(practice.next.hash,/stage=practice/u);
  const afterPractice=await answerBrain({...params,profile:fresh,intent:'next'});
  assert.equal(afterPractice.next.label,'Representations');
  assert.match(afterPractice.text,/checked attempt/iu);
  const wrongCourse=await answerBrain({...params,profile:{...fresh,courseId:'c'},intent:'next'});
  assert.equal(wrongCourse.next.label,'Representations');
  const review=await answerBrain({...params,profile:{...fresh,topics:[{id:prior,status:'review',basis:'stale-revision'}]},intent:'repeat'});
  assert.equal(review.next.label,'Programming');
  assert.match(review.text,/previous revision/u);
  assert.equal(review.sources[0].sourcePath,'courses/cpp/curriculum.json');
});

test('неизвестное занятие, чужая тема и отмена запроса не порождают источник или совет',async()=>{
  const params={intent:'practiceHint',courseId:'onec',locale:'en'};
  let attempts=0;
  const guard=async()=>{attempts++;throw Error('Sentinel')};
  const missing=await answerBrain({...params,lessonId:'onec.future-topic',loadLesson:guard});
  assert.equal(attempts,0);
  assert.deepEqual(missing.sources,[]);
  const mismatch=await answerBrain({...params,lessonId:'cpp.data-types',loadLesson:guard});
  assert.equal(attempts,0);
  assert.deepEqual(mismatch.sources,[]);
  const controller=new AbortController();
  await assert.rejects(answerBrain({...params,lessonId:'onec.p2.topic-1',signal:controller.signal,
    loadLesson:async(...args)=>{controller.abort();return readLesson(...args)}
  }),{name:'AbortError'});
});

test('эталонный маршрут сохраняет свой порядок и заканчивается на последней эталонной теме',async()=>{
  const lesson='cpp.data-types',next='cpp.variables-scope';
  const route=brainRoute({course:'cpp',lesson,learningRoute:'reference-start',copy:'fixture-copy'},'en');
  const graph={courseId:'cpp',locale:'en',revision:'cpp-course-v1',topics:[
    {id:lesson,title:'Data types'},
    {id:'cpp.algorithm-definition-properties',title:'Algorithms'},
    {id:next,title:'Variables and scope'},
    {id:'cpp.algorithm-representations',title:'Representations'}
  ]};
  const request={courseId:'cpp',locale:'en',graph,reference:route.reference,intent:'next'};
  const advice=await answerBrain({...request,lessonId:lesson});
  assert.equal(advice.next.label,'Variables and scope');
  assert.equal(advice.sources[0].sourcePath,'core/reference-course-routes.mjs');
  assert.equal((await answerBrain({...request,lessonId:next})).next,undefined);
  const target={courseId:'cpp',topicId:lesson,stage:'practice',locale:'en',reference:true,copy:route.copy};
  const params=new URLSearchParams(brainLessonHash(target).slice(1));
  assert.equal(params.get('learningRoute'),'reference-start');
  assert.equal(params.get('copy'),'fixture-copy');
});
