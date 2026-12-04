export const ENGINEERING_PROTOTYPE_SANDBOX = 'sandbox allow-scripts allow-forms';

const prototypePath = /^\/releases\/ui1a-engineering-preview-[a-z0-9-]+\/courses\/is-design-methods\/preview\/prototype\/service-desk\.(?:ru|en)\.html$/u;
export const isEngineeringPrototypeFrame = path => prototypePath.test(path);
