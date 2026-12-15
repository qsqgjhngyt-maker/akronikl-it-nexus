import {escapeMaterial as escape, engineeringReleaseButton} from './engineering-preview-materials.mjs';
import {TOOLS_PREVIEW_COURSE, isEngineeringRelease} from './engineering-preview-access.mjs';

const setupLesson = 'local-workspace-and-versions';

function toolsSetupReadyOffline(locale) {
  const controller = navigator.serviceWorker?.controller;
  if (!controller) return Promise.resolve(false);
  return new Promise(resolve => {
    const channel = new MessageChannel();
    const finish = value => {
      clearTimeout(timeout);
      channel.port1.close();
      resolve(value);
    };
    const timeout = setTimeout(() => finish(false), 3000);
    channel.port1.onmessage = event => finish(event.data?.ready === true);
    try {
      controller.postMessage({type:'nexus-engineering-tools-setup-ready',locale},[channel.port2]);
    } catch {
      finish(false);
    }
  });
}

export function bindBeginnerToolsLink(root, {locale, signal, isCurrent}) {
  const link = root.querySelector('[data-engineering-tools-setup]');
  const status = root.querySelector('[data-engineering-tools-status]');
  const href = link.getAttribute('href');
  const explain = (ru, en) => locale === 'en' ? en : ru;
  let request = 0;
  async function refresh() {
    const serial = ++request;
    const enable = () => {
      link.setAttribute('href', href);
      link.removeAttribute('aria-disabled');
      status.textContent = '';
    };
    if (navigator.onLine) {
      enable();
      return;
    }
    link.removeAttribute('href');
    link.setAttribute('aria-disabled','true');
    status.textContent = explain('Проверяем доступность инструкции без сети…', 'Checking whether the setup lesson is available offline…');
    const ready = await toolsSetupReadyOffline(locale);
    if (serial !== request || signal.aborted || !isCurrent()) return;
    if (ready) {
      enable();
      return;
    }
    status.textContent = explain(
      'Инструкция по установке ещё не сохранена на этом устройстве. Подключитесь к интернету, чтобы открыть её и подготовить курс инструментов для офлайна.',
      'The installation lesson is unavailable offline on this device. Go online to open it and prepare Developer tools for offline use.');
  }
  addEventListener('online',refresh,{signal});
  addEventListener('offline',refresh,{signal});
  void refresh();
}

