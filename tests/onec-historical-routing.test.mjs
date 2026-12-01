import test from'node:test';import assert from'node:assert/strict';import fs from'node:fs';import{execFileSync}from'node:child_process';import{SCOPE_FILE,verifyBootstrap,classifyContentChanges}from'../tools/content-publication-route.mjs';
import {historicalFeatureGate} from './helpers/consolidation-route.mjs';
const baseline='036dd257c8976bce898c5ca21cf977fa4386e2bc',items=[['.github/workflows/academy-gold-cpp-module-1.yml',['gold-gate']],['.github/workflows/academy-gold-cpp-module-2-preflight.yml',['preflight','module2-gold','module1-regression']]],read=p=>fs.readFileSync(p,'utf8').replaceAll('\r\n','\n');
test('Исторические C++ jobs сохраняют шаги, проверки, таймауты и права на выделенных ветках',()=>{
 for(const [file,names] of items){
  const source=execFileSync('git',['show',baseline+':'+file],{encoding:'utf8'}).replaceAll('\r\n','\n');
  const current=read(file);
  const header=source.slice(0,source.indexOf('jobs:\n')).replace(', main]',', feature/onec-dual-gold-foundation-20261030]');
  assert.equal(current.slice(0,current.indexOf('jobs:\n')),header);
  const branches=/^    branches: \[(.+)\]$/m.exec(header)[1].split(', ');
  let historical=current.slice(current.indexOf('  '+names[0]+':\n'));
  for(const name of names){
   const declaration='  '+name+':\n';
   const gate=declaration+'    needs: content_scope\n    '+historicalFeatureGate(branches)+'\n';
   assert.ok(historical.includes(gate),file+' '+name);
   historical=historical.replace(gate,declaration);
  }
  const expected=source.slice(source.indexOf('  '+names[0]+':\n')).replaceAll('runs-on: ubuntu-latest','runs-on: ubuntu-24.04');
  assert.equal(historical,expected,file+' original steps preserved');
 }
});
test('Новый маршрут берёт source из trusted commit, не запускает HEAD router и не выдаёт релиз',()=>{for(const[p]of items){const current=read(p),section=current.slice(current.indexOf('  content_scope:'),current.indexOf('  '+(p.includes('module-1')?'gold-gate':'preflight')+':'));assert.ok(section.includes('NEXUS_CONTENT_ROUTE_BOOTSTRAP_SHA=$(git show'));assert.ok(section.includes('[[ "$NEXUS_CONTENT_ROUTE_BOOTSTRAP_SHA" =~ ^[0-9a-f]{40}$ ]]'));assert.ok(section.includes('git show "$NEXUS_ROUTE_TRUSTED:tools/content-publication-route.mjs"'));assert.ok(!section.includes('node tools/content-publication-route.mjs'));assert.ok(section.includes("if: needs.content_scope.outputs.kind == 'content-review'"));assert.ok(section.includes('node tools/check-onec-regression.mjs'));assert.ok(section.includes('persist-credentials: false'));assert.match(section,/        env:\n          ONEC_REGRESSION_EVIDENCE:.*runner.temp/);assert.ok(!/    env:\n      ONEC_REGRESSION_EVIDENCE/.test(section),'runner context belongs to step, not job env');assert.equal((section.match(/fetch-depth: 0/g)||[]).length,2,'Both scope and historical preservation review need full Git history');}});
test('Только exact-approved workflow bytes получают content-review; подмена и новый protected путь отвергаются',()=>{const receiptCommit=execFileSync('git',['-c','core.longpaths=true','log','-1','--format=%H','--',SCOPE_FILE],{encoding:'utf8'}).trim(),scope=JSON.parse(execFileSync('git',['-c','core.longpaths=true','show',receiptCommit+':'+SCOPE_FILE])),loader=p=>({bytes:execFileSync('git',['-c','core.longpaths=true','show',receiptCommit+':'+p],{maxBuffer:8e6}),mode:'100644'}),paths=verifyBootstrap(scope,loader);for(const[p]of items){assert.ok(paths.includes(p));assert.equal(classifyContentChanges([{path:p,status:'M',mode:'100644'}],{bootstrapPaths:paths}).kind,'content-review');assert.throws(()=>verifyBootstrap(scope,f=>f===p?{bytes:Buffer.from('tampered'),mode:'100644'}:loader(f)));}assert.equal(classifyContentChanges([{path:'.github/workflows/other.yml',status:'M',mode:'100644'}],{bootstrapPaths:paths}).kind,'historical-release');});
