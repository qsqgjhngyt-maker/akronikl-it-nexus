import {completeExcerpt} from '../tutor/evidence.js';
import {lessonHelpRoute} from '../experience/lesson-help.js';
import {isEngineeringPreviewLesson} from '../../core/engineering-preview-access.mjs';

const COURSES = new Set(['cpp','c','onec','1c-enterprise','python']);
const LOCALES = new Set(['ru','en']);
const INTENTS = new Set(['simplify','diagnostic','similar','practiceHint','repeat','next','reading','video']);
const STAGES = new Set(['explanation','selfcheck','practice']);
const IDENTIFIER = /^[a-z0-9.-]{3,100}$/u;
const REVISION = /^[a-zA-Z0-9._-]{1,120}$/u;

function validLessonId(courseId, lessonId) {
  return typeof lessonId === 'string' && lessonId.startsWith(courseId+'.') && IDENTIFIER.test(lessonId);
}
function lessonHash(courseId,lessonId,locale,stage='explanation',anchor) {
  const params = new URLSearchParams({course:courseId,lesson:lessonId,stage,locale});
  if (anchor && /^[a-z0-9-]{1,100}$/u.test(anchor) && stage==='explanation' && courseId!=='c') params.set('at',anchor);
  return '#'+params.toString();
}
function source({label,courseId,lessonId,locale,revision,fragment,sourcePath,stage,anchor,text}) {
  return {
    title:label,label,courseId,lessonId,locale,revision,contentVersion:revision,fragment,sourcePath,text,
    sectionId:stage==='explanation'?'overview':stage,hash:lessonHash(courseId,lessonId,locale,stage,anchor)
  };
}
function reply(text,sources=[],next) {
  return {text,sources,...(next?{next}:{})};
}
function excerpt(value,limit) {
  if (typeof value !== 'string' || !value.trim()) return '';
  return completeExcerpt(value.trim(),limit).text;
}

async function canonicalLesson(context,signal,loadLesson) {
  const {course,lesson,locale}=context;
  const filename=lesson+'.'+locale+'.json';
  let sourcePath='courses/'+course+'/lessons/'+filename, revision, record;
  signal?.throwIfAborted();
  if (!['c','python'].includes(course)) {
    const [{CLARITY_COURSES},{clarityContentRevision}] = await Promise.all([
      import('../../core/clarity-course-registry.mjs'),import('../../core/cpp-clarity-r3-state.mjs')
    ]);
    signal?.throwIfAborted();
    const authority=Object.hasOwn(CLARITY_COURSES,lesson)?CLARITY_COURSES[lesson]:null;
    if (!authority || authority.courseId!==course) return null;
    sourcePath='courses/'+(authority.pilot?'cpp-clarity-r3':'clarity')+'/lessons/'+filename;
    revision=clarityContentRevision(lesson);
    if (!loadLesson) {
      const {clarityResource}=await import('../../core/cpp-clarity-r3-renderer.mjs');
      signal?.throwIfAborted();
      record=await clarityResource('lessons/'+filename);
    }
  } else if (!loadLesson) {
    const response=await fetch(new URL('../../'+sourcePath,import.meta.url),{credentials:'omit',redirect:'error',signal});
    if (!response.ok) return null;
    record=await response.json();
  }
  if (loadLesson) record=await loadLesson(context,{sourcePath,signal});
  signal?.throwIfAborted();
  if (record?.id!==lesson || record.courseId!==course || record.locale!==locale ||
      typeof record.title!=='string' || !Array.isArray(record.sections)) return null;
  if (REVISION.test(record.contentRevision ?? '')) revision=record.contentRevision;
  if (!revision || !REVISION.test(revision)) return null;
  return {record,revision,sourcePath};
}

function sectionQuote(section) {
  if (typeof section?.id!=='string' || !/^[a-z0-9-]{1,100}$/u.test(section.id) || !Array.isArray(section.paragraphs)) return null;
  const index=section.paragraphs.findIndex(value=>typeof value==='string'&&value.trim());
  return index<0?null:{value:section.paragraphs[index],fragment:'sections.'+section.id+'.paragraphs['+index+']',anchor:section.id,stage:'explanation'};
}

