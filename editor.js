const sections = {
  "Главный экран": {
    brand: "Имя на портрете",
    practice: "Подпись в левом верхнем углу",
    heroKicker: "Специализации",
    heroLead: "Подпись о формате работы",
    heroNote: "Длительность и стоимость первой встречи",
    roomBook: "Кнопка записи",
  },
  "О Валерии": {
    aboutTitle: "Заголовок",
    aboutBody: "Вводный текст",
    aboutNote: "Подход к первой встрече",
    bioStory: "Моя история",
    bioEducation: "Образование",
    bioExperience: "Опыт",
  },
  "С чего начать": {
    startTitle: "Вопрос",
    startLead: "Вводный текст",
    introText: "Описание знакомства",
    bookingIntro: "Описание в форме записи",
    bookingNext: "Следующий шаг после заявки",
    groupNext: "Следующий шаг для группы",
    individualTitle: "Индивидуальные консультации",
    individualText: "Описание консультаций",
    groupTitle: "Групповая работа",
    groupText: "Описание групп",
  },
  "Материалы": {
    libraryHeading: "Заголовок",
    libraryLead: "Вводный текст",
    notebookTitle: "Название тетради",
    notebookCoverA: "Обложка тетради, первая строка",
    notebookCoverB: "Обложка тетради, вторая строка",
    notebookDescription: "Описание тетради",
    notebookPrice: "Цена тетради",
    notebookSample: "Демонстрационный фрагмент тетради",
    guideTitle: "Название руководства",
    guideCoverA: "Обложка руководства, первая строка",
    guideCoverB: "Обложка руководства, вторая строка",
    guideDescription: "Описание руководства",
    guidePrice: "Цена руководства",
    guideSample: "Демонстрационный фрагмент руководства",
  },
};

const draftKey = "valeria-room-draft";
const status = document.querySelector("#status");
const ui = document.querySelector("#sections");
const preview = document.querySelector("#preview");
let savedDraft;
try {
  savedDraft = JSON.parse(localStorage.getItem(draftKey));
} catch {
  savedDraft = null;
}

const edited = {
  ru: { ...window.siteContent.ru, ...savedDraft?.ru },
  en: { ...window.siteContent.en, ...savedDraft?.en },
};

const languageSelect = document.createElement("select");
languageSelect.id = "lang";
languageSelect.append(new Option("Русский", "ru"), new Option("English", "en"));
const languageLabel = document.createElement("label");
languageLabel.htmlFor = languageSelect.id;
languageLabel.textContent = "Язык редактирования";
ui.before(languageLabel, languageSelect);

function renderEditor() {
  const language = languageSelect.value;
  preview.href = "./?lang=" + language;
  ui.replaceChildren();
  for (const [section, fields] of Object.entries(sections)) {
    const details = document.createElement("details");
    const summary = document.createElement("summary");
    summary.textContent = section;
    details.append(summary);
    details.open = section === "Главный экран";
    for (const [key, title] of Object.entries(fields)) {
      const label = document.createElement("label");
      label.textContent = title;
      const input = document.createElement("textarea");
      input.lang = language;
      input.value = edited[language][key];
      input.rows = input.value.length > 100 ? 3 : 1;
      input.addEventListener("input", () => {
        edited[language][key] = input.value;
        status.textContent = "Есть изменения в редакторе.";
      });
      label.append(input);
      details.append(label);
    }
    ui.append(details);
  }
}

languageSelect.addEventListener("change", renderEditor);
document.querySelector("#save").addEventListener("click", () => {
  try {
    const overrides = {};
    for (const [language, entries] of Object.entries(edited)) {
      overrides[language] = Object.fromEntries(
        Object.entries(entries).filter(([key, value]) => value !== window.siteContent[language][key])
      );
    }
    localStorage.setItem(draftKey, JSON.stringify(overrides));
    status.textContent = "Черновик сохранён. Откройте или обновите страницу сайта.";
  } catch {
    status.textContent = "Браузер блокирует сохранение черновика. Изменения можно скачать в content.js.";
  }
});

document.querySelector("#export").addEventListener("click", () => {
  const file = new Blob(["window.siteContent = " + JSON.stringify(edited, null, 2) + ";\n"], {
    type: "text/javascript;charset=utf-8",
  });
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = "content.js";
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  status.textContent = "Файл content.js подготовлен.";
});

renderEditor();
