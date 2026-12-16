"use strict";
const $ = s => document.querySelector(s);
const KEY = "matya-settings", KEY_ST = "matya-stickers";
const DEFAULTS = { snow: true, anim: true };

/* ---------- хранилище ---------- */
function readJSON(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
}
function writeJSON(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch { /* приватный режим */ }
}
let settings = { ...DEFAULTS, ...readJSON(KEY, {}) };
let stickers = readJSON(KEY_ST, []);
const saveSettings = () => writeJSON(KEY, settings);

/* ---------- уведомления ---------- */
let toastTimer;
function toast(text) {
  const t = $("#toast");
  t.textContent = text;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 2400);
}

/* ---------- контент разделов ---------- */
const STORY = [
  "Была тихая новогодняя ночь в Бикини Боттом. Снег мягко опускался на ананасовый дом, а гирлянды мерцали вдоль Конч-стрит.",
  "Но утром Губка Боб и Патрик обнаружили: Новый год пропал! Ни ёлочных огней в окнах, ни подарков под ёлкой — только следы на снегу.",
  "«Нам нужна помощь!» — сказал Губка Боб. И тут из-за сугроба показалась Матя. Только она знает, где искать потерянный праздник."
];
const ACTS = ["Следы на снегу", "Ананасовая тайна", "Тропа через водоросли", "Ледяной риф", "Ночь в Красти Крабс",
  "Огни Конч-стрит", "Подарок из глубины", "Танец медуз", "Последняя ёлка", "Новый год возвращается"];
const STICKERS = {
  bob: ["🧽", "Улыбка Боба"], patrick: ["⭐", "Звезда Патрика"], present: ["🎁", "Подарок"],
  sign: ["🪧", "Табличка"], house: ["🍍", "Ананас"], day1: ["🌊", "Первый день в Бикини Боттом"]
};
let introStep = 0;

const views = {
  start: () => `<h2>Начать игру</h2><p>${STORY[introStep]}</p>
    <button class="act" data-act="next">${introStep < STORY.length - 1 ? "Дальше" : "В путь!"}</button>`,
  chapters: () => `<h2>Миры и главы</h2><p>10 актов, 60 глав. Открой акт, чтобы увидеть главы.</p>` +
    ACTS.map((a, i) => `<details><summary>Акт ${i + 1}. ${a}</summary><ul>${
      Array.from({ length: 6 }, (_, k) => `<li>Глава ${i * 6 + k + 1}</li>`).join("")}</ul></details>`).join(""),
  bonus: () => `<h2>Бонусы</h2><p>Наклейки находятся в городе: нажимай на героев, подарки и вывески.</p>
    <div class="grid">${Object.entries(STICKERS).map(([id, [ico, name]]) => stickers.includes(id)
      ? `<div class="tile"><b>${ico}</b>${name}</div>` : `<div class="tile lock"><b>❔</b>Не найдено</div>`).join("")}</div>
    <div class="grid">${["Рисунки", "Секреты", "Записи", "Доп. приключения"].map(n =>
      `<div class="tile lock"><b>🔒</b>${n}<br>скоро</div>`).join("")}</div>
    <p>Найдено наклеек: ${stickers.length} из ${Object.keys(STICKERS).length}</p>`,
  settings: () => `<h2>Настройки</h2>
    <div class="row">Снег<button class="sw" data-act="snow" aria-pressed="${settings.snow}" aria-label="Снег"></button></div>
    <div class="row">Анимации<button class="sw" data-act="anim" aria-pressed="${settings.anim}" aria-label="Анимации"></button></div>
    <div class="row">Полноэкранный режим<button class="act" data-act="fs">Включить</button></div>
    <button class="act alt" data-act="reset">Сбросить настройки</button>`
};

/* ---------- модальное окно ---------- */
let current = null;
function openModal(name) {
  current = name;
  if (name === "start") introStep = 0;
  renderModal();
  const m = $("#modal");
  m.hidden = false;
  requestAnimationFrame(() => m.classList.add("open"));
}
function renderModal() { $("#mbody").innerHTML = views[current](); }
function closeModal() {
  const m = $("#modal");
  if (m.hidden) return;
  m.classList.remove("open");
  setTimeout(() => { if (!m.classList.contains("open")) m.hidden = true; }, 260);
}

