'use strict';
(() => {
const $ = s => document.querySelector(s);
const cv = $('#ch52-cv'), g = cv.getContext('2d');
const hud = $('#ch52-hud'), overlay = $('#ch52-overlay'), card = $('#ch52-card');
const W = 960, H = 540, TAU = Math.PI * 2, KEY = 'ch52_progress';

const EP = [
  { name: 'Вход в мир снов', place: 'Главный вход фабрики', intro: 'Матя и Арина прилетели к огромной фабрике снов. Ворота закрыты, механизм отключён. Нужно найти три энергетических элемента и запустить вход.', task: 'Найди 3 элемента и установи их в гнёзда, затем активируй выключатель.', hint: 'Элементы светятся рядом с трубами и на площадке. Подойди и нажми E, затем подойди к пустому гнезду.', kind: 'energy' },
  { name: 'Бутылочки воспоминаний', place: 'Склад снов', intro: 'На складе прозрачные бутылочки с пузырьками. Символы перепутаны — разложи их по контейнерам.', task: 'Перетащи мышью каждую бутылочку в контейнер с тем же символом (или подойди и нажми E).', hint: 'Мышь: зажми бутылочку → тащи к контейнеру ★ ☁ ☽ ♥. Клавиатура: подойди к бутылочке, E взять, подойди к контейнеру, E положить.', kind: 'bottles' },
  { name: 'Сон наизнанку', place: 'Комната перевёрнутых размеров', intro: 'Здесь нарушены размеры. Подгони три предмета кнопками + и −.', task: 'Куб и блок — уменьши, платформу — увеличь.', hint: 'Кликни по предмету, потом жми + или −. Нужна галочка у всех трёх.', kind: 'resize' },
  { name: 'Конвейер безумия', place: 'Производственный цех', intro: 'Три ленты везут сны не в ту сторону. Направь их к контейнерам.', task: 'Кликни по каждой ленте — она пойдёт вправо к контейнеру.', hint: 'Один клик по ленте = направление ▶. Подожди, пока бутылочка доедет.', kind: 'conveyor' },
  { name: 'Комната кошмаров', place: 'Тёмное хранилище', intro: 'В темноте прячутся тени. Зажги три источника света — и путь откроется сам.', task: 'Подойди к трём лампам и нажми E.', hint: 'Большие зоны у ламп. После третьей свет зажжётся автоматически.', kind: 'lights' },
  { name: 'Последний сон', place: 'Центральный зал', intro: 'Машина почти готова. Осталось два ядра, две точки линии и один запуск.', task: 'Вставь 2 ядра, коснись 2 точек, нажми ЗАПУСК.', hint: 'E у ядра → E у слота → E у точек сверху → E на кнопке ЗАПУСК.', kind: 'core' }
];

let S = { ep: 1, done: [], muted: false, vol: 0.55, items: [], sockets: [], flags: {} };
try { Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };

let scene = 'menu', T = 0, last = 0, keys = {}, toast = '', toastT = 0;
let task = null, drag = null, pointer = { x: 0, y: 0, down: false };
let player = { x: 220, y: 420, walk: 0, dir: 1, moving: false, cheer: 0, use: 0 };
let arinaPos = { x: 300, y: 420, walk: 0, dir: 1 };
const A = { walk: 0, dir: 1 }, P = { moving: false, walk: 0, dir: 1, cheer: 0, use: 0 };
let ac = null, started = false;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const circle = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
const rect = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const txt = (t, x, y, size = 18, c = '#efe8ff') => {
  g.fillStyle = c; g.font = `900 ${size}px Nunito,system-ui,sans-serif`;
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y); g.textAlign = 'left';
};
const roundRect = (x, y, w, h, r, c) => {
  g.fillStyle = c; g.beginPath();
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); g.fill();
};

/* ---------- Audio (Web Audio, after user gesture) ---------- */
function ensureAudio() {
  if (ac) return;
  try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { ac = null; }
}
function tone(freq, dur = 0.08, type = 'sine', vol = 0.08) {
  if (!ac || S.muted) return;
  const o = ac.createOscillator(), a = ac.createGain();
  o.type = type; o.frequency.value = freq;
  a.gain.value = vol * S.vol;
  a.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
  o.connect(a).connect(ac.destination); o.start(); o.stop(ac.currentTime + dur);
}
const SFX = {
  click: () => tone(520, 0.06, 'triangle', 0.06),
  ok: () => { tone(440, 0.08); setTimeout(() => tone(660, 0.1), 70); },
  bad: () => tone(180, 0.12, 'sawtooth', 0.05),
  place: () => tone(360, 0.07, 'square', 0.05),
  bubble: () => tone(700 + Math.random() * 200, 0.05, 'sine', 0.04),
  power: () => { tone(220, 0.15, 'sawtooth', 0.05); setTimeout(() => tone(440, 0.2, 'sine', 0.06), 100); },
  win: () => { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.15, 'sine', 0.07), i * 90)); }
};

