'use strict';
(() => {
const $ = s => document.querySelector(s);
const cv = $('#ch54-cv'), g = cv.getContext('2d');
const hud = $('#ch54-hud'), overlay = $('#ch54-overlay'), card = $('#ch54-card');
const W = 960, H = 540, TAU = Math.PI * 2, KEY = 'ch54_progress';

const EP = [
  { name: 'Лес встречает гостей', place: 'Ворота механического леса', intro: 'После островов за облаками Матя и Арина замечают огромный лес. Его механические ветви закрыли вход. Облетите воздушные препятствия, найдите площадку и освободите маленького заводного хранителя.', task: 'Пролетите 3 кольца, приземлитесь и откройте 3 защёлки.', hint: 'WASD — полёт, Shift — быстрее. Пролетите золотые кольца, нажмите E у площадки, затем E у трёх защёлок.', kind: 'fly' },
  { name: 'Деревья с секретом', place: 'Механическая роща', intro: 'Ветви огромных деревьев застыли. Найдите шестерёнки, установите соединения и поверните ветви в безопасное положение.', task: 'Установите три шестерёнки, выровняйте ветви стрелками и запустите дерево.', hint: 'Подойдите к шестерёнке и нажмите E, затем E у каждого узла. Кнопки ◀ ▶ поворачивают ветви; для запуска все стрелки должны смотреть вправо.', kind: 'wind' },
  { name: 'Сад заводных цветов', place: 'Солнечная поляна', intro: 'Цветы закрылись: солнечные лучи не доходят до них. Направьте свет от зеркал через раскрывающийся цветок к остальным растениям.', task: 'Поверните зеркала и направьте луч к трём цветам.', hint: 'Нажмите E у зеркал или жёлтую кнопку «Направить свет». Линия показывает путь луча.', kind: 'lighthouse' },
  { name: 'Мастерская лесника', place: 'Домик механического мастера', intro: 'В мастерской остались главные детали милого механического помощника. Соберите корпус, двигатель и энергетическое ядро.', task: 'Подберите 3 детали и установите их в подходящие гнёзда, затем проверьте помощника.', hint: 'Подойдите к одной из трёх деталей и нажмите E, затем к гнезду того же цвета. После сборки нажмите E у зелёной метки «ПРОБА», потом у кнопки «ЗАПУСК».', kind: 'city' },
  { name: 'Сердце под корнями', place: 'Подземные каналы', intro: 'Под лесом проходит сеть труб и шестерён. Энергия обрывается на нескольких пустых участках. Соедините детали каналов, чтобы поток добрался до центрального механизма.', task: 'Перенесите четыре секции труб в отмеченные места.', hint: 'Подойдите к секции и нажмите E, затем к свободному месту. Любая секция подходит к любому пустому гнезду.', kind: 'bridge' },
  { name: 'Когда лес оживает', place: 'Центральное сердце леса', intro: 'Все пути ведут к сердцу леса. Вставьте энергетические элементы, соедините контрольные узлы и запустите машину вместе с Ариной.', task: 'Установите 2 элемента, соедините 2 узла и нажмите «Запуск».', hint: 'E у элемента, E у гнезда, затем E у двух светящихся узлов и у центральной кнопки.', kind: 'finale' }
];

let S = { ep: 1, done: [], muted: false, vol: 0.55 };
try { Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch {}
const save = () => { try { S.taskState = task ? { ep: S.ep, task } : null; localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };

let scene = 'menu', T = 0, last = 0, keys = {}, toast = '', toastT = 0;
let task = null, pointer = { x: 0, y: 0, down: false };
let player = { x: 220, y: 420, walk: 0, dir: 1, moving: false, cheer: 0, use: 0 };
let arinaPos = { x: 300, y: 420, walk: 0, dir: 1 };
const A = { walk: 0, dir: 1 }, P = { moving: false, walk: 0, dir: 1, cheer: 0, use: 0 };
let ac = null, started = false;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const circle = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
const rect = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const txt = (t, x, y, size = 18, c = '#1e3a4c') => {
  g.fillStyle = c; g.font = `900 ${size}px Nunito,system-ui,sans-serif`;
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y); g.textAlign = 'left';
};
const roundRect = (x, y, w, h, r, c) => {
  g.fillStyle = c; g.beginPath();
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); g.fill();
};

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
  wind: () => tone(200 + Math.random() * 80, 0.15, 'sawtooth', 0.03),
  power: () => { tone(220, 0.15, 'sawtooth', 0.05); setTimeout(() => tone(440, 0.2, 'sine', 0.06), 100); },
  win: () => { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.15, 'sine', 0.07), i * 90)); }
};

/* ---------- Characters (from ch49–52) ---------- */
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

/* ---------- Platform draw ---------- */
function drawPlatform(x, y, on, z = 0) {
  g.save(); g.translate(x, y); const perspective = 1 + z * .0012; g.scale(perspective, perspective);
  g.fillStyle = 'rgba(0,0,0,0.2)'; g.beginPath(); g.ellipse(0, 28, 110, 28, 0, 0, TAU); g.fill();
  [-70, 0, 70].forEach(e => {
    roundRect(e - 12, 18, 24, 18, 4, '#6a7a88');
    if (on) circle(e, 48 + Math.sin(T * 20 + e) * 3, 8, '#4cc9f0aa');
  });
  g.fillStyle = '#8a6d3b'; g.beginPath(); g.moveTo(-115, 0); g.lineTo(-85, 36); g.lineTo(85, 36); g.lineTo(115, 0); g.fill();
  g.fillStyle = '#c9a86a'; g.beginPath(); g.ellipse(0, 0, 115, 42, 0, 0, TAU); g.fill();
  g.strokeStyle = '#ffd166'; g.lineWidth = 3; g.stroke();
  circle(0, -8, 14, on ? '#80ed99' : '#5a6a78');
  g.restore();
}

/* ---------- UI ---------- */
function showToast(m, t = 2.4) { toast = m; toastT = t; }
function showCard(title, body, actions) {
  overlay.hidden = false;
  card.innerHTML = `<h2>${title}</h2><p>${body}</p><div class="ch54-card-actions"></div>`;
  const box = card.querySelector('.ch54-card-actions');
  (actions || []).forEach(a => {
    const b = document.createElement('button');
    b.textContent = a.text;
    if (a.secondary) b.className = 'ch54-secondary';
    b.onclick = () => { SFX.click(); a.fn(); };
    box.appendChild(b);
  });
}
function hideCard() { overlay.hidden = true; card.innerHTML = ''; }

