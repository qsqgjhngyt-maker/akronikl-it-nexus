export const ENGINEERING_PREVIEW_COURSE = 'is-architecture';
export const DESIGN_METHODS_PREVIEW_COURSE = 'is-design-methods';
export const FOUNDATIONS_PREVIEW_COURSE = 'se-foundations';
export const TOOLS_PREVIEW_COURSE = 'se-tools';
export const GIT_PREVIEW_COURSE = 'git-collaboration';
export const engineeringPrototypeFile = locale => 'prototype/service-desk.' + locale + '.html';
export const isEngineeringPrototype = file => /^prototype\/service-desk\.(?:ru|en)\.html$/.test(file ?? '');
export const isEngineeringDocument = file =>
  /^m[1-6]\.(?:ru|en)-(?:template\.docx|example\.(?:docx|pdf)|(?:starter|sources)\.zip)$/.test(file ?? '') ||
  /^m3-(?:tz|srs)\.(?:ru|en)-(?:template\.docx|example\.(?:docx|pdf))$/.test(file ?? '') ||
  /^m2\.(?:ru|en)-(?:backlog|iteration|risks|traceability|changes)(?:-template)?\.csv$/.test(file ?? '') ||
  /^m3\.(?:ru|en)-(?:register|traceability|acceptance|checks|traceability-template|checks-template)\.csv$/.test(file ?? '') ||
  /^m4\.(?:ru|en)-(?:data-dictionary|constraints|crud|traceability)\.csv$/.test(file ?? '') ||
  /^m4\.(?:ru|en)-(?:plan|traceability|defects|review|checks|changes|debt|acceptance)(?:-template)?\.csv$/.test(file ?? '') ||
  /^m5\.(?:ru|en)-(?:traceability|tool-matrix|verification)\.csv$/.test(file ?? '') ||
  /^m5\.(?:ru|en)-measurements(?:-template)?\.csv$/.test(file ?? '') ||
  /^m5\.(?:ru|en)-(?:plan|acceptance|releases|compatibility|incident|limits|checks)(?:-template)?\.csv$/.test(file ?? '') ||
  /^m6\.(?:ru|en)-(?:traceability|verification|changes)\.csv$/.test(file ?? '') ||
  /^m6\.(?:ru|en)-(?:plan|traceability|verification|defects|changes|variants|acceptance)(?:-template)?\.csv$/.test(file ?? '') ||
  /^m[16]\.(?:ru|en)-starter\.sha256\.txt$/.test(file ?? '') ||
  /^m6\.(?:ru|en)-defense(?:-template\.pptx|\.pptx|\.pdf)$/.test(file ?? '');
