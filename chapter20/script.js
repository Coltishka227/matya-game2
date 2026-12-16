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
      writeJSON('ch20_progress', payload);
      try {
        if (window.parent && window.parent !== window && typeof window.parent.onChapterCompleted === 'function') {
          window.parent.onChapterCompleted(20, payload);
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
          window.parent.loadChapter(21);
          return;
        }
      } catch {}
      location.href = '../chapter21/index.html';
    }
  };

  /* ---------- Звуки в духе Baldi's Basics ---------- */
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
    tone(freq, dur, type = 'square', vol = 0.032, slideTo = null) {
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
    step() { this.tone(155, 0.06, 'triangle', 0.03, 110); },
    door() { this.tone(240, 0.14, 'square', 0.028, 120); },
    notebook() { this.tone(587.33, 0.14, 'square', 0.032, 880); },
    wrong() { this.tone(180, 0.25, 'sawtooth', 0.04, 95); },
    rulerSlap() { this.tone(720, 0.08, 'square', 0.045, 220); }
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

  /* ---------- Состояние главы 20 ---------- */
  const state = {
    episode: 1,
    facing: 'Северный коридор',
    stepCount: 0,
    foundFirstNotebook: false,
    notebooksSolved: 0,
    baldiAngry: false,
    baldiDistance: 3, // 3 = далеко, 2 = слышно, 1 = близко
    rulesChecked: 0,
    roomFound: false,
    safeKeyFound: false,
    escapedChase: false,
    computerVisited: false
  };

  /* ---------- Диалоги ---------- */
  let dlgQueue = [];
  let onDlgFinish = null;
  let waitingChoice = false;
  let currentLine = null;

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

  function runDialogue(lines, doneCb) {
    dlgQueue = lines.slice();
    onDlgFinish = doneCb || null;
    waitingChoice = false;
    currentLine = null;
    $('#choices').hidden = true;
    $('#dlg').hidden = false;
    nextLine();
  }

  function nextLine() {
    if (waitingChoice) return;
    if (!dlgQueue.length) {
      currentLine = null;
      $('#dlg').hidden = true;
      const cb = onDlgFinish;
      onDlgFinish = null;
      if (cb) cb();
      return;
    }
    const line = dlgQueue.shift();
    currentLine = line;
    $('#who').textContent = line.who;
    $('#txt').textContent = line.text;
    $('#choices').hidden = true;
    $('#nx').hidden = false;
    revealChoices();
  }

  $('#dlg').addEventListener('click', nextLine);

  /* ---------- Визуальное обновление Балди, Директора и школы ---------- */
  function syncWorldVisuals() {
    $('#hudEp').textContent = `Эпизод ${state.episode}/5: ${getEpisodeTitle(state.episode)}`;
    $('#nbCountBadge').textContent = `Тетради: ${state.notebooksSolved}/3`;

    const baldi = $('#baldiSprite');
    const mouth = $('#baldiMouth');
    const prox = $('#proxLabel');
    const stage = $('#p3dStage');

    mouth.className = state.baldiAngry ? 'matya-smile angry' : 'matya-smile';
    stage.classList.toggle('danger-tint', state.baldiAngry);

    if (state.episode === 1 || state.episode === 4 || state.episode === 5) {
      baldi.hidden = false;
      baldi.classList.remove('far', 'near', 'walk-bob');
      if (state.episode === 4) {
        if (animEnabled) baldi.classList.add('walk-bob');
        if (state.baldiDistance >= 3) {
          baldi.classList.add('far');
          prox.textContent = 'В конце коридора кто-то движется...';
          prox.className = '';
        } else if (state.baldiDistance === 2) {
          prox.textContent = 'Шаги становятся всё громче!';
          prox.className = 'warn';
        } else {
          baldi.classList.add('near');
          prox.textContent = 'Опасность совсем рядом! Выбирай направление!';
          prox.className = 'warn';
        }
      } else {
        prox.textContent = state.baldiAngry ? 'Матя выглядит обеспокоенной после ошибки.' : 'Матя дружелюбно встречает тебя.';
        prox.className = state.baldiAngry ? 'warn' : '';
      }
    } else {
      baldi.hidden = true;
      prox.textContent = `${state.facing} · Школьный коридор`;
      prox.className = '';
    }

    $('#principalSprite').hidden = state.episode !== 3;
    $('#p3dBackwall').classList.toggle('computer-room', state.episode === 5 && state.roomFound);
    $('#p3dDoorLabel').textContent =
      state.episode === 3 ? 'КАБИНЕТ №20' :
      state.episode === 5 ? (state.roomFound ? 'КОМПЬЮТЕРНАЯ' : 'СКРЫТАЯ ДВЕРЬ') : 'ДВЕРЬ';
  }

  function getEpisodeTitle(ep) {
    const map = {
      1: 'Добро пожаловать в школу!',
      2: 'Тетради Балди',
      3: 'Школьные правила',
      4: 'Кто-то идёт за тобой',
      5: 'Пропавшая ученица'
    };
    return map[ep] || '';
  }

  /* ---------- Запуск CHAPTER_20\SCHOOL_PROJECT.exe ---------- */
  let exeTimers = [];
  function clearExeTimers() {
    exeTimers.forEach((id) => clearTimeout(id));
    exeTimers = [];
  }
  function startExeSequence() {
    clearExeTimers();
    $('#exeFreezeText').hidden = false;
    $('#exeFreezeText').textContent = 'Запуск SCHOOL_PROJECT.exe...';
    $('#baldiSplash').hidden = true;
    $('#bEnterSchool').hidden = true;

    exeTimers.push(setTimeout(() => {
      $('#exeFreezeText').textContent = 'SCHOOL_PROJECT.exe — экран ненадолго завис...';
    }, 450));

    exeTimers.push(setTimeout(() => {
      $('#exeFreezeText').hidden = true;
      $('#baldiSplash').hidden = false;
      $('#bEnterSchool').hidden = false;
      SFX.notebook();
    }, 1150));
  }

  $('#bEnterSchool').addEventListener('click', () => {
    SFX.door();
    $('#exeLaunchOv').hidden = true;
    $('#schoolViewport').hidden = false;
    startEpisode1();
  });

  /* ---------- ЭПИЗОД 1. ДОБРО ПОЖАЛОВАТЬ В ШКОЛУ! ---------- */
  function startEpisode1() {
    state.episode = 1;
    syncWorldVisuals();
    showSysNotify('ЭПИЗОД 1', 'Осмотри коридор, пообщайся с Матей и найди первую тетрадь.');

    runDialogue([
      { who: 'Матя', text: 'Oh, hi! Welcome to my school!' },
      { who: 'Матя', text: 'Странная школа... стены и шкафчики будто из старой 3D-игры про математику.' },
      { who: 'Матя', text: 'Осмотри коридор, нажми на дверь или шаг вперёд — первая тетрадь ждёт тебя в классе!' }
    ], () => {
      openEpisode1Panel();
    });
  }

  function openEpisode1Panel() {
    const p = $('#epPanel');
    p.hidden = false;
    p.innerHTML = `
      <div class="ep-title">Эпизод 1. Добро пожаловать в школу!</div>
      <div class="ep-sub">Исследуй коридор и найди первую школьную тетрадь, чтобы перейти к решению примеров.</div>
      <div class="ep-btns">
        <button type="button" class="btn-bb sec" id="bE1Look">Осмотреть шкафчики и плакат</button>
        <button type="button" class="btn-bb sec" id="bE1Door">Открыть дверь класса</button>
        <button type="button" class="btn-bb green" id="bE1TakeNb">Взять первую тетрадь</button>
      </div>
      <div class="ep-feedback" id="e1Feed">Матя улыбается: «Oh, hi! Welcome to my school!»</div>
    `;

    $('#bE1Look').addEventListener('click', () => {
      SFX.step();
      $('#e1Feed').textContent = 'На стене висит плакат «MATH IS FUN!», а рядом стоят синие школьные шкафчики.';
    });

    $('#bE1Door').addEventListener('click', () => {
      SFX.door();
      $('#e1Feed').textContent = 'Дверь со скрипом открылась — за ней парта с первой тетрадью!';
    });

    $('#bE1TakeNb').addEventListener('click', () => {
      SFX.notebook();
      state.foundFirstNotebook = true;
      p.hidden = true;
      runDialogue([
        { who: 'Матя', text: 'Первая тетрадь найдена! Посмотрим, какие внутри примеры.' }
      ], () => {
        startEpisode2();
      });
    });
  }

  /* ---------- ЭПИЗОД 2. ТЕТРАДИ БАЛДИ ---------- */
  const MATH_PROBLEMS = [
    { q: '2 + 3 = ?', ans: 5, hint: 'Сложи 2 и 3.' },
    { q: '7 - 4 = ?', ans: 3, hint: 'Вычти 4 из 7.' },
    { q: '6 + 4 = ?', ans: 10, hint: 'Прибавь 4 к 6.' }
  ];

  function startEpisode2() {
    state.episode = 2;
    state.notebooksSolved = 0;
    syncWorldVisuals();
    showSysNotify('ЭПИЗОД 2', 'Реши примеры в тетрадях. Ошибка разозлит Балди!');
    renderMathNotebook();
  }

  function renderMathNotebook() {
    const p = $('#epPanel');
    p.hidden = false;
    const idx = Math.min(state.notebooksSolved, MATH_PROBLEMS.length - 1);
    const prob = MATH_PROBLEMS[idx];

    p.innerHTML = `
      <div class="ep-title">Эпизод 2. Тетради Балди (${state.notebooksSolved + 1} из ${MATH_PROBLEMS.length})</div>
      <div class="ep-sub">Введи ответ на простой пример и нажми «Проверить».</div>
      <div class="math-row">
        <span style="font-size:1.25rem;font-weight:700">${prob.q}</span>
        <input type="number" class="math-input" id="inpMathAns" aria-label="Ответ на пример">
        <button type="button" class="btn-bb green" id="bCheckMath">Проверить</button>
        <button type="button" class="btn-bb sec" id="bMathHint">Подсказка</button>
      </div>
      <div class="ep-feedback" id="mathFeed">
        ${state.baldiAngry ? 'Балди нахмурился после ошибки! Исправь ответ и реши тетради.' : 'Реши пример аккуратно.'}
      </div>
    `;

    const inp = $('#inpMathAns');
    inp.focus();

    $('#bMathHint').addEventListener('click', () => {
      toast(prob.hint);
    });

    inp.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        $('#bCheckMath').click();
      }
    });
    $('#bCheckMath').addEventListener('click', () => {
      const val = Number(inp.value.trim());
      if (Number.isNaN(val) || inp.value.trim() === '') {
        $('#mathFeed').textContent = 'Введи число в поле ответа и попробуй снова.';
        return;
      }
      if (val !== prob.ans) {
        state.baldiAngry = true;
        syncWorldVisuals();
        SFX.wrong();
        SFX.rulerSlap();
        $('#mathFeed').textContent = 'Неправильно! Балди изменил настроение и стал сердитым. Исправь ответ!';
        inp.value = '';
        inp.focus();
        return;
      }

      SFX.notebook();
      state.notebooksSolved += 1;
      syncWorldVisuals();

      if (state.notebooksSolved < MATH_PROBLEMS.length) {
        $('#mathFeed').textContent = 'Верно! Переходим к следующей тетради...';
        setTimeout(renderMathNotebook, 450);
      } else {
        p.hidden = true;
        runDialogue([
          { who: 'Балди', text: state.baldiAngry ? 'Ты решила тетради, но я всё равно помню твою ошибку...' : 'Отлично! Все тетради решены.' },
          { who: 'Матя', text: 'В коридоре появился Директор школы. Послушаем правила!' }
        ], () => {
          startEpisode3();
        });
      }
    });
  }

  /* ---------- ЭПИЗОД 3. ШКОЛЬНЫЕ ПРАВИЛА ---------- */
  function startEpisode3() {
    state.episode = 3;
    state.rulesChecked = 0;
    state.roomFound = false;
    syncWorldVisuals();
    showSysNotify('ЭПИЗОД 3', 'Вспомни правила с Директором и найди кабинет №20.');

    runDialogue([
      { who: 'Директор (Principal of the Thing)', text: 'No running in the halls. Следи за порядком и найди нужный кабинет.' }
    ], () => {
      renderRulesPanel();
    });
  }

  function renderRulesPanel() {
    const p = $('#epPanel');
    p.hidden = false;
    p.innerHTML = `
      <div class="ep-title">Эпизод 3. Школьные правила</div>
      <div class="ep-sub">Проверь школьные правила и открой нужный кабинет в коридоре.</div>
      <div class="ep-btns">
        <button type="button" class="btn-bb sec" id="bRule1">Ознакомиться с правилом коридоров</button>
        <button type="button" class="btn-bb sec" id="bLockerCheck">Осмотреть школьный шкафчик</button>
        <button type="button" class="btn-bb green" id="bOpenRoom20">Войти в кабинет №20</button>
      </div>
      <div class="ep-feedback" id="ruleFeed">Правил проверено: ${state.rulesChecked} · Кабинет №20: ${state.roomFound ? 'открыт' : 'закрыт'}.</div>
    `;

    $('#bRule1').addEventListener('click', () => {
      SFX.step();
      state.rulesChecked += 1;
      $('#ruleFeed').textContent = 'Правило усвоено: в коридоре важно соблюдать порядок и не терять бдительность.';
    });

    $('#bLockerCheck').addEventListener('click', () => {
      SFX.door();
      $('#ruleFeed').textContent = 'В шкафчике лежит старый школьный журнал с пометкой о кабинете №20.';
    });

    $('#bOpenRoom20').addEventListener('click', () => {
      SFX.door();
      state.roomFound = true;
      syncWorldVisuals();
      p.hidden = true;
      runDialogue([
        { who: 'Матя', text: 'Кабинет №20 открыт! Но внезапно раздались быстрые шаги...' }
      ], () => {
        startEpisode4();
      });
    });
  }

  /* ---------- ЭПИЗОД 4. КТО-ТО ИДЁТ ЗА ТОБОЙ ---------- */
  function startEpisode4() {
    state.episode = 4;
    state.baldiAngry = true;
    state.baldiDistance = 3;
    state.safeKeyFound = false;
    state.escapedChase = false;
    syncWorldVisuals();
    showSysNotify('ЭПИЗОД 4', 'Кто-то преследует тебя! Найди ключ-карту и доберись до безопасного класса.');

    runDialogue([
      { who: 'Неизвестный голос', text: 'I HEAR YOU! Не останавливайся!' }
    ], () => {
      renderChasePanel();
    });
  }

  function advanceBaldiChase() {
    SFX.rulerSlap();
    if (state.baldiDistance > 1) {
      state.baldiDistance -= 1;
    } else {
      state.baldiDistance = 2; // Не допускаем непроходимого софтлока
    }
    syncWorldVisuals();
  }

  function renderChasePanel() {
    const p = $('#epPanel');
    p.hidden = false;
    p.innerHTML = `
      <div class="ep-title">Эпизод 4. Кто-то идёт за тобой</div>
      <div class="ep-sub">Кто-то идёт по пятам! Выбери направление, подбери ключ-карту и открой безопасный класс.</div>
      <div class="ep-btns">
        <button type="button" class="btn-bb sec" id="bChaseLeft">Свернуть влево в класс</button>
        <button type="button" class="btn-bb sec" id="bChaseRight">Свернуть вправо к шкафчикам</button>
        <button type="button" class="btn-bb" id="bTakeKey">${state.safeKeyFound ? 'Ключ-карта взята ✓' : 'Подобрать ключ-карту'}</button>
        <button type="button" class="btn-bb green" id="bSafeDoor">Войти в безопасный класс</button>
      </div>
      <div class="ep-feedback" id="chaseFeed">
        Дистанция до преследователя: ${state.baldiDistance === 1 ? 'очень близко!' : (state.baldiDistance === 2 ? 'слышны шаги!' : 'в конце коридора')} · Ключ-карта: ${state.safeKeyFound ? 'есть' : 'не найдена'}.
      </div>
    `;

    $('#bChaseLeft').addEventListener('click', () => {
      SFX.step();
      state.baldiDistance = Math.min(3, state.baldiDistance + 1);
      syncWorldVisuals();
      $('#chaseFeed').textContent = 'Ты свернула влево и сбила преследователя со следа на шаг! Теперь найди ключ-карту.';
    });

    $('#bChaseRight').addEventListener('click', () => {
      SFX.step();
      advanceBaldiChase();
      $('#chaseFeed').textContent = 'У шкафчиков слышен звонкий хлопок линейки! Выбирай маршрут осторожнее.';
    });

    $('#bTakeKey').addEventListener('click', () => {
      SFX.notebook();
      state.safeKeyFound = true;
      $('#bTakeKey').textContent = 'Ключ-карта взята ✓';
      $('#chaseFeed').textContent = 'Ключ-карта от безопасного класса у тебя! Беги к двери безопасного класса.';
    });

    $('#bSafeDoor').addEventListener('click', () => {
      if (!state.safeKeyFound) {
        SFX.wrong();
        advanceBaldiChase();
        $('#chaseFeed').textContent = 'Дверь заперта! Сначала подбери ключ-карту, пока преследователь не подошёл ближе.';
        return;
      }
      SFX.door();
      state.escapedChase = true;
      p.hidden = true;
      runDialogue([
        { who: 'Матя', text: 'Дверь безопасного класса закрыта за мной... но здесь есть ещё одна дверь, которой нет на школьном плане!' }
      ], () => {
        startEpisode5();
      });
    });
  }

  /* ---------- ЭПИЗОД 5. ПРОПАВШАЯ УЧЕНИЦА ---------- */
  function startEpisode5() {
    state.episode = 5;
    state.roomFound = true;
    syncWorldVisuals();
    showSysNotify('ЭПИЗОД 5', 'За скрытой дверью найдена небольшая компьютерная комната.');

    const p = $('#epPanel');
    p.hidden = false;
    p.innerHTML = `
      <div class="ep-title">Эпизод 5. Пропавшая ученица</div>
      <div class="ep-sub">За дверью, которой нет на школьном плане, светится монитор компьютерной комнаты:</div>
      <div class="comp-screen">
        <div>STUDENT: MATYA</div>
        <div>ARRIVAL: EXPECTED</div>
        <div>EXIT: NOT FOUND</div>
      </div>
      <div class="ep-btns">
        <button type="button" class="btn-bb green" id="bInspectScreen">Изучить запись на экране</button>
      </div>
      <div class="ep-feedback" id="e5Feed">Нажми «Изучить запись на экране».</div>
    `;

    $('#bInspectScreen').addEventListener('click', () => {
      state.computerVisited = true;
      p.hidden = true;
      runDialogue([
        { who: 'Матя', text: '«STUDENT: MATYA / ARRIVAL: EXPECTED / EXIT: NOT FOUND»... Кто-то заранее знал, что я появлюсь здесь!' },
        { who: "Балди", text: "Well... that's strange." }
      ], () => {
        finishChapter20();
      });
    });
  }

  function finishChapter20() {
    $('#navPad').hidden = true;
    $('#epPanel').hidden = true;
    showSysNotify('СИГНАЛ ШКОЛЫ', 'THE SCHOOL KNOWS YOU.');
    toast('THE SCHOOL KNOWS YOU.');

    Bridge.saveProgress({
      chapter: 20,
      title: "BALDI'S BASICS: THE MISSING STUDENT",
      subtitle: 'Пропавшая ученица',
      completed: true,
      notebooksSolved: state.notebooksSolved,
      escapedChase: state.escapedChase,
      record: 'THE SCHOOL KNOWS YOU.',
      nextChapter: 21,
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

  /* ---------- Навигация от первого лица по коридору ---------- */
  const DIRS = ['Северный коридор', 'Восточное крыло', 'Южный зал', 'Западный проход'];
  function rotateDir(delta) {
    const idx = DIRS.indexOf(state.facing);
    const nextIdx = (idx + delta + DIRS.length) % DIRS.length;
    state.facing = DIRS[nextIdx];
    SFX.step();
    const bw = $('#p3dBackwall');
    bw.classList.add('step-pulse');
    setTimeout(() => bw.classList.remove('step-pulse'), 220);
    syncWorldVisuals();
  }

  $('#bTurnLeft').addEventListener('click', () => rotateDir(-1));
  $('#bTurnRight').addEventListener('click', () => rotateDir(1));
  $('#bMoveForward').addEventListener('click', () => {
    state.stepCount += 1;
    SFX.step();
    const bw = $('#p3dBackwall');
    bw.classList.add('step-pulse');
    setTimeout(() => bw.classList.remove('step-pulse'), 220);

    if (state.episode === 4) {
      advanceBaldiChase();
    } else {
      syncWorldVisuals();
    }
  });

  $('#p3dDoor').addEventListener('click', () => {
    SFX.door();
    toast(`${$('#p3dDoorLabel').textContent}: ${state.facing}`);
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
    $('#exeLaunchOv').hidden = false;
    startExeSequence();
  });
  $('#bMenuBack').addEventListener('click', () => Bridge.goMenu());
  $('#bHudMenu').addEventListener('click', () => Bridge.goMenu());
  $('#bMenu').addEventListener('click', () => Bridge.goMenu());
  $('#bNext').addEventListener('click', () => Bridge.goNext());
  $('#bAgain').addEventListener('click', () => { clearExeTimers(); location.reload(); });
})();
