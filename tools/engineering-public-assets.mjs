import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {ENGINEERING_PREVIEW_COURSES, DESIGN_METHODS_PREVIEW_COURSE,
  engineeringPrototypeFile, isEngineeringDocument} from '../core/engineering-preview-access.mjs';
import {ENGINEERING_PART_BYTES} from '../core/engineering-public-downloads.mjs';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const pin = bytes => ({bytes:bytes.length, sha256:sha(bytes)});
// Изменение выполняемого прототипа требует отдельной проверки исходника и CSP.
const approvedPrototypes = {
  ru:'f99940f56e4b04ea60488ff9d1422e2872a51775ae292171ac87782f23634060',
  en:'8a36de6ecf98101ebc2ce79a04731167d036d8984135fcc14218320e7913df04',
};

export async function publishEngineeringAssets({source, files, prefix, output}) {
  assert.match(prefix, /^releases\/ui1a-p4q-engineering-[a-f0-9]{12}\/$/);
  const selected = new Set(files);
  const pins = {};
  const parts = new Map();
  const scriptHashes = [];
  const read = file => readFile(join(source, file));
  async function replace(root, file) {
    const name = root + file;
    assert(selected.delete(name), 'Отсутствует файл поставки ' + name);
    const bytes = await read(name);
    assert(bytes.length > 0 && bytes.length <= 2 * ENGINEERING_PART_BYTES, name);
    const record = pin(bytes);
    for (let start = 0; start < bytes.length; start += ENGINEERING_PART_BYTES) {
      const part = root + 'downloads/' + record.sha256 + '-' + start / ENGINEERING_PART_BYTES + '.bin';
      parts.set(part, {bytes:bytes.subarray(start, start + ENGINEERING_PART_BYTES), source:name});
    }
    return {record, bytes};
  }
  for (const id of ENGINEERING_PREVIEW_COURSES) {
    const root = 'courses/' + id + '/preview/';
    const indexName = root + 'documents/index.json';
    assert(selected.has(indexName), indexName);
    const indexBytes = await read(indexName);
    const index = JSON.parse(indexBytes);
    assert(index.schemaVersion === 1 && Array.isArray(index.files) && index.files.length, indexName);
    pins[id] = {index:pin(indexBytes)};
    for (const {file, bytes, sha256} of index.files) {
      assert(typeof file === 'string' && isEngineeringDocument(file), indexName);
      const {record} = await replace(root, 'documents/' + file);
      assert.deepEqual(record, {bytes, sha256}, indexName + ' → ' + file);
    }
    if (id === DESIGN_METHODS_PREVIEW_COURSE) {
      const prototypes = pins[id].prototypes = {};
      for (const locale of ['ru', 'en']) {
        const file = engineeringPrototypeFile(locale);
        const {record, bytes} = await replace(root, file);
        assert.equal(record.sha256, approvedPrototypes[locale], file);
        prototypes[file] = record;
        const html = bytes.toString('utf8');
        const scripts = [...html.matchAll(/<script>([\s\S]+?)<\/script>/g)];
        assert.equal(scripts.length, 1, file);
        const hash = "'sha256-" + createHash('sha256').update(scripts[0][1]).digest('base64') + "'";
        assert(html.includes('script-src ' + hash + ';'), file);
        scriptHashes.push(hash);
      }
    }
    for (const file of selected) {
      if (file.startsWith(root) && file !== indexName) {
        assert(!/^(documents|downloads|prototype)\//.test(file.slice(root.length)), file);
      }
    }
  }
  const helper = 'core/engineering-public-downloads.mjs';
  assert(selected.delete(helper), helper);
  const code = (await read(helper)).toString('utf8');
  const marker = 'const releasePins = null;';
  assert.equal(code.split(marker).length, 2);
  await output(prefix + helper, Buffer.from(code.replace(marker, 'const releasePins = ' + JSON.stringify(pins) + ';')), helper);
  for (const [name, part] of parts) await output(prefix + name, part.bytes, part.source);
  const originals = files.filter(file => selected.has(file));
  files.splice(0, files.length, ...originals);
  return {scriptHashes};
}