function menu() {
  scene = 'menu';
  showCard('Глава 54. Там, где просыпаются механизмы',
    `После островов за облаками Матя и Арина замечают механический лес. Его остановившееся сердце гасит свет, останавливает ручьи и запирает путь между деревьями.<br><br>
    <b>Эпизод ${S.ep} из 6</b> · пройдено: ${S.done.length}`,
    [
      { text: S.done.length ? 'Продолжить' : 'Начать', fn: () => { hideCard(); startEpisode(); } },
      { text: S.muted ? 'Звук: выкл' : 'Звук: вкл', secondary: true, fn: () => { S.muted = !S.muted; save(); menu(); } },
      { text: 'Сбросить прогресс', secondary: true, fn: () => { task = null; S = { ep: 1, done: [], muted: S.muted, vol: S.vol, taskState: null }; save(); menu(); } }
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
  player.x = 200; player.y = 430; player.cheer = 0; P.cheer = 0;
  arinaPos.x = 280; arinaPos.y = 430;
  const savedTask = S.taskState?.ep === S.ep ? S.taskState.task : null;
  // Discard the older workshop checkpoint that contained five parts.
  const oldWorkshopSave = ep.kind === 'city' && savedTask?.crystals?.length !== 3;
  task = savedTask?.kind === ep.kind && !oldWorkshopSave ? savedTask : makeTask(ep.kind);
  showCard(ep.name, `${ep.intro}<br><br><b>Задание:</b> ${ep.task}`, [
    { text: 'В путь!', fn: () => {
      hideCard(); scene = 'play';
      showToast(ep.kind === 'fly' ? 'WASD — полёт · Space/C — высота · кольца золотые · E у площадки' : 'E — действие · Esc — пауза', 3.2);
    } }
  ]);
  save();
}

function completeEpisode() {
  const n = S.ep;
  if (!S.done.includes(n)) S.done.push(n);
  SFX.win(); save(); P.cheer = 2; player.cheer = 2;
  showCard('Получилось! ✨', n === 6
    ? 'Сердце леса снова работает. Энергия проходит по корням, цветы раскрываются, а маленький помощник дарит девочкам светящийся листок.'
    : 'Механизм заработал, и путь в следующую часть леса открылся.', [
    { text: n < 6 ? 'Следующий эпизод' : 'Завершить главу', fn: () => {
      hideCard();
      if (n < 6) { S.ep = n + 1; task = null; save(); startEpisode(); }
      else finish();
    } }
  ]);
}

function finish() {
  scene = 'ending'; save();
  showCard('Глава 54 завершена!',
    `Лес оживает: ветви расправляются, свет проходит по прозрачным трубам, цветы раскрываются, а механические существа возвращаются к работе. Маленький хранитель провожает девочек к платформе и дарит светящийся листочек.<br><br>
    Матя и Арина возвращаются на платформу и летят к новому порталу.<br><br>
    <b>«В каждом механизме есть место для жизни».</b>`,
    [
      { text: 'Продолжить путешествие', fn: () => {
        try {
          if (window.parent && window.parent !== window && typeof window.parent.onChapterCompleted === 'function')
            window.parent.onChapterCompleted(54, { completed: true, chapter: 54, done: S.done.slice() });
        } catch (e) {}
        location.href = '../chapter55/index.html';
      } },
      { text: 'В меню', secondary: true, fn: menu }
    ]);
}

/* ---------- Tasks ---------- */
function makeTask(kind) {
  if (kind === 'fly') {
    return {
      kind, mode: 'air',
      plat: { x: 180, y: 280, vx: 0, vy: 0, z: 0 },
      rings: [
        { x: 380, y: 220, r: 42, passed: false },
        { x: 560, y: 300, r: 42, passed: false },
        { x: 720, y: 200, r: 42, passed: false }
      ],
      island: { x: 860, y: 360, landed: false },
      latches: [{ x: 760, y: 325, done: false }, { x: 830, y: 300, done: false }, { x: 890, y: 335, done: false }],
      clouds: Array.from({ length: 8 }, (_, i) => ({
        x: 100 + i * 110, y: 80 + (i % 3) * 50, s: 0.7 + (i % 3) * 0.2
      }))
    };
  }
  if (kind === 'bridge') {
    return {
      kind,
      pieces: [
        { id: 0, x: 120, y: 380, placed: -1, rot: 0 },
        { id: 1, x: 220, y: 400, placed: -1, rot: 0 },
        { id: 2, x: 320, y: 370, placed: -1, rot: 0 },
        { id: 3, x: 420, y: 390, placed: -1, rot: 0 }
      ],
      slots: [
        { x: 520, y: 300 }, { x: 620, y: 300 }, { x: 720, y: 300 }, { x: 820, y: 300 }
      ],
      selected: null
    };
  }
  if (kind === 'wind') {
    return {
      kind,
      parts: [
        { x: 140, y: 400, got: false },
        { x: 280, y: 420, got: false },
        { x: 400, y: 400, got: false }
      ],
      mills: [
        { x: 560, y: 280, filled: false, angle: 0 },
        { x: 700, y: 260, filled: false, angle: 2 },
        { x: 840, y: 280, filled: false, angle: 3 }
      ],
      holding: null,
      flow: false,
      selectedMill: 0
    };
  }
  if (kind === 'city') {
    return {
      kind,
      crystals: [
        { x: 105, y: 390, got: false, color: '#ff8fab', label: 'Корпус' },
        { x: 255, y: 420, got: false, color: '#7ec8ff', label: 'Двигатель' },
        { x: 405, y: 390, got: false, color: '#ffe08a', label: 'Энергия' }
      ],
      sockets: [
        { x: 390, y: 250, filled: false, color: '#ff8fab' },
        { x: 480, y: 300, filled: false, color: '#7ec8ff' },
        { x: 570, y: 250, filled: false, color: '#ffe08a' }
      ],
      holding: null,
      fountain: false,
      main: false
    };
  }
  if (kind === 'lighthouse') {
    return {
      kind,
      // Всего 2 зеркала, старт влево — по одному клику до →
      mirrors: [
        { x: 320, y: 260, ang: 3 },
        { x: 580, y: 260, ang: 0 }
      ],
      source: { x: 120, y: 260 },
      target: { x: 840, y: 260 },
      hit: false
    };
  }
  // finale
  return {
    kind,
    cores: [
      { x: 160, y: 400, got: false },
      { x: 800, y: 400, got: false }
    ],
    slots: [
      { x: 420, y: 260, filled: false },
      { x: 540, y: 260, filled: false }
    ],
    holding: null,
    nodes: [
      { x: 360, y: 160, linked: false },
      { x: 600, y: 160, linked: false }
    ],
    linkAt: 0,
    switchOn: false,
    coreOn: false
  };
}

const near = (ax, ay, bx, by, r = 50) => Math.hypot(ax - bx, ay - by) < r;

function tryInteract() {
  if (!task || scene !== 'play') return;
  const px = player.x, py = player.y;
  P.use = 0.35; SFX.click();

  if (task.kind === 'fly') {
    if (task.mode === 'air') {
      // land if near island and close in air
      if (near(task.plat.x, task.plat.y, task.island.x, task.island.y, 90)) {
        task.island.landed = true;
        task.mode = 'ground';
        player.x = task.island.x - 40; player.y = task.island.y + 20;
        arinaPos.x = player.x - 70; arinaPos.y = player.y;
        SFX.ok(); showToast('Посадка!');
        if (task.rings.every(r => r.passed)) showToast('Посадка! Найдите и откройте 3 защёлки.');
        else showToast('Сначала пролетите все 3 кольца — взлетите снова (E)');
      }
      return;
    }
    // ground: take off again if rings not done
    if (!task.rings.every(r => r.passed)) {
      task.mode = 'air';
        task.plat.x = player.x; task.plat.y = player.y - 40; task.plat.z = 0;
      SFX.place(); showToast('Взлёт! Ищите золотые кольца');
    } else if (task.island.landed) {
      const latch = task.latches.find(q => !q.done && near(px, py, q.x, q.y, 75));
      if (latch) { latch.done = true; SFX.ok(); showToast('Защёлка открыта · ' + task.latches.filter(q => q.done).length + '/3'); }
      if (task.latches.every(q => q.done)) setTimeout(completeEpisode, 350);
    }
    return;
  }

  if (task.kind === 'bridge') {
    // E near piece to select / near slot to place
    if (task.selected == null) {
      for (const p of task.pieces) {
        if (p.placed < 0 && near(px, py, p.x, p.y, 55)) {
          task.selected = p.id; SFX.place(); showToast('Секция взята — подойдите к слоту');
          return;
        }
      }
    } else {
      const p = task.pieces.find(q => q.id === task.selected);
      for (let i = 0; i < task.slots.length; i++) {
        if (task.pieces.some(q => q.placed === i)) continue;
        const s = task.slots[i];
        if (near(px, py, s.x, s.y, 55)) {
          p.placed = i; p.x = s.x; p.y = s.y; task.selected = null; SFX.ok();
          if (task.pieces.every(q => q.placed >= 0)) setTimeout(completeEpisode, 450);
          else showToast('Секция на месте!');
          return;
        }
      }
      // rotate
      p.rot = (p.rot + 1) % 4; showToast('Поворот секции');
    }
    return;
  }

  if (task.kind === 'wind') {
    if (task.holding == null) {
      for (const p of task.parts) {
        if (!p.got && near(px, py, p.x, p.y, 55)) {
          p.got = true; task.holding = p; SFX.place(); showToast('Деталь взята');
          return;
        }
      }
    } else {
      for (const m of task.mills) {
        if (!m.filled && near(px, py, m.x, m.y, 60)) {
          m.filled = true; task.holding = null; SFX.ok(); showToast('Деталь установлена');
          return;
        }
      }
    }
    // activate flow when all filled and near control
    if (task.mills.every(m => m.filled) && !task.flow && near(px, py, 700, 420, 70)) {
      if (task.mills.every(m => m.angle === 1)) {
        task.flow = true; SFX.power(); showToast('Ветви выстроились — дерево ожило!');
        setTimeout(completeEpisode, 600);
      } else showToast('Поверните все ветви к золотой метке →');
    }
    return;
  }

  if (task.kind === 'city') {
    if (task.holding == null) {
      for (const c of task.crystals) {
        if (!c.got && near(px, py, c.x, c.y, 80)) {
          c.got = true; task.holding = c; SFX.place(); showToast(c.label + ' взят');
          return;
        }
      }
    } else {
      for (const s of task.sockets) {
        if (!s.filled && near(px, py, s.x, s.y, 85) && s.color === task.holding.color) {
          const label = task.holding.label;
          s.filled = true; task.holding = null; SFX.ok(); showToast(label + ' установлен');
          return;
        }
      }
      showToast('Подберите гнездо с таким же цветом');
    }
    if (task.sockets.every(s => s.filled) && !task.fountain && near(px, py, 610, 263, 105)) {
      task.fountain = true; SFX.power(); showToast('Помощник прошёл проверку!');
      return;
    }
    if (task.fountain && !task.main && near(px, py, 480, 180, 85)) {
      task.main = true; SFX.win(); showToast('Мастерская открыта!'); setTimeout(completeEpisode, 500);
    }
    return;
  }

  if (task.kind === 'lighthouse') {
    // E у зеркала = сразу → ; E у кнопки = все →
    if (near(px, py, 480, 455, 80)) {
      task.mirrors.forEach(m => { m.ang = 1; });
      SFX.power(); checkLight();
      return;
    }
    let best = -1, bd = 80;
    task.mirrors.forEach((m, i) => {
      const d = Math.hypot(px - m.x, py - m.y);
      if (d < bd) { bd = d; best = i; }
    });
    if (best >= 0) {
      task.mirrors[best].ang = 1;
      SFX.click(); checkLight();
    }
    return;
  }

  if (task.kind === 'finale') {
    if (task.holding == null) {
      for (const c of task.cores) {
        if (!c.got && near(px, py, c.x, c.y, 60)) {
          c.got = true; task.holding = c; SFX.place(); showToast('Ядро взято');
          return;
        }
      }
    } else {
      for (const s of task.slots) {
        if (!s.filled && near(px, py, s.x, s.y, 55)) {
          s.filled = true; task.holding = null; SFX.ok(); showToast('Ядро установлено');
          return;
        }
      }
    }
    if (task.slots.every(s => s.filled)) {
      for (const n of task.nodes) {
        if (!n.linked && near(px, py, n.x, n.y, 50)) {
          n.linked = true; task.linkAt++; SFX.place();
          showToast(task.linkAt >= task.nodes.length ? 'Линии готовы' : 'Точка подключена');
          return;
        }
      }
    }
    if (task.linkAt >= task.nodes.length && !task.switchOn && near(px, py, 480, 400, 70)) {
      task.switchOn = true; task.coreOn = true; SFX.win();
      showToast('Ядро запущено!');
      setTimeout(completeEpisode, 550);
    }
  }
  save();
}

function checkLight() {
  if (!task || task.kind !== 'lighthouse') return;
  // Победа: оба зеркала смотрят вправо →
  const ok = task.mirrors.every(m => m.ang === 1);
  task.hit = ok;
  if (ok) {
    SFX.win(); showToast('Луч попал в приёмник!');
    setTimeout(completeEpisode, 400);
  } else {
    const need = task.mirrors.filter(m => m.ang !== 1).length;
    showToast('Ещё выровнять: ' + need + ' (нужно →)');
  }
}

function onPointer(x, y, down) {
  pointer.x = x; pointer.y = y;
  if (!task || scene !== 'play' || !down) return;

  if (task.kind === 'bridge') {
    if (task.selected == null) {
      for (const p of task.pieces) {
        if (p.placed < 0 && Math.hypot(x - p.x, y - p.y) < 40) {
          task.selected = p.id; SFX.click(); showToast('Секция выбрана — кликни слот');
          return;
        }
      }
    } else {
      const p = task.pieces.find(q => q.id === task.selected);
      for (let i = 0; i < task.slots.length; i++) {
        if (task.pieces.some(q => q.placed === i)) continue;
        const s = task.slots[i];
        if (Math.hypot(x - s.x, y - s.y) < 45) {
          p.placed = i; p.x = s.x; p.y = s.y; task.selected = null; SFX.ok();
          if (task.pieces.every(q => q.placed >= 0)) setTimeout(completeEpisode, 450);
          return;
        }
      }
      // click same piece to rotate
      if (Math.hypot(x - p.x, y - p.y) < 40) { p.rot = (p.rot + 1) % 4; SFX.click(); }
    }
  }

  if (task.kind === 'wind') {
    // rotate blades with side buttons near mills
    task.mills.forEach((m, i) => {
      if (Math.hypot(x - (m.x - 40), y - (m.y + 50)) < 28) { m.angle = (m.angle + 3) % 4; SFX.wind(); }
      if (Math.hypot(x - (m.x + 40), y - (m.y + 50)) < 28) { m.angle = (m.angle + 1) % 4; SFX.wind(); }
    });
  }

  if (task.kind === 'lighthouse') {
    // Большая кнопка «Направить луч»
    if (x >= 380 && x <= 580 && y >= 430 && y <= 485) {
      task.mirrors.forEach(m => { m.ang = 1; });
      SFX.power(); checkLight();
      return;
    }
    task.mirrors.forEach(m => {
      if (Math.hypot(x - m.x, y - m.y) < 50) {
        // Сразу ставим → одним кликом — проще
        m.ang = 1;
        SFX.click(); checkLight();
      }
    });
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

  if (task.kind === 'fly' && task.mode === 'air') {
    const run = keys.ShiftLeft || keys.ShiftRight;
    const dx = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0);
    const dy = (keys.ArrowDown || keys.KeyS ? 1 : 0) - (keys.ArrowUp || keys.KeyW ? 1 : 0);
    const sp = (run ? 220 : 140) * dt;
    if (dx || dy) {
      const len = Math.hypot(dx, dy) || 1;
      task.plat.x = clamp(task.plat.x + dx / len * sp, 60, W - 60);
      task.plat.y = clamp(task.plat.y + dy / len * sp, 80, H - 80);
    }
    const rise = keys.Space ? 1 : 0, lower = keys.KeyC || keys.ControlLeft || keys.ControlRight ? 1 : 0;
    task.plat.z = clamp(task.plat.z + (rise - lower) * 105 * dt, 0, 90);
    // characters on platform
    player.x = task.plat.x + 30; player.y = task.plat.y - 10 - task.plat.z * .16;
    arinaPos.x = task.plat.x - 40; arinaPos.y = task.plat.y - 8 - task.plat.z * .16;
    P.moving = !!(dx || dy); A.walk = P.moving ? (P.walk += dt * 10) : A.walk;
    if (dx) { P.dir = dx > 0 ? 1 : -1; A.dir = P.dir; }
    // rings
    task.rings.forEach(r => {
      if (!r.passed && Math.hypot(task.plat.x - r.x, task.plat.y - r.y) < r.r + 20) {
        r.passed = true; SFX.ok();
        const n = task.rings.filter(q => q.passed).length;
        showToast(n >= 3 ? 'Все кольца! Летите к лесной площадке и нажмите E' : ('Кольцо! ' + n + '/3'));
      }
    });
    return;
  }

  // ground movement
  const run = keys.ShiftLeft || keys.ShiftRight;
  const dx = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0);
  const dy = (keys.ArrowDown || keys.KeyS ? 1 : 0) - (keys.ArrowUp || keys.KeyW ? 1 : 0);
  P.moving = !!(dx || dy); player.moving = P.moving;
  if (P.moving) {
    const sp = (run ? 260 : 170) * dt / (Math.hypot(dx, dy) || 1);
    player.x = clamp(player.x + dx * sp, 40, W - 40);
    player.y = clamp(player.y + dy * sp, 120, H - 30);
    if (dx) { P.dir = dx; player.dir = dx; }
    P.walk += dt * 10; player.walk = P.walk;
  }
  const tx = player.x - 70 * P.dir, ty = player.y;
  arinaPos.x += (tx - arinaPos.x) * Math.min(1, 4 * dt);
  arinaPos.y += (ty - arinaPos.y) * Math.min(1, 4 * dt);
  A.dir = arinaPos.x < player.x ? 1 : -1;
  A.walk = P.moving ? P.walk : A.walk + dt * 2;
  arinaPos.walk = A.walk; arinaPos.dir = A.dir;

  // held items follow
  if (task.kind === 'bridge' && task.selected != null) {
    const p = task.pieces.find(q => q.id === task.selected);
    if (p && p.placed < 0) { p.x = player.x + 20; p.y = player.y - 60; }
  }
  if (task.holding && task.holding.x != null) {
    task.holding.x = player.x + 20 * P.dir;
    task.holding.y = player.y - 70;
  }
}

/* ---------- Draw ---------- */
function skyBg() {
  const grd = g.createLinearGradient(0, 0, 0, H);
  grd.addColorStop(0, '#b9d79c'); grd.addColorStop(0.52, '#86b978'); grd.addColorStop(1, '#47714a');
  g.fillStyle = grd; g.fillRect(0, 0, W, H);
  // distant tree canopy and warm shafts of light
  for (let i = 0; i < 8; i++) {
    const x = i * 145 - 40, sway = Math.sin(T * 0.45 + i) * 8;
    g.fillStyle = i % 2 ? '#628b58' : '#759a62';
    g.beginPath(); g.ellipse(x + sway, 145 + i % 3 * 28, 115, 100, 0, 0, TAU); g.fill();
  }
  g.globalAlpha = .16; g.fillStyle = '#fff1a8';
  for (let i = 0; i < 4; i++) { const x = 100 + i * 240; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 75, 0); g.lineTo(x + 210, 420); g.lineTo(x + 140, 420); g.closePath(); g.fill(); }
  g.globalAlpha = 1;
  // great mechanical trunks frame the clearing
  for (const [x, scale] of [[-20, 1.1], [930, 1.05]]) {
    g.save(); g.translate(x, 235); g.scale(scale, scale);
    g.fillStyle = '#75553b'; g.strokeStyle = '#463c32'; g.lineWidth = 5;
    g.beginPath(); g.moveTo(-85, 305); g.quadraticCurveTo(-42, 125, -68, -60); g.quadraticCurveTo(-30, -105, 8, -55); g.quadraticCurveTo(-15, 140, 62, 305); g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = '#bd9460'; g.lineWidth = 7; g.beginPath(); g.ellipse(0, 42, 48, 19, -.1, 0, TAU); g.stroke();
    g.save(); g.translate(0, 42); g.rotate(T * .25 * (x < 0 ? 1 : -1));
    for (let j = 0; j < 8; j++) { g.rotate(TAU / 8); g.fillStyle = '#c5a368'; g.strokeStyle = '#594c37'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(10, -62); g.lineTo(-10, -62); g.closePath(); g.fill(); g.stroke(); }
    g.restore(); g.restore();
  }
  g.fillStyle = '#557348'; g.fillRect(0, 430, W, 110);
  g.strokeStyle = '#334c37'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 430); g.quadraticCurveTo(230, 416, 455, 432); g.quadraticCurveTo(735, 450, 960, 425); g.stroke();
  for (let i = 0; i < 24; i++) { const x = (i * 79 + 25) % W, y = 433 + (i * 37) % 90; g.fillStyle = i % 2 ? '#8caf62' : '#d3be70'; g.beginPath(); g.ellipse(x, y, 4, 2, i, 0, TAU); g.fill(); }
}
function cloud(x, y, s = 1) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = '#ffffffcc';
  g.beginPath();
  g.ellipse(0, 0, 40, 22, 0, 0, TAU);
  g.ellipse(-28, 4, 28, 16, 0, 0, TAU);
  g.ellipse(30, 4, 26, 15, 0, 0, TAU);
  g.fill();
  g.restore();
}
function island(x, y, w = 120) {
  g.fillStyle = '#6bcf8e';
  g.beginPath(); g.ellipse(x, y, w, w * 0.35, 0, 0, TAU); g.fill();
  g.fillStyle = '#8b6914';
  g.beginPath(); g.moveTo(x - w * 0.7, y); g.lineTo(x, y + w * 0.6); g.lineTo(x + w * 0.7, y); g.fill();
}

