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

  const Bridge = {
    saveProgress(payload) {
      writeJSON('ch11_progress', payload);
      try {
        if (window.parent && window.parent !== window && typeof window.parent.onChapterCompleted === 'function') {
          window.parent.onChapterCompleted(11, payload);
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
          window.parent.loadChapter(12);
          return;
        }
      } catch {}
      location.href = '../chapter12/index.html';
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

  /* ---------- Оригинальная локация: центральная площадь Бикини Боттом ---------- */
  function renderSquareWorld() {
    $('#sceneSvgA').innerHTML = `
      <rect width="1600" height="900" fill="url(#sqDayGrad)"/>
      <circle cx="320" cy="180" r="190" fill="url(#sqCyanGlow)"/>
      <circle cx="1280" cy="200" r="210" fill="url(#sqGoldGlow)"/>

      <!-- Здания площади Бикини Боттом и мигающие фонари -->
      <rect x="130" y="340" width="240" height="330" rx="22" fill="#234882" stroke="#8ceeff" stroke-width="4"/>
      <rect x="1230" y="330" width="240" height="340" rx="22" fill="#284385" stroke="#ffd966" stroke-width="4"/>

      <!-- Мигающие уличные фонари -->
      <g class="lampBlink">
        <line x1="435" y1="360" x2="435" y2="670" stroke="#9db8e8" stroke-width="8" stroke-linecap="round"/>
        <circle cx="435" cy="348" r="22" fill="#ffd966"/>
      </g>
      <g class="lampBlink">
        <line x1="1165" y1="360" x2="1165" y2="670" stroke="#9db8e8" stroke-width="8" stroke-linecap="round"/>
        <circle cx="1165" cy="348" r="22" fill="#8ceeff"/>
      </g>

      <!-- Остановившиеся городские часы в центре площади -->
      <g transform="translate(800,255)">
        <circle r="92" fill="#182c5c" stroke="#ffd966" stroke-width="6"/>
        <circle r="74" fill="none" stroke="#8ceeff" stroke-width="2" stroke-dasharray="6 6"/>
        <line x1="0" y1="0" x2="-34" y2="-28" stroke="#ffd966" stroke-width="5" stroke-linecap="round"/>
        <line x1="0" y1="0" x2="42" y2="-16" stroke="#8ceeff" stroke-width="4" stroke-linecap="round"/>
        <circle r="8" fill="#ff5fa2"/>
      </g>

      <!-- Немного повреждённые праздничные украшения -->
      <path d="M160 360 Q480 420 800 375 T1440 355" fill="none" stroke="#ffd966" stroke-width="4" stroke-dasharray="14 10"/>

      <!-- Площадь, светящиеся следы на земле и знакомый загадочный символ -->
      <path d="M0 700 Q400 675 800 700 T1600 690 L1600 900 L0 900 Z" fill="#1b3a6e" stroke="#8ceeff" stroke-width="4"/>
      <g fill="#8ceeff" opacity=".8">
        <circle cx="520" cy="755" r="9"/><circle cx="630" cy="738" r="7"/><circle cx="740" cy="760" r="9"/>
        <circle cx="860" cy="742" r="7"/><circle cx="970" cy="758" r="9"/>
      </g>
      <g transform="translate(800,775)">
        <circle r="34" fill="none" stroke="#ffd966" stroke-width="3" stroke-dasharray="8 5"/>
        <polygon points="0,-22 19,13 -19,13" fill="none" stroke="#ff5fa2" stroke-width="3"/>
      </g>
    `;

    $('#sceneSvgB').innerHTML = `
      <rect width="1600" height="900" fill="url(#sqFestiveGrad)"/>
      <circle cx="800" cy="310" r="250" fill="url(#sqGoldGlow)" opacity=".75"/>
      <rect x="260" y="210" width="1080" height="470" rx="26" fill="#233f7a" stroke="#ffd966" stroke-width="4"/>
      <text x="800" y="340" text-anchor="middle" fill="#fff7c2" font-weight="900" font-size="28">ЦЕНТРАЛЬНАЯ ПЛОЩАДЬ БИКИНИ БОТТОМ</text>
      <text x="800" y="388" text-anchor="middle" fill="#9beeff" font-weight="800" font-size="20">ВОССТАНОВЛЕНИЕ СИГНАЛА И УКРАШЕНИЙ</text>
      <path d="M0 900 L260 680 L1340 680 L1600 900 Z" fill="#1a396b" stroke="#8ceeff" stroke-width="4"/>
    `;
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

  /* ---------- СЦЕНА 1: Возвращение на центральную площадь Бикини Боттом ---------- */
  function startIntroSquare() {
    $('#world').style.visibility = 'visible';
    $('#cast').style.visibility = 'visible';
    $('#hud').hidden = false;
    $('#hudTask').textContent = 'Центральная площадь';
    placeCast(450, 750, 1130);

    runDialogue([
      { who: 'Губка Боб', text: 'Мы вернулись! Именно здесь всё началось!' },
      { who: 'Матя', emotion: 'Растерянность', text: 'Но почему здесь стало ещё страннее, чем раньше?' },
      { who: 'Патрик', text: 'Может, площадь просто устала от нас?' },
      { who: 'Матя', emotion: 'Уверенность', text: 'Патрик, площади не устают.' },
      { who: 'Патрик', text: 'А ты откуда знаешь?' },
      {
        who: 'Матя',
        emotion: 'Любопытство',
        text: 'Посмотрите на уличные часы и светящиеся следы — с них стоит начать.',
        choices: [
          {
            label: '«Сначала настроим три циферблата»',
            reply: { who: 'Матя', emotion: 'Уверенность', text: 'Отличная идея — проверим каждый циферблат по подсказке.' }
          },
          {
            label: '«Посмотрим, куда ведут следы»',
            reply: { who: 'Матя', emotion: 'Любопытство', text: 'Сначала вернём стрелкам часов верное время, а следом пойдём по следам.' }
          }
        ]
      }
    ], () => {
      startTask1Clocks();
    });
  }

  /* ---------- ЗАДАНИЕ №1: «Остановившиеся часы» (3 независимых циферблата, шаг 1 час: 1..12) ---------- */
  const CLOCK_CONFIG = [
    { id: 'clk1', title: 'Часы у фонтана', initHour: 3, targetHour: 6 },
    { id: 'clk2', title: 'Часы у арки', initHour: 9, targetHour: 12 },
    { id: 'clk3', title: 'Часы у площади', initHour: 1, targetHour: 4 }
  ];

  function formatHour(h) {
    return `${String(h).padStart(2, '0')}:00`;
  }

  function startTask1Clocks() {
    $('#hudTask').textContent = 'Задание 1/3: Остановившиеся часы';
    let hours = CLOCK_CONFIG.map((c) => c.initHour);

    const tray = $('#tray');
    tray.hidden = false;
    tray.innerHTML = `
      <div class="tt">Остановившиеся часы</div>
      <div class="tsub">Установи на каждом циферблате нужное время — часы настраиваются независимо друг от друга</div>
      <div class="clocks-grid" id="clocksGrid"></div>
      <div class="sw-actions">
        <button type="button" class="mini-btn" id="bClkHint">Подсказка</button>
        <button type="button" class="mini-btn" id="bClkReset">Сбросить часы</button>
      </div>
      <div class="pr" id="t1Status">Настрой все три циферблата на указанное рядом время.</div>
      <div class="hint" id="t1Hint" hidden>Подсказка: нажми «+1 ч» или «-1 ч» на каждом циферблате, пока текущее время не совпадёт с целевым.</div>
    `;

    function stepHour(idx, delta) {
      let next = (hours[idx] + delta) % 12;
      if (next <= 0) next += 12;
      hours[idx] = next;
      SFX.play('click');
      renderClocks();
      checkClocksDone();
    }

    function renderClocks() {
      const grid = $('#clocksGrid');
      grid.innerHTML = '';
      CLOCK_CONFIG.forEach((cfg, idx) => {
        const cur = hours[idx];
        const matched = cur === cfg.targetHour;
        const angle = (cur % 12) * 30;
        const card = document.createElement('div');
        card.className = 'clock-card' + (matched ? ' done' : '');
        card.innerHTML = `
          <div class="clock-title">${cfg.title}</div>
          <svg viewBox="0 0 110 110" width="96" height="96">
            <circle cx="55" cy="55" r="46" fill="#122347" stroke="#ffd966" stroke-width="4"/>
            <circle cx="55" cy="55" r="4" fill="#8ceeff"/>
            <line x1="55" y1="55" x2="55" y2="22" stroke="#ffd966" stroke-width="4" stroke-linecap="round" transform="rotate(${angle} 55 55)"/>
          </svg>
          <div class="clock-target">Нужно: ${formatHour(cfg.targetHour)}</div>
          <div class="clock-now">Сейчас: ${formatHour(cur)} ${matched ? '✓' : ''}</div>
          <div class="clock-btns">
            <button type="button" class="mini-btn dec-btn">-1 ч</button>
            <button type="button" class="mini-btn inc-btn">+1 ч</button>
          </div>
        `;
        card.querySelector('.dec-btn').addEventListener('click', () => stepHour(idx, -1));
        card.querySelector('.inc-btn').addEventListener('click', () => stepHour(idx, 1));
        grid.appendChild(card);
      });
    }

    function checkClocksDone() {
      const matchedCount = CLOCK_CONFIG.filter((cfg, i) => hours[i] === cfg.targetHour).length;
      $('#t1Status').textContent = `Настроено циферблатов: ${matchedCount} из ${CLOCK_CONFIG.length}.`;
      if (matchedCount === CLOCK_CONFIG.length) {
        SFX.play('ok');
        $('#t1Status').textContent = 'Все три циферблата показывают верное время!';
        $('#clocksGrid').querySelectorAll('button').forEach((b) => { b.disabled = true; });
        setTimeout(() => {
          tray.hidden = true;
          runDialogue([
            { who: 'Матя', emotion: 'Уверенность', text: 'Стрелки встали на место — теперь посмотрим на светящиеся следы.' },
            { who: 'Губка Боб', text: 'Смотри, на земле снова зажглись символы!' }
          ], () => {
            startTask2Trails();
          });
        }, 750);
      }
    }

    $('#bClkHint').addEventListener('click', () => {
      $('#t1Hint').hidden = false;
      const firstMismatch = CLOCK_CONFIG.findIndex((cfg, i) => hours[i] !== cfg.targetHour);
      if (firstMismatch !== -1) {
        const cfg = CLOCK_CONFIG[firstMismatch];
        toast(`${cfg.title}: сейчас ${formatHour(hours[firstMismatch])}, нужно ${formatHour(cfg.targetHour)}.`);
      }
    });

    $('#bClkReset').addEventListener('click', () => {
      hours = CLOCK_CONFIG.map((c) => c.initHour);
      SFX.play('click');
      renderClocks();
      $('#t1Status').textContent = 'Часы возвращены в исходное положение.';
    });

    renderClocks();
  }

  /* ---------- ЗАДАНИЕ №2: «Светящиеся следы» (5 символов, спокойный темп, без таймера) ---------- */
  const TRAIL_SYMBOLS = [
    { id: 's1', glyph: '✦', name: 'Искра' },
    { id: 's2', glyph: '◈', name: 'Ромб' },
    { id: 's3', glyph: '❋', name: 'Снежинка' },
    { id: 's4', glyph: '☾', name: 'Волна' },
    { id: 's5', glyph: '❖', name: 'Знак' }
  ];
  const FIXED_SEQUENCE = ['s1', 's3', 's2', 's5', 's4'];

  function startTask2Trails() {
    $('#world').style.transform = 'translateX(-50%)';
    $('#hudTask').textContent = 'Задание 2/3: Светящиеся следы';
    placeCast(360, 560, 1240);

    let isShowing = false;
    let userInput = [];
    let showTimers = [];

    const tray = $('#tray');
    tray.hidden = false;
    tray.innerHTML = `
      <div class="tt">Светящиеся следы</div>
      <div class="tsub">Запомни порядок подсветки пяти символов и повтори его нажатием (спешить не нужно)</div>
      <div class="trails-row" id="trailsRow"></div>
      <div class="sw-actions">
        <button type="button" class="mini-btn" id="bShowSeq">Показать последовательность</button>
        <button type="button" class="mini-btn" id="bClearInput">Стереть ввод</button>
      </div>
      <div class="pr" id="t2Status">Нажми «Показать последовательность» или повтори порядок знаков.</div>
      <div class="hint" id="t2Hint" hidden>Подсказка: порядок знаков — Искра → Снежинка → Ромб → Знак → Волна.</div>
    `;

    function clearShowTimers() {
      showTimers.forEach((id) => clearTimeout(id));
      showTimers = [];
      isShowing = false;
      $('#trailsRow').querySelectorAll('.trail-btn').forEach((b) => b.classList.remove('lit'));
    }

    function playSequenceCalmly() {
      clearShowTimers();
      userInput = [];
      isShowing = true;
      $('#t2Hint').hidden = false;
      $('#t2Status').textContent = 'Смотри внимательно: символы подсвечиваются по очереди…';

      const buttons = Array.from($('#trailsRow').querySelectorAll('.trail-btn'));
      FIXED_SEQUENCE.forEach((symId, stepIdx) => {
        const startAt = stepIdx * 820 + 250;
        const endAt = startAt + 560;

        showTimers.push(setTimeout(() => {
          buttons.forEach((b) => b.classList.remove('lit'));
          const targetBtn = buttons.find((b) => b.dataset.sid === symId);
          if (targetBtn) {
            targetBtn.classList.add('lit');
            SFX.play('click');
          }
        }, startAt));

        showTimers.push(setTimeout(() => {
          const targetBtn = buttons.find((b) => b.dataset.sid === symId);
          if (targetBtn) targetBtn.classList.remove('lit');
        }, endAt));
      });

      showTimers.push(setTimeout(() => {
        isShowing = false;
        $('#t2Status').textContent = 'Теперь повтори последовательность из 5 символов.';
      }, FIXED_SEQUENCE.length * 820 + 400));
    }

    function renderTrails() {
      const row = $('#trailsRow');
      row.innerHTML = '';
      TRAIL_SYMBOLS.forEach((sym) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'trail-btn';
        btn.dataset.sid = sym.id;
        btn.innerHTML = `<span class="sym-glyph">${sym.glyph}</span><span class="sym-name">${sym.name}</span>`;
        btn.addEventListener('click', () => {
          if (isShowing) return;
          const stepIndex = userInput.length;
          if (FIXED_SEQUENCE[stepIndex] === sym.id) {
            userInput.push(sym.id);
            btn.classList.add('picked');
            SFX.play('click');
            $('#t2Status').textContent = `Верно: выбрано ${userInput.length} из ${FIXED_SEQUENCE.length}.`;

            if (userInput.length === FIXED_SEQUENCE.length) {
              SFX.play('ok');
              $('#t2Status').textContent = 'Последовательность следов восстановлена!';
              row.querySelectorAll('button').forEach((b) => { b.disabled = true; });
              setTimeout(() => {
                clearShowTimers();
                tray.hidden = true;
                runDialogue([
                  { who: 'Матя', emotion: 'Любопытство', text: 'Следы привели нас к украшениям площади!' },
                  { who: 'Патрик', text: 'Пора вернуть всё на свои места.' }
                ], () => {
                  startTask3Restoration();
                });
              }, 750);
            }
          } else {
            SFX.play('err');
            userInput = [];
            row.querySelectorAll('.trail-btn').forEach((b) => b.classList.remove('picked'));
            row.classList.add('shake');
            setTimeout(() => row.classList.remove('shake'), 360);
            $('#t2Hint').hidden = false;
            $('#t2Status').textContent = 'Этот знак не следующий в ряду. Нажми «Показать последовательность» или попробуй снова.';
          }
        });
        row.appendChild(btn);
      });
    }

    $('#bShowSeq').addEventListener('click', playSequenceCalmly);
    $('#bClearInput').addEventListener('click', () => {
      if (isShowing) return;
      userInput = [];
      $('#trailsRow').querySelectorAll('.trail-btn').forEach((b) => b.classList.remove('picked'));
      $('#t2Status').textContent = 'Ввод очищен. Выбери первый символ.';
      SFX.play('click');
    });

    renderTrails();
    setTimeout(playSequenceCalmly, 350);
  }

  /* ---------- ЗАДАНИЕ №3: «Восстановление площади» (4 праздничных элемента, Drag & Drop + тап/кнопки) ---------- */
  const RESTORE_ITEMS = [
    { id: 'r1', label: 'Гирлянду', slotText: 'Место для гирлянды' },
    { id: 'r2', label: 'Центральные часы', slotText: 'Место для центральных часов' },
    { id: 'r3', label: 'Декоративную звезду', slotText: 'Место для декоративной звезды' },
    { id: 'r4', label: 'Новогоднюю вывеску', slotText: 'Место для новогодней вывески' }
  ];

  function startTask3Restoration() {
    $('#hudTask').textContent = 'Задание 3/3: Восстановление площади';
    let selectedItemId = 'r1';
    const placedMap = {};

    const tray = $('#tray');
    tray.hidden = false;
    tray.innerHTML = `
      <div class="tt">Восстановление площади</div>
      <div class="tsub">Перетащи каждый элемент на подходящее место (или нажми на предмет, затем на место)</div>
      <div class="rest-layout">
        <div class="rest-col" id="restItemsCol"></div>
        <div class="rest-col" id="restSlotsCol"></div>
      </div>
      <div class="sw-actions">
        <button type="button" class="mini-btn" id="bRestHint">Подсказка</button>
        <button type="button" class="mini-btn" id="bRestReset">Сбросить</button>
      </div>
      <div class="pr" id="t3Status">Размещено элементов: 0 из 4.</div>
    `;

    function renderRestoration() {
      const itemsCol = $('#restItemsCol');
      const slotsCol = $('#restSlotsCol');
      itemsCol.innerHTML = '';
      slotsCol.innerHTML = '';

      RESTORE_ITEMS.forEach((item) => {
        const isPlaced = Boolean(placedMap[item.id]);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'rest-item'
          + (!isPlaced && selectedItemId === item.id ? ' sel' : '')
          + (isPlaced ? ' placed' : '');
        btn.disabled = isPlaced;
        btn.textContent = isPlaced ? `${item.label} ✓` : item.label;

        btn.addEventListener('click', () => {
          if (isPlaced) return;
          selectedItemId = item.id;
          SFX.play('click');
          renderRestoration();
        });

        if (!isPlaced) {
          let dragging = false;
          btn.addEventListener('pointerdown', (e) => {
            if (e.pointerType === 'mouse' && e.button !== 0) return;
            dragging = true;
            selectedItemId = item.id;
            btn.setPointerCapture(e.pointerId);
          });
          btn.addEventListener('pointerup', (e) => {
            if (!dragging) return;
            dragging = false;
            btn.style.visibility = 'hidden';
            const target = document.elementFromPoint(e.clientX, e.clientY);
            btn.style.visibility = '';
            const slotEl = target ? target.closest('.rest-slot') : null;
            if (slotEl) tryPlace(item.id, slotEl.dataset.slotId);
          });
        }

        itemsCol.appendChild(btn);
      });

      RESTORE_ITEMS.forEach((slot) => {
        const occupiedBy = Object.keys(placedMap).find((k) => placedMap[k] === slot.id);
        const slotBtn = document.createElement('button');
        slotBtn.type = 'button';
        slotBtn.className = 'rest-slot' + (occupiedBy ? ' filled' : '');
        slotBtn.dataset.slotId = slot.id;
        slotBtn.textContent = occupiedBy ? `${slot.label} — восстановлено ✓` : slot.slotText;

        slotBtn.addEventListener('click', () => {
          if (!selectedItemId) return;
          tryPlace(selectedItemId, slot.id);
        });

        slotsCol.appendChild(slotBtn);
      });
    }

    function tryPlace(itemId, slotId) {
      if (placedMap[itemId]) return;
      if (itemId === slotId) {
        placedMap[itemId] = slotId;
        SFX.play('ok');
        const count = Object.keys(placedMap).length;
        $('#t3Status').textContent = `Размещено элементов: ${count} из ${RESTORE_ITEMS.length}.`;
        const nextFree = RESTORE_ITEMS.find((x) => !placedMap[x.id]);
        selectedItemId = nextFree ? nextFree.id : null;
        renderRestoration();

        if (count === RESTORE_ITEMS.length) {
          $('#world').classList.add('lit');
          $('#t3Status').textContent = 'Площадь восстановлена и засветилась!';
          setTimeout(() => {
            tray.hidden = true;
            startPlotTurn();
          }, 800);
        }
      } else {
        SFX.play('err');
        const targetItem = RESTORE_ITEMS.find((x) => x.id === itemId);
        $('#t3Status').textContent = `Для элемента «${targetItem ? targetItem.label : ''}» нужно выбрать соответствующее ему место.`;
      }
    }

    $('#bRestHint').addEventListener('click', () => {
      const nextFree = RESTORE_ITEMS.find((x) => !placedMap[x.id]);
      if (nextFree) {
        selectedItemId = nextFree.id;
        renderRestoration();
        toast(`Подсказка: выбери «${nextFree.label}» и нажми «${nextFree.slotText}».`);
      }
    });

    $('#bRestReset').addEventListener('click', () => {
      Object.keys(placedMap).forEach((k) => { delete placedMap[k]; });
      selectedItemId = 'r1';
      SFX.play('click');
      renderRestoration();
      $('#t3Status').textContent = 'Размещено элементов: 0 из 4.';
    });

    renderRestoration();
  }

  /* ---------- СЦЕНА 7: Сюжетный поворот после восстановления площади ---------- */
  function startPlotTurn() {
    $('#hudTask').textContent = 'Загадочный символ';
    const modal = $('#turnModal');
    const lines = $('#turnLines');
    const poly = $('#symPoly');
    const burst = $('#festiveBurst');
    const led = $('#turnLed');
    const btn = $('#bTurnAction');

    modal.hidden = false;
    burst.setAttribute('opacity', '0');
    led.classList.remove('alert');
    poly.setAttribute('points', '0,-28 24,16 -24,16');
    btn.hidden = true;

    lines.innerHTML = `
      <div class="turn-line cyan">ПЕРВАЯ ПОСЛЕДОВАТЕЛЬНОСТЬ ВОССТАНОВЛЕНА</div>
      <div class="turn-line">ВЫ ВЕРНУЛИСЬ</div>
    `;
    SFX.play('ok');

    setTimeout(() => {
      poly.setAttribute('points', '0,-32 32,0 0,32 -32,0');
      led.classList.add('alert');
      lines.innerHTML += `
        <div class="turn-line warn">НО ВЫ ПРИШЛИ СЛИШКОМ ПОЗДНО</div>
        <div class="turn-line warn">ОДНА ИЗ ЧАСТЕЙ УЖЕ ПОТЕРЯНА</div>
      `;
      SFX.play('err');
    }, 1500);

    setTimeout(() => {
      modal.hidden = true;
      runDialogue([
        { who: 'Матя', emotion: 'Удивление', text: 'Какая ещё часть? Мы же восстановили площадь!' },
        { who: 'Губка Боб', text: 'Кажется, речь вообще не о площади…' },
        { who: 'Патрик', text: 'А я думал, мы просто убираемся.' }
      ], () => {
        startBriefHolidayScene();
      });
    }, 3100);
  }

  /* ---------- СЦЕНА 8: Мимолётный праздник и исчезновение ---------- */
  function startBriefHolidayScene() {
    $('#hudTask').textContent = 'Миг праздника';
    const modal = $('#turnModal');
    const lines = $('#turnLines');
    const burst = $('#festiveBurst');
    const led = $('#turnLed');
    const btn = $('#bTurnAction');

    modal.hidden = false;
    led.classList.remove('alert');
    burst.setAttribute('opacity', '1');
    lines.innerHTML = `<div class="turn-line">ВСЕ ЧАСЫ ИДУТ · ПРАЗДНИЧНЫЙ СВЕТ НА ПЛОЩАДИ</div>`;
    SFX.playHolidayMelody();

    setTimeout(() => {
      burst.setAttribute('opacity', '0');
      led.classList.add('alert');
      lines.innerHTML = `<div class="turn-line warn">ПРАЗДНИЧНОЕ СВЕЧЕНИЕ СНОВА ИСЧЕЗЛО…</div>`;
      SFX.play('err');
      btn.textContent = 'Подобрать золотую карточку';
      btn.hidden = false;
      btn.onclick = () => {
        btn.hidden = true;
        modal.hidden = true;
        startCard012();
      };
    }, 2600);
  }

  /* ---------- СЦЕНА 8/9: Карточка «ЗАПИСЬ №012» и завершение главы 11 ---------- */
  function startCard012() {
    $('#hudTask').textContent = 'Запись №012';
    const cardModal = $('#cardModal');
    const goldCard = $('#goldCard');
    const btnFinish = $('#bCardFinish');

    goldCard.classList.remove('flipped');
    cardModal.hidden = false;
    SFX.play('ok');

    function toggleFlip() {
      goldCard.classList.toggle('flipped');
      SFX.play('click');
    }
    goldCard.onclick = toggleFlip;
    goldCard.onkeydown = (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggleFlip();
      }
    };

    btnFinish.onclick = () => {
      cardModal.hidden = true;
      Bridge.saveProgress({
        chapter: 11,
        title: 'Место первого сигнала',
        completed: true,
        nextChapter: 12,
        timestamp: Date.now()
      });
      $('#blackout').classList.add('on');
      setTimeout(() => {
        $('#end').hidden = false;
      }, 600);
    };
  }

  /* ---------- Инициализация и кнопки меню ---------- */
  function applyAnimSetting() {
    document.body.classList.toggle('no-anim', !animEnabled);
  }

  $('#oAnim').checked = animEnabled;
  $('#oSnd').checked = soundEnabled;
  applyAnimSetting();

  $('#oAnim').addEventListener('change', (e) => {
    animEnabled = e.target.checked;
    applyAnimSetting();
  });
  $('#oSnd').addEventListener('change', (e) => {
    soundEnabled = e.target.checked;
    try { localStorage.setItem('soundEnabled', String(soundEnabled)); } catch {}
  });

  $('#bStart').addEventListener('click', () => {
    $('#menu').hidden = true;
    renderSquareWorld();
    startIntroSquare();
  });
  $('#bMenuBack').addEventListener('click', () => Bridge.goMenu());
  $('#bHudMenu').addEventListener('click', () => Bridge.goMenu());
  $('#bMenu').addEventListener('click', () => Bridge.goMenu());
  $('#bNext').addEventListener('click', () => Bridge.goNext());
  $('#bAgain').addEventListener('click', () => location.reload());
})();