/* ---------- Characters (approved models from ch49–51) ---------- */
function arina(x, y) {
  const w = Math.sin(A.walk), OUT = '#4a2318';
  const paint = (c, z = 2) => { g.fillStyle = c; g.fill(); g.strokeStyle = OUT; g.lineWidth = z; g.stroke(); };
  const E = (a, b, rx, ry, c, z = 2) => { g.beginPath(); g.ellipse(a, b, rx, ry, 0, 0, TAU); z ? paint(c, z) : (g.fillStyle = c, g.fill()); };
  const path = (d, c, z) => { const q = new Path2D(d); g.fillStyle = c; g.fill(q); g.strokeStyle = OUT; g.lineWidth = z || 2; g.stroke(q); };
  const line = (d, c, z) => { g.strokeStyle = c; g.lineWidth = z; g.lineCap = 'round'; g.stroke(new Path2D(d)); };
  g.save(); g.translate(x, y); E(0, 3, 22, 6, '#0004', 0); g.translate(0, -Math.abs(w) * 3); g.scale(A.dir, 1);
  const hair = g.createLinearGradient(0, -125, 0, -25); hair.addColorStop(0, '#f8dc8c'); hair.addColorStop(1, '#d9a04e');
  path('M0 -124 C-30 -124 -38 -100 -34 -82 C-46 -70 -30 -60 -40 -48 C-50 -36 -34 -28 -24 -24 C-20 -34 -14 -34 -8 -30 L8 -30 C14 -34 20 -34 24 -24 C34 -28 50 -36 40 -48 C30 -60 46 -70 34 -82 C38 -100 30 -124 0 -124Z', hair, 2.5);
  line('M-30 -76 Q-22 -64 -31 -50 Q-36 -40 -28 -32', '#fff2b8', 2); line('M30 -76 Q22 -64 31 -50 Q36 -40 28 -32', '#fff2b8', 2);
  [[-9, -w * 6], [2, w * 6]].forEach(([a, k]) => { g.beginPath(); g.roundRect(a + k, -26, 7, 24, 3); paint('#3b3355'); E(a + k + 4, -2, 6, 4, '#5a2a3a'); });
  [-1, 1].forEach(k => { const hy = -30 + w * k * 5; line(`M${k * 13} -58 L${k * 25} ${hy}`, '#7b3fb5', 11); line(`M${k * 13} -58 L${k * 25} ${hy}`, '#d63b3b', 7); E(k * 26, hy + 4, 4, 4, '#ffe0c7', 1.5); });
  g.beginPath(); g.moveTo(-13, -64); g.lineTo(13, -64); g.lineTo(18, -24); g.lineTo(-18, -24); g.closePath(); paint('#d63b3b');
  line('M-7 -62 L-9 -26 M7 -62 L9 -26 M-15 -44 L15 -44 M-17 -32 L17 -32', '#2a1a1a', 2.5);
  E(0, -90, 24, 23, '#ffe6d0', 2.5);
  path('M-25 -92 C-27 -120 27 -120 25 -92 C16 -102 10 -100 6 -109 C0 -99 -12 -98 -25 -92Z', hair);
  [-1, 1].forEach(k => {
    E(k * 11, -88, 7, 8, '#fff', 0); E(k * 11, -87, 5, 6.5, '#1fbfae', 0); E(k * 11, -86, 2.5, 3.5, '#0b4a46', 0); E(k * 11 + 2, -90, 2, 2, '#fff', 0);
    g.beginPath(); g.ellipse(k * 11, -88, 10, 10, 0, 0, TAU); g.strokeStyle = '#ff3f9e'; g.lineWidth = 2.5; g.stroke();
    E(k * 20, -96, 3, 3, '#3ecf6a', 1); E(k * 17, -78, 4, 2.5, '#ff8fa855', 0);
  });
  line('M-1 -89 Q0 -92 1 -89', '#ff3f9e', 2.5);
  path('M-7 -77 Q0 -66 7 -77 Q0 -75 -7 -77Z', '#8d2b3a', 1.5); g.fillStyle = '#fff'; g.fillRect(-1.5, -76, 3.5, 3);
  path('M0 -63 L-15 -71 Q-19 -61 -14 -53 Z', '#c21f2b'); path('M0 -63 L15 -71 Q19 -61 14 -53 Z', '#c21f2b'); E(0, -62, 4, 4, '#8d1020');
  for (let i = 0; i < 5; i++) E(5 + Math.cos(i * TAU / 5) * 5, -118 + Math.sin(i * TAU / 5) * 5, 4, 4, '#9b3d2e', 1.5);
  E(5, -118, 3, 3, '#e9a15f', 0);
  g.restore();
}

function matya(x, y) {
  const w = P.moving ? Math.sin(P.walk) : 0;
  const joy = P.cheer > 0, b = joy ? Math.abs(Math.sin(T * 10)) * 14 : Math.abs(w) * 4;
  g.save(); g.translate(x, y); circle(0, 2, 14, '#0005'); g.translate(0, -b); g.scale(P.dir, 1);
  const line = (a, b2, c, d, col, z) => { g.strokeStyle = col; g.lineWidth = z; g.lineCap = 'round'; g.beginPath(); g.moveTo(a, b2); g.lineTo(c, d); g.stroke(); };
  line(-6, -20, -6 - w * 9, 0, '#192957', 8); line(6, -20, 6 + w * 9, 0, '#192957', 8);
  g.fillStyle = '#ff5fa2'; g.beginPath(); g.roundRect(-15, -47, 30, 30, 8); g.fill();
  line(-13, -40, -22, joy ? -60 : -24 + w * 6, '#ff5fa2', 7);
  line(13, -40, P.use > 0 ? 30 : 22, joy ? -60 : P.use > 0 ? -40 : -24 - w * 6, '#ff5fa2', 7);
  [[-7, -35], [7, -28]].forEach(([a, c]) => txt('★', a, c, 11, '#ffd93b'));
  [[-15, -70], [15, -70], [-17, -60], [17, -60], [-12, -77], [12, -77], [-13, -51], [13, -51]].forEach(([a, c]) => circle(a, c, 8, '#c99b62'));
  circle(0, -62, 16, '#f7c59f'); circle(-5, -74, 8, '#c99b62'); circle(5, -74, 8, '#c99b62');
  [-6, 7].forEach(a => { circle(a, -62, 5, '#fff'); circle(a + 1, -62, 3, '#6b3e1e'); });
  g.strokeStyle = '#5a2a2a'; g.lineWidth = 2; g.beginPath(); g.arc(1, -55, 5, 0.2, 2.9); g.stroke();
  g.fillStyle = '#ff5fa2'; g.beginPath(); g.moveTo(-4, -78); g.lineTo(14, -75); g.lineTo(9, -97); g.fill();
  line(1, -84, 11, -83, '#ffd93b', 3); circle(9, -97, 4, '#fff');
  g.restore();
}

/* ---------- UI ---------- */
function showToast(m, t = 2.2) { toast = m; toastT = t; }
function showCard(title, body, actions) {
  overlay.hidden = false;
  card.innerHTML = `<h2>${title}</h2><p>${body}</p><div class="ch52-card-actions"></div>`;
  const box = card.querySelector('.ch52-card-actions');
  (actions || []).forEach(a => {
    const b = document.createElement('button');
    b.textContent = a.text;
    if (a.secondary) b.className = 'secondary';
    b.onclick = () => { SFX.click(); a.fn(); };
    box.appendChild(b);
  });
}
function hideCard() { overlay.hidden = true; card.innerHTML = ''; }

