// Авторские JSON — источник; маршруты и прежние ID сохраняются.
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { REFERENCE_IDS } from '../core/reference-course-routes.mjs';
import { CLARITY_COURSES } from '../core/clarity-course-registry.mjs';

export async function buildReferenceCourses(repo = fileURLToPath(new URL('../', import.meta.url)), { check = false } = {}) {
  const changed = [];
  let count = 0;
  for (const [id, course] of Object.entries(CLARITY_COURSES)) {
    for (const locale of ['ru', 'en']) {
      const edition = `${id}.${locale}.json`;
      const source = path.join('courses', 'reference', 'authoring', edition);
      const bytes = await readFile(path.join(repo, source));
      const lesson = JSON.parse(bytes.toString('utf8'));
      const validFormat = REFERENCE_IDS.includes(id) ? lesson.referenceEdition : lesson.lessonFormat === 'guided-v2';
      if (lesson.id !== id || lesson.locale !== locale || !validFormat || !lesson.contentRevision) {
        throw new Error('REFERENCE_LESSON_INVALID: ' + source);
      }
      const folder = course.pilot ? 'cpp-clarity-r3' : 'clarity';
      const target = path.join('courses', folder, 'lessons', edition);
      if (check) {
        const active = await readFile(path.join(repo, target));
        if (!active.equals(bytes)) changed.push(target);
      } else {
        await writeFile(path.join(repo, target), bytes);
      }
      count++;
    }
  }
  if (changed.length > 0) {
    throw new Error('REFERENCE_LESSON_DRIFT (' + changed.length + '):\n' + changed.join('\n'));
  }
  return count;
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  const args = process.argv.slice(2);
  const check = args.length === 1 && args[0] === '--check';
  if (args.length && !check) throw new Error('Использование: build-reference-courses.mjs [--check]');
  const count = await buildReferenceCourses(undefined, { check });
  console.log(check ? `Согласованы ${count} редакций.` : `Подготовлены ${count} редакций без публикации.`);
}
