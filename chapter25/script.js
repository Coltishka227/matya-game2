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
      writeJSON('ch25_progress', payload);
      try {
        if (window.parent && window.parent !== window && typeof window.parent.onChapterCompleted === 'function') {
          window.parent.onChapterCompleted(25, payload);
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
          window.parent.loadChapter(26);
          return;
        }
      } catch {}
      location.href = '../chapter26/index.html';
    }
  };

  /* ---------- Мультяшное звуковое оформление (включая blip печати текста как в 19 главе) ---------- */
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
    tone(freq, dur, type = 'triangle', vol = 0.026, slideTo = null) {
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
    blip() { this.tone(660, 0.035, 'sine', 0.016); },
    pop() { this.tone(440, 0.1, 'sine', 0.028, 660); },
    puzzleOk() {
      this.tone(523.25, 0.14, 'triangle', 0.028);
      setTimeout(() => this.tone(659.25, 0.16, 'triangle', 0.028), 110);
    },
    channelSwitch() { this.tone(310, 0.07, 'square', 0.02, 540); },
    networkReady() {
      this.tone(392, 0.18, 'sine', 0.028);
      setTimeout(() => this.tone(587.33, 0.22, 'sine', 0.028), 140);
      setTimeout(() => this.tone(783.99, 0.32, 'triangle', 0.028), 280);
    },
    mapFanfare() {
      this.tone(440, 0.18, 'triangle', 0.03);
      setTimeout(() => this.tone(554.37, 0.18, 'triangle', 0.03), 150);
      setTimeout(() => this.tone(659.25, 0.35, 'sine', 0.03), 300);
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

  /* ---------- Эмоции Мати (как в 19 главе) ---------- */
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

  /* ---------- Состояние главы 25 ---------- */
  const state = {
    viewSector: 'Центр измерения',
    fragments: new Set(),
    restored: new Set(),
    inspectedDoors: new Set(),
    powerOn: false,
    linkedNodes: 0
  };

  /* ---------- Диалоги с анимацией посимвольного написания текста (как в 19 главе) ---------- */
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
        const delay = /[.!?…]/.test(ch) ? 85 : /[,;:—-]/.test(ch) ? 48 : 22;
        typeTimer = setTimeout(step, delay);
      } else {
        isTyping = false;
        typeTimer = null;
        revealChoices();
      }
    }
    typeTimer = setTimeout(step, 22);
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
      const cb = onDlgFinish;
      onDlgFinish = null;
      if (cb) cb();
      return;
    }
    const line = dlgQueue.shift();
    currentLine = line;
    $('#who').textContent = line.who || 'Матя';
    $('#choices').hidden = true;
    $('#nx').hidden = false;
    if (!line.who || line.who === 'Матя') {
      setMatyaEmotion(line.emotion || 'Любопытство');
    } else {
      setMatyaEmotion(null);
    }
    animateText(line.text || '');
  }

  $('#dlg').addEventListener('click', nextLine);

  function updateBadges() {
    $('#fragBadge').textContent = `Фрагменты: ${state.fragments.size}/3`;
  }

  function moveMatyaOnPlatform(shiftPercent) {
    const el = $('#matyaArt');
    if (el) el.style.transform = `translateX(${shiftPercent}%)`;
  }

  /* ---------- 6. НАЧАЛО — ПЕРВОЕ ПОЯВЛЕНИЕ ---------- */
  function startCartoonDimensionArrival() {
    $('#hudEp').textContent = 'WELCOME TO THE CARTOON DIMENSION';
    $('#taskBadge').textContent = 'EXPLORE THE NEW WORLD';
    updateBadges();
    moveMatyaOnPlatform(-115);

    $('#fadeScreen').classList.add('on');
    setTimeout(() => {
      $('#fadeScreen').classList.remove('on');
      showSysNotify('THE CARTOON DIMENSION', 'WELCOME TO THE CARTOON DIMENSION');
      toast('WORLD STATUS: UNSTABLE');
    }, 550);

    runDialogue([
      { who: 'Матя', emotion: 'Удивление', text: 'Я прошла через портал и стою на яркой платформе посреди необычного мультяшного пространства!' },
      {
        who: 'Матя',
        emotion: 'Любопытство',
        text: 'Вокруг нарисованные облака, плавающие острова и фрагменты разных декораций. Это уже не школа Балди!',
        choices: [
          {
            label: '«Осмотреть новую землю»',
            reply: { who: 'Матя', emotion: 'Уверенность', text: 'Начнём исследование измерения и соберём три фрагмента неизвестного устройства!' }
          },
          {
            label: '«Проверить статус мира»',
            reply: { who: 'Матя', emotion: 'Любопытство', text: 'WORLD STATUS: UNSTABLE — нужно разобраться, как здесь всё устроено.' }
          }
        ]
      }
    ], () => {
      showSysNotify('WORLD STATUS: UNSTABLE', 'ЗАДАЧА: EXPLORE THE NEW WORLD.');
      startEpisode1StrangeLand();
    });
  }

  /* ---------- 7. ЭПИЗОД 1 — НЕЗНАКОМАЯ ЗЕМЛЯ ---------- */
  const FRAGMENTS = [
    { id: 'f1', name: 'Фрагмент №1: Пружинный узел', hint: 'Лежит на жёлтой платформе у края острова' },
    { id: 'f2', name: 'Фрагмент №2: Линза кадра', hint: 'Заметно поблёскивает рядом с разноцветным деревом' },
    { id: 'f3', name: 'Фрагмент №3: Фазовый ключ', hint: 'Находится на ступени мультяшной декорации' }
  ];

  function startEpisode1StrangeLand() {
    state.fragments.clear();
    updateBadges();
    moveMatyaOnPlatform(-120);
    $('#hudEp').textContent = 'Эпизод 1/5: Незнакомая земля';

    const p = $('#epPanel');
    p.hidden = false;

    function renderEp1() {
      const done = state.fragments.size === 3;
      p.innerHTML = `
        <div class="ep-title">Эпизод 1 — Незнакомая земля</div>
        <div class="ep-sub">Осмотри пространство и собери три фрагмента неизвестного устройства. Все фрагменты хорошо видны.</div>
        <div class="cards-3" id="fragCards"></div>
        <div class="ep-btns">
          <button type="button" class="btn-m sec" id="bE1Inspect">Осмотреть декорации</button>
          <button type="button" class="btn-m mint" id="bE1Next" ${!done ? 'disabled' : ''}>Идти дальше к разлому анимации</button>
        </div>
        <div class="ep-feedback" id="e1Feed">
          ${done ? 'DIMENSIONAL DEVICE: 3/3 — все фрагменты собраны!' : `Собрано фрагментов: ${state.fragments.size} из 3.`}
        </div>
      `;

      const wrap = $('#fragCards');
      FRAGMENTS.forEach((fr) => {
        const has = state.fragments.has(fr.id);
        const card = document.createElement('div');
        card.className = 'm-card' + (has ? ' done' : '');
        card.innerHTML = `
          <div>
            <div class="m-card-title">${fr.name}</div>
            <div class="m-card-desc">${fr.hint}</div>
          </div>
          <button type="button" class="btn-m ${has ? 'sec' : ''}" ${has ? 'disabled' : ''}>${has ? 'Собрано ✓' : 'Подобрать'}</button>
        `;
        card.querySelector('button').addEventListener('click', () => {
          if (has) return;
          state.fragments.add(fr.id);
          SFX.pop();
          updateBadges();
          if (state.fragments.size === 3) {
            showSysNotify('УСТРОЙСТВО', 'DIMENSIONAL DEVICE: 3/3');
          }
          renderEp1();
        });
        wrap.appendChild(card);
      });

      $('#bE1Inspect').addEventListener('click', () => {
        SFX.pop();
        $('#e1Feed').textContent = 'Вокруг парят облака с чётким контуром, острова с деревьями и геометрические фигуры.';
      });

      $('#bE1Next').addEventListener('click', () => {
        if (!done) return;
        SFX.puzzleOk();
        p.hidden = true;
        startEpisode2BrokenAnimation();
      });
    }

    renderEp1();
  }

  /* ---------- 8. ЭПИЗОД 2 — СЛОМАННАЯ АНИМАЦИЯ ---------- */
  const RESTORE_TASKS = [
    { id: 'r1', name: 'Зависший в воздухе ящик', fix: 'Опустить на платформу' },
    { id: 'r2', name: 'Зацикленный маятник', fix: 'Выровнять амплитуду' },
    { id: 'r3', name: 'Перепутанная арка', fix: 'Вернуть на место' }
  ];

  function startEpisode2BrokenAnimation() {
    state.restored.clear();
    moveMatyaOnPlatform(-85);
    $('#hudEp').textContent = 'Эпизод 2/5: Сломанная анимация';

    const p = $('#epPanel');
    p.hidden = false;

    function renderEp2() {
      const done = state.restored.size === 3;
      p.innerHTML = `
        <div class="ep-title">Эпизод 2 — Сломанная анимация</div>
        <div class="ep-sub">В этом участке нарушены законы движения: объекты зависли, зациклились или сдвинулись. Восстанови все три элемента:</div>
        <div class="cards-3" id="animCards"></div>
        <div class="ep-btns">
          <button type="button" class="btn-m sec" id="bE2Reset">Сбросить и попробовать снова</button>
          <button type="button" class="btn-m mint" id="bE2Next" ${!done ? 'disabled' : ''}>Перейти к площадке дверей</button>
        </div>
        <div class="ep-feedback" id="e2Feed">
          ${done ? 'ANIMATION RESTORED — движение декораций восстановлено!' : `Восстановлено элементов: ${state.restored.size} из 3.`}
        </div>
      `;

      const wrap = $('#animCards');
      RESTORE_TASKS.forEach((t) => {
        const ok = state.restored.has(t.id);
        const card = document.createElement('div');
        card.className = 'm-card' + (ok ? ' done' : '');
        card.innerHTML = `
          <div>
            <div class="m-card-title">${t.name}</div>
            <div class="m-card-desc">${ok ? 'Статус: восстановлено' : 'Статус: сбой анимации'}</div>
          </div>
          <button type="button" class="btn-m ${ok ? 'sec' : 'purple'}" ${ok ? 'disabled' : ''}>${ok ? 'Готово ✓' : t.fix}</button>
        `;
        card.querySelector('button').addEventListener('click', () => {
          if (ok) return;
          state.restored.add(t.id);
          SFX.puzzleOk();
          if (state.restored.size === 3) {
            showSysNotify('АНИМАЦИЯ', 'ANIMATION RESTORED.');
          }
          renderEp2();
        });
        wrap.appendChild(card);
      });

      $('#bE2Reset').addEventListener('click', () => {
        state.restored.clear();
        SFX.pop();
        renderEp2();
      });

      $('#bE2Next').addEventListener('click', () => {
        if (!done) return;
        SFX.puzzleOk();
        p.hidden = true;
        startEpisode3UnknownDoors();
      });
    }

    renderEp2();
  }

  /* ---------- 9. ЭПИЗОД 3 — НЕИЗВЕСТНЫЕ ДВЕРИ ---------- */
  const DOORS = [
    { id: 'future', title: 'THE FUTURE', clue: 'Мягкое неоновое свечение и контур арки — дверь активна!', active: true },
    { id: 'troll', title: 'THE TROLL WORLD', clue: 'Яркий ритмичный контур, но замок сейчас не активен.', active: false },
    { id: 'galaxy', title: 'THE GALAXY', clue: 'Звёздный силуэт на панели, но портал в режиме ожидания.', active: false },
    { id: 'city', title: 'THE UNKNOWN CITY', clue: 'Силуэт башен на двери, но цепь ещё не замкнута.', active: false }
  ];

  function startEpisode3UnknownDoors() {
    state.inspectedDoors.clear();
    moveMatyaOnPlatform(-45);
    $('#hudEp').textContent = 'Эпизод 3/5: Неизвестные двери';

    const p = $('#epPanel');
    p.hidden = false;

    function renderEp3() {
      p.innerHTML = `
        <div class="ep-title">Эпизод 3 — Неизвестные двери</div>
        <div class="ep-sub">На площадке четыре двери с разными силуэтами и названиями. Осмотри их и выбери активную дверь:</div>
        <div class="cards-2" id="doorCards"></div>
        <div class="ep-feedback" id="e3Feed">Осмотрено дверей: ${state.inspectedDoors.size}/4. Выбери активную дверь.</div>
      `;

      const wrap = $('#doorCards');
      DOORS.forEach((d) => {
        const seen = state.inspectedDoors.has(d.id);
        const card = document.createElement('div');
        card.className = 'm-card' + (seen ? ' done' : '');
        card.innerHTML = `
          <div>
            <div class="m-card-title">${d.title}</div>
            <div class="m-card-desc">${seen ? d.clue : 'Нажми «Осмотреть», чтобы проверить контур и индикатор.'}</div>
          </div>
          <div class="ep-btns" style="margin-top:0">
            <button type="button" class="btn-m sec act-inspect">Осмотреть</button>
            <button type="button" class="btn-m mint act-enter">Войти</button>
          </div>
        `;
        card.querySelector('.act-inspect').addEventListener('click', () => {
          state.inspectedDoors.add(d.id);
          SFX.pop();
          renderEp3();
          $('#e3Feed').textContent = `${d.title}: ${d.clue}`;
        });
        card.querySelector('.act-enter').addEventListener('click', () => {
          if (!d.active) {
            SFX.pop();
            $('#e3Feed').textContent = `Дверь ${d.title} пока неактивна. Осмотри остальные двери и выбери активную.`;
            return;
          }
          SFX.puzzleOk();
          p.hidden = true;
          startEpisode4FirstSignal();
        });
        wrap.appendChild(card);
      });
    }

    renderEp3();
  }

  /* ---------- 10. ЭПИЗОД 4 — ПЕРВЫЙ СИГНАЛ ---------- */
  function startEpisode4FirstSignal() {
    state.powerOn = false;
    state.linkedNodes = 0;
    moveMatyaOnPlatform(-15);
    $('#hudEp').textContent = 'Эпизод 4/5: Первый сигнал';

    const p = $('#epPanel');
    p.hidden = false;

    function renderEp4() {
      const ready = state.powerOn && state.linkedNodes >= 3;
      p.innerHTML = `
        <div class="ep-title">Эпизод 4 — Первый сигнал</div>
        <div class="ep-sub">Включи питание устройства, соедини 3 узла связи и активируй сеть измерения:</div>
        <div class="seq-row">
          <button type="button" class="btn-m ${state.powerOn ? 'sec' : ''}" id="bPower">${state.powerOn ? 'Питание включено ✓' : '1. Включить питание'}</button>
          <button type="button" class="btn-m purple" id="bLinkNode">2. Соединить узел (${state.linkedNodes}/3)</button>
          <button type="button" class="btn-m mint" id="bActivateNet" ${!ready ? 'disabled' : ''}>3. Активировать устройство</button>
        </div>
        <div class="dev-screen">
          <div>POWER: ${state.powerOn ? 'ONLINE' : 'OFFLINE'}</div>
          <div>SIGNAL NODES: ${state.linkedNodes}/3</div>
          ${ready ? '<div class="warn-txt">CONNECTED WORLDS: 4<br>DIMENSIONAL NETWORK: ACTIVE</div>' : '<div>STATUS: WAITING FOR SIGNAL</div>'}
        </div>
        <div class="ep-feedback" id="e4Feed">Выполни шаги 1–3, чтобы восстановить сигнал.</div>
      `;

      $('#bPower').addEventListener('click', () => {
        state.powerOn = true;
        SFX.pop();
        renderEp4();
      });

      $('#bLinkNode').addEventListener('click', () => {
        if (!state.powerOn) {
          $('#e4Feed').textContent = 'Сначала включи питание устройства!';
          return;
        }
        if (state.linkedNodes < 3) {
          state.linkedNodes += 1;
          SFX.puzzleOk();
          renderEp4();
        }
      });

      $('#bActivateNet').addEventListener('click', () => {
        if (!ready) return;
        SFX.networkReady();
        showSysNotify('СИГНАЛ ВОССТАНОВЛЕН', 'CONNECTED WORLDS: 4 · DIMENSIONAL NETWORK: ACTIVE');
        p.hidden = true;
        runDialogue([
          { who: 'Матя', emotion: 'Уверенность', text: 'Сеть заработала! На экране появилось сразу четыре разных мира.' }
        ], () => {
          startEpisode5FirstWarning();
        });
      });
    }

    renderEp4();
  }

  /* ---------- 11. ЭПИЗОД 5 — ПЕРВОЕ ПРЕДУПРЕЖДЕНИЕ ---------- */
  const CHANNELS = [
    { cls: 'mode-future', label: 'ФРАГМЕНТ: ФУТУРИСТИЧЕСКИЙ ГОРОД' },
    { cls: 'mode-music', label: 'ФРАГМЕНТ: ЯРКАЯ МУЗЫКАЛЬНАЯ СТРАНА' },
    { cls: 'mode-galaxy', label: 'ФРАГМЕНТ: КОСМИЧЕСКАЯ ПЛАНЕТА' },
    { cls: 'mode-city', label: 'ФРАГМЕНТ: СТРАННОЕ ГОРОДСКОЕ ПРОСТРАНСТВО' }
  ];

  function startEpisode5FirstWarning() {
    moveMatyaOnPlatform(15);
    $('#hudEp').textContent = 'Эпизод 5/5: Первое предупреждение';
    const flicker = $('#channelFlicker');
    const banner = $('#flickerBanner');
    flicker.hidden = false;

    let i = 0;
    const iv = setInterval(() => {
      const ch = CHANNELS[i % CHANNELS.length];
      flicker.className = 'channel-flicker ' + ch.cls;
      banner.textContent = ch.label;
      SFX.channelSwitch();
      i += 1;
      if (i >= 6) {
        clearInterval(iv);
        flicker.hidden = true;
        flicker.className = 'channel-flicker';
      }
    }, 360);

    const p = $('#epPanel');
    p.hidden = false;
    p.innerHTML = `
      <div class="ep-title">Эпизод 5 — Первое предупреждение</div>
      <div class="dev-screen">
        <div class="warn-txt">MULTIPLE WORLDS DETECTED.</div>
        <div class="warn-txt">CONNECTIONS: UNSTABLE.</div>
        <div class="warn-txt" style="margin-top:6px">SOMEONE HAS ALREADY BEEN HERE.</div>
      </div>
      <div class="ep-sub">На корпусе устройства Матя замечает неизвестный символ — его значение пока не раскрывается.</div>
      <div class="ep-btns">
        <button type="button" class="btn-m mint" id="bOpenMap">Открыть карту измерения</button>
      </div>
    `;

    $('#bOpenMap').addEventListener('click', () => {
      SFX.mapFanfare();
      p.hidden = true;
      runDialogue([
        { who: 'Матя', emotion: 'Удивление', text: 'Кто-то уже бывал здесь раньше... и оставил неизвестный символ.' },
        { who: 'Матя', emotion: 'Уверенность', text: 'Впереди целая сеть миров. Пора посмотреть на карту измерения!' }
      ], () => {
        finishChapter25();
      });
    });
  }

  /* ---------- 12. ФИНАЛ ГЛАВЫ 25 ---------- */
  function finishChapter25() {
    stopTyping();
    $('#lookPad').hidden = true;
    $('#epPanel').hidden = true;
    SFX.mapFanfare();

    showSysNotify('КАРТА ИЗМЕРЕНИЯ', 'FIRST DIMENSIONAL SCAN: COMPLETE · NEXT DESTINATION: THE FUTURE.');

    Bridge.saveProgress({
      chapter: 25,
      title: 'МУЛЬТЯШНЫЙ РАЗЛОМ',
      subtitle: 'THE CARTOON DIMENSION',
      completed: true,
      fragmentsCollected: state.fragments.size,
      animationRestored: state.restored.size === 3,
      networkActive: true,
      nextDestination: 'THE FUTURE',
      nextChapter: 26,
      timestamp: Date.now()
    });

    $('#fadeScreen').classList.add('on');
    setTimeout(() => {
      $('#hud').hidden = true;
      $('#sysNotify').hidden = true;
      $('#fadeScreen').classList.remove('on');
      $('#end').hidden = false;
    }, 1050);
  }

  /* ---------- Кнопки осмотра пространства (Матя перемещается по платформе) ---------- */
  $('#bLookLeft').addEventListener('click', () => {
    state.viewSector = 'Левый край измерения';
    moveMatyaOnPlatform(-130);
    SFX.pop();
    toast('Слева парят острова с необычными деревьями и мультяшные декорации.');
  });
  $('#bLookCenter').addEventListener('click', () => {
    state.viewSector = 'Центр измерения';
    moveMatyaOnPlatform(-50);
    SFX.pop();
    toast('В центре измерения — платформа Мати и нестабильные потоки миров.');
  });
  $('#bLookRight').addEventListener('click', () => {
    state.viewSector = 'Правый край измерения';
    moveMatyaOnPlatform(30);
    SFX.pop();
    toast('Справа видны летающие геометрические фигуры и фрагменты декораций.');
  });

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
    $('#dimViewport').hidden = false;
    startCartoonDimensionArrival();
  });
  $('#bMenuBack').addEventListener('click', () => Bridge.goMenu());
  $('#bHudMenu').addEventListener('click', () => Bridge.goMenu());
  $('#bMenu').addEventListener('click', () => Bridge.goMenu());
  $('#bNext').addEventListener('click', () => Bridge.goNext());
  $('#bAgain').addEventListener('click', () => location.reload());
})();
