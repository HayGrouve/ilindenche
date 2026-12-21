/**
 * Bulgarian text for TinaCMS's own interface (TinaCMS 3.15.2, which has no
 * translation support of its own).
 *
 * `UI_TEXT` maps a whole English text (trimmed) to Bulgarian. A text is only
 * translated when it matches a key exactly, so the kindergarten's own content
 * (which is in Bulgarian) is never touched. The flip side: a content title
 * that is literally one of these English strings (say an album called
 * "Default") would be shown in Bulgarian in lists. That cannot happen with
 * Bulgarian content, so we accept it.
 *
 * `UI_FRAGMENTS` covers text that Tina builds from several pieces, e.g.
 * "Delete " + filename. Each piece is its own text node in the page, so the
 * English piece is matched exactly, including its spaces.
 *
 * `UI_PATTERNS` covers text Tina builds into one string, e.g.
 * `Back to ${label}` or "Title (Newest First)".
 *
 * Voice: plain, polite Bulgarian („Вие“). Buttons use the noun form common in
 * Bulgarian software (Запазване, Изтриване, Отказ). A Bulgarian value must
 * never itself be an English key, so translating twice changes nothing.
 */

type Entry = readonly [english: string, bulgarian: string];

const MONTHS: Entry[] = [
  ["January", "Януари"],
  ["February", "Февруари"],
  ["March", "Март"],
  ["April", "Април"],
  ["May", "Май"],
  ["June", "Юни"],
  ["July", "Юли"],
  ["August", "Август"],
  ["September", "Септември"],
  ["October", "Октомври"],
  ["November", "Ноември"],
  ["December", "Декември"],
];

const WEEKDAYS: Entry[] = [
  ["Sunday", "неделя"],
  ["Monday", "понеделник"],
  ["Tuesday", "вторник"],
  ["Wednesday", "сряда"],
  ["Thursday", "четвъртък"],
  ["Friday", "петък"],
  ["Saturday", "събота"],
];

