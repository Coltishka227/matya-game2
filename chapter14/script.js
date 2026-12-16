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
      writeJSON('ch14_progress', payload);
      try {
        if (window.parent && window.parent !== window && typeof window.parent.onChapterCompleted === 'function') {
          window.parent.onChapterCompleted(14, payload);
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
    }
  };

  /* ---------- Звуковые эффекты и спокойная праздничная мелодия ---------- */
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
    playCalmHolidayTheme() {
      const ctx = this.getCtx();
      if (!ctx) return;
      const notes = [523.25, 659.25, 783.99, 659.25, 880.0, 783.99, 659.25, 523.25];
      const step = 0.28;
      notes.forEach((freq, i) => {
        try {
          const t = ctx.currentTime + i * step;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, t);
          gain.gain.setValueAtTime(0.055, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + step * 0.95);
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
    toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
  }

  /* ---------- Локации: Старая подводная обсерватория и Праздничная центральная площадь ---------- */
  function renderChapter14World() {
    // Панель A: Старая подводная обсерватория
    $('#sceneSvgA').innerHTML = `
      <rect width="1600" height="900" fill="url(#obsGrad)"/>
      <circle cx="800" cy="270" r="280" fill="url(#cyanAura)" opacity=".6"/>
      <circle cx="800" cy="280" r="190" fill="url(#goldAura)" opacity=".38"/>

      <!-- Панорамные окна с видом на подводный город -->
      <rect x="130" y="150" width="360" height="290" rx="28" fill="#132e63" stroke="#7ce8ff" stroke-width="4"/>
      <ellipse cx="230" cy="340" rx="45" ry="68" fill="#234c8f"/>
      <ellipse cx="360" cy="320" rx="54" ry="88" fill="#2b5ca6"/>
      <circle cx="230" cy="315" r="10" fill="#ffd966" opacity=".8"/>
      <circle cx="360" cy="290" r="12" fill="#ffd966" opacity=".8"/>

      <rect x="1110" y="150" width="360" height="290" rx="28" fill="#132e63" stroke="#7ce8ff" stroke-width="4"/>
      <ellipse cx="1230" cy="330" rx="52" ry="82" fill="#2b5ca6"/>
      <ellipse cx="1360" cy="345" rx="46" ry="65" fill="#234c8f"/>
      <circle cx="1230" cy="298" r="11" fill="#ffd966" opacity=".8"/>

      <!-- Большой наблюдательный телескоп -->
      <g transform="translate(460,340) rotate(-24)">
        <rect x="-110" y="-22" width="230" height="44" rx="14" fill="#264785" stroke="#ffd966" stroke-width="3.5"/>
        <rect x="105" y="-28" width="34" height="56" rx="8" fill="#182f5e" stroke="#7ce8ff" stroke-width="3"/>
      </g>
      <line x1="460" y1="355" x2="415" y2="540" stroke="#ffd966" stroke-width="6" stroke-linecap="round"/>
      <line x1="460" y1="355" x2="505" y2="540" stroke="#ffd966" stroke-width="6" stroke-linecap="round"/>

      <!-- Старые мониторы и центральный компьютер -->
      <rect x="655" y="210" width="290" height="205" rx="20" fill="#152b59" stroke="#ffd966" stroke-width="4"/>
      <rect x="680" y="232" width="240" height="145" rx="12" fill="#0d1c3d" stroke="#7ce8ff" stroke-width="2.5"/>
      <!-- Знакомый символ на экране центрального компьютера -->
      <g transform="translate(800,304)">
        <circle r="40" fill="none" stroke="#ffd966" stroke-width="3" stroke-dasharray="9 6"/>
        <polygon points="0,-24 22,15 -22,15" fill="none" stroke="#7ce8ff" stroke-width="3"/>
        <circle r="6" fill="#ff5fa2"/>
      </g>

      <rect x="1020" y="470" width="150" height="105" rx="12" fill="#193266" stroke="#7ce8ff" stroke-width="3"/>
      <rect x="1036" y="485" width="118" height="65" rx="6" fill="#0e1f42"/>

      <!-- Пыльные документы, фотографии и мягкие огоньки -->
      <g fill="#e0f2fe" opacity=".78">
        <rect x="610" y="455" width="52" height="34" rx="4" transform="rotate(-8 610 455)"/>
        <rect x="920" y="465" width="48" height="32" rx="4" transform="rotate(11 920 465)"/>
      </g>
      <g fill="#fff8d6" opacity=".72">
        <circle cx="590" cy="180" r="3"/><circle cx="810" cy="145" r="3"/><circle cx="1030" cy="185" r="2.5"/>
      </g>

      <path d="M0 685 Q400 668 800 685 T1600 680 L1600 900 L0 900 Z" fill="#142954" stroke="#7ce8ff" stroke-width="4"/>
    `;

    // Панель B: Праздничная центральная площадь Бикини Боттом (возвращение домой)
    $('#sceneSvgB').innerHTML = `
      <rect width="1600" height="900" fill="url(#squareNightGrad)"/>
      <circle cx="800" cy="340" r="320" fill="url(#goldAura)" opacity=".75"/>

      <!-- Дома Бикини Боттом с праздничными огнями -->
      <ellipse cx="220" cy="540" rx="85" ry="135" fill="#f7a21b" stroke="#ffd966" stroke-width="3"/>
      <circle cx="220" cy="495" r="24" fill="#fff6c8" stroke="#7a4b17" stroke-width="5"/>
      <ellipse cx="1380" cy="555" rx="88" ry="120" fill="#9b6bd6" stroke="#ffd966" stroke-width="3"/>
      <circle cx="1380" cy="515" r="24" fill="#fff6c8"/>

      <!-- Большая новогодняя ёлка на площади -->
      <g transform="translate(1150,685)">
        <rect x="-14" y="-75" width="28" height="75" fill="#7a4b17"/>
        <polygon points="0,-340 -105,-200 105,-200" fill="#2e9b56"/>
        <polygon points="0,-265 -135,-110 135,-110" fill="#35ad60"/>
        <polygon points="0,-185 -165,-45 165,-45" fill="#3fbf6a"/>
        <polygon points="0,-380 10,-355 36,-355 15,-340 23,-315 0,-330 -23,-315 -15,-340 -36,-355 -10,-355" fill="#ffd93b"/>
        <circle cx="-35" cy="-240" r="8" fill="#ff5470"/><circle cx="38" cy="-160" r="8" fill="#ffe14d"/>
        <circle cx="-65" cy="-120" r="8" fill="#5cc8ff"/><circle cx="72" cy="-90" r="8" fill="#ff9a3c"/>
      </g>

      <!-- Праздничные гирлянды над площадью -->
      <path d="M60 135 Q430 220 800 145 T1540 135" fill="none" stroke="#ffd966" stroke-width="4" stroke-dasharray="14 8"/>
      <g>
        <circle cx="240" cy="172" r="9" fill="#ff5470"/><circle cx="480" cy="182" r="9" fill="#ffe14d"/>
        <circle cx="720" cy="154" r="9" fill="#5cc8ff"/><circle cx="1040" cy="176" r="9" fill="#ff5470"/>
        <circle cx="1320" cy="168" r="9" fill="#ffe14d"/>
      </g>

      <!-- Золотой портал в центре площади (появляется в Сцене 4) -->
      <g id="goldenPortalGroup" opacity="0" transform="translate(800,450)">
        <ellipse rx="135" ry="185" fill="url(#portalAura)"/>
        <ellipse rx="86" ry="138" fill="rgba(255,251,230,.28)" stroke="#ffd966" stroke-width="6"/>
        <ellipse rx="62" ry="108" fill="none" stroke="#7ce8ff" stroke-width="3" stroke-dasharray="12 8"/>
      </g>

      <!-- Снегоподобные пузырьки и тёплые огни -->
      <g fill="#fff" opacity=".68">
        <circle cx="310" cy="240" r="4"/><circle cx="520" cy="290" r="5"/><circle cx="680" cy="210" r="3.5"/>
        <circle cx="940" cy="230" r="4.5"/><circle cx="1080" cy="310" r="4"/><circle cx="1280" cy="250" r="5"/>
      </g>

      <path d="M0 685 Q400 660 800 685 T1600 675 L1600 900 L0 900 Z" fill="#f3d9a3" stroke="#fff" stroke-width="4"/>
    `;
  }

  /* ---------- Управление эмоциями Мати ---------- */
  const MATYA_EMOTIONS = {
    'Удивление': { brows: 'M-33 -274Q-20 -282 -9 -274|M9 -274Q20 -282 33 -274', mouth: 'M-10 -217A10 12 0 1 0 10 -217A10 12 0 1 0 -10 -217' },
    'Любопытство': { brows: 'M-33 -272Q-20 -279 -9 -271|M9 -276Q20 -285 33 -276', mouth: 'M-15 -218Q0 -208 15 -218' },
    'Теплота': { brows: 'M-33 -271Q-20 -278 -9 -271|M9 -271Q20 -278 33 -271', mouth: 'M-18 -220Q0 -204 18 -220' },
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

  /* ---------- Диалоговая система ---------- */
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

    function step() {
      if (!isTyping) return;
      i += 1;
      txtEl.textContent = fullText.slice(0, i);
      if (i % 4 === 1) SFX.play('blip');

      if (i < fullText.length) {
        const ch = fullText[i - 1];
        const delay = /[.!?…]/.test(ch) ? 88 : /[,;:—-]/.test(ch) ? 50 : 22;
        typeTimer = setTimeout(step, delay);
      } else {
        isTyping = false;
        typeTimer = null;
        revealChoicesIfAny();
      }
    }
    typeTimer = setTimeout(step, 22);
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
    dlg.className = line.who === 'Матя' ? 'matya' : line.who === 'Патрик' ? 'pat' : line.who === 'Неизвестный силуэт' ? 'mystery' : '';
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

  /* ---------- СЦЕНА 1: Старая подводная обсерватория ---------- */
  function startScene1Observatory() {
    $('#world').style.transform = 'translateX(0%)';
    $('#world').style.visibility = 'visible';
    $('#cast').style.visibility = 'visible';
    $('#hud').hidden = false;
    $('#hudTask').textContent = 'Сцена 1: Старая обсерватория';
    placeCast(390, 640, 1210);

    runDialogue([
      { who: 'Спанч Боб', text: 'Кажется, мы наконец добрались до места, откуда всё началось…' },
      { who: 'Патрик', text: 'А здесь точно есть что-нибудь интересное? Я уже проголодался.' },
      { who: 'Матя', emotion: 'Удивление', text: 'Подождите. Посмотрите на эти записи. Здесь упоминаются все места, в которых мы были.' },
      { who: 'Спанч Боб', text: 'Значит, ответы действительно здесь!' },
      {
        who: 'Матя',
        emotion: 'Любопытство',
        text: 'На столе перед центральным компьютером лежит карта нашего пути. Если мы правильно сопоставим каждое место с тем, что там произошло, система разблокирует старый передатчик.',
        choices: [
          {
            label: '«Восстановим карту нашего пути»',
            reply: { who: 'Матя', emotion: 'Уверенность', text: 'Вспомним все пять ключевых мест в Бикини Боттом.' }
          },
          {
            label: '«Проверим записи в обсерватории»',
            reply: { who: 'Матя', emotion: 'Любопытство', text: 'Карта как раз связывает все записи воедино — начнём с неё.' }
          }
        ]
      }
    ], () => {
      startMiniGame1Map();
    });
  }

  /* ---------- МИНИ-ИГРА №1: Карта воспоминаний ---------- */
  const MAP_PAIRS = [
    { id: 'p1', place: '1. Центральная площадь', event: 'Первое появление загадочного символа' },
    { id: 'p2', place: '2. Башня с часами', event: 'Нарушение временной последовательности' },
    { id: 'p3', place: '3. Комната потерянного времени', event: 'Найденные воспоминания' },
    { id: 'p4', place: '4. Город забытых вещей', event: 'Предмет, который Матя узнала' },
    { id: 'p5', place: '5. Музей забытых воспоминаний', event: 'Обнаружение пустой витрины' }
  ];
  const EVENT_ORDER = ['p3', 'p1', 'p5', 'p2', 'p4'];

  function startMiniGame1Map() {
    $('#hudTask').textContent = 'Мини-игра 1/3: Карта воспоминаний';
    let selPlace = MAP_PAIRS[0].id;
    let selEvent = null;
    const matched = {};

    const tray = $('#tray');
    tray.hidden = false;
    tray.innerHTML = `
      <div class="tt">Мини-игра №1 — «Карта воспоминаний»</div>
      <div class="tsub">Выбери место слева, затем соответствующее ему событие справа</div>
      <div class="map-board" id="mapBoard">
        <div class="map-col" id="mapPlacesCol"></div>
        <div class="map-col" id="mapEventsCol"></div>
      </div>
      <div class="sw-actions">
        <button type="button" class="mini-btn" id="bMapHint">Подсказка</button>
        <button type="button" class="mini-btn" id="bMapReset">Начать заново</button>
      </div>
      <div class="pr" id="mapStatus">Зафиксировано мест: 0 из 5.</div>
      <div class="hint" id="mapHint" hidden></div>
    `;

    function renderMap() {
      const pCol = $('#mapPlacesCol');
      const eCol = $('#mapEventsCol');
      pCol.innerHTML = '<div class="map-col-head">МЕСТА ПРИКЛЮЧЕНИЯ</div>';
      eCol.innerHTML = '<div class="map-col-head">СОБЫТИЯ</div>';

      MAP_PAIRS.forEach((item) => {
        const isDone = Boolean(matched[item.id]);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'map-btn' + (!isDone && selPlace === item.id ? ' sel' : '') + (isDone ? ' done' : '');
        btn.disabled = isDone;
        btn.textContent = isDone ? `${item.place} ✓` : item.place;
        btn.addEventListener('click', () => {
          if (isDone) return;
          selPlace = item.id;
          SFX.play('click');
          checkMapPair();
          renderMap();
        });
        pCol.appendChild(btn);
      });

      EVENT_ORDER.forEach((evId) => {
        const item = MAP_PAIRS.find((x) => x.id === evId);
        const isDone = Boolean(matched[item.id]);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'map-btn' + (!isDone && selEvent === item.id ? ' sel' : '') + (isDone ? ' done' : '');
        btn.disabled = isDone;
        btn.textContent = isDone ? `${item.event} ✓` : item.event;
        btn.addEventListener('click', () => {
          if (isDone) return;
          selEvent = item.id;
          SFX.play('click');
          checkMapPair();
          renderMap();
        });
        eCol.appendChild(btn);
      });
    }

    function checkMapPair() {
      if (!selPlace || !selEvent) return;
      const pObj = MAP_PAIRS.find((x) => x.id === selPlace);
      if (selPlace === selEvent) {
        matched[selPlace] = true;
        SFX.play('ok');
        const nextFree = MAP_PAIRS.find((x) => !matched[x.id]);
        selPlace = nextFree ? nextFree.id : null;
        selEvent = null;
        const count = Object.keys(matched).length;
        $('#mapStatus').textContent = `Пара зафиксирована! Прогресс: ${count} из 5.`;

        if (count === MAP_PAIRS.length) {
          $('#mapBoard').classList.add('gold-lit');
          $('#mapStatus').textContent = 'Карта озарилась золотистым светом! Все пять мест связаны.';
          setTimeout(() => {
            tray.hidden = true;
            runDialogue([
              { who: 'Матя', emotion: 'Уверенность', text: 'Карта загорелась золотым светом — и рядом ожил старый передатчик!' },
              { who: 'Спанч Боб', text: 'Он может восстановить последнюю запись, если мы подадим питание и настроим частоту!' }
            ], () => {
              startMiniGame2Signal();
            });
          }, 1150);
        }
      } else {
        SFX.play('err');
        $('#mapBoard').classList.add('shake');
        setTimeout(() => $('#mapBoard').classList.remove('shake'), 350);
        $('#mapStatus').textContent = `Подсказка: вспомни, что именно случилось в локации «${pObj.place}», и выбери другое событие.`;
        selEvent = null;
      }
    }

    $('#bMapHint').addEventListener('click', () => {
      const next = MAP_PAIRS.find((x) => !matched[x.id]);
      if (!next) return;
      selPlace = next.id;
      renderMap();
      const hintEl = $('#mapHint');
      hintEl.hidden = false;
      hintEl.textContent = `Подсказка: «${next.place}» → «${next.event}».`;
      toast(`Подсказка: ${next.place} → ${next.event}`);
    });

    $('#bMapReset').addEventListener('click', () => {
      Object.keys(matched).forEach((k) => { delete matched[k]; });
      selPlace = MAP_PAIRS[0].id;
      selEvent = null;
      $('#mapBoard').classList.remove('gold-lit');
      $('#mapHint').hidden = true;
      SFX.play('click');
      renderMap();
      $('#mapStatus').textContent = 'Зафиксировано мест: 0 из 5.';
    });

    renderMap();
  }

  /* ---------- МИНИ-ИГРА №2: Последний сигнал (3 этапа) ---------- */
  function startMiniGame2Signal() {
    $('#hudTask').textContent = 'Мини-игра 2/3: Последний сигнал';
    // Этап 1: 4 переключателя, правильное положение: [true, false, true, true]
    const TARGET_SW = [true, false, true, true];
    const SW_NAMES = ['Контур А', 'Резерв Б', 'Антенна В', 'Архив Г'];
    let swState = [false, true, false, false];
    let stage = 1; // 1 = Питание, 2 = Частота, 3 = Передача
    const TARGET_FREQ = 74;
    let freqVal = 25;

    const tray = $('#tray');
    tray.hidden = false;

    function renderSignalStage() {
      if (stage === 1) {
        tray.innerHTML = `
          <div class="tt">Мини-игра №2 — «Последний сигнал» · Этап 1: Питание</div>
          <div class="tsub">Включи переключатели в правильное положение по схеме (А: ВКЛ, Б: ВЫКЛ, В: ВКЛ, Г: ВКЛ)</div>
          <div class="sig-stage">
            <div class="sig-switches" id="sigSwitches"></div>
          </div>
          <div class="sw-actions">
            <button type="button" class="mini-btn" id="bSigHint">Подсказка</button>
            <button type="button" class="mini-btn" id="bSigReset">Сброс</button>
          </div>
          <div class="pr" id="sigStatus">Настрой четыре переключателя питания.</div>
          <div class="hint" id="sigHint" hidden></div>
        `;

        const box = $('#sigSwitches');
        swState.forEach((isOn, idx) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'sig-sw' + (isOn ? ' on' : '');
          btn.innerHTML = `
            <span class="sig-lamp"></span>
            <span>${SW_NAMES[idx]}</span>
            <small>${isOn ? 'ВКЛ' : 'ВЫКЛ'} (нужно: ${TARGET_SW[idx] ? 'ВКЛ' : 'ВЫКЛ'})</small>
          `;
          btn.addEventListener('click', () => {
            swState[idx] = !swState[idx];
            SFX.play('click');
            if (swState.every((v, i) => v === TARGET_SW[i])) {
              SFX.play('ok');
              stage = 2;
              renderSignalStage();
            } else {
              renderSignalStage();
            }
          });
          box.appendChild(btn);
        });

        $('#bSigHint').addEventListener('click', () => {
          const wrong = swState.findIndex((v, i) => v !== TARGET_SW[i]);
          const h = $('#sigHint');
          h.hidden = false;
          if (wrong !== -1) {
            h.textContent = `Подсказка: переключи «${SW_NAMES[wrong]}» в положение ${TARGET_SW[wrong] ? 'ВКЛ' : 'ВЫКЛ'}.`;
          }
        });
        $('#bSigReset').addEventListener('click', () => {
          swState = [false, true, false, false];
          SFX.play('click');
          renderSignalStage();
        });
      } else if (stage === 2) {
        const diff = Math.abs(freqVal - TARGET_FREQ);
        const strength = Math.max(8, Math.min(100, Math.round(100 - diff * 1.45)));

        tray.innerHTML = `
          <div class="tt">Мини-игра №2 — «Последний сигнал» · Этап 2: Настройка частоты</div>
          <div class="tsub">Перемещай ползунок, чтобы поймать максимальный уровень сигнала (около ${TARGET_FREQ} МГц)</div>
          <div class="sig-stage">
            <div class="freq-wrap">
              <div>Частота: <b id="freqNum">${freqVal}</b> МГц · Сила сигнала: <b id="sigPct">${strength}%</b></div>
              <div class="freq-meter"><div class="freq-fill" id="freqFill" style="width:${strength}%"></div></div>
              <input type="range" min="10" max="100" value="${freqVal}" class="freq-slider" id="freqSlider" aria-label="Настройка частоты сигнала">
            </div>
          </div>
          <div class="sw-actions">
            <button type="button" class="mini-btn" id="bSigHint">Подсказка</button>
            <button type="button" class="mini-btn" id="bSigReset">Сброс</button>
          </div>
          <div class="pr" id="sigStatus">Двигай ползунок, пока индикатор сигнала не заполнится.</div>
          <div class="hint" id="sigHint" hidden></div>
        `;

        const slider = $('#freqSlider');
        slider.addEventListener('input', () => {
          freqVal = Number(slider.value);
          const d = Math.abs(freqVal - TARGET_FREQ);
          const pct = Math.max(8, Math.min(100, Math.round(100 - d * 1.45)));
          $('#freqNum').textContent = String(freqVal);
          $('#sigPct').textContent = `${pct}%`;
          $('#freqFill').style.width = `${pct}%`;

          if (d <= 2) {
            SFX.play('ok');
            stage = 3;
            renderSignalStage();
          }
        });

        $('#bSigHint').addEventListener('click', () => {
          const h = $('#sigHint');
          h.hidden = false;
          h.textContent = `Подсказка: установи ползунок на отметку ${TARGET_FREQ} МГц.`;
        });
        $('#bSigReset').addEventListener('click', () => {
          freqVal = 25;
          SFX.play('click');
          renderSignalStage();
        });
      } else if (stage === 3) {
        tray.innerHTML = `
          <div class="tt">Мини-игра №2 — «Последний сигнал» · Этап 3: Передача</div>
          <div class="tsub">Частота поймана! Запусти передачу данных, чтобы восстановить последнюю запись</div>
          <div class="sig-stage">
            <button type="button" class="act gold" id="bTransmit">ПЕРЕДАТЬ СИГНАЛ</button>
            <div class="tx-log" id="txLog"></div>
          </div>
          <div class="pr" id="sigStatus">Передатчик готов к отправке импульса.</div>
        `;

        $('#bTransmit').addEventListener('click', () => {
          const btn = $('#bTransmit');
          btn.disabled = true;
          const log = $('#txLog');
          SFX.play('ok');
          log.innerHTML = `<div class="cyan">СИГНАЛ ВОССТАНОВЛЕН</div>`;

          setTimeout(() => {
            log.innerHTML += `<div class="cyan">ИСТОЧНИК НАЙДЕН</div>`;
            SFX.play('click');
          }, 700);

          setTimeout(() => {
            log.innerHTML += `<div class="gold">ПОСЛЕДНЯЯ ЗАПИСЬ ДОСТУПНА</div>`;
            SFX.play('ok');
            $('#sigStatus').textContent = 'Передача завершена! Открываем последнюю запись…';
          }, 1400);

          setTimeout(() => {
            tray.hidden = true;
            runDialogue([
              { who: 'Матя', emotion: 'Любопытство', text: 'Последняя запись разблокирована! Смотрите — она распалась на четыре фрагмента нашего пути.' },
              { who: 'Патрик', text: 'Давайте сложим их по порядку, от самого начала!' }
            ], () => {
              startMiniGame3LastMemory();
            });
          }, 2500);
        });
      }
    }

    renderSignalStage();
  }

  /* ---------- МИНИ-ИГРА №3: Последнее воспоминание (4 фрагмента -> единое фото) ---------- */
  const MEMORY_SEQ = [
    {
      id: 0,
      title: '1. Первое знакомство с Бикини Боттом',
      svg: `<svg viewBox="0 0 120 74" width="100%" height="100%"><rect width="120" height="74" fill="#1b5fa8"/><ellipse cx="40" cy="48" rx="18" ry="26" fill="#f7a21b"/><circle cx="84" cy="44" r="14" fill="#ffd93b"/></svg>`
    },
    {
      id: 1,
      title: '2. Первые попытки вернуть праздник',
      svg: `<svg viewBox="0 0 120 74" width="100%" height="100%"><rect width="120" height="74" fill="#1d4487"/><polygon points="60,12 36,58 84,58" fill="#2e9b56"/><circle cx="60" cy="10" r="5" fill="#ffd93b"/></svg>`
    },
    {
      id: 2,
      title: '3. Поиски источника загадочного сигнала',
      svg: `<svg viewBox="0 0 120 74" width="100%" height="100%"><rect width="120" height="74" fill="#172f66"/><circle cx="60" cy="37" r="22" fill="none" stroke="#ffd966" stroke-width="2.5" stroke-dasharray="6 4"/><polygon points="60,22 73,46 47,46" fill="none" stroke="#7ce8ff" stroke-width="2.5"/></svg>`
    },
    {
      id: 3,
      title: '4. Обнаружение тайны украденных воспоминаний',
      svg: `<svg viewBox="0 0 120 74" width="100%" height="100%"><rect width="120" height="74" fill="#232963"/><rect x="34" y="14" width="52" height="46" rx="8" fill="rgba(124,232,255,.15)" stroke="#ffd966" stroke-width="2.5"/><circle cx="60" cy="37" r="8" fill="#ffd93b"/></svg>`
    }
  ];

  function startMiniGame3LastMemory() {
    $('#hudTask').textContent = 'Мини-игра 3/3: Последнее воспоминание';
    let order = [2, 0, 3, 1];
    let selectedIdx = null;
    let solved = false;

    const tray = $('#tray');
    tray.hidden = false;
    tray.innerHTML = `
      <div class="tt">Мини-игра №3 — «Последнее воспоминание»</div>
      <div class="tsub">Перетащи карточки или нажимай на две карточки, чтобы поменять их местами, затем нажми «Проверить»</div>
      <div class="seq-grid" id="seqGrid"></div>
      <div class="sw-actions">
        <button type="button" class="act" id="bSeqCheck">Проверить</button>
        <button type="button" class="mini-btn" id="bSeqHint">Подсказка</button>
        <button type="button" class="mini-btn" id="bSeqReset">Начать заново</button>
      </div>
      <div class="pr" id="seqStatus">Расположи все четыре фрагмента в хронологическом порядке (1 → 4).</div>
      <div class="hint" id="seqHint" hidden></div>
    `;

    function swapCards(a, b) {
      if (a === b || solved) return;
      const t = order[a];
      order[a] = order[b];
      order[b] = t;
      selectedIdx = null;
      SFX.play('click');
      renderSeq();
    }

    function renderSeq() {
      const grid = $('#seqGrid');
      grid.innerHTML = '';
      grid.classList.toggle('merged', solved);

      order.forEach((fragId, idx) => {
        const item = MEMORY_SEQ[fragId];
        const card = document.createElement('div');
        card.className = 'seq-card' + (selectedIdx === idx ? ' sel' : '');
        card.dataset.idx = String(idx);
        card.innerHTML = `
          <span class="seq-num">Позиция ${idx + 1}</span>
          <div class="seq-art">${item.svg}</div>
          <div>${item.title}</div>
        `;

        card.addEventListener('click', () => {
          if (solved) return;
          if (selectedIdx === null) {
            selectedIdx = idx;
            SFX.play('click');
            renderSeq();
          } else if (selectedIdx === idx) {
            selectedIdx = null;
            SFX.play('click');
            renderSeq();
          } else {
            swapCards(selectedIdx, idx);
          }
        });

        if (!solved) {
          let dragging = false;
          card.addEventListener('pointerdown', (e) => {
            if (e.pointerType === 'mouse' && e.button !== 0) return;
            dragging = true;
            card.setPointerCapture(e.pointerId);
          });
          card.addEventListener('pointerup', (e) => {
            if (!dragging) return;
            dragging = false;
            card.style.visibility = 'hidden';
            const hit = document.elementFromPoint(e.clientX, e.clientY);
            card.style.visibility = '';
            const targetCard = hit ? hit.closest('.seq-card') : null;
            if (targetCard) {
              const targetIdx = Number(targetCard.dataset.idx);
              if (!Number.isNaN(targetIdx) && targetIdx !== idx) {
                swapCards(idx, targetIdx);
              }
            }
          });
        }

        grid.appendChild(card);
      });
    }

    $('#bSeqCheck').addEventListener('click', () => {
      if (solved) return;
      const isOk = order.every((v, i) => v === i);
      if (isOk) {
        solved = true;
        SFX.play('ok');
        renderSeq();
        $('#seqStatus').textContent = 'Четыре фрагмента соединились в единую фотографию праздничного Бикини Боттом!';
        setTimeout(() => {
          tray.hidden = true;
          startScene2MonitorSilhouette();
        }, 1300);
      } else {
        SFX.play('err');
        $('#seqGrid').classList.add('shake');
        setTimeout(() => $('#seqGrid').classList.remove('shake'), 350);
        const wrongPos = order.findIndex((v, i) => v !== i);
        $('#seqStatus').textContent = `Пока не совсем точно: проверь позицию ${wrongPos + 1} (должен стоять фрагмент «${MEMORY_SEQ[wrongPos].title}»).`;
      }
    });

    $('#bSeqHint').addEventListener('click', () => {
      const wrongPos = order.findIndex((v, i) => v !== i);
      const h = $('#seqHint');
      h.hidden = false;
      if (wrongPos === -1) {
        h.textContent = 'Все карточки уже стоят по порядку — нажми «Проверить»!';
      } else {
        h.textContent = `Подсказка: на позиции ${wrongPos + 1} должна быть карточка «${MEMORY_SEQ[wrongPos].title}».`;
      }
    });

    $('#bSeqReset').addEventListener('click', () => {
      order = [2, 0, 3, 1];
      selectedIdx = null;
      solved = false;
      $('#seqHint').hidden = true;
      SFX.play('click');
      renderSeq();
      $('#seqStatus').textContent = 'Расположи все четыре фрагмента в хронологическом порядке (1 → 4).';
    });

    renderSeq();
  }

  /* ---------- СЦЕНА 2: «Тот, кто помнит» (центральный монитор) ---------- */
  function startScene2MonitorSilhouette() {
    $('#hudTask').textContent = 'Сцена 2: Тот, кто помнит';
    const modal = $('#monitorModal');
    const sil = $('#silhouetteGroup');
    const cap = $('#monCaption');
    const btn = $('#bMonAction');

    sil.setAttribute('opacity', '0');
    cap.textContent = 'ВХОДЯЩИЙ КАНАЛ ОБСЕРВАТОРИИ…';
    btn.hidden = true;
    modal.hidden = false;
    SFX.play('ok');

    setTimeout(() => {
      sil.setAttribute('opacity', '0.92');
      cap.textContent = 'НА СВЯЗИ: НЕИЗВЕСТНЫЙ СИЛУЭТ';
      btn.textContent = 'Выслушать';
      btn.hidden = false;
      btn.onclick = () => {
        btn.hidden = true;
        modal.hidden = true;
        runDialogue([
          { who: 'Неизвестный силуэт', text: 'Вы всё-таки добрались сюда.' },
          { who: 'Матя', emotion: 'Серьёзность', text: 'Кто вы?' },
          { who: 'Неизвестный силуэт', text: 'Я лишь тот, кто помнит.' },
          { who: 'Спанч Боб', text: 'Что произошло с Новым годом?' },
          { who: 'Неизвестный силуэт', text: 'Вы восстановили только одну часть истории. Остальное было разделено.' },
          { who: 'Матя', emotion: 'Удивление', text: 'Значит, всё это время мы искали не просто потерянный праздник?' },
          { who: 'Неизвестный силуэт', text: 'Вы искали то, что связывает гораздо больше, чем один мир.' }
        ], () => {
          showMonitorShutdown();
        });
      };
    }, 1050);
  }

  function showMonitorShutdown() {
    const modal = $('#monitorModal');
    const sil = $('#silhouetteGroup');
    const cap = $('#monCaption');
    const led = $('#monLed');
    const btn = $('#bMonAction');

    led.classList.add('gold');
    sil.setAttribute('opacity', '0.45');
    cap.textContent = '«СЛЕДУЮЩИЙ ПУТЬ ЛЕЖИТ ЗА ПРЕДЕЛАМИ ЭТОГО МИРА»';
    modal.hidden = false;
    btn.hidden = true;
    SFX.play('ok');

    setTimeout(() => {
      sil.setAttribute('opacity', '0');
      cap.textContent = 'СИГНАЛ ЗАВЕРШЁН · МОНИТОР ОТКЛЮЧЁН';
    }, 1500);

    setTimeout(() => {
      modal.hidden = true;
      startScene3ReturnHome();
    }, 2600);
  }

  /* ---------- СЦЕНА 3: Возвращение домой (Центральная площадь Бикини Боттом) ---------- */
  function startScene3ReturnHome() {
    $('#world').style.transform = 'translateX(-50%)';
    $('#hudTask').textContent = 'Сцена 3: Возвращение домой';
    placeCast(420, 660, 1180);
    SFX.playCalmHolidayTheme();

    runDialogue([
      { who: 'Спанч Боб', text: 'Посмотрите на площадь! Все праздничные огни снова зажглись, и Новый год вернулся в Бикини Боттом!' },
      { who: 'Спанч Боб', text: 'Матя, мы бы никогда не справились без тебя!' },
      { who: 'Патрик', text: 'А теперь можно наконец-то праздновать?' },
      { who: 'Матя', emotion: 'Теплота', text: 'Конечно, Патрик! Посмотрите, как уютно светится вся Конч-стрит и наша большая ёлка.' },
      { who: 'Матя', emotion: 'Теплота', text: 'Я буду скучать по вам. Это приключение точно останется в моей памяти.' },
      { who: 'Спанч Боб', text: 'И в нашей тоже! Ты всегда будешь желанным гостем в Бикини Боттом.' },
      { who: 'Патрик', text: 'Только в следующий раз приходи с едой!' },
      { who: 'Матя', emotion: 'Уверенность', text: 'Обещаю! Обязательно загляну к вам в Красти Крабс.' }
    ], () => {
      startScene4LastCardAndPortal();
    });
  }

  /* ---------- СЦЕНА 4: Последняя карточка №014 и золотой портал ---------- */
  function startScene4LastCardAndPortal() {
    $('#hudTask').textContent = 'Сцена 4: Золотой портал';
    const portal = $('#goldenPortalGroup');
    if (portal) {
      portal.style.transition = 'opacity 1s ease';
      portal.setAttribute('opacity', '1');
    }
    SFX.play('ok');

    const cardModal = $('#cardModal');
    const goldCard = $('#goldCard');
    const btn = $('#bCardPortal');

    goldCard.classList.remove('flipped');
    cardModal.hidden = false;

    goldCard.onclick = () => {
      goldCard.classList.toggle('flipped');
      SFX.play('click');
    };

    btn.onclick = () => {
      cardModal.hidden = true;
      runDialogue([
        { who: 'Матя', emotion: 'Любопытство', text: 'Интересно… Что же находится по ту сторону?' },
        { who: 'Спанч Боб', text: 'Узнаешь совсем скоро!' },
        { who: 'Патрик', text: 'Не забудь нас!' },
        { who: 'Матя', emotion: 'Теплота', text: 'Никогда не забуду. До встречи, друзья!' }
      ], () => {
        // Матя проходит через золотой портал
        $('#matG').style.transform = 'translate(800px,840px)';
        setTimeout(() => {
          $('#matG').style.opacity = '0';
          if (animEnabled) $('#portalFlash').classList.add('on');
          SFX.play('ok');
        }, 750);

        setTimeout(() => {
          $('#portalFlash').classList.remove('on');
          if (portal) portal.setAttribute('opacity', '0');
          startFinalCreditsSequence();
        }, 1550);
      });
    };
  }

  /* ---------- 9. Финальные титры первой части ---------- */
  function startFinalCreditsSequence() {
    $('#hud').hidden = true;
    const overlay = $('#creditsOverlay');
    const box = $('#creditsBox');
    box.innerHTML = '';
    overlay.hidden = false;

    const lines = [
      { text: 'КОНЕЦ ПЕРВОГО ПРИКЛЮЧЕНИЯ', cls: 'gold' },
      { text: 'БИКИНИ БОТТОМ', cls: 'cyan' },
      { text: '14 ГЛАВ ПРОЙДЕНО', cls: '' },
      { text: 'НО ИСТОРИЯ ЕЩЁ НЕ ЗАКОНЧЕНА…', cls: '' },
      { text: 'ПРОДОЛЖЕНИЕ СЛЕДУЕТ', cls: 'gold' },
      { text: 'ГЛАВА 15 — НОВАЯ ИСТОРИЯ', cls: 'cyan' }
    ];

    lines.forEach((item, idx) => {
      setTimeout(() => {
        const div = document.createElement('div');
        div.className = `cred-line ${item.cls}`.trim();
        div.textContent = item.text;
        box.appendChild(div);
        SFX.play('click');
      }, idx * 850);
    });

    setTimeout(() => {
      Bridge.saveProgress({
        chapter: 14,
        title: 'Тот, кто помнит',
        arc: 'Бикини Боттом (Финал первой части)',
        completed: true,
        record: '014',
        nextChapter: 15,
        nextChapterTitle: 'Новая история',
        timestamp: Date.now()
      });
      $('#blackout').classList.add('on');
      setTimeout(() => {
        overlay.hidden = true;
        $('#blackout').classList.remove('on');
        $('#end').hidden = false;
      }, 950);
    }, lines.length * 850 + 1300);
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
    renderChapter14World();
    startScene1Observatory();
  });
  $('#bMenuBack').addEventListener('click', () => Bridge.goMenu());
  $('#bHudMenu').addEventListener('click', () => Bridge.goMenu());
  $('#bMenu').addEventListener('click', () => { location.href = '../chapter15/index.html'; });
  $('#bAgain').addEventListener('click', () => location.reload());
})();