function drawPlay() {
  skyBg();
  if (S.ep === 5) {
    // Below the forest floor: exposed roots and softly lit energy conduits.
    g.fillStyle = '#342f36'; g.fillRect(0, 0, W, 95);
    g.strokeStyle = '#745640'; g.lineWidth = 24; g.lineCap = 'round';
    for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(i * 230 - 30, 85); g.bezierCurveTo(i * 190 + 120, 130, i * 210 + 30, 180, i * 170 + 100, 250); g.stroke(); }
    g.strokeStyle = '#36c8a0'; g.lineWidth = 8; g.beginPath(); g.moveTo(0, 150); g.lineTo(960, 150); g.stroke();
    g.globalAlpha = .25 + .2 * Math.sin(T * 3); g.strokeStyle = '#84ffe0'; g.lineWidth = 16; g.stroke(); g.globalAlpha = 1;
    g.fillStyle = '#4b3d38'; g.fillRect(0, 465, W, 75);
  }
  if (!task) return;
  if (task.kind === 'fly') drawFly();
  else if (task.kind === 'bridge') drawBridge();
  else if (task.kind === 'wind') drawWind();
  else if (task.kind === 'city') drawCity();
  else if (task.kind === 'lighthouse') drawLighthouse();
  else if (task.kind === 'finale') drawFinale();

  if (!(task.kind === 'fly' && task.mode === 'air')) {
    arina(arinaPos.x, arinaPos.y);
    matya(player.x, player.y);
  } else {
    arina(arinaPos.x, arinaPos.y);
    matya(player.x, player.y);
  }

  const ep = EP[S.ep - 1];
  roundRect(12, 10, 400, 36, 12, '#ffffffcc');
  g.fillStyle = '#1e3a4c'; g.font = '800 14px Nunito,system-ui'; g.textAlign = 'left';
  g.fillText(`Эп.${S.ep}: ${ep.name}`, 24, 32);

  if (toastT > 0) {
    roundRect(W / 2 - 210, H - 78, 420, 36, 12, '#ffffffee');
    txt(toast, W / 2, H - 60, 14, '#2a6a9a');
  }
}

