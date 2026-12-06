import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { parse } = require("@babel/parser");
const traverse = require("@babel/traverse").default;
const generate = require("@babel/generator").default;

const DICT = {
  // === app.jsx — типы блоков и события ===
  "Старт": "Start",
  "Письмо": "Email",
  "Задержка": "Delay",
  "Условие": "Condition",
  "Вебхук": "Webhook",
  "Отправлена форма": "Form submitted",
  "Оформлен заказ": "Order placed",
  "Изменился статус заказа": "Order status changed",
  "Регистрация на сайте": "User registered",
  "Ручная рассылка": "Manual campaign",
  "Входящий вебхук": "Incoming webhook",
  "ID пользователя": "User ID",
  "Сумма заказа": "Order total",
  "Статус заказа": "Order status",
  "Форма": "Form",
  "Роль пользователя": "User role",
  "Имя": "Name",
  "Номер заказа": "Order ID",
  "Любая форма": "Any form",
  "Любая роль": "Any role",
  "Любой статус": "Any status",
  "Форма Contact Form 7": "Contact Form 7 form",
  "Выбранная форма недоступна": "Selected form is unavailable",
  "Выбранная роль недоступна": "Selected role is unavailable",
  "Выбранный статус недоступен": "Selected status is unavailable",
  "Добро пожаловать!": "Welcome!",
  "<p>Здравствуйте, {{name}}!</p>": "<p>Hello, {{name}}!</p>",
  "Загрузка справочника…": "Loading reference data…",
  "Условие": "Condition",
  "Только при оформлении. Чтобы реагировать на последующие изменения,": "Only at checkout. To react to subsequent changes,",
  "выберите «Изменился статус заказа».": "select “Order status changed”.",
  "Интеграция отключена": "Integration disabled",
  "Нет": "No",
  "Да": "Yes",
  "List недоступен. Нажмите «Обновить списки».": "List unavailable. Click “Refresh lists”.",
  "Поиск: ": "Search: ",
  "Найти по названию…": "Search by name…",
  "Выберите из списка": "Choose from the list",
  ". Выберите замену. Автоматической замены на «любая» не будет.": ". Choose a replacement. There will be no automatic replacement with “any”.",
  "Нет опубликованных форм. Создайте форму в Contact Form 7 и обновите список.": "No published forms. Create a form in Contact Form 7 and refresh the list.",
  "Нет доступных вариантов.": "No options available.",
  "Совпадений нет.": "No matches.",
  "ещё не было": "never",
  "Журнал и диагностика": "Log and diagnostics",
  "События сайта и шаги этой воронки, новые сверху. Обновление каждые 6": "Site events and steps of this funnel, newest first. Refreshed every 6",
  "секунд.": "seconds.",
  "Последний запуск cron (демо):": "Last cron run (demo):",
  "Следующая отметка демо:": "Next demo tick:",
  "Ручной запуск:": "Manual run:",
  "Готовы к обработке:": "Ready to process:",
  "Ближайшее задание:": "Next task:",
  "нет": "none",
  "Автозапуск WP-Cron при посещениях отключён. Нужен cron хостинга. ": "WP-Cron auto-run on visits is disabled. A host cron is required. ",
  "Событие msf_tick не запланировано. ": "The msf_tick event is not scheduled. ",
  "Планировщик опаздывает. Проверьте cron на хостинге. ": "Scheduler is late. Check the cron on your host. ",
  "Обработать созревшие задания этой воронки? Это может отправить настоящие письма.": "Process due tasks for this funnel? This may send real emails.",
  "Обработать готовые сейчас": "Process due now",
  "Button не обходит задержку. Время показано в часовом поясе браузера;": "The button does not bypass the delay. Time is shown in the browser time zone;",
  "срок в записи задержки — в поясе сайта.": "the due time in the delay record uses the site time zone.",
  "Пока нет событий.": "No events yet.",
  "Время": "Time",
  "Заказ / запуск": "Order / run",
  "Что произошло": "What happened",
  "Заказ #": "Order #",
  "запуск #": "run #",
  "воронка": "funnel",
  "сайт": "site",
  "Создать и запустить рассылку на ": "Create and start a campaign for ",
  " адресов?": " addresses?",
  "Рассылка запущена. Первое письмо будет обработано планировщиком.": "Campaign started. The first email will be processed by the scheduler.",
  "Error: ": "Error: ",
  " Draft №": " Draft #",
  " сохранён; он не запущен.": " saved; it was not started.",
  "Получатели и запуск": "Recipients and launch",
  "Вставьте адреса или загрузите текстовый файл: по одному адресу на": "Paste addresses or upload a text file: one address per",
  "строку, через запятую или точку с запятой. Дубли удаляются. Отправляйте": "line, separated by commas or semicolons. Duplicates are removed. Send",
  "только подписчикам с согласием.": "only to subscribers who opted in.",
  "Файл TXT / CSV (только адреса)": "TXT / CSV file (addresses only)",
  "Адреса": "Addresses",
  "Уникальных адресов:": "Unique addresses:",
  "Некорректных: ": "Invalid: ",
  "Интервал между письмами, минут": "Interval between emails, minutes",
  "Каждый вызов wp_mail занимает один интервал, включая повтор после": "Each wp_mail call takes one interval, including a retry after",
  "ошибки. При ошибке рассылка автоматически ставится на паузу.": "an error. On error the campaign is paused automatically.",
  "Сначала сохраните и включите воронку.": "Save and enable the funnel first.",
  "Save и включить": "Save and enable",
  "Создать и запустить ·": "Create and start ·",
  "Загружено адресов:": "Addresses uploaded:",
  " из ": " of ",
  "Рассылки этой воронки": "Campaigns of this funnel",
  "Пока нет рассылок.": "No campaigns yet.",
  "Рассылка №": "Campaign #",
  "Завершена": "Completed",
  "Работает": "Running",
  "На паузе": "Paused",
  "· интервал ": "· interval ",
  " мин": " min",
  "Всего:": "Total:",
  "· завершено:": "· completed:",
  "· ожидают:": "· waiting:",
  "· в работе:": "· in progress:",
  "· ошибки:": "· errors:",
  "· отписаны:": "· unsubscribed:",
  "Следующая отправка не раньше:": "Next send no earlier than:",
  "после запуска cron": "after cron runs",
  "Пауза": "Pause",
  "Продолжить": "Resume",
  "В рабочей версии внешний сервис отправляет POST на адрес воронки с email, name и": "In the production version, an external service sends a POST to the funnel URL with email, name, and",
  "уникальным event_id. Передавайте ключ в заголовке X-MSF-Token.": "a unique event_id. Pass the key in the X-MSF-Token header.",
  "Сначала сохраните воронку.": "Save the funnel first.",
  "Создать новый ключ? Старый ключ сразу перестанет работать.": "Create a new key? The old key will stop working immediately.",
  "Создать / заменить ключ": "Create / replace key",
  "Пример ключа (нерабочий)": "Sample key (non-functional)",
  "После закрытия редактора ключ не показывается. При замене": "After the editor is closed the key is no longer shown. When replacing it,",
  "обновите его во внешнем сервисе.": "update it in the external service.",
  "Одинаковые event_id и email не запускаются повторно. Для новой": "The same event_id and email are not triggered twice. For a new",
  "заявки используйте новый event_id.": "request use a new event_id.",
  "Margins выбранной формы": "Fields of the selected form",
  "Загружаю поля…": "Loading fields…",
  "Теги CF7 не найдены. Проверь, что в форме есть именованные поля.": "CF7 tags not found. Make sure the form has named fields.",
  "Значения доступны в письмах и исходящих вебхуках. Плагин использует": "Values are available in emails and outgoing webhooks. The plugin uses",
  "поля этой формы только в контексте конкретной отправки; user meta не": "this form's fields only within a specific submission; user meta is not",
  "создаётся.": "created.",
  "Использовать в условии": "Use in condition",
  "Выбрать": "Select",
  "Сохранено и включено.": "Saved and enabled.",
  "Сохранено на паузе.": "Saved as paused.",
  " — плагин не активен": " — plugin is not active",
  "Новая воронка": "New funnel",
  "＋ Создать воронку": "＋ Create funnel",
  "Работает": "Running",
  "Открыть": "Open",
  "Выйти без сохранения?": "Leave without saving?",
  "Название": "Name",
  "Активна": "Active",
  "Save на паузе": "Save as paused",
  "↶ Отменить": "↶ Undo",
  "↷ Повторить": "↷ Redo",
  "Редактор": "Editor",
  "Очередь / обновить": "Queue / refresh",
  "Когда запустить сценарий?": "When should the scenario run?",
  "Лимит запусков на пользователя": "Run limit per user",
  "Без ограничений": "Unlimited",
  "Пусто или 0 — без ограничений. Считаются все": "Empty or 0 — unlimited. All queued runs",
  "поставленные в очередь запуски этой воронки,": "of this funnel are counted,",
  "включая прежние и незавершённые.": "including previous and unfinished ones.",
  "Только при оформлении. Чтобы реагировать на": "Only at checkout. To react to",
  "последующие изменения, выберите «Изменился": "subsequent changes, select “Order",
  "статус заказа».": "status changed”.",
  "Активируйте": "Activate",
  "и обновите списки.": "and refresh the lists.",
  "Обновлено: ": "Refreshed: ",
  "форм": "forms",
  "ролей": "roles",
  "статусов": "statuses",
  "Обновить формы": "Refresh forms",
  "Обновить роли": "Refresh roles",
  "Обновить статусы": "Refresh statuses",
  "Сценарий запустится только для адресов,": "The scenario will run only for the addresses",
  "которые вы выберете и подтвердите.": "you select and confirm.",
  "Выбрать получателей →": "Select recipients →",
  "Ждать": "Wait",
  "Интервал": "Interval",
  "До даты": "Until date",
  "Дата и время · ": "Date and time · ",
  "Минут": "Minutes",
  "Проверить": "Check",
  "Сравнение": "Comparison",
  "Равно": "Equals",
  "Численно больше": "Numerically greater",
  "Численно меньше": "Numerically less",
  "Содержит": "Contains",
  "Значение": "Value",
  "URL получения данных": "Payload URL",
  "Delete блок": "Delete block",
  "Выберите блок на холсте.": "Select a block on the canvas.",
  "Последние 100 запусков": "Last 100 runs",
  "Очередь пуста": "Queue is empty",
  "Поставить в очередь сценария адресов: ": "Queue the scenario for addresses: ",
  "Добавлено в очередь: ": "Queued: ",
  " из ": " of ",
  ". Результат — в журнале.": ". See the log for results.",
  "Delete воронку и её очередь?": "Delete the funnel and its queue?",
  "Delete воронку": "Delete funnel",

  // === composer.jsx ===
  "Имя": "Name",
  "Номер заказа": "Order ID",
  "Сумма заказа": "Order total",
  "Статус": "Status",
  "Роль": "Role",
  "Форма": "Form",
  "Отписка": "Unsubscribe",
  "Вставить переменную": "Insert variable",
  "Вставить переменную…": "Insert variable…",
  "Жирный": "Bold",
  "Курсив": "Italic",
  "Колонка": "Column",
  "Тип колонки": "Column type",
  "Text блока": "Block text",
  "Адрес картинки (HTTPS)": "Image URL (HTTPS)",
  "Выбрать из медиатеки": "Choose from media library",
  "Описание картинки": "Image description",
  "Ширина, px": "Width, px",
  "Link (для кнопки обязательна)": "Link (required for buttons)",
  "Выравнивание": "Alignment",
  "Слева": "Left",
  "По центру": "Center",
  "Справа": "Right",
  "Скругление, px": "Corner radius, px",
  "Иконка кнопки (HTTPS)": "Button icon (HTTPS)",
  "Выбрать иконку": "Choose icon",
  "Высота, px": "Height, px",
  "Размер текста, px": "Text size, px",
  "Color фона": "Background color",
  "Анна": "Anna",
  "Элементы": "Elements",
  "Close без применения изменений?": "Close without applying changes?",
  "Конструктор письма": "Email builder",
  "Пример": "Sample",
  "Укажите тему.": "Please enter a subject.",
  "Заменить текущие блоки в редакторе?": "Replace the current blocks in the editor?",
  "Укажите адрес получателя теста.": "Please enter the test recipient address.",
  "Тест выполнен в браузере. Письмо не отправлено.": "Test completed in the browser. The email was not sent.",
  "Название пользовательского шаблона": "Custom template name",
  "Сохранено в «Мои шаблоны».": "Saved to “My templates”.",
  "Save как шаблон": "Save as template",
  "Применить новый макет вместо текущего HTML этого блока? Исходный HTML будет доступен для восстановления.": "Replace the current HTML of this block with the new layout? The original HTML will be available for restore.",
  "Применить к блоку": "Apply to block",
  "Компьютер": "Desktop",
  "Телефон": "Phone",
  "Клик — выбрать · двойной клик — изменить текст": "Click — select · double-click — edit text",
  "Письмо": "Email",
  "Add на холст": "Add to canvas",
  "Три колонки": "Three columns",
  "Обложка": "Cover",
  "Ваш заголовок": "Your heading",
  "Заменить текущий черновик?": "Replace the current draft?",
  "Прехедер": "Preheader",
  "Ширина письма, px": "Email width, px",
  "Color письма": "Email color",
  "Color страницы": "Page color",
  "Адрес для теста": "Test address",
  "Сымитировать отправку теста": "Simulate test send",
  "Очистить холст": "Clear canvas",
  "Добавьте первый элемент.": "Add your first element.",
  "Секция шаблона": "Template section",
  "Копия": "Duplicate",
  "Delete секцию?": "Delete the section?",
  "Элемент колонки": "Column element",
  "Settings строки": "Row settings",
  "Тип элемента": "Element type",
  "Левая колонка, %": "Left column, %",
  "Промежуток, px": "Gap, px",
  "На телефоне — в столбик": "Stack on phone",
  "Секция": "Section",
  "Backgroundовая фотография · HTTPS": "Background photo · HTTPS",
  "Background из медиатеки": "Background from media library",
  "Сверху": "Top",
  "Справа": "Right",
  "Снизу": "Bottom",
  "Preview письма": "Email preview",
  "Тест HTML-письма": "HTML email test",
  "Адрес получателя": "Recipient address",
  "Открыть конструктор письма": "Open email builder",
  "Редактируемый шаблон": "Editable template",
  "Визуальный макет · ": "Visual layout · ",
  " блоков": " blocks",
  "Скомпилированный HTML": "Compiled HTML",
  "Восстановить письмо, которое было до конструктора?": "Restore the email from before the builder?",
  "Восстановить прежнее письмо": "Restore previous email",
  "Тема": "Subject",

  // === layout-ui.jsx ===
  "ячейка": "cell",
  "Элемент секции": "Section element",
  "Адрес картинки": "Image URL",
  "Из медиатеки": "From media library",
  "Адрес ссылки": "Link URL",
  "Background элемента": "Element background",
  "Delete выбранный элемент внутри секции?": "Delete the selected element inside the section?",
  "Delete элемент": "Delete element",

  // === surface.jsx ===
  "Text на холсте": "Canvas text",
  "Ширина колонок": "Column width",
  "Padding сверху": "Padding top",
  "Padding справа": "Padding right",
  "Padding снизу": "Padding bottom",
  "Padding слева": "Padding left",
  "сверху": "top",
  "справа": "right",
  "снизу": "bottom",
  "слева": "left",
  "＋ Add блок": "＋ Add block",

  // === templates.jsx ===
  "QuantumPlay — новинки игр": "QuantumPlay — New Game Releases",
  "сайта": "site",
  "Templateы писем": "Email templates",
  "Выбрать шаблон…": "Choose a template…",
  "Встроенные": "Built-in",
  "Мои шаблоны": "My templates",

  // === slots.json (демо-письмо QuantumPlay) ===
  "Новые игры в подборке QuantumPlay — четыре релиза, которые уже можно открыть и попробовать.": "New games in the QuantumPlay selection — four releases you can open and try right now.",
  "Дайджест / Ноябрь": "Digest / November",
  "Новинки игр": "New Game Releases",
  "Четыре игры, ради которых стоит заглянуть в наш новый дайджест": "Four games worth checking out in our new digest",
  "Свежие релизы в одном письме: что это за игры, зачем они вышли и на что смотреть в первую очередь. Разборы короткие, без лишнего шума.": "Fresh releases in one email: what these games are, why they launched, and what to look at first. Short breakdowns, no unnecessary noise.",
  "Смотреть подборку": "View the selection",
  "Что попало в выпуск": "What's in this issue",
  "Коротко о главном — что изменилось и с чего начать.": "The essentials at a glance — what changed and where to start.",
  "Левитирующие цветные блоки и лучи света": "Levitating colored blocks and beams of light",
  "Головоломка": "Puzzle",
  "Игра от нашей студии: задачи, где считается каждый шаг. В выпуске — о правилах и с чего начать.": "A game from our studio: challenges where every step counts. In this issue — the rules and where to start.",
  "Читать разбор": "Read the breakdown",
  "Арена боя и траектории снарядов": "Battle arena and projectile trajectories",
  "Битва": "Battle",
  "Королевская битва вернулась — и снова решает одно выживание. Разбираем, что изменилось.": "The battle royale is back — and once again it's all about survival. We break down what has changed.",
  "Комната со светящимися порталами": "A room with glowing portals",
  "Комната, из которой нужно выбраться, — теперь в очках. Как устроен побег и что приготовили.": "A room you need to escape from — now in a headset. How the escape works and what the developers have prepared.",
  "Дрон-разведчик и голографический интерфейс": "Recon drone and holographic interface",
  "Тактика": "Tactics",
  "Техника, сигналы и чужие сети: разведка как отдельная профессия. Обзор новой игры.": "Tech, signals, and foreign networks: reconnaissance as a profession of its own. A review of the new game.",
  "Вы получили этот дайджест, потому что подписаны на игровые новости QuantumPlay.": "You received this digest because you are subscribed to QuantumPlay gaming news.",
  "Мы в соцсетях": "Find us on social media",
  "ВКонтакте": "VKontakte",
  "Скачать в магазинах": "Download from the stores",
  "Не хотите больше получать дайджесты? ": "Don't want to receive digests anymore? ",
  "Отписаться": "Unsubscribe",
};

