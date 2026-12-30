(() => {
'use strict';
const $ = s => document.querySelector(s);
const SK = 'ch42_state', PK = 'ch42_progress', VK = 'ch42_vol';
const rj = (k, f) => { try { const r = localStorage.getItem(k); return r ? JSON.parse(r) : f; } catch { return f; } };
const wj = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const cl = (v, a, b) => Math.max(a, Math.min(b, v));
const mf = m => 440 * Math.pow(2, (m - 69) / 12);
const offs = [];
const on = (el, ev, fn, o) => { el.addEventListener(ev, fn, o); offs.push(() => el.removeEventListener(ev, fn, o)); };

/* ---------- данные ---------- */
const FR = { 1: { n: 'Площадка', a: [0, 1, 2, 1] }, 2: { n: 'Электро', a: [3, 2, 0, 1] }, 3: { n: 'Поп', a: [1, 3, 2, 0] }, 4: { n: 'Мем', a: [2, 0, 3, 3] } };
const TARGET = [3, 2, 4, 1], LN = [72, 76, 79, 84], KEYS = ['D', 'F', 'J', 'K'];
const LANEKEY = { KeyD: 0, ArrowLeft: 0, KeyF: 1, ArrowDown: 1, KeyJ: 2, ArrowUp: 2, KeyK: 3, ArrowRight: 3, Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3 };
const CH = { a: [0, 3], b: [1, 2], c: [0, 2], d: [1, 3], e: [0, 1], f: [2, 3] };
const TS = TARGET.flatMap(i => FR[i].a).join('');
const RC = {
  1: { bpm: 96, sty: 'plaza', bars: ['0...0...', '1...1...', '0.1.0.1.', '2...3...', '0.1.2.3.', '3.2.1.0.', '0.1.2.3.', '0.1.2.3a'] },
  3: { bpm: 112, sty: 'pop', bars: ['0...1...', '2.3.2.3.', '0.1.2.3.', 'a...b...', '........', '0.1.2.3.', '01230123', '0123..a.', 'a.b.a.b.', 'e.f.e.f.c.d.c.d.'] },
  6: { bpm: 120, sty: 'fin', bars: ['0.1.0.1.', '2.3.2.3.', '0.1.2.3.', '3.2.1.0.', 'a...b...', '0.1.c.d.', 'a.1.b.2.', 'e...f...', '0.0.3.3.', '0.03.3.0', '00003333', '0.0.3.3.', '0..1.2.3', '3.1..0.2', TS.slice(0, 8), TS.slice(8)] }
};
const SC = {
  2: { col: ['#ff3d81', '#00e5ff', '#b6ff3d', '#ffb703'], set: 0, vis: true, r: [[3, 650], [4, 560], [5, 480], [6, 420], [7, 380]], m: 'Повтори электронную последовательность' },
  4: { col: ['#ff7b00', '#2ec4b6', '#9b5de5', '#f15bb5'], set: 1, vis: false, r: [[3, 600], [4, 450], [4, 900], [5, 300], [6, 550], [7, 420]], m: 'Огни врут! Слушай и повтори звуки' }
};
const EP = [
  { t: 'Добро пожаловать в ритм', o: 'Разбуди два инструмента и запусти площадку', pal: ['#1b2a6b', '#3a1c71', '#00d2c6'], bg: 'tiles', mus: 'plaza', ch: 'rhythm',
    it: [{ id: 'a', x: .3, y: .72, i: '🥁', l: 'Барабан-пэд', n: [60], say: 'Ого, тут всё звучит!' }, { id: 'b', x: .6, y: .82, i: '🔔', l: 'Колокольчики', n: [72, 76, 79, 84], say: 'Четыре ноты, четыре клавиши: D, F, J, K.' }],
    dv: { x: .8, y: .72, i: '🎹', l: 'Музыкальная площадка' },
    intro: [{ t: 'Ого, тут всё звучит! Кажется, музыка управляет этим местом.', e: 'удивление' }, { t: 'Так, нужно попасть точно в ритм.', e: 'азарт' }],
    win: [{ t: 'Получилось! Площадка запущена, и открылся переход.', e: 'радость' }] },
  { t: 'Электронное безумие', o: 'Включи синтезатор и коммутатор, потом пульт', pal: ['#050521', '#1a0b4d', '#ff3d81'], bg: 'grid', mus: 'electro', ch: 'simon',
    it: [{ id: 'a', x: .28, y: .74, i: '🎹', l: 'Синтезатор', n: [57, 60, 64, 69], say: 'Огни пульсируют в такт. Надо слушать внимательно.' }, { id: 'b', x: .56, y: .84, i: '🔌', l: 'Коммутатор', n: [69, 64, 60], say: '' }],
    dv: { x: .8, y: .72, i: '🎛️', l: 'Электро-пульт' },
    intro: [{ t: 'Тут всё мигает и гудит. Запомню порядок сигналов!', e: 'удивление' }],
    win: [{ t: 'Механизм включён. Дальше будет поп-сцена!', e: 'радость' }] },
  { t: 'Поп-катастрофа', o: 'Включи микрофон и свет, затем выходи на сцену', pal: ['#5a0f4d', '#c9184a', '#ffd43b'], bg: 'stage', mus: 'pop', ch: 'rhythm',
    it: [{ id: 'a', x: .3, y: .74, i: '🎤', l: 'Микрофон', n: [72, 76, 79], say: 'Раз, раз! Звучит как настоящий концерт.' }, { id: 'b', x: .58, y: .84, i: '💡', l: 'Световая панель', n: [84, 88, 91], say: '' }],
    dv: { x: .8, y: .72, i: '⭐', l: 'Центральная сцена' },
    intro: [{ t: 'Вот это сцена! Ноты будут то по одной, то сразу по две.', e: 'азарт' }],
    win: [{ t: 'Аплодисменты! Выступление удалось.', e: 'радость' }] },
  { t: 'Мемный музыкальный взрыв', o: 'Разбуди банан и лягушку, потом мемный пульт', pal: ['#3b0a6e', '#ff006e', '#ffbe0b'], bg: 'meme', mus: 'meme', ch: 'simon',
    it: [{ id: 'a', x: .3, y: .74, i: '🍌', l: 'Банан-труба', n: [50, 62], say: 'Это уже какой-то музыкальный беспредел!' }, { id: 'b', x: .58, y: .84, i: '🐸', l: 'Лягушка-бонг', n: [76, 64, 52], say: '' }],
    dv: { x: .8, y: .72, i: '📢', l: 'Мемный пульт' },
    intro: [{ t: 'Музыка тут переключается как попало! Лампочкам верить нельзя, слушаю только звуки.', e: 'удивление' }],
    win: [{ t: 'Я расшифровала весь этот шум!', e: 'радость' }] },
  { t: 'Последняя мелодия', o: 'Найди три кристалла и собери мелодию на алтаре', pal: ['#050a24', '#101a4a', '#3a5a9a'], bg: 'calm', mus: 'calm', ch: 'puzzle',
    it: [{ id: 'a', x: .25, y: .72, i: '💎', l: 'Кристалл I', n: [76], say: 'Мелодия открывается сценой с огнями, как в поп-концерте.' }, { id: 'b', x: .45, y: .84, i: '💎', l: 'Кристалл II', n: [79], say: 'За электронным безумием следует абсурд.' }, { id: 'c', x: .62, y: .74, i: '💎', l: 'Кристалл III', n: [84], say: 'Закончить нужно там, где всё началось: на площадке.' }],
    dv: { x: .82, y: .72, i: '🎼', l: 'Алтарь мелодии' },
    intro: [{ t: 'Стало так тихо... Кажется, здесь прячется последняя мелодия.', e: 'задумчивость' }],
    win: [{ t: 'Последний фрагмент на месте. Осталось собрать всё вместе.', e: 'радость' }] },
  { t: 'Большой музыкальный хаос', o: 'Настрой три усилителя и выходи на большую сцену', pal: ['#14052e', '#4a1a8c', '#00e5ff'], bg: 'chaos', mus: 'fin', ch: 'rhythm',
    it: [{ id: 'a', x: .24, y: .72, i: '⚡', l: 'Усилитель электро', n: [57, 64, 69], say: '' }, { id: 'b', x: .44, y: .84, i: '🎸', l: 'Усилитель рока', n: [40, 47, 52], say: 'Рок тут тоже есть!' }, { id: 'c', x: .62, y: .74, i: '🔊', l: 'Усилитель мема', n: [50, 62, 74], say: '' }],
    dv: { x: .84, y: .72, i: '🌀', l: 'Большая сцена хаоса' },
    intro: [{ t: 'Все стили перемешались в одну композицию. Это финал, соберусь!', e: 'азарт' }],
    win: [{ t: 'Получилось!', e: 'радость' }, { t: 'Кажется, теперь всё звучит правильно.', e: 'радость' }] }
];

/* ---------- сохранения ---------- */
function loadState() {
  const r = rj(SK, null), s = { ep: 1, solved: {}, found: {}, completed: false };
  if (r && typeof r === 'object') {
    s.ep = cl(Math.floor(+r.ep) || 1, 1, 6);
    for (let i = 1; i <= 6; i++) {
      if (r.solved && r.solved[i] === true) s.solved[i] = true;
      if (r.found && Array.isArray(r.found[i])) s.found[i] = r.found[i].filter(x => typeof x === 'string').slice(0, 4);
    }
    s.completed = r.completed === true;
  }
  for (let i = 1; i <= 6; i++) if (!s.solved[i]) { s.ep = Math.min(s.ep, i); break; }
  return s;
}
let S = loadState();
const save = () => wj(SK, S);
const hasSave = () => { const r = rj(SK, null); return !!(r && typeof r === 'object' && (r.ep > 1 || (r.solved && r.solved[1]))); };

/* ---------- аудио (Web Audio, без файлов) ---------- */
const STY = {
  plaza: { bpm: 96, k: 'x...x...x...x...', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', b: 'x..5..x.x..5....', bw: 'sine', lw: 'triangle', ch: [[48, 52, 55], [53, 57, 60], [55, 59, 62], [48, 52, 55]], sc: [60, 62, 64, 67, 69, 72, 74, 76], l: ['0.1.2...3.2.1...', '4.3.2.1.0...2...'] },
  electro: { bpm: 128, k: 'x...x...x...x...', s: '....x.......x...', h: '..x...x...x...x.', b: 'xx.xx.xx.xx.xx.x', bw: 'sawtooth', lw: 'square', ch: [[45, 48, 52], [41, 45, 48], [48, 52, 55], [43, 47, 50]], sc: [69, 72, 74, 76, 79, 81, 84, 88], l: ['0.2.4.2.0.2.5.4.', '7.5.4.2.7.5.4.0.'] },
  pop: { bpm: 112, k: 'x.....x.x.......', s: '....x.......x...', h: 'x.x.x.x.x.x.x.xx', b: 'x..x..x.x..x..x.', bw: 'triangle', lw: 'triangle', ch: [[48, 52, 55], [43, 47, 50], [45, 48, 52], [41, 45, 48]], sc: [72, 74, 76, 77, 79, 81, 83, 84], l: ['0..1.2.3.2..1...', '4..3.2.1.0.1.2..'] },
  rock: { bpm: 140, k: 'x...x..xx...x...', s: '....x.......x..x', h: 'xxxxxxxxxxxxxxxx', b: 'xxxxxxxxxxxxxxxx', bw: 'sawtooth', lw: 'square', ch: [[40, 47, 52], [45, 52, 57], [43, 50, 55], [40, 47, 52]], sc: [64, 67, 69, 71, 74, 76, 79, 81], l: ['0...0.2.0...3.2.'] },
  meme: { bpm: 140, k: 'x..x..x...x.x...', s: '..x...x..x..x.x.', h: 'x.x.xxx.x.x.xx.x', b: 'x.xx..x.x.x..xx.', bw: 'square', lw: 'sawtooth', ch: [[48, 52, 55], [49, 53, 56], [50, 54, 57], [47, 51, 54]], sc: [72, 75, 77, 78, 81, 84, 87, 90], l: ['0.5.0.6.3.7.2.1.', '7.7.0.0.5.5.2.2.'] },
  calm: { bpm: 70, k: '................', s: '................', h: '..............x.', b: 'x...............', bw: 'sine', lw: 'sine', ch: [[48, 55, 60], [45, 52, 57], [41, 48, 53], [43, 50, 55]], sc: [72, 74, 76, 79, 81, 84, 86, 88], l: ['0.......2.......', '4.......3.......'] }
};
['electro', 'pop', 'rock', 'meme'].forEach((n, i) => { STY['f' + (i + 1)] = { ...STY[n], bpm: 120 }; });
STY.fin = { ...STY.electro, bpm: 120, sec: ['f1', 'f2', 'f3', 'f4'] };

const A = {
  ctx: null, tr: null, vm: .6, vs: .8, muted: false,
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended' && !paused) this.ctx.resume(); return this.ctx; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
    const c = this.ctx = new C(), cp = c.createDynamicsCompressor(); cp.connect(c.destination);
    this.mb = c.createGain(); this.sb = c.createGain(); this.mb.connect(cp); this.sb.connect(cp);
    const len = c.sampleRate >> 1, b = this.nb = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.vol(); return c;
  },
  vol() { if (!this.ctx) return; const m = this.muted ? 0 : 1; this.mb.gain.value = this.vm * m * .45; this.sb.gain.value = this.vs * m * .7; },
  osc(f, t, d, type, g, dest, to) {
    const c = this.ctx; if (!c) return;
    const o = c.createOscillator(), v = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(Math.max(30, to), t + d);
    v.gain.setValueAtTime(.0001, t); v.gain.exponentialRampToValueAtTime(Math.max(.0002, g), t + .01); v.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(v); v.connect(dest || this.sb); o.start(t); o.stop(t + d + .03);
  },
  noise(t, d, g, hp, dest) {
    const c = this.ctx; if (!c) return;
    const s = c.createBufferSource(), f = c.createBiquadFilter(), v = c.createGain();
    s.buffer = this.nb; f.type = 'highpass'; f.frequency.value = hp;
    v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.0001, t + d);
    s.connect(f); f.connect(v); v.connect(dest || this.sb); s.start(t); s.stop(t + d + .02);
  },
  tone(m, d = .25, type = 'triangle', g = .2) { const c = this.init(); if (c) this.osc(mf(m), c.currentTime, d, type, g); },
  sfx(k) {
    const c = this.init(); if (!c) return; const t = c.currentTime;
    if (k === 'ok') [72, 76, 79, 84].forEach((m, i) => this.osc(mf(m), t + i * .07, .2, 'triangle', .2));
    else if (k === 'bad') this.osc(160, t, .3, 'sawtooth', .2, null, 80);
    else if (k === 'win') [72, 76, 79, 84, 88].forEach((m, i) => this.osc(mf(m), t + i * .09, .35, 'triangle', .22));
    else if (k === 'go') this.osc(300, t, .35, 'sine', .25, null, 900);
    else if (k === 'scratch') this.noise(t, .25, .3, 2000);
  },
  type() { const c = this.init(); if (c && !this.muted) this.osc(560 + Math.random() * 60, c.currentTime, .035, 'triangle', .05); },
  pad(set, i) {
    const c = this.init(); if (!c) return; const t = c.currentTime;
    if (set === 0) this.osc(mf([57, 60, 64, 69][i]), t, .3, 'sawtooth', .18);
    else [() => this.osc(200, t, .3, 'sine', .3, null, 800), () => this.osc(233, t, .35, 'square', .2), () => this.osc(160, t, .25, 'sine', .35, null, 45), () => this.osc(700, t, .35, 'sawtooth', .18, null, 650)][i]();
  },
  play(id, o = {}) {
    this.stop(); const c = this.init(); if (!c) return;
    const st = STY[id], tr = { st, bar: 0, step: 0, g: c.createGain(), t0: o.t0 || c.currentTime + .05 };
    tr.next = tr.t0; tr.g.gain.value = o.level ?? 1; tr.g.connect(this.mb);
    const sd = 60 / st.bpm / 4;
    tr.timer = setInterval(() => { while (tr.next < c.currentTime + .15) { this.stepPlay(tr); tr.next += sd; } }, 25);
    this.tr = tr; $('#ch42Eq').classList.add('on');
  },
  stop() {
    const tr = this.tr; if (!tr) return; this.tr = null; clearInterval(tr.timer);
    try { const c = this.ctx; tr.g.gain.cancelScheduledValues(c.currentTime); tr.g.gain.setTargetAtTime(0, c.currentTime, .03); setTimeout(() => { try { tr.g.disconnect(); } catch {} }, 400); } catch {}
    $('#ch42Eq').classList.remove('on');
  },
  stepPlay(tr) {
    const t = tr.next, s = tr.step, b = tr.bar, d = this.tr === tr ? tr.g : tr.g;
    const st = tr.st.sec ? STY[tr.st.sec[Math.floor(b / 4) % tr.st.sec.length]] : tr.st, bt = 60 / st.bpm;
    if (t >= tr.t0) {
      const ch = st.ch[b % st.ch.length];
      if (st.k[s] === 'x') this.osc(130, t, .18, 'sine', .9, d, 40);
      if (st.s[s] === 'x') { this.noise(t, .14, .35, 1200, d); this.osc(190, t, .08, 'triangle', .25, d); }
      if (st.h[s] === 'x') this.noise(t, .04, .12, 7000, d);
      if (st.b[s] !== '.') this.osc(mf(ch[0] - 12 + (st.b[s] === '5' ? 7 : 0)), t, bt * .22, st.bw, .22, d);
      const L = st.l[b % st.l.length][s]; if (L !== '.') this.osc(mf(st.sc[+L]), t, bt * .4, st.lw, .13, d);
      if (s === 0) ch.forEach(m => this.osc(mf(m), t, bt * 3.6, 'sine', .07, d));
    }
    if (++tr.step >= 16) { tr.step = 0; tr.bar++; }
  },
  pulse() { const tr = this.tr; if (!tr || !this.ctx) return 0; const st = tr.st.sec ? STY.f1 : tr.st, x = (this.ctx.currentTime - tr.t0) / (60 / st.bpm); return x < 0 ? 0 : 1 - (x % 1); },
  sec() { const tr = this.tr; return tr && this.ctx ? Math.max(0, Math.floor(((this.ctx.currentTime - tr.t0) / (60 / tr.st.bpm)) / 16)) : 0; },
  dispose() { this.stop(); try { this.ctx && this.ctx.close(); } catch {} this.ctx = null; }
};

/* ---------- мост с основным проектом ---------- */
let dead = false;
const Bridge = {
  save(p) { wj(PK, p); try { if (window.parent !== window && typeof window.parent.onChapterCompleted === 'function') window.parent.onChapterCompleted(42, p); } catch {} },
  menu() { destroy(); try { if (window.parent !== window && typeof window.parent.openMainMenu === 'function') { window.parent.openMainMenu(); return; } } catch {} location.href = '../index.html'; },
  next() { destroy(); try { if (window.parent !== window && typeof window.parent.loadChapter === 'function') { window.parent.loadChapter(43); return; } } catch {} location.href = '../chapter43/index.html'; }
};

/* ---------- холст ---------- */
const cv = $('#ch42Cv'), cx = cv.getContext('2d');
let W = 800, H = 450;
function resize() { const d = Math.min(window.devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; cx.setTransform(d, 0, 0, d, 0, 0); }
on(window, 'resize', resize); resize();

let paused = false, started = false, harmony = false, tok = 0, busy = false;
const keys = new Set();
const me = { x: .12, y: .78, face: 1, an: 'idle', until: 0 };
const setAn = (a, ms = 700) => { me.an = a; me.until = performance.now() + ms; };
let found = {}, portal = false;
const eqNow = () => EP[S.ep - 1];

/* Матя (2D, внешность как в главе 27) */
function line(x1, y1, x2, y2, w, col) { cx.strokeStyle = col; cx.lineWidth = w; cx.lineCap = 'round'; cx.beginPath(); cx.moveTo(x1, y1); cx.lineTo(x2, y2); cx.stroke(); }
function circ(x, y, r, col) { cx.fillStyle = col; cx.beginPath(); cx.arc(x, y, r, 0, 6.3); cx.fill(); }
function drawMatya(x, y, s, t, an, face) {
  cx.save(); cx.translate(x, y); cx.fillStyle = 'rgba(0,0,0,.3)'; cx.beginPath(); cx.ellipse(0, 0, s * .6, s * .15, 0, 0, 6.3); cx.fill();
  cx.scale(face * s, s);
  const w = an === 'walk' ? Math.sin(t * 12) : 0;
  const hop = (an === 'dance' ? Math.abs(Math.sin(t * 8)) * .3 : an === 'joy' ? Math.abs(Math.sin(t * 10)) * .35 : an === 'walk' ? Math.abs(w) * .08 : Math.sin(t * 2) * .03);
  cx.translate(0, -hop);
  if (an === 'dance') cx.rotate(Math.sin(t * 8) * .08);
  line(-.25, -1, -.25 + w * .25, -.1, .4, '#1d3557'); line(.25, -1, .25 - w * .25, -.1, .4, '#1d3557');
  circ(-.25 + w * .25, -.08, .24, '#2b2d42'); circ(.25 - w * .25, -.08, .24, '#2b2d42');
  const up = an === 'joy' || an === 'surprise', dn = an === 'sad', ds = an === 'dance' ? Math.sin(t * 8) : 0;
  const arm = sd => { const ay = up ? -2.8 : dn ? -.9 : -1.2 + ds * sd * .9 - (an === 'dance' ? .4 : 0), ax = up ? .85 : .75 + (an === 'walk' ? w * sd * .15 : 0);
    line(sd * .45, -1.85, sd * ax, ay, .3, '#ff4d94'); circ(sd * ax, ay, .17, '#f4c29f'); };
  arm(-1); arm(1);
  cx.fillStyle = '#ff4d94'; cx.beginPath(); cx.ellipse(0, -1.45, .55, .62, 0, 0, 6.3); cx.fill();
  cx.fillStyle = '#ffd43b'; cx.font = '.3px sans-serif'; cx.textAlign = 'center'; [[-.22, -1.6], [.22, -1.6], [-.18, -1.25], [.18, -1.25]].forEach(p => cx.fillText('★', p[0], p[1]));
  const hy = -2.5;
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; circ(Math.cos(a) * .62, hy + Math.sin(a) * .58, .3, '#c89b6a'); }
  circ(0, hy, .58, '#f4c29f');
  [-.3, -.05, .22].forEach(px => circ(px, hy - .5, .2, '#c89b6a'));
  const er = an === 'surprise' ? .17 : .13;
  [-.22, .22].forEach(ex => { cx.fillStyle = '#5c2d16'; cx.beginPath(); cx.ellipse(ex, hy, er, er * 1.25, 0, 0, 6.3); cx.fill(); circ(ex + .04, hy - .05, .04, '#fff'); });
  circ(-.38, hy + .17, .08, 'rgba(255,100,120,.5)'); circ(.38, hy + .17, .08, 'rgba(255,100,120,.5)');
  cx.strokeStyle = '#8a3b2e'; cx.lineWidth = .05; cx.beginPath();
  if (an === 'surprise') cx.arc(0, hy + .3, .07, 0, 6.3); else if (an === 'sad') cx.arc(0, hy + .42, .12, 3.4, 6.0); else cx.arc(0, hy + .2, .14, .2, 2.9);
  cx.stroke();
  cx.save(); cx.translate(.05, hy - .72); cx.rotate(.15); cx.beginPath(); cx.moveTo(-.28, 0); cx.lineTo(.28, 0); cx.lineTo(0, -.8); cx.closePath(); cx.clip();
  for (let i = 0; i < 4; i++) { cx.fillStyle = i % 2 ? '#fff' : '#e63946'; cx.fillRect(-.3, -.8 + i * .2, .6, .2); }
  cx.restore(); circ(.1, hy - 1.5, .1, '#ffd43b');
  cx.restore();
}

/* фоны */
const STARS = Array.from({ length: 60 }, (_, i) => [(i * 0.6180339) % 1, (i * 0.4142135) % .5, .5 + (i % 3)]);
function bgDraw(t, p, kind, e) {
  const P = e.pal, g = cx.createLinearGradient(0, 0, 0, H);
  if (kind === 'meme') { const h = (t * 40) % 360; g.addColorStop(0, `hsl(${h},70%,35%)`); g.addColorStop(1, `hsl(${(h + 90) % 360},70%,25%)`); } else { g.addColorStop(0, P[0]); g.addColorStop(1, P[1]); }
  cx.fillStyle = g; cx.fillRect(0, 0, W, H);
  const gy = H * .56; cx.globalAlpha = .3; cx.fillStyle = P[2]; cx.fillRect(0, gy, W, H - gy); cx.globalAlpha = 1;
  if (kind === 'tiles') {
    for (let i = 0; i < 28; i++) { const h = H * (.08 + .12 * Math.abs(Math.sin(t * 2 + i * .7)) + .1 * p); cx.fillStyle = `hsla(${170 + i * 5},80%,60%,.35)`; cx.fillRect(i * W / 28 + 2, gy - h, W / 28 - 4, h); }
    for (let i = 0; i < 16; i++) { cx.fillStyle = (i + Math.floor(t * 2)) % 2 ? 'rgba(255,255,255,.2)' : 'rgba(0,0,0,.2)'; cx.fillRect(i * W / 16, gy, W / 16 - 2, H - gy); }
    cx.font = '28px serif'; for (let i = 0; i < 6; i++) cx.fillText(['♪', '♫'][i % 2], (i * .19 + t * .03) % 1 * W, H * .3 + Math.sin(t + i) * 30);
  } else if (kind === 'grid') {
    cx.strokeStyle = 'rgba(255,61,129,.6)'; cx.lineWidth = 1.5;
    for (let i = -10; i <= 10; i++) { cx.beginPath(); cx.moveTo(W / 2 + i * 30, gy); cx.lineTo(W / 2 + i * W * .12, H); cx.stroke(); }
    for (let i = 0; i < 8; i++) { const y = gy + ((i + t * .6) % 8) / 8 * (H - gy); cx.beginPath(); cx.moveTo(0, y); cx.lineTo(W, y); cx.stroke(); }
    for (let i = 0; i < 5; i++) { cx.fillStyle = `rgba(0,229,255,${.12 + .2 * p})`; cx.fillRect(W * (.1 + i * .2) + Math.sin(t + i) * 30, 0, 18, gy); }
    cx.fillStyle = 'rgba(0,229,255,.8)'; for (let i = 0; i < 3; i++) cx.fillRect(W * (.2 + i * .28) + Math.sin(t * 1.3 + i) * 50, H * .35 + i * 14, 90, 10);
  } else if (kind === 'stage') {
    for (let r = 0; r < 4; r++) for (let c = 0; c < 14; c++) { cx.fillStyle = `hsla(${(c * 20 + r * 40 + t * 60) % 360},80%,60%,${.25 + .35 * p})`; cx.fillRect(W * .12 + c * W * .055, H * .08 + r * H * .07, W * .05, H * .06); }
    for (let i = 0; i < 3; i++) { const a = Math.sin(t * .8 + i * 2) * .35; cx.fillStyle = 'rgba(255,255,200,.13)'; cx.beginPath(); cx.moveTo(W * (.25 + i * .25), 0); cx.lineTo(W * (.25 + i * .25) + Math.tan(a) * H - 60, H * .85); cx.lineTo(W * (.25 + i * .25) + Math.tan(a) * H + 60, H * .85); cx.fill(); }
    cx.fillStyle = '#9d0208'; cx.fillRect(0, 0, W * .09, H); cx.fillRect(W * .91, 0, W * .09, H);
  } else if (kind === 'meme') {
    cx.save(); cx.translate(W / 2, H * .35); cx.rotate(t * .4); for (let i = 0; i < 12; i += 2) { cx.fillStyle = 'rgba(255,255,255,.09)'; cx.beginPath(); cx.moveTo(0, 0); cx.arc(0, 0, W, i * .52, (i + 1) * .52); cx.fill(); } cx.restore();
    cx.font = '40px serif'; ['🎺', '🐸', '🥁', '🍌', '🎸', '📼', '🎤'].forEach((m, i) => cx.fillText(m, (i * .15 + t * .02 * (i + 1)) % 1 * W, H * .25 + Math.sin(t * 2 + i) * 50 + p * 12));
  } else if (kind === 'calm') {
    STARS.forEach(s => { cx.fillStyle = `rgba(255,255,255,${.4 + .4 * Math.sin(t + s[0] * 20)})`; cx.fillRect(s[0] * W, s[1] * H, s[2], s[2]); });
    circ(W * .78, H * .2, 40, '#e8ecff'); cx.strokeStyle = 'rgba(120,160,255,.4)'; for (let i = 0; i < 4; i++) { cx.beginPath(); for (let x = 0; x <= W; x += 20) cx.lineTo(x, gy + 20 + i * 24 + Math.sin(x * .02 + t + i) * 5); cx.stroke(); }
  }
}
function drawBG(t) {
  const e = eqNow(), p = A.pulse();
  if (e.bg === 'chaos') {
    if (harmony) { bgDraw(t, 0, 'calm', e); ['#ff4d94', '#ffd43b', '#00e5ff', '#b6ff3d'].forEach((c, i) => { cx.strokeStyle = c; cx.lineWidth = 8; cx.globalAlpha = .6; cx.beginPath(); cx.arc(W / 2, H * .62, W * (.3 + i * .04), Math.PI, 0); cx.stroke(); }); cx.globalAlpha = 1; return; }
    const k = ['tiles', 'grid', 'stage', 'meme'][Math.floor(A.sec() / 1) % 4]; bgDraw(t, p, k, e);
  } else bgDraw(t, p, e.bg, e);
}

/* ---------- диалоги (Typewriter) ---------- */
const dlg = { on: false, typing: false, q: [], cb: null, full: '', i: 0, tm: null, at: 0 };
function stopType(reveal) { clearTimeout(dlg.tm); dlg.tm = null; if (reveal) $('#ch42Txt').textContent = dlg.full; dlg.typing = false; }
function typeStep() {
  if (!dlg.typing) return;
  if (dlg.i < dlg.full.length) { const ch = dlg.full[dlg.i++]; $('#ch42Txt').textContent = dlg.full.slice(0, dlg.i); if (/\S/.test(ch) && dlg.i % 2) A.type(); dlg.tm = setTimeout(typeStep, /[.!?…]/.test(ch) ? 110 : /[,:—]/.test(ch) ? 55 : 24); }
  else stopType(true);
}
function say(lines, cb) {
  stopType(false); dlg.q = lines.filter(l => l && l.t); dlg.cb = cb || null; dlg.on = true; $('#ch42Dlg').hidden = false; dlg.at = performance.now(); nextLine(true);
}
function nextLine(force) {
  if (!force && performance.now() - dlg.at < 160) return;
  dlg.at = performance.now();
  if (dlg.typing) { stopType(true); return; }
  if (!dlg.q.length) { $('#ch42Dlg').hidden = true; dlg.on = false; const cb = dlg.cb; dlg.cb = null; if (cb) cb(); return; }
  const l = dlg.q.shift(); dlg.full = l.t; dlg.i = 0; dlg.typing = true; $('#ch42Emo').textContent = l.e || 'радость'; $('#ch42Txt').textContent = ''; setAn(l.e === 'удивление' ? 'surprise' : l.e === 'разочарование' ? 'sad' : 'idle', 900); typeStep();
}

/* ---------- интерфейс ---------- */
function hud() {
  const e = eqNow(); $('#ch42HEp').textContent = `Эпизод ${S.ep}/6`; $('#ch42HObj').textContent = `${e.t}: ${e.o}`;
  $('#ch42HProg').innerHTML = [1, 2, 3, 4, 5, 6].map(i => `<i class="${S.solved[i] ? 'on' : i === S.ep ? 'cur' : ''}"></i>`).join('');
  $('#ch42BtnMute').textContent = A.muted ? '🔇' : '🔊';
}
function banner(n) { const b = $('#ch42Banner'); b.textContent = `ЭПИЗОД ${n}\n${EP[n - 1].t}`; b.classList.remove('show'); void b.offsetWidth; b.classList.add('show'); }
function showRes(t, p, btns) {
  $('#ch42ResT').textContent = t; $('#ch42ResP').textContent = p; const b = $('#ch42ResB'); b.innerHTML = '';
  btns.forEach((x, i) => { const el = document.createElement('button'); el.type = 'button'; el.className = 'ch42-btn ' + (i ? 'ch42-gho' : 'ch42-pri'); el.textContent = x[0]; el.addEventListener('click', () => { $('#ch42Res').hidden = true; x[1](); }); b.appendChild(el); });
  $('#ch42Res').hidden = false;
}
const sleep = ms => new Promise(r => { const my = tok; let acc = 0, last = performance.now(); (function f(n) { if (my !== tok || dead) return r(false); if (!paused) acc += n - last; last = n; acc >= ms ? r(true) : requestAnimationFrame(f); })(last); });

/* ---------- ритм-игра ---------- */
let R = null, easy = false, fails = 0;
function startRhythm(n) {
  const c = A.init(); if (!c) { showRes('Нет звука', 'Браузер не поддерживает Web Audio.', [['Закрыть', () => {}]]); return; }
  const cfg = RC[n], bt = 60 / cfg.bpm, t0 = c.currentTime + 4 * bt + .3, notes = [];
  cfg.bars.forEach((s, b) => [...s].forEach((ch, i) => { if (ch === '.') return; (CH[ch] || [+ch]).forEach(l => notes.push({ t: t0 + (b + i / s.length) * 4 * bt, l, d: 0 })); }));
  notes.sort((a, b) => a.t - b.t);
  R = { n, notes, t0, bt, e: 50, hit: 0, c: 0, end: notes[notes.length - 1].t + 1.2, pw: easy ? .09 : .06, gw: easy ? .18 : .12, pop: [], flash: [0, 0, 0, 0], cd: -1 };
  busy = true; $('#ch42Hits').hidden = false; $('#ch42Help').textContent = 'Клавиши D F J K (или стрелки, или клик по дорожке)';
  A.play(cfg.sty, { t0, level: 1 });
  for (let i = 0; i < 4; i++) A.noise(t0 - (4 - i) * bt, .05, .25, 5000);
  upHits();
}
const upHits = () => { if (R) $('#ch42Hits').textContent = `Попаданий: ${R.hit}/${R.notes.length}`; };
function judge(txt, col) { R.pop.push({ txt, col, t: performance.now() }); }
function hitLane(l) {
  if (!R || paused) return; const now = A.ctx.currentTime; let best = null; R.flash[l] = 1;
  for (const n of R.notes) { if (n.t - now > R.gw) break; if (n.d || n.l !== l) continue; if (Math.abs(n.t - now) <= R.gw && (!best || Math.abs(n.t - now) < Math.abs(best.t - now))) best = n; }
  if (best) { const d = Math.abs(best.t - now), pf = d <= R.pw; best.d = 1; R.hit++; R.c++; R.e = Math.min(100, R.e + (pf ? 3 : 2)); judge(pf ? 'ИДЕАЛЬНО!' : 'Хорошо', pf ? '#ffd43b' : '#00e5ff'); A.tone(LN[l], .25, 'triangle', .25); if (R.c % 8 === 0) setAn('dance', 1200); else setAn('joy', 250); upHits(); }
  else { R.e -= easy ? 1 : 3; R.c = 0; judge('Мимо', '#ff6b6b'); A.sfx('bad'); setAn('sad', 400); }
}
function rhythmUpdate() {
  const c = A.ctx; if (!c || paused) return; const now = c.currentTime;
  for (const n of R.notes) { if (n.t > now - R.gw) break; if (!n.d) { n.d = 2; R.e -= easy ? 4 : 8; R.c = 0; judge('Мимо', '#ff6b6b'); setAn('sad', 400); } }
  if (now < R.t0) { const k = Math.ceil((R.t0 - now) / R.bt); if (k <= 4) R.cd = k; } else R.cd = -1;
  if (R.e <= 0) return rhythmEnd(false);
  if (now > R.end) rhythmEnd(true);
}
function rhythmEnd(ok) {
  const r = R; R = null; busy = false; A.stop(); $('#ch42Hits').hidden = true; $('#ch42Help').textContent = 'WASD / стрелки — идти · E — взаимодействие · Esc — пауза';
  const acc = Math.round(r.hit / r.notes.length * 100);
  if (ok) { fails = 0; easy = false; A.sfx('win'); showRes('Отлично!', `Попаданий: ${r.hit} из ${r.notes.length} (${acc}%)`, [['Дальше', () => solved(r.n)]]); }
  else { fails++; A.sfx('bad'); const b = [['Попробовать ещё раз', () => startRhythm(r.n)]]; if (!easy && fails >= 2) b.push(['Лёгкий режим', () => { easy = true; startRhythm(r.n); }]); b.push(['Вернуться', () => { A.play(eqNow().mus); }]);
    showRes('Не в такт!', `Энергия кончилась (${acc}% попаданий). Ошибки ничего не блокируют, пробуй снова.`, b); }
}
function drawRhythm(t) {
  const lw = cl(W * .1, 56, 96), x0 = W / 2 - 2 * lw, hy = H * .8, top = H * .14, now = A.ctx ? A.ctx.currentTime : 0, TR = 1.6;
  cx.fillStyle = 'rgba(8,4,24,.62)'; cx.fillRect(x0 - 8, 0, lw * 4 + 16, H);
  const cols = ['#ff3d81', '#00e5ff', '#b6ff3d', '#ffb703'];
  for (let l = 0; l < 4; l++) {
    cx.fillStyle = `rgba(255,255,255,${.05 + R.flash[l] * .2})`; cx.fillRect(x0 + l * lw, 0, lw - 2, H); R.flash[l] *= .88;
    cx.strokeStyle = cols[l]; cx.lineWidth = 4; cx.strokeRect(x0 + l * lw + 4, hy - 18, lw - 10, 36);
    cx.fillStyle = '#fff'; cx.font = 'bold 18px system-ui'; cx.textAlign = 'center'; cx.fillText(KEYS[l], x0 + l * lw + lw / 2 - 1, hy + 6);
  }
  for (const n of R.notes) { const d = n.t - now; if (d > TR) break; if (n.d === 1 || d < -.3) continue; const y = hy - d / TR * (hy - top); cx.globalAlpha = n.d === 2 ? .3 : 1; cx.fillStyle = cols[n.l]; cx.beginPath(); cx.ellipse(x0 + n.l * lw + lw / 2 - 1, y, lw * .38, 14, 0, 0, 6.3); cx.fill(); cx.globalAlpha = 1; }
  R.pop = R.pop.filter(p => performance.now() - p.t < 600); R.pop.forEach(p => { cx.globalAlpha = 1 - (performance.now() - p.t) / 600; cx.fillStyle = p.col; cx.font = 'bold 22px system-ui'; cx.fillText(p.txt, W / 2, hy - 50 - (performance.now() - p.t) / 12); cx.globalAlpha = 1; });
  cx.fillStyle = 'rgba(255,255,255,.2)'; cx.fillRect(W * .06, H * .16, 14, H * .5); cx.fillStyle = R.e > 30 ? '#00e5ff' : '#ff4d4d'; const eh = H * .5 * cl(R.e / 100, 0, 1); cx.fillRect(W * .06, H * .16 + H * .5 - eh, 14, eh);
  cx.fillStyle = '#fff'; cx.font = 'bold 14px system-ui'; cx.textAlign = 'left'; cx.fillText('Энергия', W * .06 - 4, H * .13);
  if (R.c > 3) { cx.textAlign = 'center'; cx.font = 'bold 26px system-ui'; cx.fillStyle = '#ffd43b'; cx.fillText(`Комбо ×${R.c}`, W * .82, H * .3); }
  if (R.cd > 0) { cx.textAlign = 'center'; cx.font = 'bold 90px system-ui'; cx.fillStyle = '#fff'; cx.fillText(R.cd, W / 2, H * .45); }
  cx.textAlign = 'left';
}

/* ---------- повтор мелодии (Simon) ---------- */
let SM = null;
function startSimon(n) {
  const cfg = SC[n]; SM = { n, cfg, r: 0, seq: [], pos: 0, ok: false, errs: 0 };
  busy = true; const box = $('#ch42Pads'); box.innerHTML = '';
  cfg.col.forEach((c, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'ch42-pad'; b.style.background = c; b.textContent = KEYS[i]; b.dataset.i = i; b.addEventListener('click', () => simonPress(i)); box.appendChild(b); });
  $('#ch42Simon').hidden = false; A.play(eqNow().mus, { level: .3 }); simonRound(true);
}
function mkSeq(len) { const s = []; while (s.length < len) { const v = Math.floor(Math.random() * 4); if (s.length > 1 && s[s.length - 1] === v && s[s.length - 2] === v) continue; s.push(v); } return s; }
const pads = () => [...document.querySelectorAll('.ch42-pad')];
async function flash(i, ms, snd, lit = true) { const p = pads()[i]; if (lit) p.classList.add('lit'); if (snd) A.pad(SM.cfg.set, i); await sleep(ms); p.classList.remove('lit'); }
async function simonRound(fresh) {
  if (!SM) return; const my = tok; SM.ok = false; const [len, gap] = SM.cfg.r[SM.r];
  if (fresh) SM.seq = mkSeq(len); SM.pos = 0;
  $('#ch42SimMsg').textContent = `Раунд ${SM.r + 1}/${SM.cfg.r.length}: слушай...`;
  if (!await sleep(700)) return;
  const wob = SM.cfg.vis ? 1 : [1, 1, .6, 1.5, .5, 1][SM.r] || 1;
  for (let i = 0; i < SM.seq.length; i++) {
    if (my !== tok || !SM) return;
    if (!SM.cfg.vis && SM.r >= 2 && Math.random() < .5) { const f = Math.floor(Math.random() * 4); pads()[f].classList.add('lit'); await sleep(gap * .25); pads()[f]?.classList.remove('lit'); }
    if (!await flash(SM.seq[i], gap * .45 * wob, true, SM.cfg.vis) && my !== tok) return;
    if (!await sleep(gap * .4 * wob) && my !== tok) return;
  }
  if (my === tok && SM) { SM.ok = true; $('#ch42SimMsg').textContent = `Твоя очередь! (${SM.cfg.m})`; }
}
async function simonPress(i) {
  if (!SM || !SM.ok || paused) return; const p = pads()[i]; A.pad(SM.cfg.set, i); p.classList.add('lit'); setTimeout(() => p.classList.remove('lit'), 140);
  if (i !== SM.seq[SM.pos]) { SM.ok = false; SM.errs++; A.sfx('bad'); setAn('sad', 500); p.classList.add('bad'); setTimeout(() => p.classList.remove('bad'), 400); $('#ch42SimMsg').textContent = 'Ошибка! Послушаем ещё раз.'; await sleep(900); simonRound(false); return; }
  if (++SM.pos < SM.seq.length) return;
  SM.ok = false; A.sfx('ok'); setAn('joy', 700); SM.r++;
  if (SM.r >= SM.cfg.r.length) { const n = SM.n; $('#ch42SimMsg').textContent = 'Последовательность восстановлена!'; await sleep(900); $('#ch42Simon').hidden = true; SM = null; busy = false; solved(n); return; }
  $('#ch42SimMsg').textContent = 'Верно! Сложнее...'; await sleep(900); simonRound(true);
}

/* ---------- головоломка: сборка мелодии ---------- */
let PZ = null;
const playFrag = (id, gap = 220) => FR[id].a.forEach((l, i) => setTimeout(() => A.tone(LN[l] - 12 + 12, .3, 'triangle', .22), i * gap));
function startPuzzle() {
  PZ = { s: [] }; busy = true; $('#ch42Puz').hidden = false; $('#ch42PuzMsg').textContent = 'Собери мелодию. Подсказки дали кристаллы; фрагменты можно прослушать.';
  const cd = $('#ch42Cards'); cd.innerHTML = '';
  [1, 2, 3, 4].forEach(i => { const b = document.createElement('button'); b.type = 'button'; b.className = 'ch42-card-b'; b.dataset.i = i; b.textContent = `${i}. ${FR[i].n}`; b.addEventListener('click', () => puzPick(i)); cd.appendChild(b); });
  puzDraw(); setTimeout(() => puzListen(), 400);
}
function puzDraw() {
  $('#ch42Slots').innerHTML = [0, 1, 2, 3].map(i => `<div class="ch42-slot ${PZ.s[i] ? 'full' : ''}" data-i="${i}">${PZ.s[i] ? FR[PZ.s[i]].n : i + 1}</div>`).join('');
  document.querySelectorAll('.ch42-card-b').forEach(b => { b.disabled = PZ.s.includes(+b.dataset.i); });
}
function puzListen() { if (!PZ) return; TARGET.forEach((id, k) => setTimeout(() => PZ && playFrag(id, 200), k * 950)); }
function puzPick(i) {
  if (!PZ || paused || PZ.s.length >= 4 || PZ.s.includes(i)) return; PZ.s.push(i); playFrag(i); puzDraw();
  if (PZ.s.length === 4) setTimeout(() => {
    if (!PZ) return;
    if (PZ.s.every((v, k) => v === TARGET[k])) { A.sfx('win'); $('#ch42PuzMsg').textContent = 'Мелодия собрана!'; setTimeout(() => { $('#ch42Puz').hidden = true; PZ = null; busy = false; solved(5); }, 1000); }
    else { A.sfx('bad'); $('#ch42PuzMsg').textContent = 'Не то. Послушай мелодию и вспомни подсказки.'; const s = $('#ch42Slots'); s.classList.add('shake'); setTimeout(() => s.classList.remove('shake'), 450); PZ.s = []; puzDraw(); }
  }, 900);
}

/* ---------- ход эпизодов ---------- */
function solved(n) {
  S.solved[n] = true; save(); hud(); setAn('joy', 1500);
  if (n === 6) return finale();
  A.play(EP[n - 1].mus); say(EP[n - 1].win, () => { portal = true; A.sfx('go'); });
}
function enterEp(n) {
  tok++; S.ep = n; busy = false; R = null; SM = null; PZ = null; paused = false; harmony = false;
  ['ch42Simon', 'ch42Puz', 'ch42Res', 'ch42Pause', 'ch42Dlg'].forEach(i => $('#' + i).hidden = true); dlg.on = false; stopType(false);
  found = {}; (S.found[n] || []).forEach(k => found[k] = true); portal = !!S.solved[n] && n < 6; me.x = .12; me.y = .78; me.face = 1;
  save(); hud(); banner(n); A.play(EP[n - 1].mus); $('#ch42Fade').classList.remove('on');
  if (!S.solved[n]) say(EP[n - 1].intro);
}
function interact() {
  const e = eqNow(), near = nearest(); if (!near) return;
  if (near.k === 'portal') { $('#ch42Fade').classList.add('on'); setTimeout(() => !dead && enterEp(S.ep + 1), 550); portal = false; A.sfx('go'); return; }
  if (near.k === 'it') {
    const it = near.o; A.init(); it.n.forEach((m, i) => setTimeout(() => A.tone(m, .3, 'triangle', .25), i * 120)); setAn('joy', 600);
    if (!found[it.id]) { found[it.id] = true; S.found[S.ep] = Object.keys(found); save(); if (it.say) say([{ t: it.say, e: 'радость' }]); }
    return;
  }
  if (S.solved[S.ep]) return;
  const need = e.it.filter(x => !found[x.id]).length;
  if (need) { say([{ t: `Кажется, инструменты ещё спят. Не хватает: ${need}.`, e: 'задумчивость' }]); return; }
  A.sfx('go'); if (e.ch === 'rhythm') startRhythm(S.ep); else if (e.ch === 'simon') startSimon(S.ep); else startPuzzle();
}
function objs() { const e = eqNow(), o = e.it.map(o => ({ k: 'it', o, x: o.x, y: o.y })); o.push({ k: 'dv', o: e.dv, x: e.dv.x, y: e.dv.y }); if (portal) o.push({ k: 'portal', o: { i: '🌀', l: 'Переход' }, x: .93, y: .78 }); return o; }
function nearest() { let b = null, bd = 1e9; objs().forEach(o => { const d = Math.hypot((o.x - me.x) * W, (o.y - me.y) * H * 1.5); if (d < Math.max(70, H * .17) && d < bd) { bd = d; b = o; } }); return b; }

function finale() {
  harmony = true; A.play('plaza', { level: .9 }); setAn('dance', 99999);
  say(EP[5].win, async () => {
    const fin = $('#ch42Final'), tx = $('#ch42FinT'); fin.hidden = false; A.sfx('win');
    for (const s of ['ГЛАВА 42 ЗАВЕРШЕНА', 'MUSIC RESTORED', 'NEXT DESTINATION DETECTED']) { tx.textContent = s; tx.style.animation = 'none'; void tx.offsetWidth; tx.style.animation = ''; if (!await sleep(1950)) return; }
    fin.hidden = true; S.completed = true; save(); Bridge.save({ chapter: 42, title: 'Музыкальный хаос', completed: true, nextChapter: 43, timestamp: Date.now() }); $('#ch42End').hidden = false;
  });
}

/* ---------- основной цикл ---------- */
let last = performance.now(), raf = 0;
function frame(now) {
  if (dead) return; raf = requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now; const t = now / 1000;
  if (!started) return;
  if (!paused && R) rhythmUpdate();
  drawBG(t, A.pulse(), null, null);
  const e = eqNow();
  if (R) { drawRhythm(t); drawMatya(W * .17, H * .86, Math.min(H * .1, 70), t, me.until > now ? me.an : 'idle', 1); return; }
  if (!paused && !busy && !dlg.on) {
    let dx = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0), dy = (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) - (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0);
    if (dx || dy) { me.x = cl(me.x + dx * dt * .3, .05, .96); me.y = cl(me.y + dy * dt * .2, .64, .9); if (dx) me.face = dx; me.an = 'walk'; me.until = now + 120; }
  }
  const near = !busy && !dlg.on ? nearest() : null, list = objs();
  list.push({ k: 'me', y: me.y }); list.sort((a, b) => a.y - b.y);
  const sz = Math.min(H * .105, 78);
  list.forEach(o => {
    if (o.k === 'me') return drawMatya(me.x * W, me.y * H, sz * (.8 + me.y * .3), t, me.until > now || dlg.on ? me.an : 'idle', me.face);
    const X = o.x * W, Y = o.y * H, ok = o.k === 'it' ? found[o.o.id] : o.k === 'dv' ? S.solved[S.ep] : true;
    cx.fillStyle = 'rgba(0,0,0,.3)'; cx.beginPath(); cx.ellipse(X, Y, 36, 10, 0, 0, 6.3); cx.fill();
    const glow = near === o ? 1 : 0; cx.strokeStyle = ok ? '#b6ff3d' : e.pal[2]; cx.lineWidth = 3 + glow * 3; cx.globalAlpha = .5 + .5 * Math.max(glow, A.pulse());
    cx.beginPath(); cx.ellipse(X, Y, 44 + glow * 6, 14, 0, 0, 6.3); cx.stroke(); cx.globalAlpha = 1;
    cx.font = `${o.k === 'dv' ? 68 : 48}px serif`; cx.textAlign = 'center'; cx.fillText(o.o.i, X, Y - 16 - Math.abs(Math.sin(t * 3 + o.x * 9)) * 6 - A.pulse() * 6); cx.textAlign = 'left';
  });
  const pr = $('#ch42Prompt');
  if (near) { pr.hidden = false; pr.textContent = `E — ${near.o.l}${near.k === 'dv' && !S.solved[S.ep] ? ` (${e.it.filter(x => found[x.id]).length}/${e.it.length})` : ''}`; } else pr.hidden = true;
  if (!busy) $('#ch42Hits').hidden = true;
}

