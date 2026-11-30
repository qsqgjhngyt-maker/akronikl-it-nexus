import manifest from '../sandbox/python/pack-manifest.mjs';
import { buildWorkerSource, frameScript } from '../sandbox/python/bootstrap.mjs';
import { publicGeneration } from '../pwa/public-generation.js';

const packURL = new URL(`../sandbox/python/pyodide-${manifest.version}/`, import.meta.url);
const frameURL = new URL('../sandbox/python/frame.html', import.meta.url);
const generation = publicGeneration(packURL.pathname)?.generation;
const cacheName = `nexus-python-runtime-${generation??'source'}-${manifest.version}-${manifest.assets[2].sha256.slice(0, 12)}`;
const totalBytes = manifest.assets.reduce((total, asset) => total + asset.bytes, 0);
const encoder = new TextEncoder();
const limit = Object.freeze({ source: 64 * 1024, input: 64 * 1024, output: 32 * 1024,
  run: 5000, maximumRun: 10000, boot: 20000, download: 40000 });
const failure = (code) => Object.assign(new Error(code), { code });
const key = (name) => new URL(`/_nexus-public-python-cache/${cacheName}/${name}`, packURL).href;
const marker = key('ready');
let documentRun;

export const pythonRuntimeInfo = Object.freeze({ pythonVersion: manifest.pythonVersion,
  runtime: manifest.name, version: manifest.version, downloadBytes: totalBytes,
  sourceBytes: limit.source, inputBytes: limit.input, outputBytes: limit.output });

async function sha256(bytes) {
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function readBytes(stream, length, onChunk = () => {}) {
  if (!stream) throw failure('PYTHON_RUNTIME_UNAVAILABLE');
  const reader = stream.getReader();
  const bytes = new Uint8Array(length);
  let offset = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (offset + value.byteLength > bytes.length) throw failure('PYTHON_RUNTIME_INTEGRITY');
      bytes.set(value, offset);
      offset += value.byteLength;
      onChunk(value.byteLength);
    }
    if (offset !== bytes.length) throw failure('PYTHON_RUNTIME_INTEGRITY');
    return bytes;
  } catch (error) {
    await reader.cancel().catch(() => {});
    throw error;
  } finally {
    reader.releaseLock();
  }
}

async function readResponse(response, length, onChunk) {
  if (!response || response.status !== 200 || response.redirected || response.type === 'opaque') {
    throw failure('PYTHON_RUNTIME_UNAVAILABLE');
  }
  return readBytes(response.body, length, onChunk);
}

async function verifyPacked(asset, response, onChunk) {
  const packed = await readResponse(response, asset.bytes, onChunk);
  if (await sha256(packed) !== asset.sha256) throw failure('PYTHON_RUNTIME_INTEGRITY');
  const raw = asset.encoding === 'identity' ? packed : await readBytes(
    new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip')), asset.rawBytes);
  if (await sha256(raw) !== asset.rawSha256) throw failure('PYTHON_RUNTIME_INTEGRITY');
  return { packed, raw };
}

async function openCache() {
  try { return await globalThis.caches?.open(cacheName); }
  catch { return undefined; }
}

async function readOffline(cache) {
  try {
    if (!await cache?.match(marker)) return null;
    const entries = await Promise.all(manifest.assets.map(async (asset) =>
      [asset.name, await verifyPacked(asset, await cache.match(key(asset.file)))]));
    return Object.fromEntries(entries);
  } catch {
    // A browser may evict part of the kit. Ignore the incomplete generation and retry.
    await cache?.delete(marker).catch(() => {});
    return null;
  }
}

async function downloadPack(onProgress) {
  if (!globalThis.crypto?.subtle || !globalThis.DecompressionStream || !globalThis.Worker || !globalThis.MessageChannel) {
    throw failure('PYTHON_RUNTIME_UNSUPPORTED');
  }
  const cache = await openCache();
  const offline = await readOffline(cache);
  if (offline) return offline;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), limit.download);
  let loadedBytes = 0;
  onProgress({ phase: 'download', loadedBytes, totalBytes });
  try {
    const fetchPart = file => fetch(new URL(file, packURL), {
        credentials: 'omit', mode: 'same-origin', redirect: 'error', signal: controller.signal,
    });
    const report = count => {
        loadedBytes += count;
        onProgress({ phase: 'download', loadedBytes, totalBytes });
    };
    const entries = await Promise.all(manifest.assets.map(async (asset) => {
      if (!asset.chunks) return [asset.name, await verifyPacked(asset, await fetchPart(asset.file), report)];
      const parts = await Promise.all(asset.chunks.map(async chunk => {
        const bytes = await readResponse(await fetchPart(chunk.file), chunk.bytes, report);
        if (await sha256(bytes)!==chunk.sha256) throw failure('PYTHON_RUNTIME_INTEGRITY');
        return bytes;
      }));
      const bytes = await verifyPacked(asset, new Response(new Blob(parts)));
      return [asset.name, bytes];
    }));
    return Object.fromEntries(entries);
  } catch (error) {
    controller.abort();
    throw error?.code ? error : failure('PYTHON_RUNTIME_UNAVAILABLE');
  } finally {
    clearTimeout(timer);
  }
}