function drawFly() {
  task.clouds.forEach(c => cloud(c.x, c.y + Math.sin(T + c.x) * 6, c.s));
  // rings
  task.rings.forEach(r => {
    g.strokeStyle = r.passed ? '#80ed99' : '#ffd166';
    g.lineWidth = 8;
    g.beginPath(); g.ellipse(r.x, r.y, r.r, r.r * 0.55, 0, 0, TAU); g.stroke();
    if (!r.passed) {
      g.strokeStyle = '#ffd16655'; g.lineWidth = 3;
      g.beginPath(); g.ellipse(r.x, r.y, r.r + 8 + Math.sin(T * 4) * 3, r.r * 0.55 + 4, 0, 0, TAU); g.stroke();
    }
  });
  island(task.island.x, task.island.y, 90);
  txt('🌿', task.island.x, task.island.y - 20, 28);
  if (task.island.landed) task.latches.forEach((l, i) => {
    circle(l.x, l.y, 18, l.done ? '#8ee58c' : '#c9a86a');
    g.strokeStyle = '#493f31'; g.lineWidth = 3; g.strokeRect(l.x - 12, l.y - 9, 24, 18);
    txt(l.done ? '✓' : '⚙', l.x, l.y, 12, '#263b2c');
  });
  if (task.island.landed && task.latches.every(l => l.done)) {
    circle(900, 400, 18, '#d7b96e'); circle(900, 400, 11, '#8bd181');
    circle(895, 397, 2, '#303a2d'); circle(905, 397, 2, '#303a2d');
    g.strokeStyle='#594c37';g.lineWidth=3;g.beginPath();g.moveTo(900,382);g.lineTo(900,370);g.stroke();circle(900,367,4,'#f3d66f');
    txt('ХРАНИТЕЛЬ',900,430,10,'#f4f1d8');
  }
  if (task.mode === 'air') {
    drawPlatform(task.plat.x, task.plat.y, true, task.plat.z);
    txt('Кольца: ' + task.rings.filter(r => r.passed).length + '/3 · высота ' + Math.round(task.plat.z), 480, 50, 15, '#3e7551');
  } else {
    drawPlatform(task.island.x - 20, task.island.y - 30, false);
  }
}

