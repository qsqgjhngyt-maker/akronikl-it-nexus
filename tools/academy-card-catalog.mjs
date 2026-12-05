import {readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const catalogPath='courses/catalog.json';
const sourceRoot=fileURLToPath(new URL('../',import.meta.url));

function countIds(ids,id,field){
  if(!Array.isArray(ids)||!ids.length||ids.some(value=>typeof value!=='string'||!value.startsWith(id+'.'))||new Set(ids).size!==ids.length){
    throw new Error(`Некорректные ${field} в манифесте ${id}`);
  }
  return ids.length;
}

// Сводка попадает в каталог, который уже загружают сайт и офлайн-оболочка.
export function readAcademyCardCatalog(root){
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