function lessonFragments(record,stage,intent) {
  const teaching=record.teaching, practice=record.practice;
  const pythonPractice=record.courseId==='python'?record.practices?.[0]:null;
  const recall=stage==='selfcheck' && Array.isArray(record.selfcheck)?record.selfcheck[0]?.recall:
    practice?.returnAnchor??pythonPractice?.returnAnchor;
  const section=record.sections.find(row=>row?.id===recall)
    ?? record.sections.find(row=>row?.id==='idea'||row?.id==='orientation') ?? record.sections[0];
  const base=sectionQuote(section);
  const field=(value,fragment,stage='practice')=>({value,fragment,stage});
  if (intent==='simplify') return [
    field(teaching?.syntax?.explanation,'teaching.syntax.explanation','explanation'),base,field(record.goal,'goal','explanation')
  ];
  if (intent==='diagnostic') return [
    field(teaching?.practice?.diagnosis,'teaching.practice.diagnosis'),
    field(practice?.passport?.errors,'practice.passport.errors'),
    pythonPractice?field(record.terms?.[0]?.mistake,'terms[0].mistake','explanation'):null,
    sectionQuote(record.sections.find(row=>row?.id==='diagnostics')),base
  ];
  if (intent==='practiceHint') return [
    field(practice?.hint,'practice.hint'),
    pythonPractice?field(pythonPractice.hints?.[0],'practices[0].hints[0]'):null,
    field(teaching?.practice?.strategy,'teaching.practice.strategy'),base
  ];
  const independent=Array.isArray(practice?.exercises)?practice.exercises.findIndex(row=>
    typeof row?.task==='string'&&row.task.trim()&&row.task!==practice?.task):-1;
  const worked=record.sections.find(row=>row?.id==='example'||row?.id==='example-1'||row?.id==='variation');
  return [
    field(teaching?.apply?.prompt,'teaching.apply.prompt','explanation'),
    pythonPractice?sectionQuote(record.sections.find(row=>row?.id==='transfer')):null,
    independent>=0?field(practice.exercises[independent].task,'practice.exercises['+independent+'].task'):null,
    sectionQuote(worked),base,
    field(record.goal,'goal','explanation')
  ];
}

function helpText(intent,quote,mode,stage,en) {
  const t=(ru,english)=>en?english:ru;
  if (intent==='diagnostic') return [
    t('Возможная причина по материалу урока. Чтобы подтвердить её для своей программы, проверьте, на каком шаге результат разошёлся с ожиданием.',
      'Possible cause based on this lesson. To confirm it for your program, find the first step where the result differs from what you expected.'),
    quote,
    t('Сверьте это условие с одним входом или действием. Если расхождение сохраняется, запишите ожидаемый и фактический результат.',
      'Check that condition with one input or action. If the results still differ, note the expected and observed result.')
  ].join('\n\n');
  if (intent==='practiceHint') return [
    t('Начните с одной проверки.','Start with one check.'),quote,
    t('Предскажите результат, попробуйте этот шаг и сравните с наблюдением.',
      'Predict the result, try that step, then compare with what you observe.')
  ].join('\n\n');
  if (intent==='similar') return [
    t('Возьмите похожую ситуацию из материала урока.','Use this related situation from the lesson.'),quote,
    t('Затем измените одно значение или действие и проверьте свой прогноз.',
      'Then change one value or action and test your prediction.')
  ].join('\n\n');
  if (mode==='concise') return quote;
  if (mode==='step-by-step') return [
    t('1. Прочитайте правило.','1. Read the rule.'),quote,
    t('2. Найдите значение или действие, которое меняет результат. 3. Проверьте свой прогноз на одном случае.',
      '2. Identify the value or action that changes the result. 3. Test your prediction with one case.')
  ].join('\n\n');
  if (mode==='simple') return quote+'\n\n'+t('Как бы вы сказали это одним предложением?','How would you put that in one sentence?');
  return quote+'\n\n'+(stage==='practice'
    ? t('Примените правило к одному входу или действию из задания.','Apply that rule to one input or action from the assignment.')
    : t('Попробуйте предсказать один результат по этому правилу.','Try using that rule to predict one result.'));
}

