import {createPythonRuntime} from '../../core/python-runtime.mjs';
import {runtimeResult} from '../provider-contract.js';

export const pythonRuntimeProvider=Object.freeze({
  id:'python-browser',label:'Python 3.12',tier:'wasm',languages:['python'],
  available:()=>Boolean(globalThis.Worker&&globalThis.crypto?.subtle),
  inspect(request) {
    const paths=Object.keys(request.files??{}).filter(path=>path.endsWith('.py'));
    return paths.length>1
      ? {support:'unsupported',reasons:['python-single-file-only']}
      : {support:'guaranteed',features:['python','stdin','stdout','stderr']};
  },
  async run(request) {
    const runtime=createPythonRuntime(),start=performance.now();
    try {
      const result=await runtime.run({source:request.source,stdin:request.stdin});
      if (result.status!=='success') throw Object.assign(Error(result.stderr||result.status),{
        code:'PYTHON_'+result.status.toUpperCase().replaceAll('-','_'),
        anxRuntimeOutput:result.stderr,anxPhase:'run',
      });
      return runtimeResult('python-browser',{...result,elapsedMs:Math.round(performance.now()-start)});
    } finally {
      runtime.dispose();
    }
  },
});