export function beginnerGuideMarkup({locale, base, courseHref, lessonHref}) {
  const t = (ru, en) => locale === 'en' ? en : ru;
  const code = value => '<pre><code>' + escape(value) + '</code></pre>';
  const step = (title, body) => '<section class="engineering-material"><h2>' + title + '</h2>' + body + '</section>';
  const link = (href, title, attributes = '') => '<a href="' + escape(href) + '"' + attributes + '>' + title + '</a>';
  const pythonLesson = (id, title, stage = 'explanation') => link('#' + new URLSearchParams({
    course:'python', lesson:'python.' + id, stage, locale,
  }), title);
  const source = (url, title) => link(url, title, ' target="_blank" rel="noopener noreferrer"');
  const asset = file => new URL(file, base).href;
  const setup = String.raw`$NexusPython = 'python'
& $NexusPython -c 'import sys, sqlite3; print(sys.version.split()[0], sqlite3.sqlite_version)'`;
  const init = '& $NexusPython -B -m service_desk --db first-run.db init';
  const register = 'Get-Content -Raw -Encoding UTF8 service_desk/examples/valid.json |\n  & $NexusPython -X utf8 -B -m service_desk --db first-run.db register --employee staff-a --key FIRST-1';
  const find = '& $NexusPython -B -m service_desk --db first-run.db find R-101';
  const terminal = 'Terminal → New Terminal';
  const workspace = asset('beginner/vscode-workspace.png');
  const toolsLesson = location.pathname +
    courseHref({course:TOOLS_PREVIEW_COURSE,lesson:TOOLS_PREVIEW_COURSE + '.' + setupLesson,stage:'explanation'});
  const firstLesson = lessonHref('se-foundations.engineering-responsibility');
  const goTo = link(firstLesson, t('Начать первый урок →', 'Start the first lesson →'), ' class="btn primary"');
  return `<article class="engineering-beginner" data-engineering-beginner>
  <header class="engineering-material"><h1>${t('Подготовка к первой разработке — с нуля', 'Get ready for your first project')}</h1>
    <p>${t('Начните с готовой учебной программы. Вы откроете её файлы, создадите отдельную базу, запишете заявку и найдёте её после завершения команды. Программировать заранее не нужно.',
      'Start with a working teaching program. Open its files, create a separate database, record a request, and find it after the command exits. You can start without programming experience.')}</p>
    <ul>
      <li>${t('<strong>Nexus Project Studio / Code Studio</strong> подходит для коротких упражнений Python. Попробуйте', '<strong>Nexus Project Studio / Code Studio</strong> supports short Python exercises. Try')} ${pythonLesson('first-program', t('практику «Первая программа»', 'the First program exercise'), 'practice')}.</li>
      <li>${t('<strong>VS Code</strong> показывает файлы проекта и открывает терминал. <strong>Python</strong> исполняет программу. <strong>SQLite</strong> хранит записи в локальном файле и используется через модуль Python.',
        '<strong>VS Code</strong> shows the project files and opens a terminal. <strong>Python</strong> runs the program. <strong>SQLite</strong> stores records in a local file through a Python module.')}</li>
    </ul>
    <p>${t('Для полного Service Desk используйте внешний маршрут. Ниже проверены Windows, PowerShell и локальный Python. Для первого запуска не нужны Git, сервер, пакеты pip или отдельная установка SQLite.',
      'Use the external route for the full Service Desk. The steps below were checked on Windows with PowerShell and local Python. Your first run requires no Git, server, pip packages, or separate SQLite installation.')}</p></header>
  ${step(t('1. Подготовьте редактор и Python', '1. Get an editor and Python'), `
    <p>${link(toolsLesson,t('Если Python и VS Code ещё не установлены — подготовьте рабочую среду',
      'If Python and VS Code are missing, prepare your workspace'),
      ' class="btn" target="_blank" rel="noopener noreferrer" role="link" tabindex="0" data-engineering-tools-setup aria-describedby="engineering-tools-setup-status"')}</p>
    <p>${t('Инструкция откроется в новой вкладке. Вернитесь сюда после проверки установки.',
      'The instructions open in a new tab. Return to this tab after checking your installation.')}</p>
    <p id="engineering-tools-setup-status" data-engineering-tools-status role="status"></p>
    <p>${t('Если программы уже есть, сразу переходите к распаковке. Иначе установите', 'If both are already installed, go straight to extracting the archive. Otherwise get')}
      ${source('https://code.visualstudio.com/Download', 'Visual Studio Code')} ${t('и', 'and')}
      ${source('https://www.python.org/downloads/', 'Python')}.</p>
    <p>${t('Расширение Python для VS Code пригодится позже для подсветки и выбора интерпретатора. Первые команды запускаются в PowerShell и работают без расширения.',
      'The VS Code Python extension is useful later for editor assistance and interpreter selection. The first commands run in PowerShell without the extension.')}</p>`)}
  ${step(t('2. Скачайте и распакуйте учебный архив', '2. Download and extract the teaching archive'), `
    <p>${isEngineeringRelease() ? engineeringReleaseButton('documents/m3.' + locale + '-sources.zip',
      t('Скачать рабочий пример Service Desk (ZIP)', 'Download the working Service Desk example (ZIP)'), 'sources.zip', false, true) :
      link(asset('documents/m3.' + locale + '-sources.zip'), t('Скачать рабочий пример Service Desk (ZIP)',
      'Download the working Service Desk example (ZIP)'), ' class="btn primary" download')}</p>
    <p>${t('В Проводнике нажмите на ZIP правой кнопкой → «Извлечь всё…». Выберите новую учебную папку. В VS Code откройте File → Open Folder… («Файл → Открыть папку…») и выберите распакованную папку <code>artifacts</code>. Слева должны быть видны <code>service_desk</code> и <code>intake</code>.',
      'In File Explorer, right-click the ZIP and select Extract All…. Choose a new training folder. In VS Code, select File → Open Folder… and choose the extracted <code>artifacts</code> folder. The left pane should show <code>service_desk</code> and <code>intake</code>.')}</p>
    <figure><a class="engineering-beginner-screenshot" href="${escape(workspace)}" target="_blank" rel="noopener noreferrer">
      <img src="${escape(workspace)}" width="1442" height="901" alt="${t('VS Code с папкой artifacts. Меню File и Terminal сверху, папки service_desk и intake слева.',
      'VS Code with artifacts open. File and Terminal menus are at the top, service_desk and intake folders on the left.')}" loading="lazy" decoding="async"></a>
      <figcaption>${t('Слева вверху меню File для открытия папки. Меню Terminal находится правее, после Run. На снимке база first-run.db уже создана на шаге 4. Нажмите снимок для увеличения.',
      'File is at the top left. Terminal is further right, after Run. This screenshot shows first-run.db after step 4 created it. Open the image to inspect it at full size.')}</figcaption></figure>`)}
  ${step(t('3. Откройте PowerShell и проверьте инструменты', '3. Open PowerShell and check your tools'), `
    <p>${t('В VS Code выберите <strong>Terminal → New Terminal</strong> («Терминал → Создать терминал»). Используйте PowerShell. Если VS Code открыт в режиме ограниченного просмотра, запустите PowerShell отдельно в распакованной папке <code>artifacts</code>. В Проводнике откройте эту папку, введите <code>powershell</code> в адресную строку и нажмите Enter.',
      'In VS Code, select <strong>' + terminal + '</strong> and use PowerShell. If VS Code is in Restricted Mode, open PowerShell separately in the extracted <code>artifacts</code> folder. In File Explorer, open that folder, type <code>powershell</code> in the address bar, and press Enter.')}</p>
    <p>${t('Печатайте команды в строке после приглашения PowerShell и нажимайте Enter. <code>Get-Location</code> показывает текущую папку. Она должна заканчиваться на <code>artifacts</code>. Следующие две строки выбирают интерпретатор и печатают версии Python и SQLite.',
      'Type commands after the PowerShell prompt and press Enter. <code>Get-Location</code> shows the current folder. Its path should end in <code>artifacts</code>. The next two lines select the interpreter and print the Python and SQLite versions.')}</p>
    ${code(setup)}
    <p>${t('Нужны Python 3.10+ и SQLite 3.37+. Если Python ещё не установлен, завершите установку и заново откройте PowerShell. Если Python уже есть, но короткая команда выдаёт ошибку или открывает магазин, задайте в первой строке полный путь к рабочему <code>python.exe</code> в кавычках. Повторите проверку и переходите дальше, когда появятся два номера версий.',
      'Use Python 3.10+ and SQLite 3.37+. If Python is missing, finish installing it and reopen PowerShell. If Python is installed but the short command fails or opens the Store, put the full path to a working <code>python.exe</code> in quotes on the first line. Repeat the check and proceed once it prints two version numbers.')}</p>
    <details><summary>${t('Как узнать путь к Python', 'How to find the Python path')}</summary>
      <p>${t('Откройте установленный Python из меню «Пуск». В строке после <code>&gt;&gt;&gt;</code> введите две команды ниже. Скопируйте показанный путь из первой команды и затем закройте Python второй командой. В PowerShell укажите этот путь вместо <code>python</code> в первой строке.',
        'Open the installed Python from Start. At the <code>&gt;&gt;&gt;</code> prompt, enter the two lines below. Copy the path shown by the first command, then exit Python with the second. In PowerShell use that path instead of <code>python</code> on the first line.')}</p>
      ${code('import sys; print(sys.executable)\nexit()')}</details>`)}
  ${step(t('4. Запустите программу, запишите и найдите заявку', '4. Run the program, register and find a request'), `
    <p>${t('Используйте новую копию папки и имя <code>first-run.db</code>. Первая команда создаёт базу с учебными данными.',
      'Use a fresh copy of the folder and the name <code>first-run.db</code>. The first command creates a database with sample data.')}</p>
    ${code(init)}<p><code>{"status": "initialized"}</code></p>
    <p>${t('Вставьте следующий блок целиком. Первая строка читает учебную заявку из JSON. Символ <code>|</code> передаёт её программе. Команда вернёт номер новой заявки.',
      'Paste the whole block. The first line reads a sample request from JSON. The <code>|</code> character feeds it to the program. The command returns the new request number.')}</p>
    ${code(register)}<p><code>{"status": "registered", "number": "R-101"}</code></p>
    <p>${t('Последняя команда в новом процессе открывает тот же файл базы. Подставьте номер из своего результата, если он отличается.',
      'The final command opens the same database file in a new process. Substitute the number from your own result if it differs.')}</p>
    ${code(find)}${code('{"status": "found", "request": {"number": "R-101", "equipmentCode": "A-17", "description": "A panel is making noise"}}')}
    <p>${t('Первый запуск завершён, когда вы видите <code>found</code> и номер сохранённой заявки. Файл <code>first-run.db</code> появится рядом с папкой <code>service_desk</code>.',
      'Your first run is complete when you see <code>found</code> and the saved request number. The <code>first-run.db</code> file appears beside the <code>service_desk</code> folder.')}</p>`)}
  ${step(t('5. Разберитесь с ошибкой или продолжите курс', '5. Diagnose a problem or continue the course'), `
    <ul>
      <li>${t('<code>No module named service_desk</code>. Откройте папку <code>artifacts</code> и убедитесь, что в ней есть <code>service_desk</code>.',
        '<code>No module named service_desk</code>. Open <code>artifacts</code> and make sure it contains <code>service_desk</code>.')}</li>
      <li>${t('Вместо PowerShell видите <code>&gt;&gt;&gt;</code>. Введите <code>exit()</code>, затем снова выполните команду в PowerShell.',
        'If you see <code>&gt;&gt;&gt;</code> instead of PowerShell, enter <code>exit()</code> and retry the command at the PowerShell prompt.')}</li>
      <li>${t('Поиск вернул <code>not_found</code>. Сверьте номер и имя базы с предыдущей командой. Если начали сначала, распакуйте свежую копию в другую папку.',
        'If lookup returns <code>not_found</code>, compare the number and the database name with the previous command. To start over, extract a fresh copy into a different folder.')}</li>
    </ul>
    <p>${t('На Linux/macOS откройте ту же папку в терминале. Вместо <code>&amp; $NexusPython</code> используйте <code>python3</code>, а ввод JSON подайте перенаправлением <code>&lt; service_desk/examples/valid.json</code> после команды регистрации. Эти варианты приведены по документации, сквозной запуск на них ещё не проверен.',
      'On Linux/macOS, open the same folder in a terminal. Use <code>python3</code> in place of <code>&amp; $NexusPython</code>, and append <code>&lt; service_desk/examples/valid.json</code> to the registration command to read JSON. These documented alternatives have not had an end-to-end run yet.')}</p>
    <p>${t('Понадобится помощь с кодом или файлами?', 'Want more help with programs or files?')}
      ${pythonLesson('first-program', t('Первая программа Python', 'Your first Python program'))} ·
      ${pythonLesson('text-files-local', t('Локальные текстовые файлы', 'Local text files'))}.</p>
    <p>${t('В М1–М2 схемы и шаблоны можно заполнять в браузере; исполняемые проверки из ZIP запускаются локально. В М3–М6 локальная среда понадобится для команд, SQLite, тестов и выпуска. Условия и файлы по-прежнему открываются в Академии.',
      'In M1–M2, read diagrams and fill in templates in the browser. Run executable checks from the ZIP locally. M3–M6 use the external environment for commands, SQLite, tests, and release work. Instructions and files are still available in the Academy.')}</p>
    <div class="engineering-lesson-actions"><button type="button" class="btn" data-akronikl-open>${t('Попросить Akronikl помочь с запуском', 'Ask Akronikl for setup help')}</button> ${goTo}</div>
    <p>${source('https://code.visualstudio.com/docs/python/python-tutorial', t('Руководство Microsoft по Python в VS Code', 'Microsoft’s Python in VS Code tutorial'))} ·
      ${source('https://docs.python.org/3/using/windows.html', t('Python на Windows', 'Python on Windows'))} ·
      ${source('https://docs.python.org/3/using/unix.html', t('Python на Unix', 'Python on Unix'))} ·
      ${source('https://docs.python.org/3/using/mac.html', t('Python на macOS', 'Python on macOS'))}</p>`)}
    <p>${link(courseHref(),t('← Вернуться к программе курса', '← Back to the course outline'))}</p>
  </article>`;
}
