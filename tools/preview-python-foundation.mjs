import {createServer} from 'node:http';
import {readFile,realpath} from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import {resolve,sep} from 'node:path';
import {staticMime} from '../pwa/static-mime.js';
import {ENGINEERING_PROTOTYPE_SANDBOX, isEngineeringPrototypeFrame} from '../pwa/engineering-prototype-frame.mjs';

const [buildDirectory,portArgument='47791',listenAddress='127.0.0.1',publicPort=portArgument]=process.argv.slice(2);
const port=Number(portArgument);
if(!buildDirectory||!Number.isSafeInteger(port)||port<1024||port>65535||
    !['127.0.0.1','0.0.0.0'].includes(listenAddress)||!/^[0-9]{4,5}$/.test(publicPort)) {
  throw Error('Usage: preview-python-foundation.mjs BUILD_DIR [PORT] [LISTEN_ADDRESS] [LOOPBACK_PORT]');
}
const root=await realpath(buildDirectory);
const manifest=JSON.parse(await readFile(resolve(root,'BUILD_MANIFEST.json'),'utf8'));
const generation=manifest.assetGeneration;
const known=new Map(manifest.files.map(file=>[file.file,file]));
const engineeringPreview=generation.startsWith('ui1a-engineering-preview-');
if(engineeringPreview&&(listenAddress!=='127.0.0.1'||portArgument!==publicPort||
  !known.has(manifest.prefix+'courses/is-architecture/preview/lessons/system-context.ru.json'))) {
  throw Error('Engineering preview requires its built lesson and a loopback server');
}
if(!/^ui1a-[a-z0-9-]+$/.test(generation)||!known.has('offline.html')||
    !known.has(manifest.prefix+'courses/python/manifest.json')) {
  throw Error('A built Python Foundation preview is required');
}
const host='127.0.0.1:'+publicPort;
const origin='http://'+host;
const route=engineeringPreview?'/offline.html#view=academy&academyPreview=engineering':'/offline.html#course=python&locale=ru';
const deny=(response,status)=>response.writeHead(status,{'cache-control':'no-store'}).end();

async function serve(request,response) {
  if(request.headers.host!==host) return deny(response,421);
  if(!['GET','HEAD'].includes(request.method)) return deny(response,405);
  const url=new URL(request.url,origin);
  if(url.origin!==origin||url.username||url.password) return deny(response,403);
  const pathname=decodeURIComponent(url.pathname);
  if(pathname==='/') return response.writeHead(302,{'location':route,'cache-control':'no-store'}).end();
  if(pathname.startsWith('/api/')||pathname.startsWith('/account/')) {
    return response.writeHead(401,{'content-type':'application/json','cache-control':'no-store'})
      .end(JSON.stringify({error:{code:'LOCAL_PREVIEW_NO_SESSION'}}));
  }
  const file=pathname.slice(1);
  if(!known.has(file)) return deny(response,404);
  const diskPath=await realpath(resolve(root,file));
  if(!diskPath.startsWith(root+sep)) return deny(response,404);
  if(file==='version.json'){
    const version=JSON.parse(await readFile(diskPath,'utf8'));
    version.releaseCandidate={assetGeneration:generation};
    response.writeHead(200,{'content-type':'application/json','cache-control':'no-store'});
    return response.end(request.method==='HEAD'?undefined:JSON.stringify(version));
  }
  response.writeHead(200,{
    'content-type':staticMime(file),
    'cache-control':file==='service-worker.js'?'no-store':'public, max-age=0',
    'x-content-type-options':'nosniff',
    ...(engineeringPreview && isEngineeringPrototypeFrame(pathname) ?
      {'content-security-policy':ENGINEERING_PROTOTYPE_SANDBOX} : {}),
  });
  if(request.method==='HEAD') return response.end();
  const stream=createReadStream(diskPath);
  stream.on('error',()=>response.destroy());
  response.on('close',()=>stream.destroy());
  stream.pipe(response);
}

createServer((request,response)=>void serve(request,response).catch(()=>{
  if(response.headersSent) response.destroy();
  else deny(response,404);
})).listen(port,listenAddress,()=>console.log(origin+route));
