const escape = value => String(value ?? '').replace(/[&<>"']/g, character =>
  ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[character]));

const workspaceDescriptions = {
  code: ['Откроет условие и редактор рядом. Здесь можно изменить и запустить код.',
    'Opens the task beside the editor. You can edit and run your code there.'],
  exercise: ['Откроет это задание рядом с текущим кодом урока. Можно изменить код и запустить свою проверку.',
    'Opens this exercise beside your current lesson code. You can edit the code and run your own check.'],
  onec: ['Откроет условие рядом с черновиком кода. Запускайте и проверяйте код в учебной 1С.',
    'Opens the task beside your code draft. Run and check the code in your learning 1C environment.'],
  onecDraft: ['Сначала создайте черновик. В окне можно редактировать код, а запуск выполняется в учебной 1С.',
    'Create a draft first. You can edit the code in the window and run it in your learning 1C environment.'],
  preview: ['Откроет условие и код для просмотра. Чтобы редактировать, войдите в Nexus или откройте личную копию.',
    'Opens the task and code for reading. Sign in to Nexus or open a local copy to edit.'],
  online: ['Переведёт к этому заданию в Nexus. Для работы в редакторе нужен интернет.',
    'Goes to this task in Nexus. You need an internet connection to use the editor.'],
};

export function academyWorkspaceAction({locale,id,action,href,title,mode='code',disabled=false}) {
  const en = locale === 'en';
  const label = href
    ? (en ? 'Open task and Code Studio in Nexus' : 'Открыть задание и Code Studio в Nexus')
    : (en ? 'Task and Code Studio' : 'Задание и Code Studio');
  const attrs = `class="btn primary" aria-describedby="${escape(id)}"` +
    (title ? ` aria-label="${escape(label+' — '+title)}"` : '');
  const control = href ? `<a ${attrs} href="${escape(href)}">${label}</a>`
    : `<button type="button" ${attrs} aria-haspopup="dialog" ${action}${disabled?' disabled':''}>${label}</button>`;
  return `<div class="academy-workspace-action" data-academy-workspace-action>${control}
    <p id="${escape(id)}">${workspaceDescriptions[mode][en?1:0]}</p></div>`;
}

export function academyPracticeHelpMarkup({locale, title, rule, explanationUrl, start, hint, diagnosis}) {
  const t = (ru, en) => locale === 'en' ? en : ru;
  const steps = [
    [t('С чего начать', 'How to get started'), start],
    [t('Подсказка к задаче', 'Hint for this task'), hint],
    [t('Если результат отличается', 'If the result differs'), diagnosis],
  ].filter(([, text]) => text?.trim());
  const hints = steps.reduceRight((next, [label, text]) =>
    '<details data-academy-hint><summary>' + label + '</summary><p>' +
    escape(text) + '</p>' + next + '</details>', '');
  return '<section class="academy-practice-help" data-academy-practice-help aria-label="' +
    t('Помощь в практике', 'Practice help') + '">' + academyRecallMarkup({locale, title, rule, explanationUrl}) +
    hints + '</section>';
}

export function academyRecallMarkup({locale, title, rule, explanationUrl}) {
  const t = (ru, en) => locale === 'en' ? en : ru;
  return (
    '<details data-academy-recall><summary>' + t('Вспомнить теорию', 'Recall the rule') +
    '</summary><p><strong>' + escape(title) + '</strong></p><p>' + escape(rule).replace(/`([^`]+)`/g, '<code>$1</code>') +
    '</p><a class="btn" href="' + escape(explanationUrl) + '">' +
    t('Открыть разбор в объяснении', 'Open the explanation') + '</a></details>'
  );
}
