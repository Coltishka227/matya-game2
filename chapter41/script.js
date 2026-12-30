(() => {
  'use strict';

  const $ = (s) => document.querySelector(s);
  const SAVE_KEY = 'ch41_state';
  const PROG_KEY = 'ch41_progress';

  function readJSON(k, fb) { try { const r = localStorage.getItem(k); return r ? JSON.parse(r) : fb; } catch { return fb; } }
  function writeJSON(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }

  const Bridge = {
    saveProgress(payload) {
      writeJSON(PROG_KEY, payload);
      try {
        if (window.parent && window.parent !== window && typeof window.parent.onChapterCompleted === 'function') {
          window.parent.onChapterCompleted(41, payload);
        }
      } catch {}
    },
    goMenu() {
      AudioSys.stopMusic();
      try {
        if (window.parent && window.parent !== window && typeof window.parent.openMainMenu === 'function') {
          window.parent.openMainMenu(); return;
        }
      } catch {}
      location.href = '../index.html';
    },
    goNext() {
      AudioSys.stopMusic();
      try {
        if (window.parent && window.parent !== window && typeof window.parent.loadChapter === 'function') {
          window.parent.loadChapter(42); return;
        }
      } catch {}
      location.href = '../chapter42/index.html';
    }
  };

  /* ---------- Аудиосистема (Web Audio API, полностью офлайн) ---------- */
  const AudioSys = {
    ctx: null, musicTimer: null, muted: false,
    volMusic: Number(readJSON('ch41_vol_music', 40)) / 100,
    volSfx: Number(readJSON('ch41_vol_sfx', 75)) / 100,
    volType: Number(readJSON('ch41_vol_type', 55)) / 100,
    getCtx() {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        if (!this.ctx) this.ctx = new AC();
        if (this.ctx.state === 'suspended') this.ctx.resume();
        return this.ctx;
      } catch { return null; }
    },
    tone(freq, dur, type = 'triangle', gainAmt = 0.06, slide = null, volScale = 1) {
      if (this.muted || volScale <= 0.01) return;
      const ctx = this.getCtx();
      if (!ctx) return;
      try {
        const t = ctx.currentTime;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, t);
        if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, slide), t + dur);
        g.gain.setValueAtTime(0.0005, t);
        g.gain.exponentialRampToValueAtTime(Math.max(0.001, gainAmt * volScale), t + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
        osc.connect(g); g.connect(ctx.destination);
        osc.start(t); osc.stop(t + dur + 0.02);
      } catch {}
    },
    typeTick(who = '') {
      if (this.muted || this.volType <= 0.01) return;
      const base = who.includes('Кольтишка') ? 430 : 580;
      this.tone(base + (Math.random() - 0.5) * 65, 0.035, 'triangle', 0.026, null, this.volType);
    },
    cookStep() { this.tone(520, 0.09, 'triangle', 0.07, 780, this.volSfx); },
    chop() { this.tone(280, 0.06, 'square', 0.05, 120, this.volSfx); },
    ovenDoor() { this.tone(160, 0.14, 'triangle', 0.08, 95, this.volSfx); },
    sizzle() {
      if (this.muted || this.volSfx <= 0.01) return;
      const ctx = this.getCtx();
      if (!ctx) return;
      try {
        const len = Math.floor(ctx.sampleRate * 0.28);
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * 0.08;
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const g = ctx.createGain();
        g.gain.value = 0.24 * this.volSfx;
        src.connect(g); g.connect(ctx.destination); src.start();
      } catch {}
    },
    done() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.tone(f, 0.14, 'triangle', 0.07, null, this.volSfx), i * 85)); },
    startMusic() {
      if (this.musicTimer) return;
      let step = 0;
      const notes = [262, 330, 392, 330, 294, 349, 440, 392];
      this.musicTimer = setInterval(() => {
        if (this.muted || this.volMusic <= 0.01) return;
        this.tone(notes[step++ % notes.length], 0.28, 'sine', 0.022, null, this.volMusic);
      }, 620);
    },
    stopMusic() { if (this.musicTimer) clearInterval(this.musicTimer); this.musicTimer = null; }
  };

  /* ---------- Лёгкий встроенный 3D-рендерер на Canvas 2D (0 внешних загрузок) ---------- */
  const canvas = $('#ch41Canvas');
  const ctx = canvas.getContext('2d');
  let W = window.innerWidth, H = window.innerHeight;
  let highQuality = true;

  function resize() {
    const dpr = highQuality ? Math.min(window.devicePixelRatio || 1, 2) : 1;
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  const cam = { x: 0, y: 2.32, z: 7.4, fov: 630 };
  function project(x, y, z) {
    const dz = cam.z - z;
    if (dz <= 0.2) return null;
    const scale = cam.fov / dz;
    return {
      x: W * 0.5 + (x - cam.x) * scale,
      y: H * 0.52 - (y - cam.y) * scale,
      s: scale,
      z: dz
    };
  }

  function shadeHex(hex, factor) {
    const n = parseInt(hex.replace('#', ''), 16);
    const r = Math.min(255, Math.max(0, Math.round(((n >> 16) & 255) * factor)));
    const g = Math.min(255, Math.max(0, Math.round(((n >> 8) & 255) * factor)));
    const b = Math.min(255, Math.max(0, Math.round((n & 255) * factor)));
    return `rgb(${r},${g},${b})`;
  }

  function drawSphere3D(x, y, z, r, color, stroke = null) {
    const p = project(x, y, z);
    if (!p) return;
    const pr = Math.max(2, r * p.s);
    if (highQuality) {
      const grad = ctx.createRadialGradient(p.x - pr * 0.32, p.y - pr * 0.36, pr * 0.08, p.x, p.y, pr);
      grad.addColorStop(0, shadeHex(color, 1.28));
      grad.addColorStop(0.58, color);
      grad.addColorStop(1, shadeHex(color, 0.56));
      ctx.fillStyle = grad;
    } else {
      ctx.fillStyle = color;
    }
    ctx.beginPath();
    ctx.arc(p.x, p.y, pr, 0, Math.PI * 2);
    ctx.fill();
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = Math.max(1, pr * 0.07); ctx.stroke(); }
  }

  function drawCapsule3D(x1, y1, z1, x2, y2, z2, r, color) {
    const p1 = project(x1, y1, z1);
    const p2 = project(x2, y2, z2);
    if (!p1 || !p2) return;
    const pr = Math.max(2, r * ((p1.s + p2.s) * 0.5));
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = shadeHex(color, 0.62);
    ctx.lineWidth = pr * 2 + 2;
    ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
    ctx.strokeStyle = color;
    ctx.lineWidth = pr * 2 - 1;
    ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
    ctx.restore();
  }

  function drawWin98Logo(cx, cy, size) {
    const s = size * 0.42;
    const gap = size * 0.08;
    const panes = [
      [-s - gap, -s - gap, '#ff3b30'],
      [gap, -s - gap, '#34c759'],
      [-s - gap, gap, '#007aff'],
      [gap, gap, '#ffcc00']
    ];
    panes.forEach(([ox, oy, col]) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(cx + ox, cy + oy);
      ctx.quadraticCurveTo(cx + ox + s * 0.5, cy + oy - s * 0.18, cx + ox + s, cy + oy);
      ctx.lineTo(cx + ox + s, cy + oy + s * 0.9);
      ctx.quadraticCurveTo(cx + ox + s * 0.5, cy + oy + s * 0.72, cx + ox, cy + oy + s * 0.9);
      ctx.closePath();
      ctx.fill();
    });
  }

  // Более реалистичная голова с анатомией: шея, уши, скулы, надбровные дуги, нос, губы
  function drawRealisticHead({ x, y, z, rx, ry, skin, hair, isSpeaking, t, eyeColor, isMatya }) {
    const p = project(x, y, z);
    if (!p) return;
    const sx = rx * p.s, sy = ry * p.s;
    const blink = Math.sin(t * 1.8 + (isMatya ? 0 : 2.1)) > 0.985;

    // Шея
    drawCapsule3D(x, y - ry * 1.05, z - 0.03, x, y - ry * 0.58, z, rx * 0.34, shadeHex(skin, 0.88));

    // Уши
    [-1, 1].forEach((side) => {
      const ep = project(x + side * rx * 0.96, y - ry * 0.06, z - 0.02);
      if (!ep) return;
      ctx.fillStyle = shadeHex(skin, 0.9);
      ctx.beginPath();
      ctx.ellipse(ep.x, ep.y, sx * 0.16, sy * 0.24, side * 0.12, 0, Math.PI * 2);
      ctx.fill();
    });

    // Задний объём волос
    if (isMatya) {
      drawSphere3D(x - rx * 0.88, y - ry * 0.08, z - 0.12, rx * 0.54, hair);
      drawSphere3D(x + rx * 0.88, y - ry * 0.08, z - 0.12, rx * 0.54, hair);
      drawSphere3D(x, y + ry * 0.35, z - 0.18, rx * 1.02, hair);
    } else {
      drawSphere3D(x, y + ry * 0.44, z - 0.1, rx * 1.05, hair);
    }

    // Овал лица с реалистичным градиентом и тенью под челюстью
    const fg = ctx.createRadialGradient(p.x - sx * 0.28, p.y - sy * 0.32, sx * 0.12, p.x, p.y, Math.max(sx, sy));
    fg.addColorStop(0, shadeHex(skin, 1.14));
    fg.addColorStop(0.62, skin);
    fg.addColorStop(1, shadeHex(skin, 0.72));
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - sy);
    ctx.bezierCurveTo(p.x + sx * 1.08, p.y - sy * 0.78, p.x + sx * 1.02, p.y + sy * 0.38, p.x + sx * 0.56, p.y + sy * 0.86);
    ctx.quadraticCurveTo(p.x, p.y + sy * 1.14, p.x - sx * 0.56, p.y + sy * 0.86);
    ctx.bezierCurveTo(p.x - sx * 1.02, p.y + sy * 0.38, p.x - sx * 1.08, p.y - sy * 0.78, p.x, p.y - sy);
    ctx.fill();

    // Лёгкий румянец на скулах
    ctx.fillStyle = 'rgba(225, 110, 110, 0.22)';
    ctx.beginPath(); ctx.ellipse(p.x - sx * 0.52, p.y + sy * 0.18, sx * 0.22, sy * 0.11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(p.x + sx * 0.52, p.y + sy * 0.18, sx * 0.22, sy * 0.11, 0, 0, Math.PI * 2); ctx.fill();

    // Брови
    ctx.strokeStyle = shadeHex(hair, 0.75);
    ctx.lineWidth = Math.max(1.8, sx * 0.085);
    ctx.lineCap = 'round';
    [-1, 1].forEach((side) => {
      const bx = p.x + side * sx * 0.34;
      const by = p.y - sy * 0.24;
      ctx.beginPath();
      ctx.moveTo(bx - sx * 0.18, by + side * sy * 0.03);
      ctx.quadraticCurveTo(bx, by - sy * 0.08, bx + sx * 0.18, by - side * sy * 0.02);
      ctx.stroke();
    });

    // Реалистичные глаза (белок, радужка, зрачок, блик, веко)
    [-1, 1].forEach((side) => {
      const ex = p.x + side * sx * 0.34;
      const ey = p.y - sy * 0.04;
      const ew = sx * 0.21;
      const eh = blink ? sy * 0.025 : sy * 0.135;

      ctx.fillStyle = '#f8f9fa';
      ctx.beginPath(); ctx.ellipse(ex, ey, ew, eh, 0, 0, Math.PI * 2); ctx.fill();

      if (!blink) {
        ctx.fillStyle = eyeColor;
        ctx.beginPath(); ctx.arc(ex, ey, Math.min(ew, eh) * 0.76, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#111318';
        ctx.beginPath(); ctx.arc(ex, ey, Math.min(ew, eh) * 0.38, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(ex - ew * 0.28, ey - eh * 0.3, Math.max(1.2, ew * 0.22), 0, Math.PI * 2); ctx.fill();
      }
      ctx.strokeStyle = shadeHex(skin, 0.45);
      ctx.lineWidth = Math.max(1.2, sx * 0.045);
      ctx.beginPath(); ctx.ellipse(ex, ey, ew, eh, 0, 0, Math.PI * 2); ctx.stroke();
    });

    // Переносица и кончик носа
    ctx.strokeStyle = shadeHex(skin, 0.68);
    ctx.lineWidth = Math.max(1.5, sx * 0.06);
    ctx.beginPath();
    ctx.moveTo(p.x - sx * 0.03, p.y - sy * 0.08);
    ctx.quadraticCurveTo(p.x + sx * 0.09, p.y + sy * 0.2, p.x - sx * 0.04, p.y + sy * 0.27);
    ctx.stroke();

    // Губы / рот
    const my = p.y + sy * 0.54;
    const mw = sx * 0.26;
    const mh = isSpeaking && dlg.typing ? sy * (0.08 + Math.abs(Math.sin(t * 21)) * 0.11) : sy * 0.03;
    if (mh > sy * 0.055) {
      ctx.fillStyle = '#5c1820';
      ctx.beginPath(); ctx.ellipse(p.x, my, mw * 0.72, mh, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = '#a84a52';
    ctx.lineWidth = Math.max(1.8, sx * 0.07);
    ctx.beginPath();
    ctx.moveTo(p.x - mw, my);
    ctx.quadraticCurveTo(p.x, my - sy * 0.06, p.x + mw, my);
    ctx.stroke();

    // Передняя чёлка / пряди
    ctx.fillStyle = hair;
    if (isMatya) {
      ctx.beginPath();
      ctx.moveTo(p.x - sx * 0.96, p.y - sy * 0.45);
      ctx.quadraticCurveTo(p.x - sx * 0.2, p.y - sy * 1.18, p.x + sx * 0.96, p.y - sy * 0.45);
      ctx.quadraticCurveTo(p.x + sx * 0.45, p.y - sy * 0.62, p.x + sx * 0.18, p.y - sy * 0.42);
      ctx.quadraticCurveTo(p.x - sx * 0.35, p.y - sy * 0.68, p.x - sx * 0.96, p.y - sy * 0.45);
      ctx.fill();

      // Праздничная полосатая шапочка
      ctx.fillStyle = '#ff4d94';
      ctx.beginPath();
      ctx.moveTo(p.x - sx * 0.56, p.y - sy * 0.86);
      ctx.quadraticCurveTo(p.x + sx * 0.15, p.y - sy * 1.62, p.x + sx * 0.58, p.y - sy * 1.38);
      ctx.quadraticCurveTo(p.x + sx * 0.12, p.y - sy * 1.05, p.x + sx * 0.52, p.y - sy * 0.78);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#ffd43b'; ctx.lineWidth = Math.max(2, sx * 0.08); ctx.stroke();
      ctx.fillStyle = '#fff3bf';
      ctx.beginPath(); ctx.arc(p.x + sx * 0.62, p.y - sy * 1.4, sx * 0.14, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(p.x - sx * 0.98, p.y - sy * 0.35);
      ctx.quadraticCurveTo(p.x, p.y - sy * 1.24, p.x + sx * 0.98, p.y - sy * 0.35);
      ctx.lineTo(p.x + sx * 0.74, p.y - sy * 0.54);
      ctx.lineTo(p.x + sx * 0.25, p.y - sy * 0.36);
      ctx.lineTo(p.x - sx * 0.12, p.y - sy * 0.56);
      ctx.lineTo(p.x - sx * 0.65, p.y - sy * 0.42);
      ctx.closePath();
      ctx.fill();
    }
  }

  /* ---------- Персонажи в более реалистичных пропорциях ---------- */
  function drawMatya3D(t, isSpeaking) {
    const bob = Math.sin(t * 2.2) * 0.025;
    const bx = -1.62, bz = 1.22;
    const armWave = isSpeaking ? Math.sin(t * 5.8) * 0.22 : 0;

    const sh = project(bx, 0.02, bz);
    if (sh) {
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      ctx.beginPath(); ctx.ellipse(sh.x, sh.y, 0.56 * sh.s, 0.15 * sh.s, 0, 0, Math.PI * 2); ctx.fill();
    }

    // Ноги (тёмно-синие брюки + обувь)
    drawCapsule3D(bx - 0.18, 0.14, bz, bx - 0.18, 0.96 + bob, bz, 0.13, '#1d3557');
    drawCapsule3D(bx + 0.18, 0.14, bz, bx + 0.18, 0.96 + bob, bz, 0.13, '#1d3557');
    drawSphere3D(bx - 0.19, 0.1, bz + 0.08, 0.12, '#2b2d42');
    drawSphere3D(bx + 0.19, 0.1, bz + 0.08, 0.12, '#2b2d42');

    // Руки в куртке + кисти
    drawCapsule3D(bx - 0.36, 1.54 + bob, bz, bx - 0.62, 1.12 + bob + armWave, bz + 0.18, 0.095, '#ff4d94');
    drawSphere3D(bx - 0.63, 1.09 + bob + armWave, bz + 0.2, 0.095, '#f4c29f');
    drawCapsule3D(bx + 0.36, 1.54 + bob, bz, bx + 0.64, 1.16 + bob - armWave, bz + 0.22, 0.095, '#ff4d94');
    drawSphere3D(bx + 0.65, 1.13 + bob - armWave, bz + 0.24, 0.095, '#f4c29f');

    // Куртка с воротником и 4 жёлтыми звёздочками
    drawCapsule3D(bx, 0.98 + bob, bz, bx, 1.6 + bob, bz, 0.33, '#ff4d94');
    drawCapsule3D(bx - 0.16, 1.62 + bob, bz + 0.06, bx - 0.04, 1.72 + bob, bz + 0.12, 0.08, '#ff75ab');
    drawCapsule3D(bx + 0.16, 1.62 + bob, bz + 0.06, bx + 0.04, 1.72 + bob, bz + 0.12, 0.08, '#ff75ab');

    [[-0.16, 1.44], [0.16, 1.44], [-0.14, 1.2], [0.14, 1.2]].forEach(([ox, oy]) => {
      drawSphere3D(bx + ox, oy + bob, bz + 0.31, 0.048, '#ffd43b');
    });

    drawRealisticHead({
      x: bx, y: 2.04 + bob, z: bz, rx: 0.35, ry: 0.42,
      skin: '#f4c29f', hair: '#9c6b43', eyeColor: '#5c2d16',
      isSpeaking, t, isMatya: true
    });
  }

  function drawKoltishka3D(t, isSpeaking) {
    const bob = Math.sin(t * 2.0 + 1.5) * 0.025;
    const bx = 1.62, bz = 1.22;
    const armWave = isSpeaking ? Math.sin(t * 5.6) * 0.22 : 0;

    const sh = project(bx, 0.02, bz);
    if (sh) {
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      ctx.beginPath(); ctx.ellipse(sh.x, sh.y, 0.54 * sh.s, 0.15 * sh.s, 0, 0, Math.PI * 2); ctx.fill();
    }

    // Ноги
    drawCapsule3D(bx - 0.16, 0.14, bz, bx - 0.16, 1.0 + bob, bz, 0.12, '#2b2d42');
    drawCapsule3D(bx + 0.16, 0.14, bz, bx + 0.16, 1.0 + bob, bz, 0.12, '#2b2d42');
    drawSphere3D(bx - 0.17, 0.1, bz + 0.08, 0.115, '#1d1f27');
    drawSphere3D(bx + 0.17, 0.1, bz + 0.08, 0.115, '#1d1f27');

    // Руки
    drawCapsule3D(bx - 0.32, 1.6 + bob, bz, bx - 0.6, 1.16 + bob - armWave, bz + 0.2, 0.088, '#efc09e');
    drawCapsule3D(bx + 0.32, 1.6 + bob, bz, bx + 0.58, 1.2 + bob + armWave, bz + 0.18, 0.088, '#efc09e');

    // Футболка с логотипом Windows 98
    drawCapsule3D(bx, 1.02 + bob, bz, bx, 1.66 + bob, bz, 0.3, '#f3f4f6');
    const logoP = project(bx, 1.38 + bob, bz + 0.31);
    if (logoP) drawWin98Logo(logoP.x, logoP.y, 0.33 * logoP.s);

    drawRealisticHead({
      x: bx, y: 2.08 + bob, z: bz, rx: 0.33, ry: 0.41,
      skin: '#efc09e', hair: '#181a20', eyeColor: '#1d70b8',
      isSpeaking, t, isMatya: false
    });
  }

  /* ---------- Кухня и анимация помещения пиццы в духовку ---------- */
  const ovenAnim = {
    active: false,
    phase: 'idle', // 'toOven' | 'baking' | 'fromOven' | 'done'
    progress: 0,
    onDone: null
  };

  function startOvenPizzaSequence(onDone) {
    ovenAnim.active = true;
    ovenAnim.phase = 'toOven';
    ovenAnim.progress = 0;
    ovenAnim.onDone = onDone;
    AudioSys.ovenDoor();
  }

  function drawKitchen(t) {
    // Тёплый фон стены с плиткой-фартуком
    const wg = ctx.createLinearGradient(0, 0, 0, H);
    wg.addColorStop(0, '#4a2e1d');
    wg.addColorStop(0.55, '#6b442a');
    wg.addColorStop(1, '#24140c');
    ctx.fillStyle = wg;
    ctx.fillRect(0, 0, W, H);

    // Мягкий свет лампы сверху
    const lg = ctx.createRadialGradient(W * 0.5, H * 0.1, 10, W * 0.5, H * 0.28, W * 0.62);
    lg.addColorStop(0, 'rgba(255, 214, 130, 0.34)');
    lg.addColorStop(1, 'rgba(255, 160, 60, 0)');
    ctx.fillStyle = lg;
    ctx.fillRect(0, 0, W, H);

    // Пол (деревянные доски с перспективой)
    const floorTop = project(-6.5, 0.02, -1.8);
    const floorBot = project(6.5, 0.02, 4.2);
    if (floorTop && floorBot) {
      const fg = ctx.createLinearGradient(0, floorTop.y, 0, H);
      fg.addColorStop(0, '#4d2e1c');
      fg.addColorStop(1, '#2b180e');
      ctx.fillStyle = fg;
      ctx.fillRect(0, floorTop.y, W, H - floorTop.y);
      ctx.strokeStyle = 'rgba(20, 10, 5, 0.35)';
      ctx.lineWidth = 1.5;
      for (let i = -8; i <= 8; i++) {
        const pA = project(i * 0.9, 0.02, -1.8);
        const pB = project(i * 1.45, 0.02, 4.2);
        if (pA && pB) {
          ctx.beginPath(); ctx.moveTo(pA.x, pA.y); ctx.lineTo(pB.x, pB.y); ctx.stroke();
        }
      }
    }

    const drawRect3D = (x, y, z, w, h, col, stroke = '#24140c') => {
      const p1 = project(x - w / 2, y + h / 2, z);
      const p2 = project(x + w / 2, y - h / 2, z);
      if (!p1 || !p2) return;
      ctx.fillStyle = col;
      ctx.fillRect(p1.x, p1.y, p2.x - p1.x, p2.y - p1.y);
      ctx.strokeStyle = stroke; ctx.lineWidth = 2;
      ctx.strokeRect(p1.x, p1.y, p2.x - p1.x, p2.y - p1.y);
    };

    // Керамический фартук на задней стене
    const tileTop = project(-4.6, 2.85, -1.85);
    const tileBot = project(4.6, 1.15, -1.85);
    if (tileTop && tileBot) {
      ctx.fillStyle = '#efe3d0';
      ctx.fillRect(tileTop.x, tileTop.y, tileBot.x - tileTop.x, tileBot.y - tileTop.y);
      ctx.strokeStyle = 'rgba(120, 95, 75, 0.25)';
      ctx.lineWidth = 1;
      const cols = 18, rows = 5;
      for (let r = 0; r <= rows; r++) {
        const y = tileTop.y + ((tileBot.y - tileTop.y) * r) / rows;
        ctx.beginPath(); ctx.moveTo(tileTop.x, y); ctx.lineTo(tileBot.x, y); ctx.stroke();
      }
      for (let c = 0; c <= cols; c++) {
        const x = tileTop.x + ((tileBot.x - tileTop.x) * c) / cols;
        ctx.beginPath(); ctx.moveTo(x, tileTop.y); ctx.lineTo(x, tileBot.y); ctx.stroke();
      }
    }

    // Окно с тёплым зимним светом по центру стены
    const winP1 = project(-1.1, 3.65, -1.88);
    const winP2 = project(1.1, 2.25, -1.88);
    if (winP1 && winP2) {
      const wgSky = ctx.createLinearGradient(0, winP1.y, 0, winP2.y);
      wgSky.addColorStop(0, '#1d3557');
      wgSky.addColorStop(1, '#a8dadc');
      ctx.fillStyle = wgSky;
      ctx.fillRect(winP1.x, winP1.y, winP2.x - winP1.x, winP2.y - winP1.y);
      ctx.strokeStyle = '#d8c3a5'; ctx.lineWidth = 6;
      ctx.strokeRect(winP1.x, winP1.y, winP2.x - winP1.x, winP2.y - winP1.y);
      ctx.lineWidth = 3;
      const mx = (winP1.x + winP2.x) * 0.5, my = (winP1.y + winP2.y) * 0.5;
      ctx.beginPath();
      ctx.moveTo(mx, winP1.y); ctx.lineTo(mx, winP2.y);
      ctx.moveTo(winP1.x, my); ctx.lineTo(winP2.x, my);
      ctx.stroke();
    }

    // Верхние шкафчики с ручками и полки с посудой
    drawRect3D(-2.75, 3.25, -1.75, 1.9, 0.95, '#8d5524');
    drawRect3D(2.75, 3.25, -1.75, 1.9, 0.95, '#8d5524');
    drawRect3D(-2.75, 3.25, -1.72, 0.08, 0.24, '#e9d8a6', '#5c3a21');
    drawRect3D(2.75, 3.25, -1.72, 0.08, 0.24, '#e9d8a6', '#5c3a21');

    // Банки со специями, кружки и кастрюли на полках
    const jarColors = ['#e07a5f', '#81b29a', '#f2cc8f', '#d62828'];
    jarColors.forEach((col, i) => {
      drawSphere3D(-3.3 + i * 0.36, 2.66, -1.68, 0.11, col);
      drawSphere3D(2.15 + i * 0.36, 2.66, -1.68, 0.11, col);
    });

    // Холодильник слева с ручками и магнитами
    drawRect3D(-4.35, 1.95, -1.65, 1.65, 3.65, '#d8e2dc');
    drawRect3D(-4.35, 2.85, -1.62, 1.55, 0.04, '#8d99ae', '#8d99ae');
    drawRect3D(-3.75, 2.35, -1.58, 0.08, 0.65, '#495057', '#2b2d42');
    drawRect3D(-3.75, 1.35, -1.58, 0.08, 0.65, '#495057', '#2b2d42');
    drawSphere3D(-4.75, 2.45, -1.58, 0.07, '#ff4d94');
    drawSphere3D(-4.45, 2.25, -1.58, 0.07, '#ffd43b');

    // Детализированная плита с духовкой справа
    const stoveX = 3.85, stoveZ = -1.52;
    drawRect3D(stoveX, 1.12, stoveZ, 1.85, 1.86, '#2b2d42', '#111');
    // Варочная панель и 4 конфорки
    drawRect3D(stoveX, 2.07, stoveZ + 0.03, 1.92, 0.1, '#14151f', '#000');
    const burners = [[-0.52, -0.18], [0.52, -0.18], [-0.52, 0.18], [0.52, 0.18]];
    burners.forEach(([bx, bz], idx) => {
      const bp = project(stoveX + bx, 2.13, stoveZ + bz);
      if (bp) {
        const activePan = (state.ep === 4 && state.stepIdx >= 2 && idx === 0);
        ctx.fillStyle = activePan ? '#ff6b35' : '#222430';
        ctx.beginPath(); ctx.ellipse(bp.x, bp.y, 0.24 * bp.s, 0.08 * bp.s, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#adb5bd'; ctx.lineWidth = 2; ctx.stroke();
        if (activePan) {
          // Сковорода с жарящейся котлетой
          ctx.fillStyle = '#343a40';
          ctx.beginPath(); ctx.ellipse(bp.x, bp.y - 4, 0.28 * bp.s, 0.1 * bp.s, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#6f1d1b';
          ctx.beginPath(); ctx.ellipse(bp.x, bp.y - 6, 0.15 * bp.s, 0.06 * bp.s, 0, 0, Math.PI * 2); ctx.fill();
        }
      }
    });
    // Ручки управления плитой
    for (let k = -3; k <= 3; k++) {
      drawSphere3D(stoveX + k * 0.22, 1.88, stoveZ + 0.08, 0.055, '#e9ecef');
    }

    const isBaking = (ovenAnim.active && ovenAnim.phase === 'baking') || (state.ep === 2 && state.stepIdx === 6);
    const ovenInner = isBaking ? '#ff6b35' : '#161822';
    drawRect3D(stoveX, 1.05, stoveZ + 0.04, 1.38, 0.92, ovenInner, '#8d99ae');
    // Решётки внутри духовки
    const rackP = project(stoveX, 1.02, stoveZ + 0.06);
    if (rackP) {
      ctx.strokeStyle = 'rgba(233, 236, 239, 0.45)';
      ctx.lineWidth = 2;
      for (let r = -2; r <= 2; r++) {
        ctx.beginPath();
        ctx.moveTo(rackP.x - 0.58 * rackP.s, rackP.y + r * 9);
        ctx.lineTo(rackP.x + 0.58 * rackP.s, rackP.y + r * 9);
        ctx.stroke();
      }
    }
    // Ручка духовки
    drawRect3D(stoveX, 1.44, stoveZ + 0.1, 1.26, 0.07, '#ced4da', '#495057');

    // Откинутая дверца духовки во время загрузки/выгрузки
    if (ovenAnim.active && (ovenAnim.phase === 'toOven' || ovenAnim.phase === 'fromOven')) {
      const doorP = project(stoveX, 0.52, stoveZ + 0.42);
      if (doorP) {
        ctx.fillStyle = '#2d3142';
        ctx.fillRect(doorP.x - 0.68 * doorP.s, doorP.y, 1.36 * doorP.s, 0.16 * doorP.s);
        ctx.strokeStyle = '#ced4da'; ctx.lineWidth = 2; ctx.strokeRect(doorP.x - 0.68 * doorP.s, doorP.y, 1.36 * doorP.s, 0.16 * doorP.s);
      }
    }

    // Нижние шкафы с дверцами и ручками под столешницей
    drawRect3D(0, 0.56, 0.32, 6.3, 1.02, '#9c522b');
    for (let d = -2; d <= 2; d++) {
      const dx = d * 1.22;
      drawRect3D(dx, 0.56, 0.36, 1.12, 0.84, '#b56537', '#4a2511');
      drawRect3D(dx + 0.36, 0.62, 0.4, 0.06, 0.22, '#e9d8a6', '#4a2511');
    }
    // Столешница
    drawRect3D(0, 1.14, 0.42, 6.65, 0.18, '#e9d8a6');

    // Разделочная доска, тарелки и стаканы на столе
    drawRect3D(-1.35, 1.24, 0.48, 0.92, 0.05, '#c98a5b', '#5c3a21');
    const plateP = project(1.75, 1.24, 0.52);
    if (plateP) {
      ctx.fillStyle = '#f8f9fa';
      ctx.beginPath(); ctx.ellipse(plateP.x, plateP.y, 0.34 * plateP.s, 0.12 * plateP.s, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ced4da'; ctx.lineWidth = 2; ctx.stroke();
    }
    drawRect3D(2.25, 1.34, 0.45, 0.2, 0.28, 'rgba(200, 235, 255, 0.65)', '#90e0ef');

    // Обновление анимации пиццы в духовке
    let pizzaX = -0.45, pizzaY = 1.25, pizzaZ = 0.48, pizzaScale = 1, drawPizza = state.pizzaVisible;
    if (ovenAnim.active) {
      ovenAnim.progress += 0.016;
      const p = Math.min(1, ovenAnim.progress);
      if (ovenAnim.phase === 'toOven') {
        pizzaX = -0.45 + (stoveX - (-0.45)) * p;
        pizzaY = 1.25 + (1.02 - 1.25) * p;
        pizzaZ = 0.48 + (stoveZ - 0.48) * p;
        pizzaScale = 1 - 0.38 * p;
        if (p >= 1) { ovenAnim.phase = 'baking'; ovenAnim.progress = 0; AudioSys.sizzle(); }
      } else if (ovenAnim.phase === 'baking') {
        drawPizza = false;
        const glow = project(stoveX, 1.05, stoveZ + 0.1);
        if (glow) {
          ctx.strokeStyle = `rgba(255, 190, 90, ${0.42 + 0.35 * Math.sin(t * 10)})`;
          ctx.lineWidth = 3;
          for (let i = -1; i <= 1; i++) {
            const wave = Math.sin(t * 5 + i) * 8;
            ctx.beginPath();
            ctx.moveTo(glow.x + i * 18, glow.y - 28);
            ctx.quadraticCurveTo(glow.x + i * 18 + wave, glow.y - 48, glow.x + i * 18, glow.y - 68);
            ctx.stroke();
          }
        }
        if (p >= 1) { ovenAnim.phase = 'fromOven'; ovenAnim.progress = 0; AudioSys.ovenDoor(); }
      } else if (ovenAnim.phase === 'fromOven') {
        pizzaX = stoveX + (-0.45 - stoveX) * p;
        pizzaY = 1.02 + (1.25 - 1.02) * p;
        pizzaZ = stoveZ + (0.48 - stoveZ) * p;
        pizzaScale = 0.62 + 0.38 * p;
        if (p >= 1) {
          ovenAnim.active = false;
          ovenAnim.phase = 'done';
          AudioSys.done();
          const cb = ovenAnim.onDone; ovenAnim.onDone = null;
          if (cb) cb();
        }
      }
    }

    if (drawPizza) {
      const pp = project(pizzaX, pizzaY, pizzaZ);
      if (pp) {
        const sc = pizzaScale * pp.s;
        ctx.fillStyle = '#e9c46a';
        ctx.beginPath(); ctx.ellipse(pp.x, pp.y, 0.58 * sc, 0.2 * sc, 0, 0, Math.PI * 2); ctx.fill();
        if (state.sauceVisible) {
          ctx.fillStyle = '#d62828';
          ctx.beginPath(); ctx.ellipse(pp.x, pp.y - 2 * pizzaScale, 0.49 * sc, 0.16 * sc, 0, 0, Math.PI * 2); ctx.fill();
        }
        if (state.cheeseVisible) {
          ctx.fillStyle = '#ffd166';
          ctx.beginPath(); ctx.ellipse(pp.x, pp.y - 4 * pizzaScale, 0.45 * sc, 0.14 * sc, 0, 0, Math.PI * 2); ctx.fill();
        }
      }
    }

    // Крабсбургер
    if (state.burgerStage > 0) {
      const bp = project(0.75, 1.25, 0.5);
      if (bp) {
        const layers = [
          [1, '#d4a373', 0],
          [2, '#6f1d1b', -7],
          [4, '#ffca3a', -13],
          [5, '#52b788', -18],
          [7, '#d4a373', -25]
        ];
        layers.forEach(([req, col, oy]) => {
          if (state.burgerStage >= req) {
            ctx.fillStyle = col;
            ctx.beginPath(); ctx.ellipse(bp.x, bp.y + oy, 0.28 * bp.s, 0.1 * bp.s, 0, 0, Math.PI * 2); ctx.fill();
          }
        });
      }
    }
  }

  /* ---------- Сюжет, 6 эпизодов и кулинарные этапы ---------- */
  const EP_META = [
    ['Добро пожаловать на кухню', 'Разложи ингредиенты для пиццы'],
    ['Большая пицца', 'Приготовь пиццу шаг за шагом'],
    ['Пицца готова!', 'Достань, нарежь и продегустируй'],
    ['Секрет крабсбургера', 'Собери крабсбургер по рецепту'],
    ['Кулинарная катастрофа', 'Исправь ошибку и проверь блюда'],
    ['Наш маленький ресторан', 'Накрой стол и заверши вечер']
  ];

  const PIZZA_STEPS = [
    'Подготовить тесто', 'Раскатать тесто', 'Добавить томатный соус', 'Распределить сыр',
    'Добавить начинку', 'Подготовить к выпеканию', 'Поместить в духовку', 'Дождаться готовности'
  ];
  const BURGER_STEPS = [
    'Подготовить булочки', 'Подготовить котлету', 'Пожарить на сковороде', 'Добавить сыр',
    'Подготовить овощи', 'Разложить ингредиенты', 'Собрать бургер', 'Добавить верхнюю булочку'
  ];

  const state = {
    started: false, paused: false, ep: 1, stepIdx: 0,
    pizzaVisible: false, sauceVisible: false, cheeseVisible: false, burgerStage: 0,
    pizzaDone: false, burgerDone: false, completed: false,
    speakingWho: '', emotion: 'радость'
  };

  function saveState() {
    writeJSON(SAVE_KEY, {
      ep: state.ep, stepIdx: state.stepIdx,
      pizzaVisible: state.pizzaVisible, sauceVisible: state.sauceVisible,
      cheeseVisible: state.cheeseVisible, burgerStage: state.burgerStage,
      pizzaDone: state.pizzaDone, burgerDone: state.burgerDone, completed: state.completed
    });
  }

  function showSysMsg(code, sub = '') {
    $('#ch41SysCode').textContent = code;
    $('#ch41SysSub').textContent = sub;
    $('#ch41SysMsg').hidden = false;
    clearTimeout(showSysMsg._t);
    showSysMsg._t = setTimeout(() => { $('#ch41SysMsg').hidden = true; }, 2500);
  }

  const dlg = { active: false, typing: false, timer: null, queue: [], onDone: null, fullText: '', who: '', idx: 0 };
  function stopTyping(reveal = false) {
    if (dlg.timer) clearTimeout(dlg.timer);
    dlg.timer = null;
    const el = $('#ch41DlgText');
    if (reveal && el) el.textContent = dlg.fullText;
    dlg.typing = false;
    if (el) el.classList.remove('ch41-typing');
  }
  function typeStep() {
    if (!dlg.typing) return;
    const el = $('#ch41DlgText');
    if (dlg.idx < dlg.fullText.length) {
      const ch = dlg.fullText[dlg.idx++];
      el.textContent = dlg.fullText.slice(0, dlg.idx);
      if (!/\s/.test(ch) && dlg.idx % 2 === 1) AudioSys.typeTick(dlg.who);
      const delay = /[.!?…]/.test(ch) ? 110 : (/,|—|:/.test(ch) ? 55 : 25);
      dlg.timer = setTimeout(typeStep, delay);
    } else {
      stopTyping(true);
      $('#ch41DlgHint').textContent = 'Нажмите Enter, Space или кликните';
    }
  }
  function startDlg(lines, onDone = null) {
    stopTyping(false);
    dlg.queue = lines.slice(); dlg.onDone = onDone; dlg.active = true;
    $('#ch41Dlg').hidden = false;
    advanceDlg();
  }
  function advanceDlg() {
    if (dlg.typing) { stopTyping(true); return; }
    if (!dlg.queue.length) {
      stopTyping(false); $('#ch41Dlg').hidden = true; dlg.active = false;
      state.speakingWho = '';
      const cb = dlg.onDone; dlg.onDone = null;
      if (cb) cb();
      return;
    }
    const line = dlg.queue.shift();
    dlg.who = line.who || 'Матя';
    dlg.fullText = line.text || '';
    dlg.idx = 0; dlg.typing = true;
    state.speakingWho = dlg.who;
    state.emotion = line.emo || 'радость';
    $('#ch41DlgWho').textContent = dlg.who;
    $('#ch41DlgEmo').textContent = state.emotion;
    const el = $('#ch41DlgText');
    el.textContent = ''; el.classList.add('ch41-typing');
    typeStep();
  }

  function addBtn(parent, label, fn) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'ch41-btn ch41-btn-primary ch41-btn-sm';
    b.textContent = label; b.addEventListener('click', fn);
    parent.appendChild(b);
  }

  function renderActionBar() {
    const bar = $('#ch41ActionBar');
    const btns = $('#ch41ActionBtns');
    const hint = $('#ch41ActionHint');
    btns.innerHTML = '';
    if (dlg.active || state.paused || state.completed || ovenAnim.active) { bar.hidden = true; return; }
    bar.hidden = false;

    if (state.ep === 1) {
      hint.textContent = 'Эпизод 1: Разложи ингредиенты на столе, чтобы начать готовку пиццы.';
      addBtn(btns, 'Разложить тесто и соус', () => {
        state.pizzaVisible = true; AudioSys.cookStep(); setEpisode(2);
      });
    } else if (state.ep === 2) {
      const cur = PIZZA_STEPS[state.stepIdx] || 'Готово';
      hint.textContent = `Пицца (${state.stepIdx + 1}/${PIZZA_STEPS.length}): ${cur}`;
      addBtn(btns, `Выполнить: ${cur}`, () => {
        if (state.stepIdx === 0) state.pizzaVisible = true;
        else if (state.stepIdx === 2) state.sauceVisible = true;
        else if (state.stepIdx === 3) state.cheeseVisible = true;

        if (state.stepIdx === 6) {
          state.stepIdx = 8;
          saveState(); syncHud(); renderActionBar();
          startOvenPizzaSequence(() => {
            state.pizzaDone = true;
            setEpisode(3);
          });
          return;
        }

        if (state.stepIdx === 1) AudioSys.chop(); else AudioSys.cookStep();
        state.stepIdx++;
        saveState(); syncHud();
        if (state.stepIdx >= PIZZA_STEPS.length) { state.pizzaDone = true; AudioSys.done(); setEpisode(3); }
        else renderActionBar();
      });
    } else if (state.ep === 3) {
      hint.textContent = 'Эпизод 3: Дегустация пиццы перед переходом к крабсбургерам.';
      addBtn(btns, 'Достать, нарезать и попробовать', () => {
        AudioSys.chop();
        startDlg([
          { who: 'Матя', emo: 'радость', text: 'М-м-м, хрустящая корочка! Это лучшая пицца за всю арку!' },
          { who: 'Кольтишка', emo: 'смех', text: 'Я знал, что мой Windows 98-вайб сработает. А теперь — крабсбургеры!' }
        ], () => setEpisode(4));
      });
    } else if (state.ep === 4) {
      const cur = BURGER_STEPS[state.stepIdx] || 'Готово';
      hint.textContent = `Крабсбургер (${state.stepIdx + 1}/${BURGER_STEPS.length}): ${cur}`;
      addBtn(btns, `Выполнить: ${cur}`, () => {
        state.burgerStage = state.stepIdx + 1;
        if (state.stepIdx === 2) AudioSys.sizzle(); else AudioSys.cookStep();
        state.stepIdx++;
        saveState(); syncHud();
        if (state.stepIdx >= BURGER_STEPS.length) { state.burgerDone = true; AudioSys.done(); setEpisode(5); }
        else renderActionBar();
      });
    } else if (state.ep === 5) {
      hint.textContent = 'Эпизод 5: Кольтишка уронил лопатку, а бургер собрали вверх ногами!';
      addBtn(btns, 'Поднять лопатку и поправить бургер', () => {
        AudioSys.done();
        startDlg([
          { who: 'Кольтишка', emo: 'удивление', text: 'Ладно, котлета на потолке — это всё-таки баг, а не фича.' },
          { who: 'Матя', emo: 'смех', text: 'Поправили! Теперь накрываем стол для нашего маленького ресторана.' }
        ], () => setEpisode(6));
      });
    } else if (state.ep === 6) {
      hint.textContent = 'Эпизод 6: Накрой стол и проведи совместную дегустацию.';
      addBtn(btns, 'Накрыть стол и завершить главу', () => {
        state.completed = true;
        state.pizzaVisible = true; state.sauceVisible = true; state.cheeseVisible = true; state.burgerStage = 8;
        AudioSys.done();
        showSysMsg('COOKING SUCCESSFUL', 'PIZZA COMPLETED · KRABBY BURGERS COMPLETED');
        saveState();
        Bridge.saveProgress({ chapter: 41, title: 'Готовка с Матей и Кольтишкой', completed: true, nextChapter: 42, timestamp: Date.now() });
        setTimeout(() => { $('#ch41EndModal').hidden = false; }, 900);
      });
    }
  }

  function syncHud() {
    $('#ch41HudEp').textContent = `Эпизод ${state.ep}/6`;
    const total = state.ep === 2 ? PIZZA_STEPS.length : (state.ep === 4 ? BURGER_STEPS.length : 1);
    $('#ch41HudStep').textContent = `Этап ${Math.min(state.stepIdx + 1, total)}/${total}`;
    $('#ch41HudObj').textContent = (EP_META[state.ep - 1] || EP_META[0])[1];
    $('#ch41BtnMute').textContent = AudioSys.muted ? '🔇' : '🔊';
    updateEpButtons();
  }

  function setEpisode(ep, silent = false) {
    state.ep = ep; state.stepIdx = 0;
    const f = $('#ch41Fade');
    f.classList.add('ch41-fade-in');
    setTimeout(() => {
      if (!silent) showSysMsg(`ЭПИЗОД ${ep}/6`, (EP_META[ep - 1] || [''])[0]);
      syncHud(); saveState(); renderActionBar();
      f.classList.remove('ch41-fade-in');
    }, 240);
  }

  function updateEpButtons() {
    const box = $('#ch41EpBtns');
    box.innerHTML = '';
    for (let i = 1; i <= 6; i++) {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = String(i);
      if (i === state.ep) b.className = 'ch41-cur';
      b.addEventListener('click', () => { togglePause(); setEpisode(i); });
      box.appendChild(b);
    }
  }

  function togglePause() {
    state.paused = !state.paused;
    $('#ch41PauseModal').hidden = !state.paused;
    renderActionBar();
  }

  const saved = readJSON(SAVE_KEY, null);
  if (saved && saved.ep) $('#ch41BtnContinue').hidden = false;

  $('#ch41VolMusic').value = String(Math.round(AudioSys.volMusic * 100));
  $('#ch41VolMusic').addEventListener('input', (e) => { AudioSys.volMusic = Number(e.target.value) / 100; writeJSON('ch41_vol_music', Math.round(AudioSys.volMusic * 100)); });
  $('#ch41VolSfx').value = String(Math.round(AudioSys.volSfx * 100));
  $('#ch41VolSfx').addEventListener('input', (e) => { AudioSys.volSfx = Number(e.target.value) / 100; writeJSON('ch41_vol_sfx', Math.round(AudioSys.volSfx * 100)); });
  $('#ch41VolType').value = String(Math.round(AudioSys.volType * 100));
  $('#ch41VolType').addEventListener('input', (e) => { AudioSys.volType = Number(e.target.value) / 100; writeJSON('ch41_vol_type', Math.round(AudioSys.volType * 100)); });

  function startGame(resume = false) {
    $('#ch41Menu').hidden = true;
    $('#ch41Viewport').hidden = false;
    state.started = true;
    AudioSys.startMusic();
    if (resume && saved) {
      Object.assign(state, saved);
      syncHud(); renderActionBar();
    } else {
      state.ep = 1; state.stepIdx = 0; state.pizzaVisible = false; state.sauceVisible = false;
      state.cheeseVisible = false; state.burgerStage = 0; state.pizzaDone = false; state.burgerDone = false; state.completed = false;
      syncHud();
      startDlg([
        { who: 'Матя', emo: 'радость', text: 'Какая уютная кухня! И всё работает сразу без лишних загрузок.' },
        { who: 'Кольтишка', emo: 'ухмылка', text: 'Давай приготовим большую пиццу и крабсбургеры. Обещаю не уронить духовку!' }
      ], () => renderActionBar());
    }
  }

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    switch (btn.id) {
      case 'ch41BtnStart': startGame(false); break;
      case 'ch41BtnContinue': startGame(true); break;
      case 'ch41BtnMenuBack':
      case 'ch41BtnPauseMenu':
      case 'ch41BtnEndMenu': Bridge.goMenu(); break;
      case 'ch41BtnPause':
      case 'ch41BtnResume': togglePause(); break;
      case 'ch41BtnRestartEp': togglePause(); setEpisode(state.ep, false); break;
      case 'ch41BtnQuality':
        highQuality = !highQuality;
        $('#ch41BtnQuality').textContent = `Графика: ${highQuality ? 'Высокая' : 'Эконом'}`;
        resize();
        break;
      case 'ch41BtnMute': AudioSys.muted = !AudioSys.muted; syncHud(); break;
      case 'ch41DlgNext': advanceDlg(); break;
      case 'ch41BtnNextCh': Bridge.goNext(); break;
      case 'ch41BtnReplay': $('#ch41EndModal').hidden = true; startGame(false); break;
    }
  });
  $('#ch41Dlg').addEventListener('click', (e) => { if (!e.target.closest('button')) advanceDlg(); });

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Escape' && state.started) { togglePause(); return; }
    if (dlg.active && (e.code === 'Enter' || e.code === 'Space')) { e.preventDefault(); advanceDlg(); }
  });

  function loop(now) {
    const t = now * 0.001;
    drawKitchen(t);
    drawMatya3D(t, state.speakingWho === 'Матя');
    drawKoltishka3D(t, state.speakingWho === 'Кольтишка');
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