function menu() {
  scene = 'menu';
  showCard('Глава 52. Фабрика забытых снов',
    `Матя и Арина продолжают путь на летающей платформе и попадают на странную фабрику, где производят сны.<br><br>
    Конвейеры сломались, пузырьки перепутаны, а центральная машина молчит.<br><br>
    <b>Эпизод ${S.ep} из 6</b> · пройдено: ${S.done.length}`,
    [
      { text: S.done.length ? 'Продолжить' : 'Начать', fn: () => { hideCard(); startEpisode(); } },
      { text: S.muted ? 'Звук: выкл' : 'Звук: вкл', secondary: true, fn: () => { S.muted = !S.muted; save(); menu(); } },
      { text: 'Сбросить прогресс', secondary: true, fn: () => { S = { ep: 1, done: [], muted: S.muted, vol: S.vol, items: [], sockets: [], flags: {} }; save(); menu(); } }
    ]);
}

function pause() {
  showCard('Пауза', `Эпизод ${S.ep}: <b>${EP[S.ep - 1].name}</b><br>${EP[S.ep - 1].task}`, [
    { text: 'Продолжить', fn: () => hideCard() },
    { text: S.muted ? 'Включить звук' : 'Выключить звук', secondary: true, fn: () => { S.muted = !S.muted; save(); pause(); } },
    { text: 'В меню главы', secondary: true, fn: () => { hideCard(); menu(); } }
  ]);
}

function startEpisode() {
  const ep = EP[S.ep - 1];
  scene = 'intro';
  player.x = 200; player.y = 430; player.cheer = 0;
  arinaPos.x = 280; arinaPos.y = 430;
  task = makeTask(ep.kind);
  showCard(ep.name, `${ep.intro}<br><br><b>Задание:</b> ${ep.task}`, [
    { text: 'В путь!', fn: () => {
      hideCard(); scene = 'play';
      const tip = ep.kind === 'bottles'
        ? 'Мышь: зажми бутылочку и тащи в контейнер · или подойди и нажми E'
        : 'E — действие · Esc — пауза';
      showToast(tip, 3.5);
    } }
  ]);
  save();
}

function completeEpisode() {
  const n = S.ep;
  if (!S.done.includes(n)) S.done.push(n);
  SFX.win();
  save();
  player.cheer = 2;
  showCard('Получилось! ✨', n === 6
    ? 'Центральная машина снова гудит. Фабрика снов ожила!'
    : 'Эпизод пройден. Матя и Арина идут дальше по фабрике.', [
    {
      text: n < 6 ? 'Следующий эпизод' : 'Завершить главу',
      fn: () => {
        hideCard();
        if (n < 6) { S.ep = n + 1; save(); startEpisode(); }
        else finish();
      }
    }
  ]);
}

function finish() {
  scene = 'ending';
  save();
  showCard('Глава 52 завершена!',
    `Фабрика оживает: конвейеры бегут, резервуары наполняются светящимися пузырьками, из труб вылетают разноцветные частицы.<br><br>
    Матя и Арина замечают необычную бутылочку. Внутри — маленький сон: две девочки на летающей платформе путешествуют между мирами.<br><br>
    Они забирают бутылочку с собой и улетают через открывшийся портал.<br><br>
    <b>«Даже забытые сны могут однажды ожить».</b>`,
    [
      {
        text: 'Продолжить путешествие',
        fn: () => {
          try {
            if (window.parent && window.parent !== window && typeof window.parent.onChapterCompleted === 'function') {
              window.parent.onChapterCompleted(52, { completed: true, chapter: 52, done: S.done.slice() });
            }
          } catch (e) {}
          location.href = '../chapter53/index.html';
        }
      },
      { text: 'В меню', secondary: true, fn: menu }
    ]);
}

/* ---------- Task factories ---------- */
function makeTask(kind) {
  if (kind === 'energy') {
    return {
      kind, step: 0,
      picks: [
        { id: 0, x: 120, y: 360, got: false, label: '⚡' },
        { id: 1, x: 480, y: 300, got: false, label: '⚡' },
        { id: 2, x: 780, y: 380, got: false, label: '⚡' }
      ],
      sockets: [
        { id: 0, x: 360, y: 250, filled: false },
        { id: 1, x: 480, y: 250, filled: false },
        { id: 2, x: 600, y: 250, filled: false }
      ],
      holding: null, switchOn: false, conveyor: false
    };
  }
  if (kind === 'bottles') {
    // Логика по key (star/cloud/moon/heart), символы только для отрисовки
    const types = [
      { key: 'star', sym: '★', color: '#ff8fab' },
      { key: 'cloud', sym: '☁', color: '#7ec8ff' },
      { key: 'moon', sym: '☽', color: '#c4b5fd' },
      { key: 'heart', sym: '♥', color: '#fde68a' }
    ];
    const bottles = [];
    for (let i = 0; i < 8; i++) {
      const t = types[i % 4];
      bottles.push({
        id: i,
        key: t.key,
        sym: t.sym,
        color: t.color,
        x: 120 + (i % 4) * 100,
        y: 200 + Math.floor(i / 4) * 90,
        placed: -1
      });
    }
    return {
      kind,
      bottles,
      bins: types.map((t, i) => ({
        key: t.key,
        sym: t.sym,
        color: t.color,
        x: 140 + i * 220,
        y: 420,
        w: 160,
        h: 90
      })),
      dragId: null,
      selectedId: null,
      holdingBottle: null
    };
  }
  if (kind === 'resize') {
    // У каждого предмета свои кнопки +/−
    return {
      kind,
      objects: [
        { id: 'cube', x: 200, y: 300, base: 50, scale: 1.0, min: 0.4, max: 1.8, target: 'small', label: 'Куб', done: false },
        { id: 'plat', x: 480, y: 300, base: 60, scale: 0.8, min: 0.4, max: 2.0, target: 'big', label: 'Платформа', done: false },
        { id: 'gate', x: 760, y: 300, base: 50, scale: 1.0, min: 0.4, max: 1.8, target: 'small', label: 'Блок', done: false }
      ],
      selected: 0
    };
  }
  if (kind === 'conveyor') {
    // Легко: 3 предмета, медленно, все ленты сразу можно направить вправо одним кликом
    return {
      kind, t: 0,
      belts: [
        { id: 0, dir: -1, y: 220 },
        { id: 1, dir: -1, y: 320 },
        { id: 2, dir: -1, y: 420 }
      ],
      items: [
        { belt: 0, x: 100, target: 0, color: '#ff8fab', sym: '★', done: false },
        { belt: 1, x: 100, target: 1, color: '#7ec8ff', sym: '☁', done: false },
        { belt: 2, x: 100, target: 2, color: '#c4b5fd', sym: '☽', done: false }
      ],
      bins: [
        { x: 860, y: 220, sym: '★', count: 0, need: 1 },
        { x: 860, y: 320, sym: '☁', count: 0, need: 1 },
        { x: 860, y: 420, sym: '☽', count: 0, need: 1 }
      ],
      done: false
    };
  }
  if (kind === 'lights') {
    // Легко: большие зоны, после 3 ламп прожектор включается сам
    return {
      kind,
      lamps: [
        { x: 200, y: 320, on: false },
        { x: 480, y: 280, on: false },
        { x: 760, y: 320, on: false }
      ],
      projector: { x: 480, y: 430, on: false },
      shadows: [
        { x: 340, y: 400, clear: false },
        { x: 480, y: 410, clear: false },
        { x: 620, y: 400, clear: false }
      ],
      doorOpen: false
    };
  }
  // core — легко: 2 ядра, 2 точки линии, 1 переключатель
  return {
    kind,
    cores: [
      { x: 180, y: 380, got: false, placed: false },
      { x: 780, y: 380, got: false, placed: false }
    ],
    slots: [
      { x: 420, y: 250, filled: false },
      { x: 540, y: 250, filled: false }
    ],
    holding: null,
    nodes: [
      { x: 360, y: 160, linked: false },
      { x: 600, y: 160, linked: false }
    ],
    linkAt: 0,
    switches: [
      { x: 480, y: 420, on: false }
    ],
    coreOn: false
  };
}

