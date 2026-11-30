import fs from 'node:fs';
import {codeStudioMarkup,MULTI_FILE_CPP_DEMO} from '../sandbox/code-studio.js';
import {createCodeWorkspace} from '../sandbox/code-workspace.js';
import {normalizeRuntimeRequest,runtimeProjectFileCount} from '../sandbox/provider-contract.js';
import {browserRuntimeProvider} from '../sandbox/providers/browser-runtime.js';
import {wasmRuntimeProvider} from '../sandbox/providers/wasm-runtime.js';
import {parseRuntimeError} from '../sandbox/diagnostics.js';

const assert=(value,message)=>{if(!value)throw new Error(message)};

const workspace=createCodeWorkspace({languageId:'cpp',entryFile:'main.cpp',files:MULTI_FILE_CPP_DEMO,activeFile:'Printer.cpp'});
assert(workspace.listFiles().length===4,'Demo workspace must contain 4 files');
assert(workspace.activeFile==='Printer.cpp','Workspace active file restore failed');
const request=normalizeRuntimeRequest(workspace.runtimeRequest(''));
assert(request.entryFile==='main.cpp','Runtime request entryFile mismatch');
assert(runtimeProjectFileCount(request)===4,'Runtime request did not preserve 4 project files');
assert(request.files['Printer.cpp'].includes('Printer::name'),'Printer.cpp missing from runtime file map');

const browser=browserRuntimeProvider.inspect(request);
assert(browser.support==='unsupported','Browser Runtime must not accept multi-file projects');
assert(browser.reasons.includes('multi-file-not-supported'),'Browser Runtime multi-file reason missing');
const wasm=wasmRuntimeProvider.inspect(request);
assert(wasm.support==='guaranteed','WASM Runtime must guarantee basic multi-file build routing');
assert(wasm.reasons.includes('multi-file-wasm-required'),'WASM Runtime multi-file reason missing');

const markup=codeStudioMarkup({files:MULTI_FILE_CPP_DEMO,activeFile:'Printer.cpp',entryFile:'main.cpp',locale:'ru',languageId:'cpp'});
for(const token of ['id="codeFileTree"','id="codeFileTreeList"','id="codeFileTabs"','id="codeAddFile"','id="codeLoadDemo"','data-studio-files','aria-controls="codeFileTree"'])assert(markup.includes(token),`Multi-file markup missing ${token}`);
assert(markup.includes('aria-label="Загрузить C++ демо из 4 файлов"'),'Multi-file demo action must describe its four-file workspace');
assert(markup.includes('std::string Printer::name'),'Active file content was not rendered');

const files=Object.fromEntries(MULTI_FILE_CPP_DEMO.map(file=>[file.path,file.content]));
const error=new Error('compile failed');
error.anxCompilerOutput='Printer.cpp:4:12: error: expected expression';
const diag=parseRuntimeError(error,files['main.cpp'],{locale:'ru',files,entryFile:'main.cpp',activeFile:'main.cpp'});
assert(diag.file==='Printer.cpp',`Compiler diagnostic file mismatch: ${diag.file}`);
assert(diag.line===4&&diag.column===12,'Compiler diagnostic coordinates mismatch');
assert(diag.snippet.includes('return "Printer"'),'Compiler diagnostic snippet must come from Printer.cpp');

const worker=fs.readFileSync(new URL('../sandbox/workers/wasm-runtime-worker.js',import.meta.url),'utf8');
for(const token of ['collectTranslationUnits','...translationUnits','translationUnits:compiled.translationUnits'])assert(worker.includes(token),`WASM Worker multi-file marker missing: ${token}`);
const studio=fs.readFileSync(new URL('../sandbox/code-studio.js',import.meta.url),'utf8');
for(const token of ['workspace.addFile','workspace.renameFile','workspace.removeFile','runtimeRequest:stdin=>workspace.runtimeRequest'])assert(studio.includes(token),`Code Studio multi-file capability missing: ${token}`);
for(const token of ['code-file-tree','code-file-tab'])assert(markup.includes(token),`Code Studio multi-file markup missing: ${token}`);
const views=fs.readFileSync(new URL('../core/learning-views.js',import.meta.url),'utf8');
const session=fs.readFileSync(new URL('../core/cpp-clarity-r3-session.mjs',import.meta.url),'utf8');
for(const token of ['savedWorkspace','workspaceFiles'])assert(views.includes(token),`Lesson draft rendering missing: ${token}`);
for(const token of ['onWorkspaceChange','studio.setWorkspace'])assert(session.includes(token),`Lesson draft integration missing: ${token}`);

console.log('MULTI_FILE_CODE_STUDIO_PASS',workspace.listFiles().map(x=>x.path).join(','));
