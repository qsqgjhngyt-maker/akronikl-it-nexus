import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
import pack from '../sandbox/python/pack-manifest.mjs';
import {buildWorkerSource,frameScript} from '../sandbox/python/bootstrap.mjs';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const root = new URL('../sandbox/python/pyodide-'+pack.version+'/',import.meta.url);

test('Python pack hashes, serving limits and isolated bootstrap are pinned',async()=>{
  const raw = {};
  for (const asset of pack.assets) {
    const parts = await Promise.all((asset.chunks??[asset]).map(async part=>{
      const bytes=await readFile(new URL(part.file,root));
      assert.equal(bytes.length,part.bytes,part.file);
      assert.ok(bytes.length<=2400000,part.file);
      assert.equal(sha(bytes),part.sha256,part.file);
      return bytes;
    }));
    const packed = Buffer.concat(parts);
    assert.equal(packed.length,asset.bytes);
    assert.equal(sha(packed),asset.sha256);
    raw[asset.name]=asset.encoding==='gzip'?gunzipSync(packed):packed;
    assert.equal(raw[asset.name].length,asset.rawBytes);
    assert.equal(sha(raw[asset.name]),asset.rawSha256);
  }
  const frame = await readFile(new URL('../sandbox/python/frame.html',import.meta.url),'utf8');
  const signature = createHash('sha256').update(frameScript).digest('base64');
  assert.ok(frame.replaceAll('\r\n','\n').includes('<script>'+frameScript.replaceAll('\r\n','\n')+'</script>'));
  assert.ok(frame.includes("'sha256-"+signature+"'"));
  assert.ok(frame.includes("connect-src 'none'"));
  assert.ok(frame.includes("default-src 'none'"));
  const program=buildWorkerSource(raw);
  assert.ok(program.includes('"maximum":134217728/65536'));
  assert.ok(program.includes('jsglobals: noHostGlobals'));
});
