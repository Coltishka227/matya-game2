(() => {
  'use strict';

  const $ = (s) => document.querySelector(s);
  const SAVE_KEY = 'ch44_progress';

  function readJSON(k, fb) { try { const r = localStorage.getItem(k); return r ? JSON.parse(r) : fb; } catch { return fb; } }
  function writeJSON(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }

  /* ---------- Интеграция с родительским проектом ---------- */
  const Bridge = {
    complete(payload) {
      try {
        if (window.parent && window.parent !== window && typeof window.parent.onChapterCompleted === 'function') {
          window.parent.onChapterCompleted(44, payload);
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
          window.parent.loadChapter(45); return;
        }
      } catch {}
      location.href = '../chapter45/index.html';
    }
  };

  /* ---------- Оригинальная процедурная музыка и звуки (Web Audio API) ---------- */
  const AudioSys = {
    ctx: null, musicTimer: null, muted: false, curEp: 1,
    volMusic: 0.4, volSfx: 0.75, stepTick: 0,
    getCtx() {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        if (!this.ctx) this.ctx = new AC();
        if (this.ctx.state === 'suspended') this.ctx.resume();
        return this.ctx;
      } catch { return null; }
    },
    tone(freq, dur, type = 'sine', gainAmt = 0.05, slide = null, scale = 1) {
      if (this.muted || scale <= 0.01) return;
      const c = this.getCtx(); if (!c) return;
      try {
        const t = c.currentTime;
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, t);
        if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, slide), t + dur);
        g.gain.setValueAtTime(0.0005, t);
        g.gain.exponentialRampToValueAtTime(Math.max(0.001, gainAmt * scale), t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
        osc.connect(g); g.connect(c.destination);
        osc.start(t); osc.stop(t + dur + 0.03);
      } catch {}
    },
    startMusic(ep) {
      this.stopMusic();
      this.curEp = ep;
      const themes = {
        1: [220, 262, 330, 294, 247, 220],         // площадь — спокойно-загадочная
        2: [196, 233, 294, 262, 220, 196],         // исчезающие дома — мистика
        3: [330, 392, 330, 440, 349, 294],         // часы — тикающая механика
        4: [147, 220, 294, 262, 330, 220],         // неон — электронный пульс
        5: [175, 220, 262, 349, 330, 262],         // башня — напряжение
        6: [262, 330, 392, 523, 392, 440, 523]     // пробуждение — тёплый финал
      };
      const notes = themes[ep] || themes[1];
      const wave = ep === 4 ? 'sawtooth' : (ep === 3 ? 'triangle' : 'sine');
      const tempo = ep === 3 ? 460 : (ep === 4 ? 380 : 640);
      let idx = 0;
      this.musicTimer = setInterval(() => {
        if (this.muted || this.volMusic <= 0.01) return;
        const n = notes[idx++ % notes.length];
        this.tone(n, 0.42, wave, ep === 4 ? 0.014 : 0.022, null, this.volMusic);
        if (ep === 3 && idx % 2 === 0) this.tone(980, 0.03, 'square', 0.012, 420, this.volMusic);
      }, tempo);
    },
    stopMusic() { if (this.musicTimer) clearInterval(this.musicTimer); this.musicTimer = null; },
    step() {
      this.stepTick++;
      if (this.stepTick % 16 === 0) this.tone(135 + Math.random() * 25, 0.045, 'triangle', 0.028, 75, this.volSfx);
    },
    interact() { this.tone(520, 0.09, 'triangle', 0.06, 720, this.volSfx); },
    pickup() { this.tone(660, 0.1, 'sine', 0.065, 988, this.volSfx); },
    puzzle() { [440, 554, 659, 880].forEach((f, i) => setTimeout(() => this.tone(f, 0.14, 'triangle', 0.065, null, this.volSfx), i * 85)); },
    secret() { [587, 740, 880, 1175].forEach((f, i) => setTimeout(() => this.tone(f, 0.18, 'sine', 0.075, null, this.volSfx), i * 95)); },
    typeTick() { this.tone(560 + (Math.random() - 0.5) * 60, 0.03, 'triangle', 0.02, null, this.volSfx); }
  };

  /* ---------- Сохранение ---------- */
  const defaultSave = {
    unlockedEp: 1,
    completedEps: [],
    currentEp: 1,
    secrets: [],
    collected: [],
    puzzles: {},
    volMusic: 40,
    volSfx: 75,
    completed: false
  };
  let save = Object.assign({}, defaultSave, readJSON(SAVE_KEY, {}));
  AudioSys.volMusic = save.volMusic / 100;
  AudioSys.volSfx = save.volSfx / 100;

  function persist() {
    save.volMusic = Math.round(AudioSys.volMusic * 100);
    save.volSfx = Math.round(AudioSys.volSfx * 100);
    writeJSON(SAVE_KEY, save);
  }

  /* ---------- Описание 6 районов ---------- */
  const DISTRICTS = {
    1: {
      name: 'Пустая площадь',
      bg: '#131b33', floor: '#1d2747', grid: '#2a3763', accent: '#ffd166', lampCol: '#ffe299',
      intro: ['Где это я?.. На карте этого города точно нет.', 'Тихо, никого нет, но фонари горят. Пора осмотреться!']
    },
    2: {
      name: 'Улица исчезающих домов',
      bg: '#141e2e', floor: '#1c2b3d', grid: '#294059', accent: '#80ffdb', lampCol: '#a2f5e6',
      intro: ['Эти здания будто дышат и исчезают…', 'Нужно найти три архитектурные подсказки и выровнять улицу.']
    },
    3: {
      name: 'Часы без времени',
      bg: '#1e1612', floor: '#2b1f18', grid: '#402e23', accent: '#f4a261', lampCol: '#ffd194',
      intro: ['Огромная часовая мастерская. Стрелки замерли.', 'Найду шестерёнки и запущу механизм времени!']
    },
    4: {
      name: 'Неоновый переулок',
      bg: '#0c0d24', floor: '#141633', grid: '#24295c', accent: '#ff4d94', lampCol: '#72efdd',
      intro: ['Неоновый переулок! Вывески мигают сами по себе.', 'Восстановлю питание и направлю световые панели к проходу.']
    },
    5: {
      name: 'Тайна центральной башни',
      bg: '#101829', floor: '#18243c', grid: '#283c63', accent: '#a8dadc', lampCol: '#d8f3dc',
      intro: ['Я внутри центральной башни. Здесь хранятся карты и ключи.', 'Кажется, город не исчез… он просто спит.']
    },
    6: {
      name: 'Город просыпается',
      bg: '#1b1d36', floor: '#25294a', grid: '#394070', accent: '#ffd166', lampCol: '#fff3b0',
      intro: ['Последний зал. Объединю все механизмы — пора разбудить город!']
    }
  };

  function makeObjectsForEp(ep) {
    if (ep === 1) return [
      { id: 'e1_fountain', x: 0, y: 0, r: 62, kind: 'fountain', label: 'Фонтан', done: false, decor: false,
        msg: ['Вода в фонтане застыла, как стекло. Внизу мерцает герб города.'] },
      { id: 'e1_map', x: -240, y: -110, r: 28, kind: 'map', label: 'Странная карта', done: false,
        msg: ['На карте нет названия. Только шесть районов и стрелка к центру.'] },
      { id: 'e1_clue', x: 240, y: -120, r: 28, kind: 'note', label: 'Первая подсказка', done: false,
        msg: ['Записка: «Когда город спит, ищи свет на указателе площади».'] },
      { id: 'e1_sign', x: 0, y: -250, r: 32, kind: 'switch', label: 'Старый указатель', done: false, req: ['e1_map', 'e1_clue'],
        msg: ['Указатель загудел и повернулся! Путь на улицу исчезающих домов открыт.'] },
      { id: 'e1_secret', x: -340, y: 180, r: 22, kind: 'secret', label: 'Символ города', done: false, secretId: 'sec_1',
        msg: ['Секрет найден: старинная монета с изображением спящей башни!'] }
    ];
    if (ep === 2) return [
      { id: 'e2_c1', x: -280, y: -160, r: 26, kind: 'note', label: 'Подсказка №1', done: false,
        msg: ['«Первый дом должен смотреть на север».'] },
      { id: 'e2_c2', x: 0, y: -180, r: 26, kind: 'note', label: 'Подсказка №2', done: false,
        msg: ['«Средний дом стоит между фонарями».'] },
      { id: 'e2_c3', x: 280, y: -160, r: 26, kind: 'note', label: 'Подсказка №3', done: false,
        msg: ['«Последний дом открывает арку дальше».'] },
      { id: 'e2_h1', x: -240, y: 40, r: 44, kind: 'house', label: 'Сдвинуть дом A', done: false, shift: 1,
        msg: ['Дом A плавно вернулся на своё место!'] },
      { id: 'e2_h2', x: 240, y: 40, r: 44, kind: 'house', label: 'Сдвинуть дом B', done: false, shift: 1,
        msg: ['Дом B закрепился! Улица снова целая.'] },
      { id: 'e2_gate', x: 0, y: -280, r: 32, kind: 'door', label: 'Арка к мастерской', done: false, req: ['e2_c1', 'e2_c2', 'e2_c3', 'e2_h1', 'e2_h2'],
        msg: ['Арка открыта! Впереди слышно тиканье часов.'] },
      { id: 'e2_secret', x: 340, y: 200, r: 22, kind: 'secret', label: 'Тайный ключ-значок', done: false, secretId: 'sec_2',
        msg: ['Секрет найден: миниатюрный ключ от исчезнувшего дома!'] }
    ];
    if (ep === 3) return [
      { id: 'e3_g1', x: -260, y: 120, r: 26, kind: 'gear', label: 'Шестерня I', done: false,
        msg: ['Нашла большую латунную шестерёнку!'] },
      { id: 'e3_g2', x: 270, y: 90, r: 26, kind: 'gear', label: 'Шестерня II', done: false,
        msg: ['Вторая шестерня! Почти всё готово.'] },
      { id: 'e3_sw1', x: -220, y: -150, r: 28, kind: 'switch', label: 'Рычаг маятника', done: false,
        msg: ['Маятник дрогнул и начал отсчитывать секунды.'] },
      { id: 'e3_sw2', x: 220, y: -150, r: 28, kind: 'switch', label: 'Рычаг пружины', done: false,
        msg: ['Пружина натянута! Осталось запустить циферблат.'] },
      { id: 'e3_clock', x: 0, y: -120, r: 48, kind: 'clock', label: 'Запустить часы', done: false, req: ['e3_g1', 'e3_g2', 'e3_sw1', 'e3_sw2'],
        msg: ['Бим-бом! Огромный механизм ожил, и время снова потекло!'] },
      { id: 'e3_secret', x: -350, y: -210, r: 22, kind: 'secret', label: 'Записка часовщика', done: false, secretId: 'sec_3',
        msg: ['Секрет найден: «Город спит, пока не зазвенят все его огни».'] }
    ];
    if (ep === 4) return [
      { id: 'e4_pwr', x: -280, y: -100, r: 30, kind: 'switch', label: 'Щит питания', done: false,
        msg: ['Питание восстановлено! Неоновые вывески засияли.'] },
      { id: 'e4_l1', x: -120, y: -200, r: 26, kind: 'neon', label: 'Панель луча I', done: false, req: ['e4_pwr'],
        msg: ['Луч повернулся к центральной двери!'] },
      { id: 'e4_l2', x: 120, y: -200, r: 26, kind: 'neon', label: 'Панель луча II', done: false, req: ['e4_pwr'],
        msg: ['Второй луч замкнул световую цепь!'] },
      { id: 'e4_sign', x: 260, y: 80, r: 30, kind: 'neon', label: 'Вывеска «БАШНЯ»', done: false, req: ['e4_pwr'],
        msg: ['Вывеска вспыхнула ярким неоном и указала секретный вход.'] },
      { id: 'e4_door', x: 0, y: -280, r: 34, kind: 'door', label: 'Дверь в башню', done: false, req: ['e4_l1', 'e4_l2', 'e4_sign'],
        msg: ['Секретный проход в центральную башню открыт!'] },
      { id: 'e4_secret', x: 350, y: -180, r: 22, kind: 'secret', label: 'Неоновая звезда', done: false, secretId: 'sec_4',
        msg: ['Секрет найден: светящийся жетон ночного переулка!'] }
    ];
    if (ep === 5) return [
      { id: 'e5_f1', x: -290, y: -130, r: 24, kind: 'map', label: 'Фрагмент карты I', done: false,
        msg: ['Первый фрагмент карты найден!'] },
      { id: 'e5_f2', x: 0, y: -220, r: 24, kind: 'map', label: 'Фрагмент карты II', done: false,
        msg: ['Второй фрагмент карты! Рисунок складывается.'] },
      { id: 'e5_f3', x: 290, y: -130, r: 24, kind: 'map', label: 'Фрагмент карты III', done: false,
        msg: ['Все три фрагмента карты собраны!'] },
      { id: 'e5_k1', x: -240, y: 150, r: 24, kind: 'key', label: 'Ключ I', done: false,
        msg: ['Найден серебряный ключ №1.'] },
      { id: 'e5_k2', x: 240, y: 150, r: 24, kind: 'key', label: 'Ключ II', done: false,
        msg: ['Найден золотой ключ №2.'] },
      { id: 'e5_seal', x: 0, y: -60, r: 42, kind: 'door', label: 'Печать зала', done: false, req: ['e5_f1', 'e5_f2', 'e5_f3', 'e5_k1', 'e5_k2'],
        msg: ['Печать снята! Центральный зал сна открыт.'] },
      { id: 'e5_secret', x: -350, y: 20, r: 22, kind: 'secret', label: 'Старое фото', done: false, secretId: 'sec_5',
        msg: ['Секрет найден: фотография города до его долгого сна.'] }
    ];
    return [
      { id: 'e6_time', x: -250, y: -110, r: 30, kind: 'clock', label: 'Механизм времени', done: false,
        msg: ['Механизм времени снова синхронизирован!'] },
      { id: 'e6_pwr', x: 250, y: -110, r: 30, kind: 'switch', label: 'Питание города', done: false,
        msg: ['Электричество пошло по всем улицам!'] },
      { id: 'e6_map', x: 0, y: -210, r: 30, kind: 'map', label: 'Установить карту', done: false,
        msg: ['Собранные фрагменты карты легли на своё место!'] },
      { id: 'e6_core', x: 0, y: -40, r: 48, kind: 'core', label: 'Запустить город!', done: false, req: ['e6_time', 'e6_pwr', 'e6_map'],
        msg: ['Фонари загорелись, окна вспыхнули тёплым светом… Город проснулся!'] },
      { id: 'e6_secret', x: 0, y: 200, r: 22, kind: 'secret', label: 'Искра рассвета', done: false, secretId: 'sec_6',
        msg: ['Секрет найден: последняя искра новогоднего чуда!'] }
    ];
  }

  /* ---------- Игровое состояние ---------- */
  const world = { halfW: 430, halfH: 310 };
  const state = {
    started: false,
    paused: false,
    ep: save.currentEp || 1,
    objs: [],
    cityAwake: false,
    awakeProg: 0,
    player: { x: 0, y: 170, vx: 0, vy: 0, dir: 1, walkPhase: 0, moving: false },
    cam: { x: 0, y: 0 },
    nearObj: null
  };

  const keys = {};
  const touchDirs = { up: false, down: false, left: false, right: false };

  const canvas = $('#ch44Canvas');
  const ctx = canvas.getContext('2d');
  let W = window.innerWidth, H = window.innerHeight;
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  /* ---------- Уведомления ---------- */
  let toastT = null;
  function toast(title, sub = '') {
    $('#ch44ToastTitle').textContent = title;
    $('#ch44ToastSub').textContent = sub;
    $('#ch44Toast').hidden = false;
    clearTimeout(toastT);
    toastT = setTimeout(() => { $('#ch44Toast').hidden = true; }, 2600);
  }

  /* ---------- Typewriter диалоги ---------- */
  const dlg = { active: false, typing: false, timer: null, queue: [], full: '', idx: 0, onDone: null };
  function stopTyping(reveal) {
    if (dlg.timer) clearTimeout(dlg.timer);
    dlg.timer = null;
    if (reveal) $('#ch44DlgText').textContent = dlg.full;
    dlg.typing = false;
    $('#ch44DlgText').classList.remove('ch44-typing');
  }
  function typeStep() {
    if (!dlg.typing) return;
    if (dlg.idx < dlg.full.length) {
      const ch = dlg.full[dlg.idx++];
      $('#ch44DlgText').textContent = dlg.full.slice(0, dlg.idx);
      if (!/\s/.test(ch) && dlg.idx % 2 === 1) AudioSys.typeTick();
      dlg.timer = setTimeout(typeStep, /[.!?…]/.test(ch) ? 95 : 24);
    } else {
      stopTyping(true);
    }
  }
  function startDlg(lines, onDone = null) {
    stopTyping(false);
    dlg.queue = lines.slice();
    dlg.onDone = onDone;
    dlg.active = true;
    $('#ch44Dlg').hidden = false;
    advanceDlg();
  }
  function advanceDlg() {
    if (!dlg.active) return;
    if (dlg.typing) { stopTyping(true); return; }
    if (!dlg.queue.length) {
      stopTyping(false);
      $('#ch44Dlg').hidden = true;
      dlg.active = false;
      const cb = dlg.onDone; dlg.onDone = null;
      if (cb) cb();
      return;
    }
    const text = dlg.queue.shift();
    dlg.full = text;
    dlg.idx = 0;
    dlg.typing = true;
    $('#ch44DlgWho').textContent = 'Матя';
    $('#ch44DlgText').textContent = '';
    $('#ch44DlgText').classList.add('ch44-typing');
    typeStep();
  }

  /* ---------- Загрузка эпизода ---------- */
  function loadEp(ep, showIntro = true) {
    state.ep = ep;
    save.currentEp = ep;
    if (ep > save.unlockedEp) save.unlockedEp = ep;
    state.cityAwake = false;
    state.awakeProg = 0;
    state.objs = makeObjectsForEp(ep);
    // Восстановить найденные секреты и собранные предметы
    state.objs.forEach((o) => {
      if (o.secretId && save.secrets.includes(o.secretId)) o.done = true;
      if (save.collected.includes(o.id)) o.done = true;
    });
    state.player.x = 0; state.player.y = 190;
    state.cam.x = 0; state.cam.y = 90;
    AudioSys.startMusic(ep);
    persist();
    syncHud();
    if (showIntro) {
      const f = $('#ch44Fade');
      f.classList.add('ch44-fade-in');
      setTimeout(() => {
        f.classList.remove('ch44-fade-in');
        startDlg(DISTRICTS[ep].intro);
      }, 280);
    }
  }

  function syncHud() {
    const d = DISTRICTS[state.ep];
    const mainObjs = state.objs.filter((o) => o.kind !== 'secret');
    const doneCount = mainObjs.filter((o) => o.done).length;
    $('#ch44HudEp').textContent = `Эпизод ${state.ep}/6`;
    $('#ch44HudTitle').textContent = d.name;
    $('#ch44HudTask').textContent = `Задачи: ${doneCount}/${mainObjs.length}`;
    $('#ch44HudSecrets').textContent = `✦ ${save.secrets.length}/6`;
    $('#ch44BtnMute').textContent = AudioSys.muted ? '🔇' : '🔊';
    renderEpBtns();
  }

  function renderEpBtns() {
    const box = $('#ch44EpBtns');
    box.innerHTML = '';
    for (let i = 1; i <= 6; i++) {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = String(i);
      if (i === state.ep) b.className = 'ch44-cur';
      b.addEventListener('click', () => { togglePause(); loadEp(i); });
      box.appendChild(b);
    }
  }

  /* ---------- Взаимодействие с объектами ---------- */
  function tryInteract() {
    if (dlg.active) { advanceDlg(); return; }
    if (state.paused || !state.nearObj) return;
    const obj = state.nearObj;
    if (obj.done) {
      startDlg([`Это уже сделано: ${obj.label}.`]);
      return;
    }
    if (obj.req) {
      const missing = obj.req.filter((id) => {
        const ref = state.objs.find((x) => x.id === id);
        return ref && !ref.done;
      });
      if (missing.length > 0) {
        AudioSys.interact();
        startDlg(['Сначала нужно осмотреть и активировать другие объекты в этом районе.']);
        return;
      }
    }

    obj.done = true;
    if (obj.secretId) {
      if (!save.secrets.includes(obj.secretId)) save.secrets.push(obj.secretId);
      AudioSys.secret();
      toast('СЕКРЕТ НАЙДЕН!', obj.label);
    } else {
      if (!save.collected.includes(obj.id)) save.collected.push(obj.id);
      if (obj.kind === 'door' || obj.kind === 'clock' || obj.kind === 'core') AudioSys.puzzle();
      else AudioSys.pickup();
      toast(obj.label, 'Выполнено');
    }
    persist();
    syncHud();

    const isFinalCore = (state.ep === 6 && obj.id === 'e6_core');
    if (isFinalCore) {
      state.cityAwake = true;
      startDlg(obj.msg, () => {
        if (!save.completedEps.includes(6)) save.completedEps.push(6);
        save.completed = true;
        persist();
        Bridge.complete({ chapter: 44, title: 'Город, которого нет на карте', completed: true, secrets: save.secrets.length, nextChapter: 45, timestamp: Date.now() });
        setTimeout(() => {
          $('#ch44EndSub').textContent = `Город проснулся! Найдено секретов: ${save.secrets.length} из 6.`;
          $('#ch44EndModal').hidden = false;
        }, 1200);
      });
      return;
    }

    startDlg(obj.msg, () => {
      const mainLeft = state.objs.some((o) => o.kind !== 'secret' && !o.done);
      if (!mainLeft && state.ep < 6) {
        if (!save.completedEps.includes(state.ep)) save.completedEps.push(state.ep);
        if (state.ep + 1 > save.unlockedEp) save.unlockedEp = state.ep + 1;
        persist();
        $('#ch44EpDoneTitle').textContent = `Эпизод ${state.ep} завершён!`;
        $('#ch44EpDoneStats').textContent = `Район «${DISTRICTS[state.ep].name}» открыт. Секретов найдено: ${save.secrets.length}/6.`;
        $('#ch44EpDoneModal').hidden = false;
      }
    });
  }

  /* ---------- Отрисовка Мати (утверждённый образ из главы 27) ---------- */
  function drawMatya(sx, sy, t) {
    const bob = state.player.moving ? Math.abs(Math.sin(state.player.walkPhase)) * 5 : Math.sin(t * 2.5) * 1.5;
    const legSwing = state.player.moving ? Math.sin(state.player.walkPhase) * 7 : 0;

    // Тень
    ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
    ctx.beginPath(); ctx.ellipse(sx, sy + 20, 18, 7, 0, 0, Math.PI * 2); ctx.fill();

    // Ноги (тёмно-синие брюки)
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#1d3557'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(sx - 6, sy - 2 - bob); ctx.lineTo(sx - 6 - legSwing, sy + 16); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(sx + 6, sy - 2 - bob); ctx.lineTo(sx + 6 + legSwing, sy + 16); ctx.stroke();

    // Руки в розовой куртке
    ctx.strokeStyle = '#ff4d94'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(sx - 12, sy - 22 - bob); ctx.lineTo(sx - 17, sy - 6 - bob + legSwing * 0.5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(sx + 12, sy - 22 - bob); ctx.lineTo(sx + 17, sy - 6 - bob - legSwing * 0.5); ctx.stroke();

    // Туловище (ярко-розовая куртка)
    ctx.fillStyle = '#ff4d94';
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(sx - 14, sy - 30 - bob, 28, 30, 9) : ctx.rect(sx - 14, sy - 30 - bob, 28, 30);
    ctx.fill();

    // Жёлтые звёзды на куртке
    ctx.fillStyle = '#ffd43b';
    [[-6, -21], [6, -21], [-5, -10], [5, -10]].forEach(([ox, oy]) => {
      ctx.beginPath(); ctx.arc(sx + ox, sy + oy - bob, 2.7, 0, Math.PI * 2); ctx.fill();
    });

    // Кудрявые светло-русые волосы
    ctx.fillStyle = '#b5835a';
    ctx.beginPath(); ctx.arc(sx - 13, sy - 41 - bob, 9, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(sx + 13, sy - 41 - bob, 9, 0, Math.PI * 2); ctx.fill();

    // Голова
    ctx.fillStyle = '#f7c59f';
    ctx.beginPath(); ctx.arc(sx, sy - 42 - bob, 14, 0, Math.PI * 2); ctx.fill();

    // Большие карие глаза
    const exOff = state.player.dir * 2;
    ctx.fillStyle = '#4a2511';
    ctx.beginPath(); ctx.arc(sx - 5 + exOff, sy - 42 - bob, 2.7, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(sx + 5 + exOff, sy - 42 - bob, 2.7, 0, Math.PI * 2); ctx.fill();

    // Маленькая полосатая праздничная шапочка
    ctx.fillStyle = '#ff4d94';
    ctx.beginPath();
    ctx.moveTo(sx - 11, sy - 52 - bob);
    ctx.lineTo(sx + 11, sy - 52 - bob);
    ctx.lineTo(sx + 4, sy - 68 - bob);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#ffd43b'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(sx - 7, sy - 58 - bob); ctx.lineTo(sx + 7, sy - 58 - bob); ctx.stroke();
    ctx.fillStyle = '#fff3bf';
    ctx.beginPath(); ctx.arc(sx + 4, sy - 68 - bob, 3.2, 0, Math.PI * 2); ctx.fill();
  }

  /* ---------- Отрисовка мира ---------- */
  function drawObject(o, sx, sy, t, accent) {
    if (o.kind === 'fountain') {
      ctx.fillStyle = '#2b3a67';
      ctx.beginPath(); ctx.arc(sx, sy, o.r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = o.done ? '#72efdd' : '#4a6fa5';
      ctx.beginPath(); ctx.arc(sx, sy, o.r - 12, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = accent; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(sx, sy, o.r, 0, Math.PI * 2); ctx.stroke();
      return;
    }
    if (o.kind === 'house') {
      const wob = o.done ? 0 : Math.sin(t * 2 + o.x) * 6;
      ctx.fillStyle = o.done ? '#3d5a80' : 'rgba(61, 90, 128, 0.55)';
      ctx.fillRect(sx - 38 + wob, sy - 34, 76, 68);
      ctx.strokeStyle = o.done ? '#80ffdb' : '#ffd166'; ctx.lineWidth = 3;
      ctx.strokeRect(sx - 38 + wob, sy - 34, 76, 68);
      return;
    }
    if (o.kind === 'clock' || o.kind === 'core') {
      ctx.fillStyle = o.done ? '#ffd166' : '#3d314a';
      ctx.beginPath(); ctx.arc(sx, sy, o.r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = accent; ctx.lineWidth = 4; ctx.stroke();
      const ang = o.done ? t * 2.5 : -0.6;
      ctx.strokeStyle = o.done ? '#1b1d2e' : '#fff';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + Math.cos(ang) * (o.r - 10), sy + Math.sin(ang) * (o.r - 10)); ctx.stroke();
      return;
    }
    if (o.kind === 'secret') {
      if (o.done) return;
      const pulse = 1 + Math.sin(t * 5) * 0.2;
      ctx.fillStyle = '#ff4d94';
      ctx.beginPath(); ctx.arc(sx, sy, 10 * pulse, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2; ctx.stroke();
      return;
    }
    // Стандартные интерактивные объекты (карта, записка, ключ, щит, дверь, неон)
    const color = o.done ? '#7bf1a8' : (o.kind === 'neon' ? '#ff4d94' : accent);
    ctx.fillStyle = o.done ? 'rgba(123, 241, 168, 0.25)' : 'rgba(16, 22, 42, 0.85)';
    ctx.beginPath(); ctx.arc(sx, sy, 22, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = color; ctx.font = '900 13px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const glyph = o.kind === 'map' ? '🗺' : o.kind === 'note' ? '📜' : o.kind === 'key' ? '🔑' : o.kind === 'gear' ? '⚙' : o.kind === 'door' ? '🚪' : '⚡';
    ctx.fillText(glyph, sx, sy + 1);
  }

  function render(t) {
    const d = DISTRICTS[state.ep];
    if (state.cityAwake && state.awakeProg < 1) state.awakeProg = Math.min(1, state.awakeProg + 0.008);

    ctx.fillStyle = d.bg;
    ctx.fillRect(0, 0, W, H);

    // Смещение камеры
    const ox = W * 0.5 - state.cam.x;
    const oy = H * 0.5 - state.cam.y;

    // Площадь / район
    ctx.fillStyle = d.floor;
    ctx.fillRect(ox - world.halfW, oy - world.halfH, world.halfW * 2, world.halfH * 2);

    // Плитка улиц
    ctx.strokeStyle = d.grid; ctx.lineWidth = 1;
    for (let x = -world.halfW; x <= world.halfW; x += 60) {
      ctx.beginPath(); ctx.moveTo(ox + x, oy - world.halfH); ctx.lineTo(ox + x, oy + world.halfH); ctx.stroke();
    }
    for (let y = -world.halfH; y <= world.halfH; y += 60) {
      ctx.beginPath(); ctx.moveTo(ox - world.halfW, oy + y); ctx.lineTo(ox + world.halfW, oy + y); ctx.stroke();
    }

    // Граница района (стены/здания)
    ctx.strokeStyle = d.accent; ctx.lineWidth = 4;
    ctx.strokeRect(ox - world.halfW, oy - world.halfH, world.halfW * 2, world.halfH * 2);

    // Уличные фонари по углам
    [[-340, -240], [340, -240], [-340, 220], [340, 220]].forEach(([lx, ly]) => {
      const gx = ox + lx, gy = oy + ly;
      const rad = state.cityAwake ? 160 + state.awakeProg * 120 : 95;
      const g = ctx.createRadialGradient(gx, gy, 4, gx, gy, rad);
      g.addColorStop(0, d.lampCol + (state.cityAwake ? 'bb' : '55'));
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(gx, gy, rad, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = d.lampCol;
      ctx.beginPath(); ctx.arc(gx, gy, 5, 0, Math.PI * 2); ctx.fill();
    });

    // Объекты района
    state.objs.forEach((o) => drawObject(o, ox + o.x, oy + o.y, t, d.accent));

    // Матя
    drawMatya(ox + state.player.x, oy + state.player.y, t);

    // Подсказка [E] над ближайшим объектом
    if (state.nearObj && !dlg.active && !state.paused) {
      const nx = ox + state.nearObj.x;
      const ny = oy + state.nearObj.y - (state.nearObj.r > 35 ? state.nearObj.r + 18 : 38);
      const txt = `[E] ${state.nearObj.label}`;
      ctx.font = '800 13px system-ui';
      const tw = ctx.measureText(txt).width + 18;
      ctx.fillStyle = 'rgba(14, 18, 36, 0.92)';
      ctx.fillRect(nx - tw / 2, ny - 14, tw, 26);
      ctx.strokeStyle = d.accent; ctx.lineWidth = 2;
      ctx.strokeRect(nx - tw / 2, ny - 14, tw, 26);
      ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(txt, nx, ny - 1);
    }

    // Тёплое сияние пробуждения города
    if (state.cityAwake) {
      ctx.fillStyle = `rgba(255, 214, 102, ${0.18 * state.awakeProg})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  /* ---------- Игровой цикл ---------- */
  function update(dt) {
    if (!state.started || state.paused || dlg.active) { state.player.moving = false; return; }
    let dx = 0, dy = 0;
    if (keys.KeyW || keys.ArrowUp || touchDirs.up) dy -= 1;
    if (keys.KeyS || keys.ArrowDown || touchDirs.down) dy += 1;
    if (keys.KeyA || keys.ArrowLeft || touchDirs.left) dx -= 1;
    if (keys.KeyD || keys.ArrowRight || touchDirs.right) dx += 1;

    const speed = (keys.ShiftLeft || keys.ShiftRight) ? 255 : 175;
    if (dx !== 0 || dy !== 0) {
      const len = Math.hypot(dx, dy);
      dx /= len; dy /= len;
      state.player.x = Math.max(-world.halfW + 24, Math.min(world.halfW - 24, state.player.x + dx * speed * dt));
      state.player.y = Math.max(-world.halfH + 40, Math.min(world.halfH - 24, state.player.y + dy * speed * dt));
      if (dx !== 0) state.player.dir = dx > 0 ? 1 : -1;
      state.player.moving = true;
      state.player.walkPhase += dt * 11;
      AudioSys.step();
    } else {
      state.player.moving = false;
    }

    // Плавное следование камеры
    state.cam.x += (state.player.x - state.cam.x) * Math.min(1, dt * 6);
    state.cam.y += (state.player.y - state.cam.y) * Math.min(1, dt * 6);

    // Поиск ближайшего интерактивного объекта
    let best = null, bestDist = 76;
    state.objs.forEach((o) => {
      if (o.kind === 'secret' && o.done) return;
      const d = Math.hypot(state.player.x - o.x, state.player.y - o.y) - (o.r * 0.45);
      if (d < bestDist) { bestDist = d; best = o; }
    });
    state.nearObj = best;
  }

  let lastT = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - lastT) * 0.001);
    lastT = now;
    update(dt);
    render(now * 0.001);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  /* ---------- UI и события ---------- */
  function togglePause() {
    state.paused = !state.paused;
    $('#ch44PauseModal').hidden = !state.paused;
  }

  if (save.currentEp > 1 || save.collected.length > 0 || save.secrets.length > 0) {
    $('#ch44BtnContinue').hidden = false;
  }

  $('#ch44VolMusic').value = String(save.volMusic);
  $('#ch44VolMusic').addEventListener('input', (e) => { AudioSys.volMusic = Number(e.target.value) / 100; persist(); });
  $('#ch44VolSfx').value = String(save.volSfx);
  $('#ch44VolSfx').addEventListener('input', (e) => { AudioSys.volSfx = Number(e.target.value) / 100; persist(); });

  function start(resume = false) {
    $('#ch44Menu').hidden = true;
    $('#ch44Viewport').hidden = false;
    state.started = true;
    if (resume) loadEp(save.currentEp || 1, true);
    else {
      save = Object.assign({}, defaultSave, { volMusic: save.volMusic, volSfx: save.volSfx });
      persist();
      loadEp(1, true);
    }
  }

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    switch (btn.id) {
      case 'ch44BtnStart': start(false); break;
      case 'ch44BtnContinue': start(true); break;
      case 'ch44BtnMenuBack':
      case 'ch44BtnPauseMenu':
      case 'ch44BtnEndMenu': Bridge.goMenu(); break;
      case 'ch44BtnPause':
      case 'ch44BtnResume': togglePause(); break;
      case 'ch44BtnRestartEp': togglePause(); loadEp(state.ep, true); break;
      case 'ch44BtnMute': AudioSys.muted = !AudioSys.muted; syncHud(); break;
      case 'ch44DlgNext': advanceDlg(); break;
      case 'ch44BtnNextEp': $('#ch44EpDoneModal').hidden = true; loadEp(state.ep + 1, true); break;
      case 'ch44BtnNextCh': Bridge.goNext(); break;
      case 'ch44BtnReplay': $('#ch44EndModal').hidden = true; start(false); break;
      case 'ch44TouchE': tryInteract(); break;
    }
  });
  $('#ch44Dlg').addEventListener('click', (e) => { if (!e.target.closest('button')) advanceDlg(); });

  // Сенсорные стрелки
  document.querySelectorAll('.ch44-tbtn[data-dir]').forEach((b) => {
    const dir = b.dataset.dir;
    const on = (e) => { e.preventDefault(); touchDirs[dir] = true; };
    const off = (e) => { e.preventDefault(); touchDirs[dir] = false; };
    b.addEventListener('touchstart', on, { passive: false });
    b.addEventListener('touchend', off, { passive: false });
    b.addEventListener('mousedown', on);
    b.addEventListener('mouseup', off);
    b.addEventListener('mouseleave', off);
  });

  window.addEventListener('keydown', (e) => {
    keys[e.code] = true;
    if (e.code === 'Escape' && state.started) { togglePause(); return; }
    if (dlg.active && (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyE')) {
      e.preventDefault(); advanceDlg(); return;
    }
    if (e.code === 'KeyE' && state.started) { e.preventDefault(); tryInteract(); }
  });
  window.addEventListener('keyup', (e) => { keys[e.code] = false; });
})();
