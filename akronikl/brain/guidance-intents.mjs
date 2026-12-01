const requests = [
  ['reading', /^(?:что почитать(?: по (?:этой )?теме)?|посоветуй (?:книгу|чтение)|what (?:should|can) i read(?: about (?:this|the) topic)?|recommend (?:a book|reading))$/u],
  ['video', /^(?:что посмотреть(?: по (?:этой )?теме)?|посоветуй видео(?: по теме)?|what (?:should|can) i watch(?: about (?:this|the) topic)?|recommend (?:a )?video)$/u],
  ['simplify', /^(?:объясни(?:те)? (?:это |урок |тему |этот урок |эту тему )?(?:попроще|проще|простыми словами)|объясни(?:те)? (?:этот )?материал|не понял(?:а)?|explain(?: (?:this|the|this lesson|this topic|it))? (?:more simply|simply|in simpler terms)|explain (?:this|the) material|simpler|i don['’]t understand)$/u],
  ['diagnostic', /^(?:почему (?:здесь |тут |возникла |получилась |появилась )?(?:эта )?ошибка|почему (?:это )?не работает|как найти причину ошибки|помоги разобраться с ошибкой|why (?:is there |am i getting |did i get )?(?:this |an |the )?error(?: here)?|why (?:doesn['’]t this|did this not) work|help me (?:find|understand) (?:this |the )?error)$/u],
  ['similar', /^(?:покажи(?:те)? (?:похожий|аналогичный|другой|практический) пример|(?:дай|приведи|предложи) (?:похожий пример|аналогичную задачу|похожую задачу|похожее упражнение)|похожий пример|(?:(?:show|give) (?:me )?)?(?:a similar|a comparable|another) (?:example|exercise|problem))$/u],
  ['practiceHint', /^(?:дай подсказку(?: к (?:этому )?заданию)?|подскажи первый шаг|подскажи (?:с чего начать|как начать)|помоги (?:разобраться с заданием|решить задачу|с заданием),? (?:(?:но )?не раскрывая|без) (?:готового |готовое )?решени[ея]|give (?:me )?(?:a |one )?hint(?: for (?:this task|the task|the first step))?|help (?:me )?(?:(?:with|work through) (?:this|the) (?:task|assignment)|get started|solve (?:this|the) task) without (?:revealing|giving(?: me)?) (?:the |an )?(?:solution|answer))$/u],
  ['repeat', /^(?:что (?:мне )?(?:стоит |нужно |лучше )?повторить|какую тему (?:мне )?(?:нужно |лучше )?повторить|посоветуй что повторить|what (?:should|can|do) i (?:review|revise|revisit|need to review)|which topic should i (?:review|revise|revisit))$/u],
  ['next', /^(?:какую тему (?:мне )?(?:лучше |стоит |нужно )?(?:изучать|изучить) дальше|какая тема (?:идет )?(?:дальше|следующая)|что (?:мне )?(?:стоит |нужно )?(?:изучать|изучить|учить) дальше|следующая тема|какой (?:следующий урок|урок дальше)|what (?:should|can) i (?:study|learn) next|(?:which|what) topic should i (?:study|learn) next|next topic|what (?:is|['’]s) the next (?:lesson|topic)|what['’]s the next (?:lesson|topic))$/u]
];

export function classifyBrainIntent(query) {
  if (typeof query !== 'string' || query.length > 500 || /[\u0000-\u001f\u007f]/u.test(query)) return null;
  const text = query.normalize('NFKC').trim().toLocaleLowerCase('ru').replaceAll('ё','е')
    .replace(/^(?:акроникл|akronikl)[,!:—\s]+/u,'').replace(/^(?:please\s+|пожалуйста[,\s]+)/u,'')
    .replace(/(?:(?:,\s*|\s+)(?:пожалуйста|please))?[.!?…]*$/u,'').replace(/\s+/gu,' ');
  return requests.find(([,pattern]) => pattern.test(text))?.[0] ?? null;
}
