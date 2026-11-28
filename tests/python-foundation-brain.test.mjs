import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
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

for (const locale of ['ru','en']) {
  test('Python Academy graph and authored help '+locale, async () => {
    const graph = await loadLearnerGraph(courseId,locale,{fetchImpl});
    assert.equal(graph.topics.length,16);
    assert.equal(graph.topics[0].id,first);
    assert.equal(graph.topics[15].id,'python.decomposition');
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
