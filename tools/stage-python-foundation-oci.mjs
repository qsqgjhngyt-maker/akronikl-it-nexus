import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {createContext,Script} from 'node:vm';
import {readWorkerConfiguration} from './published-worker-configuration.mjs';
import {staticMime} from '../pwa/static-mime.js';
import {frameScript} from '../sandbox/python/bootstrap.mjs';
import pack from '../sandbox/python/pack-manifest.mjs';

const baseSource='cbc7760d809934ede12fd7eb2f9c0f20108f7c69';
const baseImage='nexus-ux-release:cbc7760d-brain-final-p4q-worker';
const baseImageId='sha256:598787078bd565ea98e5a4ac8bc9a73ab4784dc069c22746b8ed10679d113701';
const baseManifestSHA='cd4830e2af78f096894e040b73c4d2e600ff207276dcbe80ad962d2f61fdc0b9';
const [baseDirectory,outputDirectory]=process.argv.slice(2);
assert(baseDirectory&&outputDirectory,'DX: provide the approved baseline frontend and a new output directory');
const base=path.resolve(baseDirectory),output=path.resolve(outputDirectory);
const source=path.resolve(import.meta.dirname,'..');
assert(output!==source&&!output.startsWith(source+path.sep));
const git=(...args)=>execFileSync('git',['-c','core.longpaths=true',...args],{cwd:source,maxBuffer:32e6});
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const manifestBytes=JSON.stringify;
const bytesJSON=data=>Buffer.from(manifestBytes(data,null,2)+'\n');
const read=(root,name)=>readFile(path.toNamespacedPath(path.join(root,name)));
const commit=git('rev-parse','HEAD').toString().trim(),tree=git('rev-parse','HEAD^{tree}').toString().trim();
assert.match(commit,/^[0-9a-f]{40}$/u);
assert.equal(git('status','--porcelain').toString().trim(),'','The release package requires the clean frozen source');
git('merge-base','--is-ancestor',baseSource,commit);
const imageId=execFileSync('docker',['image','inspect','--format','{{.Id}}',baseImage],{encoding:'utf8'}).trim();
assert.equal(imageId,baseImageId);
const original=await read(base,'PUBLISHED_FILES.json');
assert.equal(sha(original),baseManifestSHA);
const previous=JSON.parse(original);
const generation='ui1a-p4q-python-foundation-'+commit.slice(0,12);
const version='0.1.7-alpha.2.4.6-python.2';
const originalPrefix='/releases/'+previous.generation+'/';
const prefix=originalPrefix+generation+'/';
const candidate=path.join(output,'candidate'),rollback=path.join(output,'rollback');
await mkdir(path.toNamespacedPath(output));
const prior=new Map(previous.files.map(entry=>[entry.path,entry]));
const next=new Map(prior),retained=new Map(prior);
const created=new Map();
const valid=uri=>/^\/[A-Za-z0-9._/@+-]+(?:\/[A-Za-z0-9._@+-]+)*$/u.test(uri)&&
  !uri.split('/').some(part=>part==='.'||part==='..');
const maxBytes=2400000;

async function put(directory,file,body){
  const target=path.toNamespacedPath(path.join(directory,file));
  await mkdir(path.dirname(target),{recursive:true});
  await writeFile(target,body,{flag:'wx'});
}
async function loadPrior(uri){
  const record=prior.get(uri);
  assert(record,uri);
  const bytes=await read(base,uri.slice(1));
  assert.equal(bytes.length,record.bytes,uri);
  assert.equal(sha(bytes),record.sha256,uri);
  return bytes;
}
async function record(uri,body,immutable){
  assert(valid(uri)&&!created.has(uri)&&body.length<=maxBytes,uri);
  assert(!prior.get(uri)?.immutable,uri);
  if(immutable)assert(uri.startsWith(prefix),uri);
  const row={path:uri,bytes:body.length,sha256:sha(body),immutable};
  await put(candidate,'frontend'+uri,body);
  next.set(uri,row);created.set(uri,row);
  if(immutable){
    await put(rollback,'frontend'+uri,body);
    retained.set(uri,row);
  }
  return row;
}