async function writeOffline(parts) {
  const cache = await openCache();
  if (!cache) throw failure('PYTHON_RUNTIME_OFFLINE_STORAGE');
  try {
    // Write the marker last. The generation is also hash-checked in full on every new page.
    for (const asset of manifest.assets) {
      await cache.put(key(asset.file), new Response(parts[asset.name].packed));
    }
    await cache.put(marker, new Response(manifest.version));
  } catch {
    throw failure('PYTHON_RUNTIME_OFFLINE_STORAGE');
  }
}

function hasVerifiedOfflinePack() {
  const worker=globalThis.navigator?.serviceWorker?.controller;
  if (!worker||!generation) return Promise.resolve(false);
  return new Promise(resolve=>{
    const channel=new MessageChannel();
    const finish=ready=>{
      clearTimeout(timer);channel.port1.close();resolve(ready);
    };
    const timer=setTimeout(()=>finish(false),5000);
    channel.port1.onmessage=({data})=>finish(
      data?.protocol==='nexus-verified-public-v1'&&data.generation===generation&&data.pythonRuntimeReady===true);
    try { worker.postMessage({type:'nexus-python-runtime-ready'},[channel.port2]); }
    catch { finish(false); }
  });
}

async function offlineFrameDocument() {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(frameScript)));
  const hash = btoa(String.fromCharCode(...digest));
  const csp = `default-src 'none'; script-src 'sha256-${hash}' 'wasm-unsafe-eval'; worker-src blob:; ` +
    `connect-src 'none'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'`;
  return `<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${csp}">` +
    `<title>Nexus Python runtime</title><script>${frameScript}</script>`;
}

function emptyResult(status, pythonVersion = null) {
  return { status, pythonVersion, stdout: '', stderr: '', exitCode: null };
}

