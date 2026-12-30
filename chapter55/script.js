'use strict';
(() => {
const $ = s => document.querySelector(s);
const cv = $('#ch55-cv'), g = cv.getContext('2d');
const hud = $('#ch55-hud'), overlay = $('#ch55-overlay'), card = $('#ch55-card');
const W = 960, H = 540, TAU = Math.PI * 2, KEY = 'ch55_progress';

const EP = [
  { name: 'Отражение платформы', place: 'Портал и стеклянные острова', intro: 'Матя и Арина пролетают сквозь портал. Отражение платформы повторяет маршрут с предсказуемой задержкой. Пролетите кольца, приведите отражение на площадку и приземлитесь у дворца.', task: 'Пройдите воздушный маршрут и дождитесь, пока отражение коснётся зеркальной площадки.', hint: 'WASD — лететь, Shift — ускориться, Space/C — высота. Голубой контур показывает платформу сейчас, фиолетовый — её отражение с задержкой.', kind: 'fly' },
  { name: 'По ту сторону стекла', place: 'Зеркальный дворец', intro: 'В дворце мосты и проходы меняются вместе с отражённой стороной. Найдите безопасные зеркала и пройдите путь через оба варианта зала.', task: 'Активируйте площадку в обычном мире, переключитесь на отражение и откройте дальний проход.', hint: 'Q переключает сторону. На обычной стороне нажмите E у голубой плиты, на зеркальной — у фиолетовой. Выход появится после обеих плит.', kind: 'sides' },
  { name: 'Комната двойников', place: 'Зал отражённых движений', intro: 'Отражения Мати и Арины выполняют заранее показанную последовательность. Совместите действия настоящих героинь с отражёнными переключателями.', task: 'Повторите три показанных знака по порядку. Отражение сразу показывает следующий шаг.', hint: 'Подойдите к знакам и нажмите E в последовательности, нарисованной над залом. Ошиблись — можно начать сначала.', kind: 'double' },
  { name: 'Осколки неба', place: 'Разлом над дворцом', intro: 'Стеклянные острова разошлись. Перенесите крупные осколки и соедините безопасный маршрут к башне.', task: 'Установите четыре осколка в отмеченные места; последний образует посадочную площадку.', hint: 'E у осколка — взять, E у светящегося места — поставить. Backspace отменяет последнюю установку.', kind: 'bridge' },
  { name: 'Зал потерянных отражений', place: 'Галерея зеркал', intro: 'В каждом зеркале виден отдельный путь. Осмотрите настоящие ориентиры и найдите три отражения, совпадающие с их расположением.', task: 'Сверьте символы на площадках с изображениями в зеркалах и активируйте верную тройку.', hint: 'Золотой знак в зале показывает, какой символ искать в зеркале. Осмотрите все три стены; неверное зеркало можно попробовать снова.', kind: 'truth' },
  { name: 'Последнее отражение', place: 'Центральное зеркало', intro: 'Центральное зеркало раскололось. Установите осколки, соедините энергетические линии по обе стороны и вместе с Ариной стабилизируйте пространство.', task: 'Установите три осколка, переключите сторону и активируйте обе панели.', hint: 'Перенесите 3 осколка в гнёзда, нажмите Q для второй стороны, затем E у двух панелей и центрального запуска.', kind: 'finale' }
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
  card.innerHTML = `<h2>${title}</h2><p>${body}</p><div class="ch55-card-actions"></div>`;
  const box = card.querySelector('.ch55-card-actions');
  (actions || []).forEach(a => {
    const b = document.createElement('button');
    b.textContent = a.text;
    if (a.secondary) b.className = 'ch55-secondary';
    b.onclick = () => { SFX.click(); a.fn(); };
    box.appendChild(b);
  });
}
function hideCard() { overlay.hidden = true; card.innerHTML = ''; }

function menu() {
  scene = 'menu';
  showCard('Глава 55. Зеркальная сторона',
    `После механического леса Матя и Арина пролетают через портал в мир стеклянных островов и отражённых дворцов. Здесь отражения иногда ведут в собственные пространства, а Центральное зеркало раскололось.<br><br>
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
      showToast(ep.kind === 'fly' ? 'WASD — полёт · Space/C — высота · держите фиолетовое эхо на площадке' : 'E — действие · Q — смена стороны · Esc — пауза', 3.2);
    } }
  ]);
  save();
}

function completeEpisode() {
  const n = S.ep;
  if (!S.done.includes(n)) S.done.push(n);
  SFX.win(); save(); P.cheer = 2; player.cheer = 2;
  showCard('Получилось! ✨', n === 6
    ? 'Центральное зеркало стабильно. Дворцы и острова вернулись на места.'
    : 'Зеркальный механизм откликнулся, и путь дальше открылся.', [
    { text: n < 6 ? 'Следующий эпизод' : 'Завершить главу', fn: () => {
      hideCard();
      if (n < 6) { S.ep = n + 1; task = null; save(); startEpisode(); }
      else finish();
    } }
  ]);
}

function finish() {
  scene = 'ending'; save();
  showCard('Глава 55 завершена!',
    `Центральное зеркало восстановлено. Парящие острова вернулись на места, дворцы перестали искажаться, а отражение синхронно повторяет движения Мати и Арины.<br><br>
    Девочки возвращаются на платформу и вместе пролетают через открывшийся портал.<br><br>
    <b>«Даже отражение может скрывать целый мир».</b>`,
    [
      { text: 'Продолжить путешествие', fn: () => {
        try {
          if (window.parent && window.parent !== window && typeof window.parent.onChapterCompleted === 'function')
            window.parent.onChapterCompleted(55, { completed: true, chapter: 55, done: S.done.slice() });
        } catch (e) {}
        location.href = '../chapter56/index.html';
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
      history: [], mirror: { x: 180, y: 280, z: 0 }, mirrorDelay: 36,
      mirrorPlate: { x: 720, y: 200, active: false },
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
  if (kind === 'sides') {
    return { kind, side: 'real', realPlate: false, mirrorPlate: false, door: false,
      safe: [{ x: 180, y: 380 }, { x: 740, y: 330 }] };
  }
  if (kind === 'double') {
    return { kind, switches: [{ x: 250, y: 340, icon: '◉' }, { x: 480, y: 240, icon: '◇' }, { x: 710, y: 340, icon: '✦' }],
      sequence: [0, 2, 1], progress: 0, echoStep: -1, resetAt: 0 };
  }
  if (kind === 'truth') {
    return { kind, clues: [{ x: 150, y: 390, symbol: '☼', seen: false }, { x: 480, y: 400, symbol: '◇', seen: false }, { x: 810, y: 390, symbol: '✦', seen: false }],
      mirrors: [{ x: 270, y: 230, symbol: '✦', found: false }, { x: 480, y: 230, symbol: '☼', found: false }, { x: 690, y: 230, symbol: '◇', found: false }],
      order: [1, 2, 0], progress: 0 };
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
      { x: 140, y: 410, got: false },
      { x: 480, y: 430, got: false },
      { x: 820, y: 410, got: false }
    ],
    slots: [
      { x: 380, y: 260, filled: false },
      { x: 480, y: 230, filled: false },
      { x: 580, y: 260, filled: false }
    ],
    holding: null,
    nodes: [
      { x: 330, y: 150, linked: false, side: 'real' },
      { x: 630, y: 150, linked: false, side: 'mirror' }
    ],
    linkAt: 0,
    side: 'real',
    switchOn: false,
    coreOn: false
  };
}

const near = (ax, ay, bx, by, r = 50) => Math.hypot(ax - bx, ay - by) < r;

function toggleMirrorSide() {
  if (!task || scene !== 'play' || !['sides', 'finale'].includes(task.kind)) return;
  task.side = task.side === 'real' ? 'mirror' : 'real';
  if (task.kind === 'sides' && mirrorBlocked(player.x, player.y, task.side)) {
    player.x = task.side === 'real' ? 610 : 330; player.y = 330;
    arinaPos.x = player.x - 70; arinaPos.y = player.y;
    showToast('Здесь стена изменилась — вы перемещены на безопасную площадку.');
  }
  SFX.power();
  if (task.kind !== 'sides' || !mirrorBlocked(player.x, player.y, task.side))
    showToast(task.side === 'real' ? 'Обычная сторона · голубой свет' : 'Зеркальная сторона · фиолетовый свет');
}

function mirrorBlocked(x, y, side) {
  return side === 'real'
    ? x > 375 && x < 585 && y > 225 && y < 435
    : x > 350 && x < 565 && y > 140 && y < 285;
}

function undoShard() {
  if (!task || task.kind !== 'bridge') return;
  const placed = task.pieces.filter(p => p.placed >= 0).sort((a,b) => b.placed-a.placed)[0];
  if (!placed) { showToast('Пока нечего отменять.'); return; }
  placed.placed = -1; placed.x = 120 + placed.id * 100; placed.y = 380 + (placed.id % 2) * 20;
  task.selected = null; SFX.click(); showToast('Последний осколок возвращён.'); save();
}

function tryInteract() {
  if (!task || scene !== 'play') return;
  const px = player.x, py = player.y;
  P.use = 0.35; SFX.click();

  if (task.kind === 'fly') {
    if (task.mode === 'air') {
        if (near(task.plat.x, task.plat.y, task.island.x, task.island.y, 90)) {
        if (task.rings.every(r => r.passed) && task.mirrorPlate.active) {
          task.island.landed = true; task.mode = 'ground';
          player.x = task.island.x - 40; player.y = task.island.y + 20;
          arinaPos.x = player.x - 70; arinaPos.y = player.y;
          SFX.ok(); showToast('Отражение совпало — посадка безопасна!'); setTimeout(completeEpisode, 450);
        } else showToast(task.rings.every(r => r.passed) ? 'Подождите, пока фиолетовое отражение коснётся площадки.' : 'Сначала пролетите все 3 кольца.');
      }
      return;
    }
    if (!task.rings.every(r => r.passed)) {
      task.mode = 'air';
      task.plat.x = player.x; task.plat.y = player.y - 40; task.plat.z = 0;
      SFX.place(); showToast('Взлёт! Ищите золотые кольца');
    }
    return;
  }

  if (task.kind === 'sides') {
    if (task.side === 'real' && !task.realPlate && near(px, py, 220, 355, 80)) {
      task.realPlate = true; SFX.ok(); showToast('Голубая плита активирована. Теперь Q — зеркальная сторона.'); return;
    }
    if (task.side === 'mirror' && task.realPlate && !task.mirrorPlate && near(px, py, 730, 250, 85)) {
      task.mirrorPlate = true; SFX.power(); showToast('Отражённый мост закреплён. Ищите дверь справа.'); return;
    }
    if (task.realPlate && task.mirrorPlate && near(px, py, 870, 360, 90)) {
      task.door = true; SFX.win(); setTimeout(completeEpisode, 350); return;
    }
    showToast(task.side === 'real' ? 'Найдите голубую плиту слева.' : 'Найдите фиолетовую плиту справа.'); return;
  }

  if (task.kind === 'double') {
    const expected = task.sequence[task.progress];
    const hit = task.switches.findIndex(s => near(px, py, s.x, s.y, 72));
    if (hit < 0) { showToast('Подойдите к одному из трёх знаков.'); return; }
    if (hit !== expected) {
      task.progress = 0; task.echoStep = -1; task.resetAt = T + 1.2;
      SFX.bad(); showToast('Двойник повторил неверный шаг. Последовательность показана заново.'); return;
    }
    task.echoStep = hit; task.progress++; SFX.ok();
    showToast(`Совпадение ${task.progress}/3 — отражение повторило движение.`);
    if (task.progress === task.sequence.length) setTimeout(completeEpisode, 450);
    return;
  }

  if (task.kind === 'truth') {
    const clue = task.clues.find(c => near(px, py, c.x, c.y, 72));
    if (clue && !clue.seen) { clue.seen = true; SFX.place(); showToast('На настоящей площадке знак ' + clue.symbol + '. Запомните его.'); return; }
    const mi = task.mirrors.findIndex(m => near(px, py, m.x, m.y, 78));
    if (mi >= 0 && !task.mirrors[mi].found) {
      const mirror = task.mirrors[mi], matchingClue = task.clues.find(c => c.symbol === mirror.symbol);
      if (!matchingClue?.seen) { showToast('Сначала осмотрите настоящий знак ' + mirror.symbol + ' в зале.'); return; }
      mirror.found = true; SFX.power(); showToast('Отражение совпало со знаком ' + mirror.symbol + '.');
      if (task.mirrors.every(m => m.found)) setTimeout(completeEpisode, 450);
      return;
    }
    showToast('Исследуйте знак на полу и найдите зеркало с таким же символом.'); return;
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
    if (task.slots.every(s => s.filled)) {
      for (const n of task.nodes) {
        if (!n.linked && n.side === task.side && near(px, py, n.x, n.y, 65)) {
          n.linked = true; task.linkAt++; SFX.place(); showToast('Панель ' + (n.side === 'real' ? 'реального' : 'зеркального') + ' мира подключена.'); return;
        }
      }
      if (task.linkAt >= task.nodes.length && task.side === 'mirror' && !task.switchOn && near(px, py, 480, 400, 75)) {
        task.switchOn = true; task.coreOn = true; SFX.win(); showToast('Центральное зеркало восстановлено!'); setTimeout(completeEpisode, 550); return;
      }
    }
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
    if (task.slots.every(s => s.filled) && task.linkAt < task.nodes.length) showToast('Переключите сторону Q и подключите панели на обеих сторонах.');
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
    task.history.push({ x: task.plat.x, y: task.plat.y, z: task.plat.z });
    if (task.history.length > task.mirrorDelay + 8) task.history.shift();
    const delayed = task.history[Math.max(0, task.history.length - task.mirrorDelay - 1)];
    if (delayed) Object.assign(task.mirror, delayed);
    if (task.rings.every(r => r.passed) && near(task.mirror.x, task.mirror.y, task.mirrorPlate.x, task.mirrorPlate.y, 54)) {
      task.mirrorPlate.active = true;
    }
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
        showToast(n >= 3 ? 'Все кольца! Доведите фиолетовое эхо до площадки' : ('Кольцо! ' + n + '/3'));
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
    const nx = clamp(player.x + dx * sp, 40, W - 40), ny = clamp(player.y + dy * sp, 120, H - 30);
    if (!(task.kind === 'sides' && mirrorBlocked(nx, ny, task.side))) { player.x = nx; player.y = ny; }
    if (dx) { P.dir = dx; player.dir = dx; }
    P.walk += dt * 10; player.walk = P.walk;
  }
  let tx = player.x - 70 * P.dir, ty = player.y;
  if (task.kind === 'finale' && task.nodes[0].linked && !task.nodes[1].linked) {
    // Arina walks to and holds the second panel while Matya switches sides.
    tx = task.nodes[1].x; ty = task.nodes[1].y + 48;
  }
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
  grd.addColorStop(0, '#b5d8ef'); grd.addColorStop(0.52, '#7787c6'); grd.addColorStop(1, '#282c5a');
  g.fillStyle = grd; g.fillRect(0, 0, W, H);
  // Floating glass islands and a distant palace made from simple low-cost shapes.
  for (let i=0;i<7;i++) {
    const x=70+i*145, y=150+(i%3)*55;
    g.globalAlpha=.34;g.fillStyle=i%2?'#cceeff':'#e5dfff';g.beginPath();g.ellipse(x,y,74,28,0,0,TAU);g.fill();g.globalAlpha=1;
    g.strokeStyle='#e9f4ff';g.lineWidth=2;g.beginPath();g.ellipse(x,y,74+Math.sin(T+i)*3,28,0,0,TAU);g.stroke();
  }
  g.globalAlpha=.2;g.fillStyle='#ffffff';for(let i=0;i<4;i++){const x=90+i*250;g.beginPath();g.moveTo(x,0);g.lineTo(x+45,0);g.lineTo(x+175,420);g.lineTo(x+120,420);g.closePath();g.fill()}g.globalAlpha=1;
  g.fillStyle='#383c70';g.fillRect(0,430,W,110);g.strokeStyle='#dcecff';g.lineWidth=3;g.beginPath();g.moveTo(0,430);g.quadraticCurveTo(230,416,455,432);g.quadraticCurveTo(735,450,960,425);g.stroke();
  // Repeating mirror frames in the far palace.
  for(let i=0;i<5;i++){const x=230+i*125;g.fillStyle='#59639c';g.fillRect(x,225,52,205);g.strokeStyle='#d8e7ff';g.lineWidth=3;g.strokeRect(x,225,52,205);g.globalAlpha=.45;g.fillStyle='#bbdff4';g.fillRect(x+7,232,38,190);g.globalAlpha=1}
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
  g.fillStyle = '#80b9dc'; g.strokeStyle = '#e5f1ff'; g.lineWidth = 3;
  g.beginPath(); g.ellipse(x, y, w, w * 0.35, 0, 0, TAU); g.fill();
  g.stroke(); g.fillStyle = '#526795';
  g.beginPath(); g.moveTo(x - w * 0.7, y); g.lineTo(x, y + w * 0.6); g.lineTo(x + w * 0.7, y); g.fill();
}

function drawPlay() {
  skyBg();
  if (S.ep === 5) {
    g.fillStyle = '#25264c'; g.fillRect(0, 425, W, 115);
    g.strokeStyle = '#a5b7e8'; g.lineWidth = 4;
    for(let i=0;i<4;i++){g.beginPath();g.moveTo(i*270-20,430);g.quadraticCurveTo(i*260+70,310,i*230+145,180);g.stroke()}
    for(let i=0;i<8;i++){g.globalAlpha=.18+Math.sin(T*2+i)*.08;circle((i*137+70)%W,240+(i%3)*55,30,'#e1dcff')}g.globalAlpha=1;
  }
  if (!task) return;
  if (task.kind === 'fly') drawFly();
  else if (task.kind === 'bridge') drawBridge();
  else if (task.kind === 'wind') drawWind();
  else if (task.kind === 'city') drawCity();
  else if (task.kind === 'lighthouse') drawLighthouse();
  else if (task.kind === 'sides') drawSides();
  else if (task.kind === 'double') drawDouble();
  else if (task.kind === 'truth') drawTruth();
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
  txt('✧', task.island.x, task.island.y - 20, 28, '#eaf2ff');
  circle(task.mirrorPlate.x, task.mirrorPlate.y, 28, task.mirrorPlate.active ? '#b9edff' : '#8a70ba');
  g.strokeStyle = task.mirrorPlate.active ? '#f4e5a0' : '#ded8ff'; g.lineWidth = 4; g.beginPath(); g.arc(task.mirrorPlate.x, task.mirrorPlate.y, 38 + Math.sin(T*4)*2, 0, TAU); g.stroke();
  txt(task.mirrorPlate.active ? 'ЭХО ✓' : 'ЭХО', task.mirrorPlate.x, task.mirrorPlate.y + 48, 12, '#eff0ff');
  if (task.mode === 'air') {
    g.globalAlpha = .32; drawPlatform(task.mirror.x, task.mirror.y, true, task.mirror.z); g.globalAlpha = 1;
    drawPlatform(task.plat.x, task.plat.y, true, task.plat.z);
    txt('Кольца: ' + task.rings.filter(r => r.passed).length + '/3 · задержка отражения ' + (task.mirrorDelay/60).toFixed(1) + ' с', 480, 50, 14, '#eff0ff');
  } else {
    drawPlatform(task.island.x - 20, task.island.y - 30, false);
  }
}

function drawBridge() {
  // Glass fragments form a visible route between the broken sky islands.
  island(70, 300, 110); island(890, 300, 110);
  g.strokeStyle='#e0eaff';g.lineWidth=3;g.setLineDash([8,10]);g.beginPath();g.moveTo(140,300);g.lineTo(820,300);g.stroke();g.setLineDash([]);
  task.slots.forEach((s, i) => {
    const filled = task.pieces.some(p => p.placed === i);
    g.save();g.translate(s.x,s.y);g.rotate(-.05);
    roundRect(-44,-15,88,30,8,filled?'#9bdcf0':'#576b9c');
    g.strokeStyle=filled?'#e7f5ff':'#cfdbff';g.lineWidth=3;g.strokeRect(-44,-15,88,30);g.restore();
    txt(filled?'✓':String(i+1),s.x,s.y,14,'#fff');
  });
  task.pieces.forEach(p => {
    g.save(); g.translate(p.x, p.y); g.rotate(p.rot * Math.PI / 2);
    g.globalAlpha = task.selected === p.id ? 0.62 : 1;
    g.fillStyle=task.selected===p.id?'#f4d993':'#96c7ef';g.strokeStyle='#f1f4ff';g.lineWidth=3;
    g.beginPath();g.moveTo(-38,0);g.lineTo(-20,-16);g.lineTo(31,-12);g.lineTo(40,2);g.lineTo(20,16);g.lineTo(-30,12);g.closePath();g.fill();g.stroke();
    g.globalAlpha=1;txt(String(p.id+1),0,0,13,'#273052');
    g.restore();
  });
  txt('ОСКОЛКИ · ' + task.pieces.filter(p => p.placed >= 0).length + '/4 · E ВЗЯТЬ / E ПОСТАВИТЬ · BACKSPACE ОТМЕНА', 480, 50, 13, '#f4f0ff');
}

function drawSides() {
  const reflected = task.side === 'mirror';
  rect(0, 425, 960, 115, reflected ? '#39366e' : '#46647f');
  // Each side has a genuinely different route and different solid barriers.
  if (!reflected) {
    roundRect(378, 222, 207, 214, 18, '#526a87');
    g.strokeStyle='#a5e4ff';g.lineWidth=4;g.strokeRect(378,222,207,214);
    for(let i=0;i<5;i++) { g.beginPath();g.moveTo(400+i*38,235);g.lineTo(400+i*38,423);g.stroke(); }
    [[105,355],[220,355],[335,355]].forEach(([x,y],i)=>{roundRect(x-45,y-20,90,40,12,i===2?'#344158':'#83d5ed');g.strokeStyle='#d7f7ff';g.strokeRect(x-45,y-20,90,40)});
    txt('ГОЛУБОЙ МОСТ · НАСТОЯЩАЯ СТОРОНА', 480, 65, 14, '#f0f5ff');
  } else {
    roundRect(350, 138, 215, 147, 18, '#5b4b87');
    g.strokeStyle='#e5c8ff';g.lineWidth=4;g.strokeRect(350,138,215,147);
    // Floating slabs form a route only in the mirror space.
    [[390,335],[500,300],[610,270],[720,250]].forEach(([x,y],i)=>{g.save();g.translate(x,y);g.rotate(-.08);roundRect(-48,-13,96,26,8,i<2?'#7068a9':'#c29ee8');g.strokeStyle='#e9d9ff';g.lineWidth=3;g.strokeRect(-48,-13,96,26);g.restore()});
    txt('ПАРЯЩИЙ МОСТ · ЗЕРКАЛЬНАЯ СТОРОНА', 480, 65, 14, '#f4eaff');
  }
  circle(220,355,25,task.realPlate?'#9bf0ff':'#4389aa');txt(task.realPlate?'✓':'●',220,355,17,'#fff');
  circle(730,250,25,task.mirrorPlate?'#f2d4ff':'#7958a4');txt(task.mirrorPlate?'✓':'◇',730,250,17,'#fff');
  roundRect(824,326,92,70,12,task.door?'#d8e9ff':'#516187');g.strokeStyle='#e6eeff';g.lineWidth=3;g.strokeRect(824,326,92,70);
  txt(task.door?'ОТКРЫТО':'ДВЕРЬ',870,360,13,'#fff');
  roundRect(365,10,230,38,12,reflected?'#e8dcff':'#d5f3ff');
  txt(reflected?'Q · ЗЕРКАЛЬНАЯ СТОРОНА':'Q · ОБЫЧНАЯ СТОРОНА',480,29,14,'#273052');
}

function drawDouble() {
  // A clear mirror gallery with the intended sequence visible before interaction.
  rect(125,105,710,330,'#3f4778');g.strokeStyle='#d7e9ff';g.lineWidth=5;g.strokeRect(125,105,710,330);
  g.globalAlpha=.35;g.fillStyle='#c6dbff';g.fillRect(145,125,670,290);g.globalAlpha=1;
  g.save();g.globalAlpha=.28;g.translate(W,0);g.scale(-1,1);arina(arinaPos.x,arinaPos.y);matya(player.x,player.y);g.restore();
  task.switches.forEach((s,i)=>{
    const order=task.sequence.indexOf(i)+1,active=task.echoStep===i;
    circle(s.x,s.y,42,active?'#f6dc9a':'#6676b1');g.strokeStyle=active?'#fff2b9':'#dce7ff';g.lineWidth=4;g.beginPath();g.arc(s.x,s.y,42,0,TAU);g.stroke();
    txt(s.icon,s.x,s.y,24,'#fff');
    circle(s.x,s.y-64,17,'#f4e9ff');txt(String(order),s.x,s.y-64,14,'#33395e');
  });
  g.strokeStyle='#ebd7ff';g.lineWidth=3;g.setLineDash([7,8]);g.beginPath();g.moveTo(250,340);g.lineTo(710,340);g.stroke();g.setLineDash([]);
  txt(`НАСТОЯЩИЕ ШАГИ ${task.progress}/3 · ОТРАЖЕНИЕ ${task.echoStep<0?'ГОТОВО':'ПОВТОРИЛО'}`,480,52,14,'#f3edff');
}

function drawTruth() {
  rect(0,425,960,115,'#34385d');
  txt('СОВПАДЕНИЯ НАХОДЯТСЯ ИССЛЕДОВАНИЕМ, НЕ СЛУЧАЙНЫМ ВЫБОРОМ',480,55,13,'#f4f0ff');
  task.clues.forEach((c,i)=>{
    circle(c.x,c.y,27,c.seen?'#a7e5f4':'#6275a5');g.strokeStyle='#e2eeff';g.lineWidth=3;g.beginPath();g.arc(c.x,c.y,27,0,TAU);g.stroke();
    txt(c.symbol,c.x,c.y,20,'#fff');txt(c.seen?'ЗНАК НАЙДЕН':'ОСМОТРЕТЬ',c.x,c.y+45,10,'#f5f3ff');
  });
  task.mirrors.forEach((m,i)=>{
    roundRect(m.x-52,155,104,145,16,m.found?'#a9d9ec':'#6b5e9d');
    g.strokeStyle=m.found?'#e4f6ff':'#d4c6ff';g.lineWidth=4;g.strokeRect(m.x-52,155,104,145);
    g.globalAlpha=.38;g.fillStyle='#fff';g.fillRect(m.x-42,165,84,125);g.globalAlpha=1;
    txt(m.symbol,m.x,224,34,m.found?'#30425d':'#fff');
    txt(m.found?'СОВПАЛО ✓':'ЗЕРКАЛО '+(i+1),m.x,320,11,'#f4f0ff');
  });
  txt('Знаки на полу показывают, какие отражения правдивы.',480,390,14,'#fff');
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
  // The central mirror changes its glow with the active side.
  roundRect(320, 150, 320, 210, 25, '#424a82');
  g.strokeStyle='#d9e8ff';g.lineWidth=5;g.strokeRect(320,150,320,210);
  roundRect(340,170,280,170,20,task.side==='mirror'?'#785b9b':'#5986a5');
  circle(480, 255, 52, task.coreOn ? '#f0e1a1' : (task.side==='mirror'?'#af9ce0':'#8bcbe2'));
  g.strokeStyle = '#e9efff'; g.lineWidth = 4; g.beginPath(); g.arc(480, 255, 52, 0, TAU); g.stroke();
  if (task.coreOn) {
    for (let i = 0; i < 8; i++) {
      const a = T * 2 + i * TAU / 8;
      circle(480 + Math.cos(a) * 60, 250 + Math.sin(a) * 60, 5, '#f2d579');
    }
  }
  txt('ЗЕРКАЛО', 480, 255, 13, '#273052');

  task.slots.forEach(s => {
    circle(s.x, s.y, 20, s.filled ? '#f0dd9a' : '#6272a7');
    g.strokeStyle = '#e9f1ff'; g.lineWidth = 3; g.beginPath(); g.arc(s.x, s.y, 20, 0, TAU); g.stroke();
  });
  task.cores.forEach(c => {
    if (c.got) return;
    circle(c.x, c.y, 20, '#93d8f0');
    txt('◉', c.x, c.y, 14);
  });
  task.nodes.forEach((n, i) => {
    circle(n.x, n.y, n.linked ? 20 : 15, n.linked ? '#f0dd9a' : (n.side==='mirror'?'#a67ed0':'#6db7d0'));
    txt(n.side==='mirror'?'ОТРАЖЕНИЕ':'МАТЯ',n.x,n.y-32,10,'#f5f3ff');
    if (i > 0) {
      const p = task.nodes[i - 1];
      g.strokeStyle = p.linked && n.linked ? '#f2d579' : '#8ba4df';
      g.lineWidth = 3; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(n.x, n.y); g.stroke();
    }
  });
  if (task.linkAt >= task.nodes.length) {
    roundRect(420, 380, 120, 44, 10, task.switchOn ? '#f0dd9a' : '#d9c5f0');
    txt(task.switchOn ? 'СИНХРОННО ✓' : 'ЗАПУСК', 480, 402, 13, '#273052');
  }
  if (task.holding) txt('◉', player.x + 20, player.y - 70, 16);
  roundRect(375,14,210,34,10,task.side==='mirror'?'#f0ddff':'#d8f1ff');
  txt(task.side==='mirror'?'ЗЕРКАЛЬНАЯ СТОРОНА · Q':'ОБЫЧНАЯ СТОРОНА · Q',480,31,12,'#273052');
  txt(`ОСКОЛКИ ${task.slots.filter(s=>s.filled).length}/3 · ПАНЕЛИ ${task.linkAt}/2`,480,68,14,'#f0efff');
}

function drawMenuBg() {
  skyBg();
  island(200,400,115);island(760,390,135);
  // A palace facade and the arriving platform reflected across its central mirror.
  g.fillStyle='#4a5289';g.strokeStyle='#e1eaff';g.lineWidth=5;g.fillRect(350,185,260,270);g.strokeRect(350,185,260,270);
  g.fillStyle='#a8d7ee';g.fillRect(390,215,180,210);g.strokeStyle='#f1f4ff';g.lineWidth=4;g.strokeRect(390,215,180,210);
  for(let i=0;i<3;i++){g.beginPath();g.moveTo(410+i*70,215);g.lineTo(410+i*70,425);g.stroke()}
  drawPlatform(480, 380, true); arina(440, 360); matya(520, 360);
  g.globalAlpha=.32;drawPlatform(710,335,true);arina(670,315);matya(750,315);g.globalAlpha=1;
  txt('ЗЕРКАЛЬНАЯ СТОРОНА', 480, 118, 28, '#f2efff');
}

function render() {
  if (scene === 'menu' || scene === 'intro' || scene === 'ending') drawMenuBg();
  else if (scene === 'play') drawPlay();
  else skyBg();
  const sideStatus = task && ['sides','finale'].includes(task.kind) ? (task.side === 'mirror' ? 'ЗЕРКАЛЬНО' : 'ОБЫЧНО') : '';
  const telemetry = task?.kind === 'fly' && task.mode === 'air' ? `Высота ${Math.round(task.plat.z)} · отражение ${task.mirrorPlate.active?'площадка активна':'в пути'}` : (sideStatus || 'WASD · E');
  hud.innerHTML = `<span>Глава 55 · Эп. ${S.ep}/6</span><span>${S.muted ? '🔇' : '🔊'} · ${telemetry}</span>`;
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
  if (e.code === 'KeyQ' && scene === 'play') { e.preventDefault(); toggleMirrorSide(); save(); }
  if (e.code === 'Backspace' && scene === 'play') { e.preventDefault(); undoShard(); }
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

document.querySelectorAll('.ch55-touch [data-key]').forEach(btn => {
  const map = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', rise: 'Space', lower: 'KeyC', mirror: 'KeyQ', undo: 'Backspace', e: 'KeyE', esc: 'Escape', hint: 'KeyH' };
  const code = map[btn.dataset.key];
  const down = e => {
    e.preventDefault(); keys[code] = true;
    if (code === 'KeyE') { tryInteract(); save(); }
    if (code === 'KeyQ') { toggleMirrorSide(); save(); }
    if (code === 'Backspace') undoShard();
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
