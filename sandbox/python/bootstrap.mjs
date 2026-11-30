// The frame receives a dedicated port from its parent and creates exactly one worker.
function frameMain() {
  if (self.origin !== 'null' || parent === self) return;

  let worker;
  let objectURL;
  function close() {
    worker?.terminate();
    if (objectURL) URL.revokeObjectURL(objectURL);
  }

  addEventListener('message', function receive(event) {
    const { data, ports } = event;
    if (event.source !== parent || data?.type !== 'nexus-python-start' ||
        typeof data.program !== 'string' || !(ports[0] instanceof MessagePort)) return;

    removeEventListener('message', receive);
    addEventListener('pagehide', close, { once: true });
    const port = ports[0];

    try {
      objectURL = URL.createObjectURL(new Blob([data.program], { type: 'text/javascript' }));
      worker = new Worker(objectURL);
      worker.addEventListener('error', () => {
        parent.postMessage({ type: 'nexus-python-frame-error' }, '*');
        close();
      }, { once: true });
      worker.postMessage(data.payload, [port, ...data.buffers]);
    } catch {
      parent.postMessage({ type: 'nexus-python-frame-error' }, '*');
      close();
    }
  });

  parent.postMessage({ type: 'nexus-python-frame-ready' }, '*');
}

export const frameScript = `(${frameMain.toString()})();`;

function sealLessonFilesystem(interpreter) {
  const fs = interpreter.FS;
  const readOnlyErrno = interpreter.runPython('import errno\nerrno.EROFS');
  const denyWrite = () => { throw new fs.ErrnoError(readOnlyErrno); };
  // The pinned Emscripten build stores MEMFS file contents and nodes outside WASM memory.
  // Foundation tasks use stdin and stdout; mount and seed main.py before sealing the back end.
  // Keep TTY operations intact and apply the policy to the shared node and stream tables.
  const operations = fs.filesystems.MEMFS.ops_table;
  const writeOperations = [
    [operations.dir.node, ['setattr', 'mknod', 'rename', 'unlink', 'rmdir', 'symlink']],
    [operations.file.node, ['setattr']],
    [operations.file.stream, ['write', 'allocate', 'mmap', 'msync']],
    [operations.link.node, ['setattr']],
  ];
  for (const [table, names] of writeOperations) {
    for (const name of names) {
      if (typeof table[name] !== 'function') throw new Error('Unexpected Python MEMFS operations');
      Object.defineProperty(table, name, { value: denyWrite, writable: false, configurable: false });
    }
  }
}

