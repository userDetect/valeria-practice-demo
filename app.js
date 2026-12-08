const room = document.querySelector(".room-inner");
const panel = document.querySelector("#panel");
const panelContent = document.querySelector("#panel-content");
const closeButton = panel.querySelector("[data-close]");
const backButton = panel.querySelector("[data-back]");
const backLabel = backButton.querySelector("[data-text]");
const languageButtons = document.querySelectorAll("[data-language]");
const stack = [];
const easing = "cubic-bezier(.2, .72, .24, 1)";
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
let sizeAnimation;
let contentAnimation;

function readPreference(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writePreference(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // The language switch still works when local storage is unavailable.
  }
}

let draft = {};
try {
  draft = JSON.parse(readPreference("valeria-room-draft")) || {};
} catch {
  // Load the original content if there is no readable draft.
}

const urlLanguage = new URLSearchParams(location.search).get("lang");
let language = urlLanguage === "en" || urlLanguage === "ru" ? urlLanguage : readPreference("valeria-language") === "en" ? "en" : "ru";
let text;
let openingControl;

function renderLanguage(nextLanguage) {
  language = nextLanguage;
  text = { ...window.siteContent[language], ...draft[language] };
  document.documentElement.lang = language;
  document.title = text.title;
  document.querySelectorAll("[data-text]").forEach(node => {
    node.textContent = text[node.dataset.text];
  });
  document.querySelectorAll("[data-alt]").forEach(node => {
    node.alt = text[node.dataset.alt];
  });
  languageButtons.forEach(button => {
    button.setAttribute("aria-pressed", String(button.dataset.language === language));
  });
  document.querySelector(".room-nav").setAttribute("aria-label", text.navLabel);
  document.querySelector(".language").setAttribute("aria-label", text.languageLabel);
  closeButton.setAttribute("aria-label", text.close);
}

function element(tag, value = "", className) {
  const node = document.createElement(tag);
  node.textContent = value;
  if (className) node.className = className;
  return node;
}

function heading(label, title) {
  const eyebrow = element("p", label, "kicker");
  const heading = element("h2", title);
  heading.id = "panel-title";
  heading.tabIndex = -1;
  panelContent.replaceChildren(eyebrow, heading);
  return heading;
}

function actionButton(label, view, value, className = "button") {
  const button = element("button", label, className);
  button.type = "button";
  button.dataset.open = view;
  if (value) button.dataset.value = value;
  return button;
}

function submitButton(label) {
  const button = element("button", label, "button");
  button.type = "submit";
  return button;
}

function about() {
  const title = heading(text.practice, text.aboutTitle);
  const photo = document.createElement("img");
  photo.src = "assets/valeria-cafe.webp";
  photo.width = 640;
  photo.height = 640;
  photo.alt = text.cafeAlt;
  const note = element("div", "", "about-note");
  const copy = document.createElement("div");
  copy.append(element("p", text.aboutBody), element("p", text.aboutNote));
  note.append(photo, copy);
  const details = element("dl", "", "about-details");
  for (const key of ["bioStory", "bioEducation", "bioExperience"]) {
    if (!text[key].trim()) continue;
    const item = document.createElement("div");
    item.append(element("dt", text[key + "Title"]), element("dd", text[key]));
    details.append(item);
  }
  panelContent.append(note);
  if (details.childElementCount) panelContent.append(details);
  panelContent.append(actionButton(text.roomStart, "start"));
  return title;
}

function start() {
  const title = heading(text.roomStart, text.startTitle);
  const paths = element("div", "", "paths");
  for (const [value, name, label, description, action] of [
    ["intro", text.bookingTitle, text.introMeta, text.introText, text.bookIntroAction],
    ["individual", text.individualTitle, text.individualLabel, text.individualText, text.bookingAction],
    ["group", text.groupTitle, text.groupLabel, text.groupText, text.groupButton],
  ]) {
    const item = element("article", "", "path");
    const button = actionButton(action, "booking", value, "button button-outline");
    item.append(
      element("h3", name),
      element("p", label, "path-meta"),
      element("p", description, "path-description"),
      button
    );
    paths.append(item);
  }
  panelContent.append(element("p", text.startLead), paths);
  return title;
}

function library() {
  const title = heading(text.roomLibrary, text.libraryHeading);
  const shelf = element("div", "", "shelf");
  for (const key of ["notebook", "guide"]) {
    const book = actionButton("", "product", key, "shelf-item");
    const cover = element("span", "", "book " + key);
    cover.setAttribute("aria-hidden", "true");
    const frame = element("span", "", "book-frame");
    frame.append(element("span", text[key + "CoverA"]), element("em", text[key + "CoverB"]));
    cover.append(frame);
    const caption = element("span", "", "book-caption");
    caption.append(
      element("span", text[key + "Title"], "book-title"),
      element("span", text[key + "Label"], "book-type"),
      element("span", text[key + "Price"], "book-price"),
      element("span", text.libraryPreview, "book-action")
    );
    book.append(cover, caption);
    shelf.append(book);
  }
  panelContent.append(element("p", text.libraryLead), shelf, element("p", text.footerDemo));
  return title;
}

