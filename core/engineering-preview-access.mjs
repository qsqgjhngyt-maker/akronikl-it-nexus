export const ENGINEERING_PREVIEW_COURSE = 'is-architecture';
export const ENGINEERING_PREVIEW_MODULES = Object.freeze([
  ['system-context', 'container-responsibilities', 'adr-evidence'],
  ['architectural-styles', 'component-boundaries', 'structure-verification'],
  ['interface-contracts', 'integration-retries', 'async-notifications'],
  ['data-relationships', 'request-lifecycle', 'atomic-updates'],
  ['quality-attributes', 'trust-boundaries', 'reliability-observability'],
  ['architecture-package', 'traceability-review', 'architecture-defense'],
].map((slugs, index) => Object.freeze({
  id:ENGINEERING_PREVIEW_COURSE + '.m' + (index + 1),
  topics:Object.freeze(slugs.map(slug => ENGINEERING_PREVIEW_COURSE + '.' + slug)),
})));
export const ENGINEERING_PREVIEW_TOPICS = Object.freeze(ENGINEERING_PREVIEW_MODULES.flatMap(module => module.topics));

export function isEngineeringPreview(location = globalThis.location) {
  return Boolean(location &&
    ['http:', 'https:'].includes(location.protocol) &&
    ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname) &&
    (new URLSearchParams(location.search).get('academyPreview') === 'engineering' ||
      new URLSearchParams(location.hash?.slice(1)).get('academyPreview') === 'engineering'));
}

export function engineeringPreviewHref(params) {
  const route = new URLSearchParams(params);
  route.set('academyPreview', 'engineering');
  return '#' + route;
}

export function isEngineeringPreviewLesson(courseId, lessonId, location = globalThis.location) {
  return isEngineeringPreview(location) && courseId === ENGINEERING_PREVIEW_COURSE &&
    ENGINEERING_PREVIEW_TOPICS.includes(lessonId);
}

let curriculumRequest;
export function loadEngineeringPreviewCurriculum() {
  if (!isEngineeringPreview()) return Promise.reject(Error('ENGINEERING_PREVIEW_REQUIRED'));
  curriculumRequest ??= fetch(new URL('../courses/is-architecture/curriculum.json', import.meta.url),
    { credentials: 'omit', redirect: 'error' })
    .then(response => {
      if (!response.ok) throw Error('ENGINEERING_CURRICULUM_UNAVAILABLE');
      return response.json();
    }).then(curriculum => {
      if (curriculum.courseId !== ENGINEERING_PREVIEW_COURSE ||
        curriculum.modules?.length !== ENGINEERING_PREVIEW_MODULES.length ||
        !ENGINEERING_PREVIEW_MODULES.every(({id, topics}, index) => {
          const module = curriculum.modules[index];
          return module?.id === id && module.topics?.map(topic => topic.id).join('|') === topics.join('|');
        })) throw Error('ENGINEERING_CURRICULUM_INVALID');
      return curriculum;
    }).catch(error => {
      curriculumRequest = undefined;
      throw error;
    });
  return curriculumRequest;
}