/* ---------- Interaction ---------- */
function near(ax, ay, bx, by, r = 48) { return Math.hypot(ax - bx, ay - by) < r; }

function binHit(bin, x, y) {
  return x >= bin.x - bin.w / 2 && x <= bin.x + bin.w / 2 &&
    y >= bin.y - bin.h / 2 && y <= bin.y + bin.h / 2;
}

function tryPlaceBottle(b, bi) {
  if (!task || !b || b.placed >= 0) return false;
  const bin = task.bins[bi];
  if (!bin) return false;
  // Сравниваем по key, не по символу Unicode
  if (b.key === bin.key) {
    const already = task.bottles.filter(q => q.placed === bi).length;
    b.placed = bi;
    b.x = bin.x - 25 + already * 28;
    b.y = bin.y - 10;
    task.holdingBottle = null;
    task.selectedId = null;
    task.dragId = null;
    SFX.ok();
    showToast('Верно: ' + b.sym);
    if (task.bottles.every(x => x.placed >= 0)) setTimeout(completeEpisode, 450);
    return true;
  }
  SFX.bad();
  showToast('Не сюда — этой бутылочке нужен контейнер ' + b.sym);
  return false;
}

function tryInteract() {
  if (!task || scene !== 'play') return;
  const px = player.x, py = player.y;
  P.use = 0.35;
  SFX.click();

  if (task.kind === 'bottles') {
    // E: взять ближайшую бутылочку или положить в ближайший контейнер
    if (task.holdingBottle == null && task.selectedId == null) {
      let best = null, bd = 80;
      task.bottles.forEach(b => {
        if (b.placed >= 0) return;
        const d = Math.hypot(px - b.x, py - b.y);
        if (d < bd) { bd = d; best = b; }
      });
      if (best) {
        task.holdingBottle = best.id;
        task.selectedId = best.id;
        SFX.place();
        showToast('Взяли ' + best.sym + ' — подойди к такому же контейнеру и нажми E');
        return;
      }
      showToast('Подойди к бутылочке (или кликни по ней мышью)');
      return;
    }
    const hid = task.holdingBottle != null ? task.holdingBottle : task.selectedId;
    const b = task.bottles.find(o => o.id === hid);
    if (b && b.placed < 0) {
      let best = -1, bd = 120;
      task.bins.forEach((bin, bi) => {
        const d = Math.hypot(px - bin.x, py - bin.y);
        if (d < bd) { bd = d; best = bi; }
      });
      if (best >= 0) tryPlaceBottle(b, best);
      else showToast('Ближе к контейнеру ' + b.sym);
    }
    return;
  }

  if (task.kind === 'energy') {
    if (task.holding == null) {
      for (const p of task.picks) {
        if (!p.got && near(px, py, p.x, p.y, 55)) {
          p.got = true; task.holding = p.id; SFX.place();
          showToast('Элемент взят! Отнеси к гнезду.');
          return;
        }
      }
    } else {
      for (const s of task.sockets) {
        if (!s.filled && near(px, py, s.x, s.y, 50)) {
          s.filled = true; task.holding = null; SFX.ok();
          showToast('Элемент установлен.');
          return;
        }
      }
    }
    if (task.sockets.every(s => s.filled) && !task.switchOn && near(px, py, 480, 180, 55)) {
      task.switchOn = true; SFX.power(); showToast('Выключатель включён!');
      return;
    }
    if (task.switchOn && !task.conveyor && near(px, py, 480, 120, 60)) {
      task.conveyor = true; SFX.win();
      setTimeout(completeEpisode, 500);
    }
  }

  if (task.kind === 'resize') {
    // E у предмета = один шаг в нужную сторону (ещё проще)
    let best = -1, bd = 999;
    task.objects.forEach((o, i) => {
      if (o.done) return;
      const d = Math.hypot(px - o.x, py - (o.y + 40));
      if (d < bd && d < 100) { bd = d; best = i; }
    });
    if (best >= 0) {
      const o = task.objects[best];
      task.selected = best;
      if (o.target === 'small') o.scale = clamp(o.scale - 0.35, o.min, o.max);
      else o.scale = clamp(o.scale + 0.35, o.min, o.max);
      SFX.click();
      checkResize();
      showToast(o.done ? o.label + ' готов ✓' : o.label + ' · ещё раз E или кнопку');
    }
  }

  if (task.kind === 'lights') {
    for (const L of task.lamps) {
      if (!L.on && near(px, py, L.x, L.y, 80)) {
        L.on = true; SFX.power(); showToast('Свет включён!');
        updateShadows();
        // После всех ламп прожектор и выход включаются сами
        if (task.lamps.every(l => l.on)) {
          task.projector.on = true;
          task.shadows.forEach(s => s.clear = true);
          task.doorOpen = true;
          SFX.win();
          showToast('Прожектор зажёгся! Путь свободен');
          setTimeout(completeEpisode, 600);
        }
        return;
      }
    }
  }

  if (task.kind === 'core') {
    if (task.holding == null) {
      for (const c of task.cores) {
        if (!c.got && near(px, py, c.x, c.y, 70)) {
          c.got = true; task.holding = c; SFX.place(); showToast('Ядро взято — отнеси к слоту в машине');
          return;
        }
      }
    } else {
      for (const s of task.slots) {
        if (!s.filled && near(px, py, s.x, s.y, 60)) {
          s.filled = true; task.holding.placed = true; task.holding = null; SFX.ok();
          showToast(task.slots.every(x => x.filled) ? 'Ядра на месте — коснись светящихся точек' : 'Ядро установлено');
          return;
        }
      }
    }
    if (task.slots.every(s => s.filled) && task.linkAt < task.nodes.length) {
      // Можно активировать любую ещё не связанную точку (не строго по порядку)
      for (let i = 0; i < task.nodes.length; i++) {
        const n = task.nodes[i];
        if (!n.linked && near(px, py, n.x, n.y, 55)) {
          n.linked = true; task.linkAt++; SFX.place();
          showToast(task.linkAt >= task.nodes.length ? 'Линии готовы — нажми переключатель' : 'Точка подключена');
          return;
        }
      }
    }
    if (task.linkAt >= task.nodes.length) {
      for (const sw of task.switches) {
        if (!sw.on && near(px, py, sw.x, sw.y, 70)) {
          sw.on = true; task.coreOn = true; SFX.win();
          showToast('Ядро запущено!');
          setTimeout(completeEpisode, 500);
          return;
        }
      }
    }
  }
}