function recommendation({intent,courseId,lessonId,locale,graph,profile,reference,en}) {
  const t=(ru,english)=>en?english:ru;
  if (graph?.courseId!==courseId || graph.locale!==locale || !Array.isArray(graph.topics) ||
      !REVISION.test(graph.revision ?? '')) return null;
  const available=graph.topics.filter(topic=>validLessonId(courseId,topic?.id)&&typeof topic.title==='string');
  const ids=new Map(available.map(topic=>[topic.id,topic]));
  const topics=reference?reference.topics.map(([id])=>ids.get(id)).filter(Boolean):available;
  const byId=new Map(topics.map(topic=>[topic.id,topic]));
  const current=byId.get(lessonId);
  if (lessonId && !current) return null;
  const statuses=new Map(profile?.courseId===courseId && profile.revision===graph.revision && Array.isArray(profile.topics)
    ? profile.topics.filter(row=>byId.has(row?.id)).map(row=>[row.id,row.status]) : []);
  const pre=topic=>(Array.isArray(topic?.prerequisites)?topic.prerequisites:[]).map(id=>byId.get(id)).filter(Boolean);
  let target,why,stage='explanation';
  if (intent==='repeat') {
    const prior=pre(current);
    target=prior.find(topic=>statuses.get(topic.id)==='review')
      ?? (statuses.get(current?.id)==='review'?current:null)
      ?? prior.find(topic=>statuses.get(topic.id)!=='mastered')
      ?? current ?? topics.find(topic=>statuses.get(topic.id)==='review');
    if (!target) return null;
    why=statuses.get(target.id)==='review'
      ? t('Свидетельство относится к предыдущей редакции. Сверьте правило с текущим материалом.',
        'The available evidence is from a previous revision. Check the rule against the current material.')
      : target!==current
        ? t('Эта тема указана как предварительная в программе курса.','The curriculum lists this topic as a prerequisite.')
        : t('Начните с правила текущего урока и проверьте его на одном случае.','Start with the current lesson’s rule and check it with one case.');
  } else {
    const following=current?topics[topics.indexOf(current)+1]:topics[0];
    if (!following) return reply(isEngineeringPreviewLesson(courseId,lessonId)
      ? t('Это последняя тема курса в локальной Академии. Можно вернуться к предыдущей теме или повторить текущую.',
        'This is the last topic in the course in the local Academy. You can revisit the previous or current topic.')
      : t('Вы дошли до последней темы программы. Для повторения можно выбрать правило текущего урока.',
        'You are at the last topic in this course. You can revisit the current lesson’s rule.'));
    const prerequisites=pre(following);
    const revisionReview=prerequisites.find(topic=>statuses.get(topic.id)==='review');
    const pending=prerequisites.find(topic=>statuses.get(topic.id)==='studied');
    const practised=statuses.get(current?.id)==='practised'||prerequisites.some(topic=>statuses.get(topic.id)==='practised');
    target=revisionReview??pending??following;
    if (revisionReview) {
      why=t('Перед следующей темой полезно сверить правило предварительного урока с актуальной редакцией.',
        'Before the next topic, review the current edition of its prerequisite.');
    } else if (pending) {
      stage='practice';
      why=t('Перед следующей темой попробуйте практику по предварительному уроку.',
        'Try the prerequisite lesson’s practice before moving to the next topic.');
    } else if (practised) {
      why=t('Проверенная попытка есть. Можно перейти к следующей теме по программе и сверить понимание на новом задании.',
        'A checked attempt is available. Continue with the next topic in the curriculum and check your understanding on a new task.');
    } else {
      why=t('Это следующая тема по программе курса. Готовность к ней определяется по вашей работе.',
        'This is the next topic in the curriculum. Your work provides evidence of readiness.');
    }
  }
  const label=excerpt(target.title,230);
  if (!label) return null;
  const engineering=isEngineeringPreviewLesson(courseId,target.id);
  const item=source({label,courseId,lessonId:target.id,locale,revision:engineering?target.revision:graph.revision,
    fragment:engineering?'L1':'topic:'+target.id,
    sourcePath:engineering?target.sourcePath:reference?'core/reference-course-routes.mjs':'courses/'+courseId+'/curriculum.json',stage});
  return reply(label+'\n\n'+why,[item],{label,hash:item.hash});
}