/** Whole texts, grouped by the screen where Tina shows them. */
export const UI_TEXT_GROUPS: Record<string, readonly Entry[]> = {
  // Login, "Enter edit mode" and local-mode banners, session errors.
  login: [
    ["Enter into edit mode", "Влизане в редактора"],
    ["Let’s get you editing with TinaCMS!", "Добре дошли в редактора на сайта!"],
    [
      "When you save, changes will be saved to the local filesystem.",
      "Промените ще се запазват във файловете на този компютър.",
    ],
    ["Enter Edit Mode", "Към редактора"],
    ["Log in", "Вход"],
    ["Login", "Вход"],
    ["Username", "Потребителско име"],
    ["Password", "Парола"],
    ["You are in local mode", "Локален режим"],
    [
      "Your session has ended. Please sign in again.",
      "Сесията Ви е изтекла. Моля, влезте отново.",
    ],
    [
      // Also shown on a first visit, before she has signed in at all.
      "Your session has ended. Please sign in again to continue editing.",
      "Моля, влезте, за да продължите.",
    ],
    ["Authentication Error", "Грешка при влизане"],
    ["Authentication cancelled", "Влизането беше прекъснато"],
    ["Popup was closed", "Прозорецът за вход беше затворен"],
    [
      "Popup was blocked by browser. Please allow popups for this site.",
      "Браузърът спря прозореца за вход. Моля, разрешете изскачащите прозорци за този сайт.",
    ],
    ["Access Denied:", "Нямате достъп:"],
    ["Not authorized to edit.", "Нямате права да редактирате."],
    [
      "Tina the Llama playing a large orange key like a guitar.",
      "Илюстрация: лама свири на голям оранжев клавиш",
    ],
  ],

  // Start screen and the empty editing panel.
  dashboard: [
    ["Welcome to Tina!", "Добре дошли!"],
    [
      "This is your dashboard for editing or creating content. Select a collection on the left to begin.",
      "Оттук редактирате и добавяте съдържание в сайта. Изберете раздел от менюто вляво.",
    ],
    ["will appear here.", "ще се появят тук."],
    ["Loading...", "Зареждане…"],
    // Rotating loading messages while the editor starts.
    ["Hang tight, TinaCMS is looking for llamas 🦙 🦙 🦙", "Зареждане на редактора…"],
    ["Reticulating llama splines 🦙", "Зареждане на редактора…"],
    ["Herding llamas into collections 🦙", "Зареждане на разделите…"],
    ["Brushing llama fur 🦙 🦙", "Зареждане на редактора…"],
    ["Teaching a llama to write frontmatter 🦙", "Зареждане на редактора…"],
    ["Feeding the GraphQL llama 🦙", "Зареждане на съдържанието…"],
    ["Counting llamas in your content folder 🦙", "Зареждане на съдържанието…"],
    ["Asking a llama what changed in git 🦙", "Проверка за промени…"],
    ["Llamas are proofreading your schema 🦙", "Зареждане на редактора…"],
    ["Untangling markdown with llama teeth 🦙", "Зареждане на текстовете…"],
    ["Waking the llamas in the media library 🦙", "Зареждане на снимките…"],
    ["Alphabetising llamas by collection 🦙", "Подреждане на разделите…"],
    ["Convincing a llama that MDX is fine 🦙", "Зареждане на редактора…"],
    ["Saddling up the content layer 🦙", "Зареждане на съдържанието…"],
    ["Polishing the sidebar, llama style 🦙", "Подготовка на менюто…"],
    ["One more llama, almost there 🦙", "Почти готово…"],
  ],

  // Side navigation and the top bar.
  navigation: [
    ["Collections", "Раздели"],
    ["Site", "Сайт"],
    ["Cloud", "Облак"],
    ["Dashboard", "Начало"],
    ["Media Manager", "Снимки и файлове"],
    ["Event Log", "Дневник на действията"],
    ["No Events", "Няма записи"],
    ["Load More Events", "Още записи"],
    ["Sync Successful", "Синхронизирането е успешно"],
    ["Not Authenticated", "Не сте влезли"],
    ["See latest Releases", "Новости за TinaCMS"],
    ["No collections found", "Няма раздели"],
    ["Project Config", "Настройки на проекта"],
    ["User Management", "Потребители"],
    ["Support", "Помощ"],
    ["Open navigation menu", "Отваряне на менюто"],
    ["Toggle navigation menu", "Меню"],
    ["Toggle menu", "Меню"],
    ["Hide editing panel", "Скриване на панела за редактиране"],
    ["Show editing panel", "Показване на панела за редактиране"],
    ["Preview site in new tab", "Преглед на сайта в нов прозорец"],
    ["More", "Още"],
    ["Dismiss", "Скриване"],
    ["breadcrumb", "Път до страницата"],
  ],

  // Collection list: sorting, search, create buttons, table, row menu.
  list: [
    ["Sort by", "Подреждане по"],
    ["Default", "По подразбиране"],
    ["Search", "Търсене"],
    ["Search...", "Търсене…"],
    ["You have not configured search.", "Търсенето не е настроено."],
    ["Read the docs", "Научете повече"],
    ["Create New", "Нов запис"],
    ["Add File", "Нов запис"],
    ["Add Folder", "Нова папка"],
    ["Create Folder", "Създаване на папка"],
    ["Create", "Създаване"],
    ["Enter the name of the new folder", "Въведете име на новата папка"],
    [
      "Folder creation is disabled for this collection.",
      "В този раздел не може да се създават папки.",
    ],
    [
      "Folders can't be manually added when using templates.",
      "В този раздел не може да се добавят папки.",
    ],
    ["See the docs -", "Научете повече –"],
    ["Title", "Заглавие"],
    ["Filename", "Име на файла"],
    ["Extension", "Разширение"],
    ["Template", "Шаблон"],
    ["Path", "Път"],
    ["Name", "Име"],
    ["Folder", "Папка"],
    ["Edit in Admin", "Редактиране"],
    ["Duplicate", "Създаване на копие"],
    ["Rename", "Преименуване"],
    ["Delete", "Изтриване"],
    ["Open options", "Още действия"],
    ["More options", "Още действия"],
    ["No documents found.", "Няма записи."],
    ["Previous", "Назад"],
    ["Next", "Напред"],
    ["This collection could not be loaded.", "Разделът не можа да се зареди."],
    ["Unable to Load", "Неуспешно зареждане"],
    ["Document was successfully deleted", "Записът е изтрит."],
    [
      "Document was not deleted, ask a developer for help or check the console for an error message",
      "Записът не беше изтрит. Моля, свържете се с разработчика.",
    ],
    [
      "Document was not found, ask a developer for help or check the console for an error message",
      "Записът не е намерен. Моля, свържете се с разработчика.",
    ],
    ["Document was successfully renamed", "Записът е преименуван."],
    [
      "There was an error renaming the document. Please try again. If the problem continues, please contact the developer.",
      "Записът не беше преименуван. Моля, опитайте отново. Ако проблемът продължи, свържете се с разработчика.",
    ],
    ["Folder was successfully created", "Папката е създадена."],
    [
      "There was an error creating the folder. Please try again. If the problem continues, please contact the developer",
      "Папката не беше създадена. Моля, опитайте отново. Ако проблемът продължи, свържете се с разработчика.",
    ],
    [
      "Folder name is not valid, please enter a valid folder name.",
      "Името на папката не е валидно. Моля, въведете друго име.",
    ],
  ],

  // Delete / rename dialogs and the "Add document" dialog.
  dialogs: [
    ["Cancel", "Отказ"],
    ["Close", "Затваряне"],
    ["Enter a new name for the document's file", "Въведете ново име на файла"],
    ["Add Document", "Нов запис"],
    ["Choose Collection", "Изберете раздел"],
    ["Choose Template", "Изберете шаблон"],
    ["Select the collection.", "Изберете раздел."],
    ["Select the template.", "Изберете шаблон."],
    [
      "Must begin with a-z, A-Z, 0-9, or _ and contain only a-z, A-Z, 0-9, - or _",
      "Трябва да започва с латинска буква, цифра или _ и да съдържа само латински букви, цифри, - или _",
    ],
  ],

  // Document form: header, footer, toasts, save errors.
  form: [
    ["Save", "Запазване"],
    // Footer button, dialog title and confirm button. Deliberately unlike
    // „Отказ“ (Cancel), which sits next to it in the dialog.
    ["Reset", "Връщане към запазеното"],
    [
      "Are you sure you want to reset all changes?",
      "Наистина ли искате да се върнете към последно запазения вариант? Незапазените промени ще бъдат загубени.",
    ],
    ["Unsaved changes", "Има незапазени промени"],
    ["No unsaved changes", "Няма незапазени промени"],
    ["Save Failed", "Неуспешно запазване"],
    [
      "Tina caught an error while creating the file",
      "Възникна грешка при създаването на записа",
    ],
    [
      "Tina caught an error while updating the page",
      "Възникна грешка при запазването на промените",
    ],
    ["Document created!", "Записът е създаден."],
    ["Document updated!", "Промените са запазени."],
    [
      "Cannot navigate away from an invalid form.",
      "Не можете да излезете, докато във формуляра има грешки.",
    ],
    ["This document could not be loaded.", "Записът не можа да се зареди."],
    ["View file history", "История на промените"],
    ["Hey, you don't have any fields added to this form.", "Този формуляр няма полета."],
    ["Field Setup Guide", "Ръководство за полетата"],
    ["A unique filename for the content.", "Уникално име на файла."],
    ["Filename must be a string", "Името на файла трябва да е текст"],
    // Placeholder of the filename field: an example name, kept in Latin
    // letters like the site's own file names.
    ["My_Document", "ime-na-faila"],
  ],

  // Field chrome: required marks, lists, selects, file and image fields.
  fields: [
    ["Required", "Задължително поле"],
    ["Choose an option", "Изберете…"],
    ["Choose an option...", "Изберете…"],
    ["There are no items", "Няма добавени елементи"],
    ["Remove", "Премахване"],
    ["Edit", "Редактиране"],
    ["Drag 'n' drop a file here,", "Плъзнете файл тук"],
    ["or click to select a file", "или кликнете, за да изберете файл"],
    ["Click to select an image", "Кликнете, за да изберете снимка"],
    ["Pick a date", "Изберете дата"],
    ["Search reference...", "Търсене…"],
    ["No reference found", "Няма намерени резултати"],
    ["Suggestions", "Предложения"],
    ["Edit in CMS", "Отваряне на записа"],
    ["No matches found", "Няма съвпадения"],
    ["Filter...", "Филтриране…"],
    ["No blocks to display.", "Няма блокове."],
    ["Invalid Block", "Невалиден блок"],
    ["Uncategorized", "Без категория"],
    ["Add a tag", "Добавете етикет"],
    ["No tags", "Няма етикети"],
    ["Item with this unique id already exists", "Вече има елемент с този идентификатор"],
    ["Invalid file type", "Този вид файл не се поддържа"],
    ["File too large", "Файлът е твърде голям"],
    ["File too small", "Файлът е твърде малък"],
    ["Too many files", "Твърде много файлове"],
    ["Upload Failed", "Неуспешно качване"],
    ["Enter a file name.", "Въведете име на файла."],
    [
      "That name isn't valid. Try using letters, numbers or hyphens.",
      "Името не е валидно. Използвайте латински букви, цифри или тирета.",
    ],
    ["Yes", "Да"],
    ["No", "Не"],
    ["Unrecognized field type", "Непознат вид поле"],
    ["Learn More", "Научете повече"],
    ["Referenced Files", "Свързани файлове"],
    ["Show all references", "Показване на всички връзки"],
    ["Calendar", "Календар"],
    ["Error:", "Грешка:"],
    ["Image", "Снимка"],
    ["Alt", "Алтернативен текст"],
    ["Caption", "Надпис"],
    ["URL", "Адрес (URL)"],
    ["Clear color", "Без цвят"],
    ["Click to add color", "Изберете цвят"],
    ["Current color preview", "Избран цвят"],
  ],

  // Date picker (react-day-picker inside Tina's date field).
  datePicker: [
    ...MONTHS,
    ...WEEKDAYS,
    ["Su", "Нд"],
    ["Mo", "Пн"],
    ["Tu", "Вт"],
    ["We", "Ср"],
    ["Th", "Чт"],
    ["Fr", "Пт"],
    ["Sa", "Сб"],
    ["Go to the Previous Month", "Предишен месец"],
    ["Go to the Next Month", "Следващ месец"],
    ["Choose the Month", "Изберете месец"],
    ["Choose the Year", "Изберете година"],
    ["Week Number", "Седмица"],
    ["Navigation bar", "Смяна на месеца"],
  ],

  // Rich-text editor: toolbar, block menu, link popover, tables.
  richText: [
    ["Paragraph", "Обикновен текст"],
    ["Headings", "Заглавия"],
    ["Heading 1", "Заглавие 1"],
    ["Heading 2", "Заглавие 2"],
    ["Heading 3", "Заглавие 3"],
    ["Heading 4", "Заглавие 4"],
    ["Heading 5", "Заглавие 5"],
    ["Heading 6", "Заглавие 6"],
    ["Bulleted list", "Списък с точки"],
    ["Bulleted List", "Списък с точки"],
    ["Unordered List", "Списък с точки"],
    ["Numbered list", "Номериран списък"],
    ["Numbered List", "Номериран списък"],
    ["Ordered List", "Номериран списък"],
    ["Turn into", "Превръщане в"],
    ["Bold", "Удебелен"],
    ["Bold (⌘+B)", "Удебелен (Ctrl+B)"],
    ["Italic", "Курсив"],
    ["Italic (⌘+I)", "Курсив (Ctrl+I)"],
    ["Strikethrough", "Зачертан"],
    ["Code", "Код"],
    ["Code (⌘+E)", "Код (Ctrl+E)"],
    ["Quote", "Цитат"],
    ["Quote (⌘+⇧+.)", "Цитат (Ctrl+Shift+.)"],
    ["Highlight", "Открояване"],
    ["Link", "Връзка"],
    ["Paste link", "Поставете връзка"],
    ["Text to display", "Текст на връзката"],
    ["Edit link", "Редактиране на връзката"],
    ["Open link in a new tab", "Отваряне на връзката в нов прозорец"],
    ["OK", "Готово"],
    [
      "Invalid URL. Please prefix link with https:// or use a relative path like /about",
      "Невалиден адрес. Започнете с https:// или въведете адрес от сайта, напр. /kontakti",
    ],
    ["Code Block", "Блок с код"],
    ["Format code", "Форматиране на кода"],
    ["Horizontal Rule", "Хоризонтална линия"],
    ["Mermaid", "Диаграма (Mermaid)"],
    ["Raw Markdown", "Markdown код"],
    ["Embed", "Вграждане"],
    ["More tools...", "Още…"],
    ["Filter templates...", "Търсене…"],
    ["Templates", "Шаблони"],
    ["Text color", "Цвят на текста"],
    ["Text Color", "Цвят на текста"],
    ["Highlight color", "Цвят на открояването"],
    ["Clear highlight", "Без открояване"],
    ["Clear text color", "Без цвят на текста"],
    ["Background color", "Цвят на фона"],
    ["Yellow", "Жълто"],
    ["Green", "Зелено"],
    ["Blue", "Синьо"],
    ["Red", "Червено"],
    ["No matching commands found", "Няма съвпадения"],
    ["Editor", "Редактор"],
    ["Preview", "Преглед"],
    [
      "To fix these errors, edit the content in raw-mode.",
      "За да поправите грешките, редактирайте текста като Markdown код.",
    ],
    ["Switch to raw-mode", "Към Markdown кода"],
    ["❌ Error parsing markdown", "❌ Текстът не може да бъде прочетен"],
    // Tooltips of the older toolbar icons (SVG <title>).
    ["format bold", "Удебелен"],
    ["format italic", "Курсив"],
    ["format quote", "Цитат"],
    ["format size", "Размер на текста"],
    ["format list bulleted", "Списък с точки"],
    ["format list numbered", "Номериран списък"],
    ["insert link", "Вмъкване на връзка"],
    // Tables.
    ["Table", "Таблица"],
    ["Cell", "Клетка"],
    ["Row", "Ред"],
    ["Rows", "Редове"],
    ["Column", "Колона"],
    ["Table Cells", "Клетки"],
    ["Align", "Подравняване"],
    ["Value", "Стойност"],
    ["First row is a header", "Първият ред е заглавен"],
    // Too long for Tina's 180px table menu: dom.ts lets that menu grow.
    ["Delete table", "Изтриване на таблицата"],
    ["Insert row before", "Вмъкване на ред отгоре"],
    ["Insert row after", "Вмъкване на ред отдолу"],
    ["Delete row", "Изтриване на реда"],
    ["Insert column before", "Вмъкване на колона вляво"],
    ["Insert column after", "Вмъкване на колона вдясно"],
    ["Delete column", "Изтриване на колоната"],
    ["Merge cells", "Обединяване на клетките"],
    ["Split cell", "Разделяне на клетката"],
    ["Cell borders", "Рамки на клетката"],
    ["Top Border", "Горна рамка"],
    ["Right Border", "Дясна рамка"],
    ["Bottom Border", "Долна рамка"],
    ["Left Border", "Лява рамка"],
    ["No Border", "Без рамка"],
    ["Outside Borders", "Външни рамки"],
    ["Clear", "Изчистване"],
  ],

  // Media manager (opened from the sidebar or from an image/file field).
  media: [
    // Root of the media manager's breadcrumb: the manager's own name.
    ["Media", "Снимки и файлове"],
    ["Refresh", "Опресняване"],
    ["New Folder", "Нова папка"],
    ["Create New Folder", "Създаване на папка"],
    ["Folder Name", "Име на папката"],
    ["Please provide a name for your folder.", "Моля, въведете име на папката."],
    ["Note", "Забележка"],
    ["Insert", "Вмъкване"],
    ["All", "Всички"],
    ["Folders", "Папки"],
    ["Files", "Файлове"],
    ["FOLDERS", "ПАПКИ"],
    ["FILES", "ФАЙЛОВЕ"],
    ["Images", "Снимки"],
    ["Video", "Видео"],
    ["Audio", "Аудио"],
    ["Documents", "Документи"],
    ["Any type", "Всички видове"],
    ["Category", "Вид"],
    ["Grid view", "Изглед с плочки"],
    ["List view", "Изглед със списък"],
    ["Search media library", "Търсене във файловете"],
    ["Search this library...", "Търсене…"],
    ["Clear search", "Изчистване на търсенето"],
    ["Drag and drop assets here", "Плъзнете файлове тук"],
    ["No files here", "Няма файлове"],
    ["No folders here", "Няма папки"],
    ["No folders match", "Няма такива папки"],
    ["Copied to clipboard!", "Копирано!"],
    ["File name", "Име на файла"],
    ["Preview video", "Преглед на видеото"],
    [
      "This video format is recognized, but this browser could not preview it.",
      "Браузърът не може да покаже това видео.",
    ],
    ["Error fetching media", "Грешка при зареждане на файловете"],
    [
      "Something went wrong while requesting the resource.",
      "Нещо се обърка при зареждането. Моля, опитайте отново.",
    ],
    [
      "This file no longer exists. Refresh the media library and try again.",
      "Файлът вече не съществува. Натиснете „Опресняване“ и опитайте отново.",
    ],
    [
      "That name isn't valid. Avoid slashes and special characters.",
      "Името не е валидно. Не използвайте наклонени черти и специални знаци.",
    ],
    [
      "Failed to rename the file. Please try again.",
      "Файлът не беше преименуван. Моля, опитайте отново.",
    ],
    ["Failed to rename the file.", "Файлът не беше преименуван."],
    [
      "You don't have permission to rename this file.",
      "Нямате права да преименувате този файл.",
    ],
    [
      "This media store does not support renaming.",
      "Преименуването на файлове не се поддържа.",
    ],
    ["Failed to delete file.", "Файлът не беше изтрит."],
    ["No Media Store Configured", "Няма настроено хранилище за файлове"],
    [
      "To use the media manager, you need to configure a Media Store.",
      "Свържете се с разработчика, за да настрои хранилището за файлове.",
    ],
    ["Unauthorized", "Нямате достъп"],
    ["You don't have access to this resource.", "Нямате достъп до тези файлове."],
    ["An Error Occurred", "Възникна грешка"],
    ["Unexpected error", "Неочаквана грешка"],
    ["Unexpected error uploading media", "Файлът не беше качен. Моля, опитайте отново."],
    ["Unexpected error uploading media asset", "Файлът не беше качен. Моля, опитайте отново."],
    ["Unexpected error generating upload url", "Файлът не беше качен. Моля, опитайте отново."],
    ["Time out waiting for upload to complete", "Качването отне твърде дълго. Моля, опитайте отново."],
    ["Unexpected error deleting media asset", "Файлът не беше изтрит. Моля, опитайте отново."],
    ["Time out waiting for delete to complete", "Изтриването отне твърде дълго. Моля, опитайте отново."],
    ["Media rename cancelled.", "Преименуването е отменено."],
  ],

  // Full-screen and generic errors.
  errors: [
    ["Error", "Грешка"],
    ["Retry", "Опитайте отново"],
    ["Reload", "Презареждане"],
    ["It looks like something went wrong.", "Нещо се обърка."],
    ["Unknown error", "Неизвестна грешка"],
    ["Unexpected Error", "Неочаквана грешка"],
    ["Unexpected Error:", "Неочаквана грешка:"],
    ["TinaCMS Render Error", "Грешка в редактора"],
    [
      "Tina caught an error while updating the page:",
      "Възникна грешка при обновяването на страницата:",
    ],
    ["Let's try that again.", "Нека опитаме отново."],
    ["Error FAQ", "Често срещани грешки"],
    // Screen shown when a form crashes while rendering.
    [
      `If you've just updated the form, undo your most recent changes and click "refresh". If after a few refreshes, you're still encountering this error. There is a bigger issue with the site. Please reach out to your site admin.`,
      "Ако току-що сте променили формуляра, отменете последната промяна и натиснете „Опресняване“. Ако грешката остане и след няколко опита, свържете се с разработчика на сайта.",
    ],
    ["for more information.", "за повече информация."],
    ["Please wait...", "Моля, изчакайте…"],
    ["Unable to parse rich-text", "Текстът не може да бъде прочетен"],
    [
      "Table cell content cannot contain block elements like headers, blockquotes, or lists.",
      "Клетка от таблица не може да съдържа заглавия, цитати или списъци.",
    ],
    [
      "Table cells can only have 1 block level element.",
      "Клетка от таблица може да съдържа само един абзац.",
    ],
    [
      "This is a critical alert and cannot be dismissed",
      "Това е важно съобщение и не може да бъде скрито",
    ],
    ["Critical alert cannot be dismissed", "Важното съобщение не може да бъде скрито"],
    [
      "This preview link points to a different site, so it was not opened.",
      "Тази връзка за преглед води към друг сайт и не беше отворена.",
    ],
  ],
};

