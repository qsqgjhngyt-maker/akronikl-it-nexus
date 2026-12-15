import assert from 'node:assert/strict';
import {readFile, readdir} from 'node:fs/promises';
import {registerHooks} from 'node:module';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
import {publishEngineeringAssets} from '../tools/engineering-public-assets.mjs';
import {ENGINEERING_PREVIEW_COURSES} from '../core/engineering-preview-access.mjs';
import {readEngineeringDownload as unstaged} from '../core/engineering-public-downloads.mjs';

const root = new URL('../', import.meta.url);
const prefix = 'releases/ui1a-p4q-engineering-0123456789ab/';
const helper = 'core/engineering-public-downloads.mjs';
const source = fileURLToPath(root);
const files = [helper];
const originals = [];
const responses = new Map();
for (const courseId of ENGINEERING_PREVIEW_COURSES) {
  const base = 'courses/' + courseId + '/preview/';
  for (const name of await readdir(new URL(base + 'documents/', root))) {
    const file = 'documents/' + name;
    files.push(base + file);
    if (name === 'index.json') responses.set(base + file, await readFile(new URL(base + file, root)));
    else originals.push({courseId, file, base});
  }
  if (courseId === 'is-design-methods') for (const locale of ['ru','en']) {
    const file = 'prototype/service-desk.' + locale + '.html';
    files.push(base + file);
    originals.push({courseId, file, base});
  }
}
const selected = [...files];
const {scriptHashes} = await publishEngineeringAssets({source, files:selected, prefix, output:(path, bytes) => {
  assert(path.startsWith(prefix));
  const name = path.slice(prefix.length);
  assert(!responses.has(name));
  responses.set(name, bytes);
}});

// Загружаем точную сборку модуля в памяти. Никаких HTTP-запросов или правок checkout.
const url = new URL(helper + '?engineering-public-test', root).href;
const hooks = registerHooks({load:(id, context, next) => id === url ?
  {format:'module', shortCircuit:true, source:responses.get(helper)} : next(id,context)});
const {readEngineeringDownload} = await import(url).finally(() => hooks.deregister());
function serve(t, modify = (path, bytes) => bytes) {
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(options.credentials, 'omit');
    assert.equal(options.redirect, 'error');
    assert.equal(options.cache, 'no-store');
    assert(url.href.startsWith(root.href));
    const path = url.href.slice(root.href.length);
    assert(responses.has(path), path);
    const bytes = modify(path, Buffer.from(responses.get(path)));
    if (bytes instanceof Response) return bytes;
    return new Response(bytes, {headers:{'content-type':path.endsWith('.bin') ?
      'application/octet-stream' : 'application/json; charset=utf-8'}});
  });
}

test('Сборка сохраняет пять индексов, дробит четыре ZIP и не публикует HTML прототипов', () => {
  assert.equal(selected.length, 5);
  assert(selected.every(file => file.endsWith('/preview/documents/index.json')));
  assert.deepEqual(scriptHashes, ["'sha256-X9rjrSygPF7MOPS7EPgIcxwFoftPyFalEmswumrbKXY='",
    "'sha256-0VVHr56oA3OkaUkRbPqK6XhbsvgHbixiGXzxc/vyEGA='"]);
  const parts = [...responses.keys()].filter(name => !selected.includes(name) && name !== helper);
  assert.equal(parts.length, 427);
  assert.equal(parts.filter(name => name.endsWith('-1.bin')).length, 4);
  for (const name of parts) {
    assert.match(name, /^courses\/[a-z-]+\/preview\/downloads\/[a-f0-9]{64}-[01]\.bin$/);
    assert(responses.get(name).length <= 2097152);
  }
});

const types = {
  csv:'text/csv', pdf:'application/pdf', zip:'application/zip', txt:'text/plain', html:'application/octet-stream',
  docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  pptx:'application/vnd.openxmlformats-officedocument.presentationml.presentation',
};
for (const locale of ['ru', 'en']) test(locale + ' · 212 документов и учебный прототип совпадают с исходниками', async t => {
  serve(t);
  const entries = originals.filter(({file}) => file.includes('.' + locale + '-') || file.endsWith('.' + locale + '.html'));
  assert.equal(entries.length, 213);
  for (const {courseId, file, base} of entries) {
    const {filename, blob} = await readEngineeringDownload(courseId, file);
    assert.equal(filename, file.split('/').at(-1));
    assert.equal(blob.type, types[filename.split('.').at(-1)], file);
    assert(Buffer.from(await blob.arrayBuffer()).equals(await readFile(new URL(base + file, root))), base + file);
  }
});

test('До сборки нет допуска. Нельзя подменить курс, путь или поколение', async t => {
  const spy = t.mock.method(globalThis, 'fetch', () => assert.fail('Не ожидался сетевой запрос'));
  await assert.rejects(unstaged('se-tools', 'documents/m3.ru-sources.zip'));
  for (const [id, file] of [['se-tools','documents/../x.pdf'], ['se-tools','prototype/service-desk.en.html'],
    ['unknown','documents/m3.en-sources.zip'], ['se-tools','documents/m3.ru-sources.zip?x=1']]) {
    await assert.rejects(readEngineeringDownload(id, file));
  }
  assert.equal(spy.mock.callCount(), 0);
  await assert.rejects(publishEngineeringAssets({source,files:[...files],prefix:'releases/ui1a-engineering-preview-abc/',output:assert.fail}));
  await assert.rejects(publishEngineeringAssets({source,files:[...files,'courses/se-tools/preview/documents/extra.zip'],prefix,output:assert.fail}));
});

for (const [label, suffix, edit] of [
  ['подмена индекса', 'index.json', bytes => {bytes[4] ^= 1; return bytes;}],
  ['подмена второй части', '-1.bin', bytes => {bytes[0] ^= 1; return bytes;}],
  ['обрыв передачи', '-1.bin', bytes => bytes.subarray(1)],
  ['лишние байты', '-1.bin', bytes => Buffer.concat([bytes, Buffer.from([0])])],
  ['чужой MIME', '-0.bin', bytes => new Response(bytes, {headers:{'content-type':'text/html'}})],
  ['ошибка сервера', '-0.bin', () => new Response(null, {status:503})],
]) test('Выдача файла отклонена · ' + label, async t => {
  serve(t, (path, bytes) => path.endsWith(suffix) ? edit(bytes) : bytes);
  await assert.rejects(readEngineeringDownload('se-tools', 'documents/m3.ru-sources.zip'),
    /ASSET_INTEGRITY_MISMATCH|ENGINEERING_PUBLIC_FILE_INVALID/);
});

test('Повреждённый прототип не попадает в iframe', async t => {
  serve(t, (_, bytes) => {bytes[5] ^= 1; return bytes;});
  await assert.rejects(readEngineeringDownload('is-design-methods','prototype/service-desk.en.html'),
    /ASSET_INTEGRITY_MISMATCH/);
});
