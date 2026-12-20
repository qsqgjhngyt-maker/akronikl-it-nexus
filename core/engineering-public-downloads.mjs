import {isEngineeringDocument, isEngineeringPrototype} from './engineering-preview-access.mjs';
import {staticMime} from '../pwa/static-mime.js';
import {verifyBytes} from '../pwa/policy.js';

// Сборщик фиксирует размеры и SHA-256 пяти индексов и двух прототипов в коде
// конкретного поколения. Загруженный JSON сам себе доверия не даёт.
const releasePins = null;
export const ENGINEERING_PART_BYTES = 2 * 1024 * 1024;
const invalid = () => Error('ENGINEERING_PUBLIC_FILE_INVALID');

async function readInto(url, mime, target, signal) {
  const response = await fetch(url, {credentials:'omit', redirect:'error', cache:'no-store', signal});
  if (response.status !== 200 || response.redirected ||
      response.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== mime ||
      response.headers.has('set-cookie') || !response.body) throw invalid();
  const reader = response.body.getReader();
  let offset = 0;
  try {
    for (;;) {
      const {done, value} = await reader.read();
      if (done) break;
      if (offset + value.length > target.length) throw invalid();
      target.set(value, offset);
      offset += value.length;
    }
    if (offset !== target.length) throw invalid();
  } catch (error) {
    await reader.cancel().catch(() => {});
    throw error;
  } finally {
    reader.releaseLock();
  }
}

export async function readEngineeringDownload(courseId, file, signal) {
  if (!releasePins || !Object.hasOwn(releasePins, courseId) || typeof file !== 'string') throw invalid();
  const base = new URL('../courses/' + courseId + '/preview/', import.meta.url);
  const pins = releasePins[courseId];
  const prototype = isEngineeringPrototype(file);
  const filename = file.slice(file.lastIndexOf('/') + 1);
  let record;
  if (prototype) {
    record = pins.prototypes?.[file];
  } else {
    if (file !== 'documents/' + filename || !isEngineeringDocument(filename)) throw invalid();
    const index = new Uint8Array(pins.index.bytes);
    await readInto(new URL('documents/index.json', base), 'application/json', index, signal);
    await verifyBytes(pins.index, index);
    record = JSON.parse(new TextDecoder().decode(index)).files.find(item => item.file === filename);
  }
  if (!record || !/^[0-9a-f]{64}$/.test(record.sha256) || !Number.isSafeInteger(record.bytes) ||
      record.bytes <= 0 || record.bytes > 2 * ENGINEERING_PART_BYTES) throw invalid();
  const bytes = new Uint8Array(record.bytes);
  for (let offset = 0; offset < bytes.length; offset += ENGINEERING_PART_BYTES) {
    const part = 'downloads/' + record.sha256 + '-' + offset / ENGINEERING_PART_BYTES + '.bin';
    await readInto(new URL(part, base), 'application/octet-stream',
      bytes.subarray(offset, offset + ENGINEERING_PART_BYTES), signal);
  }
  await verifyBytes(record, bytes);
  // HTML скачивается как вложение. Для показа используются только проверенные
  // байты в отдельном iframe без доступа к origin родителя.
  return {filename, blob:new Blob([bytes], {type:prototype ? 'application/octet-stream' : staticMime(filename)})};
}
