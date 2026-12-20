import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {academyCourseCards,courseCardFacts,topicsCountLabel} from '../core/academy-course-cards.js';
import {engineeringGeneration,readAcademyCardCatalog} from './academy-card-catalog.mjs';
import {releaseNumber} from '../core/shell-presentation.js';


const coursePlural={one:'курс',few:'курса',many:'курсов'};

const css=`<style data-guest-presentation>
.entry-hero .hero-description{max-width:37rem;color:#d6e2ee}
.entry-shell .explore-link{display:inline-flex;align-items:center;min-height:44px}
.guest-facts{display:flex;flex-wrap:wrap;gap:.55rem;margin:1rem 0;padding:0;list-style:none}
.guest-facts li{padding:.35rem .68rem;border-radius:.55rem;background:#172d3f;border:1px solid #426678;color:#e2f2f4;font-size:.84rem}
.guest-sample{margin:2rem 0;padding:clamp(1rem,3vw,2rem);background:#142539;border:1px solid #38566b;border-radius:1rem}
.guest-sample h2,.guest-roadmap h2{margin:0 0 .75rem;font-size:clamp(1.45rem,3vw,2.2rem)}
.guest-sample p,.guest-roadmap p,.entry-shell .possibility p{color:#d0dce8}
.guest-sample p{max-width:44rem;line-height:1.65}
.guest-sample .guest-lesson-link{display:inline-flex;align-items:center;gap:.65rem;min-height:44px;padding:.65rem 1.05rem;border-radius:.65rem;background:#a6eadc;color:#0a2525;font-weight:750;text-decoration:none}
.entry-shell .guest-course-grid{grid-template-columns:repeat(auto-fit,minmax(min(100%,14rem),1fr))}
.guest-course-name{margin-top:.25rem}
.entry-shell .possibility .guest-course-facts{font-size:.9rem;color:#b4efdd}
.guest-roadmap{margin:1.8rem 0}
.guest-footer-version{margin:.8rem 0;color:#d6e5f0;font-size:.875rem}
.entry-shell :is(a,button):focus-visible{outline:2px solid #a6f2d9;outline-offset:4px}
.guest-sample,.guest-roadmap{scroll-margin-top:1rem}
@media(max-width:710px){.guest-facts{gap:.4rem}}
@media(prefers-reduced-motion:reduce){.entry-shell :is(a,button){transition:none}html{scroll-behavior:auto}}
</style>`;

export function auditGuestPresentation(html,{generation,version}){
  assert.match(generation,/^ui1a-[a-z0-9-]+$/);
  assert.match(version,/^[a-zA-Z0-9.-]+$/);
  assert.match(html,/<p class="hero-description">[\s\S]*?<\/p>/);
  assert.match(html,/<section class="possibilities" id="possibilities"[\s\S]*?<\/section>/);
  const engineeringRelease=engineeringGeneration.test(generation);
  const catalog=JSON.parse(readAcademyCardCatalog(fileURLToPath(new URL('../',import.meta.url)),{engineeringRelease}));
  const courses=academyCourseCards(catalog).filter(course=>course.status==='available-alpha'&&course.profile).map(course=>course.profile);
  const topics=courses.reduce((sum,item)=>sum+item.topics,0);
  const courseCount=courses.length+' '+coursePlural[new Intl.PluralRules('ru').select(courses.length)];
  const overview=`<p class="hero-description">${engineeringRelease?'Изучайте C++, C17, Python, 1С и разработку ПО на реальных задачах.':'Изучайте C++, C17, Python и 1С на реальных задачах.'} Разберите урок, проверьте программу и соберите свой проект.</p>
    <ul class="guest-facts"><li>${topicsCountLabel(topics,'ru')} · RU / EN</li><li>${courseCount}</li><li>Бесплатное обучение</li><li title="${version}">Выпуск ${releaseNumber(version)} · альфа</li></ul>`;
  const lesson='/releases/'+generation+'/courses/guest-cpp/index.html';
  const possibilities=`<section class="guest-sample" id="lesson-preview" aria-labelledby="guestSampleTitle">
    <h2 id="guestSampleTitle">Попробуйте первый урок C++</h2>
    <p>Что выведет первая программа? Сделайте прогноз, напишите своё приветствие и исправьте ошибку в Code Studio. Аккаунт для пробного урока не нужен.</p>
    <a class="guest-lesson-link" href="${lesson}">Пройти пробный урок <span aria-hidden="true">→</span></a>
  </section>
  <section class="possibilities guest-course-grid" id="possibilities" aria-label="Доступные курсы">
    ${courses.map(item=>`<article class="possibility"><h2 class="guest-course-name">${item.name.ru}</h2><p class="guest-course-facts">${courseCardFacts(item,'ru')}</p><p>${item.outcome.ru}</p></article>`).join('')}
  </section>
  <section class="guest-roadmap" id="guest-roadmap" aria-labelledby="guestRoadmapTitle">
    <h2 id="guestRoadmapTitle">Что доступно сейчас</h2>
    <p>Уроки можно загрузить на устройство и читать без сети. Для работы с учебной базой 1С нужен установленный клиент 1С:Предприятие.</p>
    <p>Следующие шаги — развитие навигации по курсам, Карта навыков и проверка удобства на мобильных устройствах.</p>
  </section>`;
  const footer=`<p class="guest-footer-version" title="${version}">Nexus ${releaseNumber(version)}</p>`;
  return html.replace('</head>',css+'</head>')
    .replace(/<p class="hero-description">[\s\S]*?<\/p>/,overview)
    .replace(/<a class="explore-link" href="#possibilities">[\s\S]*?<\/a>/,
      '<a class="explore-link" href="#lesson-preview"><span>Попробовать урок C++</span><span class="explore-arrow" aria-hidden="true">↓</span></a>')
    .replace(/<section class="possibilities" id="possibilities"[\s\S]*?<\/section>/,possibilities)
    .replace('</footer>','</footer>'+footer);
}