// === 2. Перевод одной строки ===
function translateString(s) {
  if (!/[А-Яа-яЁё]/.test(s)) return s;
  // точное совпадение
  if (DICT[s]) return DICT[s];
  // по словам (для длинных фраз)
  let out = s;
  for (const [ru, en] of Object.entries(DICT)) {
    out = out.replaceAll(ru, en);
  }
  return out;
}

// === 3. Обработка файла ===
function processFile(file) {
  const code = fs.readFileSync(file, "utf8");
  const ast = parse(code, {
    sourceType: "module",
    plugins: ["jsx", "typescript"],
  });

  let changed = 0;

  traverse(ast, {
    // строковые литералы и шаблоны
    StringLiteral(p) {
      const t = translateString(p.node.value);
      if (t !== p.node.value) {
        p.node.value = t;
        changed++;
      }
    },
    TemplateElement(p) {
      const raw = p.node.value.raw;
      const t = translateString(raw);
      if (t !== raw) {
        p.node.value.raw = t;
        p.node.value.cooked = t;
        changed++;
      }
    },
    // текстовые узлы JSX
    JSXText(p) {
      const t = translateString(p.node.value);
      if (t !== p.node.value) {
        p.node.value = t;
        changed++;
      }
    },
  });

  if (changed) {
    fs.copyFileSync(file, file + ".bak");
    const out = generate(ast, { retainLines: false, jsescOption: { minimal: true } }).code;
    fs.writeFileSync(file, out);
    console.log(`✔ ${file}: ${changed} замен`);
  } else {
    console.log(`— ${file}: без изменений`);
  }
}

// === 4. Запуск ===
const FILES = [
  "src/app.jsx",
  "src/composer.jsx",
  "src/layout-ui.jsx",
  "src/surface.jsx",
  "src/templates.jsx",
];

for (const f of FILES) {
  if (fs.existsSync(f)) processFile(f);
}

// slots.json — отдельно
const slotsPath = "src/slots.json";
if (fs.existsSync(slotsPath)) {
  const json = JSON.parse(fs.readFileSync(slotsPath, "utf8"));
  const walk = (o) => {
    for (const k in o) {
      if (typeof o[k] === "string") o[k] = translateString(o[k]);
      else if (o[k] && typeof o[k] === "object") walk(o[k]);
    }
  };
  walk(json);
  fs.copyFileSync(slotsPath, slotsPath + ".bak");
  fs.writeFileSync(slotsPath, JSON.stringify(json, null, 2));
  console.log(`✔ ${slotsPath} переведён`);
}