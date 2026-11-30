import {verifiedAccount} from './account-storage.js';

const outcomes = new Map([
  ['stage-open', []],
  ['selfcheck', ['correct', 'incorrect', 'pass', 'fail']],
  ['practice-run', ['pass', 'fail', 'compile-error', 'runtime-error', 'self-reported']],
  ['completion', ['studied']],
  ['hint', []],
]);

export function emitLearningActivity({courseId, lessonId, stage, locale, kind, outcome, helpLevel} = {}) {
  const target = globalThis.window;
  if (typeof target?.CustomEvent !== 'function' || !verifiedAccount()) return;
  if (typeof courseId !== 'string' || !/^[a-z0-9-]{1,32}$/.test(courseId) ||
      typeof lessonId !== 'string' || !lessonId.startsWith(courseId + '.') ||
      !/^[a-z0-9.-]{3,100}$/.test(lessonId) ||
      !['explanation', 'selfcheck', 'practice'].includes(stage) || !['ru', 'en'].includes(locale)) return;
  const allowed = outcomes.get(kind);
  if (!allowed || (allowed.length ? !allowed.includes(outcome) : outcome !== undefined)) return;
  if (kind === 'hint' ? ![1, 2, 3].includes(helpLevel) : helpLevel !== undefined) return;

  const detail = {courseId, lessonId, stage, locale, kind};
  if (outcome !== undefined) detail.outcome = outcome;
  if (helpLevel !== undefined) detail.helpLevel = helpLevel;
  target.dispatchEvent(new target.CustomEvent('nexus:learning-activity', {detail:Object.freeze(detail)}));
}