function drawBridge() {
  // Four pressure joints connect the underground energy pipes.
  rect(70, 278, 820, 18, '#445458');
  circle(75, 287, 27, '#58d6ae'); circle(885, 287, 30, '#70e7bb');
  task.slots.forEach((s, i) => {
    const filled = task.pieces.some(p => p.placed === i);
    roundRect(s.x - 42, s.y - 15, 84, 30, 9, filled ? '#6ed1ad' : '#8c8370');
    g.strokeStyle = '#392f30'; g.lineWidth = 3; g.strokeRect(s.x - 42, s.y - 15, 84, 30);
    if (filled) { circle(s.x, s.y, 8, '#ddf7b0'); }
  });
  task.pieces.forEach(p => {
    g.save(); g.translate(p.x, p.y); g.rotate(p.rot * Math.PI / 2);
    roundRect(-34, -13, 68, 26, 8, task.selected === p.id ? '#b9e67a' : '#9b8a70');
    g.strokeStyle = '#453a30'; g.lineWidth = 3; g.strokeRect(-34, -13, 68, 26);
    circle(-21, 0, 6, '#52585a'); circle(21, 0, 6, '#52585a');
    g.restore();
  });
  txt('СОЕДИНИТЕ ТРУБЫ · ' + task.pieces.filter(p => p.placed >= 0).length + '/4', 480, 50, 15, '#f5f0d2');
}

