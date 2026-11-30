const generationPath=/^(?:\/akronikl-it-nexus)?\/releases\/(ui1a-[a-z0-9-]+)\/(?:((?:ui1a-p4q-python-foundation)-[a-f0-9]{12})\/)?/u;

export function publicGeneration(pathname) {
  const match=generationPath.exec(pathname);
  return match ? {generation:match[2]??match[1],prefix:match[0]} : null;
}

export function isGenerationFile(pathname,file) {
  const generation=publicGeneration(pathname);
  return generation!==null&&pathname===generation.prefix+file;
}
