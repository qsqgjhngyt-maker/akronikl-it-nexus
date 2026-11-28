import assert from 'node:assert/strict';
import test from 'node:test';
import {isGenerationFile,publicGeneration} from '../pwa/public-generation.js';
import {publicRecord} from '../pwa/policy.js';

const legacy='ui1a-p4q-akronikl-brain-cbc7760d8099';
const current='ui1a-p4q-python-foundation-123456789abc';
const oldPrefix=`/releases/${legacy}/`;
const currentPrefix=`${oldPrefix}${current}/`;

test('Поколение Python и прежнее поколение имеют разные префиксы',()=>{
  const worker='sandbox/python/pyodide-0.27.7/python_stdlib.zip.gz.bin';
  assert.deepEqual(publicGeneration(currentPrefix+worker),{generation:current,prefix:currentPrefix});
  assert.deepEqual(publicGeneration(oldPrefix+worker),{generation:legacy,prefix:oldPrefix});
  assert.equal(isGenerationFile(`${oldPrefix}${current}0/${worker}`,worker),false);
  assert.equal(publicGeneration('/sandbox/python/'+worker),null);
});

test('Вложенный выпуск сохраняет офлайн-маршруты 1С только при точном совпадении с манифестом',()=>{
  const origin='https://nexus.test';
  const file='courses/onec-education/index.html';
  const record={url:currentPrefix+file,mime:'text/html',sha256:'f'.repeat(64),bytes:123};
  const request=fragment=>({url:origin+record.url+fragment,method:'GET',mode:'navigate'});
  const hash='#course=onec&lesson=onec.p1.architecture&locale=ru';
  assert.equal(publicRecord(request(hash),origin,[record],current),record);
  assert.equal(publicRecord(request(hash),origin,[{...record,url:oldPrefix+file}],current),null);
  assert.equal(publicRecord(request(hash+'&accountId=fixture'),origin,[record],current),null);
});
