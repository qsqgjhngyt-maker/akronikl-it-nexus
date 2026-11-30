import{validateProjectWorkspace}from'./project-transfer.js';
import{createProjectBuildPlan}from'./project-build.js';
import{zipTextFiles}from'../core/zip-text-files.mjs';
const cmakeArg=s=>{if(/[;$]/.test(s))throw Error('PORTABLE_CMAKE_PATH_UNSUPPORTED');let n='=';while(s.includes(']'+n+']'))n+='=';return'['+n+'['+s+']'+n+']'};
export function portableSourceFiles(project){
 const workspace=validateProjectWorkspace(project.workspace),files=Object.fromEntries(workspace.files.map(f=>[f.path,f.content]));
 if(!Object.hasOwn(files,'CMakeLists.txt')){const plan=createProjectBuildPlan({...project,workspace},'run');if(!plan.translationUnits.length)throw Error('PORTABLE_NO_SOURCES');files['CMakeLists.txt']='cmake_minimum_required(VERSION 3.16)\nproject(NexusProject LANGUAGES CXX)\nset(CMAKE_CXX_STANDARD 20)\nset(CMAKE_CXX_STANDARD_REQUIRED ON)\nadd_executable(program\n'+plan.translationUnits.map(x=>' '+cmakeArg(x)).join('\n')+'\n)\n'+(plan.includeRoots.length?'target_include_directories(program PRIVATE '+plan.includeRoots.map(cmakeArg).join(' ')+')\n':'');}
 if(!Object.hasOwn(files,'README.md'))files['README.md']='# C++20 project\n\nAdditional external build:\n\n    cmake -S . -B build\n    cmake --build build\n\nNexus account/session is not required. Source files are preserved.\n';
 return files;
}
export function portableProjectArchive(project){
 return zipTextFiles(portableSourceFiles(project));
}
export function downloadPortableProject(project){const bytes=portableProjectArchive(project),url=URL.createObjectURL(new Blob([bytes],{type:'application/zip'})),a=document.createElement('a');a.href=url;a.download=(String(project.title||'project').replace(/[^\p{L}\p{N}._-]+/gu,'-').slice(0,80)||'project')+'.zip';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return bytes;}
