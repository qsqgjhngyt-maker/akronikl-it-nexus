export function staticMime(file){
 const extension=file.slice(file.lastIndexOf('.')+1).toLowerCase();
 if(extension==='pdf')return 'application/pdf';
 if(extension==='pptx')return 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
 if(extension==='docx')return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
 if(extension==='zip')return 'application/zip';
 if(extension==='csv')return 'text/csv';
 return ({js:'text/javascript',mjs:'text/javascript',wasm:'application/wasm',css:'text/css',json:'application/json',webmanifest:'application/manifest+json',html:'text/html',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp',svg:'image/svg+xml',mp4:'video/mp4',webm:'video/webm',wav:'audio/wav',md:'text/markdown',txt:'text/plain',woff:'font/woff',woff2:'font/woff2',ttf:'font/ttf',pfb:'application/x-font-type1',icc:'application/vnd.iccprofile',bcmap:'application/octet-stream',bin:'application/octet-stream'})[extension]??(file.slice(file.lastIndexOf('/')+1).includes('.')?'application/octet-stream':'text/plain');
}
