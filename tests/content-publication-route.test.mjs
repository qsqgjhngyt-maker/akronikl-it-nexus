import{platformCILoaderBash}from'../tools/current-platform-ci-route.mjs';
import {consolidationRoute,historicalFeatureGate,historicalLane} from './helpers/consolidation-route.mjs';
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import{execFileSync}from'node:child_process';
import{classifyArchiveMaintenance,classifyContentChanges,hashRouting,verifyBootstrap,routePublicationWorkflow,inspectRoute,WORKFLOW,ROUTE_FILE,SCOPE_FILE,BOOTSTRAP_BASE}from'../tools/content-publication-route.mjs';
const rows=(...paths)=>paths.map(path=>({path,status:'A',mode:'100644'})),content=r=>assert.equal(classifyContentChanges(r).kind,'content-review'),release=r=>assert.equal(classifyContentChanges(r).kind,'historical-release');
test('Новые onec и будущий rust направляются на content review без release eligibility',()=>{for(const id of ['onec','rust']){const result=classifyContentChanges(rows(`courses/${id}/lessons/one.json`,`tests/${id}-content.test.mjs`,`tools/check-${id}-content.mjs`,'docs/ru/03-content/new.md'));assert.equal(result.kind,'content-review');assert.equal(result.releaseEligible,false);assert.equal(result.publicationRequested,false);}});
test('Документация отдельно не требует исторического выпуска',()=>content(rows('docs/ru/03-content/onec/REVIEW_0305_RU.md')));
test('C++, общий каталог, runtime/Identity/PWA и release files сохраняют историческую lane',()=>{for(const p of ['courses/cpp/gold/a.ru.json','courses/catalog.json','courses/programming/languages.json','core/account-storage.js','sandbox/runtime-router.js','pwa/service-worker.js','release/P4Q_RELEASE_SCOPE.json','release-candidate.json','docs/ru/03-content/CPP_COURSE_COMPLETION_SCOPE.json'])release(rows(p));});
test('Смешанные course+protected, неизвестный root и непроверенный workflow не получают content lane',()=>{for(const p of ['core/app.js','unknown/a.json','.github/workflows/unsafe.yml','tools/check-content-review.mjs',ROUTE_FILE,SCOPE_FILE])release(rows('courses/onec/lesson.json',p));});
test('Удаление, rename, symlink и submodule не проходят как обычное наполнение',()=>{for(const r of [{status:'D',mode:''},{status:'R100',mode:'100644'},{status:'A',mode:'120000'},{status:'A',mode:'160000'}])release([{path:'courses/rust/lesson.json',...r}]);});
test('Path traversal, absolute и backslash отклоняются',()=>{for(const p of ['/courses/x/a','courses/../core/a','courses\\x\\a','courses//a','courses/./a'])assert.throws(()=>classifyContentChanges(rows(p)),/INVALID_PATH/);assert.throws(()=>classifyContentChanges([]),/EMPTY_DIFF/);});
test('Bootstrap допускает только точные approved bytes/mode, не новый произвольный allowlist',()=>{const bytes=Buffer.from('approved'),scope={schema:1,base:BOOTSTRAP_BASE,releaseEligible:false,files:[{path:WORKFLOW,mode:'100644',sha256:hashRouting(WORKFLOW,bytes)}]};assert.ok(verifyBootstrap(scope,()=>({bytes,mode:'100644'})).includes(WORKFLOW));assert.throws(()=>verifyBootstrap(scope,()=>({bytes:Buffer.from('tampered'),mode:'100644'})));assert.throws(()=>verifyBootstrap(scope,()=>({bytes,mode:'100755'})));assert.throws(()=>verifyBootstrap({...scope,releaseEligible:true},()=>({bytes,mode:'100644'})));});
test('Изменённый classifier из PR не становится trusted при наличии базового router',()=>{const base='1'.repeat(40),head='2'.repeat(40),trusted='3'.repeat(40),git=(...a)=>a[0]==='ls-tree'?Buffer.from(ROUTE_FILE+'\n'):Buffer.alloc(0);assert.throws(()=>inspectRoute({base,head,trusted},git),/TRUST_BASE_ROUTER/);});
test('Bootstrap закрыт для чужой ветки/PR и другой базы; SHA обязателен',()=>{const git=()=>Buffer.alloc(0),args={base:BOOTSTRAP_BASE,head:'2'.repeat(40),trusted:'3'.repeat(40),branch:'feature/other',pr:64,event:'pull_request'};assert.throws(()=>inspectRoute(args,git),/OWNER_APPROVED_BOOTSTRAP_ONLY/);assert.throws(()=>inspectRoute({...args,base:'4'.repeat(40)},git),/BOOTSTRAP_BASE/);assert.throws(()=>inspectRoute({...args,base:'main'},git),/PINNED_SHA_REQUIRED/);});
test('Workflow сохраняет шаги исторической проверки на закреплённом раннере и её исходных ветках',()=>{
 const original=execFileSync('git',['show',BOOTSTRAP_BASE+':'+WORKFLOW],{encoding:'utf8'});
 const current=fs.readFileSync(WORKFLOW,'utf8').replaceAll('\r\n','\n');
 const pin=/NEXUS_CONTENT_ROUTE_BOOTSTRAP_SHA: '([a-f0-9]{40})'/.exec(current)?.[1];
 const branches=['feature/academy-gold-standard-cpp-module-3','feature/academy-gold-standard-cpp-module-4','feature/onec-dual-gold-foundation-20261030'];
 assert.ok(pin);
 let expected=routePublicationWorkflow(original,pin).replace(/^    branches: \[.*\]$/m,'    branches: ['+branches.join(', ')+']');
 const from=expected.indexOf('        run: |\n'),to=expected.indexOf('      - name: Сохранить решение маршрутизации',from);
 assert.ok(from>0&&to>from);
 expected=expected.slice(0,from)+'        run: |\n'+platformCILoaderBash().split('\n').map(line=>'          '+line).join('\n')+'\n'+expected.slice(to);
 const loader='        run: |\n          set -euo pipefail\n';
 expected=expected.replace(loader,loader+consolidationRoute)
  .replace(historicalLane,historicalFeatureGate(branches)).replaceAll('runs-on: ubuntu-latest','runs-on: ubuntu-24.04');
 assert.equal(current,expected);
 assert.match(current,/git show "\$NEXUS_ROUTE_TRUSTED:tools\/content-publication-route.mjs"/);
 assert.ok(!current.includes('continue-on-error: true'));
});