function product(value) {
  const title = heading(text[value + "Label"], text[value + "Title"]);
  panelContent.append(
    element("p", text[value + "Description"]),
    element("p", text[value + "Sample"], "sample"),
    element("p", text[value + "Price"], "panel-price"),
    actionButton(text.checkoutStart, "checkout", value)
  );
  return title;
}

function labeledInput(label, type, name, autocomplete) {
  const field = element("label", label);
  const input = document.createElement("input");
  input.type = type;
  input.name = name;
  input.autocomplete = autocomplete;
  input.required = true;
  input.maxLength = type === "email" ? 254 : 100;
  field.append(input);
  return field;
}

function languageField() {
  const field = element("label", text.formLanguage);
  const select = document.createElement("select");
  select.name = "language";
  select.append(new Option("Русский", "ru"), new Option("English", "en"));
  select.value = language;
  field.append(select);
  return field;
}

function booking(value) {
  const isIntro = value === "intro";
  const title = heading(text.demo, isIntro ? text.bookingTitle : text[value + "Title"]);
  const form = document.createElement("form");
  const name = labeledInput(text.formName, "text", "name", "given-name");
  name.querySelector("input").pattern = ".*\\S.*";
  form.append(
    name,
    labeledInput(text.formEmail, "email", "email", "email"),
    languageField(),
    submitButton(text.formSubmit)
  );
  form.addEventListener("submit", event => {
    event.preventDefault();
    form.reset();
    replaceView("bookingDone");
  });
  panelContent.append(
    element("p", isIntro ? text.bookingIntro : text[value + "Text"]),
    element("p", value === "group" ? text.groupNext : text.bookingNext),
    element("p", text.formNotice, "demo-notice"),
    form
  );
  return title;
}

function checkout(value) {
  const title = heading(text.demo, text[value + "Title"]);
  const form = document.createElement("form");
  form.append(labeledInput(text.formEmail, "email", "email", "email"), submitButton(text.checkoutButton));
  form.addEventListener("submit", event => {
    event.preventDefault();
    form.reset();
    replaceView("orderDone", value);
  });
  panelContent.append(
    element("p", text[value + "Price"], "panel-price"),
    element("p", text.checkoutNotice),
    form
  );
  return title;
}

function successHeading(message) {
  const title = heading(text.demo, message);
  panelContent.prepend(document.querySelector("#success-icon").content.cloneNode(true));
  return title;
}

function bookingDone() {
  const title = successHeading(text.bookingSuccess);
  panelContent.append(element("p", text.bookingSuccessDetail));
  return title;
}

function orderDone(value) {
  const title = successHeading(text.orderSuccess);
  const download = element("a", text.sampleLabel, "button");
  const sample = text[value + "Title"] + "\n\n" + text[value + "Sample"] + "\n";
  download.href = "data:text/plain;charset=utf-8," + encodeURIComponent(sample);
  download.download = value + "-sample-" + language + ".txt";
  panelContent.append(element("p", text.orderSuccessDetail), download);
  return title;
}

const views = {
  about, start, library, product, booking, checkout, bookingDone, orderDone,
};
const wideViews = new Set(["about", "start", "library"]);
const backDestinations = {
  about: "backAbout",
  start: "backStart",
  library: "backLibrary",
  product: "backProduct",
};

function renderPanel(direction = 1) {
  const current = stack.at(-1);
  const animate = panel.open && !reducedMotion.matches;
  const previousHeight = animate ? panel.offsetHeight : 0;
  sizeAnimation?.cancel();
  contentAnimation?.cancel();

  panel.dataset.compact = String(!wideViews.has(stack[0].view));
  const destination = stack.at(-2);
  backButton.hidden = !destination;
  backLabel.textContent = text[backDestinations[destination?.view] || "panelBack"];
  const title = views[current.view](current.value);

  if (animate) {
    const nextHeight = panel.offsetHeight;
    if (previousHeight !== nextHeight) {
      sizeAnimation = panel.animate(
        [{ height: previousHeight + "px" }, { height: nextHeight + "px" }],
        { duration: 330, easing }
      );
    }
    contentAnimation = panelContent.animate(
      [{ opacity: .15, translate: "0 " + direction * 8 + "px" }, { opacity: 1, translate: "0 0" }],
      { duration: 290, easing }
    );
  }
  panel.scrollTop = current.scrollTop;
  return title;
}

function replaceView(view, value) {
  stack[stack.length - 1] = { view, value, scrollTop: 0 };
  renderPanel().focus({ preventScroll: true });
}