const modulesFor = (courseId, units) => Object.freeze(units.map((slugs, index) => Object.freeze({
  id:courseId + '.m' + (index + 1), topics:Object.freeze(slugs.map(slug => courseId + '.' + slug)),
})));
export const ENGINEERING_PREVIEW_MODULES = modulesFor(ENGINEERING_PREVIEW_COURSE, [
  ['system-context', 'container-responsibilities', 'adr-evidence'],
  ['architectural-styles', 'component-boundaries', 'structure-verification'],
  ['interface-contracts', 'integration-retries', 'async-notifications'],
  ['data-relationships', 'request-lifecycle', 'atomic-updates'],
  ['quality-attributes', 'trust-boundaries', 'reliability-observability'],
  ['architecture-package', 'traceability-review', 'architecture-defense'],
]);
export const ENGINEERING_PREVIEW_TOPICS = Object.freeze(ENGINEERING_PREVIEW_MODULES.flatMap(module => module.topics));
const registry = new Map([
  [ENGINEERING_PREVIEW_COURSE, ENGINEERING_PREVIEW_MODULES],
  [DESIGN_METHODS_PREVIEW_COURSE, modulesFor(DESIGN_METHODS_PREVIEW_COURSE,
    [['domain-stakeholders', 'requirement-clarification', 'acceptance-traceability'],
     ['as-is-workflow', 'to-be-process', 'data-flow-models', 'user-scenarios'],
     ['technical-assignment', 'requirements-specification', 'quality-acceptance', 'requirements-change-control'],
     ['conceptual-data-model', 'logical-data-model', 'physical-data-model', 'data-model-verification'],
     ['requirements-ui', 'prototype-fidelity', 'design-toolkit', 'prototype-validation'],
     ['project-assembly', 'project-consistency', 'project-change', 'project-defense']])],
  [FOUNDATIONS_PREVIEW_COURSE, modulesFor(FOUNDATIONS_PREVIEW_COURSE,
    [['engineering-responsibility', 'product-lifecycle', 'development-models', 'choose-development-approach'],
     ['requirements-decomposition', 'estimates-priorities-risks', 'engineering-iteration', 'change-and-results'],
     ['srs-to-code', 'file-storage-transactions', 'replay-and-errors', 'first-working-increment'],
     ['quality-code-review', 'testing-strategy', 'defects-diagnosis-regression', 'technical-debt-readiness'],
     ['release-preparation', 'deployment-and-update', 'operations-and-diagnosis', 'recovery-and-rollback'],
     ['capstone-planning', 'capstone-implementation', 'capstone-quality-release', 'capstone-defense']])],
  [TOOLS_PREVIEW_COURSE, modulesFor(TOOLS_PREVIEW_COURSE,
    [['developer-tool-roles', 'local-workspace-and-versions', 'existing-project-launch', 'environment-diagnosis-and-passport'],
     ['terminal-first-commands', 'terminal-files-and-paths', 'terminal-streams-and-exits', 'terminal-automation'],
     ['ide-first-workspace', 'ide-code-navigation', 'ide-project-configuration', 'ide-change-and-verify'],
     ['runtime-sdk-and-compatibility', 'python-virtual-environments', 'python-packages-and-dependencies', 'reproducible-dependency-environments'],
     ['debugger-first-steps', 'python-error-diagnostics', 'python-performance-measurement', 'verified-performance-improvements'],
     ['reproducible-developer-workspace', 'deploy-existing-project', 'diagnose-and-restore-environment', 'handoff-developer-workspace']])],
  [GIT_PREVIEW_COURSE, modulesFor(GIT_PREVIEW_COURSE,
    [['why-version-control', 'setup-local-repository', 'worktree-index-commit', 'history-diff-ignore']])],
]);
export const ENGINEERING_PREVIEW_COURSES = Object.freeze([...registry.keys()]);
export const engineeringPreviewModules = courseId => registry.get(courseId);

// Маршруты выпуска доступны только в артефакте утверждённого поколения.
// Параметры URL пользователя не включают курсы на других сборках.
const releaseGeneration = '';
export const isEngineeringRelease = () => Boolean(releaseGeneration) &&
  new URL(import.meta.url).pathname === '/releases/' + releaseGeneration + '/core/engineering-preview-access.mjs';
export const engineeringEnabled = (location = globalThis.location) => isEngineeringRelease() || isEngineeringPreview(location);

export function isEngineeringPreview(location = globalThis.location) {
  return Boolean(location &&
    ['http:', 'https:'].includes(location.protocol) &&
    ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname) &&
    (new URLSearchParams(location.search).get('academyPreview') === 'engineering' ||
      new URLSearchParams(location.hash?.slice(1)).get('academyPreview') === 'engineering'));
}

export function engineeringPreviewHref(params) {
  const route = new URLSearchParams(params);
  if (isEngineeringRelease()) route.delete('academyPreview');
  else route.set('academyPreview', 'engineering');
  return '#' + route;
}

export function isEngineeringPreviewLesson(courseId, lessonId, location = globalThis.location) {
  return engineeringEnabled(location) && Boolean(registry.get(courseId)?.some(module => module.topics.includes(lessonId)));
}

const curriculumRequests = new Map();
export function loadEngineeringPreviewCurriculum(courseId = ENGINEERING_PREVIEW_COURSE) {
  const modules = registry.get(courseId);
  if (!engineeringEnabled() || !modules) return Promise.reject(Error('ENGINEERING_PREVIEW_REQUIRED'));
  if (!curriculumRequests.has(courseId)) curriculumRequests.set(courseId, fetch(new URL('../courses/' + courseId + '/curriculum.json', import.meta.url),
    { credentials: 'omit', redirect: 'error' })
    .then(response => {
      if (!response.ok) throw Error('ENGINEERING_CURRICULUM_UNAVAILABLE');
      return response.json();
    }).then(curriculum => {
      if (curriculum.courseId !== courseId || curriculum.modules?.length !== modules.length ||
        !modules.every(({id, topics}, index) => {
          const module = curriculum.modules[index];
          return module?.id === id && module.topics?.map(topic => topic.id).join('|') === topics.join('|');
        })) throw Error('ENGINEERING_CURRICULUM_INVALID');
      return curriculum;
    }).catch(error => {
      curriculumRequests.delete(courseId);
      throw error;
    }));
  return curriculumRequests.get(courseId);
}