/* ---------- настройки ---------- */
function applySettings() {
  document.body.classList.toggle("no-anim", !settings.anim);
  syncFx();
}
function toggleSetting(key) {
  settings[key] = !settings[key];
  saveSettings(); applySettings(); renderModal();
}
function toggleFullscreen() {
  if (!document.fullscreenEnabled) return toast("Твой браузер не поддерживает полноэкранный режим.");
  const p = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
  p.catch(() => toast("Не удалось открыть полноэкранный режим."));
}
function resetSettings() {
  settings = { ...DEFAULTS };
  saveSettings(); applySettings(); renderModal();
  toast("Настройки сброшены.");
}

/* ---------- действия внутри окна ---------- */
const actions = {
  snow: () => toggleSetting("snow"),
  anim: () => toggleSetting("anim"),
  fs: toggleFullscreen,
  reset: resetSettings,
  next() {
    if (introStep < STORY.length - 1) { introStep++; renderModal(); }
    else { location.href = "chapter1/index.html"; }
  }
};
$("#modal").addEventListener("click", e => {
  if (e.target.id === "modal" || e.target.closest("[data-close]")) return closeModal();
  const btn = e.target.closest("[data-act]");
  if (btn) actions[btn.dataset.act]?.();
});
document.querySelector(".board").addEventListener("click", e => {
  const b = e.target.closest("[data-open]");
  if (b) openModal(b.dataset.open);
});
document.addEventListener("keydown", e => { if (e.key === "Escape") closeModal(); });

/* ---------- пасхалки ---------- */
const EGG_TEXT = {
  bob: "Губка Боб: «Я готов!»", patrick: "Патрик: «Это Новый год или обед?»",
  present: "Подарок пока нельзя открывать!", sign: "Конч-стрит. Дом 124.", house: "Ананас сегодня дома."
};
$("#scene").addEventListener("click", e => {
  const egg = e.target.closest("[data-egg]");
  if (!egg) return;
  const id = egg.dataset.egg;
  egg.classList.remove("hop"); void egg.getBoundingClientRect(); egg.classList.add("hop");
  let msg = EGG_TEXT[id];
  if (!stickers.includes(id)) { stickers.push(id); writeJSON(KEY_ST, stickers); msg += " Новая наклейка в бонусах!"; }
  toast(msg);
});
$("#scene").style.pointerEvents = "auto";

/* ---------- viewBox под вертикальные экраны ---------- */
function fitScene() {
  const portrait = innerHeight > innerWidth, s = $("#scene");
  s.setAttribute("viewBox", portrait ? "400 0 800 900" : "0 0 1600 900");
  s.setAttribute("preserveAspectRatio", portrait ? "xMidYMax meet" : "xMidYMid slice");
}

/* ---------- снег и пузырьки ---------- */
const cv = $("#fx"), ctx = cv.getContext("2d");
let flakes = [], bubbles = [], raf = 0, W = 0, H = 0;
function resizeFx() {
  const d = Math.min(devicePixelRatio || 1, 2);
  W = innerWidth; H = innerHeight;
  cv.width = W * d; cv.height = H * d;
  ctx.setTransform(d, 0, 0, d, 0, 0);
  const n = W < 600 ? 60 : 130;
  flakes = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * H, r: 1.5 + Math.random() * 3, v: .4 + Math.random() * 1.1, p: Math.random() * 6 }));
  bubbles = Array.from({ length: W < 600 ? 12 : 24 }, () => ({ x: Math.random() * W, y: Math.random() * H, r: 3 + Math.random() * 8, v: .3 + Math.random() * .8, p: Math.random() * 6 }));
}
function frame(t) {
  ctx.clearRect(0, 0, W, H);
  if (settings.snow) {
    ctx.fillStyle = "rgba(255,255,255,.9)";
    for (const f of flakes) {
      f.y += f.v; f.x += Math.sin(t / 1200 + f.p) * .4;
      if (f.y > H + 5) { f.y = -5; f.x = Math.random() * W; }
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.283); ctx.fill();
    }
  }
  if (settings.anim) {
    ctx.strokeStyle = "rgba(255,255,255,.7)"; ctx.lineWidth = 1.5;
    for (const b of bubbles) {
      b.y -= b.v; b.x += Math.sin(t / 900 + b.p) * .3;
      if (b.y < -10) { b.y = H + 10; b.x = Math.random() * W; }
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 6.283); ctx.stroke();
    }
  }
  raf = requestAnimationFrame(frame);
}
function syncFx() {
  cancelAnimationFrame(raf); raf = 0;
  ctx.clearRect(0, 0, W, H);
  if (settings.snow || settings.anim) raf = requestAnimationFrame(frame);
}

/* ---------- запуск ---------- */
addEventListener("resize", () => { fitScene(); resizeFx(); });
fitScene(); resizeFx(); applySettings();
