import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import test from 'node:test';
import {brainLessonHash, brainRoute} from '../akronikl/brain/bridge.mjs';
import {answerBrain} from '../akronikl/brain/guidance.mjs';
import {loadLearnerGraph} from '../akronikl/brain/learner.mjs';

const courseId = 'python';
const first = 'python.first-program';
const practice = 'python.exceptions';
const loadLesson = ({lesson,locale}) => readFile(
  new URL('../courses/python/lessons/'+lesson+'.'+locale+'.json',import.meta.url),'utf8',
).then(JSON.parse);
const fetchImpl = async url => new Response(await readFile(url),{status:200});
const foundationRevision='0bdc92db9886b9c2c20e8b8d065aa779e46d7c74';
const foundation = file => JSON.parse(execFileSync('git',['show',foundationRevision+':courses/python/'+file],{encoding:'utf8'}));
const loadJson = file => readFile(new URL('../courses/python/'+file,import.meta.url),'utf8').then(JSON.parse);
const curriculum = await loadJson('curriculum.json');
const manifest = await loadJson('manifest.json');
const oldTopics = foundation('curriculum.json').modules.flatMap(module=>module.topics);
const topics = curriculum.modules.flatMap(module=>module.topics);
const foundationIds = oldTopics.map(topic=>topic.id);
const topicIds = topics.map(topic=>topic.id);

function assertTopics(graph){
  assert.equal(foundationIds.length,16);
  assert.equal(topicIds.length,80);
  assert.equal(new Set(topicIds).size,topicIds.length);
  assert.deepEqual(manifest.availableTopicIds,topicIds);
  assert.deepEqual(manifest.availableModuleIds,curriculum.modules.map(module=>module.id));
  assert.deepEqual(graph.topics.map(topic=>topic.id),topicIds);
  assert.deepEqual(topicIds.filter(id=>foundationIds.includes(id)),foundationIds);
  const available = new Set();
  for(const topic of topics){
    assert.ok(topic.prerequisites.every(id=>available.has(id)),topic.id+' prerequisites');
    available.add(topic.id);
  }
}

for (const locale of ['ru','en']) {
  test('Python Academy graph and authored help '+locale, async () => {
    const graph = await loadLearnerGraph(courseId,locale,{fetchImpl});
    assertTopics(graph);
    assert.equal(graph.topics[0].id,first);
    assert.equal(foundationIds.at(-1),'python.decomposition');
    assert.equal(graph.topics[0].skillIds.length,1);
    const next = await answerBrain({intent:'next',courseId,lessonId:first,locale,graph,loadLesson});
    assert.match(next.next.hash,/python.variables-types/);
    const repeated = await answerBrain({intent:'repeat',courseId,lessonId:graph.topics[2].id,locale,graph,loadLesson});
    assert.match(repeated.next.hash,/python.variables-types/);
    assert.equal(brainRoute({course:courseId,lesson:practice},locale).lesson,practice);
    assert.match(brainLessonHash({topicId:practice,courseId,stage:'practice',locale}),/python.exceptions/);
    const article = await loadLesson({lesson:practice,locale});
    for (const intent of ['simplify','similar','practiceHint','diagnostic']) {
      const response = await answerBrain({intent,courseId,lessonId:practice,stage:'practice',locale,loadLesson,
        diagnostic:'ValueError'});
      assert.match(response.sources[0].sourcePath,/courses\/python\/lessons/);
      assert.notEqual(response.sources[0].text,'');
      assert.match(response.text,intent==='diagnostic'?/ValueError/:/\S/);
      assert.equal(JSON.stringify(article).includes('referenceSolution'),false);
    }
  });
}

const tasks = lesson => [...lesson.practices,...[lesson.lab,lesson.project].filter(Boolean)];
const outcome = item => [item.output,item.stderr??'',item.exitCode??0];
test('Python сохраняет идентификаторы и исполняемые задания Foundation', async () => {
  for(const oldTopic of oldTopics){
    const current=topics.find(topic=>topic.id===oldTopic.id);
    assert.ok(current,oldTopic.id);
    assert.deepEqual(current.prerequisites,oldTopic.prerequisites,oldTopic.id);
    for(const locale of ['ru','en']){
      const file='lessons/'+oldTopic.id+'.'+locale+'.json';
      const before=foundation(file);
      const lesson=await loadJson(file);
      for(const key of ['id','courseId','moduleId','locale','skill','prerequisites']){
        assert.deepEqual(lesson[key],before[key],file+' '+key);
      }
      assert.equal(lesson.contentRevision,current.revision,file);
      for(const item of before.selfcheck){
        const question=lesson.selfcheck.find(candidate=>candidate.id===item.id);
        assert.ok(question,item.id);
        assert.equal(question.kind,item.kind);
        assert.deepEqual(question.correct,item.correct);
      }
      for(const item of tasks(before)){
        const task=tasks(lesson).find(candidate=>candidate.id===item.id);
        assert.ok(task,item.id);
        assert.deepEqual(task.files,item.files,item.id+' files');
        assert.deepEqual(task.stdin,item.stdin,item.id+' stdin');
        for(const oldCase of item.cases){
          assert.ok(task.cases.some(candidate=>candidate.input===oldCase.input&&
            JSON.stringify(outcome(candidate))===JSON.stringify(outcome(oldCase))),item.id+' '+oldCase.input);
        }
      }
    }
  }
});