const changePaths=git('diff','--name-only','-z',baseSource,commit).toString().split('\0').filter(Boolean);
const publicChanges=new Set(changePaths.filter(file=>/^(?:akronikl|core|courses|project-studio|pwa|sandbox|styles)\//u.test(file)));
const workerFile='pwa/service-worker.js';
const logicalFiles=new Set([...prior.keys()].filter(uri=>uri.startsWith(originalPrefix))
  .map(uri=>uri.slice(originalPrefix.length)).filter(file=>!/^pwa\/sw-(?:data|runtime)-/u.test(file)));
for(const file of publicChanges)if(file!==workerFile)logicalFiles.add(file);
const publishedRuntimeFiles=new Set(pack.assets.flatMap(asset=>asset.chunks??[asset])
  .map(asset=>'sandbox/python/pyodide-'+pack.version+'/'+asset.file));
assert(publishedRuntimeFiles.size>=5);
const replaceReleasePrefix=text=>text.replaceAll(originalPrefix,prefix);
const versionData=JSON.parse(await loadPrior('/version.json'));
versionData.version=version;
versionData.assetGeneration=generation;
if(versionData.releaseCandidate)Object.assign(versionData.releaseCandidate,{version,assetGeneration:generation});
const versionBytes=bytesJSON(versionData);
const runtimePin="'sha256-"+createHash('sha256').update(frameScript).digest('base64')+"'";
const directive="script-src 'self' https://cdn.jsdelivr.net 'wasm-unsafe-eval'";
const offline=replaceReleasePrefix((await loadPrior('/offline.html')).toString('utf8'));
assert.equal(offline.split(directive).length,2);
await record('/offline.html',Buffer.from(offline.replace(directive,directive+' '+runtimePin)),false);
const shell=await record('/nexus-shell.html',Buffer.from(replaceReleasePrefix((await loadPrior('/nexus-shell.html')).toString('utf8'))),false);
await record('/version.json',versionBytes,false);

const workerAssets=new Map();
let previousLazy;
const loader=(await loadPrior('/service-worker.js')).toString('utf8');
const dataURIs=[...loader.matchAll(/"([^"]+\/sw-data-[^"]+)"/gu)].map(([,uri])=>uri);
assert(dataURIs.length>0);
for(const uri of dataURIs){
  const part=readWorkerConfiguration((await loadPrior(uri)).toString('utf8'));
  assert.equal(part.generation,previous.generation);
  if(previousLazy)assert.deepEqual(part.lazyAssets,previousLazy);
  else previousLazy=part.lazyAssets;
  for(const row of part.assets){
    assert(!workerAssets.has(row.url),row.url);
    workerAssets.set(row.url,row);
  }
}
const activePreviousAssets=new Set([...workerAssets.keys()].filter(url=>('/'+url).startsWith(originalPrefix))
  .map(url=>('/'+url).slice(originalPrefix.length)));
const lazy=new Map(previousLazy.map(item=>[item.url,item]));
const append=(map,row)=>map.set(row.path.slice(1),{url:row.path.slice(1),bytes:row.bytes,sha256:row.sha256,mime:staticMime(row.path)});
append(workerAssets,created.get('/offline.html'));

for(const file of [...logicalFiles].sort()){
  if(file===workerFile)continue;
  const isNew=publicChanges.has(file);
  let body=file==='version.json'?versionBytes:isNew?git('show',commit+':'+file):await loadPrior(originalPrefix+file);
  const row=await record(prefix+file,body,true);
  if(publishedRuntimeFiles.has(file))append(lazy,row);
  else if(isNew||activePreviousAssets.has(file))append(workerAssets,row);
}
for(const file of publishedRuntimeFiles)assert(lazy.has((prefix+file).slice(1)),file);
assert([...workerAssets.keys()].every(url=>![...publishedRuntimeFiles].some(file=>'/'+url===prefix+file)));

// Preserve the validated old graph and split the combined graph under the BFF's per-file cap.
const groups=[[]];
let groupBytes=0;
for(const entry of workerAssets.values()){
  const size=Buffer.byteLength(JSON.stringify(entry));
  if(groupBytes+size>1300000){groups.push([]);groupBytes=0;}
  groups.at(-1).push(entry);groupBytes+=size;
}
const fingerprints=[];
for(const [index,assets] of groups.entries()){
  const part=`"use strict";\nself.__nexusPythonManifestParts.push(${JSON.stringify(assets)});\n`;
  const data=Buffer.from(part);
  const name=prefix+'pwa/sw-data-'+String(index+1).padStart(2,'0')+'-'+sha(data)+'.js';
  await record(name,data,true);
  fingerprints.push(name);
}
const boot=`"use strict";\nself.__nexusPythonManifestParts=[];\nimportScripts(${fingerprints.map(JSON.stringify).join(',')});\n`+
  `if(self.__nexusPythonManifestParts.length!==${groups.length})throw Error("PUBLIC_PART_COUNT");\n`+
  `self.__nexusPythonConfig={generation:${JSON.stringify(generation)},version:${JSON.stringify(version)},`+
  `assets:self.__nexusPythonManifestParts.flat(),lazyAssets:${JSON.stringify([...lazy.values()])}};\n`+
  `if(self.__nexusPythonConfig.assets.length!==${workerAssets.size})throw Error("PUBLIC_ASSET_COUNT");\n`+
  'delete self.__nexusPythonManifestParts;\n';
const require=createRequire(path.join(source,'server-access/package.json'));
const worker=(await require('esbuild').build({
  absWorkingDir:source,entryPoints:[workerFile],bundle:true,platform:'browser',format:'iife',target:'es2022',
  write:false,logLevel:'warning',define:{__NEXUS_PWA_CONFIG__:'self.__nexusPythonConfig'},
})).outputFiles[0].contents;
const executable=Buffer.concat([Buffer.from(boot),Buffer.from(worker)]);
const runtimeName=prefix+'pwa/sw-runtime-'+sha(executable)+'.js';
await record(runtimeName,executable,true);
const entryWorker=await record('/service-worker.js',Buffer.from('"use strict";\nimportScripts('+JSON.stringify(runtimeName)+');\n'),false);
const runtimeContext=createContext({URL,location:new URL('https://qualification.invalid/service-worker.js'),
  registration:{scope:'https://qualification.invalid/'},addEventListener(){}});
runtimeContext.self=runtimeContext;
runtimeContext.importScripts=(...urls)=>urls.forEach(uri=>new Script(scriptBodies.get(uri),{filename:uri}).runInContext(runtimeContext));
const scriptBodies=new Map();
for(const uri of [...fingerprints,runtimeName])scriptBodies.set(uri,(await read(candidate,'frontend'+uri)).toString('utf8'));
new Script((await read(candidate,'frontend/service-worker.js')).toString('utf8')).runInContext(runtimeContext);
assert.equal(runtimeContext.__nexusPythonConfig.generation,generation);
assert.equal(runtimeContext.__nexusPythonConfig.assets.length,workerAssets.size);
assert.equal(runtimeContext.__nexusPythonConfig.lazyAssets.filter(row=>('/'+row.url).startsWith(prefix)).length,publishedRuntimeFiles.size);

const sorted=map=>[...map.values()].sort((a,b)=>a.path.localeCompare(b.path));
const candidateManifest=bytesJSON({...previous,shell:{bytes:shell.bytes,sha256:shell.sha256},files:sorted(next)});
const rollbackManifest=bytesJSON({...previous,files:sorted(retained)});
await put(candidate,'frontend/PUBLISHED_FILES.json',candidateManifest);
await put(rollback,'frontend/PUBLISHED_FILES.json',rollbackManifest);
for(const [directory,revision,tag] of [[candidate,commit,version],[rollback,baseSource,'10.24.8-brain.1-retaining-python']]){
  await put(directory,'Dockerfile',`FROM ${baseImage}\nCOPY frontend/ /app/frontend/\nLABEL org.opencontainers.image.revision="${revision}" org.opencontainers.image.version="${tag}"\n`);
  await put(directory,'.dockerignore','**\n!Dockerfile\n!frontend/\n!frontend/**\n');
}
const proof={commit,tree,generation,version,prefix,baseImage,baseImageId,baseSource,baseManifestSHA,
  newFiles:created.size,workerAssets:workerAssets.size,workerParts:fingerprints.length,workerSha256:entryWorker.sha256,
  pythonLazyFiles:publishedRuntimeFiles.size,pythonLazyBytes:[...lazy.values()].filter(row=>('/'+row.url).startsWith(prefix)).reduce((n,row)=>n+row.bytes,0),
  candidateManifestSha256:sha(candidateManifest),rollbackManifestSha256:sha(rollbackManifest),
  candidateFiles:next.size,rollbackFiles:retained.size,preservedGatewayGeneration:previous.generation};
await put(output,'PACKAGE.json',bytesJSON(proof));
console.log(JSON.stringify(proof));
