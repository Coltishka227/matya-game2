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
  let volumeLevel = (() => {
    try {
      const v = localStorage.getItem('ch27_volume');
      return v !== null ? Math.max(0, Math.min(1, Number(v) / 100)) : 0.75;
    } catch { return 0.75; }
  })();
  let animEnabled = rootSettings.anim !== false;

  const Bridge = {
    saveProgress(payload) {
      writeJSON('ch27_progress', payload);
      try {
        if (window.parent && window.parent !== window && typeof window.parent.onChapterCompleted === 'function') {
          window.parent.onChapterCompleted(27, payload);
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
          window.parent.loadChapter(28);
          return;
        }
      } catch {}
      location.href = '../chapter28/index.html';
    }
  };

  /* ---------- Оригинальный звуковой движок (Web Audio API, запуск по действию игрока) ---------- */
  const AudioEngine = {
    ctx: null,
    bgTimer: null,
    currentTheme: 'village',
    getCtx() {
      if (!soundEnabled || volumeLevel <= 0) return null;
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
    playNote(freq, dur = 0.22, type = 'triangle', gainScale = 0.045, delay = 0) {
      const ctx = this.getCtx();
      if (!ctx) return;
      try {
        const startAt = ctx.currentTime + delay;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, startAt);
        const peak = Math.max(0.0005, gainScale * volumeLevel);
        gain.gain.setValueAtTime(0.0005, startAt);
        gain.gain.exponentialRampToValueAtTime(peak, startAt + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0005, startAt + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(startAt);
        osc.stop(startAt + dur + 0.02);
      } catch {}
    },
    clickOk() {
      this.playNote(523.25, 0.12, 'triangle', 0.045, 0);
      this.playNote(659.25, 0.16, 'triangle', 0.045, 0.09);
    },
    clickErr() {
      this.playNote(220, 0.16, 'sawtooth', 0.035, 0);
      this.playNote(185, 0.18, 'sawtooth', 0.03, 0.1);
    },
    fanfare() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, idx) => this.playNote(n, 0.24, 'triangle', 0.05, idx * 0.13));
    },
    portal() {
      this.playNote(330, 0.28, 'sine', 0.05, 0);
      this.playNote(493.88, 0.3, 'triangle', 0.045, 0.14);
      this.playNote(783.99, 0.38, 'sine', 0.045, 0.28);
    },
    startTheme(theme) {
      this.currentTheme = theme;
      clearInterval(this.bgTimer);
      const patterns = {
        village: [523.25, 659.25, 783.99, 659.25, 587.33, 783.99, 880, 783.99],
        forest: [392.0, 466.16, 523.25, 440.0, 349.23, 440.0],
        lab: [440.0, 554.37, 659.25, 880.0, 659.25, 554.37],
        finale: [523.25, 659.25, 783.99, 1046.5, 880.0, 783.99, 659.25, 783.99],
        farewell: [440.0, 392.0, 349.23, 392.0, 440.0, 329.63]
      };
      const seq = patterns[theme] || patterns.village;
      let step = 0;
      const intervalMs = theme === 'farewell' ? 1200 : 780;
      this.bgTimer = setInterval(() => {
        if (!soundEnabled || volumeLevel <= 0) return;
        const note = seq[step % seq.length];
        step++;
        const wave = theme === 'forest' ? 'sine' : (theme === 'lab' ? 'square' : 'triangle');
        const vol = theme === 'lab' ? 0.016 : 0.024;
        this.playNote(note, 0.26, wave, vol, 0);
      }, intervalMs);
    },
    stopTheme() {
      clearInterval(this.bgTimer);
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

  function showSysNotify(title, sub) {
    const box = $('#sysNotify');
    $('#sysNotifyTitle').textContent = title;
    $('#sysNotifySub').textContent = sub;
    box.hidden = false;
  }

  /* ---------- Управление персонажами и анимациями ---------- */
  function setCastVisible(sel, visible) {
    const el = $(sel);
    if (!el) return;
    el.hidden = !visible;
    el.classList.toggle('actor-hidden', !visible);
    if (visible) {
      el.style.display = 'block';
    } else {
      el.style.display = 'none';
    }
  }

  let typingTimer = null;
  let typingFullText = '';
  let typingActive = false;

  function finishTypingImmediately() {
    if (!typingActive) return;
    clearInterval(typingTimer);
    typingTimer = null;
    typingActive = false;
    const el = $('#dlgText');
    if (el) el.textContent = typingFullText;
  }

  function animateDialogueText(fullText, who) {
    clearInterval(typingTimer);
    typingTimer = null;
    typingFullText = fullText;
    const el = $('#dlgText');
    if (!el) return;

    if (!animEnabled) {
      typingActive = false;
      el.textContent = fullText;
      return;
    }

    typingActive = true;
    el.classList.remove('typing-in');
    void el.offsetWidth;
    el.classList.add('typing-in');
    el.innerHTML = '<span class="dlg-caret"></span>';

    let i = 0;
    const pitch = who === 'Ветка' ? 370 : (who === 'Ярик' ? 460 : 540);
    typingTimer = setInterval(() => {
      i += 2;
      if (i >= fullText.length) {
        clearInterval(typingTimer);
        typingTimer = null;
        typingActive = false;
        el.textContent = fullText;
        return;
      }
      el.innerHTML = fullText.slice(0, i).replace(/&/g, '&amp;').replace(/</g, '&lt;') + '<span class="dlg-caret"></span>';
      if (i % 6 === 0) {
        AudioEngine.playNote(pitch, 0.032, 'sine', 0.014, 0);
      }
    }, 22);
  }

  function setSpeaker(who) {
    const map = {
      'Матя': '#matyaCast',
      'Ярик': '#yarikCast',
      'Поппи': '#poppyCast',
      'Ветка': '#branchCast'
    };
    ['#matyaCast', '#yarikCast', '#poppyCast', '#branchCast'].forEach((sel) => {
      const el = $(sel);
      if (el) el.classList.toggle('speaking', sel === map[who]);
    });
  }

  function setYarikState(mood, walking = false) {
    const el = $('#yarikCast');
    if (!el) return;
    el.classList.toggle('walking', Boolean(walking));
    const mouth = $('#yarikMouth');
    const tear = $('#yarikTear');
    if (!mouth) return;
    if (mood === 'Радость') {
      mouth.setAttribute('d', 'M131 146 Q144 159 157 146');
      if (tear) tear.style.opacity = '0.65';
    } else if (mood === 'Удивление' || mood === 'Испуг') {
      mouth.setAttribute('d', 'M138 148 A6 8 0 1 0 150 148 A6 8 0 1 0 138 148');
      if (tear) tear.style.opacity = '1';
    } else if (mood === 'Прощание' || mood === 'Лёгкая грусть') {
      mouth.setAttribute('d', 'M133 151 Q144 146 155 151');
      if (tear) tear.style.opacity = '1';
    } else {
      mouth.setAttribute('d', 'M132 148 Q144 155 155 147');
      if (tear) tear.style.opacity = '0.9';
    }
  }

  function updateVisualMode(mode, musicActive = true) {
    const vp = $('#trollViewport');
    vp.classList.remove('mode-village', 'mode-forest', 'mode-lab');
    vp.classList.add(`mode-${mode}`);
    vp.classList.toggle('music-muted', !musicActive);

    $('#sceneVillage').hidden = mode === 'forest' || mode === 'lab';
    $('#sceneForest').hidden = mode !== 'forest';
    $('#sceneLab').hidden = mode !== 'lab';
  }

  /* ---------- Диалоговая система с ветвлениями ---------- */
  let dlgQueue = [];
  let dlgDoneCallback = null;

  function runDialogue(lines, onDone) {
    dlgQueue = lines.slice();
    dlgDoneCallback = onDone || null;
    $('#dlg').hidden = false;
    nextDlgLine();
  }

  function nextDlgLine() {
    if (!dlgQueue.length) {
      $('#dlg').hidden = true;
      setSpeaker(null);
      if (typeof dlgDoneCallback === 'function') {
        const cb = dlgDoneCallback;
        dlgDoneCallback = null;
        cb();
      }
      return;
    }
    const item = dlgQueue.shift();
    setSpeaker(item.who);
    if (item.who === 'Ярик') {
      setYarikState(item.emotion || 'Разговор', false);
    }
    $('#dlgWho').textContent = item.who;
    $('#dlgMood').textContent = item.emotion || 'Диалог';
    animateDialogueText(item.text, item.who);

    const choicesBox = $('#dlgChoices');
    const nextBtn = $('#dlgNext');
    if (Array.isArray(item.choices) && item.choices.length) {
      choicesBox.hidden = false;
      nextBtn.hidden = true;
      choicesBox.innerHTML = '';
      item.choices.forEach((ch) => {
        const btn = document.createElement('button');
        btn.className = 'dlg-choice-btn';
        btn.textContent = ch.label;
        btn.addEventListener('click', () => {
          choicesBox.hidden = true;
          nextBtn.hidden = false;
          if (ch.reply) {
            dlgQueue.unshift(ch.reply);
          }
          nextDlgLine();
        });
        choicesBox.appendChild(btn);
      });
    } else {
      choicesBox.hidden = true;
      nextBtn.hidden = false;
    }
  }

  $('#dlgNext').addEventListener('click', () => {
    if (typingActive) {
      finishTypingImmediately();
      return;
    }
    nextDlgLine();
  });
  $('#dlgText').addEventListener('click', () => {
    if (typingActive) finishTypingImmediately();
  });

  /* ---------- Состояние главы 27 ---------- */
  const state = {
    episode: 1,
    exploredVillage: new Set(),
    villageSecretFound: false,
    cluesFound: new Set(),
    fragmentsFound: new Set(),
    hintUnlocked: false,
    plantsSolved: false,
    labChannel: 0,
    labMaxChannels: 3,
    finaleSynced: false
  };

  function setCounter(text) {
    $('#counterBadge').textContent = text;
  }

  function clearProps() {
    $('#sceneProps').innerHTML = '';
  }

  /* =========================================================
     ЭПИЗОД 1. ДОБРО ПОЖАЛОВАТЬ В ПОП-ДЕРЕВНЮ
     ========================================================= */
  function startEpisode1Arrival() {
    state.episode = 1;
    clearProps();
    updateVisualMode('village', true);
    AudioEngine.startTheme('village');

    setCastVisible('#matyaCast', true);
    setCastVisible('#yarikCast', true);
    setCastVisible('#poppyCast', true);
    setCastVisible('#branchCast', true);
    setCastVisible('#extraTrollsCast', true);

    setYarikState('Удивление', false);
    $('#hudEp').textContent = 'Эпизод 1/6: Добро пожаловать в Поп-деревню';
    $('#missionBadge').textContent = 'ПОП-ДЕРЕВНЯ · ИССЛЕДОВАНИЕ';
    setCounter('Эпизод 1/6');
    showSysNotify('WORLD 02 — THE TROLL WORLD', 'ПОП-ДЕРЕВНЯ · ПРАЗДНИК МУЗЫКИ');

    runDialogue([
      { who: 'Ярик', emotion: 'Удивление', text: 'Ничего себе... Похоже, мы перенеслись прямо в какой-то бесконечный музыкальный сад! Всё вокруг будто светится.' },
      {
        who: 'Матя',
        emotion: 'Радость',
        text: 'Смотри, Ярик, какие огромные цветы и яркие домики! Мы впервые попадаем в такой мир вместе.',
        choices: [
          {
            label: '«Пойдём познакомимся с жителями деревни!»',
            reply: { who: 'Ярик', emotion: 'Радость', text: 'Давай! Главное — не потеряться среди этих цветных тропинок.' }
          },
          {
            label: '«Выглядит сказочно, но давай присмотримся»',
            reply: { who: 'Ярик', emotion: 'Задумчивость', text: 'Согласен. Красота классная, но мало ли какие сюрпризы тут бывают.' }
          }
        ]
      },
      { who: 'Поппи', emotion: 'Радость', text: 'Приве-е-ет! Я Поппи! Вы новенькие в Поп-деревне? Давайте скорее обнимемся или погуляем — у нас как раз начинается праздник!' },
      { who: 'Ветка', emotion: 'Осторожность', text: 'Хм... Новые гости — это, конечно, весело, но сначала стоит осмотреться, прежде чем пускаться в пляс.' },
      { who: 'Поппи', emotion: 'Энтузиазм', text: 'Ой, да ладно тебе, Ветка! Пусть Матя и Ярик осмотрят деревню, а DJ Suki сейчас задаст отличный ритм!' }
    ], () => {
      renderEpisode1Walk();
    });
  }

  function renderEpisode1Walk() {
    clearProps();
    const panel = $('#epPanel');
    panel.hidden = false;
    panel.innerHTML = `
      <h3>Прогулка по Поп-деревне</h3>
      <p class="lead">Осмотри домики, музыкальные цветы и жителей деревни (нужно изучить минимум 3 точки), затем начни выступление DJ Suki.</p>
      <div class="grid-cards" id="ep1Cards"></div>
      <div class="feed-line" id="ep1Feed">Подсказка: нажимай на объекты в деревне или на точки на экране.</div>
      <div style="margin-top:12px;display:flex;gap:10px;flex-wrap:wrap;">
        <button id="bStartDjSuki" class="btn-primary sm" ${state.exploredVillage.size >= 3 ? '' : 'disabled'}>DJ Suki начинает выступление</button>
      </div>
    `;

    const spots = [
      { id: 'pod1', title: 'Розовый домик-стручок', desc: 'Уютный дом с тёплым светом и гирляндами.', msg: 'Поппи: «В этом домике любят петь колыбельные перед сном!»', x: '22%', y: '56%' },
      { id: 'pod2', title: 'Бирюзовый домик', desc: 'Домик с звонкими колокольчиками у входа.', msg: 'Ярик: «Смотри, у них даже двери отзываются мягким звоном.»', x: '78%', y: '56%' },
      { id: 'flowers', title: 'Поющие цветы', desc: 'Лепестки качаются в такт лёгкому ветерку.', msg: 'Матя: «Цветы подпевают мелодии деревни!»', x: '15%', y: '74%' },
      { id: 'friends', title: 'Гай Даймонд, Бигги и Купер', desc: 'Весёлая компания у праздничной поляны.', msg: 'Гай Даймонд: «Блеск и ритм — вот наш секрет отличного настроения!»', x: '58%', y: '68%' },
      { id: 'secret', title: 'Секрет у корней дерева', desc: 'Блестящий медальон-нота спрятан в траве.', msg: 'Находка! Вы нашли декоративный секрет — «Золотую ноту Поп-деревни»!', x: '44%', y: '80%' }
    ];

    const grid = $('#ep1Cards');
    spots.forEach((sp) => {
      const done = state.exploredVillage.has(sp.id);
      const card = document.createElement('div');
      card.className = `card-box ${done ? 'ok' : ''}`;
      card.innerHTML = `<b>${sp.title}</b><span>${sp.desc}</span><button class="btn-ghost" style="padding:7px 10px;font-size:12.5px;">${done ? 'Осмотрено ✓' : 'Осмотреть'}</button>`;
      const trigger = () => {
        state.exploredVillage.add(sp.id);
        if (sp.id === 'secret') state.villageSecretFound = true;
        AudioEngine.clickOk();
        $('#ep1Feed').textContent = sp.msg;
        setCounter(`Точек осмотрено: ${state.exploredVillage.size}/${spots.length}`);
        renderEpisode1Walk();
      };
      card.querySelector('button').addEventListener('click', trigger);
      grid.appendChild(card);

      const hs = document.createElement('button');
      hs.className = `world-hotspot ${done ? 'done' : ''}`;
      hs.style.left = sp.x;
      hs.style.top = sp.y;
      hs.textContent = sp.id === 'secret' ? '✨ Секрет' : '🎵';
      hs.title = sp.title;
      hs.addEventListener('click', trigger);
      $('#sceneProps').appendChild(hs);
    });

    $('#bStartDjSuki').addEventListener('click', () => {
      $('#epPanel').hidden = true;
      clearProps();
      AudioEngine.playNote(587.33, 0.18, 'triangle', 0.05, 0);
      AudioEngine.playNote(783.99, 0.22, 'triangle', 0.05, 0.14);
      setTimeout(() => {
        AudioEngine.stopTheme();
        AudioEngine.playNote(196, 0.35, 'sawtooth', 0.03, 0);
        updateVisualMode('village', false);
        setYarikState('Удивление', false);
        showSysNotify('ВНИМАНИЕ', 'МУЗЫКА ВНЕЗАПНО ОБОРВАЛАСЬ');
        runDialogue([
          { who: 'Поппи', emotion: 'Удивление', text: 'Ой?! DJ Suki, что случилось?! Почему музыка резко остановилась?!' },
          { who: 'Ярик', emotion: 'Удивление', text: 'Странно... Цветы замерли, и звук словно выключили одним щелчком!' },
          { who: 'Ветка', emotion: 'Осторожность', text: 'Я же говорил... Здесь происходит что-то неладное. Пойдёмте проверять музыкальное дерево!' }
        ], () => {
          startEpisode2LastNote();
        });
      }, 650);
    });
  }

  /* =========================================================
     ЭПИЗОД 2. ПОСЛЕДНЯЯ НОТА
     ========================================================= */
  function startEpisode2LastNote() {
    state.episode = 2;
    state.cluesFound.clear();
    clearProps();
    updateVisualMode('village', false);
    $('#hudEp').textContent = 'Эпизод 2/6: Последняя нота';
    $('#missionBadge').textContent = 'ПОСЛЕДНЯЯ НОТА · УЛИКИ';
    setCounter('Улик: 0/3');

    const panel = $('#epPanel');
    panel.hidden = false;
    panel.innerHTML = `
      <h3>Поиски у музыкального дерева</h3>
      <p class="lead">Поппи пробует петь, но ноты обрываются. Осмотри музыкальное дерево, странные следы и повреждённые музыкальные элементы.</p>
      <div class="grid-cards" id="ep2Cards"></div>
      <div class="feed-line" id="ep2Feed">Поппи: «Ля-ля-ми... ой, куда пропала следующая нота?!»</div>
      <div style="margin-top:12px;">
        <button id="bToEp3Forest" class="btn-primary sm" ${state.cluesFound.size >= 3 ? '' : 'disabled'}>Отправиться в Лес потерянных звуков</button>
      </div>
    `;

    const clues = [
      { id: 'tree', title: 'Музыкальное дерево', desc: 'Крона тускло мерцает, а ветви не откликаются на ритм.', msg: 'Матя: «Дерево будто ждёт недостающих нот, чтобы снова зазвучать.»', x: '50%', y: '48%' },
      { id: 'tracks', title: 'Странные следы', desc: 'Необычные отпечатки тянутся от поляны в сторону дальнего леса.', msg: 'Ветка: «Следы ведут к Лесу потерянных звуков. Будьте начеку!»', x: '52%', y: '79%' },
      { id: 'broken', title: 'Повреждённые колокольчики', desc: 'Мелодичные бутоны молчат и теряют звук на полуслове.', msg: 'Ярик: «Смотрите, звуковые волны обрываются прямо у корней — словно уходят в лес!»', x: '36%', y: '68%' }
    ];

    const grid = $('#ep2Cards');
    clues.forEach((cl) => {
      const found = state.cluesFound.has(cl.id);
      const card = document.createElement('div');
      card.className = `card-box ${found ? 'ok' : ''}`;
      card.innerHTML = `<b>${cl.title}</b><span>${cl.desc}</span><button class="btn-ghost" style="padding:7px 10px;font-size:12.5px;">${found ? 'Изучено ✓' : 'Изучить'}</button>`;
      const pick = () => {
        state.cluesFound.add(cl.id);
        AudioEngine.clickOk();
        $('#ep2Feed').textContent = cl.msg;
        setCounter(`Улик: ${state.cluesFound.size}/3`);
        renderEpisode2CluesUI(clues);
      };
      card.querySelector('button').addEventListener('click', pick);
      grid.appendChild(card);

      const hs = document.createElement('button');
      hs.className = `world-hotspot ${found ? 'done' : ''}`;
      hs.style.left = cl.x;
      hs.style.top = cl.y;
      hs.textContent = found ? '✓' : '🔍';
      hs.addEventListener('click', pick);
      $('#sceneProps').appendChild(hs);
    });

    $('#bToEp3Forest').addEventListener('click', () => {
      $('#epPanel').hidden = true;
      clearProps();
      setYarikState('Задумчивость', true);
      runDialogue([
        { who: 'Ярик', emotion: 'Задумчивость', text: 'Всё сходится: звуки утекают в Лес потерянных звуков. Пойдём, Матя, разберёмся!' },
        { who: 'Поппи', emotion: 'Решимость', text: 'Мы обязательно вернём нашу музыку! Вперёд!' }
      ], () => {
        setYarikState('Задумчивость', false);
        startEpisode3LostForest();
      });
    });
  }

  function renderEpisode2CluesUI(clues) {
    const grid = $('#ep2Cards');
    if (!grid) return;
    grid.innerHTML = '';
    clues.forEach((cl) => {
      const found = state.cluesFound.has(cl.id);
      const card = document.createElement('div');
      card.className = `card-box ${found ? 'ok' : ''}`;
      card.innerHTML = `<b>${cl.title}</b><span>${cl.desc}</span><button class="btn-ghost" style="padding:7px 10px;font-size:12.5px;">${found ? 'Изучено ✓' : 'Изучить'}</button>`;
      card.querySelector('button').addEventListener('click', () => {
        state.cluesFound.add(cl.id);
        AudioEngine.clickOk();
        $('#ep2Feed').textContent = cl.msg;
        setCounter(`Улик: ${state.cluesFound.size}/3`);
        renderEpisode2CluesUI(clues);
        if ($('#bToEp3Forest')) $('#bToEp3Forest').disabled = state.cluesFound.size < 3;
      });
      grid.appendChild(card);
    });
    if ($('#bToEp3Forest')) $('#bToEp3Forest').disabled = state.cluesFound.size < 3;
  }

  /* =========================================================
     ЭПИЗОД 3. ЛЕС ПОТЕРЯННЫХ ЗВУКОВ
     ========================================================= */
  function startEpisode3LostForest() {
    state.episode = 3;
    state.fragmentsFound.clear();
    state.hintUnlocked = false;
    state.plantsSolved = false;
    clearProps();
    updateVisualMode('forest', false);
    AudioEngine.startTheme('forest');

    $('#hudEp').textContent = 'Эпизод 3/6: Лес потерянных звуков';
    $('#missionBadge').textContent = 'ЛЕС ЗВУКОВ · ФРАГМЕНТЫ И РАСТЕНИЯ';
    setCounter('Фрагменты: 0/3');

    runDialogue([
      { who: 'Ветка', emotion: 'Осторожность', text: 'Тихо слишком... Даже светлячки и музыкальные грибы словно прислушиваются.' },
      { who: 'Ярик', emotion: 'Задумчивость', text: 'Смотри, Матя: вокруг разбросаны музыкальные фрагменты, а растения ждут правильный порядок нот.' }
    ], () => {
      renderEpisode3ForestPanel();
    });
  }

  function renderEpisode3ForestPanel() {
    clearProps();
    const panel = $('#epPanel');
    panel.hidden = false;

    const frags = [
      { id: 'f1', label: 'Фрагмент «До-ре» у лилового гриба', freq: 523.25, x: '22%', y: '66%' },
      { id: 'f2', label: 'Фрагмент «Ми-соль» у мшистой тропы', freq: 659.25, x: '50%', y: '76%' },
      { id: 'f3', label: 'Фрагмент «Ля-до» (подсказка Ярика у бирюзового гриба)', freq: 880.0, x: '78%', y: '66%' }
    ];

    const targetSeq = ['До', 'Ми', 'Соль'];
    const notesMap = { 'До': 523.25, 'Ми': 659.25, 'Соль': 783.99 };

    panel.innerHTML = `
      <h3>Лес потерянных звуков</h3>
      <p class="lead">1) Собери 3 музыкальных фрагмента. 2) Нажми на подсказку Ярика, чтобы открыть третий фрагмент. 3) Верни растениям мелодию: <b>До → Ми → Соль</b>.</p>
      <div class="grid-cards" id="fragGrid"></div>
      <div style="margin:10px 0;display:flex;gap:8px;flex-wrap:wrap;" id="plantSeqBox"></div>
      <div class="feed-line" id="ep3Feed">Ярик: «Я заметил слабый отблеск у правого гриба — нажми “Подсказка Ярика”, чтобы найти третий фрагмент!»</div>
      <div style="margin-top:12px;">
        <button id="bToEp4Lab" class="btn-primary sm" ${state.fragmentsFound.size === 3 && state.plantsSolved ? '' : 'disabled'}>Войти в музыкальную лабораторию</button>
      </div>
    `;

    const fragGrid = $('#fragGrid');
    frags.forEach((fr) => {
      const isThirdLocked = fr.id === 'f3' && !state.hintUnlocked;
      const got = state.fragmentsFound.has(fr.id);
      const box = document.createElement('div');
      box.className = `card-box ${got ? 'ok' : ''}`;
      if (isThirdLocked) {
        box.innerHTML = `<b>Третий фрагмент скрыт</b><span>Ярик заметил знак неподалёку.</span><button class="btn-ghost" id="btnYarikHint" style="padding:7px 10px;font-size:12.5px;">Подсказка Ярика</button>`;
        box.querySelector('#btnYarikHint').addEventListener('click', () => {
          state.hintUnlocked = true;
          setYarikState('Радость', false);
          AudioEngine.clickOk();
          $('#ep3Feed').textContent = 'Ярик: «Вот он! Третий фрагмент открыт — теперь можно забрать его!»';
          renderEpisode3ForestPanel();
        });
      } else {
        box.innerHTML = `<b>${fr.label}</b><span>${got ? 'Собран ✓' : 'Доступен для сбора'}</span><button class="btn-ghost" style="padding:7px 10px;font-size:12.5px;" ${got ? 'disabled' : ''}>${got ? 'Собран' : 'Подобрать'}</button>`;
        const pickFrag = () => {
          if (state.fragmentsFound.has(fr.id)) return;
          state.fragmentsFound.add(fr.id);
          AudioEngine.playNote(fr.freq, 0.22, 'triangle', 0.05, 0);
          $('#ep3Feed').textContent = `Получен ${fr.label}!`;
          setCounter(`Фрагменты: ${state.fragmentsFound.size}/3`);
          renderEpisode3ForestPanel();
        };
        box.querySelector('button').addEventListener('click', pickFrag);

        const hs = document.createElement('button');
        hs.className = `world-hotspot ${got ? 'done' : ''}`;
        hs.style.left = fr.x;
        hs.style.top = fr.y;
        hs.textContent = got ? '♪ ✓' : '♪ Нота';
        hs.addEventListener('click', pickFrag);
        $('#sceneProps').appendChild(hs);
      }
      fragGrid.appendChild(box);
    });

    let currentAttempt = [];
    const seqBox = $('#plantSeqBox');
    ['До', 'Ми', 'Соль'].forEach((n) => {
      const btn = document.createElement('button');
      btn.className = 'note-btn';
      btn.textContent = `🌿 Растение «${n}»`;
      btn.addEventListener('click', () => {
        AudioEngine.playNote(notesMap[n], 0.24, 'sine', 0.05, 0);
        currentAttempt.push(n);
        const idx = currentAttempt.length - 1;
        if (currentAttempt[idx] !== targetSeq[idx]) {
          currentAttempt = [];
          AudioEngine.clickErr();
          $('#ep3Feed').textContent = 'Попробуем ещё раз: растения ждут порядок До → Ми → Соль.';
          return;
        }
        if (currentAttempt.length === targetSeq.length) {
          state.plantsSolved = true;
          AudioEngine.clickOk();
          $('#ep3Feed').textContent = 'Растения засветились и снова качаются в такт! Рядом виднеется старая музыкальная лаборатория.';
          renderEpisode3ForestPanel();
        } else {
          $('#ep3Feed').textContent = `Выбрано: ${currentAttempt.join(' → ')}...`;
        }
      });
      seqBox.appendChild(btn);
    });

    $('#bToEp4Lab').addEventListener('click', () => {
      $('#epPanel').hidden = true;
      clearProps();
      runDialogue([
        { who: 'Поппи', emotion: 'Удивление', text: 'Смотрите! За деревьями скрывается музыкальная лаборатория — она связана с гармонией всей деревни!' },
        { who: 'Ярик', emotion: 'Энергия', text: 'Пойдём внутрь: я помогу с последовательностями, а ты настроишь каналы установки!' }
      ], () => {
        startEpisode4MusicLab();
      });
    });
  }

  /* =========================================================
     ЭПИЗОД 4. МУЗЫКАЛЬНАЯ ЛАБОРАТОРИЯ
     ========================================================= */
  function startEpisode4MusicLab() {
    state.episode = 4;
    state.labChannel = 0;
    clearProps();
    updateVisualMode('lab', true);
    AudioEngine.startTheme('lab');

    $('#hudEp').textContent = 'Эпизод 4/6: Музыкальная лаборатория';
    $('#missionBadge').textContent = 'ЛАБОРАТОРИЯ · НАСТРОЙКА КАНАЛОВ';
    setCounter('Каналы: 0/3');

    runDialogue([
      { who: 'Ярик', emotion: 'Задумчивость', text: 'Крутые пульты! Я запомню подсказку последовательности, а ты повторяй её на музыкальных клавишах.' },
      { who: 'Ветка', emotion: 'Осторожность', text: 'Действуй аккуратно — если собьёшься, просто повторишь попытку сначала.' }
    ], () => {
      renderEpisode4LabPuzzle();
    });
  }

  function renderEpisode4LabPuzzle() {
    const panel = $('#epPanel');
    panel.hidden = false;

    const padNotes = [
      { id: 'P1', label: 'Кристалл Ля', freq: 440.0 },
      { id: 'P2', label: 'Резонатор До#', freq: 554.37 },
      { id: 'P3', label: 'Камертон Ми', freq: 659.25 },
      { id: 'P4', label: 'Синт Ля-верх', freq: 880.0 }
    ];

    const channelPatterns = [
      ['P1', 'P3'],
      ['P2', 'P3', 'P4'],
      ['P1', 'P2', 'P4', 'P3']
    ];

    if (state.labChannel >= state.labMaxChannels) {
      panel.innerHTML = `
        <h3>Все 3 музыкальных канала настроены!</h3>
        <p class="lead">Музыкальная лаборатория заработала, но Поппи заметила странный внешний сигнал у музыкального дерева.</p>
        <button id="bToEp5FinaleShow" class="btn-primary sm">Перейти к Большому выступлению</button>
      `;
      $('#bToEp5FinaleShow').addEventListener('click', () => {
        panel.hidden = true;
        startEpisode5BigPerformance();
      });
      return;
    }

    const pattern = channelPatterns[state.labChannel];
    const patternNames = pattern.map((id) => padNotes.find((n) => n.id === id).label);
    let userSeq = [];

    panel.innerHTML = `
      <h3>Канал ${state.labChannel + 1} из ${state.labMaxChannels}</h3>
      <p class="lead">Послушай пример или следуй подсказке: <b>${patternNames.join(' → ')}</b>.</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
        <button id="btnPlayExample" class="btn-ghost" style="padding:8px 12px;font-size:13px;">▶ Проиграть пример</button>
      </div>
      <div class="grid-cards" id="labPads"></div>
      <div class="feed-line" id="labFeed">Ярик подсказывает: «Повторяй последовательность шаг за шагом!»</div>
    `;

    const playExample = () => {
      pattern.forEach((id, i) => {
        const item = padNotes.find((n) => n.id === id);
        AudioEngine.playNote(item.freq, 0.24, 'triangle', 0.05, i * 0.32);
      });
      $('#labFeed').textContent = `Пример проигран: ${patternNames.join(' → ')}`;
    };

    $('#btnPlayExample').addEventListener('click', playExample);

    const padsWrap = $('#labPads');
    padNotes.forEach((pad) => {
      const btn = document.createElement('button');
      btn.className = 'note-btn';
      btn.textContent = `🎛 ${pad.label}`;
      btn.addEventListener('click', () => {
        AudioEngine.playNote(pad.freq, 0.24, 'triangle', 0.05, 0);
        userSeq.push(pad.id);
        const idx = userSeq.length - 1;
        if (userSeq[idx] !== pattern[idx]) {
          userSeq = [];
          AudioEngine.clickErr();
          $('#labFeed').textContent = `Сбой на шаге ${idx + 1}. Ничего страшного — попробуй ещё раз!`;
          return;
        }
        if (userSeq.length === pattern.length) {
          state.labChannel++;
          AudioEngine.clickOk();
          setCounter(`Каналы: ${state.labChannel}/${state.labMaxChannels}`);
          toast(`Канал ${state.labChannel} активирован!`);
          renderEpisode4LabPuzzle();
        } else {
          $('#labFeed').textContent = `Принято (${userSeq.length}/${pattern.length})...`;
        }
      });
      padsWrap.appendChild(btn);
    });
  }

  /* =========================================================
     ЭПИЗОД 5. БОЛЬШОЕ ВЫСТУПЛЕНИЕ
     ========================================================= */
  function startEpisode5BigPerformance() {
    state.episode = 5;
    state.finaleSynced = false;
    updateVisualMode('village', false);

    $('#hudEp').textContent = 'Эпизод 5/6: Большое выступление';
    $('#missionBadge').textContent = 'БОЛЬШОЕ ВЫСТУПЛЕНИЕ · СИНХРОНИЗАЦИЯ';
    setCounter('Ритм: ожидание');

    runDialogue([
      { who: 'Поппи', emotion: 'Радость', text: 'Музыкальное дерево всё ещё чувствует неизвестный сигнал! Давайте соберём всю деревню на Большое выступление!' },
      { who: 'Ярик', emotion: 'Энергия', text: 'Отличная идея! Я помогу удержать ритм вместе с DJ Suki, Гаем Даймондом, Купером, Бигги и Веткой!' }
    ], () => {
      renderEpisode5RhythmChallenge();
    });
  }

  function renderEpisode5RhythmChallenge() {
    const panel = $('#epPanel');
    panel.hidden = false;

    const layers = [
      { id: 'rhythm', title: 'Ритм-секция DJ Suki и Купера', freq: 261.63, done: false },
      { id: 'harmony', title: 'Мелодия Поппи, Ярика и Мати', freq: 523.25, done: false },
      { id: 'chorus', title: 'Хор Ветки, Гая Даймонда и Бигги', freq: 783.99, done: false }
    ];
    let syncedCount = 0;

    panel.innerHTML = `
      <h3>Финальное музыкальное испытание</h3>
      <p class="lead">Синхронизируй все три музыкальные линии (Ритм → Гармония → Хор), а затем запусти финальный аккорд!</p>
      <div class="grid-cards" id="syncCards"></div>
      <div class="feed-line" id="syncFeed">Ярик: «Синхронизируй все три линии по порядку, и музыка вернётся во всю деревню!»</div>
      <div style="margin-top:12px;">
        <button id="bLaunchGrandShow" class="btn-primary sm" disabled>Запустить финальную последовательность</button>
      </div>
    `;

    const cardsWrap = $('#syncCards');
    layers.forEach((ly, idx) => {
      const card = document.createElement('div');
      card.className = 'card-box';
      card.innerHTML = `<b>${ly.title}</b><span>Линия ${idx + 1}/3</span><button class="btn-ghost" style="padding:7px 10px;font-size:12.5px;">Синхронизировать</button>`;
      const btn = card.querySelector('button');
      btn.addEventListener('click', () => {
        if (idx !== syncedCount) {
          AudioEngine.clickErr();
          $('#syncFeed').textContent = `Сначала подключи линию №${syncedCount + 1}!`;
          return;
        }
        ly.done = true;
        syncedCount++;
        card.classList.add('ok');
        btn.textContent = 'Синхронизировано ✓';
        btn.disabled = true;
        AudioEngine.playNote(ly.freq, 0.25, 'triangle', 0.05, 0);
        setCounter(`Линии: ${syncedCount}/3`);
        $('#syncFeed').textContent = `Подключено: ${ly.title}!`;
        if (syncedCount === layers.length) {
          $('#bLaunchGrandShow').disabled = false;
        }
      });
      cardsWrap.appendChild(card);
    });

    $('#bLaunchGrandShow').addEventListener('click', () => {
      panel.hidden = true;
      state.finaleSynced = true;
      updateVisualMode('village', true);
      AudioEngine.startTheme('finale');
      AudioEngine.fanfare();
      setYarikState('Радость', false);
      showSysNotify('МУЗЫКА ВЕРНУЛАСЬ', 'ПОП-ДЕРЕВНЯ СНОВА ПОЁТ И ТАНЦУЕТ');
      toast('Музыкальное дерево засияло! Цветы и жители деревни ожили!');

      setTimeout(() => {
        startEpisode6LastSong();
      }, 1500);
    });
  }

  /* =========================================================
     ЭПИЗОД 6. ПОСЛЕДНЯЯ ПЕСНЯ, ПРОЩАНИЕ ЯРИКА И ФИНАЛ
     ========================================================= */
  function startEpisode6LastSong() {
    state.episode = 6;
    updateVisualMode('village', true);
    $('#hudEp').textContent = 'Эпизод 6/6: Последняя песня';
    $('#missionBadge').textContent = 'ПОСЛЕДНЯЯ ПЕСНЯ · ПРАЗДНИК И ПРОЩАНИЕ';
    setCounter('Эпизод 6/6');

    runDialogue([
      { who: 'Поппи', emotion: 'Радость', text: 'Ура-а! Вы спасли нашу музыку! Матя и Ярик — вы настоящие друзья Поп-деревни!' },
      { who: 'Ветка', emotion: 'Признание', text: 'Ладно, признаю: без вашей помощи мы бы возились намного дольше. Спасибо, что выручили.' },
      { who: 'Ярик', emotion: 'Радость', text: 'Было здорово петь и танцевать со всеми вами — Поп-деревня точно запомнится надолго!' }
    ], () => {
      startYarikFarewellScene();
    });
  }

  function startYarikFarewellScene() {
    setCastVisible('#poppyCast', false);
    setCastVisible('#branchCast', false);
    setCastVisible('#extraTrollsCast', false);
    $('#yarikCast').style.left = '34%';
    $('#yarikCast').style.transform = 'scale(1.14)';
    $('#matyaCast').style.left = '14%';
    setYarikState('Прощание', false);
    AudioEngine.startTheme('farewell');

    runDialogue([
      { who: 'Ярик', emotion: 'Прощание', text: 'Кажется, мне уже пора возвращаться.' },
      { who: 'Матя', emotion: 'Теплота', text: 'Ярик... Спасибо, что был рядом в этом мире. Мы здорово всё преодолели вместе.' },
      { who: 'Ярик', emotion: 'Прощание', text: 'Спасибо, что взяла меня с собой. Я рад, что мы смогли пройти это приключение вместе.' },
      { who: 'Матя', emotion: 'Улыбка', text: 'Я тоже очень рада, что мы прошли этот путь вдвоём. Ты отличный спутник!' },
      { who: 'Ярик', emotion: 'Прощание', text: 'Береги себя, ладно? И не забывай иногда отдыхать от всех этих путешествий.' },
      { who: 'Матя', emotion: 'Прощание', text: 'Обязательно буду отдыхать, обещаю. Пока, Ярик — до новых встреч!' }
    ], () => {
      const yEl = $('#yarikCast');
      setYarikState('Прощание', true);
      yEl.classList.add('farewell-exit');
      AudioEngine.playNote(440, 0.35, 'sine', 0.035, 0);

      setTimeout(() => {
        setCastVisible('#yarikCast', false);
        yEl.classList.remove('farewell-exit');
        yEl.style.transform = '';
        yEl.style.left = '22%';
        toast('Ярик вернулся домой.');

        setTimeout(() => {
          startPoppyAndDimensionalSignal();
        }, 1100);
      }, 950);
    });
  }

  function startPoppyAndDimensionalSignal() {
    setCastVisible('#poppyCast', true);
    AudioEngine.startTheme('village');
    showSysNotify(
      'MUSIC SYSTEM: RESTORED · WORLD STATUS: STABLE',
      'UNKNOWN SIGNAL: DETECTED · SIGNAL SOURCE: UNIDENTIFIED · FREQUENCY MATCH: DIMENSIONAL NETWORK'
    );

    runDialogue([
      { who: 'Поппи', emotion: 'Поддержка', text: 'Ярик ушёл домой, но ты не одна, Матя! Впереди ещё столько удивительных миров и друзей!' },
      { who: 'Матя', emotion: 'Задумчивость', text: 'Смотри — устройство снова поймало неизвестный сигнал. Похоже, он связан с сетью миров, которую я встретила раньше...' }
    ], () => {
      startFinalChapter27Transition();
    });
  }

  function startFinalChapter27Transition() {
    AudioEngine.stopTheme();
    AudioEngine.portal();

    Bridge.saveProgress({
      chapter: 27,
      title: 'КОГДА МУЗЫКА ИСЧЕЗЛА',
      universe: 'Trolls (2016)',
      completed: true,
      villageSecretFound: state.villageSecretFound,
      fragmentsFound: state.fragmentsFound.size,
      plantsSolved: state.plantsSolved,
      labChannelsRestored: state.labMaxChannels,
      finaleSynced: state.finaleSynced,
      yarikFarewellCompleted: true,
      signalDetected: true,
      nextConnection: 'THE GALAXY',
      nextChapter: 28,
      timestamp: Date.now()
    });

    runDialogue([
      { who: 'Поппи', emotion: 'Радость', text: 'Счастливого пути, Матя! Пусть в следующей галактике звучит самая лучшая музыка!' }
    ], () => {
      const flash = $('#portalFlash');
      $('#portalBadge').textContent = 'NEXT CONNECTION: THE GALAXY';
      const hint = $('#nextHintBanner');
      hint.hidden = false;
      hint.textContent = '★ Космическая тропа среди звёзд и далёких планет — привет по планетам ждёт впереди ★';
      flash.hidden = false;

      setTimeout(() => {
        $('#fadeScreen').classList.add('on');
        setTimeout(() => {
          flash.hidden = true;
          $('#hud').hidden = true;
          $('#sysNotify').hidden = true;
          $('#fadeScreen').classList.remove('on');
          $('#end').hidden = false;
          AudioEngine.fanfare();
        }, 700);
      }, 2100);
    });
  }

  /* ---------- Интерактивные клики по фоновым элементам и персонажам ---------- */
  $('#musicTree').addEventListener('click', () => {
    AudioEngine.playNote(587.33, 0.22, 'triangle', 0.045, 0);
    toast(state.finaleSynced ? 'Музыкальное дерево сияет и наполняет деревню мелодиями!' : 'Музыкальное дерево ждёт гармонии.');
  });
  $('#podHouse1').addEventListener('click', () => toast('Розовый домик тролля с тёплым светом.'));
  $('#podHouse2').addEventListener('click', () => toast('Бирюзовый домик со звонкими украшениями.'));
  $('#poppyCast').addEventListener('click', () => toast('Поппи: «Улыбка и музыка делают любой день ярче!»'));
  $('#branchCast').addEventListener('click', () => toast('Ветка: «Я всегда готов подстраховать, если что-то пойдёт не так.»'));
  $('#yarikCast').addEventListener('click', () => {
    setYarikState('Радость', false);
    toast('Ярик: «Держу ритм рядом с тобой, Матя!»');
  });
  $('#matyaCast').addEventListener('click', () => toast('Матя: «Продолжаем исследовать новые миры!»'));

  /* ---------- Настройки и кнопки ---------- */
  function applyAnim() {
    document.body.classList.toggle('no-anim', !animEnabled);
  }
  function syncMuteIcon() {
    $('#bQuickMute').textContent = soundEnabled && volumeLevel > 0 ? '🔊' : '🔇';
  }


  $('#menu').hidden = false;
  $('#end').hidden = true;
  $('#trollViewport').hidden = true;

  $('#oAnim').checked = animEnabled;
  $('#oSnd').checked = soundEnabled;
  $('#oVol').value = String(Math.round(volumeLevel * 100));
  applyAnim();
  syncMuteIcon();

  $('#oAnim').addEventListener('change', (e) => {
    animEnabled = e.target.checked;
    applyAnim();
  });
  $('#oSnd').addEventListener('change', (e) => {
    soundEnabled = e.target.checked;
    try { localStorage.setItem('soundEnabled', String(soundEnabled)); } catch {}
    if (!soundEnabled) AudioEngine.stopTheme();
    syncMuteIcon();
  });
  $('#oVol').addEventListener('input', (e) => {
    volumeLevel = Math.max(0, Math.min(1, Number(e.target.value) / 100));
    try { localStorage.setItem('ch27_volume', String(Math.round(volumeLevel * 100))); } catch {}
    syncMuteIcon();
  });
  $('#bQuickMute').addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    $('#oSnd').checked = soundEnabled;
    try { localStorage.setItem('soundEnabled', String(soundEnabled)); } catch {}
    if (!soundEnabled) AudioEngine.stopTheme();
    syncMuteIcon();
  });

  $('#bStart').addEventListener('click', () => {
    $('#menu').hidden = true;
    $('#trollViewport').hidden = false;
    setCastVisible('#yarikCast', true);
    setCastVisible('#matyaCast', true);
    startEpisode1Arrival();
  });
  $('#bMenuBack').addEventListener('click', () => Bridge.goMenu());
  $('#bHudMenu').addEventListener('click', () => {
    AudioEngine.stopTheme();
    Bridge.goMenu();
  });
  $('#bMenu').addEventListener('click', () => Bridge.goMenu());
  $('#bNext').addEventListener('click', () => Bridge.goNext());
  $('#bAgain').addEventListener('click', () => location.reload());
})();
