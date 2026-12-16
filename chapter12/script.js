(() => {
  'use strict';

  const $ = (s) => document.querySelector(s);

  /* ---------- Интеграция с основным проектом и настройками ---------- */
  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }
  function writeJSON(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
  }

  const rootSettings = readJSON('matya-settings', { snow: true, anim: true });
  let soundEnabled = (() => {
    try {
      const s = localStorage.getItem('soundEnabled');
      return s !== null ? s !== 'false' : true;
    } catch { return true; }
  })();
  let animEnabled = rootSettings.anim !== false;

  const NEXT_CHAPTER_LOCAL = false;
  const Bridge = {
    saveProgress(payload) {
      writeJSON('ch12_progress', payload);
      try {
        if (window.parent && window.parent !== window && typeof window.parent.onChapterCompleted === 'function') {
          window.parent.onChapterCompleted(12, payload);
        }
      } catch {}
    },
    goMenu() {
      try {
        if (window.parent && window.parent !== window && typeof window.parent.openMainMenu === 'function') {
          window.parent.openMainMenu();
          return;
        }
      } catch {}
      location.href = '../index.html';
    },
    goNext() {
      try {
        if (window.parent && window.parent !== window && typeof window.parent.loadChapter === 'function') {
          window.parent.loadChapter(13);
          return;
        }
      } catch {}
      const url = '../chapter13/index.html';
      // Локально (file://) наличие файла проверить нельзя: поставьте NEXT_CHAPTER_LOCAL = true, когда появится папка chapter13.
      // На хостинге (GitHub Pages) наличие главы 13 проверяется автоматически.
      if (location.protocol === 'file:') { location.href = url; return; }
      fetch(url, { method: 'HEAD' })
        .then((r) => { if (r.ok) location.href = url; else toast('Глава 13 скоро откроется!'); })
        .catch(() => toast('Глава 13 скоро откроется!'));
    }
  };

  /* ---------- Звуковые эффекты Web Audio API (включая короткую новогоднюю мелодию) ---------- */
  const SFX = {
    ctx: null,
    getCtx() {
      if (!soundEnabled) return null;
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        if (!this.ctx) this.ctx = new AC();
        if (this.ctx.state === 'suspended') this.ctx.resume();
        return this.ctx;
      } catch {
        return null;
      }
    },
    play(kind) {
      const ctx = this.getCtx();
      if (!ctx) return;
      try {
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);

        if (kind === 'ok') {
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(523.25, now);
          osc.frequency.exponentialRampToValueAtTime(880, now + 0.18);
          gain.gain.setValueAtTime(0.08, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
          osc.start(now); osc.stop(now + 0.21);
        } else if (kind === 'err') {
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(220, now);
          osc.frequency.linearRampToValueAtTime(160, now + 0.18);
          gain.gain.setValueAtTime(0.055, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
          osc.start(now); osc.stop(now + 0.21);
        } else if (kind === 'click') {
          osc.type = 'sine';
          osc.frequency.setValueAtTime(500, now);
          gain.gain.setValueAtTime(0.04, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
          osc.start(now); osc.stop(now + 0.07);
        } else if (kind === 'blip') {
          osc.type = 'sine';
          osc.frequency.setValueAtTime(640, now);
          gain.gain.setValueAtTime(0.018, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
          osc.start(now); osc.stop(now + 0.04);
        }
      } catch {}
    },
    playHolidayMelody() {
      const ctx = this.getCtx();
      if (!ctx) return;
      const notes = [659.25, 659.25, 659.25, 523.25, 783.99, 659.25];
      const step = 0.22;
      notes.forEach((freq, i) => {
        try {
          const t = ctx.currentTime + i * step;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, t);
          gain.gain.setValueAtTime(0.07, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + step * 0.9);
          osc.start(t);
          osc.stop(t + step);
        } catch {}
      });
    }
  };

  let toastTimer;
  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2500);
  }

  /* ---------- Управление эмоциями Мати ---------- */
  const MATYA_EMOTIONS = {
    'Удивление': { brows: 'M-33 -274Q-20 -282 -9 -274|M9 -274Q20 -282 33 -274', mouth: 'M-10 -217A10 12 0 1 0 10 -217A10 12 0 1 0 -10 -217' },
    'Любопытство': { brows: 'M-33 -272Q-20 -279 -9 -271|M9 -276Q20 -285 33 -276', mouth: 'M-15 -218Q0 -208 15 -218' },
    'Растерянность': { brows: 'M-33 -264Q-20 -272 -9 -270|M9 -270Q20 -272 33 -264', mouth: 'M-16 -215Q-4 -221 6 -213Q14 -209 18 -215' },
    'Испуг': { brows: 'M-33 -272L-9 -265|M9 -265L33 -272', mouth: 'M-14 -213Q0 -225 14 -213' },
    'Уверенность': { brows: 'M-33 -270L-9 -264|M9 -264L33 -270', mouth: 'M-18 -219Q2 -207 20 -221' },
    'Серьёзность': { brows: 'M-33 -266L-9 -262|M9 -262L33 -266', mouth: 'M-16 -215L16 -215' }
  };

  function setMatyaEmotion(emotion) {
    const badge = $('#emoBadge');
    if (!emotion || !MATYA_EMOTIONS[emotion]) {
      badge.hidden = true;
      return;
    }
    badge.textContent = `Матя: ${emotion}`;
    badge.hidden = false;
    const cfg = MATYA_EMOTIONS[emotion];
    const [b1, b2] = cfg.brows.split('|');
    const brows = $('#mBrows').querySelectorAll('path');
    if (brows[0]) brows[0].setAttribute('d', b1);
    if (brows[1]) brows[1].setAttribute('d', b2);
    $('#mPath').setAttribute('d', cfg.mouth);
  }

  /* ---------- Диалоговая система с анимацией печати реплик ---------- */
  let dlgQueue = [];
  let onDlgFinish = null;
  let waitingChoice = false;
  let currentLineData = null;
  let typeTimer = null;
  let isTyping = false;

  function stopTyping() {
    if (typeTimer) {
      clearTimeout(typeTimer);
      typeTimer = null;
    }
    isTyping = false;
  }

  function revealChoicesIfAny() {
    if (!currentLineData || !Array.isArray(currentLineData.choices) || !currentLineData.choices.length) return;
    const choicesBox = $('#choices');
    choicesBox.innerHTML = '';
    waitingChoice = true;
    $('#nx').hidden = true;
    choicesBox.hidden = false;
    currentLineData.choices.forEach((ch) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'choice-btn';
      btn.textContent = ch.label;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        waitingChoice = false;
        choicesBox.hidden = true;
        $('#nx').hidden = false;
        if (ch.reply) {
          dlgQueue.unshift(ch.reply);
        }
        nextLine();
      });
      choicesBox.appendChild(btn);
    });
  }

  function animateText(fullText) {
    stopTyping();
    const txtEl = $('#txt');
    if (!animEnabled || !fullText) {
      txtEl.textContent = fullText || '';
      revealChoicesIfAny();
      return;
    }

    txtEl.textContent = '';
    isTyping = true;
    let i = 0;

    function step() {
      if (!isTyping) return;
      i += 1;
      txtEl.textContent = fullText.slice(0, i);
      if (i % 4 === 1) SFX.play('blip');

      if (i < fullText.length) {
        const ch = fullText[i - 1];
        const delay = /[.!?…]/.test(ch) ? 90 : /[,;:—-]/.test(ch) ? 52 : 23;
        typeTimer = setTimeout(step, delay);
      } else {
        isTyping = false;
        typeTimer = null;
        revealChoicesIfAny();
      }
    }

    typeTimer = setTimeout(step, 23);
  }

  function placeCast(matX, bobX, patX) {
    $('#matG').style.transform = `translate(${matX}px,840px)`;
    $('#bobG').style.transform = `translate(${bobX}px,840px)`;
    $('#patG').style.transform = `translate(${patX}px,840px)`;
  }

  function runDialogue(lines, doneCb) {
    stopTyping();
    dlgQueue = lines.slice();
    onDlgFinish = doneCb || null;
    waitingChoice = false;
    currentLineData = null;
    $('#choices').hidden = true;
    $('#dlg').hidden = false;
    nextLine();
  }

  function nextLine() {
    if (isTyping && currentLineData) {
      stopTyping();
      $('#txt').textContent = currentLineData.text || '';
      revealChoicesIfAny();
      return;
    }
    if (waitingChoice) return;
    if (!dlgQueue.length) {
      stopTyping();
      currentLineData = null;
      $('#dlg').hidden = true;
      setMatyaEmotion(null);
      const cb = onDlgFinish;
      onDlgFinish = null;
      if (cb) cb();
      return;
    }
    const line = dlgQueue.shift();
    currentLineData = line;
    const dlg = $('#dlg');
    dlg.className = line.who === 'Матя' ? 'matya' : line.who === 'Патрик' ? 'pat' : '';
    $('#who').textContent = line.who;
    $('#choices').hidden = true;
    $('#nx').hidden = false;

    if (line.who === 'Матя') {
      setMatyaEmotion(line.emotion || 'Любопытство');
    } else {
      setMatyaEmotion(null);
    }

    animateText(line.text || '');
  }

  $('#dlg').addEventListener('click', nextLine);

  /* ---------- Прогресс главы 12 (тот же ключ, что и у завершённой главы: ch12_progress) ---------- */
  const SAVE_KEY = 'ch12_progress';
  function loadSaved() { return readJSON(SAVE_KEY, null); }
  function saveStep(step) {
    const cur = loadSaved();
    if (cur && cur.completed) return; // завершённую главу не затираем
    writeJSON(SAVE_KEY, { chapter: 12, title: 'Музей забытых воспоминаний', completed: false, step, timestamp: Date.now() });
  }

  /* ---------- Адаптация камеры под вертикальные экраны ---------- */
  function fit() {
    const por = window.innerHeight > window.innerWidth;
    document.querySelectorAll('.panel svg, #cast').forEach((s) => {
      s.setAttribute('viewBox', por ? '400 0 800 900' : '0 0 1600 900');
      s.setAttribute('preserveAspectRatio', por ? 'xMidYMax meet' : 'xMidYMid slice');
    });
  }
  const camTo = (i) => { $('#world').style.transform = `translateX(${-i * 50}%)`; };
  function fadeThen(fn, wait = 700) {
    const bo = $('#blackout');
    bo.classList.add('on');
    setTimeout(() => { fn(); setTimeout(() => bo.classList.remove('on'), 200); }, wait);
  }

  /* ---------- Иллюстрации: «фотография праздничной площади» (общий рисунок для пазла) ---------- */
  const PHOTO_ART = `
    <rect width="600" height="600" fill="#2a2f86"/>
    <rect y="260" width="600" height="340" fill="#3a4fb0"/>
    <circle cx="520" cy="70" r="40" fill="#fff6c8"/><circle cx="520" cy="70" r="70" fill="#fff6c8" opacity=".25"/>
    <g fill="#fff"><circle cx="40" cy="40" r="3"/><circle cx="120" cy="90" r="2.5"/><circle cx="210" cy="30" r="3"/><circle cx="390" cy="60" r="2.5"/><circle cx="450" cy="120" r="3"/><circle cx="70" cy="150" r="2"/></g>
    <g fill="#ffd966"><path d="M460 190q10-25 22-6v30a8 8 0 1 1-4-7v-18l-8 3v28a8 8 0 1 1-4-7z" transform="translate(40 -40) scale(.9)"/></g>
    <rect x="20" y="170" width="110" height="260" rx="10" fill="#6a4bd0"/><rect x="40" y="200" width="24" height="30" fill="#ffd98a"/><rect x="80" y="200" width="24" height="30" fill="#ffd98a"/><rect x="40" y="260" width="24" height="30" fill="#ffd98a"/><rect x="80" y="260" width="24" height="30" fill="#ffd98a"/><rect x="40" y="320" width="24" height="30" fill="#8ceeff"/>
    <rect x="470" y="190" width="120" height="240" rx="10" fill="#d0577f"/><rect x="490" y="220" width="26" height="30" fill="#ffd98a"/><rect x="540" y="220" width="26" height="30" fill="#ffd98a"/><rect x="490" y="290" width="26" height="30" fill="#8ceeff"/><rect x="540" y="290" width="26" height="30" fill="#ffd98a"/><rect x="490" y="350" width="26" height="30" fill="#ffd98a"/>
    <rect x="160" y="250" width="70" height="180" rx="8" fill="#38a889"/><rect x="370" y="260" width="80" height="170" rx="8" fill="#e8a13a"/>
    <path d="M0 150Q150 220 300 160T600 150" stroke="#ffd966" stroke-width="5" fill="none"/>
    <g><circle cx="60" cy="178" r="9" fill="#ff5470"/><circle cx="150" cy="200" r="9" fill="#ffe14d"/><circle cx="230" cy="190" r="9" fill="#5cc8ff"/><circle cx="370" cy="188" r="9" fill="#3ddc84"/><circle cx="450" cy="196" r="9" fill="#ff9a3c"/><circle cx="545" cy="172" r="9" fill="#b36bff"/></g>
    <polygon points="300,70 238,200 362,200" fill="#2e9b56"/><polygon points="300,130 220,280 380,280" fill="#26904f"/><polygon points="300,200 200,380 400,380" fill="#1f7a43"/><rect x="286" y="380" width="28" height="40" fill="#6b4019"/>
    <polygon points="300,36 310,60 336,60 315,75 323,100 300,85 277,100 285,75 264,60 290,60" fill="#ffd93b"/>
    <g><circle cx="280" cy="140" r="8" fill="#ff5470"/><circle cx="325" cy="190" r="8" fill="#ffe14d"/><circle cx="262" cy="250" r="8" fill="#5cc8ff"/><circle cx="342" cy="300" r="8" fill="#ff9a3c"/><circle cx="245" cy="340" r="8" fill="#b36bff"/><circle cx="352" cy="360" r="8" fill="#ff5470"/></g>
    <path d="M0 430Q150 400 300 430T600 420V600H0Z" fill="#f4f8ff"/><path d="M180 600Q300 470 420 600Z" fill="#dbe6f6"/>
    <rect x="240" y="440" width="56" height="44" rx="5" fill="#e5484d"/><rect x="263" y="440" width="9" height="44" fill="#ffe14d"/>
    <rect x="310" y="450" width="48" height="38" rx="5" fill="#3b82f6"/><rect x="330" y="450" width="8" height="38" fill="#fff"/>
    <g transform="translate(90 500)"><path d="M-30 0L-56 -18V18Z" fill="#f08fb0"/><ellipse rx="34" ry="24" fill="#f08fb0"/><circle cx="16" cy="-6" r="8" fill="#fff"/><circle cx="19" cy="-6" r="3.5" fill="#111"/><polygon points="0,-22 -10,-42 12,-42" fill="#e5484d"/></g>
    <g transform="translate(520 515)"><path d="M-30 0L-56 -18V18Z" fill="#8d7cd6"/><ellipse rx="34" ry="24" fill="#8d7cd6"/><circle cx="16" cy="-6" r="8" fill="#fff"/><circle cx="19" cy="-6" r="3.5" fill="#111"/><polygon points="0,-22 -10,-42 12,-42" fill="#ffd93b"/></g>
    <g transform="translate(170 560) scale(.8)"><path d="M-30 0L-56 -18V18Z" fill="#ffb347"/><ellipse rx="34" ry="24" fill="#ffb347"/><circle cx="16" cy="-6" r="8" fill="#fff"/><circle cx="19" cy="-6" r="3.5" fill="#111"/></g>
    <g fill="#fff" opacity=".85"><circle cx="100" cy="300" r="4"/><circle cx="420" cy="230" r="4"/><circle cx="560" cy="400" r="4"/><circle cx="30" cy="470" r="4"/><circle cx="410" cy="540" r="4"/></g>`;

  /* ---------- Иконки экспонатов (достаточно крупные, 64×64) ---------- */
  const ICON = {
    lamp: `<svg viewBox="0 0 64 64" width="58" height="58"><rect x="22" y="6" width="20" height="6" rx="3" fill="#777"/><path d="M24 12h16l6 10v22H18V22z" fill="#2e3a6e" stroke="#ffd966" stroke-width="3"/><rect x="24" y="24" width="16" height="18" rx="3" fill="#ffe08a"/><rect x="16" y="44" width="32" height="8" rx="3" fill="#777"/></svg>`,
    star: `<svg viewBox="0 0 64 64" width="58" height="58"><polygon points="32,5 40,24 60,25 44,38 50,58 32,46 14,58 20,38 4,25 24,24" fill="#ffd93b" stroke="#c9a000" stroke-width="3"/></svg>`,
    photo: `<svg viewBox="0 0 64 64" width="58" height="58"><rect x="6" y="10" width="52" height="44" rx="4" fill="#f5e9c8" stroke="#8a5a2b" stroke-width="4"/><rect x="12" y="16" width="40" height="32" fill="#3a4fb0"/><polygon points="32,20 22,40 42,40" fill="#2e9b56"/><rect x="12" y="40" width="40" height="8" fill="#f4f8ff"/></svg>`,
    clock: `<svg viewBox="0 0 64 64" width="58" height="58"><circle cx="32" cy="32" r="25" fill="#fff6d6" stroke="#b8860b" stroke-width="5"/><path d="M32 32V16M32 32L44 38" stroke="#333" stroke-width="4" stroke-linecap="round"/><circle cx="32" cy="32" r="3" fill="#e5484d"/></svg>`,
    sym: `<svg viewBox="0 0 64 64" width="58" height="58"><circle cx="32" cy="32" r="24" fill="none" stroke="#ffd966" stroke-width="5"/><path d="M32 16L46 40H18Z" fill="none" stroke="#ffd966" stroke-width="4" stroke-linejoin="round"/><circle cx="32" cy="32" r="4" fill="#ffd966"/></svg>`,
    frame: `<svg viewBox="0 0 64 64" width="58" height="58"><rect x="6" y="8" width="52" height="48" rx="3" fill="#2a2352" stroke="#d9a63a" stroke-width="6"/><rect x="14" y="16" width="36" height="32" fill="#16193d" stroke="#8a6a1f" stroke-width="2"/></svg>`
  };

  /* ---------- Иллюстрации к воспоминаниям (160×120) ---------- */
  const PIC = {
    sq: `<svg viewBox="0 0 160 120"><rect width="160" height="120" fill="#2a2f86"/><rect y="80" width="160" height="40" fill="#f4f8ff"/><rect x="8" y="40" width="30" height="46" fill="#d0577f"/><rect x="122" y="36" width="30" height="50" fill="#6a4bd0"/><polygon points="80,16 58,56 102,56" fill="#2e9b56"/><polygon points="80,36 52,76 108,76" fill="#26904f"/><polygon points="80,8 83,16 91,16 85,21 87,29 80,24 73,29 75,21 69,16 77,16" fill="#ffd93b"/><path d="M0 30Q80 60 160 30" stroke="#ffd966" stroke-width="3" fill="none"/><circle cx="30" cy="44" r="4" fill="#ff5470"/><circle cx="80" cy="50" r="4" fill="#ffe14d"/><circle cx="130" cy="44" r="4" fill="#5cc8ff"/></svg>`,
    music: `<svg viewBox="0 0 160 120"><rect width="160" height="120" fill="#4a2f9a"/><circle cx="130" cy="30" r="26" fill="#6b5bd6" opacity=".6"/><g fill="#ffd966"><ellipse cx="52" cy="84" rx="14" ry="10"/><rect x="62" y="30" width="5" height="54"/><path d="M62 30q22 4 24 22"/><ellipse cx="102" cy="76" rx="12" ry="9"/><rect x="111" y="28" width="5" height="48"/></g><path d="M20 20q-10 10 0 20M30 14q-16 16 0 32" stroke="#8ceeff" stroke-width="3" fill="none" stroke-linecap="round"/><g fill="#fff"><circle cx="20" cy="100" r="3"/><circle cx="140" cy="96" r="3"/></g></svg>`,
    gift: `<svg viewBox="0 0 160 120"><rect width="160" height="120" fill="#243a86"/><rect y="92" width="160" height="28" fill="#f4f8ff"/><polygon points="40,12 6,86 74,86" fill="#2e9b56"/><polygon points="40,40 0,100 80,100" fill="#26904f"/><rect x="88" y="62" width="58" height="42" rx="5" fill="#e5484d"/><rect x="113" y="62" width="9" height="42" fill="#ffe14d"/><path d="M117 62q-20-22-8 0M117 62q20-22 8 0" stroke="#ffe14d" stroke-width="5" fill="none"/><circle cx="40" cy="30" r="4" fill="#ffe14d"/><circle cx="30" cy="62" r="4" fill="#ff5470"/></svg>`,
    vit: `<svg viewBox="0 0 160 120"><rect width="160" height="120" fill="#35308a"/><rect x="40" y="20" width="80" height="80" rx="6" fill="#8ceeff" opacity=".22" stroke="#8ceeff" stroke-width="4"/><rect x="34" y="100" width="92" height="10" rx="3" fill="#8a5a2b"/><path d="M34 22Q80 46 126 22" stroke="#ffd966" stroke-width="4" fill="none"/><circle cx="58" cy="36" r="4" fill="#ff5470"/><circle cx="80" cy="42" r="4" fill="#ffe14d"/><circle cx="102" cy="36" r="4" fill="#5cc8ff"/><g fill="#fff" opacity=".7"><circle cx="60" cy="70" r="2"/><circle cx="100" cy="62" r="2"/><circle cx="82" cy="84" r="2"/></g></svg>`
  };

  /* ---------- Сцены музея ---------- */
  const motes = (n, seed) => {
    let s = seed, h = '';
    const r = () => (s = s * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) h += `<circle class="mote" cx="${60 + r() * 1480}" cy="${120 + r() * 660}" r="${1.6 + r() * 2.6}" fill="#fff0b8" style="animation-delay:-${(r() * 8).toFixed(1)}s"/>`;
    return h;
  };
  const bulbs = (arr) => arr.map(([x, y, c], i) => `<circle class="tw${i % 3}" cx="${x}" cy="${y}" r="8" fill="${c}"/>`).join('');

  function renderMuseum() {
    $('#photoArtG').innerHTML = PHOTO_ART;
    $('#sceneSvgA').innerHTML = `
      <rect width="1600" height="900" fill="url(#muSky)"/>
      <circle cx="1290" cy="170" r="190" fill="url(#muGlow)"/><circle cx="1290" cy="170" r="54" fill="#fff6c8"/>
      <g fill="#fff">${[[120, 90], [260, 160], [420, 70], [610, 130], [900, 70], [1040, 150], [1500, 90], [70, 260], [1450, 300]].map(([x, y], i) => `<circle class="tw${i % 3}" cx="${x}" cy="${y}" r="3"/>`).join('')}</g>
      <path d="M0 620V540h90v-60h110v70h130v-90h120v80h110V620zM1050 620v-70h120v-110h110v100h120v-60h130v140z" fill="#1d2766"/>
      <!-- здание музея -->
      <polygon points="390,340 800,170 1210,340" fill="#4a58a8" stroke="#ffd966" stroke-width="6" stroke-linejoin="round"/>
      <g transform="translate(800 280)"><circle r="42" fill="#2a2f86" stroke="#ffd966" stroke-width="5"/><path d="M0 0V-26M0 0L18 10" stroke="#ffd966" stroke-width="5" stroke-linecap="round"/></g>
      <rect x="430" y="340" width="740" height="400" fill="#3b4690" stroke="#ffd966" stroke-width="6"/>
      ${[450, 1126].map((x) => `<rect x="${x}" y="350" width="26" height="380" fill="#5b69c4"/>`).join('')}
      <rect x="560" y="352" width="480" height="62" rx="10" fill="#1e2766" stroke="#ffd966" stroke-width="4"/>
      <text x="800" y="394" text-anchor="middle" font-family="Nunito" font-weight="900" font-size="32" fill="#ffd966">МУЗЕЙ БИКИНИ БОТТОМ</text>
      ${[[500, 470], [1000, 470]].map(([x, y]) => `<g><rect x="${x}" y="${y}" width="100" height="120" rx="8" fill="#ffd98a" opacity=".78"/><path d="M${x + 50} ${y}V${y + 120}M${x} ${y + 60}H${x + 100}" stroke="#3b4690" stroke-width="6"/></g>`).join('')}
      <circle cx="800" cy="600" r="150" fill="url(#muGlow)"/>
      <path d="M725 740V580Q800 490 875 580V740Z" fill="#1a1f4d" stroke="#ffd966" stroke-width="5"/>
      <path d="M740 740V590Q800 520 860 590V740Z" fill="#ffcf70" opacity=".4"/>
      <circle cx="800" cy="545" r="28" fill="none" stroke="#2e9b56" stroke-width="9"/><polygon points="785,568 800,556 815,568 810,584 790,584" fill="#e5484d"/>
      <rect x="690" y="740" width="220" height="22" fill="#5b69c4"/><rect x="660" y="762" width="280" height="22" fill="#4a58a8"/>
      <path d="M430 360Q800 470 1170 360" stroke="#2a6b3a" stroke-width="5" fill="none"/>
      ${bulbs([[520, 392, '#ff5470'], [620, 418, '#ffe14d'], [720, 436, '#5cc8ff'], [800, 440, '#3ddc84'], [880, 436, '#ff9a3c'], [980, 418, '#b36bff'], [1080, 392, '#ff5470']])}
      <g class="lamp"><rect x="316" y="500" width="8" height="260" fill="#9db8e8"/><circle cx="320" cy="490" r="26" fill="#ffd966"/><circle cx="320" cy="490" r="80" fill="url(#muGlow)"/></g>
      <g class="lamp"><rect x="1276" y="500" width="8" height="260" fill="#9db8e8"/><circle cx="1280" cy="490" r="26" fill="#8ceeff"/><circle cx="1280" cy="490" r="80" fill="url(#muGlow)"/></g>
      <path d="M0 780Q400 740 800 780T1600 770V900H0Z" fill="#d8e6f8"/><path d="M0 800Q300 770 560 800T1100 800T1600 790V900H0Z" fill="#fbfeff"/>
      <polygon points="700,790 900,790 1000,900 600,900" fill="#b9c8e6"/>
      ${motes(18, 5)}`;

    $('#sceneSvgB').innerHTML = `
      <rect width="1600" height="900" fill="url(#muWall)"/>
      <rect y="560" width="1600" height="340" fill="url(#muFloor)"/>
      <g stroke="#4a3f8c" stroke-width="3" opacity=".7"><path d="M0 640H1600M0 730H1600M0 840H1600M300 560L100 900M700 560L600 900M1100 560L1200 900M1500 560L1700 900"/></g>
      <rect y="540" width="1600" height="26" fill="#d9a63a"/>
      <!-- лунный свет и лучи -->
      <polygon points="380,0 520,0 760,560 480,560" fill="#fff0b8" opacity=".13"/><polygon points="1080,0 1220,0 1160,560 900,560" fill="#8ceeff" opacity=".12"/>
      <!-- люстра -->
      <g transform="translate(800 40)"><path d="M0 0V50" stroke="#d9a63a" stroke-width="5"/><ellipse cy="64" rx="120" ry="16" fill="#d9a63a"/>${[-100, -50, 0, 50, 100].map((x) => `<g><rect x="${x - 4}" y="40" width="8" height="24" fill="#fff6d6"/><circle class="tw1" cx="${x}" cy="34" r="8" fill="#ffd966"/></g>`).join('')}<circle cy="60" r="150" fill="url(#muGlow)" opacity=".6"/></g>
      <!-- часы на стене -->
      <g transform="translate(800 190)"><circle r="56" fill="#fff6d6" stroke="#b8860b" stroke-width="8"/><path d="M0 0V-34M0 0L26 14" stroke="#333" stroke-width="6" stroke-linecap="round"/><circle r="5" fill="#e5484d"/></g>
      <!-- рамки на стене: фотографии и пустые -->
      ${[[200, 170, 0], [330, 150, 1], [1250, 160, 0], [1390, 190, 2]].map(([x, y, k]) => `<g transform="translate(${x} ${y})"><rect x="-52" y="-44" width="104" height="88" rx="4" fill="#d9a63a"/><rect x="-42" y="-34" width="84" height="68" fill="${k === 1 || k === 2 ? '#16193d' : '#3a4fb0'}"/>${k === 0 ? '<polygon points="0,-26 -20,16 20,16" fill="#2e9b56"/><rect x="-42" y="16" width="84" height="18" fill="#f4f8ff"/>' : ''}${k === 1 ? '<path d="M-20 -14L20 14M20 -14L-20 14" stroke="#33407e" stroke-width="3"/>' : ''}</g>`).join('')}
      <path d="M0 80Q200 150 400 90T800 100T1200 90T1600 80" stroke="#2a6b3a" stroke-width="5" fill="none"/>
      ${bulbs([[120, 118, '#ff5470'], [300, 128, '#ffe14d'], [520, 118, '#5cc8ff'], [1060, 118, '#3ddc84'], [1300, 124, '#ff9a3c'], [1480, 108, '#b36bff']])}
      <!-- левая витрина: фонарь -->
      <g transform="translate(230 560)"><rect x="-110" y="-190" width="220" height="190" rx="8" fill="#8ceeff" opacity=".16" stroke="#8ceeff" stroke-width="5"/><rect x="-120" y="0" width="240" height="64" rx="6" fill="#5a3f1c" stroke="#d9a63a" stroke-width="4"/><g transform="translate(0 -70) scale(1.8)"><rect x="-10" y="-34" width="20" height="6" rx="3" fill="#777"/><path d="M-8 -28h16l6 10v22h-28v-22z" fill="#2e3a6e" stroke="#ffd966" stroke-width="2"/><rect x="-8" y="-16" width="16" height="16" rx="3" fill="#ffe08a"/></g><circle cy="-80" r="90" fill="url(#muGlow)" opacity=".5"/></g>
      <!-- правая витрина: звезда -->
      <g transform="translate(1370 560)"><rect x="-110" y="-190" width="220" height="190" rx="8" fill="#8ceeff" opacity=".16" stroke="#8ceeff" stroke-width="5"/><rect x="-120" y="0" width="240" height="64" rx="6" fill="#5a3f1c" stroke="#d9a63a" stroke-width="4"/><polygon transform="translate(0 -80) scale(1.5)" points="0,-30 9,-10 30,-9 13,5 19,27 0,15 -19,27 -13,5 -30,-9 -9,-10" fill="#ffd93b" stroke="#c9a000" stroke-width="3"/><circle cy="-80" r="90" fill="url(#muGlow)" opacity=".5"/></g>
      <!-- стойка смотрителя -->
      <g transform="translate(1030 600)"><rect x="-90" y="-10" width="190" height="130" rx="8" fill="#5a3f1c" stroke="#d9a63a" stroke-width="4"/><rect x="-100" y="-26" width="210" height="22" rx="6" fill="#7a5624"/><rect x="-40" y="-56" width="10" height="30" fill="#777"/><circle cx="-35" cy="-62" r="14" fill="#ffd966"/><circle cx="-35" cy="-62" r="46" fill="url(#muGlow)" opacity=".7"/><path d="M40 -26q12-24 24 0z" fill="#d9a63a"/></g>
      <!-- большая центральная витрина -->
      <g id="vit" transform="translate(800 0)">
        <ellipse cx="0" cy="690" rx="190" ry="26" fill="#000" opacity=".25"/>
        <rect x="-150" y="610" width="300" height="80" rx="8" fill="#5a3f1c" stroke="#d9a63a" stroke-width="5"/>
        <rect id="vitGlass" x="-140" y="320" width="280" height="290" rx="10" fill="#8ceeff" opacity=".14" stroke="#8ceeff" stroke-width="6"/>
        <rect x="-150" y="306" width="300" height="20" rx="8" fill="#d9a63a"/>
        <circle id="vitGlow" cx="0" cy="470" r="190" fill="url(#muGlow)" opacity="0"/>
        <g id="keyG" opacity="0" transform="translate(0 0)">
          <circle cx="0" cy="440" r="70" fill="url(#muGlow)"/>
          <g transform="translate(0 470) scale(2.1)"><circle cx="-16" cy="0" r="13" fill="none" stroke="#ffd93b" stroke-width="7"/><path d="M-3 0H28M20 0V12M28 0V9" stroke="#ffd93b" stroke-width="7" stroke-linecap="round"/><circle cx="-16" cy="0" r="4" fill="#ffd93b"/></g>
        </g>
      </g>
      ${motes(30, 11)}`;
  }

  /* ---------- Общие помощники для заданий ---------- */
  function attachDrag(el, { onTap, onDrop, sel }) {
    let sx = 0, sy = 0, drag = false, ghost = null, active = false, pid = null;
    const clean = () => { if (ghost) { ghost.remove(); ghost = null; } };
    el.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      active = true; drag = false; sx = e.clientX; sy = e.clientY; pid = e.pointerId;
      try { el.setPointerCapture(pid); } catch {}
    });
    el.addEventListener('pointermove', (e) => {
      if (!active) return;
      if (!drag && Math.hypot(e.clientX - sx, e.clientY - sy) > 10) {
        drag = true;
        ghost = el.cloneNode(true);
        ghost.classList.add('ghost');
        ghost.style.cssText = `position:fixed;left:0;top:0;width:${el.offsetWidth}px;pointer-events:none;z-index:60;opacity:.92;margin:0`;
        document.body.appendChild(ghost);
      }
      if (drag && ghost) ghost.style.transform = `translate(${e.clientX - el.offsetWidth / 2}px,${e.clientY - el.offsetHeight / 2}px)`;
    });
    el.addEventListener('pointerup', (e) => {
      if (!active) return;
      active = false;
      try { el.releasePointerCapture(pid); } catch {}
      if (drag) {
        clean(); drag = false;
        const t = document.elementFromPoint(e.clientX, e.clientY);
        const tg = t && t.closest(sel);
        if (tg) onDrop(tg);
      } else {
        onTap();
      }
    });
    el.addEventListener('pointercancel', () => { active = false; drag = false; clean(); });
    el.addEventListener('click', (e) => { if (e.detail === 0) onTap(); }); // клавиатура
  }
  function shakeEl(el) { if (!el) return; el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }
  function hideTray() { const t = $('#tray'); t.hidden = true; t.innerHTML = ''; }

  /* ---------- СЦЕНА 1: старый музей снаружи ---------- */
  function startIntroMuseum() {
    $('#world').style.visibility = 'visible';
    $('#cast').style.visibility = 'visible';
    $('#hud').hidden = false;
    $('#hudTask').textContent = 'Старый музей Бикини Боттом';
    camTo(0);
    placeCast(450, 640, 1130);
    runDialogue([
      { who: 'Матя', emotion: 'Любопытство', text: 'Золотая карточка снова светится! На обратной стороне появился адрес — старый музей Бикини Боттом.' },
      { who: 'Губка Боб', text: 'Я даже не знал, что у нас есть такой музей!' },
      { who: 'Матя', emotion: 'Растерянность', text: 'Странно. Почему его адрес появился только сейчас?' },
      { who: 'Патрик', text: 'А там есть экспонаты, которые можно съесть?' },
      { who: 'Матя', emotion: 'Серьёзность', text: 'Патрик, пожалуйста…' },
      {
        who: 'Губка Боб',
        text: 'Запись №012 велела найти то, чего не хватает воспоминанию. Значит, нам внутрь! Как войдём?',
        choices: [
          { label: '«Тихо и осторожно»', reply: { who: 'Матя', emotion: 'Уверенность', text: 'Тогда держимся вместе и ничего не трогаем без спроса.' } },
          { label: '«Смело, через главную дверь»', reply: { who: 'Матя', emotion: 'Уверенность', text: 'Дверь светится тёплым светом — похоже, нас ждали.' } }
        ]
      },
      { who: 'Патрик', text: 'Я первый! Ой… то есть вы первые.' }
    ], () => {
      SFX.play('ok');
      fadeThen(() => { camTo(1); placeCast(470, 610, 1130); startHallIntro(); });
    });
  }

  function startHallIntro() {
    $('#hudTask').textContent = 'Музейный зал';
    runDialogue([
      { who: 'Губка Боб', text: 'Вот это да! Витрины, старые фотографии, даже настоящие часы!' },
      { who: 'Матя', emotion: 'Удивление', text: 'А посреди зала — большая пустая витрина. Она будто ждёт, чтобы её наполнили.' },
      { who: 'Патрик', text: 'Может, в неё кладут обед?' },
      { who: 'Матя', emotion: 'Уверенность', text: 'Сначала наведём порядок: экспонаты перепутались, их нужно разложить по категориям.' }
    ], () => startTask1());
  }

  /* ---------- ЗАДАНИЕ №1: «Экспонаты перепутались» ---------- */
  const ITEMS1 = [
    { id: 'lamp', name: 'Старый фонарь', cat: 'hist', why: 'Фонарь освещал улицы Бикини Боттом давным-давно — это история города.' },
    { id: 'star', name: 'Новогодняя звезда', cat: 'ny', why: 'Звезду вешают на ёлку — это новогодний праздник.' },
    { id: 'photo', name: 'Фотография площади', cat: 'hist', why: 'Старый снимок площади хранит историю города.' },
    { id: 'clock', name: 'Часы', cat: 'ny', why: 'Часы отсчитывают время до Нового года — это праздничный предмет.' },
    { id: 'sym', name: 'Золотой символ', cat: 'unk', why: 'Про этот символ никто ничего не знает — он неизвестный.' },
    { id: 'frame', name: 'Пустая рамка', cat: 'unk', why: 'Пустая рамка — загадка: что в ней было? Это неизвестный предмет.' }
  ];
  const CATS1 = [{ id: 'hist', name: 'История города' }, { id: 'ny', name: 'Новогодние праздники' }, { id: 'unk', name: 'Неизвестные предметы' }];

  function startTask1() {
    $('#hudTask').textContent = 'Задание 1/3: Экспонаты перепутались';
    const placed = {};
    let sel = null;
    const tray = $('#tray');
    tray.hidden = false;
    tray.innerHTML = `
      <div class="tt">Экспонаты перепутались</div>
      <div class="tsub">Нажми на предмет, потом на категорию — или перетащи предмет в нужную категорию.</div>
      <div class="ex-items" id="exItems"></div>
      <div class="ex-cats" id="exCats"></div>
      <div class="hint" id="exMsg" hidden></div>
      <div class="sw-actions">
        <button type="button" class="mini-btn" id="bExHint">Подсказка</button>
        <button type="button" class="mini-btn" id="bExReset">Повторить попытку</button>
      </div>
      <div class="pr" id="exStatus"></div>`;
    const msg = (t) => { const m = $('#exMsg'); m.textContent = t; m.hidden = !t; };

    function render() {
      const left = ITEMS1.filter((i) => !placed[i.id]);
      const itemsBox = $('#exItems');
      itemsBox.innerHTML = '';
      left.forEach((item) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'ex-item' + (sel === item.id ? ' sel' : '');
        b.innerHTML = `${ICON[item.id]}<span>${item.name}</span>`;
        attachDrag(b, {
          sel: '.ex-cat',
          onTap: () => { sel = item.id; SFX.play('click'); msg(''); render(); },
          onDrop: (catEl) => tryPlace(item.id, catEl.dataset.cat)
        });
        itemsBox.appendChild(b);
      });
      const catsBox = $('#exCats');
      catsBox.innerHTML = '';
      CATS1.forEach((cat) => {
        const d = document.createElement('button');
        d.type = 'button';
        d.className = 'ex-cat';
        d.dataset.cat = cat.id;
        const chips = ITEMS1.filter((i) => placed[i.id] === cat.id).map((i) => `<span class="chip">${ICON[i.id].replace(/width="58" height="58"/, 'width="30" height="30"')}${i.name} ✓</span>`).join('');
        d.innerHTML = `<b>${cat.name}</b><div class="chips">${chips || '<em>пока пусто</em>'}</div>`;
        d.addEventListener('click', () => {
          if (!sel) { toast('Сначала выбери предмет.'); return; }
          tryPlace(sel, cat.id);
        });
        catsBox.appendChild(d);
      });
      $('#exStatus').textContent = left.length ? `Осталось предметов: ${left.length} из 6.` : 'Все предметы разложены!';
      if (!left.length) finish();
    }

    function tryPlace(id, cat) {
      const item = ITEMS1.find((i) => i.id === id);
      if (!item || placed[id]) return;
      if (item.cat === cat) {
        placed[id] = cat; sel = null; SFX.play('ok');
        msg(`Верно! ${item.name} — на своём месте.`);
        render();
      } else {
        SFX.play('err');
        shakeEl(document.querySelector(`.ex-cat[data-cat="${cat}"]`));
        msg(`Здесь не подходит. ${item.why}`);
      }
    }

    $('#bExHint').addEventListener('click', () => {
      const first = ITEMS1.find((i) => !placed[i.id]);
      if (!first) return;
      const catName = CATS1.find((c) => c.id === first.cat).name;
      msg(`Подсказка: «${first.name}» — в категорию «${catName}». ${first.why}`);
      const el = document.querySelector(`.ex-cat[data-cat="${first.cat}"]`);
      if (el) { el.classList.add('pulse'); setTimeout(() => el.classList.remove('pulse'), 2600); }
      SFX.play('click');
    });
    $('#bExReset').addEventListener('click', () => {
      Object.keys(placed).forEach((k) => delete placed[k]);
      sel = null; msg('Попробуем ещё раз — все предметы снова слева.');
      render();
    });

    let finished = false;
    function finish() {
      if (finished) return;
      finished = true;
      setTimeout(() => {
        hideTray(); saveStep(1); SFX.play('ok');
        runDialogue([
          { who: 'Матя', emotion: 'Уверенность', text: 'Готово! Заметили? Золотой символ и пустая рамка никуда не подошли — они какие-то неизвестные.' },
          { who: 'Патрик', text: 'А мне фонарь понравился. Он тёплый.' },
          { who: 'Губка Боб', text: 'Смотрите, в рамке на стене лежит старая фотография! Только она рассыпалась на девять частей.' },
          { who: 'Матя', emotion: 'Любопытство', text: 'Давайте соберём её. Образец покажут рядом — главное, чтобы все кусочки встали на свои места.' }
        ], () => startTask2());
      }, 900);
    }
    render();
  }

  /* ---------- ЗАДАНИЕ №2: «Собери фотографию» (3×3, все 9 частей видны) ---------- */
  function startTask2() {
    $('#hudTask').textContent = 'Задание 2/3: Собери фотографию';
    const cell = (idx) => `<svg viewBox="${(idx % 3) * 200} ${Math.floor(idx / 3) * 200} 200 200" preserveAspectRatio="none"><use href="#photoArtG"/></svg>`;
    // Стартовая перестановка: фиксированная, гарантированно перемешанная и решаемая обменами
    const START = [4, 8, 2, 6, 0, 7, 1, 5, 3];
    let order = START.slice();
    let sel = null, helpA = -1, helpB = -1, solved = false;
    const tray = $('#tray');
    tray.hidden = false;
    tray.innerHTML = `
      <div class="tt">Собери фотографию</div>
      <div class="tsub">Нажми на один фрагмент, потом на другой — они поменяются местами. Можно и перетаскивать.</div>
      <div class="ph-layout">
        <div class="ph-grid" id="phGrid"></div>
        <div class="ph-side"><div class="ph-prev"><svg viewBox="0 0 600 600"><use href="#photoArtG"/></svg></div><small>Образец</small></div>
      </div>
      <div class="hint" id="phMsg" hidden></div>
      <div class="sw-actions">
        <button type="button" class="mini-btn" id="bPhHint">Подсказка</button>
        <button type="button" class="mini-btn" id="bPhReset">Начать заново</button>
      </div>
      <div class="pr" id="phStatus"></div>`;
    const msg = (t) => { const m = $('#phMsg'); m.textContent = t; m.hidden = !t; };

    function swap(a, b) {
      if (a === b || solved) return;
      [order[a], order[b]] = [order[b], order[a]];
      sel = null; helpA = helpB = -1; SFX.play('click'); msg('');
      render();
    }
    function render() {
      const grid = $('#phGrid');
      grid.innerHTML = '';
      let ok = 0;
      order.forEach((piece, pos) => {
        const good = piece === pos;
        if (good) ok += 1;
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'ph-cell' + (sel === pos ? ' sel' : '') + (good ? ' good' : '') + (pos === helpA || pos === helpB ? ' help' : '');
        b.setAttribute('aria-label', `Фрагмент ${pos + 1}`);
        b.innerHTML = cell(piece);
        if (!solved) {
          attachDrag(b, {
            sel: '.ph-cell',
            onTap: () => { if (sel === null) { sel = pos; SFX.play('click'); render(); } else if (sel === pos) { sel = null; render(); } else swap(sel, pos); },
            onDrop: (el) => swap(pos, [...grid.children].indexOf(el))
          });
        }
        grid.appendChild(b);
      });
      $('#phStatus').textContent = solved ? 'Фотография собрана!' : `На своих местах: ${ok} из 9.`;
      if (ok === 9 && !solved) { solved = true; render(); onSolved(); }
    }
    $('#bPhHint').addEventListener('click', () => {
      if (solved) return;
      const pos = order.findIndex((p, i) => p !== i);
      if (pos < 0) return;
      helpA = pos; helpB = order.indexOf(pos);
      msg(`Подсказка: в выделенной клетке (№${pos + 1}) должен лежать другой фрагмент — он подсвечен рядом. Поменяй их местами.`);
      SFX.play('click'); render();
    });
    $('#bPhReset').addEventListener('click', () => { order = START.slice(); sel = null; helpA = helpB = -1; solved = false; msg('Фрагменты снова перемешаны — попробуем ещё раз!'); render(); });

    function onSolved() {
      SFX.play('ok'); SFX.playHolidayMelody();
      $('#world').classList.add('lit');
      $('#photoGlow').classList.add('on');
      setTimeout(() => {
        $('#photoGlow').classList.remove('on');
        hideTray(); saveStep(2);
        runDialogue([
          { who: 'Губка Боб', text: 'Это праздничная площадь! Огни, гирлянды, жители... Всё сияет!' },
          { who: 'Матя', emotion: 'Удивление', text: 'Смотрите, фотография светится. Как будто воспоминание дышит.' },
          { who: 'Патрик', text: 'А снежинки с неё можно есть?' },
          { who: 'Матя', emotion: 'Любопытство', text: 'Остались четыре воспоминания — к каждому нужно найти свою картинку.' }
        ], () => startTask3());
      }, 3200);
    }
    render();
  }

  /* ---------- ЗАДАНИЕ №3: «Чья это память?» ---------- */
  const MEMS = [
    { id: 'sq', title: 'Украшенная городская площадь', note: 'Гирлянды, ёлка и тёплые огни' },
    { id: 'music', title: 'Праздничная музыка', note: 'Мелодия, от которой хочется танцевать' },
    { id: 'gift', title: 'Подарок под ёлкой', note: 'Коробка с бантом ждёт утра' },
    { id: 'vit', title: 'Пустая праздничная витрина', note: 'Стекло есть, а праздника внутри нет' }
  ];
  const PIC_ORDER = ['gift', 'sq', 'vit', 'music'];

  function startTask3() {
    $('#hudTask').textContent = 'Задание 3/3: Чья это память?';
    const matched = {};
    let sel = null;
    const tray = $('#tray');
    tray.hidden = false;
    tray.innerHTML = `
      <div class="tt">Чья это память?</div>
      <div class="tsub">Нажми на карточку воспоминания, затем на подходящую иллюстрацию.</div>
      <div class="mem-layout"><div class="mem-col" id="memCards"></div><div class="mem-pics" id="memPics"></div></div>
      <div class="hint" id="memMsg" hidden></div>
      <div class="sw-actions">
        <button type="button" class="mini-btn" id="bMemHint">Подсказка</button>
        <button type="button" class="mini-btn" id="bMemReset">Начать заново</button>
      </div>
      <div class="pr" id="memStatus"></div>`;
    const msg = (t) => { const m = $('#memMsg'); m.textContent = t; m.hidden = !t; };

    function render() {
      const cards = $('#memCards'); cards.innerHTML = '';
      MEMS.forEach((m, i) => {
        const done = Boolean(matched[m.id]);
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'mem-card' + (sel === m.id ? ' sel' : '') + (done ? ' done' : '');
        b.disabled = done;
        b.innerHTML = `<b>${i + 1}. ${m.title}</b><span>${m.note}</span>${done ? '<i>✓</i>' : ''}`;
        b.addEventListener('click', () => { sel = m.id; SFX.play('click'); msg(''); render(); });
        cards.appendChild(b);
      });
      const pics = $('#memPics'); pics.innerHTML = '';
      PIC_ORDER.forEach((pid) => {
        const done = Object.values(matched).includes(pid);
        const owner = MEMS.find((m) => matched[m.id] === pid);
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'mem-pic' + (done ? ' done' : '');
        b.dataset.pic = pid;
        b.disabled = done;
        b.innerHTML = `${PIC[pid]}${done ? `<em>${MEMS.indexOf(owner) + 1} ✓</em>` : ''}`;
        b.addEventListener('click', () => {
          if (!sel) { toast('Сначала выбери карточку воспоминания.'); return; }
          if (sel === pid) {
            matched[sel] = pid; SFX.play('ok'); msg('Верно! Воспоминание нашло свою картинку.'); sel = null; render();
          } else {
            SFX.play('err'); shakeEl(b);
            const m = MEMS.find((x) => x.id === sel);
            msg(`Не совпало. Подумай: «${m.title}» — ${m.note.toLowerCase()}. Какая картинка об этом?`);
          }
        });
        pics.appendChild(b);
      });
      const n = Object.keys(matched).length;
      $('#memStatus').textContent = n === 4 ? 'Все воспоминания сопоставлены!' : `Сопоставлено: ${n} из 4.`;
      if (n === 4) finish();
    }
    $('#bMemHint').addEventListener('click', () => {
      const m = sel ? MEMS.find((x) => x.id === sel) : MEMS.find((x) => !matched[x.id]);
      if (!m || matched[m.id]) return;
      sel = m.id; render();
      const el = document.querySelector(`.mem-pic[data-pic="${m.id}"]`);
      if (el) { el.classList.add('pulse'); setTimeout(() => el.classList.remove('pulse'), 2600); }
      msg(`Подсказка: для «${m.title}» подходит подсвеченная картинка.`);
      SFX.play('click');
    });
    $('#bMemReset').addEventListener('click', () => { Object.keys(matched).forEach((k) => delete matched[k]); sel = null; msg('Начинаем сопоставление заново.'); render(); });

    let finished = false;
    function finish() {
      if (finished) return;
      finished = true;
      setTimeout(() => {
        hideTray(); saveStep(3); SFX.play('ok');
        runDialogue([
          { who: 'Матя', emotion: 'Серьёзность', text: 'Площадь, музыка, подарок... и пустая витрина. Всё ведёт к той самой большой витрине в центре зала.' },
          { who: 'Губка Боб', text: 'Вернёмся к ней!' }
        ], () => startPlotTwist());
      }, 900);
    }
    render();
  }

  /* ---------- Главный сюжетный поворот и золотой ключ ---------- */
  function startPlotTwist() {
    $('#hudTask').textContent = 'Большая витрина';
    SFX.play('ok');
    $('#sceneSvgB').classList.add('zoomvit');
    $('#vitGlow').setAttribute('opacity', '1');
    $('#vitGlass').classList.add('glowing');
    const lines = $('#glassLines');
    lines.innerHTML = '';
    lines.hidden = false;
    const add = (t, cls, delay) => setTimeout(() => {
      const d = document.createElement('div');
      d.className = 'glass-line ' + (cls || '');
      d.textContent = t;
      lines.appendChild(d);
      SFX.play('ok');
    }, delay);
    add('ЭТО ВОСПОМИНАНИЕ НЕ БЫЛО УДАЛЕНО', '', 1500);
    add('ОНО БЫЛО ЗАБРАНО', 'warn', 4800);

    setTimeout(() => {
      runDialogue([
        { who: 'Матя', emotion: 'Испуг', text: 'То есть кто-то не просто стирает воспоминания… Он забирает их себе?' },
        { who: 'Губка Боб', text: 'Но зачем кому-то понадобилось забирать воспоминания о Новом годе?' },
        { who: 'Патрик', text: 'Может, он коллекционер?' },
        { who: 'Матя', emotion: 'Растерянность', text: 'Это уже начинает звучать правдоподобно…' }
      ], () => startKeyScene());
    }, 7200);
  }

  function startKeyScene() {
    $('#glassLines').hidden = true;
    const key = $('#keyG');
    key.style.transition = 'opacity 1.4s';
    key.setAttribute('opacity', '1');
    key.style.opacity = 1;
    SFX.play('ok'); SFX.playHolidayMelody();
    setTimeout(() => {
      runDialogue([
        { who: 'Губка Боб', text: 'Смотрите! Внутри витрины появился золотой ключ!' },
        { who: 'Матя', emotion: 'Удивление', text: 'Он совсем маленький, но светится ярче всего в зале.' }
      ], () => {
        // Губка Боб забирает ключ
        key.style.transition = 'transform 1.4s ease-in, opacity 1.4s';
        key.style.transform = 'translate(-190px,120px) scale(.55)';
        key.style.opacity = 0;
        SFX.play('click');
        $('#sceneSvgB').classList.remove('zoomvit');
        $('#vitGlow').setAttribute('opacity', '.35');
        setTimeout(() => {
          writeJSON('ch12_key', { found: true, ts: Date.now() });
          try { localStorage.setItem('matya-golden-key', '1'); } catch {}
          runDialogue([
            { who: 'Губка Боб', text: 'Ключ у меня! Только вот какой замок он открывает?' },
            { who: 'Матя', emotion: 'Уверенность', text: 'Кажется, теперь у нас есть хотя бы одна зацепка.' }
          ], () => startCard013());
        }, 1700);
      });
    }, 1800);
  }

  /* ---------- Карточка «ЗАПИСЬ №013» и завершение главы 12 ---------- */
  function startCard013() {
    $('#hudTask').textContent = 'Запись №013';
    const cardModal = $('#cardModal');
    const goldCard = $('#goldCard');
    goldCard.classList.remove('flipped');
    cardModal.hidden = false;
    SFX.play('ok');
    const toggleFlip = () => { goldCard.classList.toggle('flipped'); SFX.play('click'); };
    goldCard.onclick = toggleFlip;
    goldCard.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleFlip(); } };
    $('#bCardFinish').onclick = () => {
      cardModal.hidden = true;
      Bridge.saveProgress({ chapter: 12, title: 'Музей забытых воспоминаний', completed: true, nextChapter: 13, step: 4, keyFound: true, timestamp: Date.now() });
      $('#blackout').classList.add('on');
      setTimeout(() => { $('#end').hidden = false; }, 600);
    };
  }

  /* ---------- Продолжение с сохранённого шага ---------- */
  function resumeFrom(step) {
    $('#world').style.visibility = 'visible';
    $('#cast').style.visibility = 'visible';
    $('#hud').hidden = false;
    camTo(1);
    placeCast(470, 610, 1130);
    if (step >= 2) $('#world').classList.add('lit');
    if (step === 1) startTask2();
    else if (step === 2) startTask3();
    else startPlotTwist();
  }

  /* ---------- Инициализация и кнопки меню ---------- */
  function applyAnimSetting() { document.body.classList.toggle('no-anim', !animEnabled); }

  $('#oAnim').checked = animEnabled;
  $('#oSnd').checked = soundEnabled;
  applyAnimSetting();
  fit();
  window.addEventListener('resize', fit);
  renderMuseum();

  $('#oAnim').addEventListener('change', (e) => { animEnabled = e.target.checked; applyAnimSetting(); });
  $('#oSnd').addEventListener('change', (e) => {
    soundEnabled = e.target.checked;
    try { localStorage.setItem('soundEnabled', String(soundEnabled)); } catch {}
  });

  const saved = loadSaved();
  if (saved && !saved.completed && saved.step >= 1 && saved.step <= 3) {
    $('#bContinue').hidden = false;
    $('#bContinue').addEventListener('click', () => { $('#menu').hidden = true; resumeFrom(saved.step); });
  }
  $('#bStart').addEventListener('click', () => { $('#menu').hidden = true; startIntroMuseum(); });
  $('#bMenuBack').addEventListener('click', () => Bridge.goMenu());
  $('#bHudMenu').addEventListener('click', () => Bridge.goMenu());
  $('#bMenu').addEventListener('click', () => Bridge.goMenu());
  $('#bNext').addEventListener('click', () => Bridge.goNext());
  $('#bAgain').addEventListener('click', () => location.reload());
})();
