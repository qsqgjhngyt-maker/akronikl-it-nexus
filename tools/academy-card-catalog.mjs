import {readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

import {ENGINEERING_PREVIEW_COURSES,engineeringPreviewModules} from '../core/engineering-preview-access.mjs';

export const engineeringGeneration = /^ui1a-p4q-engineering-[a-f0-9]{12}$/;
const outcomes={
 'is-architecture':['Спроектируйте архитектуру сервиса заявок и обоснуйте решения с помощью схем.','Design a service desk architecture and justify your decisions with diagrams.'],
 'is-design-methods':['Превратите требования заказчика в проверяемую спецификацию и прототип.','Turn stakeholder requirements into a testable specification and prototype.'],
 'se-foundations':['Проведите изменение от постановки задачи до проверки и безопасного выпуска.','Take a change from a requirement through testing to a safe release.'],
 'se-tools':['Настройте рабочую среду, найдите ошибку и передайте воспроизводимый проект.','Set up your workspace, debug an error and hand over a reproducible project.'],
 'git-collaboration':['Доступен модуль 1 из 6. Курс развивается. Создайте локальный репозиторий и научитесь читать историю изменений.','Module 1 of 6 is available. More modules are in development. Create a local repository and read its history.']
};

function publishEngineering(root,catalog,counts){
  for(const id of ENGINEERING_PREVIEW_COURSES){
    const cards=catalog.courses.filter(c=>c.id===id);
    const course=JSON.parse(readFileSync(join(root,'courses',id,'curriculum.json')));
    const expected=engineeringPreviewModules(id);
    if(cards.length!==1||cards[0].status!=='planned'||cards[0].route!==null||
      course.courseId!==id||course.modules?.length!==expected.length||
      !expected.every((m,i)=>m.id===course.modules[i].id&&
        m.topics.join('|')===course.modules[i].topics.map(t=>t.id).join('|')))throw Error('Неверная программа '+id);
    const [ru,en]=outcomes[id];
    Object.assign(cards[0],{status:'available-alpha',route:'#course='+id,cardOutcome:{ru,en}});
    counts[id]={topics:expected.flatMap(m=>m.topics).length, modules:expected.length};
  }
}

const catalogPath='courses/catalog.json';
const sourceRoot=fileURLToPath(new URL('../',import.meta.url));

function countIds(ids,id,field){
  if(!Array.isArray(ids)||!ids.length||ids.some(value=>typeof value!=='string'||!value.startsWith(id+'.'))||new Set(ids).size!==ids.length){
    throw new Error(`Некорректные ${field} в манифесте ${id}`);
  }
  return ids.length;
}

// Сводка попадает в каталог, который уже загружают сайт и офлайн-оболочка.
export function readAcademyCardCatalog(root,{engineeringRelease=false}={}){
  const bytes=readFileSync(join(root,catalogPath));
  const catalog=JSON.parse(bytes);
  const courseCardCounts={};
  for(const id of ['c','python']){
    if(!catalog.courses.some(course=>course.id===id&&course.status==='available-alpha'))continue;
    const manifest=JSON.parse(readFileSync(join(root,'courses',id,'manifest.json')));
    if(manifest.id!==id)throw new Error(`Некорректный манифест ${id}`);
    courseCardCounts[id]={
      topics:countIds(manifest.availableTopicIds,id,'availableTopicIds'),
      modules:countIds(manifest.availableModuleIds,id,'availableModuleIds')
    };
  }
  if(engineeringRelease)publishEngineering(root,catalog,courseCardCounts);
  const count=catalog.courses.length;
  if(catalog.count===count&&JSON.stringify(catalog.courseCardCounts??{})===JSON.stringify(courseCardCounts))return bytes;
  return Buffer.from(JSON.stringify({...catalog,count,courseCardCounts},null,2)+'\n');
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const mode=process.argv[2];
  if(mode!=='--check'&&mode!=='--write')throw new Error('Использование: node tools/academy-card-catalog.mjs --check|--write');
  const bytes=readAcademyCardCatalog(sourceRoot);
  const file=join(sourceRoot,catalogPath);
  if(mode==='--write')writeFileSync(file,bytes);
  else if(!bytes.equals(readFileSync(file)))throw new Error('Пересчитайте карточки Академии через --write');
  console.log(JSON.stringify(JSON.parse(bytes).courseCardCounts??{}));
}