function updateShadows() {
  if (!task || task.kind !== 'lights') return;
  const onLamps = task.lamps.filter(l => l.on);
  task.shadows.forEach(s => {
    // Большой радиус — тень уходит легко
    s.clear = onLamps.some(l => Math.hypot(l.x - s.x, l.y - s.y) < 220);
  });
}

/* ---------- Minigame input (mouse) ---------- */
function onPointer(x, y, down, up) {
  pointer.x = x; pointer.y = y;
  if (!task || scene !== 'play') return;

  if (task.kind === 'bottles') {
    // 1) Клик по бутылочке = выбрать
    // 2) Клик по контейнеру = положить выбранную
    // 3) Зажать и тащить = drag-and-drop
    if (down) {
      // клик по контейнеру, если что-то выбрано
      const heldId = task.dragId != null ? task.dragId
        : task.holdingBottle != null ? task.holdingBottle
        : task.selectedId;
      if (heldId != null) {
        const b = task.bottles.find(o => o.id === heldId);
        if (b && b.placed < 0) {
          for (let bi = 0; bi < task.bins.length; bi++) {
            if (binHit(task.bins[bi], x, y)) {
              tryPlaceBottle(b, bi);
              return;
            }
          }
        }
      }
      // захват бутылочки
      for (let i = task.bottles.length - 1; i >= 0; i--) {
        const b = task.bottles[i];
        if (b.placed < 0 && Math.hypot(x - b.x, y - b.y) < 48) {
          task.dragId = b.id;
          task.selectedId = b.id;
          task.holdingBottle = null;
          drag = b;
          SFX.click();
          showToast('Тащи к контейнеру ' + b.sym + ' или кликни по нему');
          return;
        }
      }
    }
    if (up && task.dragId != null) {
      const b = task.bottles.find(o => o.id === task.dragId);
      if (b && b.placed < 0) {
        let hit = false;
        for (let bi = 0; bi < task.bins.length; bi++) {
          if (binHit(task.bins[bi], x, y)) {
            hit = true;
            tryPlaceBottle(b, bi);
            break;
          }
        }
        if (!hit) {
          // оставить выбранной для второго клика по контейнеру
          task.selectedId = b.id;
          showToast('Выбрана ' + b.sym + ' — кликни по контейнеру ' + b.sym);
        }
      }
      task.dragId = null;
      drag = null;
    }
    if (pointer.down && task.dragId != null) {
      const b = task.bottles.find(o => o.id === task.dragId);
      if (b && b.placed < 0) { b.x = x; b.y = y; }
    }
  }

  if (task.kind === 'resize' && down) {
    // Кнопки +/− под каждым предметом
    for (let i = 0; i < task.objects.length; i++) {
      const o = task.objects[i];
      const by = o.y + 70;
      // кнопка +
      if (x >= o.x - 55 && x <= o.x - 5 && y >= by && y <= by + 44) {
        task.selected = i;
        o.scale = clamp(o.scale + 0.35, o.min, o.max);
        SFX.click(); checkResize();
        showToast(o.label + ' ×' + o.scale.toFixed(1) + (o.done ? ' ✓' : ''));
        return;
      }
      // кнопка −
      if (x >= o.x + 5 && x <= o.x + 55 && y >= by && y <= by + 44) {
        task.selected = i;
        o.scale = clamp(o.scale - 0.35, o.min, o.max);
        SFX.click(); checkResize();
        showToast(o.label + ' ×' + o.scale.toFixed(1) + (o.done ? ' ✓' : ''));
        return;
      }
      // клик по самому предмету = шаг в нужную сторону
      const s = o.base * o.scale;
      const cx = o.x, cy = o.y - s / 2;
      if (Math.hypot(x - cx, y - cy) < Math.max(36, s * 0.7)) {
        task.selected = i;
        if (o.target === 'small') o.scale = clamp(o.scale - 0.35, o.min, o.max);
        else o.scale = clamp(o.scale + 0.35, o.min, o.max);
        SFX.click(); checkResize();
        showToast(o.done ? o.label + ' готов ✓' : o.label + ' · кликай ещё или жми кнопки');
        return;
      }
    }
  }

  if (task.kind === 'conveyor' && down) {
    // Клик по ленте — направить вправо (к контейнерам). Повторный клик тоже оставляет вправо.
    let hit = false;
    task.belts.forEach(b => {
      if (Math.abs(y - b.y) < 36 && x > 50 && x < 840) {
        b.dir = 1; // всегда в сторону контейнеров — проще
        hit = true;
      }
    });
    if (hit) {
      SFX.click();
      showToast('Лента направлена к контейнеру ▶');
    }
  }
}