/**
 * Exact pieces of composed text, spaces included. Tina writes e.g.
 * `"Delete ", filename` and the browser keeps "Delete " as its own text node.
 */
export const UI_FRAGMENTS: readonly Entry[] = [
  ["Delete ", "Изтриване на "],
  ["Rename ", "Преименуване на "],
  ["Are you sure you want to delete ", "Наистина ли искате да изтриете "],
  ["Are you sure you want to rename ", "Наистина ли искате да преименувате "],
  ["Upload ", "Качване "],
  // Table-size grid in the rich-text editor: "3", " x ", "4".
  [" x ", " × "],
  ["Create New ", "Нов запис "],
  ["Next ", "Напред "],
  [" Previous", " Назад"],
  [" Log Out", " Изход"],
  [" Visual Editing Docs", " Ръководство за визуално редактиране"],
  ["TinaCMS form fields ", "Полетата за редактиране "],
  ["TinaCMS v", "TinaCMS, версия "],
  ["Examples: ", "Примери: "],
  ["Will be saved as ", "Ще бъде запазен като "],
  ["Subfield: ", "Подполе: "],
  ["Error: ", "Грешка: "],
  ["Preview: ", "Преглед: "],
  ["See our", "Вижте"],
  ["Your version: ", "Вашата версия: "],
  // "v", version, " published ", "4 days ago" (sidebar update notice).
  [" published ", " е публикувана "],
  [" \u2060– Add New", " – добавяне"],
  [
    " – If you navigate away before uploading a media item, the folder will disappear.",
    " – ако излезете, преди да качите файл в новата папка, тя ще изчезне.",
  ],
  [
    " – Renaming this file will not update existing content that references the old path.",
    " – записите, които вече използват файла, няма да се обновят и ще сочат стария адрес.",
  ],
];

