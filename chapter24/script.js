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
      writeJSON('ch24_progress', payload);
      try {
        if (window.parent && window.parent !== window && typeof window.parent.onChapterCompleted === 'function') {
          window.parent.onChapterCompleted(24, payload);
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
          window.parent.loadChapter(25);
          return;
        }
      } catch {}
      location.href = '../chapter25/index.html';
    }
  };

  /* ---------- Звук и атмосфера ---------- */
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
    tone(freq, dur, type = 'triangle', vol = 0.028, slideTo = null) {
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
    blip() { this.tone(640, 0.035, 'sine', 0.015); },
    schoolBell() {
      this.tone(660, 0.35, 'sine', 0.032, 650);
      setTimeout(() => this.tone(660, 0.45, 'sine', 0.026, 640), 220);
    },
    step() { this.tone(150, 0.06, 'triangle', 0.026, 105); },
    interact() { this.tone(520, 0.12, 'square', 0.026, 780); },
    door() { this.tone(220, 0.14, 'square', 0.024, 115); },
    ruler() { this.tone(680, 0.08, 'square', 0.036, 210); },
    finale() {
      this.tone(392, 0.28, 'sine', 0.028);
      setTimeout(() => this.tone(523.25, 0.35, 'sine', 0.028), 180);
      setTimeout(() => this.tone(659.25, 0.5, 'sine', 0.026), 360);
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

  /* ---------- Состояние главы 24 ---------- */
  const state = {
    stage: 0,
    facing: 'Архивный коридор',
    items: new Set(),
    examIdx: 0,
    corridorStep: 0,
    doorShift: false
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
    const dlg = $('#dlg');
    dlg.className = line.who === 'Матя' ? 'matya' : '';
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

  function syncVisuals() {
    $('#itemsBadge').textContent = `Предметы: ${state.items.size}/3`;
    const bw = $('#p3dBackwall');
    const baldi = $('#baldiSprite');
    const mouth = $('#baldiMouth');
    const arm = $('#baldiRightArm');
    const stage = $('#p3dStage');
    const win = $('#outsideWindow');
    const matya = $('#matyaCast');

    bw.classList.toggle('archive-room', state.stage === 0);
    bw.classList.toggle('beyond-room', state.stage === 5);
    win.hidden = state.stage !== 5;
    stage.classList.toggle('chase-alert', state.stage === 4);

    if (matya) {
      const positions = { 0: '22%', 1: '26%', 2: '30%', 3: '24%', 4: '28%', 5: '32%' };
      matya.style.left = positions[state.stage] || '22%';
    }

    if (state.stage === 0 || state.stage === 3 || state.stage === 4 || state.stage === 5) {
      baldi.hidden = false;
      baldi.classList.toggle('walk-bob', state.stage === 4 && animEnabled);
      mouth.className = state.stage === 3 ? 'baldi-mouth serious' : 'baldi-mouth';
      arm.classList.toggle('wave', state.stage === 5 && animEnabled);
    } else {
      baldi.hidden = true;
    }

    const doorLabels = {
      0: 'АРХИВ',
      1: 'ЗАКРЫТО',
      2: 'ЭКЗАМЕН',
      3: 'СТАРАЯ ЧАСТЬ',
      4: state.doorShift ? 'ЗАКРЫТА' : 'ВЫХОД ➔',
      5: 'ПОСЛЕДНЯЯ ДВЕРЬ'
    };
    $('#p3dDoorLabel').textContent = doorLabels[state.stage] || 'ДВЕРЬ';
    $('#p3dDoor').classList.toggle('locked', state.stage === 1 || (state.stage === 4 && state.doorShift));
  }

  /* ---------- 3. НАЧАЛО — ШКОЛА ПОСЛЕ ЗАКРЫТИЯ ---------- */
  function startAfterHoursIntro() {
    state.stage = 0;
    syncVisuals();
    $('#hudEp').textContent = 'Начало: Школа после закрытия';
    $('#proxLabel').textContent = 'ЗАДАЧА: FIND THE SCHOOL EXIT.';
    SFX.schoolBell();
    showSysNotify('ARCHIVE COMPUTER', 'SCHOOL DAY: FINAL · ALL STUDENTS: EVACUATE');

    const p = $('#epPanel');
    p.hidden = false;
    p.innerHTML = `
      <div class="ep-title">Архивная комната — Школа после закрытия</div>
      <div class="comp-screen">
        <div>STUDENT 003 — MATYA</div>
        <div>STATUS: ACTIVE</div>
        <div>ARCHIVE ACCESS: GRANTED</div>
        <div class="alert-line" style="margin-top:6px">SCHOOL DAY: FINAL</div>
        <div class="alert-line">ALL STUDENTS: EVACUATE</div>
      </div>
      <div class="ep-sub">Школьные часы остановились на отметке 15:00. Прозвенел школьный звонок, но в школе никого нет.</div>
      <div class="ep-btns">
        <button type="button" class="btn-bb green" id="bLeaveArchive">Выйти в коридор</button>
      </div>
    `;

    $('#bLeaveArchive').addEventListener('click', () => {
      SFX.door();
      p.hidden = true;
      runDialogue([
        { who: 'Балди', text: "Oh, hi! It's almost time to go home!" },
        { who: 'Матя', emotion: 'Удивление', text: 'Школа опустела, часы остановились, а указатели показывают в разные стороны. Нужно найти выход!' }
      ], () => {
        showSysNotify('НОВАЯ ЗАДАЧА', 'FIND THE SCHOOL EXIT.');
        startEpisode1EmptySchool();
      });
    });
  }

  /* ---------- 4. ЭПИЗОД 1 — ПУСТАЯ ШКОЛА ---------- */
  const SCHOOL_ITEMS = [
    { id: 'pass', name: '1. Школьный пропуск', loc: 'На скамье у остановившихся часов в главном коридоре' },
    { id: 'key', name: '2. Ключ от административного кабинета', loc: 'На видном стенде рядом со шкафчиками' },
    { id: 'note', name: '3. Последняя архивная записка', loc: 'На столе дежурного у закрытой двери класса' }
  ];

  function startEpisode1EmptySchool() {
    state.stage = 1;
    state.items.clear();
    syncVisuals();
    $('#hudEp').textContent = 'Эпизод 1/5: Пустая школа';
    $('#wallArrowSign').textContent = 'EXIT ➔ ← ↑';

    const p = $('#epPanel');
    p.hidden = false;

    function renderItemsUI() {
      const allGot = state.items.size === 3;
      p.innerHTML = `
        <div class="ep-title">Эпизод 1 — Пустая школа</div>
        <div class="ep-sub">Часть дверей закрыта, на стенах странные надписи, а указатели сбиты. Собери три хорошо заметных предмета:</div>
        <div class="item-cards" id="itemCards"></div>
        <div class="ep-btns">
          <button type="button" class="btn-bb sec" id="bE1Signs">Осмотреть надписи и часы</button>
          <button type="button" class="btn-bb green" id="bE1Next" ${!allGot ? 'disabled' : ''}>Открыть кабинет экзамена</button>
        </div>
        <div class="ep-feedback" id="e1Feed">
          ${allGot ? 'Все три предмета собраны! Путь в специальный кабинет открыт.' : `Собрано предметов: ${state.items.size} из 3.`}
        </div>
      `;

      const box = $('#itemCards');
      SCHOOL_ITEMS.forEach((it) => {
        const has = state.items.has(it.id);
        const card = document.createElement('div');
        card.className = 'item-card' + (has ? ' got' : '');
        card.innerHTML = `
          <div>
            <div class="item-card-name">${it.name}</div>
            <div class="item-card-loc">${it.loc}</div>
          </div>
          <button type="button" class="btn-bb ${has ? 'sec' : ''}" ${has ? 'disabled' : ''}>${has ? 'Взято ✓' : 'Взять предмет'}</button>
        `;
        card.querySelector('button').addEventListener('click', () => {
          if (has) return;
          state.items.add(it.id);
          SFX.interact();
          syncVisuals();
          renderItemsUI();
        });
        box.appendChild(card);
      });

      $('#bE1Signs').addEventListener('click', () => {
        SFX.step();
        $('#e1Feed').textContent = 'На стене надпись «SCHOOL CLOSED · EVACUATE», часы замерли, а стрелки указателей противоречат друг другу.';
      });

      $('#bE1Next').addEventListener('click', () => {
        if (!allGot) return;
        SFX.door();
        p.hidden = true;
        startEpisode2FinalExam();
      });
    }

    renderItemsUI();
  }

  /* ---------- 5. ЭПИЗОД 2 — ПОСЛЕДНИЙ ЭКЗАМЕН ---------- */
  const FINAL_EXAM = [
    { q: '4 + 5 = ?', ans: 9, hint: 'Сложи 4 и 5.' },
    { q: '10 - 3 = ?', ans: 7, hint: 'Вычти 3 из 10.' },
    { q: '3 × 4 = ?', ans: 12, hint: 'Умножь 3 на 4.' },
    { q: '15 - 6 = ?', ans: 9, hint: 'Вычти 6 из 15.' }
  ];

  function startEpisode2FinalExam() {
    state.stage = 2;
    state.examIdx = 0;
    syncVisuals();
    $('#hudEp').textContent = 'Эпизод 2/5: Последний экзамен';

    const p = $('#epPanel');
    p.hidden = false;

    function renderExam() {
      const done = state.examIdx >= FINAL_EXAM.length;
      if (done) {
        p.innerHTML = `
          <div class="ep-title">FINAL NOTEBOOK — Проверка завершена</div>
          <div class="comp-screen">
            <div>FINAL TEST COMPLETED.</div>
            <div class="alert-line">UNEXPECTED RESULT DETECTED.</div>
          </div>
          <div class="ep-btns">
            <button type="button" class="btn-bb green" id="bAfterExam">Выйти из кабинета</button>
          </div>
        `;
        SFX.interact();
        showSysNotify('FINAL NOTEBOOK', 'FINAL TEST COMPLETED. UNEXPECTED RESULT DETECTED.');
        $('#bAfterExam').addEventListener('click', () => {
          SFX.door();
          p.hidden = true;
          startEpisode3BaldiTalk();
        });
        return;
      }

      const task = FINAL_EXAM[state.examIdx];
      p.innerHTML = `
        <div class="ep-title">Эпизод 2 — Последний экзамен (FINAL NOTEBOOK · ${state.examIdx + 1}/${FINAL_EXAM.length})</div>
        <div class="ep-sub">Реши простой пример из последней тетради Балди:</div>
        <div class="math-row">
          <span style="font-size:1.25rem;font-weight:900">${task.q}</span>
          <input type="number" class="math-input" id="inpFinalAns" aria-label="Ответ">
          <button type="button" class="btn-bb green" id="bCheckFinal">Проверить</button>
          <button type="button" class="btn-bb sec" id="bHintFinal">Подсказка</button>
        </div>
        <div class="ep-feedback" id="examFeed">Введи ответ и нажми «Проверить».</div>
      `;

      const inp = $('#inpFinalAns');
      inp.focus();
      inp.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          $('#bCheckFinal').click();
        }
      });

      $('#bHintFinal').addEventListener('click', () => toast(task.hint));

      $('#bCheckFinal').addEventListener('click', () => {
        const raw = inp.value.trim();
        const val = Number(raw);
        if (!raw || Number.isNaN(val)) {
          $('#examFeed').textContent = 'Введи число в поле ответа.';
          return;
        }
        if (val !== task.ans) {
          SFX.ruler();
          $('#examFeed').textContent = 'Неверный ответ! Попробуй ещё раз — воспользоваться подсказкой можно в любой момент.';
          inp.value = '';
          inp.focus();
          return;
        }
        SFX.interact();
        state.examIdx += 1;
        renderExam();
      });
    }

    renderExam();
  }

  /* ---------- 6. ЭПИЗОД 3 — ПОСЛЕДНИЙ РАЗГОВОР С БАЛДИ ---------- */
  function startEpisode3BaldiTalk() {
    state.stage = 3;
    syncVisuals();
    $('#hudEp').textContent = 'Эпизод 3/5: Последний разговор с Балди';

    runDialogue([
      { who: 'Балди', text: 'Oh, hi! You found all the notebooks!' },
      { who: 'Матя', emotion: 'Любопытство', text: 'Why was my name in the archive?' },
      { who: 'Балди', text: 'Your name? Hmm...' },
      { who: 'Балди', text: "I don't remember putting it there." },
      { who: 'Балди', text: 'But I think someone wanted you to find it.' },
      { who: 'Балди', text: 'Выход из школы находится в старой части здания. Иди туда!' }
    ], () => {
      startEpisode4LastCorridor();
    });
  }

  /* ---------- 7. ЭПИЗОД 4 — ПОСЛЕДНИЙ КОРИДОР ---------- */
  const CORRIDOR_STAGES = [
    {
      step: 1,
      prompt: 'Указатели на развилке переключились: левая дверь захлопнулась, справа слышен хлопок линейки, прямо ведёт старый переход.',
      options: [
        { label: 'Пойти прямо по старому переходу', ok: true, msg: 'Верный путь! Старый переход открыт.' },
        { label: 'Толкнуть захлопнувшуюся левую дверь', ok: false, msg: 'Дверь заперта, а за спиной раздались быстрые шаги Балди! Попробуй другой маршрут.' }
      ]
    },
    {
      step: 2,
      prompt: 'Коридор снова меняется: таблицы на стенах мигают, а Балди показался в конце правого крыла.',
      options: [
        { label: 'Свернуть в левый служебный проход со школьным пропуском', ok: true, msg: 'Школьный пропуск сработал! Проход свободен.' },
        { label: 'Побежать в правое крыло навстречу шагам', ok: false, msg: 'Там тупик и стук линейки Балди! Вернись на развилку и выбери другой путь.' }
      ]
    },
    {
      step: 3,
      prompt: 'Перед тобой массивная последняя дверь старой части школы.',
      options: [
        { label: 'Открыть последнюю дверь ключом административного кабинета', ok: true, msg: 'Замок щёлкнул! Дверь открыта!' },
        { label: 'Вернуться назад в главный зал', ok: false, msg: 'За спиной захлопнулись противопожарные створки! Открой последнюю дверь.' }
      ]
    }
  ];

  function startEpisode4LastCorridor() {
    state.stage = 4;
    state.corridorStep = 0;
    syncVisuals();
    $('#hudEp').textContent = 'Эпизод 4/5: Последний коридор';
    $('#proxLabel').textContent = 'ПОСЛЕДНИЙ КОРИДОР: ВЫБЕРИ ПРАВИЛЬНЫЙ МАРШРУТ';
    $('#proxLabel').className = 'warn';

    const p = $('#epPanel');
    p.hidden = false;

    function renderCorridorStep() {
      const cur = CORRIDOR_STAGES[state.corridorStep];
      state.doorShift = state.corridorStep % 2 === 1;
      syncVisuals();

      p.innerHTML = `
        <div class="ep-title">Эпизод 4 — Последний коридор (Участок ${cur.step} из ${CORRIDOR_STAGES.length})</div>
        <div class="ep-sub">${cur.prompt}</div>
        <div class="ep-btns" id="corrBtns"></div>
        <div class="ep-feedback" id="corrFeed">Слышны шаги и хлопки линейки Балди. Выбери направление!</div>
      `;

      const box = $('#corrBtns');
      cur.options.forEach((opt) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'btn-bb' + (opt.ok ? ' green' : '');
        b.textContent = opt.label;
        b.addEventListener('click', () => {
          if (!opt.ok) {
            SFX.ruler();
            state.doorShift = !state.doorShift;
            syncVisuals();
            $('#corrFeed').textContent = opt.msg;
            return;
          }
          SFX.step();
          SFX.door();
          state.corridorStep += 1;
          if (state.corridorStep < CORRIDOR_STAGES.length) {
            renderCorridorStep();
          } else {
            p.hidden = true;
            $('#proxLabel').className = '';
            $('#proxLabel').textContent = 'ЗАДАЧА: FIND THE SCHOOL EXIT.';
            startEpisode5BeyondSchool();
          }
        });
        box.appendChild(b);
      });
    }

    renderCorridorStep();
  }

  /* ---------- 8. ЭПИЗОД 5 — ЗА ПРЕДЕЛАМИ ШКОЛЫ ---------- */
  function startEpisode5BeyondSchool() {
    state.stage = 5;
    syncVisuals();
    $('#hudEp').textContent = 'Эпизод 5/5: За пределами школы';

    const p = $('#epPanel');
    p.hidden = false;
    p.innerHTML = `
      <div class="ep-title">Эпизод 5 — За пределами школы</div>
      <div class="comp-screen">
        <div>SCHOOL SESSION: COMPLETED</div>
        <div>STUDENT: MATYA</div>
        <div>ARCHIVE: CLOSED</div>
        <div class="alert-line" style="margin-top:6px">EXTERNAL WORLD DETECTED</div>
        <div class="alert-line">WORLD CONNECTION: AVAILABLE</div>
        <div class="alert-line">DESTINATION: MULTIPLE</div>
        <div class="alert-line" style="margin-top:6px">NEXT DESTINATION: UNKNOWN</div>
      </div>
      <div class="ep-sub">За окном видна необычная нестабильная структура, напоминающая несколько мультяшных миров, наложенных друг на друга.</div>
      <div class="ep-btns">
        <button type="button" class="btn-bb green" id="bLookWindow">Подойти ближе к окну</button>
      </div>
    `;

    $('#bLookWindow').addEventListener('click', () => {
      SFX.finale();
      p.hidden = true;
      runDialogue([
        { who: 'Матя', emotion: 'Удивление', text: 'За окном школы переливаются сразу несколько мультяшных миров...' },
        { who: 'Балди', text: "Well... I guess it's time for you to go!" },
        { who: 'Матя', emotion: 'Уверенность', text: 'Спасибо за уроки, Балди! До свидания!' }
      ], () => {
        finishChapter24();
      });
    });
  }

  /* ---------- 9. ФИНАЛ ГЛАВЫ 24 ---------- */
  function finishChapter24() {
    stopTyping();
    $('#navPad').hidden = true;
    $('#epPanel').hidden = true;
    SFX.finale();

    showSysNotify('SCHOOL SESSION: COMPLETED', "BALDI'S BASICS ADVENTURE: COMPLETE · CHAPTERS COMPLETED: 20–24");

    Bridge.saveProgress({
      chapter: 24,
      title: 'ПОСЛЕДНИЙ УЧЕБНЫЙ ДЕНЬ',
      universe: "Baldi's Basics Plus",
      arcCompleted: true,
      chaptersCompletedRange: '20-24',
      completed: true,
      record: 'SOMETHING NEW IS WAITING.',
      nextChapter: 25,
      timestamp: Date.now()
    });

    $('#blackout').classList.add('on');
    setTimeout(() => {
      $('#hud').hidden = true;
      $('#sysNotify').hidden = true;
      $('#blackout').classList.remove('on');
      $('#end').hidden = false;
    }, 1050);
  }

  /* ---------- Навигация от первого лица и клики по объектам ---------- */
  const DIRS = ['Архивный коридор', 'Главный холл', 'Крыло шкафчиков', 'Старая часть школы'];
  function rotateDir(delta) {
    const idx = DIRS.indexOf(state.facing);
    state.facing = DIRS[(idx + delta + DIRS.length) % DIRS.length];
    SFX.step();
    const bw = $('#p3dBackwall');
    bw.classList.add('step-pulse');
    setTimeout(() => bw.classList.remove('step-pulse'), 220);
    toast(`Направление: ${state.facing}`);
  }

  $('#bTurnLeft').addEventListener('click', () => rotateDir(-1));
  $('#bTurnRight').addEventListener('click', () => rotateDir(1));
  $('#bMoveForward').addEventListener('click', () => {
    SFX.step();
    const bw = $('#p3dBackwall');
    bw.classList.add('step-pulse');
    setTimeout(() => bw.classList.remove('step-pulse'), 220);
    toast(`Шаг вперёд (${state.facing})`);
  });

  $('#p3dDoor').addEventListener('click', () => {
    SFX.door();
    toast(`Дверь: ${$('#p3dDoorLabel').textContent}`);
  });

  $('#schoolClock').addEventListener('click', () => {
    toast('Школьные часы остановились на 15:00.');
  });

  $('#outsideWindow').addEventListener('click', () => {
    toast('За окном переливается структура из нескольких мультяшных миров.');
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
    $('#schoolViewport').hidden = false;
    startAfterHoursIntro();
  });
  $('#bMenuBack').addEventListener('click', () => Bridge.goMenu());
  $('#bHudMenu').addEventListener('click', () => Bridge.goMenu());
  $('#bMenu').addEventListener('click', () => Bridge.goMenu());
  $('#bNext').addEventListener('click', () => Bridge.goNext());
  $('#bAgain').addEventListener('click', () => location.reload());
})();
