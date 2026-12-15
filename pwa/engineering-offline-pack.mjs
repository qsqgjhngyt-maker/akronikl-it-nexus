import {createAssetStore} from './durable-store.js';
import {ENGINEERING_PREVIEW_COURSE, DESIGN_METHODS_PREVIEW_COURSE, FOUNDATIONS_PREVIEW_COURSE, TOOLS_PREVIEW_COURSE, ENGINEERING_PREVIEW_COURSES,
  isEngineeringDocument, isEngineeringPrototype, isEngineeringRelease} from '../core/engineering-preview-access.mjs';

const permittedFile = /^(?:README\.md|(?:[a-z0-9][a-z0-9.-]*\/)*[a-z0-9][a-z0-9.-]*\.(?:json|md|mjs|sql|svg))$/;
const documentsPrefix = 'preview/documents/';
const verifiedHash = /^[a-f0-9]{64}$/;

async function getBytes(url, signal) {
  const response = await fetch(url, {signal, credentials:'omit', redirect:'error', cache:'no-store'});
  if (!response.ok) throw Error('ENGINEERING_OFFLINE_RESOURCE_UNAVAILABLE');
  return response.arrayBuffer();
}

export async function prepareEngineeringOfflinePack({courseId = ENGINEERING_PREVIEW_COURSE, signal, onProgress = () => {}} = {}) {
  if (!navigator.serviceWorker?.controller) throw Error('ENGINEERING_OFFLINE_CONTROLLER_REQUIRED');
  if (!ENGINEERING_PREVIEW_COURSES.includes(courseId)) throw Error('ENGINEERING_OFFLINE_MANIFEST_INVALID');
  const courseRoot = 'courses/' + courseId + '/';
  const releaseURL = new URL('../', import.meta.url);
  const manifestURL = new URL(courseRoot + 'preview/offline-pack.json', releaseURL);
  const allowed = file => {
    if (file === 'courses/academy-library/' + courseId + '.json') return true;
    if (typeof file !== 'string' || !file.startsWith(courseRoot)) return false;
    const relative = file.slice(courseRoot.length);
    if (isEngineeringRelease()) {
      if (relative.startsWith('preview/downloads/')) return /^preview\/downloads\/[a-f0-9]{64}-[01]\.bin$/.test(relative);
      if (relative.startsWith(documentsPrefix)) return relative === documentsPrefix + 'index.json';
      if (relative.startsWith('preview/prototype/')) return false;
    }
    return permittedFile.test(relative) ||
      ([FOUNDATIONS_PREVIEW_COURSE, TOOLS_PREVIEW_COURSE].includes(courseId) && relative === 'preview/beginner/vscode-workspace.png') ||
      (courseId === TOOLS_PREVIEW_COURSE && /^preview\/ide\/(?:workspace|search)\.png$/.test(relative)) ||
      (courseId === TOOLS_PREVIEW_COURSE && /^preview\/dependencies\/local-run\.(?:ru|en)\.png$/.test(relative)) ||
      (courseId === TOOLS_PREVIEW_COURSE && /^preview\/debug-profile\/(?:(?:breakpoint|performance)\.(?:ru|en)|vscode-restricted)\.png$/.test(relative)) ||
      (courseId === DESIGN_METHODS_PREVIEW_COURSE && relative.startsWith('preview/') &&
        isEngineeringPrototype(relative.slice('preview/'.length))) ||
      (relative.startsWith(documentsPrefix) && isEngineeringDocument(relative.slice(documentsPrefix.length)));
  };
  const bytes = await getBytes(manifestURL, signal);
  const manifest = JSON.parse(new TextDecoder().decode(bytes));
  if (manifest.schemaVersion !== 1 || manifest.courseId !== courseId ||
    !Array.isArray(manifest.files) || !manifest.files.length || manifest.files.length > 500 ||
    !manifest.files.every(item => allowed(item?.file) && verifiedHash.test(item.sha256) &&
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