const MONTH_NAMES = MONTHS.map(([en]) => en).join("|");
const WEEKDAY_NAMES = WEEKDAYS.map(([en]) => en).join("|");
const monthBg = (en: string) =>
  (MONTHS.find(([name]) => name === en)?.[1] ?? en).toLowerCase();
const weekdayBg = (en: string) =>
  WEEKDAYS.find(([name]) => name === en)?.[1] ?? en;

// Tina adds Ascending/Descending to every field that is not a date,
// including yes/no and time fields, so the wording stays neutral. A
// comma instead of brackets: many labels already end in „(по избор)“ or
// contain a dash („Бележка за хляб – Ясла“).
const SORT_SUFFIX: Record<string, string> = {
  "Oldest First": "най-старите първо",
  "Newest First": "най-новите първо",
  Ascending: "възходящо",
  Descending: "низходящо",
};

const UPLOAD_ERRORS: Record<string, string> = {
  "Invalid file type": "този вид файл не се поддържа",
  "File too large": "файлът е твърде голям",
  "File too small": "файлът е твърде малък",
  "Too many files": "твърде много файлове",
  "Unknown error": "неизвестна грешка",
};
const UPLOAD_ERROR_NAMES = Object.keys(UPLOAD_ERRORS).join("|");

const TIME_UNITS: Record<string, readonly [one: string, many: string]> = {
  second: ["секунда", "секунди"],
  minute: ["минута", "минути"],
  hour: ["час", "часа"],
  day: ["ден", "дни"],
  week: ["седмица", "седмици"],
  month: ["месец", "месеца"],
  year: ["година", "години"],
};