function checkResize() {
  if (!task || task.kind !== 'resize') return;
  task.objects.forEach(o => {
    if (o.target === 'small') o.done = o.scale <= 0.8;
    else o.done = o.scale >= 1.1;
  });
  if (task.objects.every(o => o.done)) {
    showToast('Все размеры верные!');
    setTimeout(completeEpisode, 450);
  }
}

/* ---------- Update ---------- */
function update(dt) {
  T += dt;
  if (toastT > 0) toastT -= dt;
  if (P.cheer > 0) P.cheer -= dt;
  if (P.use > 0) P.use -= dt;
  player.cheer = P.cheer;

  if (scene !== 'play' || !task) return;

  // movement
  const run = keys.ShiftLeft || keys.ShiftRight;
  const dx = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0);
  const dy = (keys.ArrowDown || keys.KeyS ? 1 : 0) - (keys.ArrowUp || keys.KeyW ? 1 : 0);
  P.moving = !!(dx || dy);
  player.moving = P.moving;
  if (P.moving) {
    const sp = (run ? 280 : 170) * dt / (Math.hypot(dx, dy) || 1);
    player.x = clamp(player.x + dx * sp, 40, W - 40);
    player.y = clamp(player.y + dy * sp, 120, H - 30);
    if (dx) { P.dir = dx; player.dir = dx; }
    P.walk += dt * 10;
    player.walk = P.walk;
  }
  // Arina follows
  const tx = player.x - 70 * P.dir, ty = player.y;
  arinaPos.x += (tx - arinaPos.x) * Math.min(1, 4 * dt);
  arinaPos.y += (ty - arinaPos.y) * Math.min(1, 4 * dt);
  A.dir = arinaPos.x < player.x ? 1 : -1;
  A.walk = P.moving ? P.walk : A.walk + dt * 2;
  arinaPos.walk = A.walk; arinaPos.dir = A.dir;

  // conveyor — медленно, без штрафов
  if (task.kind === 'conveyor' && !task.done) {
    task.t += dt;
    task.items.forEach(it => {
      if (it.done) return;
      const belt = task.belts[it.belt];
      it.x += belt.dir * 55 * dt; // медленнее
      if (it.x > 840) {
        const bin = task.bins[it.belt];
        bin.count++; it.done = true; SFX.bubble();
        showToast(bin.sym + ' доставлена!');
      }
      if (it.x < 60) { it.x = 60; belt.dir = 1; }
    });
    if (task.bins.every(b => b.count >= b.need)) {
      task.done = true; SFX.win(); setTimeout(completeEpisode, 450);
    }
  }
}

/* ---------- Draw ---------- */
function bgFactory() {
  const grd = g.createLinearGradient(0, 0, 0, H);
  grd.addColorStop(0, '#2a1f4a'); grd.addColorStop(1, '#1a1430');
  g.fillStyle = grd; g.fillRect(0, 0, W, H);
  // soft bubbles
  for (let i = 0; i < 18; i++) {
    const x = (i * 97 + T * 12) % (W + 40) - 20;
    const y = 40 + (i * 53) % (H - 80);
    const r = 6 + (i % 5) * 3;
    circle(x, y + Math.sin(T + i) * 8, r, `hsla(${280 + i * 12},70%,70%,${0.12 + (i % 3) * 0.04})`);
  }
}

function drawWorldChrome() {
  // floor
  rect(0, H - 50, W, 50, '#2e2548');
  g.strokeStyle = '#5a4a8a'; g.lineWidth = 2;
  for (let x = 0; x < W; x += 40) { g.beginPath(); g.moveTo(x, H - 50); g.lineTo(x + 20, H); g.stroke(); }
}

function drawPlay() {
  bgFactory();
  drawWorldChrome();
  if (!task) return;

  if (task.kind === 'energy') drawEnergy();
  else if (task.kind === 'bottles') drawBottles();
  else if (task.kind === 'resize') drawResize();
  else if (task.kind === 'conveyor') drawConveyor();
  else if (task.kind === 'lights') drawLights();
  else if (task.kind === 'core') drawCore();

  // characters
  arina(arinaPos.x, arinaPos.y);
  matya(player.x, player.y);

  // HUD task
  const ep = EP[S.ep - 1];
  roundRect(12, 10, 420, 36, 12, '#2c2450cc');
  g.fillStyle = '#efe8ff'; g.font = '800 14px Nunito,system-ui'; g.textAlign = 'left';
  g.fillText(`Эп.${S.ep}: ${ep.name}`, 24, 32);

  if (toastT > 0) {
    roundRect(W / 2 - 200, H - 80, 400, 36, 12, '#3a2f6acc');
    txt(toast, W / 2, H - 62, 14, '#ffe08a');
  }
}

function drawEnergy() {
  // factory gate
  roundRect(300, 80, 360, 140, 10, '#3d3470');
  txt('ФАБРИКА СНОВ', 480, 120, 22, '#ffd6f5');
  // sockets
  task.sockets.forEach(s => {
    circle(s.x, s.y, 22, s.filled ? '#ffe08a' : '#1a1430');
    g.strokeStyle = '#b9a4ff'; g.lineWidth = 3; g.beginPath(); g.arc(s.x, s.y, 22, 0, TAU); g.stroke();
    if (s.filled) txt('⚡', s.x, s.y, 18);
  });
  // picks
  task.picks.forEach(p => {
    if (p.got) return;
    circle(p.x, p.y, 18, '#ffd93b');
    txt('⚡', p.x, p.y, 16, '#5a3a00');
    circle(p.x, p.y, 22 + Math.sin(T * 4) * 3, 'transparent');
    g.strokeStyle = '#ffe08a88'; g.lineWidth = 2; g.beginPath(); g.arc(p.x, p.y, 22 + Math.sin(T * 4) * 3, 0, TAU); g.stroke();
  });
  // switch
  roundRect(450, 160, 60, 30, 6, task.switchOn ? '#80ed99' : '#5a4a8a');
  txt(task.switchOn ? 'ON' : 'OFF', 480, 175, 12, '#1a1430');
  if (task.switchOn) {
    roundRect(400, 95, 160, 24, 6, '#4cc9f0');
    txt('Конвейер: E', 480, 107, 12, '#0a2a40');
  }
  if (task.holding != null) {
    txt('⚡ в руках', player.x, player.y - 100, 14, '#ffd93b');
  }
}

