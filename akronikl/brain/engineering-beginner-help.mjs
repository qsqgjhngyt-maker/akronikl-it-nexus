export function beginnerSetupHelp(intent, locale) {
  const t = (ru, en) => locale === 'en' ? en : ru;
  const answers = {
    simplify:t('VS Code открывает файлы. PowerShell принимает команды. Python исполняет Service Desk, а SQLite хранит заявки в файле first-run.db. Начните с раздела 2 и выберите распакованную папку artifacts.',
      'VS Code opens files. PowerShell accepts commands. Python runs Service Desk, and SQLite stores requests in first-run.db. Start at step 2 and select the extracted artifacts folder.'),
    diagnostic:t('Если появился магазин или Python не найден, проверьте установку и задайте полный путь к рабочему python.exe в $NexusPython. Если service_desk не найден, проверьте Get-Location. При not_found сверьте номер заявки и имя базы. Подробности есть в шаге 5.',
      'If the Store opens or Python is missing, check the installation and set $NexusPython to the full path of a working python.exe. If service_desk is missing, run Get-Location. For not_found, compare the request number and database name. Step 5 explains each case.'),
    practiceHint:t('Скачайте и распакуйте ZIP. Откройте папку artifacts в VS Code. В PowerShell выполните Get-Location и найдите слово artifacts в конце пути. Затем в шаге 3 проверьте, что Python печатает два номера версий.',
      'Download and extract the ZIP. Open artifacts in VS Code. In PowerShell, run Get-Location and check that the path ends in artifacts. Then follow step 3 and check that Python prints two version numbers.'),
    next:t('После ответа found переходите к первому уроку. Прежде чем уйти, назовите файл, который сохранил заявку, и команду, которая доказала, что заявка читается в новом процессе.',
      'After seeing found, open the first lesson. Before leaving, name the file that saved the request and the command that confirmed a new process could read it.'),
  };
  const text = Object.hasOwn(answers,intent) ? answers[intent] : answers.practiceHint;
  return {text,sources:[],next:null,goal:null,personal:false};
}