const TIME_QUALIFIERS: Record<string, string> = {
  "about ": "около ",
  "over ": "над ",
  "almost ": "почти ",
  "less than ": "по-малко от ",
};

export type Pattern = {
  readonly pattern: RegExp;
  readonly translate: (...groups: string[]) => string;
  /** Sample English text, used by the tests. */
  readonly example: string;
  /**
   * Set when Tina only uses the text in an attribute (aria-label, title…),
   * so a content title such as "Back to school" is never matched.
   */
  readonly attributeOnly?: true;
  /**
   * Literal pieces of the English as written in Tina's (or its libraries')
   * code. The upgrade test checks they still exist after a Tina update.
   */
  readonly source: readonly string[];
};

/** Text Tina builds into a single string. Tried in order, first match wins. */
export const UI_PATTERNS: readonly Pattern[] = [
  {
    // List "Sort by" options: field label + order.
    pattern: /^(.+) \((Oldest First|Newest First|Ascending|Descending)\)$/,
    translate: (label, order) => `${label}, ${SORT_SUFFIX[order]}`,
    example: "Дата (Newest First)",
    source: [" (Oldest First)", " (Newest First)", " (Ascending)", " (Descending)"],
  },
  {
    pattern: /^Back to (.+)$/,
    translate: (label) => `Назад към „${label}“`,
    example: "Back to Седмично меню",
    source: ["Back to ${label}"],
    attributeOnly: true,
  },
  {
    pattern:
      /^Are you sure you want to delete (.+)\?( References to this document will also be deleted\.)?$/,
    translate: (name, refs) =>
      `Наистина ли искате да изтриете ${name}?${refs ? " Връзките към този запис също ще бъдат изтрити." : ""}`,
    example: "Are you sure you want to delete 2026-12-07.json?",
    source: ["Are you sure you want to delete ${filename}?", " References to this document will also be deleted."],
  },
  {
    // Date picker day buttons, e.g. "Today, Monday, December 21st, 2026, selected".
    pattern: new RegExp(
      `^(Today, )?(${WEEKDAY_NAMES}), (${MONTH_NAMES}) (\\d{1,2})(?:st|nd|rd|th), (\\d{4})(, selected)?$`,
    ),
    translate: (today, weekday, month, day, year, selected) =>
      `${today ? "Днес, " : ""}${weekdayBg(weekday)}, ${day} ${monthBg(month)} ${year} г.${selected ? " (избрана)" : ""}`,
    example: "Today, Monday, December 21st, 2026, selected",
    source: ["Today, ${label}", "${label}, selected", "PPPP"],
    attributeOnly: true,
  },
  {
    // Date picker grid label, e.g. "December 2026".
    pattern: new RegExp(`^(${MONTH_NAMES}) (\\d{4})$`),
    translate: (month, year) => `${monthBg(month)} ${year} г.`,
    example: "December 2026",
    source: ["LLLL yyyy"],
    attributeOnly: true,
  },
  {
    // Relative times from date-fns, e.g. "4 days ago", "about 1 hour ago".
    pattern:
      /^(about |over |almost |less than )?(a|an|half a|\d+) (second|minute|hour|day|week|month|year)s? ago$/,
    translate: (qualifier, count, unit) => {
      const [one, many] = TIME_UNITS[unit];
      const amount =
        count === "half a"
          ? `половин ${one}`
          : count === "a" || count === "an"
            ? one
            : `${count} ${count === "1" ? one : many}`;
      return `преди ${TIME_QUALIFIERS[qualifier] ?? ""}${amount}`;
    },
    example: "about 1 hour ago",
    source: ["less than a minute", "about {{count}} hours", "{{count}} days", "half a minute"],
  },
  {
    pattern: /^Week (\d+)$/,
    translate: (week) => `Седмица ${week}`,
    example: "Week 51",
    source: ["Week ${weekNumber}"],
    attributeOnly: true,
  },
  {
    pattern: /^Heading (\d)$/,
    translate: (level) => `Заглавие ${level}`,
    example: "Heading 4",
    source: ["Heading ${depth}"],
  },
  {
    pattern: /^No media matches “(.*)”$/,
    translate: (search) => `Няма файлове, които съдържат „${search}“`,
    example: "No media matches “banner”",
    source: ["No media matches “${debouncedSearch}”"],
  },
  {
    pattern: /^This field accepts (.+)$/,
    translate: (types) => `Полето приема ${types}`,
    example: "This field accepts .pdf, .docx",
    source: ["This field accepts ${lockedExtensions"],
  },
  {
    pattern: /^A file named "(.+)" already exists in this folder\. Choose a different name\.$/,
    translate: (name) => `Вече има файл „${name}“ в тази папка. Изберете друго име.`,
    example: 'A file named "banner.jpg" already exists in this folder. Choose a different name.',
    source: ['A file named "${attemptedName}" already exists in this folder. Choose a different name.'],
  },
  {
    pattern: /^The filename "(.+)" is already used for another document, please modify it\.$/,
    translate: (name) => `Името на файла „${name}“ вече се използва от друг запис. Моля, променете го.`,
    example: 'The filename "2026-12-07.json" is already used for another document, please modify it.',
    source: ['is already used for another document, please modify it.'],
  },
  {
    pattern: /^The filename "(.+)" is not allowed for this collection\.$/,
    translate: (name) => `Името на файла „${name}“ не е позволено в този раздел.`,
    example: 'The filename "index" is not allowed for this collection.',
    source: ['is not allowed for this collection.'],
  },
  {
    pattern:
      /^Document was not renamed\. The filename "(.+)" is already used by another document, please choose a different name\.$/,
    translate: (name) =>
      `Записът не беше преименуван. Името „${name}“ вече се използва от друг запис. Моля, изберете друго име.`,
    example:
      'Document was not renamed. The filename "banner" is already used by another document, please choose a different name.',
    source: ['Document was not renamed. The filename "${vars.newRelativePath}" is already used by another document, please choose a different name.'],
  },
  {
    pattern: /^Folder was not created, folder with name "(.+)" already exists ?(?:in (.+))?$/,
    translate: (name) => `Папката не беше създадена: вече има папка „${name}“.`,
    example: 'Folder was not created, folder with name "2026" already exists in events',
    source: ['Folder was not created, folder with name "${vars.folderName}" already exists'],
  },
  {
    // Upload alert from a file field: "photo.heic: Invalid file type, File too large."
    pattern: new RegExp(`^([^]+?: (?:${UPLOAD_ERROR_NAMES})[^]*)$`),
    translate: (text) =>
      text.replace(new RegExp(UPLOAD_ERROR_NAMES, "g"), (error) => UPLOAD_ERRORS[error]),
    example: "photo.heic: Invalid file type, File too large.",
    source: ["${fileRejection.file.name}: ${fileRejection.errors", "Invalid file type", "File too large", "File too small", "Too many files"],
  },
  {
    // Alert when a list link points to a file that no longer exists.
    pattern: /^\[\w+\] GetDocument failed: [^]*Unable to find record[^]*$/,
    translate: () => "Записът не е намерен (може да е изтрит).",
    example: "[Error] GetDocument failed: Unable to fetch, errors: \n\tUnable to find record content/events/x.mdx",
    source: ["GetDocument failed: ${error2.message}", "Unable to find record "],
  },
  {
    // Any other failure to load a document.
    pattern: /^\[\w+\] GetDocument failed: [^]*$/,
    translate: () =>
      "Записът не можа да се зареди. Моля, опреснете страницата или се свържете с разработчика.",
    example: "[Error] GetDocument failed: Unable to complete request, 500",
    source: ["GetDocument failed: ${error2.message}"],
  },
  // Screen-reader instructions and announcements for drag-and-drop lists
  // (@dnd-kit). The item ids are Tina's internal ones, so they are left out.
  {
    pattern:
      /^To pick up a draggable item, press the space bar\.\s+While dragging, use the arrow keys to move the item\.\s+Press space again to drop the item in its new position, or press escape to cancel\.$/,
    translate: () =>
      "За да преместите елемент, натиснете интервал. Докато го местите, използвайте стрелките. Натиснете интервал отново, за да го пуснете на новото място, или Escape, за да се откажете.",
    example:
      "To pick up a draggable item, press the space bar.\n    While dragging, use the arrow keys to move the item.\n    Press space again to drop the item in its new position, or press escape to cancel.",
    source: [
      "To pick up a draggable item, press the space bar.",
      "While dragging, use the arrow keys to move the item.",
      "Press space again to drop the item in its new position, or press escape to cancel.",
    ],
  },
  {
    pattern: /^Picked up draggable item [^]*\.$/,
    translate: () => "Елементът е вдигнат.",
    example: "Picked up draggable item 3.",
    source: ["Picked up draggable item "],
  },
  {
    pattern: /^Draggable item [^]* was moved over droppable area [^]*\.$/,
    translate: () => "Елементът е над ново място.",
    example: "Draggable item 3 was moved over droppable area 1.",
    source: [" was moved over droppable area "],
  },
  {
    pattern: /^Draggable item [^]* is no longer over a droppable area\.$/,
    translate: () => "Елементът не е над място, където може да бъде пуснат.",
    example: "Draggable item 3 is no longer over a droppable area.",
    source: [" is no longer over a droppable area."],
  },
  {
    pattern: /^Dragging was cancelled\. Draggable item [^]* was dropped\.$/,
    translate: () => "Преместването е отменено.",
    example: "Dragging was cancelled. Draggable item 3 was dropped.",
    source: ["Dragging was cancelled. Draggable item "],
  },
  {
    pattern: /^Draggable item [^]* was dropped( over droppable area [^]*)?\.?$/,
    translate: () => "Елементът е пуснат на новото място.",
    example: "Draggable item 3 was dropped over droppable area 1",
    source: [" was dropped over droppable area ", " was dropped."],
  },
  {
    pattern: /^Failed to upload file\(s\) ([^]*?)\.\s+([^]*)$/,
    translate: (files, error) => `Неуспешно качване на ${files}.\n\n${error}`,
    example: "Failed to upload file(s) photo.jpg. \n\n Error: too big",
    source: ["Failed to upload file(s) ${"],
  },
];

/**
 * Group headings in reference pickers (e.g. „Свързани проекти“ in an event)
 * show the collection's internal name. Only applied to those headings.
 * Must match the collection labels in tina/config.ts (checked by a test).
 */
export const REFERENCE_GROUP_HEADINGS: Readonly<Record<string, string>> = {
  menu: "Седмично меню",
  event: "Събития",
  officialDocument: "Документи",
  announcement: "Извънредно съобщение",
  album: "Албуми (Галерия)",
  group: "Групи",
  project: "Проекти",
  page: "Страници",
  siteSettings: "Настройки на сайта",
};

/** All whole-text entries, flattened. */
export const UI_TEXT_ENTRIES: readonly Entry[] = Object.values(UI_TEXT_GROUPS).flat();