function drawWind() {
  task.mills.forEach(m => {
    // A gear-rooted tree; the branches visibly turn with each input.
    rect(m.x - 13, m.y - 6, 26, 190, '#78573e');
    g.strokeStyle = '#3f4937'; g.lineWidth = 3; g.beginPath(); g.moveTo(m.x, m.y + 145); g.lineTo(m.x - 45, m.y + 185); g.moveTo(m.x, m.y + 130); g.lineTo(m.x + 50, m.y + 180); g.stroke();
    g.save(); g.translate(m.x, m.y + 3); g.rotate(m.angle * Math.PI / 2);
    g.strokeStyle = '#745438'; g.lineWidth = 17; g.lineCap = 'round';
    g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -86); g.moveTo(0, -22); g.lineTo(-72, -72); g.moveTo(0, -22); g.lineTo(72, -72); g.stroke();
    g.strokeStyle = m.filled ? '#b9e67a' : '#af9b6f'; g.lineWidth = 5; g.stroke();
    for (const [bx, by] of [[0,-86],[-72,-72],[72,-72]]) { circle(bx, by, 19, m.filled ? '#8ac76c' : '#806747'); circle(bx, by, 7, '#e9cb72'); }
    // The large branch assembly rotates as a single mechanical piece.
    g.restore();
    g.save(); g.translate(m.x, m.y);
    g.rotate(m.angle * Math.PI / 2 + (m.filled && task.flow ? Math.sin(T * 2) * .08 : 0));
    g.strokeStyle = '#4b3b2d'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -86); g.moveTo(0, -15); g.lineTo(-72, -72); g.moveTo(0, -15); g.lineTo(72, -72); g.stroke();
    g.restore();
    circle(m.x, m.y, 15, m.filled ? '#b9e67a' : '#6f634d');
    circle(m.x, m.y, 6, '#f5dc89');
    // rotate buttons
    roundRect(m.x - 55, m.y + 35, 30, 28, 6, '#5aafd0');
    txt('◀', m.x - 40, m.y + 49, 14, '#fff');
    roundRect(m.x + 25, m.y + 35, 30, 28, 6, '#5aafd0');
    txt('▶', m.x + 40, m.y + 49, 14, '#fff');
  });
  task.parts.forEach(p => {
    if (p.got) return;
    circle(p.x, p.y, 16, '#ffd166');
    txt('⚙', p.x, p.y, 14);
  });
  if (task.mills.every(m => m.filled)) {
    roundRect(640, 400, 120, 40, 10, task.flow ? '#80ed99' : '#ffe08a');
    txt(task.flow ? 'ПОТОК' : 'E · Поток', 700, 420, 14, '#1e3a4c');
  }
  if (task.holding) txt('⚙', player.x + 20, player.y - 70, 16);
  txt('ВЕТВИ: ⚙ СОЕДИНИТЬ · ◀ ▶ ВЫРОВНЯТЬ', 480, 40, 14, '#f3efd4');
}

