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
      writeJSON('ch10_progress', payload);
      try {
        if (
          window.parent &&
          window.parent !== window &&
          typeof window.parent.onChapterCompleted === 'function'
        ) {
          window.parent.onChapterCompleted(10, payload);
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
      const nextChapter = 11;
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
          click: {
            type: 'sine',
            startFreq: 480,
            endFreq: null,
            dur: 0.06,
            stop: 0.07,
            peak: 0.04
          },
          static: {
            type: 'square',
            startFreq: 145,
            endFreq: null,
            dur: 0.05,
            stop: 0.055,
            peak: 0.025
          },
          lock: {
            type: 'sine',
            startFreq: 660,
            endFreq: 990,
            dur: 0.25,
            stop: 0.29,
            peak: 0.08,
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

  /* ---------- Оригинальная локация: старая подводная радиостанция ---------- */
  function renderRadioStation() {
    $('#sceneSvgA').innerHTML = `
      <rect width="1600" height="900" fill="url(#stationExteriorGrad)"/>
      <circle cx="340" cy="190" r="180" fill="url(#stationCyanGlow)"/>
      <circle cx="1260" cy="210" r="200" fill="url(#stationGoldGlow)"/>

      <path d="M120 560 L120 420 L210 380 L300 420 L300 560 Z" fill="#1b3a6b" opacity=".75"/>
      <path d="M1290 560 L1290 390 Q1350 320 1410 390 L1410 560 Z" fill="#1e3d6e" opacity=".75"/>

      <rect x="380" y="150" width="840" height="540" rx="26" fill="#232d5e" stroke="#7ce8ff" stroke-width="5"/>
      <rect x="520" y="96" width="560" height="64" rx="14" fill="#1b224a" stroke="#ffd966" stroke-width="4"/>
      <text x="800" y="136" text-anchor="middle" fill="#ffd966" font-weight="900" font-size="25">РАДИОСТАНЦИЯ · ГЛУБИННЫЙ УЗЕЛ</text>

      <rect x="445" y="235" width="210" height="175" rx="18" fill="#173866" stroke="#9b87ff" stroke-width="4"/>
      <line x1="550" y1="235" x2="550" y2="410" stroke="#9b87ff" stroke-width="3"/>
      <line x1="445" y1="322" x2="655" y2="322" stroke="#9b87ff" stroke-width="3"/>

      <rect x="945" y="235" width="210" height="175" rx="18" fill="#173866" stroke="#9b87ff" stroke-width="4"/>
      <line x1="1050" y1="235" x2="1050" y2="410" stroke="#9b87ff" stroke-width="3"/>
      <line x1="945" y1="322" x2="1155" y2="322" stroke="#9b87ff" stroke-width="3"/>

      <path d="M430 212 Q800 245 1170 210" fill="none" stroke="#ffd966" stroke-width="3" stroke-dasharray="12 10"/>
      <path d="M410 690 Q470 590 540 690" fill="none" stroke="#ff5fa2" stroke-width="5"/>
      <path d="M1050 690 Q1120 600 1190 690" fill="none" stroke="#7ce8ff" stroke-width="5"/>
      <rect x="725" y="455" width="150" height="235" rx="16" fill="#1b244d" stroke="#ffd966" stroke-width="4"/>
      <circle cx="852" cy="575" r="8" fill="#ffd966"/>

      <path d="M0 735 Q400 715 800 735 T1600 725 L1600 900 L0 900 Z" fill="#152547" stroke="#7ce8ff" stroke-width="4"/>
      <g class="floatBubble" fill="#9beeff" opacity=".5">
        <circle cx="230" cy="310" r="8"/><circle cx="265" cy="260" r="5"/>
        <circle cx="1360" cy="295" r="7"/><circle cx="1325" cy="240" r="4"/>
      </g>
    `;

    $('#sceneSvgB').innerHTML = `
      <rect width="1600" height="900" fill="url(#stationInteriorGrad)"/>
      <circle cx="800" cy="310" r="240" fill="url(#stationCyanGlow)" opacity=".65"/>
      <polygon points="0,0 430,210 430,690 0,900" fill="#182047" stroke="#7ce8ff" stroke-width="3"/>
      <polygon points="1600,0 1170,210 1170,690 1600,900" fill="#182047" stroke="#7ce8ff" stroke-width="3"/>
      <rect x="430" y="210" width="740" height="480" fill="#21295c" stroke="#ffd966" stroke-width="4"/>

      <circle cx="565" cy="335" r="48" fill="#141b38" stroke="#ffd966" stroke-width="4"/>
      <line x1="565" y1="335" x2="592" y2="306" stroke="#ff5fa2" stroke-width="4" stroke-linecap="round"/>
      <circle cx="1035" cy="335" r="48" fill="#141b38" stroke="#7ce8ff" stroke-width="4"/>
      <line x1="1035" y1="335" x2="1012" y2="308" stroke="#ffd966" stroke-width="4" stroke-linecap="round"/>

      <rect x="655" y="305" width="290" height="175" rx="16" fill="#121833" stroke="#7ce8ff" stroke-width="4"/>
      <text x="800" y="378" text-anchor="middle" fill="#ffd966" font-weight="900" font-size="22">ПРИЁМНИК №010</text>
      <text x="800" y="418" text-anchor="middle" fill="#8ceeff" font-weight="800" font-size="17">ПОИСК СИГНАЛА</text>
      <path d="M0 900 L430 690 L1170 690 L1600 900 Z" fill="#162445" stroke="#9b87ff" stroke-width="3"/>
    `;
  }

  /* ---------- Управление эмоциями Мати ---------- */
  const MATYA_EMOTIONS = {
    'Удивление': {
      brows: ['M-33 -274Q-20 -282 -9 -274', 'M9 -274Q20 -282 33 -274'],
      mouth: 'M-10 -217A10 12 0 1 0 10 -217A10 12 0 1 0 -10 -217'
    },
    'Любопытство': {
      brows: ['M-33 -272Q-20 -279 -9 -271', 'M9 -276Q20 -285 33 -276'],
      mouth: 'M-15 -218Q0 -208 15 -218'
    },
    'Растерянность': {
      brows: ['M-33 -264Q-20 -272 -9 -270', 'M9 -270Q20 -272 33 -264'],
      mouth: 'M-16 -215Q-4 -221 6 -213Q14 -209 18 -215'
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
    },
    'Радость': {
      brows: ['M-33 -273Q-20 -280 -9 -273', 'M9 -273Q20 -280 33 -273'],
      mouth: 'M-17 -218Q0 -204 17 -218'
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
        const delay = /[.!?…]/.test(ch) ? 90 : /[,;:—-]/.test(ch) ? 52 : 23;
        typeTimer = setTimeout(step, delay);
      } else {
        isTyping = false;
        typeTimer = null;
        revealChoicesIfAny();
      }
    };

    typeTimer = setTimeout(step, 23);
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

    setMatyaEmotion(line.who === 'Матя' ? (line.emotion || 'Серьёзность') : null);
    animateText(line.text || '');
  }

  $('#dlg').addEventListener('click', nextLine);

  /* ---------- СЦЕНА 1: Старая подводная радиостанция ---------- */
  function startIntroStation() {
    $('#world').style.visibility = 'visible';
    $('#cast').style.visibility = 'visible';
    $('#hud').hidden = false;
    $('#hudTask').textContent = 'Подводная радиостанция';
    placeCast(450, 750, 1130);

    runDialogue([
      { who: 'Губка Боб', text: 'Если здесь сохранился сигнал, возможно, мы наконец узнаем, кто за всем этим стоит!' },
      { who: 'Матя', emotion: 'Серьёзность', text: 'Только давайте осторожнее. После всего, что мы видели, я уже ничему не удивляюсь.' },
      { who: 'Патрик', text: 'А на радиостанции есть радио с бутербродами?' },
      { who: 'Матя', emotion: 'Растерянность', text: 'Патрик, это радиостанция…' },
      { who: 'Патрик', text: 'Значит, бутербродостанции нет? Жаль.' },
      {
        who: 'Матя',
        emotion: 'Уверенность',
        text: 'Давайте зайдём внутрь и проверим панель питания.',
        choices: [
          {
            label: '«Проверяем переключатели питания станции»',
            reply: { who: 'Матя', emotion: 'Уверенность', text: 'Сначала вернём свет и запустим пульт.' }
          },
          {
            label: '«Осмотрим приборы у входа»',
            reply: { who: 'Матя', emotion: 'Любопытство', text: 'Разберёмся с питанием шаг за шагом.' }
          }
        ]
      }
    ], startMinigame1);
  }

  /* ---------- МИНИ-ИГРА №1: «Запуск радиостанции» ---------- */
  const SWITCH_META = [
    { name: 'Сеть-А', desc: 'Основной ввод питания' },
    { name: 'Реле-Б', desc: 'Стабилизатор шины' },
    { name: 'Антенна', desc: 'Питание приёмника' },
    { name: 'Усилитель', desc: 'Питание терминала' }
  ];
  const INITIAL_SWITCHES = [true, false, false, true];

  function startMinigame1() {
    $('#world').style.transform = 'translateX(-50%)';
    $('#hudTask').textContent = 'Мини-игра 1/3: Запуск радиостанции';
    placeCast(360, 560, 1240);

    let state = [...INITIAL_SWITCHES];
    let moves = 0;

    const tray = $('#tray');
    tray.hidden = false;
    tray.innerHTML = `
      <div class="tt">Запуск радиостанции</div>
      <div class="tsub">Включи все четыре тумблера, чтобы подать питание на радиостанцию и терминал</div>
      <div class="sw-grid" id="swGrid"></div>
      <div class="sw-actions">
        <button type="button" class="mini-btn" id="bSwHint">Подсказать шаг</button>
        <button type="button" class="mini-btn" id="bSwReset">Сбросить панель</button>
      </div>
      <div class="pr" id="mg1Status">Нажми на выключенные тумблеры, чтобы перевести их в положение «ВКЛ».</div>
      <div class="hint" id="mg1Hint" hidden></div>
    `;

    function showNextStepHint() {
      const offIdx = state.findIndex((isOn) => !isOn);
      const h = $('#mg1Hint');
      h.hidden = false;
      h.textContent =
        offIdx === -1
          ? 'Все тумблеры уже включены!'
          : `Подсказка: нажми «${SWITCH_META[offIdx].name}», чтобы включить его.`;
    }

    function checkPowerReady() {
      if (!state.every(Boolean)) return;
      SFX.play('ok');
      $('#world').classList.add('lit');
      $('#mg1Status').textContent = 'Питание радиостанции восстановлено! Освещение и терминал активированы.';
      $('#swGrid').querySelectorAll('button').forEach((b) => {
        b.disabled = true;
      });
      setTimeout(() => {
        tray.hidden = true;
        runDialogue(
          [
            { who: 'Матя', emotion: 'Радость', text: 'Свет включился, и приёмник ожил!' },
            { who: 'Губка Боб', text: 'Отлично! Теперь нужно настроить частоту и поймать сигнал.' }
          ],
          startMinigame2
        );
      }, 850);
    }

    function renderSwitches() {
      const grid = $('#swGrid');
      grid.innerHTML = '';

      state.forEach((isOn, idx) => {
        const meta = SWITCH_META[idx];
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'sw-card' + (isOn ? ' on' : '');
        card.innerHTML = `
          <div class="sw-lever"><div class="sw-knob"></div></div>
          <span class="sw-name">${meta.name}</span>
          <span class="sw-link">${meta.desc}</span>
          <span class="sw-status">${isOn ? 'ВКЛ' : 'ВЫКЛ'}</span>
        `;

        card.addEventListener('click', () => {
          const nextVal = !state[idx];
          state[idx] = nextVal;
          moves += 1;
          SFX.play(nextVal ? 'click' : 'err');

          const activeCount = state.filter(Boolean).length;
          $('#mg1Status').textContent = `Активно узлов: ${activeCount} из 4.`;

          if (moves >= 3 && !state.every(Boolean)) showNextStepHint();
          renderSwitches();
          checkPowerReady();
        });

        grid.appendChild(card);
      });
    }

    $('#bSwHint').addEventListener('click', showNextStepHint);
    $('#bSwReset').addEventListener('click', () => {
      state = [...INITIAL_SWITCHES];
      moves = 0;
      $('#mg1Hint').hidden = true;
      $('#mg1Status').textContent = 'Панель сброшена. Включи оставшиеся тумблеры.';
      SFX.play('click');
      renderSwitches();
    });

    renderSwitches();
  }

  /* ---------- МИНИ-ИГРА №2: «Настройка частоты» ---------- */
  const TARGET_FREQ = 104.5;
  const LOCK_TOLERANCE = 0.6;

  function startMinigame2() {
    $('#hudTask').textContent = 'Мини-игра 2/3: Настройка частоты';
    let freq = 86.0;
    let locked = false;
    let rafId = null;

    const tray = $('#tray');
    tray.hidden = false;
    tray.innerHTML = `
      <div class="tt">Настройка частоты</div>
      <div class="tsub">Подбери частоту с помощью ползунка или кнопок точной настройки, чтобы убрать помехи</div>
      <div class="tuner-box">
        <div class="tuner-top">
          <span class="freq-readout" id="freqVal">86.0 МГц</span>
          <span class="signal-meter" id="sigMeter">СИЛЬНЫЕ ПОМЕХИ</span>
        </div>
        <canvas class="wave-canvas" id="waveCanvas" width="620" height="96"></canvas>
        <input type="range" class="tuner-slider" id="freqSlider" min="80" max="120" step="0.5" value="86" aria-label="Шкала частоты в мегагерцах">
        <div class="tuner-scale">
          <span>80.0 МГц</span>
          <span>90.0 МГц</span>
          <span>100.0 МГц</span>
          <span>110.0 МГц</span>
          <span>120.0 МГц</span>
        </div>
        <div class="tuner-btns">
          <button type="button" class="mini-btn" id="bFreqDown">-0.5 МГц</button>
          <button type="button" class="mini-btn" id="bFreqUp">+0.5 МГц</button>
        </div>
      </div>
      <div class="pr" id="mg2Status">Следи за волной на экране: чем ближе к нужному значению, тем ровнее сигнал.</div>
      <div class="hint" id="mg2Hint">Подсказка: ищи устойчивый сигнал в районе 104.5 МГц.</div>
    `;

    const slider = $('#freqSlider');
    const canvas = $('#waveCanvas');
    const ctx = canvas.getContext('2d');
    let lastNoiseSound = 0;

    function updateReadout() {
      freq = Number(slider.value);
      $('#freqVal').textContent = `${freq.toFixed(1)} МГц`;
      const diff = Math.abs(freq - TARGET_FREQ);
      const meter = $('#sigMeter');

      if (diff <= LOCK_TOLERANCE) {
        locked = true;
        meter.textContent = 'СИГНАЛ УСТОЙЧИВ (104.5 МГц)';
        meter.classList.add('locked');
        $('#mg2Status').textContent = 'Сигнал пойман! Приёмник начинает расшифровку входящего сообщения…';
        slider.disabled = true;
        $('#bFreqDown').disabled = true;
        $('#bFreqUp').disabled = true;
        SFX.play('lock');
        setTimeout(() => {
          cancelAnimationFrame(rafId);
          tray.hidden = true;
          startMinigame3();
        }, 1050);
        return;
      }

      meter.classList.remove('locked');
      if (diff < 3.5) meter.textContent = 'СЛАБЫЕ ПОМЕХИ — ПОЧТИ НАЙДЕНО';
      else if (diff < 10) meter.textContent = 'УМЕРЕННЫЕ ПОМЕХИ';
      else meter.textContent = 'СИЛЬНЫЕ ПОМЕХИ';
    }

    function drawWave(t = 0) {
      if (!ctx) return;
      const { width: w, height: h } = canvas;
      ctx.clearRect(0, 0, w, h);

      const diff = Math.abs(freq - TARGET_FREQ);
      const clarity = Math.max(0, Math.min(1, 1 - diff / 16));
      const noiseAmp = locked ? 1.5 : (1 - clarity) * 28 + 3;

      ctx.lineWidth = 3;
      ctx.strokeStyle = locked ? '#63e6be' : clarity > 0.65 ? '#ffd966' : '#7ce8ff';
      ctx.beginPath();

      for (let x = 0; x <= w; x += 6) {
        const cleanWave = Math.sin(x * 0.032 + t * 0.005) * (16 + clarity * 12);
        const jitter = (Math.random() - 0.5) * noiseAmp * 2;
        const y = h / 2 + cleanWave + jitter;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      if (!locked && diff > 2 && t - lastNoiseSound > 360) {
        lastNoiseSound = t;
        SFX.play('static');
      }

      if (animEnabled && !locked) {
        rafId = requestAnimationFrame(drawWave);
      }
    }

    const stepFreq = (delta) => {
      if (locked) return;
      const next = Math.min(120, Math.max(80, Number(slider.value) + delta));
      slider.value = String(next);
      SFX.play('click');
      updateReadout();
      if (!animEnabled) drawWave();
    };

    slider.addEventListener('input', () => {
      updateReadout();
      if (!animEnabled) drawWave();
    });
    $('#bFreqDown').addEventListener('click', () => stepFreq(-0.5));
    $('#bFreqUp').addEventListener('click', () => stepFreq(0.5));

    updateReadout();
    drawWave(0);
  }

  /* ---------- МИНИ-ИГРА №3: «Расшифровка сообщения» ---------- */
  const MESSAGE_FRAGMENTS = [
    { id: 'm1', text: 'ВЫ ДОБРАЛИСЬ ДО ИСТОЧНИКА.' },
    { id: 'm2', text: 'НО ВЫ НЕ ПОНИМАЕТЕ, ЧТО ИМЕННО ИЩЕТЕ.' },
    { id: 'm3', text: 'НОВОГОДНЯЯ ПОСЛЕДОВАТЕЛЬНОСТЬ НЕ МОЖЕТ БЫТЬ ВОССТАНОВЛЕНА.' },
    { id: 'm4', text: 'НЕ ПЫТАЙТЕСЬ ИЗМЕНИТЬ ТО, ЧТО УЖЕ ПРОИЗОШЛО.' }
  ];

  function shuffleArray(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    if (copy.every((item, idx) => item.id === arr[idx].id)) {
      [copy[0], copy[1]] = [copy[1], copy[0]];
    }
    return copy;
  }

  function startMinigame3() {
    $('#hudTask').textContent = 'Мини-игра 3/3: Расшифровка сообщения';
    let items = shuffleArray(MESSAGE_FRAGMENTS);
    let dragSrcIndex = null;
    let attempts = 0;

    const tray = $('#tray');
    tray.hidden = false;
    tray.innerHTML = `
      <div class="tt">Расшифровка сообщения</div>
      <div class="tsub">Расположи четыре фрагмента сообщения в правильном порядке (перетаскиванием или кнопками ↑ / ↓)</div>
      <div class="seq-list" id="seqList"></div>
      <div class="seq-actions">
        <button type="button" class="act" id="bDecodeMsg">Воспроизвести запись</button>
        <button type="button" class="mini-btn" id="bReshuffleMsg">Перемешать заново</button>
      </div>
      <div class="pr" id="mg3Status">Собери последовательность от первой строки к последней.</div>
      <div class="hint" id="mg3Hint" hidden>Подсказка: сначала идёт сообщение о достижении источника, затем о непонимании цели, далее о последовательности и в конце — предостережение.</div>
    `;

    function swapItems(from, to) {
      if (to < 0 || to >= items.length || from === to) return;
      const [moved] = items.splice(from, 1);
      items.splice(to, 0, moved);
      SFX.play('click');
      renderSeq();
    }

    function renderSeq() {
      const list = $('#seqList');
      list.innerHTML = '';

      items.forEach((item, idx) => {
        const row = document.createElement('div');
        row.className = 'seq-item';
        row.dataset.idx = String(idx);
        row.innerHTML = `
          <span class="seq-text">${item.text}</span>
          <div class="seq-btns">
            <button type="button" class="seq-btn up-btn" aria-label="Поднять фрагмент">↑</button>
            <button type="button" class="seq-btn dn-btn" aria-label="Опустить фрагмент">↓</button>
          </div>
        `;

        row.querySelector('.up-btn').addEventListener('click', (e) => {
          e.stopPropagation();
          swapItems(idx, idx - 1);
        });

        row.querySelector('.dn-btn').addEventListener('click', (e) => {
          e.stopPropagation();
          swapItems(idx, idx + 1);
        });

        row.addEventListener('pointerdown', (e) => {
          if (e.target.closest('button')) return;
          if (e.pointerType === 'mouse' && e.button !== 0) return;
          dragSrcIndex = idx;
          row.setPointerCapture(e.pointerId);
        });

        row.addEventListener('pointerup', (e) => {
          if (dragSrcIndex === null) return;
          const fromIdx = dragSrcIndex;
          dragSrcIndex = null;

          row.style.visibility = 'hidden';
          const target = document.elementFromPoint(e.clientX, e.clientY);
          row.style.visibility = '';

          const targetRow = target?.closest('.seq-item');
          const toIdx = targetRow ? Number(targetRow.dataset.idx) : NaN;
          if (!Number.isNaN(toIdx)) swapItems(fromIdx, toIdx);
        });

        list.appendChild(row);
      });
    }

    $('#bReshuffleMsg').addEventListener('click', () => {
      items = shuffleArray(MESSAGE_FRAGMENTS);
      SFX.play('click');
      renderSeq();
    });

    $('#bDecodeMsg').addEventListener('click', () => {
      const ok = items.every((it, idx) => it.id === MESSAGE_FRAGMENTS[idx].id);
      if (ok) {
        SFX.play('ok');
        $('#seqList').querySelectorAll('.seq-item').forEach((el) => el.classList.add('ok-pulse'));
        $('#mg3Status').textContent = 'Последовательность восстановлена! Терминал воспроизводит последнюю запись…';
        $('#bDecodeMsg').disabled = true;
        setTimeout(() => {
          tray.hidden = true;
          startFinalCrtScene();
        }, 900);
      } else {
        SFX.play('err');
        attempts += 1;
        const seqList = $('#seqList');
        seqList.classList.add('shake');
        setTimeout(() => seqList.classList.remove('shake'), 360);
        $('#mg3Status').textContent = 'Порядок фрагментов не совпадает. Попробуй переставить их ещё раз.';
        if (attempts >= 2) $('#mg3Hint').hidden = false;
      }
    });

    renderSeq();
  }

  /* ---------- СЦЕНА 8: Финальная сюжетная сцена на CRT-мониторах ---------- */
  function startFinalCrtScene() {
    $('#hudTask').textContent = 'Последняя запись';
    const modal = $('#crtModal');
    const scr = $('#crtScreen');
    const led = $('#crtLed');
    const msg = $('#crtMsg');
    const btn = $('#bCrtNext');

    modal.hidden = false;
    scr.classList.remove('glitching', 'powered-off');
    led.classList.remove('warn');
    msg.textContent = 'ПРАЗДНИЧНАЯ ПЛОЩАДЬ БИКИНИ БОТТОМ';
    btn.hidden = true;
    SFX.play('ok');

    setTimeout(() => {
      scr.classList.add('glitching');
      led.classList.add('warn');
      msg.textContent = 'ПОМЕХИ… ИЗОБРАЖЕНИЕ РАЗРУШАЕТСЯ';
      SFX.play('static');
    }, 1500);

    setTimeout(() => {
      modal.hidden = true;
      runDialogue(
        [
          {
            who: 'Матя',
            emotion: 'Растерянность',
            text: 'Подождите… Это ведь наша площадь. Но почему она выглядит так, будто праздника никогда не существовало?'
          },
          {
            who: 'Губка Боб',
            text: 'Потому что кто-то пытается стереть не только сам Новый год…'
          }
        ],
        () => {
          modal.hidden = false;
          scr.classList.remove('glitching');
          scr.classList.add('powered-off');
          msg.textContent = '';
          SFX.play('err');
          btn.textContent = 'Посмотреть на найденную карточку';
          btn.hidden = false;
          btn.onclick = () => {
            btn.hidden = true;
            modal.hidden = true;
            startCard011();
          };
        }
      );
    }, 2800);
  }

  /* ---------- СЦЕНА 9: Карточка «ЗАПИСЬ №011» и завершение главы 10 ---------- */
  function startCard011() {
    $('#hudTask').textContent = 'Запись №011';
    const cardModal = $('#cardModal');
    const goldCard = $('#goldCard');
    const btnFinish = $('#bCardFinish');

    goldCard.classList.remove('flipped');
    cardModal.hidden = false;
    SFX.play('ok');

    const toggleFlip = () => {
      goldCard.classList.toggle('flipped');
      SFX.play('click');
    };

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
        chapter: 10,
        title: 'Последний сигнал',
        completed: true,
        firstTenCompleted: true,
        nextChapter: 11,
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
    try {
      localStorage.setItem('soundEnabled', String(soundEnabled));
    } catch {}
  });

  $('#bStart').addEventListener('click', () => {
    $('#menu').hidden = true;
    renderRadioStation();
    startIntroStation();
  });

  $('#bMenuBack').addEventListener('click', () => Bridge.goMenu());
  $('#bHudMenu').addEventListener('click', () => Bridge.goMenu());
  $('#bMenu').addEventListener('click', () => Bridge.goMenu());
  $('#bNext').addEventListener('click', () => Bridge.goNext());
  $('#bAgain').addEventListener('click', () => location.reload());
})();