function drawBottles() {
  txt('Клик по бутылочке → клик по контейнеру с тем же символом', 480, 36, 15, '#c4b5fd');
  const sel = task.selectedId != null ? task.selectedId
    : task.holdingBottle != null ? task.holdingBottle
    : task.dragId;
  task.bins.forEach((bin, bi) => {
    const count = task.bottles.filter(q => q.placed === bi).length;
    roundRect(bin.x - bin.w / 2, bin.y - bin.h / 2, bin.w, bin.h, 14, '#2a2148');
    g.strokeStyle = bin.color;
    g.lineWidth = 4;
    g.strokeRect(bin.x - bin.w / 2, bin.y - bin.h / 2, bin.w, bin.h);
    txt(bin.sym, bin.x, bin.y - 18, 32, bin.color);
    txt(count + '/2', bin.x, bin.y + 22, 14, '#efe8ff');
  });
  // бутылочка «в руках» следует за игроком
  if (task.holdingBottle != null) {
    const b = task.bottles.find(o => o.id === task.holdingBottle);
    if (b && b.placed < 0) {
      b.x = player.x + 22 * P.dir;
      b.y = player.y - 75;
    }
  }
  task.bottles.forEach(b => {
    if (task.dragId === b.id || task.holdingBottle === b.id) return;
    drawBottle(b, b.id === sel);
  });
  if (task.dragId != null) {
    const b = task.bottles.find(o => o.id === task.dragId);
    if (b) drawBottle(b, true);
  } else if (task.holdingBottle != null) {
    const b = task.bottles.find(o => o.id === task.holdingBottle);
    if (b) drawBottle(b, true);
  }
}
function drawBottle(b, lift) {
  const y = b.y - (lift ? 6 : 0);
  roundRect(b.x - 24, y - 34, 48, 60, 10, b.color);
  g.strokeStyle = lift ? '#ffe08a' : '#ffffffcc';
  g.lineWidth = lift ? 4 : 2;
  g.strokeRect(b.x - 24, y - 34, 48, 60);
  circle(b.x, y - 8, 10, '#ffffffbb');
  txt(b.sym, b.x, y + 16, 22, '#2a1840');
}

function drawResize() {
  txt('Жми + / − под предметом или кликай по нему · можно E рядом', 480, 28, 14, '#c4b5fd');

  task.objects.forEach((o, i) => {
    const s = o.base * o.scale;
    const sel = i === task.selected;
    // рисуем от центра визуала
    if (o.id === 'cube') {
      roundRect(o.x - s / 2, o.y - s, s, s, 8, o.done ? '#80ed99' : (sel ? '#ff9ed5' : '#e86bb0'));
    } else if (o.id === 'plat') {
      roundRect(o.x - s, o.y - s * 0.35, s * 2, s * 0.5, 8, o.done ? '#80ed99' : (sel ? '#7ec8ff' : '#4cc9f0'));
    } else {
      roundRect(o.x - s / 2, o.y - s, s, s, 6, o.done ? '#80ed99' : (sel ? '#c4b5fd' : '#8b7bc8'));
    }
    if (sel && !o.done) {
      g.strokeStyle = '#ffe08a'; g.lineWidth = 3;
      g.strokeRect(o.x - s / 2 - 4, o.y - s - 4, s + 8, s + 8);
    }
    const hint = o.done ? '✓ готово' : (o.target === 'small' ? 'нужно меньше → жми −' : 'нужно больше → жми +');
    txt(o.label, o.x, o.y - s - 18, 15, '#efe8ff');
    txt(hint, o.x, o.y + 18, 12, o.done ? '#80ed99' : '#ffe08a');

    // кнопки + и − под предметом
    const by = o.y + 70;
    roundRect(o.x - 55, by, 50, 44, 10, '#5a4d9a');
    txt('+', o.x - 30, by + 22, 26, '#fff');
    roundRect(o.x + 5, by, 50, 44, 10, '#5a4d9a');
    txt('−', o.x + 30, by + 22, 26, '#fff');
  });
}

function drawConveyor() {
  txt('Кликни по каждой ленте — она пойдёт к контейнеру ▶', 480, 40, 15, '#c4b5fd');
  task.belts.forEach(b => {
    roundRect(60, b.y - 22, 760, 44, 10, b.dir > 0 ? '#3d5a70' : '#3d3470');
    for (let x = 90; x < 800; x += 55) {
      txt(b.dir > 0 ? '▶' : '◀', x, b.y, 16, b.dir > 0 ? '#80ed99' : '#b9a4ff');
    }
  });
  task.bins.forEach(bin => {
    roundRect(bin.x - 45, bin.y - 30, 90, 60, 12, '#2a2148');
    g.strokeStyle = '#ffe08a'; g.lineWidth = 2; g.strokeRect(bin.x - 45, bin.y - 30, 90, 60);
    txt(bin.sym + ' ' + bin.count + '/' + bin.need, bin.x, bin.y, 16, '#ffe08a');
  });
  task.items.forEach(it => {
    if (it.done) return;
    const belt = task.belts[it.belt];
    circle(it.x, belt.y, 16, it.color);
    txt(it.sym, it.x, belt.y, 14, '#2a1a30');
  });
}

function drawLights() {
  // dark overlay feel
  rect(0, 0, W, H, '#0d0a18');
  // floor
  rect(0, H - 50, W, 50, '#1a1430');

  task.lamps.forEach(L => {
    circle(L.x, L.y, 16, L.on ? '#ffe08a' : '#3a3560');
    if (L.on) {
      const rg = g.createRadialGradient(L.x, L.y, 10, L.x, L.y, 150);
      rg.addColorStop(0, '#ffe08a55'); rg.addColorStop(1, '#ffe08a00');
      g.fillStyle = rg; g.beginPath(); g.arc(L.x, L.y, 150, 0, TAU); g.fill();
    }
    txt(L.on ? '💡' : '🕯', L.x, L.y - 28, 16);
  });

  task.shadows.forEach(s => {
    if (s.clear) return;
    g.fillStyle = '#1a102888';
    g.beginPath(); g.ellipse(s.x, s.y, 40, 55, 0, 0, TAU); g.fill();
    // mimic silhouette simple
    circle(s.x, s.y - 30, 12, '#120c28aa');
  });

  // projector
  roundRect(task.projector.x - 40, task.projector.y - 20, 80, 40, 8, task.projector.on ? '#80ed99' : '#4a3d78');
  txt(task.projector.on ? 'ПРОЖЕКТОР' : 'E — вместе', task.projector.x, task.projector.y, 12, '#1a1430');

  if (task.doorOpen) {
    roundRect(880, 200, 40, 160, 6, '#80ed99');
    txt('→', 900, 280, 22, '#1a1430');
  }
}

