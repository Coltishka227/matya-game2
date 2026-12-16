(() => {
  'use strict';

  const $ = (s) => document.querySelector(s);

  /* ---------- Интеграция с основным проектом ---------- */
  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function writeJSON(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch {}
  }

  const rootSettings = readJSON('matya-settings', { snow: true, anim: true });
  let soundEnabled = (() => {
    try {
      const s = localStorage.getItem('soundEnabled');
      return s !== null ? s !== 'false' : true;
    } catch {
      return true;
    }
  })();
  let animEnabled = rootSettings.anim !== false;

  const Bridge = {
    saveProgress(payload) {
      writeJSON('ch8_progress', payload);
      try {
        if (
          window.parent &&
          window.parent !== window &&
          typeof window.parent.onChapterCompleted === 'function'
        ) {
          window.parent.onChapterCompleted(8, payload);
        }
      } catch {}
    },
    goMenu() {
      try {
        if (
          window.parent &&
          window.parent !== window &&
          typeof window.parent.openMainMenu === 'function'
        ) {
          window.parent.openMainMenu();
          return;
        }
      } catch {}
      location.href = '../index.html';
    },
    goNext() {
      const nextChapter = 9;
      try {
        if (
          window.parent &&
          window.parent !== window &&
          typeof window.parent.loadChapter === 'function'
        ) {
          window.parent.loadChapter(nextChapter);
          return;
        }
      } catch {}
      location.href = `../chapter${nextChapter}/index.html`;
    }
  };

  /* ---------- Звуковые эффекты Web Audio API ---------- */
  const SFX = {
    ctx: null,
    play(kind) {
      if (!soundEnabled) return;
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        if (!this.ctx) this.ctx = new AC();
        if (this.ctx.state === 'suspended') this.ctx.resume();

        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.connect(gain);
        gain.connect(this.ctx.destination);

        const presets = {
          ok: {
            type: 'triangle',
            startFreq: 523.25,
            endFreq: 880,
            dur: 0.18,
            stop: 0.21,
            peak: 0.08,
            ramp: 'exp'
          },
          err: {
            type: 'sawtooth',
            startFreq: 210,
            endFreq: 150,
            dur: 0.2,
            stop: 0.23,
            peak: 0.06,
            ramp: 'lin'
          },
          portal: {
            type: 'sine',
            startFreq: 330,
            endFreq: 990,
            dur: 0.55,
            stop: 0.6,
            peak: 0.09,
            ramp: 'exp'
          },
          blip: {
            type: 'sine',
            startFreq: 640,
            endFreq: null,
            dur: 0.035,
            stop: 0.04,
            peak: 0.018
          }
        };

        const p = presets[kind];
        if (!p) return;

        osc.type = p.type;
        osc.frequency.setValueAtTime(p.startFreq, now);
        if (p.endFreq !== null) {
          if (p.ramp === 'exp') {
            osc.frequency.exponentialRampToValueAtTime(p.endFreq, now + p.dur);
          } else {
            osc.frequency.linearRampToValueAtTime(p.endFreq, now + p.dur);
          }
        }
        gain.gain.setValueAtTime(p.peak, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + p.dur + 0.02);

        osc.start(now);
        osc.stop(now + p.stop);
      } catch {}
    }
  };

  let toastTimer = null;
  function toast(msg) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2500);
  }

  /* ---------- Отрисовка оригинальных сюрреалистичных фонов ---------- */
  function renderImpossibleWorld() {
    $('#sceneSvgA').innerHTML = `
      <rect width="1600" height="900" fill="url(#voidSkyBg)"/>
      <circle cx="280" cy="180" r="140" fill="url(#portalGoldGlow)"/>
      <circle cx="1320" cy="210" r="160" fill="url(#cyanAura)"/>
      <g class="floatY" opacity=".78">
        <polygon points="1180,140 1270,110 1310,190 1210,220" fill="#3a2f7a" stroke="#ffd166" stroke-width="3"/>
        <rect x="1225" y="145" width="28" height="28" fill="#ffd166" opacity=".8"/>
      </g>
      <g class="floatY" opacity=".72">
        <ellipse cx="420" cy="150" rx="68" ry="26" fill="#2c447a" stroke="#7ce8ff" stroke-width="3"/>
        <rect x="392" y="95" width="56" height="52" rx="10" fill="#463796"/>
      </g>
      <g transform="translate(230,360) rotate(180)">
        <rect x="-75" y="-90" width="150" height="120" rx="14" fill="#4e3b9e" stroke="#ffd166" stroke-width="4"/>
        <polygon points="-90,-90 0,-165 90,-90" fill="#7c5cff" stroke="#ffd166" stroke-width="4"/>
        <circle cx="0" cy="-35" r="22" fill="#fff6c8"/>
        <rect x="-22" y="-10" width="44" height="40" fill="#ffd166"/>
      </g>
      <g stroke="#ffd166" stroke-width="5" fill="#3b2f7a">
        <polygon points="560,650 660,650 660,615 740,615 740,580 820,580 820,545 900,545 900,510 560,510" opacity=".85"/>
        <line x1="560" y1="650" x2="900" y2="510" stroke="#7ce8ff" stroke-width="4"/>
      </g>
      <g class="spinSlow" transform="translate(820,230)">
        <circle r="64" fill="#1e184a" stroke="#ffd166" stroke-width="6"/>
        <line x1="0" y1="0" x2="0" y2="-40" stroke="#7ce8ff" stroke-width="5" stroke-linecap="round"/>
        <line x1="0" y1="0" x2="32" y2="14" stroke="#ff5fa2" stroke-width="5" stroke-linecap="round"/>
        <text x="0" y="90" text-anchor="middle" fill="#ffe699" font-weight="900" font-size="22">31 ДЕК / 00 ЯНВ</text>
      </g>
      <g transform="translate(1330,490) rotate(-16)">
        <rect x="-110" y="-130" width="220" height="230" rx="20" fill="#2d2666" stroke="#7ce8ff" stroke-width="5"/>
        <rect x="-42" y="-30" width="84" height="130" rx="12" fill="#ffd166"/>
        <circle cx="24" cy="36" r="7" fill="#3a2600"/>
      </g>
      <path d="M0 760 Q420 710 800 770 T1600 740 L1600 900 L0 900 Z" fill="#231c52" stroke="#9b87ff" stroke-width="4"/>
    `;

    $('#sceneSvgB').innerHTML = `
      <rect width="1600" height="900" fill="url(#corridorBg)"/>
      <circle cx="800" cy="340" r="260" fill="url(#portalGoldGlow)" opacity=".65"/>
      <polygon points="0,0 440,220 440,680 0,900" fill="#1a1440" stroke="#7ce8ff" stroke-width="3"/>
      <polygon points="1600,0 1160,220 1160,680 1600,900" fill="#1a1440" stroke="#7ce8ff" stroke-width="3"/>
      <rect x="440" y="220" width="720" height="460" fill="#261f5c" stroke="#ffd166" stroke-width="4"/>
      <path d="M0 900 L440 680 L1160 680 L1600 900 Z" fill="#19284d" stroke="#9b87ff" stroke-width="3"/>
    `;
  }

  /* ---------- Управление эмоциями Мати ---------- */
  const MATYA_EMOTIONS = {
    'Удивление': {
      brows: ['M-33 -274Q-20 -282 -9 -274', 'M9 -274Q20 -282 33 -274'],
      mouth: 'M-10 -217A10 12 0 1 0 10 -217A10 12 0 1 0 -10 -217'
    },
    'Растерянность': {
      brows: ['M-33 -264Q-20 -272 -9 -270', 'M9 -270Q20 -272 33 -264'],
      mouth: 'M-16 -215Q-4 -221 6 -213Q14 -209 18 -215'
    },
    'Радость': {
      brows: ['M-33 -269Q-20 -276 -9 -269', 'M9 -269Q20 -276 33 -269'],
      mouth: 'M-20 -221Q0 -199 20 -221'
    },
    'Испуг': {
      brows: ['M-33 -272L-9 -265', 'M9 -265L33 -272'],
      mouth: 'M-14 -213Q0 -225 14 -213'
    },
    'Уверенность': {
      brows: ['M-33 -270L-9 -264', 'M9 -264L33 -270'],
      mouth: 'M-18 -219Q2 -207 20 -221'
    },
    'Серьёзность': {
      brows: ['M-33 -266L-9 -262', 'M9 -262L33 -266'],
      mouth: 'M-16 -215L16 -215'
    }
  };

  function setMatyaEmotion(emotion) {
    const badge = $('#emoBadge');
    const cfg = emotion && MATYA_EMOTIONS[emotion];
    if (!cfg) {
      badge.hidden = true;
      return;
    }
    badge.textContent = `Матя: ${emotion}`;
    badge.hidden = false;
    const brows = $('#mBrows').querySelectorAll('path');
    if (brows[0]) brows[0].setAttribute('d', cfg.brows[0]);
    if (brows[1]) brows[1].setAttribute('d', cfg.brows[1]);
    $('#mPath').setAttribute('d', cfg.mouth);
  }

  /* ---------- Диалоговая система ---------- */
  let dlgQueue = [];
  let onDlgFinish = null;
  let waitingChoice = false;
  let currentLineData = null;
  let typeTimer = null;
  let isTyping = false;

  function stopTyping() {
    clearTimeout(typeTimer);
    typeTimer = null;
    isTyping = false;
  }

  function revealChoicesIfAny() {
    const choices = currentLineData?.choices;
    if (!Array.isArray(choices) || !choices.length) return;

    const choicesBox = $('#choices');
    choicesBox.innerHTML = '';
    waitingChoice = true;
    $('#nx').hidden = true;
    choicesBox.hidden = false;

    choices.forEach((ch) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'choice-btn';
      btn.textContent = ch.label;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        waitingChoice = false;
        choicesBox.hidden = true;
        $('#nx').hidden = false;
        if (ch.reply) dlgQueue.unshift(ch.reply);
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

    const step = () => {
      if (!isTyping) return;
      i += 1;
      txtEl.textContent = fullText.slice(0, i);
      if (i % 4 === 1) SFX.play('blip');

      if (i < fullText.length) {
        const ch = fullText[i - 1];
        const delay = /[.!?…]/.test(ch) ? 95 : /[,;:—-]/.test(ch) ? 55 : 24;
        typeTimer = setTimeout(step, delay);
      } else {
        isTyping = false;
        typeTimer = null;
        revealChoicesIfAny();
      }
    };

    typeTimer = setTimeout(step, 24);
  }

  function placeCast(matX, bobX, patX) {
    $('#matG').style.transform = `translate(${matX}px,840px)`;
    $('#bobG').style.transform = `translate(${bobX}px,840px)`;
    $('#patG').style.transform = `translate(${patX}px,840px)`;
  }

  function runDialogue(lines, doneCb) {
    stopTyping();
    dlgQueue = [...lines];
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

    setMatyaEmotion(line.who === 'Матя' ? (line.emotion || 'Уверенность') : null);
    animateText(line.text || '');
  }

  $('#dlg').addEventListener('click', nextLine);

  /* ---------- Универсальный Pointer Drag & Drop ---------- */
  function bindPointerDrag(el, payloadId, onDrop) {
    let dragging = false;
    el.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      dragging = true;
      el.setPointerCapture(e.pointerId);
    });
    el.addEventListener('pointerup', (e) => {
      if (!dragging) return;
      dragging = false;
      el.style.visibility = 'hidden';
      const target = document.elementFromPoint(e.clientX, e.clientY);
      el.style.visibility = '';
      if (target) onDrop(target, payloadId);
    });
  }

  /* ---------- СЦЕНА 1: Портал в невозможное место ---------- */
  function startIntroPortal() {
    $('#world').style.visibility = 'visible';
    $('#cast').style.visibility = 'visible';
    $('#hud').hidden = false;
    $('#hudTask').textContent = 'Переход через золотую карточку';

    placeCast(440, 740, 1120);
    const tray = $('#tray');
    tray.hidden = false;
    tray.innerHTML = `
      <div class="tt">Золотая карточка из главы 7 светится в руках Мати</div>
      <div class="tsub">Надпись на карточке: «СЛЕДУЮЩАЯ ОСТАНОВКА — МЕСТО, КОТОРОГО НЕ ДОЛЖНО СУЩЕСТВОВАТЬ»</div>
      <button class="act gold" id="bOpenPortal">Активировать золотую карточку и шагнуть в проход</button>
    `;

    $('#bOpenPortal').addEventListener('click', () => {
      SFX.play('portal');
      tray.hidden = true;
      const flash = $('#portalFlash');
      flash.classList.add('on');
      setTimeout(() => {
        $('#world').classList.add('warped');
        flash.classList.remove('on');
        startArrivalDialogue();
      }, 850);
    });
  }

  function startArrivalDialogue() {
    $('#hudTask').textContent = 'Место, которого не должно существовать';
    runDialogue(
      [
        { who: 'Губка Боб', text: 'Матя… Я даже не знаю, как это объяснить.' },
        { who: 'Матя', emotion: 'Удивление', text: 'Кажется, здесь вообще ничего не работает по обычным правилам.' },
        { who: 'Патрик', text: 'А если я встану на голову, я буду стоять нормально?' },
        { who: 'Губка Боб', text: 'Патрик, пожалуйста, не усложняй ситуацию.' },
        { who: 'Губка Боб', text: 'Матя, ты понимаешь, где мы оказались?' },
        {
          who: 'Матя',
          emotion: 'Растерянность',
          text: 'Понятия не имею… Но мне кажется, это место пытается нас запутать.',
          choices: [
            {
              label: '«Держимся вместе и осматриваем всё вокруг»',
              reply: { who: 'Матя', emotion: 'Уверенность', text: 'Если мы не растеряемся, то обязательно найдём выход.' }
            },
            {
              label: '«Посмотрите на дома и лестницы — они перевёрнуты!»',
              reply: { who: 'Матя', emotion: 'Серьёзность', text: 'Сначала нужно вернуть этому проходу правильную форму.' }
            }
          ]
        },
        { who: 'Патрик', text: 'А может, мы просто заблудились?' },
        { who: 'Матя', emotion: 'Удивление', text: 'Патрик, мы буквально стоим на потолке!' }
      ],
      startMinigame1
    );
  }

  /* ---------- МИНИ-ИГРА №1: «Неправильная архитектура» ---------- */
  const ARCH_FRAGMENTS = [
    { id: 'f1', label: 'Арка входа', targetSlot: 's1', targetRot: 0, initRot: 180, symbol: '⛩' },
    { id: 'f2', label: 'Мост-переход', targetSlot: 's2', targetRot: 0, initRot: 90, symbol: '═' },
    { id: 'f3', label: 'Опорная колонна', targetSlot: 's3', targetRot: 0, initRot: 270, symbol: '║' },
    { id: 'f4', label: 'Лестничный пролёт', targetSlot: 's4', targetRot: 0, initRot: 180, symbol: '╱' },
    { id: 'f5', label: 'Дверь прохода', targetSlot: 's5', targetRot: 0, initRot: 90, symbol: '🚪' }
  ];

  function startMinigame1() {
    $('#hudTask').textContent = 'Мини-игра 1/3: Неправильная архитектура';
    const state = {
      selectedId: 'f1',
      attempts: 0,
      placed: {},
      rotations: {}
    };
    ARCH_FRAGMENTS.forEach((f) => {
      state.rotations[f.id] = f.initRot;
    });

    const tray = $('#tray');
    tray.hidden = false;
    tray.innerHTML = `
      <div class="tt">Неправильная архитектура (собрано: <span id="mg1Cnt">0</span> / 5)</div>
      <div class="tsub">Перетащи фрагменты в нужные ячейки или выбери фрагмент и используй кнопки</div>
      <div class="arch-layout">
        <div>
          <div class="arch-board" id="archBoard">
            <div class="arch-slot" data-slot="s1"><span class="arch-slot-lbl">1. Верхняя арка</span><b class="slot-val"></b></div>
            <div class="arch-slot" data-slot="s2"><span class="arch-slot-lbl">2. Центральный мост</span><b class="slot-val"></b></div>
            <div class="arch-slot" data-slot="s3"><span class="arch-slot-lbl">3. Правая опора</span><b class="slot-val"></b></div>
            <div class="arch-slot" data-slot="s4"><span class="arch-slot-lbl">4. Подъём к двери</span><b class="slot-val"></b></div>
            <div class="arch-slot" data-slot="s5"><span class="arch-slot-lbl">5. Выходная дверь</span><b class="slot-val"></b></div>
          </div>
          <div class="arch-controls">
            <button type="button" class="mini-btn" id="bArchRot">Повернуть на 90°</button>
            <button type="button" class="mini-btn" id="bArchPrev">← Предыдущий</button>
            <button type="button" class="mini-btn" id="bArchNext">Следующий →</button>
          </div>
        </div>
        <div class="arch-pool" id="archPool"></div>
      </div>
      <div class="pr" id="mg1Status">Выбери фрагмент, поверни его в прямое положение (0°) и поставь на место.</div>
      <div class="hint" id="mg1Hint" hidden></div>
    `;

    const pool = $('#archPool');
    const slots = Array.from(tray.querySelectorAll('.arch-slot'));

    function tryPlaceFragment(fragId, slotId, slotEl) {
      const frag = ARCH_FRAGMENTS.find((x) => x.id === fragId);
      if (!frag || state.placed[fragId]) return;

      const rotOk = state.rotations[fragId] % 360 === frag.targetRot;
      const slotOk = frag.targetSlot === slotId;

      if (slotOk && rotOk) {
        SFX.play('ok');
        state.placed[fragId] = true;
        slotEl.classList.add('ok');
        slotEl.querySelector('.slot-val').textContent = `✓ ${frag.label}`;
        const count = Object.keys(state.placed).length;
        $('#mg1Cnt').textContent = String(count);
        $('#mg1Status').textContent = `Фрагмент «${frag.label}» встал на место!`;

        const nextUnplaced = ARCH_FRAGMENTS.find((x) => !state.placed[x.id]);
        state.selectedId = nextUnplaced ? nextUnplaced.id : null;
        renderPool();

        if (count === ARCH_FRAGMENTS.length) {
          $('#world').classList.remove('warped');
          setTimeout(() => {
            tray.hidden = true;
            runDialogue(
              [
                { who: 'Матя', emotion: 'Радость', text: 'Кажется, получилось!' },
                { who: 'Губка Боб', text: 'Отличная работа, Матя!' },
                { who: 'Патрик', text: 'А я всё это время пытался открыть дверь с другой стороны.' }
              ],
              startMinigame2
            );
          }, 550);
        }
      } else {
        SFX.play('err');
        state.attempts += 1;
        slotEl.classList.add('shake');
        setTimeout(() => slotEl.classList.remove('shake'), 360);
        $('#mg1Status').textContent = !rotOk
          ? `Фрагмент «${frag.label}» перевёрнут (${state.rotations[fragId]}°). Поверни его до 0°!`
          : `Для «${frag.label}» нужна другая ячейка конструкции.`;
        if (state.attempts >= 3) {
          const h = $('#mg1Hint');
          h.hidden = false;
          h.textContent = `Подсказка: «${frag.label}» ставится в ячейку №${frag.targetSlot.slice(1)} при угле поворота 0°.`;
        }
      }
    }

    function renderPool() {
      pool.innerHTML = '';
      ARCH_FRAGMENTS.forEach((f) => {
        if (state.placed[f.id]) return;
        const card = document.createElement('div');
        card.className = 'arch-piece' + (state.selectedId === f.id ? ' sel' : '');
        card.dataset.fid = f.id;
        card.setAttribute('tabindex', '0');
        card.innerHTML = `
          <div class="arch-piece-glyph" style="transform:rotate(${state.rotations[f.id]}deg)">${f.symbol}</div>
          <span>${f.label}</span>
          <small>${state.rotations[f.id]}°</small>
        `;
        card.addEventListener('click', () => {
          state.selectedId = f.id;
          renderPool();
        });
        bindPointerDrag(card, f.id, (targetEl) => {
          const slotEl = targetEl.closest('.arch-slot');
          if (slotEl) tryPlaceFragment(f.id, slotEl.dataset.slot, slotEl);
        });
        pool.appendChild(card);
      });
    }

    slots.forEach((slotEl) => {
      slotEl.addEventListener('click', () => {
        if (!state.selectedId) return;
        tryPlaceFragment(state.selectedId, slotEl.dataset.slot, slotEl);
      });
    });

    $('#bArchRot').addEventListener('click', () => {
      if (!state.selectedId) return;
      state.rotations[state.selectedId] = (state.rotations[state.selectedId] + 90) % 360;
      renderPool();
    });

    const cycleFragment = (dir) => {
      const free = ARCH_FRAGMENTS.filter((f) => !state.placed[f.id]);
      if (!free.length) return;
      const idx = free.findIndex((f) => f.id === state.selectedId);
      const safeIdx = idx === -1 ? 0 : idx;
      state.selectedId = free[(safeIdx + dir + free.length) % free.length].id;
      renderPool();
    };

    $('#bArchPrev').addEventListener('click', () => cycleFragment(-1));
    $('#bArchNext').addEventListener('click', () => cycleFragment(1));

    renderPool();
  }

  /* ---------- МИНИ-ИГРА №2: «Сломанная реальность» ---------- */
  const REALITY_SITUATIONS = [
    {
      title: 'Ситуация 1: Часы идут назад',
      desc: 'Стрелки настенных часов стремительно крутятся против хода времени.',
      brokenSvg: `<svg viewBox="0 0 400 140"><circle cx="200" cy="70" r="52" fill="#231c54" stroke="#ffd166" stroke-width="5"/><line x1="200" y1="70" x2="170" y2="42" stroke="#ff5fa2" stroke-width="5"/><line x1="200" y1="70" x2="232" y2="85" stroke="#7ce8ff" stroke-width="4"/><text x="200" y="134" text-anchor="middle" fill="#ff9ebb" font-size="13" font-weight="800">ХОД ВРЕМЕНИ ОБРАТНЫЙ</text></svg>`,
      fixedSvg: `<svg viewBox="0 0 400 140"><circle cx="200" cy="70" r="52" fill="#1b4332" stroke="#63e6be" stroke-width="5"/><line x1="200" y1="70" x2="200" y2="30" stroke="#ffd166" stroke-width="5"/><line x1="200" y1="70" x2="230" y2="70" stroke="#fff" stroke-width="4"/><text x="200" y="134" text-anchor="middle" fill="#b7f7d8" font-size="13" font-weight="800">ВРЕМЯ СИНХРОНИЗИРОВАНО</text></svg>`,
      options: [
        { label: 'Перевернуть часы', ok: false, hint: 'Если перевернуть корпус, механизм всё равно продолжит крутить стрелки назад.' },
        { label: 'Настроить стрелки', ok: true },
        { label: 'Разбить часы', ok: false, hint: 'Разбитый механизм только усилит сбой времени. Попробуй аккуратно задать правильный ход.' }
      ]
    },
    {
      title: 'Ситуация 2: Дверь находится на потолке',
      desc: 'Выход из зала висит прямо над головами героев.',
      brokenSvg: `<svg viewBox="0 0 400 140"><rect x="172" y="6" width="56" height="68" rx="6" fill="#ffd166" stroke="#ff5fa2" stroke-width="3"/><circle cx="216" cy="40" r="4" fill="#222"/><text x="200" y="122" text-anchor="middle" fill="#ff9ebb" font-size="13" font-weight="800">ГРАВИТАЦИЯ ПЕРЕВЁРНУТА</text></svg>`,
      fixedSvg: `<svg viewBox="0 0 400 140"><rect x="172" y="54" width="56" height="76" rx="6" fill="#63e6be" stroke="#fff" stroke-width="3"/><circle cx="216" cy="92" r="4" fill="#17324d"/><text x="200" y="32" text-anchor="middle" fill="#b7f7d8" font-size="13" font-weight="800">КОМНАТА ВОЗВРАЩЕНА В НОРМУ</text></svg>`,
      options: [
        { label: 'Перевернуть комнату', ok: true },
        { label: 'Построить лестницу', ok: false, hint: 'Лестница здесь сразу уйдёт вбок или растворится в воздухе. Нужно изменить ориентацию самого пространства.' },
        { label: 'Постучать по двери', ok: false, hint: 'За дверью никого нет, и она всё ещё слишком высоко.' }
      ]
    },
    {
      title: 'Ситуация 3: Предметы зависли в воздухе',
      desc: 'Мебель, книги и фонари парят под куполом зала без опоры.',
      brokenSvg: `<svg viewBox="0 0 400 140"><rect x="90" y="24" width="38" height="28" rx="6" fill="#9b87ff"/><circle cx="205" cy="36" r="18" fill="#ffd166"/><polygon points="300,20 326,52 274,52" fill="#7ce8ff"/><text x="200" y="125" text-anchor="middle" fill="#ff9ebb" font-size="13" font-weight="800">НЕВЕСОМОСТЬ АКТИВНА</text></svg>`,
      fixedSvg: `<svg viewBox="0 0 400 140"><line x1="40" y1="112" x2="360" y2="112" stroke="#63e6be" stroke-width="4"/><rect x="90" y="84" width="38" height="28" rx="6" fill="#9b87ff"/><circle cx="205" cy="94" r="18" fill="#ffd166"/><polygon points="300,80 326,112 274,112" fill="#7ce8ff"/><text x="200" y="34" text-anchor="middle" fill="#b7f7d8" font-size="13" font-weight="800">ГРАВИТАЦИЯ СТАБИЛИЗИРОВАНА</text></svg>`,
      options: [
        { label: 'Включить механизм стабилизации', ok: true },
        { label: 'Выключить свет', ok: false, hint: 'В темноте предметы продолжат летать, только станет сложнее их заметить.' },
        { label: 'Подождать', ok: false, hint: 'В этом месте время стоит на месте — само собой ничего не опустится.' }
      ]
    },
    {
      title: 'Ситуация 4: Отражение в зеркале живёт своей жизнью',
      desc: 'Зеркальный портал повторяет движения с задержкой и искажает коридор.',
      brokenSvg: `<svg viewBox="0 0 400 140"><rect x="150" y="14" width="100" height="106" rx="14" fill="#2f2466" stroke="#ff5fa2" stroke-width="4"/><path d="M170 95 Q200 35 230 95" stroke="#ff9ebb" stroke-width="4" fill="none"/><text x="200" y="134" text-anchor="middle" fill="#ff9ebb" font-size="13" font-weight="800">РАССИНХРОН ОТРАЖЕНИЯ</text></svg>`,
      fixedSvg: `<svg viewBox="0 0 400 140"><rect x="150" y="14" width="100" height="106" rx="14" fill="#1d4440" stroke="#63e6be" stroke-width="4"/><circle cx="200" cy="67" r="26" fill="none" stroke="#ffd166" stroke-width="4"/><text x="200" y="134" text-anchor="middle" fill="#b7f7d8" font-size="13" font-weight="800">ОТРАЖЕНИЕ ВЫРОВНЕНО</text></svg>`,
      options: [
        { label: 'Совместить зеркальный контур', ok: true },
        { label: 'Закрыть глаза', ok: false, hint: 'Искажение реальности никуда не исчезнет, если просто отвернуться.' },
        { label: 'Накрыть зеркало тканью', ok: false, hint: 'Ткань тут же растворяется в пространстве — нужно выровнять сам контур.' }
      ]
    }
  ];

  function startMinigame2() {
    $('#hudTask').textContent = 'Мини-игра 2/3: Сломанная реальность';
    let idx = 0;
    const tray = $('#tray');
    tray.hidden = false;

    function renderSituation() {
      const sit = REALITY_SITUATIONS[idx];
      tray.innerHTML = `
        <div class="tt">Сломанная реальность (${idx + 1} / ${REALITY_SITUATIONS.length})</div>
        <div class="reality-card">
          <strong>${sit.title}</strong>
          <div class="tsub">${sit.desc}</div>
          <div class="reality-stage" id="realStage">${sit.brokenSvg}</div>
          <div class="reality-opts" id="realOpts"></div>
        </div>
        <div class="pr" id="mg2Status">Выбери действие, чтобы восстановить законы пространства.</div>
      `;

      const optsBox = $('#realOpts');
      sit.options.forEach((opt) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'opt-btn';
        b.textContent = opt.label;
        b.addEventListener('click', () => {
          if (opt.ok) {
            SFX.play('ok');
            const stg = $('#realStage');
            stg.classList.add('fixed');
            stg.innerHTML = sit.fixedSvg;
            $('#mg2Status').textContent = 'Верно! Пространство вокруг стало устойчивее.';
            optsBox.querySelectorAll('button').forEach((btn) => {
              btn.disabled = true;
            });
            setTimeout(() => {
              idx += 1;
              if (idx < REALITY_SITUATIONS.length) {
                renderSituation();
              } else {
                tray.hidden = true;
                runDialogue(
                  [
                    { who: 'Губка Боб', text: 'Ура! Стены и пол больше не кружатся!' },
                    { who: 'Матя', emotion: 'Уверенность', text: 'Реальность стабилизировалась. Впереди открылся длинный коридор.' },
                    { who: 'Патрик', text: 'И я снова чувствую, где верх, а где низ!' }
                  ],
                  startMinigame3
                );
              }
            }, 900);
          } else {
            SFX.play('err');
            const stg = $('#realStage');
            stg.classList.add('shake');
            setTimeout(() => stg.classList.remove('shake'), 360);
            $('#mg2Status').textContent = opt.hint;
          }
        });
        optsBox.appendChild(b);
      });
    }

    renderSituation();
  }

  /* ---------- МИНИ-ИГРА №3: «Последняя дверь» ---------- */
  const DOORS = [
    {
      id: 'star',
      title: 'Дверь со Звездой',
      detail: 'На табличке выгравированы стороны света и компас.',
      svg: `<svg viewBox="0 0 60 60" width="48" height="48"><polygon points="30,6 37,22 54,22 40,33 45,50 30,40 15,50 20,33 6,22 23,22" fill="#ffd166"/></svg>`,
      wrongMsg: 'Дверь со Звездой захлопнулась: звезда помогает ориентироваться на обычной карте, а в загадке сказано иначе.'
    },
    {
      id: 'clock',
      title: 'Дверь с Часами',
      detail: 'Над замком тикают стрелки без цифр, реагирующие на ход событий.',
      svg: `<svg viewBox="0 0 60 60" width="48" height="48"><circle cx="30" cy="30" r="22" fill="none" stroke="#7ce8ff" stroke-width="4"/><line x1="30" y1="30" x2="30" y2="16" stroke="#ffd166" stroke-width="4"/><line x1="30" y1="30" x2="41" y2="30" stroke="#fff" stroke-width="3"/></svg>`,
      correct: true
    },
    {
      id: 'eye',
      title: 'Дверь с Глазом',
      detail: 'Орнамент из зеркальных линз отражает только тех, кто стоит рядом.',
      svg: `<svg viewBox="0 0 60 60" width="48" height="48"><path d="M8 30 Q30 12 52 30 Q30 48 8 30 Z" fill="none" stroke="#ff5fa2" stroke-width="4"/><circle cx="30" cy="30" r="8" fill="#ff5fa2"/></svg>`,
      wrongMsg: 'Дверь с Глазом закрылась: взгляд видит пространство, но не управляет порядком событий.'
    },
    {
      id: 'circle',
      title: 'Дверь с Пустым кругом',
      detail: 'Гладкое кольцо без единой отметки и без движения.',
      svg: `<svg viewBox="0 0 60 60" width="48" height="48"><circle cx="30" cy="30" r="21" fill="none" stroke="#b8c7ff" stroke-width="4" stroke-dasharray="6 4"/></svg>`,
      wrongMsg: 'Дверь с Пустым кругом закрылась: пустота не знает, когда нарушается последовательность событий.'
    }
  ];

  function startMinigame3() {
    $('#world').style.transform = 'translateX(-50%)';
    $('#hudTask').textContent = 'Мини-игра 3/3: Последняя дверь';
    let wrongCount = 0;

    const tray = $('#tray');
    tray.hidden = false;
    tray.innerHTML = `
      <div class="tt">Последняя дверь</div>
      <div class="riddle-box">«Я существую, но меня нельзя найти на обычной карте. Я появляюсь там, где нарушается порядок событий. Кто я?»</div>
      <div class="doors-grid" id="doorsGrid"></div>
      <div class="pr" id="mg3Status">Осмотри символы и детали на каждой двери, затем выбери верную.</div>
      <div class="hint" id="mg3Hint" hidden></div>
    `;

    const grid = $('#doorsGrid');
    DOORS.forEach((door) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'door-card';
      card.innerHTML = `
        ${door.svg}
        <span class="door-title">${door.title}</span>
        <span class="door-detail">${door.detail}</span>
      `;
      card.addEventListener('click', () => {
        if (door.correct) {
          SFX.play('portal');
          card.classList.add('opened');
          $('#mg3Status').textContent = 'Верно! Дверь с Часами медленно открывается…';
          grid.querySelectorAll('button').forEach((b) => {
            b.disabled = true;
          });
          setTimeout(() => {
            tray.hidden = true;
            runDialogue(
              [
                { who: 'Матя', emotion: 'Серьёзность', text: 'Не знаю, что там за дверью, но мы должны узнать правду.' },
                { who: 'Губка Боб', text: 'Мы с тобой, Матя! Заходим!' }
              ],
              startObservationRoom
            );
          }, 950);
        } else {
          SFX.play('err');
          wrongCount += 1;
          card.classList.add('closed', 'shake');
          setTimeout(() => card.classList.remove('shake'), 360);
          $('#mg3Status').textContent = door.wrongMsg;
          if (wrongCount >= 2) {
            const h = $('#mg3Hint');
            h.hidden = false;
            h.textContent = 'Подсказка: «порядок событий» и «нельзя найти на карте» указывают на ход времени.';
          }
        }
      });
      grid.appendChild(card);
    });
  }

  /* ---------- СЦЕНА 5: Сюжетный поворот «Комната наблюдения» ---------- */
  function startObservationRoom() {
    $('#hudTask').textContent = 'Комната наблюдения';
    const modal = $('#monitorModal');
    const scr = $('#monitorScreen');
    const l1 = $('#monLine1');
    const l2 = $('#monLine2');
    const sym = $('#monitorSymbol');
    const btn = $('#bMonitorNext');

    modal.hidden = false;
    l1.textContent = '';
    l2.textContent = '';
    sym.setAttribute('opacity', '0');
    btn.hidden = true;

    setTimeout(() => {
      scr.classList.add('flicker');
      SFX.play('err');
      l1.textContent = 'ЭТО МЕСТО БЫЛО СОЗДАНО ДЛЯ ТОГО, ЧТОБЫ СКРЫТЬ ПРАВДУ.';
    }, 1100);

    setTimeout(() => {
      l2.textContent = 'НО ВЫ УЖЕ НАШЛИ ЕГО.';
      btn.hidden = false;
    }, 2800);

    btn.onclick = () => {
      btn.hidden = true;
      modal.hidden = true;
      runDialogue(
        [
          { who: 'Губка Боб', text: 'Это… Бикини Боттом? Но почему там никого нет?' },
          { who: 'Матя', emotion: 'Испуг', text: 'Подождите… А если всё это время кто-то специально направлял нас сюда?' },
          { who: 'Патрик', text: 'Мне не нравится этот монитор. Он смотрит на нас.' },
          { who: 'Губка Боб', text: 'Мониторы не умеют смотреть, Патрик.' }
        ],
        () => {
          modal.hidden = false;
          scr.classList.add('flicker');
          sym.setAttribute('opacity', '1');
          l1.textContent = '';
          l2.textContent = '';
          SFX.play('portal');

          setTimeout(() => {
            sym.setAttribute('opacity', '0.35');
            l1.textContent = 'СЛЕДУЮЩИЙ ОБЪЕКТ — НЕ ЧАСТЬ ЭТОГО МИРА.';
            btn.textContent = 'Отойти от монитора';
            btn.hidden = false;
            btn.onclick = () => {
              modal.hidden = true;
              startFinale();
            };
          }, 1600);
        }
      );
    };
  }

  /* ---------- СЦЕНА 6: Финальная сцена и завершение главы 8 ---------- */
  function startFinale() {
    $('#hudTask').textContent = 'Финал главы 8';
    runDialogue(
      [
        { who: 'Матя', emotion: 'Серьёзность', text: 'Кажется, мы только что нашли что-то очень важное.' },
        { who: 'Губка Боб', text: 'Да. Но мне совсем не нравится, куда нас это ведёт.' },
        { who: 'Патрик', text: 'А можно нам хотя бы немного отдохнуть?' },
        { who: 'Губка Боб', text: 'После того, как мы вернём Новый год!' }
      ],
      () => {
        Bridge.saveProgress({
          chapter: 8,
          title: 'Место, которого не должно существовать',
          completed: true,
          nextChapter: 'Следующий объект — не часть этого мира',
          timestamp: Date.now()
        });
        $('#blackout').classList.add('on');
        SFX.play('portal');
        setTimeout(() => {
          $('#end').hidden = false;
        }, 650);
      }
    );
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
    try {
      localStorage.setItem('soundEnabled', String(soundEnabled));
    } catch {}
  });

  $('#bStart').addEventListener('click', () => {
    $('#menu').hidden = true;
    renderImpossibleWorld();
    startIntroPortal();
  });

  $('#bMenuBack').addEventListener('click', () => Bridge.goMenu());
  $('#bHudMenu').addEventListener('click', () => Bridge.goMenu());
  $('#bMenu').addEventListener('click', () => Bridge.goMenu());
  $('#bNext').addEventListener('click', () => Bridge.goNext());
  $('#bAgain').addEventListener('click', () => location.reload());
})();