export function createPythonRuntime() {
  let packedPromise;
  let activeRun;
  let disposed = false;

  function load(onProgress) {
    if (disposed) throw failure('PYTHON_RUNTIME_CLOSED');
    if (!packedPromise) {
      packedPromise = downloadPack(onProgress).catch((error) => {
        packedPromise = undefined;
        throw error;
      });
    }
    return packedPromise;
  }

  const stop = () => activeRun?.stop();

  async function prepareOffline({ onProgress = () => {} } = {}) {
    const parts = await load(onProgress);
    try { await writeOffline(parts); }
    catch (error) {
      if (!await hasVerifiedOfflinePack()) throw error;
    }
    onProgress({ phase: 'offline-ready' });
    return pythonRuntimeInfo;
  }

  async function run({ source, stdin = '', timeoutMs = limit.run, onProgress = () => {} } = {}) {
    if (disposed) throw failure('PYTHON_RUNTIME_CLOSED');
    if (documentRun) throw failure('PYTHON_RUNTIME_BUSY');
    if (typeof source !== 'string' || typeof stdin !== 'string' ||
        source.length > limit.source || stdin.length > limit.input ||
        encoder.encode(source).byteLength > limit.source) throw failure('PYTHON_RUNTIME_INPUT_LIMIT');
    const input = encoder.encode(stdin);
    if (input.byteLength > limit.input) throw failure('PYTHON_RUNTIME_INPUT_LIMIT');
    const duration = Number.isFinite(timeoutMs) ? Math.min(limit.maximumRun, Math.max(1, timeoutMs)) : limit.run;

    return new Promise((resolve, reject) => {
      let iframe;
      let channel;
      let timer;
      let finished = false;
      let started = false;
      let pythonVersion;

      function finish(result, error) {
        if (finished) return;
        finished = true;
        activeRun = undefined;
        clearTimeout(timer);
        window.removeEventListener('message', receive);
        channel?.port1.close();
        channel?.port2.close();
        iframe?.remove();
        if (documentRun === operation) documentRun = undefined;
        if (error) reject(error);
        else resolve(result);
      }

      const bootFailed = () => finish(null, failure('PYTHON_RUNTIME_BOOT'));
      const operation = { stop: () => finish(emptyResult('stopped', pythonVersion)) };
      activeRun = operation;
      documentRun = operation;

      function receive(event) {
        if (event.source !== iframe?.contentWindow || event.origin !== 'null') return;
        if (event.data?.type === 'nexus-python-frame-error') bootFailed();
        if (event.data?.type === 'nexus-python-frame-ready' && !started) {
          started = true;
          try { sendWork(); } catch { bootFailed(); }
        }
      }

      let sendWork;
      void (async () => {
        try {
          const parts = await load((progress) => { if (!finished) onProgress(progress); });
          if (finished) return;
          onProgress({ phase: 'boot' });
          const frameDocument = document.body.classList.contains('nexus-offline')
            ? await offlineFrameDocument() : null;
          if (finished) return;
          const program = buildWorkerSource({ glue: parts.glue.raw, loader: parts.loader.raw });
          const lock = JSON.parse(new TextDecoder().decode(parts.lock.raw));

          sendWork = () => {
            channel = new MessageChannel();
            channel.port1.onmessage = ({ data }) => {
              if (data?.type === 'boot-error') bootFailed();
              if (data?.type === 'running' && !pythonVersion) {
                if (data.pythonVersion !== manifest.pythonVersion) return bootFailed();
                pythonVersion = data.pythonVersion;
                clearTimeout(timer);
                timer = setTimeout(() => finish(emptyResult('timeout', pythonVersion)), duration);
                onProgress({ phase: 'running' });
              }
              if (data?.type === 'result' && pythonVersion) {
                const { status, stdout, stderr, exitCode } = data;
                if (!['success', 'runtime-error', 'output-limit'].includes(status) ||
                    typeof stdout !== 'string' || typeof stderr !== 'string' ||
                    stdout.length + stderr.length > limit.output ||
                    (exitCode !== null && !Number.isInteger(exitCode))) return bootFailed();
                finish({ status, stdout, stderr, exitCode, pythonVersion });
              }
            };
            channel.port1.onmessageerror = bootFailed;
            const wasm = parts.wasm.raw.slice();
            const stdlib = parts.stdlib.raw.slice();
            const buffers = [wasm.buffer, stdlib.buffer, input.buffer];
            iframe.contentWindow.postMessage({ type: 'nexus-python-start', program, buffers,
              payload: { wasm, stdlib, lock, source, input, outputLimit: limit.output } }, '*',
            [channel.port2, ...buffers]);
          };

          iframe = document.createElement('iframe');
          iframe.hidden = true;
          iframe.title = 'Python runtime';
          iframe.referrerPolicy = 'no-referrer';
          iframe.setAttribute('sandbox', 'allow-scripts');
          if (frameDocument) iframe.srcdoc = frameDocument;
          else iframe.src = frameURL.href;
          window.addEventListener('message', receive);
          timer = setTimeout(bootFailed, limit.boot);
          document.body.append(iframe);
        } catch (error) {
          finish(null, error?.code ? error : failure('PYTHON_RUNTIME_BOOT'));
        }
      })();
    });
  }

  function dispose() {
    disposed = true;
    stop();
    packedPromise = undefined;
  }

  return Object.freeze({ run, prepareOffline, stop, dispose });
}