function openView(control) {
  if (panel.hasAttribute("data-closing")) return;
  const current = stack.at(-1);
  if (current) {
    current.scrollTop = panel.scrollTop;
    current.resume = { view: control.dataset.open, value: control.dataset.value };
  } else {
    openingControl = control;
    panel.dataset.entry = control.dataset.entry;
    setMotionTarget(0, 0);
  }
  stack.push({ view: control.dataset.open, value: control.dataset.value, scrollTop: 0 });
  const title = renderPanel();
  if (!panel.open) {
    panel.showModal();
    if (!reducedMotion.matches) {
      contentAnimation = panelContent.animate(
        [{ opacity: 0, translate: "0 6px" }, { opacity: 1, translate: "0 0" }],
        { delay: 115, duration: 235, easing, fill: "backwards" }
      );
    }
  }
  title.focus({ preventScroll: true });
}

document.addEventListener("click", event => {
  const control = event.target.closest("[data-open]");
  if (control) openView(control);
});
backButton.addEventListener("click", () => {
  if (stack.length < 2 || panel.hasAttribute("data-closing")) return;
  stack.pop();
  const title = renderPanel(-1);
  const { resume } = stack.at(-1);
  const previous = [...panelContent.querySelectorAll("[data-open]")].find(button =>
    button.dataset.open === resume?.view && button.dataset.value === resume?.value
  );
  (previous || title).focus({ preventScroll: true });
});
async function closePanel() {
  if (!panel.open || panel.hasAttribute("data-closing")) return;
  panel.setAttribute("data-closing", "");
  closeButton.focus({ preventScroll: true });
  panelContent.inert = true;

  if (!reducedMotion.matches) {
    const exit = panel.getAnimations().filter(animation =>
      animation.transitionProperty === "opacity" || animation.transitionProperty === "transform"
    );
    await Promise.allSettled(exit.map(animation => animation.finished));
  }
  panel.close();
}

closeButton.addEventListener("click", closePanel);
panel.addEventListener("cancel", event => {
  event.preventDefault();
  closePanel();
});
panel.addEventListener("click", event => {
  if (event.target !== panel) return;
  const bounds = panel.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) {
    closePanel();
  }
});
panel.addEventListener("close", () => {
  stack.length = 0;
  sizeAnimation?.cancel();
  contentAnimation?.cancel();
  panel.removeAttribute("data-closing");
  panelContent.inert = false;
  panelContent.replaceChildren();
  openingControl?.focus({ preventScroll: true });
});

languageButtons.forEach(button => {
  button.addEventListener("click", () => {
    renderLanguage(button.dataset.language);
    writePreference("valeria-language", language);
    const url = new URL(location.href);
    url.searchParams.set("lang", language);
    try {
      history.replaceState(null, "", url);
    } catch {
      // Some browsers restrict changing a local file URL.
    }
  });
});

const motionAllowed = matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
const bookingControl = document.querySelector(".float-primary");
let motionFrame;
let lastFrameTime;
let x = 0;
let y = 0;
let targetX = 0;
let targetY = 0;

function updateMotion(now) {
  const elapsed = lastFrameTime === undefined ? 16 : now - lastFrameTime;
  const blend = 1 - Math.exp(-elapsed / 125);
  lastFrameTime = now;
  x += (targetX - x) * blend;
  y += (targetY - y) * blend;

  const settled = Math.abs(targetX - x) + Math.abs(targetY - y) < .045;
  if (settled) {
    x = targetX;
    y = targetY;
    lastFrameTime = undefined;
  }
  room.style.setProperty("--x", x.toFixed(2) + "px");
  room.style.setProperty("--y", y.toFixed(2) + "px");
  room.style.setProperty("--angle-x", (-y * .16).toFixed(2) + "deg");
  room.style.setProperty("--angle-y", (x * .19).toFixed(2) + "deg");
  motionFrame = settled ? undefined : requestAnimationFrame(updateMotion);
}

function setMotionTarget(nextX, nextY) {
  targetX = nextX;
  targetY = nextY;
  if (!motionFrame && (x !== targetX || y !== targetY)) {
    motionFrame = requestAnimationFrame(updateMotion);
  }
}

function resetMagnet() {
  bookingControl.style.removeProperty("--magnet-x");
  bookingControl.style.removeProperty("--magnet-y");
}

room.addEventListener("pointermove", event => {
  if (!motionAllowed.matches || event.pointerType !== "mouse" || panel.open) return;
  setMotionTarget((event.clientX / innerWidth - .5) * 21, (event.clientY / innerHeight - .5) * 16);
});
room.addEventListener("pointerleave", () => setMotionTarget(0, 0));

bookingControl.addEventListener("pointermove", event => {
  if (!motionAllowed.matches || event.pointerType !== "mouse") return;
  const bounds = bookingControl.parentElement.getBoundingClientRect();
  const pullX = (event.clientX - bounds.left) / bounds.width - .5;
  const pullY = (event.clientY - bounds.top) / bounds.height - .5;
  bookingControl.style.setProperty("--magnet-x", (pullX * 13).toFixed(2) + "px");
  bookingControl.style.setProperty("--magnet-y", (pullY * 8).toFixed(2) + "px");
});
bookingControl.addEventListener("pointerleave", resetMagnet);
motionAllowed.addEventListener("change", () => {
  setMotionTarget(0, 0);
  resetMagnet();
});

renderLanguage(language);
