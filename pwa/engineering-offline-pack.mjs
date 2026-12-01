import {createAssetStore} from './durable-store.js';

const manifestURL = new URL('../courses/is-architecture/preview/offline-pack.json', import.meta.url);
const releaseURL = new URL('../../../', manifestURL);
const permittedFile = /^courses\/(?:academy-library\/is-architecture\.json|is-architecture\/(?:README\.md|(?:[a-z0-9][a-z0-9.-]*\/)*[a-z0-9][a-z0-9.-]*\.(?:json|md|mjs|sql|svg)))$/;
const permittedDocument = /^courses\/is-architecture\/preview\/documents\/m[1-6]\.(?:ru|en)-(?:template\.docx|example\.(?:docx|pdf)|(?:starter|sources)\.zip)$/;
const verifiedHash = /^[a-f0-9]{64}$/;

async function getBytes(url, signal) {
  const response = await fetch(url, {signal, credentials:'omit', redirect:'error', cache:'no-store'});
  if (!response.ok) throw Error('ENGINEERING_OFFLINE_RESOURCE_UNAVAILABLE');
  return response.arrayBuffer();
}

export async function prepareEngineeringOfflinePack({signal, onProgress = () => {}} = {}) {
  if (!navigator.serviceWorker?.controller) throw Error('ENGINEERING_OFFLINE_CONTROLLER_REQUIRED');
  const bytes = await getBytes(manifestURL, signal);
  const manifest = JSON.parse(new TextDecoder().decode(bytes));
  if (manifest.schemaVersion !== 1 || manifest.courseId !== 'is-architecture' ||
    !Array.isArray(manifest.files) || !manifest.files.length || manifest.files.length > 500 ||
    !manifest.files.every(item => (permittedFile.test(item.file) || permittedDocument.test(item.file)) && verifiedHash.test(item.sha256) &&
      Number.isSafeInteger(item.bytes) && item.bytes > 0)) throw Error('ENGINEERING_OFFLINE_MANIFEST_INVALID');
  const records = manifest.files;
  let complete = 0;
  for (let index = 0; index < records.length; index += 6) {
    await Promise.all(records.slice(index,index + 6).map(async record => {
      const payload = await getBytes(new URL(record.file,releaseURL), signal);
      if (payload.byteLength !== record.bytes) throw Error('ENGINEERING_OFFLINE_RESOURCE_INVALID');
      onProgress(++complete,records.length);
    }));
  }
  const sha256 = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),
    byte => byte.toString(16).padStart(2,'0')).join('');
  const store = createAssetStore();
  try {
    if (!await store.runtimeReady([...records,{sha256,bytes:bytes.byteLength}])) throw Error('ENGINEERING_OFFLINE_STORAGE_REQUIRED');
  } finally {
    await store.close();
  }
}
