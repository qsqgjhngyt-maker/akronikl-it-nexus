export const ENGINEERING_PREVIEW_COURSE = 'is-architecture';
export const ENGINEERING_PREVIEW_TOPICS = Object.freeze([
  'is-architecture.system-context',
  'is-architecture.container-responsibilities',
  'is-architecture.adr-evidence',
]);

export function isEngineeringPreview(location = globalThis.location) {
  return Boolean(location &&
    ['http:', 'https:'].includes(location.protocol) &&
    ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname) &&
    new URLSearchParams(location.search).get('academyPreview') === 'engineering');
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
      const module = curriculum.modules?.find(item => item.id === 'is-architecture.m1');
      const ids = module?.topics?.map(topic => topic.id);
      if (curriculum.courseId !== ENGINEERING_PREVIEW_COURSE ||
        !ids || ids.join('|') !== ENGINEERING_PREVIEW_TOPICS.join('|')) throw Error('ENGINEERING_CURRICULUM_INVALID');
      return { ...curriculum, modules: [module] };
    }).catch(error => {
      curriculumRequest = undefined;
      throw error;
    });
  return curriculumRequest;
}
