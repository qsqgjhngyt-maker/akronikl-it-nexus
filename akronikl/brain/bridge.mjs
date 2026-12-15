import {lessonHelpRoute} from '../experience/lesson-help.js';
import {referenceRouteFor} from '../../core/reference-course-routes.mjs';
import {FOUNDATIONS_PREVIEW_COURSE,engineeringPreviewHref,isEngineeringRelease,engineeringEnabled,isEngineeringPreviewLesson} from '../../core/engineering-preview-access.mjs';

const COURSES=new Set(['cpp','c','onec','1c-enterprise','python']);
const STAGES=new Set(['explanation','selfcheck','practice']);
const ROUTE_KEYS=new Set(['course','lesson','locale','stage','section','focus','at']);
const sectionId=value=>typeof value==='string'&&/^[a-z0-9-]{1,100}$/.test(value);
const lessonId=(course,value)=>typeof value==='string'&&value.startsWith(course+'.')&&/^[a-z0-9.-]{3,100}$/.test(value);
const copyId=value=>typeof value==='string'&&/^[a-z0-9_.-]{1,160}$/i.test(value);

export function brainRoute(route,courseLocale) {
  const lesson=lessonHelpRoute(route,courseLocale);
  if (lesson) return {...lesson,
    reference:route.learningRoute==='reference-start'?referenceRouteFor(lesson.lesson):null,
    copy:!isEngineeringPreviewLesson(lesson.course,lesson.lesson)&&copyId(route.copy)?route.copy:null};
  const course=route?.courseId??route?.course;
  const topic=route?.lessonId??route?.lesson;
  if (course===FOUNDATIONS_PREVIEW_COURSE&&route?.tab==='prepare'&&!topic&&
      ['ru','en'].includes(courseLocale)&&engineeringEnabled()) {
    return {course,lesson:null,locale:courseLocale,stage:'practice',preparation:true};
  }
  return COURSES.has(course)&&!topic&&['ru','en'].includes(courseLocale)
    ? {course,lesson:null,locale:courseLocale,stage:'explanation'} : null;
}

export function brainLessonHash(target) {
  const {courseId,topicId,locale,stage,section,focus,at,reference,copy}=target||{};
  const engineering=isEngineeringPreviewLesson(courseId,topicId);
  if (!(COURSES.has(courseId)||engineering)||!lessonId(courseId,topicId)||!['ru','en'].includes(locale)
      || !STAGES.has(stage)||[section,focus,at].some(value=>value!=null&&!sectionId(value))) return null;
  const params=new URLSearchParams({course:courseId,lesson:topicId,stage,locale});
  if (reference===true&&referenceRouteFor(topicId)?.course===courseId) params.set('learningRoute','reference-start');
  if (section) params.set('section',section);
  if (focus) params.set('focus',focus);
  if (at) params.set('at',at);
  if (engineering) {
    if(!isEngineeringRelease())params.delete('locale');
    return engineeringPreviewHref(params);
  }
  if (copyId(copy)) params.set('copy',copy);
  return '#'+params;
}

function targetFor(hash,route,graph) {
  if (!graph||typeof hash!=='string'||hash.length>420||!hash.startsWith('#')) return null;
  const params=new URLSearchParams(hash.slice(1)), keys=[...params.keys()];
  if (keys.some(key=>!ROUTE_KEYS.has(key))||keys.length!==new Set(keys).size) return null;
  const courseId=params.get('course'),topicId=params.get('lesson'),locale=params.get('locale')??route.locale;
  if (courseId!==route.course||locale!==route.locale||!graph.topics.some(topic=>topic.id===topicId)) return null;
  const target={kind:'brain-lesson',courseId,topicId,locale,stage:params.get('stage')??'explanation',
    reference:route.reference===referenceRouteFor(topicId)&&!!route.reference,
    copy:topicId===route.lesson?route.copy:null,
    section:params.get('section'),focus:params.get('focus'),at:params.get('at')};
  return brainLessonHash(target)?target:null;
}

export function createBrainSession({readRoute,readCourseLocale,readIdentity,readPythonDiagnostic,isCurrent,memory}) {
  async function answer(intent,{locale,allowProgress,signal}) {
    const contentLocale=readCourseLocale(),route=brainRoute(readRoute(),contentLocale),identity=readIdentity();
    if(!route||!isCurrent()) return null;
    if(route.preparation) {
      const {beginnerSetupHelp} = await import('./engineering-beginner-help.mjs');
      signal?.throwIfAborted();
      const current = brainRoute(readRoute(),readCourseLocale());
      if(!isCurrent()||readIdentity()!==identity||!current?.preparation||current.locale!==route.locale) return null;
      return beginnerSetupHelp(intent,locale);
    }
    const engineering=isEngineeringPreviewLesson(route.course,route.lesson);
    const first=engineering?null:memory?.snapshot();
    const consent=first?.available===true&&first.enabled===true;
    const useProgress=consent&&first.useProgress===true&&allowProgress===true;
    const preference=consent?first.explanation:'balanced';
    const goal=consent&&['next','repeat'].includes(intent)?first.goals[0]?.text:null;
    const diagnostic=route.course==='python'&&intent==='diagnostic'?readPythonDiagnostic?.():null;
    const same=()=>{
      signal?.throwIfAborted();
      const now=brainRoute(readRoute(),readCourseLocale());
      if (!isCurrent()||readIdentity()!==identity||!now||now.course!==route.course||
          now.lesson!==route.lesson||now.stage!==route.stage||now.locale!==route.locale||
          now.copy!==route.copy||now.reference!==route.reference||
          diagnostic&&readPythonDiagnostic?.()!==diagnostic) throw Error('BRAIN_CONTEXT_CHANGED');
      if (consent) {
        const current=memory.snapshot();
        if(!current.enabled||!current.available||current.useProgress!==first.useProgress||
            current.explanation!==preference||goal!=null&&current.goals[0]?.text!==goal) throw Error('BRAIN_CONTEXT_CHANGED');
      }
    };
    const [learner,guidance]=await Promise.all([
      engineering?import('./engineering-preview.mjs'):import('./learner.mjs'),import('./guidance.mjs'),
    ]);
    same();
    const graph=engineering?await learner.engineeringPreviewGraph(route.locale,route.course).catch(()=>null):
      await learner.loadLearnerGraph(route.course,route.locale,{signal}).catch(()=>null);
    same();
    let profile=null;
    if(graph&&!engineering) {
      const evidence=useProgress?await learner.readLearnerEvidence(graph,{readIdentity,allowProgress:true,isCurrent:()=>{
        try{same();return true}catch{return false}
      },signal}):[];
      same();
      profile=learner.deriveLearnerProfile(graph,evidence);
    }
    const result=await guidance.answerBrain({intent,courseId:route.course,lessonId:route.lesson,stage:route.stage,
      locale,courseLocale:contentLocale,graph,profile,reference:route.reference,preferences:{explanation:preference},diagnostic,signal});
    same();
    if (!result) return null;
    const sources=(result.sources??[]).map(source=>({...source,target:targetFor(source.hash,route,graph)}));
    const next=result.next?targetFor(result.next.hash,route,graph):null;
    return {...result,sources,next:next?{label:result.next.label,target:next}:null,goal,personal:consent};
  }
  return {answer};
}
