(() => {
  'use strict';

  const $ = (s) => document.querySelector(s);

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
      writeJSON('ch26_progress', payload);
      try {
        if (window.parent && window.parent !== window && typeof window.parent.onChapterCompleted === 'function') {
          window.parent.onChapterCompleted(26, payload);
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
          window.parent.loadChapter(27);
          return;
        }
      } catch {}
      location.href = '../chapter27/index.html';
    }
  };

  /* ---------- Футуристическое звуковое оформление ---------- */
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
    tone(freq, dur, type = 'sine', vol = 0.025, slideTo = null) {
      const ctx = this.getCtx();
      if (!ctx) return;
      try {
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
        gain.gain.setValueAtTime(vol, now);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + dur + 0.01);
      } catch {}
    },
    blip() { this.tone(680, 0.032, 'sine', 0.015); },
    portal() {
      this.tone(280, 0.28, 'sine', 0.03, 760);
      setTimeout(() => this.tone(520, 0.34, 'triangle', 0.024, 980), 140);
    },
    clickOk() {
      this.tone(523.25, 0.12, 'triangle', 0.026);
      setTimeout(() => this.tone(659.25, 0.15, 'triangle', 0.026), 95);
    },
    clickErr() {
      this.tone(210, 0.16, 'sawtooth', 0.022, 150);
    },
    fanfare() {
      this.tone(440, 0.16, 'triangle', 0.028);
      setTimeout(() => this.tone(554.37, 0.16, 'triangle', 0.028), 140);
      setTimeout(() => this.tone(659.25, 0.22, 'triangle', 0.028), 280);
      setTimeout(() => this.tone(880, 0.36, 'sine', 0.028), 420);
    }
  };

  let toastTimer;
  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2800);
  }

  function showSysNotify(title, body) {
    const box = $('#sysNotify');
    $('#snTitle').textContent = title;
    $('#snBody').textContent = body;
    box.hidden = false;
  }
  $('#bSnClose').addEventListener('click', () => { $('#sysNotify').hidden = true; });

  /* ---------- Эмоции Мати ---------- */
  const MATYA_EMOTIONS = {
    'Удивление': { brows: 'M-33 -274Q-20 -282 -9 -274|M9 -274Q20 -282 33 -274', mouth: 'M-10 -217A10 12 0 1 0 10 -217A10 12 0 1 0 -10 -217' },
    'Любопытство': { brows: 'M-33 -272Q-20 -279 -9 -271|M9 -276Q20 -285 33 -276', mouth: 'M-15 -218Q0 -208 15 -218' },
    'Уверенность': { brows: 'M-33 -270L-9 -264|M9 -264L33 -270', mouth: 'M-18 -219Q2 -207 20 -221' }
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
  /* ---------- Анимации, эмоции и присутствие Уилбура Робинсона ---------- */
  const WILBUR_EMOTIONS = {
    'Энергичный': {
      brows: 'M-31 -295 Q-18 -305 -7 -294|M7 -297 Q20 -307 33 -295',
      mouth: 'M-16 -249 Q2 -234 21 -251',
      cls: 'react-joy'
    },
    'Удивление': {
      brows: 'M-32 -300 Q-18 -309 -7 -299|M7 -299 Q20 -309 32 -300',
      mouth: 'M-7 -247 A7 9 0 1 0 7 -247 A7 9 0 1 0 -7 -247',
      cls: 'react-surprised'
    },
    'Любопытство': {
      brows: 'M-31 -294 Q-18 -301 -7 -293|M7 -301 Q20 -310 33 -300',
      mouth: 'M-12 -246 Q2 -240 15 -247',
      cls: ''
    },
    'Радость': {
      brows: 'M-31 -296 Q-18 -304 -7 -296|M7 -296 Q20 -304 31 -296',
      mouth: 'M-18 -250 Q2 -231 20 -250',
      cls: 'react-joy'
    }
  };

  function setWilburMood(mood, withPop = false) {
    const el = $('#wilburCast');
    if (!el || el.hidden) return;
    const cfg = WILBUR_EMOTIONS[mood] || WILBUR_EMOTIONS['Энергичный'];
    const [b1, b2] = cfg.brows.split('|');
    const brows = $('#wBrows').querySelectorAll('path');
    if (brows[0]) brows[0].setAttribute('d', b1);
    if (brows[1]) brows[1].setAttribute('d', b2);
    $('#wMouth').setAttribute('d', cfg.mouth);

    el.classList.remove('react-surprised', 'react-joy', 'enter-pop');
    void el.offsetWidth;
    if (cfg.cls) el.classList.add(cfg.cls);
    if (withPop && animEnabled) el.classList.add('enter-pop');
  }

  function placeWilbur(opts = {}) {
    const el = $('#wilburCast');
    if (!el) return;
    const show = Boolean(opts.show);
    const wasHidden = el.hidden;
    el.hidden = !show;
    if (!show) {
      el.classList.remove('speaking', 'react-surprised', 'react-joy', 'enter-pop');
      return;
    }
    if (opts.right) el.style.right = opts.right;
    if (opts.left) {
      el.style.left = opts.left;
      el.style.right = 'auto';
    } else {
      el.style.left = 'auto';
    }
    setWilburMood(opts.mood || 'Энергичный', wasHidden || Boolean(opts.pop));
  }

  $('#wilburCast').addEventListener('click', () => {
    setWilburMood('Энергичный', false);
    SFX.clickOk();
    const lines = [
      'Уилбур: «Держись крепче, Матя — в нашем будущем скучно не бывает!»',
      'Уилбур: «Заметила, как здорово всё устроено? Главное — не останавливаться на достигнутом!»',
      'Уилбур: «Если что-то пошло не так, значит, мы как раз на верном пути!»'
    ];
    toast(lines[Math.floor(Math.random() * lines.length)]);
  });


  /* ---------- Состояние главы 26 ---------- */
  const state = {
    episode: 1,
    cityZones: new Set(),
    foundParts: new Set(),
    installedSlots: {},
    selectedPart: null,
    houseRooms: new Set(),
    houseClues: new Set(),
    seqOrder: []
  };

  /* ---------- Диалоги с анимацией печати текста ---------- */
  let dlgQueue = [];
  let onDlgFinish = null;
  let waitingChoice = false;
  let currentLine = null;
  let typeTimer = null;
  let isTyping = false;

  function stopTyping() {
    if (typeTimer) {
      clearTimeout(typeTimer);
      typeTimer = null;
    }
    isTyping = false;
  }

  function revealChoices() {
    if (!currentLine || !Array.isArray(currentLine.choices) || !currentLine.choices.length) return;
    const box = $('#choices');
    box.innerHTML = '';
    waitingChoice = true;
    $('#nx').hidden = true;
    box.hidden = false;
    currentLine.choices.forEach((ch) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'choice-btn';
      btn.textContent = ch.label;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        waitingChoice = false;
        box.hidden = true;
        $('#nx').hidden = false;
        if (ch.reply) dlgQueue.unshift(ch.reply);
        nextLine();
      });
      box.appendChild(btn);
    });
  }

  function animateText(fullText) {
    stopTyping();
    const txtEl = $('#txt');
    if (!animEnabled || !fullText) {
      txtEl.textContent = fullText || '';
      revealChoices();
      return;
    }
    txtEl.textContent = '';
    isTyping = true;
    let i = 0;

    function step() {
      if (!isTyping) return;
      i += 1;
      txtEl.textContent = fullText.slice(0, i);
      if (i % 4 === 1) SFX.blip();

      if (i < fullText.length) {
        const ch = fullText[i - 1];
        const delay = /[.!?…]/.test(ch) ? 80 : /[,;:—-]/.test(ch) ? 45 : 21;
        typeTimer = setTimeout(step, delay);
      } else {
        isTyping = false;
        typeTimer = null;
        revealChoices();
      }
    }
    typeTimer = setTimeout(step, 20);
  }

  function runDialogue(lines, doneCb) {
    stopTyping();
    dlgQueue = lines.slice();
    onDlgFinish = doneCb || null;
    waitingChoice = false;
    currentLine = null;
    $('#choices').hidden = true;
    $('#dlg').hidden = false;
    nextLine();
  }

  function nextLine() {
    if (isTyping && currentLine) {
      stopTyping();
      $('#txt').textContent = currentLine.text || '';
      revealChoices();
      return;
    }
    if (waitingChoice) return;
    if (!dlgQueue.length) {
      stopTyping();
      currentLine = null;
      $('#dlg').hidden = true;
      setMatyaEmotion(null);
      if ($('#wilburCast')) $('#wilburCast').classList.remove('speaking');
      const cb = onDlgFinish;
      onDlgFinish = null;
      if (cb) cb();
      return;
    }
    const line = dlgQueue.shift();
    currentLine = line;
    const dlg = $('#dlg');
    dlg.className = line.who === 'Матя' ? 'matya' : line.who === 'Уилбур' ? 'wilbur' : '';
    $('#who').textContent = line.who;
    $('#choices').hidden = true;
    $('#nx').hidden = false;

    const wEl = $('#wilburCast');
    if (line.who === 'Матя') {
      setMatyaEmotion(line.emotion || 'Любопытство');
      if (wEl) wEl.classList.remove('speaking');
    } else if (line.who === 'Уилбур') {
      setMatyaEmotion(null);
      if (wEl && !wEl.hidden) {
        wEl.classList.add('speaking');
        setWilburMood(line.emotion || 'Энергичный', false);
      }
    } else {
      setMatyaEmotion(null);
      if (wEl) wEl.classList.remove('speaking');
    }
    animateText(line.text || '');
  }

  $('#dlg').addEventListener('click', nextLine);

  /* ---------- Управление видимостью панелей и декораций ---------- */
  function openTaskPanel(html) {
    const p = $('#epPanel');
    p.innerHTML = html;
    p.hidden = false;
    $('#actionDock').hidden = true;
    const minBtn = p.querySelector('#bMinPanel');
    if (minBtn) {
      minBtn.addEventListener('click', () => {
        p.hidden = true;
        $('#actionDock').hidden = false;
      });
    }
  }

  $('#bOpenTask').addEventListener('click', () => {
    $('#epPanel').hidden = false;
    $('#actionDock').hidden = true;
  });

  function setLocation(mode) {
    const stage = $('#worldStage');
    const isHouse = mode === 'house';
    $('#cityBackdrop').hidden = isHouse;
    $('#houseBackdrop').hidden = !isHouse;
    stage.classList.toggle('anomaly-glitch', mode === 'anomaly');
  }

  /* =========================================================
     ЭПИЗОД 1. ПРИБЫТИЕ В БУДУЩЕЕ
     ========================================================= */
  const CITY_ZONES = [
    { id: 'skyline', ico: '🏙️', title: 'Небоскрёбы-тюльпаны', desc: 'Башни с прозрачными куполами и монорельсовыми кольцами высоко над землёй.' },
    { id: 'traffic', ico: '🛸', title: 'Воздушный поток', desc: 'Аэромобили в стеклянных пузырях плавно скользят по световым трассам.' },
    { id: 'chrono', ico: '🕰️', title: 'Городской хроно-узел', desc: 'Странный механизм на краю площади мигает и сбивается с ритма.' }
  ];

  function startEpisode1Arrival() {
    state.episode = 1;
    state.cityZones.clear();
    setLocation('city');
    $('#propTimeMachine').hidden = true;
    $('#propChronoCore').hidden = true;
    $('#wilburCast').hidden = true;
    $('#hudEp').textContent = 'Эпизод 1/6: Прибытие в будущее';
    $('#missionBadge').textContent = 'WORLD 01 — THE FUTURE · ПАНОРАМА ГОРОДА';
    $('#counterBadge').textContent = 'Осмотрено зон: 0/3';

    // Короткая анимационная сцена активации устройства и прибытия
    const flash = $('#portalFlash');
    $('#portalBadge').textContent = 'WORLD 01 — THE FUTURE';
    $('#trollPreview').hidden = true;
    flash.hidden = false;
    SFX.portal();

    setTimeout(() => {
      flash.hidden = true;
      showSysNotify('МЕЖПРОСТРАНСТВЕННОЕ УСТРОЙСТВО', 'МАРШРУТ ВЫБРАН: WORLD 01 — THE FUTURE');
      runDialogue([
        { who: 'Матя', emotion: 'Удивление', text: 'Ого! Летающие пузыре-машины, башни до самых облаков и монорельс прямо в небе! Куда это я попала?' },
        { who: 'Матя', emotion: 'Любопытство', text: 'Нужно осмотреть площадку: здесь точно есть какой-то необычный механизм.' }
      ], () => {
        renderEpisode1Explore();
      });
    }, 1150);
  }

  function renderEpisode1Explore() {
    const done = state.cityZones.size === 3;
    $('#counterBadge').textContent = `Осмотрено зон: ${state.cityZones.size}/3`;
    openTaskPanel(`
      <div class="ep-head-row">
        <div class="ep-title">Эпизод 1 — Панорама города будущего</div>
        <button type="button" class="ep-min-btn" id="bMinPanel">Свернуть и рассмотреть город</button>
      </div>
      <div class="ep-sub">Изучи городскую площадку и проверь странно работающий временной механизм на краю площади:</div>
      <div class="cards-grid" id="cityCards"></div>
      <div class="ep-btns">
        <button type="button" class="btn-f orange" id="bToEp2" ${!done ? 'disabled' : ''}>Подойти к машине времени</button>
      </div>
      <div class="ep-feedback">${done ? 'На краю площадки обнаружена повреждённая машина времени!' : 'Осмотри все три сектора городской площадки.'}</div>
    `);

    const grid = $('#cityCards');
    CITY_ZONES.forEach((z) => {
      const visited = state.cityZones.has(z.id);
      const card = document.createElement('div');
      card.className = 'f-card' + (visited ? ' done' : '');
      card.innerHTML = `
        <div>
          <div class="f-card-ico">${z.ico}</div>
          <div class="f-card-title">${z.title}</div>
          <div class="f-card-desc">${z.desc}</div>
        </div>
        <button type="button" class="btn-f ${visited ? 'sec' : ''}">${visited ? 'Осмотрено ✓' : 'Осмотреть'}</button>
      `;
      card.querySelector('button').addEventListener('click', () => {
        state.cityZones.add(z.id);
        SFX.clickOk();
        if (z.id === 'chrono') {
          $('#propTimeMachine').hidden = false;
          toast('Обнаружена повреждённая машина времени!');
        }
        renderEpisode1Explore();
      });
      grid.appendChild(card);
    });

    $('#bToEp2').addEventListener('click', () => {
      if (!done) return;
      SFX.clickOk();
      $('#epPanel').hidden = true;
      startEpisode2TimeMachine();
    });
  }

  /* =========================================================
     ЭПИЗОД 2. НЕИСПРАВНАЯ МАШИНА ВРЕМЕНИ
     ========================================================= */
  const TM_PARTS = [
    { id: 'flux', name: 'Хроно-катушка потока', where: 'У опоры монорельса', slot: 'slot_flux', slotLabel: 'Гнездо темпорального потока' },
    { id: 'gyro', name: 'Грави-гироскоп купола', where: 'Возле посадочного маяка', slot: 'slot_gyro', slotLabel: 'Стабилизатор стеклянного купола' },
    { id: 'cell', name: 'Ячейка тахионной энергии', where: 'У пульсирующего генератора', slot: 'slot_cell', slotLabel: 'Отсек питания двигателя' }
  ];
  const DECOY_PART = { id: 'toaster', name: 'Авто-тостер с пропеллером', where: 'На скамье изобретателя', slot: null };

  function startEpisode2TimeMachine() {
    state.episode = 2;
    state.foundParts.clear();
    state.installedSlots = {};
    state.selectedPart = null;
    $('#propTimeMachine').hidden = false;
    placeWilbur({ show: true, right: '11%', mood: 'Удивление', pop: true });
    $('#hudEp').textContent = 'Эпизод 2/6: Неисправная машина времени';
    $('#missionBadge').textContent = 'МАШИНА ВРЕМЕНИ · ПОИСК И РЕМОНТ';
    runDialogue([
      { who: 'Уилбур', emotion: 'Удивление', text: 'Эй! Смотри-ка, кто тут копается возле моего хроно-купола! Я Уилбур Робинсон — и похоже, эта машина времени решила устроить перерыв!' },
      {
        who: 'Матя',
        emotion: 'Любопытство',
        text: 'Привет, Уилбур! Я Матя. Я уже нашла площадку, а теперь хочу вернуть машине времени нормальный ход.',
        choices: [
          {
            label: '«Подскажешь, какие детали ей нужны?»',
            reply: { who: 'Уилбур', emotion: 'Энергичный', text: 'Конечно! Бери хроно-катушку, грави-гироскоп и тахионную ячейку — а летающий тостер оставь для завтрака!' }
          },
          {
            label: '«Справимся вместе — я быстро разбираюсь!»',
            reply: { who: 'Уилбур', emotion: 'Радость', text: 'Вот это настрой! Ставь детали в нужные отсеки, а я подержу диагностику наготове.' }
          }
        ]
      }
    ], () => {
      renderEpisode2Step();
    });
  }

  function renderEpisode2Step() {
    const foundCount = state.foundParts.size;
    const installedCount = Object.keys(state.installedSlots).length;
    $('#counterBadge').textContent = `Детали: ${foundCount}/3 · Установлено: ${installedCount}/3`;

    if (foundCount < 3) {
      const searchPool = [...TM_PARTS, DECOY_PART];
      openTaskPanel(`
        <div class="ep-head-row">
          <div class="ep-title">Эпизод 2 — Поиск компонентов машины времени (${foundCount}/3)</div>
          <button type="button" class="ep-min-btn" id="bMinPanel">Свернуть</button>
        </div>
        <div class="ep-sub">Машина времени с прозрачным куполом повреждена. Найди три подходящих компонента на площадке (лишний бытовой прибор брать не обязательно):</div>
        <div class="cards-grid" id="partsSearchGrid"></div>
        <div class="ep-feedback" id="e2Feed">Собрано подходящих деталей: ${foundCount} из 3.</div>
      `);

      const grid = $('#partsSearchGrid');
      searchPool.forEach((item) => {
        const isValid = Boolean(item.slot);
        const got = state.foundParts.has(item.id);
        const card = document.createElement('div');
        card.className = 'f-card' + (got ? ' done' : '');
        card.innerHTML = `
          <div>
            <div class="f-card-title">${item.name}</div>
            <div class="f-card-desc">Место: ${item.where}</div>
          </div>
          <button type="button" class="btn-f ${got ? 'sec' : ''}" ${got ? 'disabled' : ''}>${got ? 'Взято ✓' : 'Проверить деталь'}</button>
        `;
        card.querySelector('button').addEventListener('click', () => {
          if (!isValid) {
            SFX.clickErr();
            $('#e2Feed').textContent = 'Это летающий авто-тостер! Весёлое изобретение, но для машины времени не подходит.';
            return;
          }
          state.foundParts.add(item.id);
          SFX.clickOk();
          renderEpisode2Step();
        });
        grid.appendChild(card);
      });
      return;
    }

    // Этап установки деталей (поддерживает и перетаскивание Drag&Drop, и нажатие/тап)
    const allInstalled = installedCount === 3;
    openTaskPanel(`
      <div class="ep-head-row">
        <div class="ep-title">Эпизод 2 — Сборка и диагностика машины времени</div>
        <button type="button" class="ep-min-btn" id="bMinPanel">Свернуть</button>
      </div>
      <div class="ep-sub">Перетащи каждую деталь в подходящий слот или выбери деталь слева и нажми на нужный слот справа:</div>
      <div class="repair-bench">
        <div class="bench-col">
          <div class="bench-col-title">Найденные компоненты</div>
          <div id="partsList"></div>
        </div>
        <div class="bench-col">
          <div class="bench-col-title">Отсеки машины времени</div>
          <div id="slotsList"></div>
        </div>
      </div>
      <div class="ep-btns">
        <button type="button" class="btn-f green" id="bRunDiag" ${!allInstalled ? 'disabled' : ''}>Запустить диагностическую систему</button>
      </div>
      <div class="ep-feedback" id="diagFeed">${allInstalled ? 'Все 3 компонента на месте! Запусти диагностику.' : 'Установи все три компонента в соответствующие гнезда.'}</div>
    `);

    const pList = $('#partsList');
    TM_PARTS.forEach((pt) => {
      const used = Boolean(state.installedSlots[pt.slot]);
      const el = document.createElement('div');
      el.className = 'part-chip' + (used ? ' used' : state.selectedPart === pt.id ? ' selected' : '');
      el.draggable = !used;
      el.innerHTML = `<span>${pt.name}</span><span>${used ? '✓' : '⇄'}</span>`;
      if (!used) {
        el.addEventListener('click', () => {
          state.selectedPart = state.selectedPart === pt.id ? null : pt.id;
          renderEpisode2Step();
        });
        el.addEventListener('dragstart', (e) => {
          state.selectedPart = pt.id;
          try { e.dataTransfer.setData('text/plain', pt.id); } catch {}
        });
      }
      pList.appendChild(el);
    });

    const sList = $('#slotsList');
    TM_PARTS.forEach((pt) => {
      const filled = Boolean(state.installedSlots[pt.slot]);
      const slotEl = document.createElement('div');
      slotEl.className = 'slot-box' + (filled ? ' filled' : '');
      slotEl.innerHTML = `<span>${pt.slotLabel}</span><span>${filled ? pt.name + ' ✓' : '[Пусто]'}</span>`;

      const tryInstall = (partId) => {
        if (filled || !partId) return;
        if (partId !== pt.id) {
          SFX.clickErr();
          $('#diagFeed').textContent = 'Этот компонент не подходит к данному разъёму — подбери правильный отсек!';
          return;
        }
        state.installedSlots[pt.slot] = partId;
        state.selectedPart = null;
        SFX.clickOk();
        setWilburMood('Радость', false);
        toast(`Уилбур: «Отлично встал — ${pt.name} на месте!»`);
        renderEpisode2Step();
      };

      slotEl.addEventListener('click', () => tryInstall(state.selectedPart));
      slotEl.addEventListener('dragover', (e) => { e.preventDefault(); slotEl.classList.add('over'); });
      slotEl.addEventListener('dragleave', () => slotEl.classList.remove('over'));
      slotEl.addEventListener('drop', (e) => {
        e.preventDefault();
        slotEl.classList.remove('over');
        let pid = state.selectedPart;
        try { pid = e.dataTransfer.getData('text/plain') || pid; } catch {}
        tryInstall(pid);
      });
      sList.appendChild(slotEl);
    });

    $('#bRunDiag').addEventListener('click', () => {
      if (!allInstalled) return;
      SFX.portal();
      $('#tmLabel').textContent = 'МАШИНА ВРЕМЕНИ · ОНЛАЙН';
      openTaskPanel(`
        <div class="ep-title">Диагностика машины времени</div>
        <div class="dev-screen">
          <div>TIME VEHICLE SYSTEMS: ONLINE</div>
          <div>CHRONO-STABILIZER: ACTIVE</div>
          <div class="warn-txt" style="margin-top:6px">WARNING: TEMPORAL ANOMALY DETECTED IN CITY CORE!</div>
        </div>
        <div class="ep-sub">Двигатели машины времени мягко загудели, но экран диагностики предупредил о временной аномалии в городе!</div>
        <div class="ep-btns">
          <button type="button" class="btn-f orange" id="bToEp3">Обернуться на звук шагов</button>
        </div>
      `);
      showSysNotify('ДИАГНОСТИКА', 'TEMPORAL ANOMALY DETECTED IN CITY CORE!');
      $('#bToEp3').addEventListener('click', () => {
        $('#epPanel').hidden = true;
        startEpisode3Wilbur();
      });
    });
  }

  /* =========================================================
     ЭПИЗОД 3. ВСТРЕЧА С УИЛБУРОМ
     ========================================================= */
  function startEpisode3Wilbur() {
    state.episode = 3;
    placeWilbur({ show: true, right: '13%', mood: 'Энергичный', pop: false });
    $('#hudEp').textContent = 'Эпизод 3/6: Разговор с Уилбуром';
    $('#missionBadge').textContent = 'УИЛБУР РОБИНСОН · ДИАЛОГ';
    $('#counterBadge').textContent = 'Эпизод 3/6';
    SFX.clickOk();

    runDialogue([
      { who: 'Уилбур', emotion: 'Любопытство', text: 'Слушай, Матя, а ты здорово управляешься с техникой. И всё-таки — как ты попала в наш город из другого измерения?' },
      {
        who: 'Матя',
        emotion: 'Уверенность',
        text: 'У меня есть межпространственное устройство — оно открывает переходы между разными мирами.',
        choices: [
          {
            label: '«Я ищу, почему миры и время ведут себя странно»',
            reply: { who: 'Уилбур', emotion: 'Энергичный', text: 'Ха! Значит, у нас общая тема — только у нас здесь ещё и события кое-где повторяются по кругу!' }
          },
          {
            label: '«Твой город выглядит потрясающе, хоть и сбоит»',
            reply: { who: 'Уилбур', emotion: 'Радость', text: 'Согласен на все сто! Наше будущее крутое, но хроно-система явно нуждается в починке.' }
          }
        ]
      },
      { who: 'Уилбур', emotion: 'Любопытство', text: 'Временная система города работает нестабильно: некоторые события начали повторяться, а машина времени подала сигнал тревоги.' },
      { who: 'Уилбур', emotion: 'Энергичный', text: 'Я подозреваю, что корень проблемы сидит в главном временном механизме. Пойдём в дом Робинсонов — там полно изобретений и подсказок!' }
    ], () => {
      startEpisode4RobinsonsHouse();
    });
  }

  /* =========================================================
     ЭПИЗОД 4. ДОМ РОБИНСОНОВ
     ========================================================= */
  const HOUSE_SPOTS = [
    {
      id: 'inventions',
      ico: '🤖',
      title: 'Лаборатория и робот Карл',
      desc: 'Блестящий золотистый робот-помощник и автоматическая пушка для фрикадельков.',
      reaction: 'Робот Карл вежливо поклонился и распечатал первую карту-подсказку: «Подсказка №1: Хроно-узел расположен под Центральным куполом».',
      clue: 'Подсказка 1: Сектор — Центральный купол'
    },
    {
      id: 'gallery',
      ico: '🖼️',
      title: 'Зал семейных портретов',
      desc: 'Огромная галерея эксцентричной семьи Робинсонов с девизом «Только вперёд!».',
      reaction: 'За рамкой с девизом «Только вперёд!» спрятан чертёж: «Подсказка №2: Вход в шахту механизма открывается через Северный шлюз».',
      clue: 'Подсказка 2: Доступ — Северный шлюз'
    },
    {
      id: 'supercomp',
      ico: '🖥️',
      title: 'Главный компьютер дома',
      desc: 'Голографический терминал с анализом временных потоков всего города.',
      reaction: 'На экране мигает последняя координата: «Подсказка №3: Частота синхронизации настроена на Башню Времени».',
      clue: 'Подсказка 3: Ориентир — Башня Времени'
    }
  ];

  function startEpisode4RobinsonsHouse() {
    state.episode = 4;
    state.houseRooms.clear();
    state.houseClues.clear();
    setLocation('house');
    $('#propTimeMachine').hidden = true;
    placeWilbur({ show: true, right: '10%', mood: 'Радость', pop: true });
    $('#hudEp').textContent = 'Эпизод 4/6: Дом Робинсонов';
    $('#missionBadge').textContent = 'ДОМ РОБИНСОНОВ · ПОИСК ПОДСКАЗОК';
    runDialogue([
      { who: 'Уилбур', emotion: 'Радость', text: 'Добро пожаловать в наш дом, Матя! Здесь весёлый беспорядок, куча гаджетов и три зацепки к главному механизму.' },
      {
        who: 'Матя',
        emotion: 'Любопытство',
        text: 'Тут столько всего! С чего лучше начать осмотр?',
        choices: [
          {
            label: '«Заглянем в лабораторию и к роботам»',
            reply: { who: 'Уилбур', emotion: 'Энергичный', text: 'Отличный выбор! Карл как раз любит показывать свежие схемы и подсказки.' }
          },
          {
            label: '«Осмотрим всё подряд и соберём все 3 подсказки»',
            reply: { who: 'Уилбур', emotion: 'Радость', text: 'Именно так! Проверяй лабораторию, портреты и главный компьютер.' }
          }
        ]
      }
    ], () => {
      renderEpisode4House();
    });
  }

  function renderEpisode4House() {
    const count = state.houseClues.size;
    const ready = count === 3;
    $('#counterBadge').textContent = `Подсказки: ${count}/3`;

    openTaskPanel(`
      <div class="ep-head-row">
        <div class="ep-title">Эпизод 4 — Дом семьи Робинсонов</div>
        <button type="button" class="ep-min-btn" id="bMinPanel">Свернуть и осмотреть комнату</button>
      </div>
      <div class="ep-sub">Уилбур: «Осмотри наш дом! Тут полно необычных машин, роботов и семейных штук — среди них точно есть 3 подсказки к главному временному механизму»:</div>
      <div class="cards-grid" id="houseGrid"></div>
      <div class="ep-btns">
        <button type="button" class="btn-f orange" id="bToEp5" ${!ready ? 'disabled' : ''}>Отправиться к главному механизму</button>
      </div>
      <div class="ep-feedback" id="houseFeed">${ready ? 'Все 3 подсказки найдены! Мы знаем точное расположение главного временного механизма.' : `Найдено подсказок: ${count} из 3.`}</div>
    `);

    const grid = $('#houseGrid');
    HOUSE_SPOTS.forEach((sp) => {
      const got = state.houseClues.has(sp.id);
      const card = document.createElement('div');
      card.className = 'f-card' + (got ? ' done' : '');
      card.innerHTML = `
        <div>
          <div class="f-card-ico">${sp.ico}</div>
          <div class="f-card-title">${sp.title}</div>
          <div class="f-card-desc">${got ? sp.clue : sp.desc}</div>
        </div>
        <button type="button" class="btn-f ${got ? 'sec' : ''}">${got ? 'Подсказка получена ✓' : 'Исследовать'}</button>
      `;
      card.querySelector('button').addEventListener('click', () => {
        state.houseRooms.add(sp.id);
        state.houseClues.add(sp.id);
        SFX.clickOk();
        setWilburMood('Энергичный', false);
        renderEpisode4House();
        $('#houseFeed').textContent = `Уилбур: «${sp.reaction}»`;
      });
      grid.appendChild(card);
    });

    $('#bToEp5').addEventListener('click', () => {
      if (!ready) return;
      SFX.clickOk();
      $('#epPanel').hidden = true;
      startEpisode5TemporalAnomaly();
    });
  }

  /* =========================================================
     ЭПИЗОД 5. ВРЕМЕННАЯ АНОМАЛИЯ
     ========================================================= */
  const TARGET_SEQ = ['PAST', 'PRESENT', 'FUTURE', 'SYNC'];
  const SEQ_ITEMS = [
    { id: 'FUTURE', label: '3. БУДУЩЕЕ (FUTURE)' },
    { id: 'PAST', label: '1. ПРОШЛОЕ (PAST)' },
    { id: 'SYNC', label: '4. СИНХРОНИЗАЦИЯ (SYNC)' },
    { id: 'PRESENT', label: '2. НАСТОЯЩЕЕ (PRESENT)' }
  ];

  function startEpisode5TemporalAnomaly() {
    state.episode = 5;
    state.seqOrder = [];
    setLocation('anomaly');
    $('#propTimeMachine').hidden = true;
    $('#propChronoCore').hidden = false;
    placeWilbur({ show: true, right: '11%', mood: 'Удивление', pop: false });
    $('#chronoTag').textContent = 'ANOMALY · REVERSE';
    $('#hudEp').textContent = 'Эпизод 5/6: Временная аномалия';
    $('#missionBadge').textContent = 'ВРЕМЕННОЙ СБОЙ · ВОССТАНОВЛЕНИЕ ПОТОКА';
    $('#counterBadge').textContent = 'Хроно-цепь: 0/4';

    showSysNotify('ВРЕМЕННОЙ СБОЙ', 'ЧАСЫ ВРАЩАЮТСЯ НАЗАД · ПОТОК ВРЕМЕНИ НАРУШЕН');
    runDialogue([
      { who: 'Уилбур', emotion: 'Удивление', text: 'Блин, смотри! Часы крутятся назад, башня сместилась, а аэромобили будто перематывают плёнку!' },
      { who: 'Уилбур', emotion: 'Энергичный', text: 'Нам нужно выставить 4 узла временного потока по порядку: Прошлое, Настоящее, Будущее и Синхронизация. Если собьёмся — попробуем ещё раз!' }
    ], () => {
      renderEpisode5Puzzle('Внимание! Временные кольца сбились: аэромобили дёргаются назад, а часы идут в обратную сторону. Собери правильную последовательность!');
    });
  }

  function renderEpisode5Puzzle(feedbackText) {
    $('#counterBadge').textContent = `Хроно-цепь: ${state.seqOrder.length}/4`;

    openTaskPanel(`
      <div class="ep-head-row">
        <div class="ep-title">Эпизод 5 — Главный временной механизм</div>
        <button type="button" class="ep-min-btn" id="bMinPanel">Свернуть и посмотреть сбои</button>
      </div>
      <div class="seq-clue">
        Визуальная подсказка схемы: поток времени должен идти строго по порядку от истока к стабилизации:<br>
        <strong>1. ПРОШЛОЕ (PAST) ➔ 2. НАСТОЯЩЕЕ (PRESENT) ➔ 3. БУДУЩЕЕ (FUTURE) ➔ 4. СИНХРОНИЗАЦИЯ (SYNC)</strong>
      </div>
      <div class="seq-slots" id="seqSlots"></div>
      <div class="seq-pool" id="seqPool"></div>
      <div class="ep-btns">
        <button type="button" class="btn-f sec" id="bSeqReset">Сбросить и повторить</button>
        <button type="button" class="btn-f green" id="bSeqCheck" ${state.seqOrder.length < 4 ? 'disabled' : ''}>Стабилизировать время</button>
      </div>
      <div class="ep-feedback" id="seqFeed">${feedbackText || 'Нажимай на элементы ниже в правильном хронологическом порядке.'}</div>
    `);

    const slotsBox = $('#seqSlots');
    for (let i = 0; i < 4; i++) {
      const val = state.seqOrder[i];
      const found = SEQ_ITEMS.find((x) => x.id === val);
      const sl = document.createElement('div');
      sl.className = 'seq-slot' + (found ? ' set' : '');
      sl.textContent = found ? found.label : `Узел #${i + 1}`;
      slotsBox.appendChild(sl);
    }

    const poolBox = $('#seqPool');
    SEQ_ITEMS.forEach((item) => {
      const used = state.seqOrder.includes(item.id);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn-f ' + (used ? 'sec' : '');
      btn.disabled = used || state.seqOrder.length >= 4;
      btn.textContent = item.label;
      btn.addEventListener('click', () => {
        if (used || state.seqOrder.length >= 4) return;
        state.seqOrder.push(item.id);
        SFX.clickOk();
        renderEpisode5Puzzle();
      });
      poolBox.appendChild(btn);
    });

    $('#bSeqReset').addEventListener('click', () => {
      state.seqOrder = [];
      SFX.clickErr();
      renderEpisode5Puzzle('Последовательность сброшена. Выбери узлы заново по порядку.');
    });

    $('#bSeqCheck').addEventListener('click', () => {
      if (state.seqOrder.length < 4) return;
      const ok = TARGET_SEQ.every((id, idx) => state.seqOrder[idx] === id);
      if (!ok) {
        SFX.clickErr();
        state.seqOrder = [];
        setWilburMood('Любопытство', false);
        renderEpisode5Puzzle('Уилбур: «Ничего страшного, бывает! Попробуем ещё раз: Прошлое ➔ Настоящее ➔ Будущее ➔ Синхронизация».');
        return;
      }
      SFX.fanfare();
      setLocation('city');
      placeWilbur({ show: true, right: '12%', mood: 'Радость', pop: false });
      $('#chronoTag').textContent = 'TODAYLAND · RESTORED';
      $('#coreLabel').textContent = 'ХРОНО-МЕХАНИЗМ · НОРМА';
      $('#epPanel').hidden = true;
      runDialogue([
        { who: 'Уилбур', emotion: 'Радость', text: 'Ура-а! Хроно-цепь собрана, часы снова идут вперёд, и весь город выровнялся!' }
      ], () => {
        startEpisode6Discovery();
      });
    });
  }

  /* =========================================================
     ЭПИЗОД 6. НЕОЖИДАННОЕ ОТКРЫТИЕ
     ========================================================= */
  function startEpisode6Discovery() {
    state.episode = 6;
    placeWilbur({ show: true, right: '12%', mood: 'Радость', pop: false });
    $('#hudEp').textContent = 'Эпизод 6/6: Неожиданное открытие';
    $('#missionBadge').textContent = 'TIMELINE RESTORED · НЕИЗВЕСТНЫЙ СИГНАЛ';
    $('#counterBadge').textContent = 'Эпизод 6/6';

    showSysNotify('CHRONO-CORE TERMINAL', 'TIMELINE RESTORED · TEMPORAL ANOMALY DETECTED · ORIGIN: UNKNOWN');

    openTaskPanel(`
      <div class="ep-title">Экран главного временного устройства</div>
      <div class="dev-screen">
        <div class="ok-txt">TIMELINE RESTORED</div>
        <div class="warn-txt" style="margin-top:6px">TEMPORAL ANOMALY DETECTED</div>
        <div class="warn-txt">ORIGIN: UNKNOWN</div>
      </div>
      <div class="ep-sub">Часы города снова идут ровно, аэромобили вернулись на свои трассы, но на мониторе вспыхнуло тревожное системное сообщение.</div>
      <div class="ep-btns">
        <button type="button" class="btn-f orange" id="bDiscussSignal">Обсудить с Уилбуром</button>
      </div>
    `);

    $('#bDiscussSignal').addEventListener('click', () => {
      $('#epPanel').hidden = true;
      runDialogue([
        { who: 'Уилбур', text: 'Фух, получилось! Все хроно-кольца снова в норме! Огромное спасибо, Матя — без тебя весь город так и крутился бы по кругу.' },
        { who: 'Уилбур', text: 'Погоди-ка... Смотри на экран: «TEMPORAL ANOMALY DETECTED. ORIGIN: UNKNOWN». Такая поломка не могла возникнуть сама по себе!' },
        { who: 'Матя', emotion: 'Удивление', text: 'Значит, кто-то или что-то специально вмешивается в работу разных миров...' },
        { who: 'Уилбур', text: 'Звучит как загадка мирового масштаба. Будь осторожна там, куда отправишься дальше!' },
        { who: 'Матя', emotion: 'Уверенность', text: 'Спасибо за всё, Уилбур! Мне пора идти дальше — и я обязательно ещё загляну в гости!' },
        { who: 'Уилбур', text: 'Удачи, Матя! И помни наш семейный девиз: только вперёд!' }
      ], () => {
        triggerFinalePortal();
      });
    });
  }

  /* =========================================================
     ФИНАЛЬНАЯ СЦЕНА И ПЕРЕХОД К ГЛАВЕ 27
     ========================================================= */
  function triggerFinalePortal() {
    stopTyping();
    $('#actionDock').hidden = true;
    $('#epPanel').hidden = true;
    SFX.portal();

    const flash = $('#portalFlash');
    $('#portalBadge').textContent = 'NEXT CONNECTION: THE TROLL WORLD';
    $('#trollPreview').hidden = false;
    flash.hidden = false;

    showSysNotify('МЕЖПРОСТРАНСТВЕННОЕ УСТРОЙСТВО', 'NEXT CONNECTION: THE TROLL WORLD');

    Bridge.saveProgress({
      chapter: 26,
      title: 'БУДУЩЕЕ УЖЕ НАСТУПИЛО',
      universe: 'Meet the Robinsons (2007)',
      completed: true,
      timeMachineRepaired: true,
      cluesFound: 3,
      timelineRestored: true,
      nextConnection: 'THE TROLL WORLD',
      nextChapter: 27,
      timestamp: Date.now()
    });

    setTimeout(() => {
      $('#fadeScreen').classList.add('on');
      setTimeout(() => {
        flash.hidden = true;
        $('#hud').hidden = true;
        $('#sysNotify').hidden = true;
        $('#fadeScreen').classList.remove('on');
        $('#end').hidden = false;
        SFX.fanfare();
      }, 750);
    }, 2200);
  }

  /* ---------- Интерактивные клики по фоновым элементам города ---------- */
  $('#propTimeMachine').addEventListener('click', () => {
    toast('Машина времени Робинсонов с прозрачным хроно-куполом.');
  });
  $('#propChronoCore').addEventListener('click', () => {
    toast('Главный временной механизм города.');
  });
  $('#chronoTower').addEventListener('click', () => {
    toast(state.episode === 5 ? 'Городские часы вращаются в обратную сторону!' : 'Городские хроно-часы работают стабильно.');
  });
  $('#flyCar1').addEventListener('click', () => toast('Аэромобиль в защитном прозрачном пузыре.'));
  $('#flyCar2').addEventListener('click', () => toast('Скоростной семейный флаер будущего.'));

  /* ---------- Настройки и кнопки меню ---------- */
  function applyAnim() {
    document.body.classList.toggle('no-anim', !animEnabled);
  }
  $('#oAnim').checked = animEnabled;
  $('#oSnd').checked = soundEnabled;
  applyAnim();

  $('#oAnim').addEventListener('change', (e) => {
    animEnabled = e.target.checked;
    applyAnim();
  });
  $('#oSnd').addEventListener('change', (e) => {
    soundEnabled = e.target.checked;
    try { localStorage.setItem('soundEnabled', String(soundEnabled)); } catch {}
  });

  $('#bStart').addEventListener('click', () => {
    $('#menu').hidden = true;
    $('#futureViewport').hidden = false;
    startEpisode1Arrival();
  });
  $('#bMenuBack').addEventListener('click', () => Bridge.goMenu());
  $('#bHudMenu').addEventListener('click', () => Bridge.goMenu());
  $('#bMenu').addEventListener('click', () => Bridge.goMenu());
  $('#bNext').addEventListener('click', () => Bridge.goNext());
  $('#bAgain').addEventListener('click', () => location.reload());
})();