function drawCity() {
  // Workshop workbench and a small helper assembled from visible parts.
  roundRect(248, 145, 464, 210, 18, '#8c6947');
  g.strokeStyle = '#493c32'; g.lineWidth = 5; g.strokeRect(248, 145, 464, 210);
  roundRect(278, 315, 405, 44, 8, '#5f4937');
  circle(480, 242, 55, task.fountain ? '#9bdc76' : '#62755e');
  if (task.sockets[0].filled) { roundRect(453, 211, 54, 75, 17, '#d98155'); circle(480, 206, 25, '#d9b174'); }
  if (task.sockets[1].filled) { circle(480, 259, 19, '#69b2c3'); circle(480, 259, 8, task.fountain ? '#c5ec81' : '#829372'); }
  if (task.sockets[2].filled) { circle(480, 193, 9, '#b9e67a'); for(let i=0;i<6;i++){const a=T+i*TAU/6;circle(480+Math.cos(a)*19,193+Math.sin(a)*19,3,'#f7e28b')} }
  txt(task.fountain ? 'ПОМОЩНИК ГОТОВ' : 'СБОРКА ПОМОЩНИКА', 480, 377, 14, '#263b2c');
  // Make the helper test pad stand out as soon as all three parts are installed.
  if (task.sockets.every(s => s.filled) && !task.fountain) {
    const pulse = 0.65 + Math.sin(T * 5) * .2;
    g.globalAlpha = pulse;
    circle(610, 263, 38, '#b9e67a');
    g.strokeStyle = '#173f2b'; g.lineWidth = 5; g.beginPath(); g.arc(610, 263, 38, 0, TAU); g.stroke();
    g.globalAlpha = 1;
    roundRect(562, 306, 96, 34, 9, '#f5f3d9');
    g.strokeStyle = '#315d39'; g.lineWidth = 2; g.strokeRect(562, 306, 96, 34);
    txt('E · ПРОБА', 610, 323, 13, '#173f2b');
  } else if (task.fountain) {
    circle(610 + Math.sin(T*2)*12, 263, 23, '#b9e67a');
    g.strokeStyle='#315d39';g.lineWidth=4;g.beginPath();g.arc(610 + Math.sin(T*2)*12,263,30,0,TAU);g.stroke();
    roundRect(562, 306, 96, 34, 9, '#d9efb5'); txt('ПРОЙДЕНО ✓',610,323,11,'#263b2c');
  }
  roundRect(430, 150, 100, 45, 8, task.main ? '#b9e67a' : '#6c7a58');
  txt(task.main ? 'ДВЕРЬ ✓' : 'ЗАПУСК', 480, 172, 12, '#f3f0d5');
  task.sockets.forEach(s => {
    circle(s.x, s.y, 18, s.filled ? s.color : '#eee8cc');
    g.strokeStyle = s.color; g.lineWidth = 3; g.beginPath(); g.arc(s.x, s.y, 18, 0, TAU); g.stroke();
  });
  task.crystals.forEach(c => {
    if (c.got) return;
    circle(c.x, c.y, 16, c.color);
    txt('⚙', c.x, c.y, 14, '#263b2c'); txt(c.label, c.x, c.y + 24, 10, '#f3f0d5');
  });
  if (task.holding) {
    circle(player.x + 20 * P.dir, player.y - 70, 14, task.holding.color);
  }
  roundRect(292, 22, 376, 36, 10, '#f5f3d9dd');
  txt('3 ДЕТАЛИ → СБОРКА → ПРОБА → ДВЕРЬ', 480, 40, 13, '#263b2c');
}

function drawLighthouse() {
  // Sun mirrors and a row of sleepy clockwork flowers.
  rect(0, 402, 960, 95, '#547445');
  for (let i=0;i<3;i++) {
    const x=650+i*95, open=task.hit || task.mirrors.every(m=>m.ang===1);
    g.strokeStyle='#497247';g.lineWidth=6;g.beginPath();g.moveTo(x,430);g.lineTo(x,345);g.stroke();
    circle(x, open?345:365, open?22:15, open?'#f0c95f':'#708c5c');
    for(let p=0;p<6;p++){const a=p*TAU/6;circle(x+Math.cos(a)*(open?34:22), (open?345:365)+Math.sin(a)*(open?34:22), open?13:10, open?'#e9907b':'#536e51')}
    circle(x,open?345:365,9,'#f7e79a');
  }
  task.mirrors.forEach((m,i)=>{rect(m.x-6,300,12,130,'#76573c');circle(m.x,300,27,m.ang===1?'#f5d56b':'#8d8965');g.strokeStyle='#483c31';g.lineWidth=4;g.beginPath();g.moveTo(m.x-17,300);g.lineTo(m.x+17,300);g.stroke();txt('ЗЕРКАЛО '+(i+1),m.x,340,10,'#f5f3dd')});

  // beam simulation (visual only based on angles)
  g.strokeStyle = task.hit ? '#ffe08acc' : '#ffe08a66';
  g.lineWidth = 6; g.lineCap = 'round';
  g.beginPath(); g.moveTo(task.source.x, task.source.y);
  let lx = task.source.x, ly = task.source.y;
  task.mirrors.forEach(m => {
    g.lineTo(m.x, m.y);
    lx = m.x; ly = m.y;
  });
  if (task.hit) g.lineTo(task.target.x, task.target.y);
  else g.lineTo(lx + 80, ly + (task.mirrors[task.mirrors.length - 1].ang - 1.5) * 40);
  g.stroke();

  circle(task.source.x, task.source.y, 16, '#ffe08a');
  txt('☀', task.source.x, task.source.y, 14);
  circle(task.target.x, task.target.y, 20, task.hit ? '#b9e67a' : '#f2d579');
  txt(task.hit ? '✿' : '☼', task.target.x, task.target.y, 16, '#415f3f');

  task.mirrors.forEach(m => {
    const ok = m.ang === 1;
    g.save(); g.translate(m.x, m.y); g.rotate(m.ang * TAU / 4);
    roundRect(-8, -32, 16, 64, 4, ok ? '#80ed99' : '#e8f0ff');
    g.strokeStyle = ok ? '#2a8a4a' : '#5a8aaa'; g.lineWidth = 3; g.strokeRect(-8, -32, 16, 64);
    g.restore();
    txt(ok ? '→ ✓' : ['↑', '→', '↓', '←'][m.ang], m.x, m.y + 50, 16, ok ? '#2a8a4a' : '#2a6a9a');
  });
  // Кнопка-облегчение
  roundRect(380, 430, 200, 50, 12, '#ffe08a');
  g.strokeStyle = '#c9a040'; g.lineWidth = 3; g.strokeRect(380, 430, 200, 50);
  txt('Направить луч →', 480, 455, 16, '#3a2a10');
  txt('НАПРАВЬ СОЛНЕЧНЫЙ ЛУЧ НА ЦВЕТЫ', 480, 40, 14, '#e9f2d7');
}