/* ---------- пауза и управление ---------- */
function setPause(v) {
  if (!started || !$('#ch42End').hidden || !$('#ch42Final').hidden) return; paused = v; $('#ch42Pause').hidden = !v;
  try { if (A.ctx) v ? A.ctx.suspend() : A.ctx.resume(); } catch {}
}
function startGame(resume) {
  A.init(); $('#ch42Menu').hidden = true; $('#ch42Game').hidden = false; started = true; resize();
  S = resume ? loadState() : { ep: 1, solved: {}, found: {}, completed: false };
  enterEp(S.ep);
}
function destroy() { if (dead) return; dead = true; cancelAnimationFrame(raf); clearTimeout(dlg.tm); offs.forEach(f => f()); A.dispose(); }

on(window, 'keydown', e => {
  if (dead) return;
  if (e.code === 'Escape') { if (!e.repeat) setPause(!paused); return; }
  if (!started || paused) return;
  const kmove = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
  if (kmove.includes(e.code) || e.code === 'Space') e.preventDefault();
  if (!$('#ch42Res').hidden) { if (e.code === 'Enter' && !e.repeat) $('#ch42ResB button').click(); return; }
  if (dlg.on) { if ((e.code === 'Enter' || e.code === 'Space') && !e.repeat) nextLine(); return; }
  if (R) { if (e.code in LANEKEY && !e.repeat && !/Digit/.test(e.code)) hitLane(LANEKEY[e.code]); return; }
  if (SM) { if (e.code in LANEKEY && !e.repeat) simonPress(LANEKEY[e.code]); else if (e.code === 'Space' && SM.ok && !e.repeat) { SM.ok = false; tok++; simonRound(false); } return; }
  if (PZ) { if (/^Digit[1-4]$/.test(e.code) && !e.repeat) puzPick(+e.code.slice(5)); else if (e.code === 'Space' && !e.repeat) puzListen(); else if (e.code === 'Backspace') { PZ.s.pop(); puzDraw(); } return; }
  if (e.code === 'KeyE' && !e.repeat && !busy) { interact(); return; }
  keys.add(e.code);
});
on(window, 'keyup', e => keys.delete(e.code));
on(window, 'blur', () => keys.clear());
on(window, 'pagehide', destroy);
on(cv, 'pointerdown', e => { if (!R || paused) return; const lw = cl(W * .1, 56, 96), x0 = W / 2 - 2 * lw, l = Math.floor((e.clientX - x0) / lw); if (l >= 0 && l < 4) hitLane(l); });
on(document, 'click', e => {
  const b = e.target.closest('button'); if (!b) return;
  switch (b.id) {
    case 'ch42Start': startGame(false); break; case 'ch42Cont': startGame(true); break;
    case 'ch42ToMenu': case 'ch42PMenu': case 'ch42EMenu': Bridge.menu(); break;
    case 'ch42BtnPause': setPause(true); break; case 'ch42Resume': setPause(false); break;
    case 'ch42Redo': delete S.solved[S.ep]; delete S.found[S.ep]; setPause(false); enterEp(S.ep); break;
    case 'ch42BtnMute': A.muted = !A.muted; A.vol(); hud(); break;
    case 'ch42DlgNext': nextLine(); break; case 'ch42Next': Bridge.next(); break;
    case 'ch42Replay': $('#ch42End').hidden = true; startGame(false); break;
    case 'ch42PuzListen': puzListen(); break;
    case 'ch42PuzReset': if (PZ) { PZ.s = []; puzDraw(); } break;
  }
});
on($('#ch42Dlg'), 'click', e => { if (e.target.id !== 'ch42DlgNext') nextLine(); });
on($('#ch42Slots'), 'click', e => { const s = e.target.closest('.ch42-slot'); if (s && PZ && PZ.s.length) { PZ.s.pop(); puzDraw(); } });
const vols = rj(VK, { m: 60, s: 80 }); A.vm = cl(+vols.m || 0, 0, 100) / 100; A.vs = cl(+vols.s || 0, 0, 100) / 100;
$('#ch42VolM').value = Math.round(A.vm * 100); $('#ch42VolS').value = Math.round(A.vs * 100);
const vs = () => { A.vm = $('#ch42VolM').value / 100; A.vs = $('#ch42VolS').value / 100; A.vol(); wj(VK, { m: Math.round(A.vm * 100), s: Math.round(A.vs * 100) }); };
on($('#ch42VolM'), 'input', vs); on($('#ch42VolS'), 'input', vs);
if (hasSave()) $('#ch42Cont').hidden = false;
raf = requestAnimationFrame(frame);
})();