const archiveSource='RELEASE_v0.1.7-alpha.2.md';
const archivePath='docs/ru/06-release/archive/releases/'+archiveSource;
const archiveRows=[
 {path:archiveSource,status:'D',mode:''},
 {path:archivePath,status:'A',mode:'100644'},
 {path:'README.md',status:'M',mode:'100644'},
 {path:'docs/ru/06-release/archive/README.md',status:'A',mode:'100644'},
];
const sameBlob=()=> '4'.repeat(40);

test('Побайтный перенос корневого Markdown с указателем получает маршрут документации',()=>{
 const result=classifyArchiveMaintenance(archiveRows,sameBlob);
 assert.deepEqual(result,{kind:'documentation-review',publicationRequested:false,releaseEligible:false,
  archiveMoves:[{from:archiveSource,to:archivePath,blob:sameBlob()}]});
});

test('Архивный маршрут отклоняет изменение байтов, незакрытое удаление, неверный путь и исполняемые файлы',()=>{
 assert.equal(classifyArchiveMaintenance(archiveRows,side=>side==='base'?'4'.repeat(40):'5'.repeat(40)),null);
 assert.equal(classifyArchiveMaintenance(archiveRows,side=>side==='base'?undefined:sameBlob()),null);
 assert.equal(classifyArchiveMaintenance(archiveRows.filter(row=>row.path!==archivePath),sameBlob),null);
 assert.equal(classifyArchiveMaintenance(archiveRows.map(row=>row.path===archivePath?{...row,path:'docs/ru/'+archiveSource}:row),sameBlob),null);
 assert.equal(classifyArchiveMaintenance(archiveRows.map(row=>row.path===archivePath?{...row,mode:'120000'}:row),sameBlob),null);
 for(const file of ['.github/workflows/other.yml','core/app.js','docs/ru/03-content/CPP_ACCEPTANCE_SCOPE.json','release/README.md']) {
  assert.equal(classifyArchiveMaintenance([...archiveRows,...rows(file)],sameBlob),null);
 }
});