function drawFinale() {
  // Roots meet around the living heart.
  g.strokeStyle='#735139';g.lineWidth=26;g.lineCap='round';for(let i=0;i<6;i++){g.beginPath();g.moveTo(480,278);g.quadraticCurveTo(300+i*74,340,150+i*120,456);g.stroke()}
  roundRect(360, 180, 240, 160, 20, '#705a3e');
  circle(480, 250, 45, task.coreOn ? '#b9e67a' : '#475849');
  g.strokeStyle = '#d6c27a'; g.lineWidth = 4; g.beginPath(); g.arc(480, 250, 45, 0, TAU); g.stroke();
  if (task.coreOn) {
    for (let i = 0; i < 8; i++) {
      const a = T * 2 + i * TAU / 8;
      circle(480 + Math.cos(a) * 60, 250 + Math.sin(a) * 60, 5, '#f2d579');
    }
  }
  txt('СЕРДЦЕ', 480, 250, 13, task.coreOn ? '#344b2b' : '#d5d7c2');

  task.slots.forEach(s => {
    circle(s.x, s.y, 18, s.filled ? '#b9e67a' : '#455348');
    g.strokeStyle = '#c4d59a'; g.lineWidth = 2; g.beginPath(); g.arc(s.x, s.y, 18, 0, TAU); g.stroke();
  });
  task.cores.forEach(c => {
    if (c.got) return;
    circle(c.x, c.y, 18, '#80dfba');
    txt('◉', c.x, c.y, 14);
  });
  task.nodes.forEach((n, i) => {
    circle(n.x, n.y, 12, n.linked ? '#f2d579' : '#687963');
    if (i > 0) {
      const p = task.nodes[i - 1];
      g.strokeStyle = p.linked && n.linked ? '#f2d579' : '#66715b';
      g.lineWidth = 3; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(n.x, n.y); g.stroke();
    }
  });
  if (task.linkAt >= task.nodes.length) {
    roundRect(420, 380, 120, 44, 10, task.switchOn ? '#b9e67a' : '#f2d579');
    txt(task.switchOn ? 'РАБОТАЕТ' : 'ЗАПУСК', 480, 402, 13, '#263b2c');
  }
  if (task.holding) txt('◉', player.x + 20, player.y - 70, 16);
  txt('2 ядра → линии → ЗАПУСК', 480, 40, 14, '#2a6a9a');
}

function drawMenuBg() {
  skyBg();
  // Title-screen clearing with the arriving platform and its passengers.
  g.fillStyle='#76563d';g.fillRect(385,260,190,205);g.strokeStyle='#473b32';g.lineWidth=5;g.strokeRect(385,260,190,205);
  g.fillStyle='#aec785';g.beginPath();g.moveTo(375,270);g.lineTo(480,190);g.lineTo(585,270);g.closePath();g.fill();g.stroke();
  drawPlatform(480, 365, true); arina(440, 350); matya(520, 350);
  txt('Там, где просыпаются механизмы', 480, 118, 25, '#315d39');
}

function render() {
  if (scene === 'menu' || scene === 'intro' || scene === 'ending') drawMenuBg();
  else if (scene === 'play') drawPlay();
  else skyBg();
  const telemetry = task?.kind === 'fly' && task.mode === 'air' ? `Высота ${Math.round(task.plat.z)} · скорость ${keys.ShiftLeft || keys.ShiftRight ? 'быстро' : 'обычно'} · двигатель ВКЛ` : 'WASD · E';
  hud.innerHTML = `<span>Глава 54 · Эп. ${S.ep}/6</span><span>${S.muted ? '🔇' : '🔊'} · ${telemetry}</span>`;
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
  if (e.code === 'Escape') {
    e.preventDefault();
    if (!overlay.hidden && scene === 'play') hideCard();
    else if (scene === 'play') pause();
  }
  if (e.code === 'KeyH' && scene === 'play') showToast(EP[S.ep - 1].hint, 4);
});
window.addEventListener('keyup', e => { keys[e.code] = false; });

function canvasPos(e) {
  const r = cv.getBoundingClientRect();
  const sx = W / r.width, sy = H / r.height;
  const t = e.touches ? e.touches[0] || e.changedTouches[0] : e;
  return { x: (t.clientX - r.left) * sx, y: (t.clientY - r.top) * sy };
}
cv.addEventListener('mousedown', e => {
  if (!started) { started = true; ensureAudio(); if (ac && ac.state === 'suspended') ac.resume(); }
  const p = canvasPos(e); pointer.down = true; onPointer(p.x, p.y, true); save();
});
window.addEventListener('mouseup', () => { pointer.down = false; });
cv.addEventListener('mousemove', e => { const p = canvasPos(e); onPointer(p.x, p.y, false); });
cv.addEventListener('touchstart', e => {
  e.preventDefault();
  if (!started) { started = true; ensureAudio(); if (ac && ac.state === 'suspended') ac.resume(); }
  const p = canvasPos(e); pointer.down = true; onPointer(p.x, p.y, true); save();
}, { passive: false });
cv.addEventListener('touchend', e => { e.preventDefault(); pointer.down = false; }, { passive: false });
cv.addEventListener('touchmove', e => { e.preventDefault(); onPointer(canvasPos(e).x, canvasPos(e).y, false); }, { passive: false });

document.querySelectorAll('.ch54-touch [data-key]').forEach(btn => {
  const map = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', rise: 'Space', lower: 'KeyC', e: 'KeyE', esc: 'Escape', hint: 'KeyH' };
  const code = map[btn.dataset.key];
  const down = e => {
    e.preventDefault(); keys[code] = true;
    if (code === 'KeyE') { tryInteract(); save(); }
    if (code === 'Escape') pause();
    if (code === 'KeyH' && scene === 'play') showToast(EP[S.ep - 1].hint, 4);
  };
  const up = () => { keys[code] = false; };
  btn.addEventListener('touchstart', down, { passive: false });
  btn.addEventListener('touchend', up);
  btn.addEventListener('mousedown', down);
  btn.addEventListener('mouseup', up);
});

menu();
requestAnimationFrame(loop);
})();
