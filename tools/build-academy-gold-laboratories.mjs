// Публичный список содержит только метаданные; код и теория остаются в ленивых уроках.
import {readFile,writeFile} from 'node:fs/promises';
import {GOLD_LESSONS,goldLessonPath,goldLessonModule} from '../core/academy-gold-catalog.js';
const catalogPath='courses/cpp/data/gold-laboratories.json';
const lessons={};
// M6 has its existing separate lazy catalog; do not duplicate it in the startup outline.
for(const id of GOLD_LESSONS.filter(id=>goldLessonModule(id)!=='cpp.section.visual-programming')){
 lessons[id]={};
 for(const locale of ['ru','en']){
  const gold=JSON.parse(await readFile(goldLessonPath(id,locale),'utf8')),lab=gold.clarity?.laboratory||gold.laboratory;
  lessons[id][locale]={title:lab.title,goal:lab.catalogGoal||lab.challenge,stepCount:lab.steps.length,proof:lab.rubric[0]};
 }
}
// В опубликованных proof есть точный вывод из контрольных случаев, которого нет в старой проекции рубрики.
const published=JSON.parse(await readFile(catalogPath,'utf8'));
const changedProofs=[];
for(const [id,editions] of Object.entries(published.lessons)){
 for(const [locale,edition] of Object.entries(editions)){
  if(typeof edition.proof!=='string'||lessons[id]?.[locale]?.proof!==edition.proof)changedProofs.push(`${id} (${locale})`);
 }
}
if(changedProofs.length){
 throw new Error(`Каталог оставлен без изменений: генератор изменил бы proof ${changedProofs.length} карточек. Сначала согласуйте проекцию ожидаемых результатов.\n${changedProofs.join(', ')}`);
}
const text=JSON.stringify({schemaVersion:1,lessons},null,2)+'\n';
await writeFile(catalogPath,text);
console.log(JSON.stringify({lessons:Object.keys(lessons).length,locales:2,bytes:Buffer.byteLength(text)}));