function drawCore() {
  roundRect(360, 150, 240, 180, 16, '#3d3470');
  circle(480, 240, 48, task.coreOn ? '#ffe08a' : '#1a1430');
  g.strokeStyle = '#b9a4ff'; g.lineWidth = 4; g.beginPath(); g.arc(480, 240, 48, 0, TAU); g.stroke();
  if (task.coreOn) {
    for (let i = 0; i < 8; i++) {
      const a = T * 2 + i * TAU / 8;
      circle(480 + Math.cos(a) * 65, 240 + Math.sin(a) * 65, 6, '#ff9ed5');
    }
  }
  txt('ЯДРО', 480, 240, 14, task.coreOn ? '#5a3a00' : '#8b7bc8');

  task.slots.forEach(s => {
    circle(s.x, s.y, 20, s.filled ? '#80ed99' : '#1a1430');
    g.strokeStyle = '#c4b5fd'; g.lineWidth = 2; g.beginPath(); g.arc(s.x, s.y, 20, 0, TAU); g.stroke();
  });
  task.cores.forEach(c => {
    if (c.got) return;
    circle(c.x, c.y, 20, '#4cc9f0');
    txt('◉', c.x, c.y, 16);
    // подсветка зоны взаимодействия
    g.strokeStyle = '#4cc9f088'; g.lineWidth = 2;
    g.beginPath(); g.arc(c.x, c.y, 28 + Math.sin(T * 3) * 3, 0, TAU); g.stroke();
  });

  task.nodes.forEach((n, i) => {
    circle(n.x, n.y, 14, n.linked ? '#ffe08a' : '#5a4a8a');
    if (i > 0) {
      const p = task.nodes[i - 1];
      g.strokeStyle = p.linked && n.linked ? '#ffe08a' : '#3a3560';
      g.lineWidth = 3; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(n.x, n.y); g.stroke();
    }
  });

  task.switches.forEach(sw => {
    roundRect(sw.x - 50, sw.y - 22, 100, 44, 10, sw.on ? '#80ed99' : '#5a4d9a');
    txt(sw.on ? 'ВКЛ' : 'ЗАПУСК', sw.x, sw.y, 14, '#1a1430');
  });

  if (task.holding) txt('◉ ядро', player.x, player.y - 100, 14, '#4cc9f0');
}

function drawMenuBg() {
  bgFactory();
  // decorative factory silhouette
  roundRect(200, 180, 560, 220, 12, '#2a214888');
  txt('🏭', 480, 260, 80);
  txt('Фабрика забытых снов', 480, 340, 22, '#ffd6f5');
  arina(380, 430);
  matya(520, 430);
}

function render() {
  if (scene === 'menu' || scene === 'intro' || scene === 'ending') {
    drawMenuBg();
  } else if (scene === 'play') {
    drawPlay();
  } else {
    bgFactory();
  }
  // hud
  hud.innerHTML = `<span>Глава 52 · Эп. ${S.ep}/6</span><span>${S.muted ? '🔇' : '🔊'} · WASD · E</span>`;
}

function loop(ts) {
  const dt = Math.min(0.05, (ts - last) / 1000 || 0.016);
  last = ts;
  update(dt);
  render();
  requestAnimationFrame(loop);
}

/* ---------- Input ---------- */
window.addEventListener('keydown', e => {
  keys[e.code] = true;
  if (!started) { started = true; ensureAudio(); if (ac && ac.state === 'suspended') ac.resume(); }
  if (e.code === 'KeyE' || e.code === 'Enter') { e.preventDefault(); tryInteract(); }
  if (e.code === 'Escape') { e.preventDefault(); if (!overlay.hidden && scene === 'play') hideCard(); else if (scene === 'play') pause(); }
  if (e.code === 'KeyH') {
    if (scene === 'play') showToast(EP[S.ep - 1].hint, 4);
  }
});
window.addEventListener('keyup', e => { keys[e.code] = false; });

function canvasPos(e) {
  const r = cv.getBoundingClientRect();
  const sx = W / r.width, sy = H / r.height;
  const cx = (e.touches ? e.touches[0] || e.changedTouches[0] : e).clientX;
  const cy = (e.touches ? e.touches[0] || e.changedTouches[0] : e).clientY;
  return { x: (cx - r.left) * sx, y: (cy - r.top) * sy };
}
cv.addEventListener('mousedown', e => {
  if (!started) { started = true; ensureAudio(); if (ac && ac.state === 'suspended') ac.resume(); }
  const p = canvasPos(e); pointer.down = true; onPointer(p.x, p.y, true, false);
});
window.addEventListener('mouseup', e => {
  const p = canvasPos(e); pointer.down = false; onPointer(p.x, p.y, false, true);
});
cv.addEventListener('mousemove', e => {
  const p = canvasPos(e); onPointer(p.x, p.y, false, false);
});
cv.addEventListener('touchstart', e => {
  e.preventDefault();
  if (!started) { started = true; ensureAudio(); if (ac && ac.state === 'suspended') ac.resume(); }
  const p = canvasPos(e); pointer.down = true; onPointer(p.x, p.y, true, false);
}, { passive: false });
cv.addEventListener('touchend', e => {
  e.preventDefault();
  const p = canvasPos(e); pointer.down = false; onPointer(p.x, p.y, false, true);
}, { passive: false });
cv.addEventListener('touchmove', e => {
  e.preventDefault();
  const p = canvasPos(e); onPointer(p.x, p.y, false, false);
}, { passive: false });

// touch buttons
document.querySelectorAll('.ch52-touch [data-key]').forEach(btn => {
  const map = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', e: 'KeyE', esc: 'Escape', hint: 'KeyH' };
  const code = map[btn.dataset.key];
  const down = e => { e.preventDefault(); keys[code] = true; if (code === 'KeyE') tryInteract(); if (code === 'Escape') pause(); if (code === 'KeyH' && scene === 'play') showToast(EP[S.ep - 1].hint, 4); };
  const up = () => { keys[code] = false; };
  btn.addEventListener('touchstart', down, { passive: false });
  btn.addEventListener('touchend', up);
  btn.addEventListener('mousedown', down);
  btn.addEventListener('mouseup', up);
});

menu();
requestAnimationFrame(loop);
})();