// Only the pinned loader calls these worker-side bindings. Exclude the host globals from Pyodide.
export function workerMain() {
  addEventListener('message', async ({ data, ports }) => {
    const send = ports[0].postMessage.bind(ports[0]);
    if (self.origin !== 'null') {
      send({ type: 'boot-error' });
      return;
    }

    const { source, input, outputLimit, wasm, stdlib, lock } = data;
    const stdout = new Uint8Array(outputLimit);
    const stderr = new Uint8Array(outputLimit);
    const decoder = new TextDecoder();
    let stdoutLength = 0;
    let stderrLength = 0;
    let inputOffset = 0;
    let finished = false;
    let pythonVersion;

    const noHostGlobals = Object.freeze(Object.create(null));
    const builtinOnlyLock = { info: lock.info, packages: {} };
    const read = (buffer) => {
      const count = Math.min(buffer.length, input.length - inputOffset);
      buffer.set(input.subarray(inputOffset, inputOffset + count));
      inputOffset += count;
      return count;
    };
    const finish = (status, exitCode) => {
      if (finished) return;
      finished = true;
      send({ type: 'result', status, exitCode, pythonVersion,
        stdout: decoder.decode(stdout.subarray(0, stdoutLength)),
        stderr: decoder.decode(stderr.subarray(0, stderrLength)) });
    };
    const write = (buffer, isError) => {
      if (finished) return buffer.length;
      const count = Math.min(buffer.length, outputLimit - stdoutLength - stderrLength);
      const target = isError ? stderr : stdout;
      target.set(buffer.subarray(0, count), isError ? stderrLength : stdoutLength);
      if (isError) stderrLength += count;
      else stdoutLength += count;
      if (count < buffer.length) finish('output-limit', null);
      return buffer.length;
    };

    let interpreter;
    try {
      // These are additional restrictions; the opaque sandbox and CSP are the browser boundary.
      for (const name of ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource',
        'WebTransport', 'Worker', 'SharedWorker', 'BroadcastChannel',
        'indexedDB', 'caches', 'RTCPeerConnection', 'Notification']) {
        Object.defineProperty(self, name, { value: undefined, configurable: false });
      }

      interpreter = await loadInterpreter({ wasm, stdlib, lock: builtinOnlyLock, noHostGlobals });
      pythonVersion = interpreter.runPython('import sys\n".".join(map(str, sys.version_info[:3]))');
      interpreter.setStdin({ read, isatty: false });
      interpreter.setStdout({ write: (buffer) => write(buffer, false), isatty: false });
      interpreter.setStderr({ write: (buffer) => write(buffer, true), isatty: false });
      interpreter.FS.writeFile('main.py', source, { encoding: 'utf8' });
      sealLessonFilesystem(interpreter);
    } catch {
      send({ type: 'boot-error' });
      return;
    }

    send({ type: 'running', pythonVersion });
    try {
      const exit = interpreter.runPython(`
import sys
import traceback
from types import ModuleType

def run_main():
    previous = sys.modules['__main__']
    module = ModuleType('__main__')
    module.__file__ = 'main.py'
    sys.modules['__main__'] = module
    try:
        with open('main.py', 'rb') as handle:
            program = compile(handle.read(), 'main.py', 'exec')
        exec(program, module.__dict__)
    except SystemExit as error:
        if error.code is None:
            return 0
        if isinstance(error.code, int):
            return error.code % 256
        print(error.code, file=sys.stderr)
        return 1
    except BaseException as error:
        traceback.print_exception(type(error), error, error.__traceback__.tb_next)
        return 1
    finally:
        sys.modules['__main__'] = previous
        sys.stdout.flush()
        sys.stderr.flush()
    return 0

run_main()
`);
      finish(exit === 0 ? 'success' : 'runtime-error', exit);
    } catch (error) {
      write(new TextEncoder().encode(String(error?.message || 'Python execution failed')), true);
      finish('runtime-error', 1);
    }
  }, { once: true });
}

function replaceExact(source, expected, replacement) {
  if (source.indexOf(expected) < 0 || source.indexOf(expected) !== source.lastIndexOf(expected)) {
    throw Object.assign(new Error('Unexpected Pyodide loader'), { code: 'PYTHON_RUNTIME_INTEGRITY' });
  }
  return source.replace(expected, replacement);
}

export function buildWorkerSource({ glue, loader }) {
  const decoder = new TextDecoder('utf-8', { fatal: true });
  const boundedGlue = replaceExact(decoder.decode(glue),
    '"maximum":4294967296/65536', '"maximum":134217728/65536');

  // Pyodide 0.27.7 ordinarily resolves these three resources using fetch.
  // The pinned browser build instead consumes verified bytes transferred over the private port.
  let closedLoader = replaceExact(decoder.decode(loader),
    'let{binary:t,response:i}=k(e+"pyodide.asm.wasm")', 'let t=wasm,i');
  closedLoader = replaceExact(closedLoader,
    'async function G(e,t){', 'async function G(e,t){if(e==="https://python.invalid/python_stdlib.zip")return stdlib;');
  closedLoader = replaceExact(closedLoader,
    'async function X(e){', 'async function X(e){if(e==="https://python.invalid/pyodide-lock.json")return lock;');

  // Source maps are not necessary for execution and may cause unsolicited DevTools requests.
  const withoutSourceMap = (source) => source.replace(/^\/\/# sourceMappingURL=.*$/gm, '');
  return `async function loadInterpreter(options) {
    "use strict";
    const { wasm, stdlib, lock, noHostGlobals } = options;
    ${withoutSourceMap(boundedGlue)}
    ${withoutSourceMap(closedLoader)}
    return globalThis.loadPyodide({ indexURL: 'https://python.invalid/', jsglobals: noHostGlobals,
      enableRunUntilComplete: false, args: ['main.py'] });
  }\n${sealLessonFilesystem.toString()}\n(${workerMain.toString()})();`;
}
