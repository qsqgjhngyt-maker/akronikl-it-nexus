import assert from 'node:assert/strict';
import { once } from 'node:events';
import { readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { setTimeout as delay } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';

// Uses the exact runtime modules and pack on loopback with an empty browser context.
const modulePath = process.env.NEXUS_PLAYWRIGHT_MODULE;
assert.ok(modulePath, 'Set NEXUS_PLAYWRIGHT_MODULE to playwright-core/index.mjs');
const { chromium } = await import(pathToFileURL(modulePath));
const allowed = /^\/(?:core\/python-runtime\.mjs|pwa\/public-generation\.js|sandbox\/python\/(?:frame\.html|bootstrap\.mjs|pack-manifest\.mjs|pyodide-[0-9.]+\/[a-z\d-]+\.bin))$/;
const sourceRoot = new URL('../', import.meta.url);
const server = createServer(async (req, res) => {
  if (req.url === '/') return res.writeHead(200, { 'content-type': 'text/html' })
    .end('<!doctype html><title>Python resource fixture</title><body></body>');
  if (!allowed.test(req.url)) return res.writeHead(404).end();
  try {
    const type = /\.m?js$/.test(req.url) ? 'text/javascript' : req.url.endsWith('.html')
      ? 'text/html' : 'application/octet-stream';
    const bytes = await readFile(new URL(req.url.slice(1), sourceRoot));
    res.writeHead(200, { 'content-type': type }).end(bytes);
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));

let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.NEXUS_CHROME_PATH,
    headless: true, args: ['--disable-background-networking', '--disable-sync'] });
  const page = await browser.newPage();
  const cdp = await browser.newBrowserCDPSession();
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.evaluate(async () => {
    const { createPythonRuntime } = await import('/core/python-runtime.mjs');
    globalThis.fixture = { runtime: createPythonRuntime(), competing: createPythonRuntime() };
  });

  const workers = async () => (await cdp.send('Target.getTargets')).targetInfos
    .filter(target => target.type === 'worker').length;
  const awaitWorkerCount = async expected => {
    for (let i = 0; i < 40; i++) {
      if (await workers() === expected) return;
      await delay(50);
    }
    assert.equal(await workers(), expected, 'Dedicated worker target count');
  };
  const assertClosed = async () => {
    assert.equal(await page.locator('iframe[title="Python runtime"]').count(), 0);
    await awaitWorkerCount(0);
  };
  const sampleRendererMemory = async () => {
    const { processInfo } = await cdp.send('SystemInfo.getProcessInfo');
    const rendererIds = new Set(processInfo.filter(entry => entry.type === 'renderer').map(entry => entry.id));
    const dumps = [];
    const collect = ({ value }) => {
      for (const event of value) {
        const footprint = event.args?.dumps?.process_totals?.private_footprint_bytes;
        if (rendererIds.has(event.pid) && typeof footprint === 'string') {
          dumps.push({ id: event.id, time: event.ts, footprint: Number.parseInt(footprint, 16) });
        }
      }
    };
    cdp.on('Tracing.dataCollected', collect);
    try {
      await cdp.send('Tracing.start', { categories: 'disabled-by-default-memory-infra', transferMode: 'ReportEvents' });
      const sample = await cdp.send('Tracing.requestMemoryDump', { deterministic: false, levelOfDetail: 'light' });
      const complete = once(cdp, 'Tracing.tracingComplete', { signal: AbortSignal.timeout(8000) });
      await cdp.send('Tracing.end');
      await complete;
      assert.ok(sample.success, 'Chromium renderer memory dump failed');
      // Some Chrome builds emit the sampled process totals as a periodic trace event.
      const firstTime = Math.min(...dumps.map(dump => dump.time));
      const exact = dumps.filter(dump => dump.id === sample.dumpGuid);
      const values = exact.length ? exact : dumps.filter(dump => dump.time === firstTime);
      assert.ok(values.length, 'Chromium renderer dump contains no process footprint');
      return { rendererCount: values.length,
        privateFootprintBytes: values.reduce((total, entry) => total + entry.footprint, 0) };
    } finally { cdp.off('Tracing.dataCollected', collect); }
  };

  const filesystem = await page.evaluate(async () => {
    const source = [
      'from errno import EROFS',
      'from pathlib import Path',
      'print(Path("main.py").read_text(encoding="utf-8").startswith("from errno import EROFS"))',
      'for path in ("lesson-notes.txt", "main.py"):',
      '    try:',
      '        Path(path).write_text("a", encoding="utf-8")',
      '    except OSError as error:',
      '        print(error.errno == EROFS)',
      'try:',
      '    Path("notes").mkdir()',
      'except OSError as error:',
      '    print(error.errno == EROFS)',
      'print(Path("lesson-notes.txt").exists(), Path("notes").exists())',
    ].join('\n');
    return fixture.runtime.run({ source });
  });
  assert.equal(filesystem.stdout, 'True\nTrue\nTrue\nTrue\nFalse False\n');
  await assertClosed();

  const measurements = [];
  for (const mebibytes of [0, 24, 72]) {
    const baseline = await sampleRendererMemory();
    await page.evaluate(mib => {
      const source = [
        'from time import perf_counter',
        `block = bytearray(${mib} * 1024 * 1024)`,
        'for index in range(0, len(block), 4096):',
        '    block[index] = 1',
        'end = perf_counter() + 2.5',
        'while perf_counter() < end:',
        '    pass',
        'print(len(block))',
      ].join('\n');
      fixture.started = new Promise((resolve, reject) => {
        fixture.pending = fixture.runtime.run({ source, onProgress: ({ phase }) => {
          if (phase === 'running') resolve();
        } });
        fixture.pending.catch(reject);
      });
      return fixture.started;
    }, mebibytes);
    await awaitWorkerCount(1);
    await delay(350);
    const during = await sampleRendererMemory();
    const run = await page.evaluate(() => fixture.pending);
    assert.equal(run.status, 'success');
    assert.equal(Number(run.stdout), mebibytes * 1024 * 1024);
    await assertClosed();
    await delay(650);
    measurements.push({ mebibytes, baseline, during, after: await sampleRendererMemory() });
  }

  const cap = await page.evaluate(() => fixture.runtime.run({
    source: 'try:\n    block = bytearray(160 * 1024 * 1024)\nexcept MemoryError:\n    print("MemoryError")',
  }));
  assert.equal(cap.stdout, 'MemoryError\n');
  await assertClosed();

  const concurrent = await page.evaluate(async () => {
    const run = fixture.runtime.run({ source: 'print(sum(range(1000)))' });
    const busy = await fixture.competing.run({ source: 'print(42)' }).catch(error => error.code);
    return { first: await run, busy };
  });
  assert.equal(concurrent.first.stdout, '499500\n');
  assert.equal(concurrent.busy, 'PYTHON_RUNTIME_BUSY');
  await assertClosed();

  const terminal = await page.evaluate(async () => {
    const source = 'from time import perf_counter\nend = perf_counter() + 2\nwhile perf_counter() < end:\n    pass';
    const timeout = await fixture.runtime.run({ source, timeoutMs: 100 });
    const stopped = await fixture.runtime.run({ source, onProgress: ({ phase }) => {
      if (phase === 'running') fixture.runtime.stop();
    } });
    const recovery = await fixture.competing.run({ source: 'print("ready")' });
    return { timeout: timeout.status, stopped: stopped.status, recovery: recovery.stdout };
  });
  assert.deepEqual(terminal, { timeout: 'timeout', stopped: 'stopped', recovery: 'ready\n' });
  await assertClosed();

  const evidence = { status: 'PASS', browser: browser.version(), platform: process.platform,
    filesystem: { existingRead: true, newFileDenied: true, truncateDenied: true, directoryDenied: true },
    measurement: 'CDP Tracing light memory dump of fixture renderer processes',
    allocations: measurements, cap: cap.stdout.trim(), concurrency: concurrent.busy, terminal,
    remainingWorkerTargets: await workers(), syntheticLocalOnly: true };
  const output = JSON.stringify(evidence, null, 2) + '\n';
  if (process.env.NEXUS_PYTHON_RESOURCE_EVIDENCE) {
    await writeFile(process.env.NEXUS_PYTHON_RESOURCE_EVIDENCE, output);
  }
  process.stdout.write(output);
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}