export async function answerBrain({intent,courseId,lessonId,stage='explanation',locale='ru',
  courseLocale=locale,graph,profile,reference,preferences,diagnostic,signal,loadLesson}={}) {
  if (!INTENTS.has(intent)) return null;
  signal?.throwIfAborted();
  const en=locale==='en', t=(ru,english)=>en?english:ru;
  const unavailable=()=>reply(t('Нужен открытый урок с доступными материалами. Откройте его, чтобы получить подсказку по теме.',
    'Open a lesson with available materials to get help grounded in that topic.'));
  const engineering=isEngineeringPreviewLesson(courseId,lessonId);
  if (!(COURSES.has(courseId)||engineering) || !LOCALES.has(locale) || !LOCALES.has(courseLocale) || !STAGES.has(stage)) return unavailable();
  let preview, loadPreview;
  if (engineering) {
    const {loadEngineeringBrainLesson}=await import('./engineering-preview.mjs');
    loadPreview=topic=>loadEngineeringBrainLesson({course:courseId,lesson:topic,locale:courseLocale},{signal}).catch(error=>{
      if (signal?.aborted) throw error;
      return null;
    });
    preview=await loadPreview(lessonId);
    if (!preview) return unavailable();
  }
  if (intent==='repeat' || intent==='next') {
    const result=recommendation({intent,courseId,lessonId,locale:courseLocale,graph,profile,reference,en});
    const target=result?.sources[0];
    if (engineering && target) {
      const targetArticle=target.lessonId===lessonId?preview:await loadPreview(target.lessonId);
      if (targetArticle?.record.title!==target.label) return unavailable();
    }
    return result ?? unavailable();
  }
  const context=lessonHelpRoute({courseId,lessonId,stage},courseLocale);
  if (!context) return unavailable();
  if (intent==='reading'||intent==='video') {
    const {checkedAcademyResources}=await import('../../core/academy-lesson-library.mjs');
    signal?.throwIfAborted();
    const materials=await checkedAcademyResources({courseId,topicId:lessonId,kind:intent,locale:courseLocale}).catch(()=>[]);
    signal?.throwIfAborted();
    return {...reply(materials.length?
      t('Для этого урока есть материалы в библиотеке.','These resources are available in the lesson library.') :
      t('Для этой темы пока нет проверенной рекомендации.','A verified recommendation is not available for this topic yet.')),
      materials};
  }
  let article;
  try {
    article=preview??await canonicalLesson(context,signal,loadLesson);
  } catch(error) {
    if (signal?.aborted) throw error;
    return unavailable();
  }
  if (!article) return unavailable();
  const mode=preferences?.explanation;
  const limit=mode==='concise'?290:510;
  for (const field of lessonFragments(article.record,stage,intent)) {
    if (!field) continue;
    const quote=excerpt(field.value,limit);
    if (!quote) continue;
    const provenance=engineering?article.record.sourceFragments[field.fragment]:null;
    const evidence=source({label:article.record.title,courseId,lessonId,locale:courseLocale,revision:article.revision,
      fragment:provenance?.fragment??field.fragment,sourcePath:article.sourcePath,
      stage:provenance?.stage??field.stage,anchor:engineering?undefined:field.anchor,text:quote});
    const pythonDiagnostic = courseId==='python'&&intent==='diagnostic'&&
      ['SyntaxError','IndentationError','NameError','TypeError','ValueError','EOFError','ZeroDivisionError',
        'IndexError','KeyError','UnboundLocalError'].includes(diagnostic);
    const lead = pythonDiagnostic ? t('При запуске Python сообщил ', 'The Python run reported ') + diagnostic + '.\n\n' :
      engineering ? t('Разбираем учебную модель мастерской. Реальное исполнение заявки проверяется отдельно.',
        'This explains the workshop teaching model. The live request workflow requires separate verification.') + '\n\n' : '';
    return reply(lead+helpText(intent,quote,mode,stage,en),[evidence]);
  }
  return unavailable();
}
