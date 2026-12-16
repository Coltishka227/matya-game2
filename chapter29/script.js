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
      const v = localStorage.getItem('ch29_volume');
      return v !== null ? Math.max(0, Math.min(1, Number(v) / 100)) : 0.75;
    } catch { return 0.75; }
  })();
  let animEnabled = rootSettings.anim !== false;

  const Bridge = {
    saveProgress(payload) {
      writeJSON('ch29_progress', payload);
      try {
        if (window.parent && window.parent !== window && typeof window.parent.onChapterCompleted === 'function') {
          window.parent.onChapterCompleted(29, payload);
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
          window.parent.loadChapter(30);
          return;
        }
      } catch {}
      location.href = '../chapter30/index.html';
    }
  };

  /* ---------- Звуковой движок ---------- */
  const SFX = {
    ctx: null,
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
    tone(freq, dur = 0.15, type = 'triangle', vol = 0.04, delay = 0) {
      const ctx = this.getCtx();
      if (!ctx) return;
      try {
        const t = ctx.currentTime + delay;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, t);
        const peak = Math.max(0.0005, vol * volumeLevel);
        g.gain.setValueAtTime(0.0005, t);
        g.gain.exponentialRampToValueAtTime(peak, t + 0.018);
        g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + dur + 0.02);
      } catch {}
    },
    ok() {
      this.tone(523.25, 0.1, 'triangle', 0.045, 0);
      this.tone(659.25, 0.14, 'triangle', 0.045, 0.09);
    },
    err() {
      this.tone(195, 0.15, 'sawtooth', 0.035, 0);
      this.tone(160, 0.18, 'sawtooth', 0.03, 0.1);
    },
    ring() {
      this.tone(784, 0.1, 'sine', 0.04, 0);
      this.tone(987.77, 0.12, 'sine', 0.04, 0.11);
    },
    fanfare() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        this.tone(f, 0.2, 'triangle', 0.05, i * 0.11);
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

  function showSysNotify(title, sub) {
    const box = $('#sysNotify');
    $('#sysNotifyTitle').textContent = title;
    $('#sysNotifySub').textContent = sub;
    box.hidden = false;
  }

  /* ---------- Персонажи и 7 локаций ---------- */
  function setCastVisible(sel, visible) {
    const el = $(sel);
    if (!el) return;
    el.hidden = !visible;
    el.classList.toggle('actor-hidden', !visible);
    el.style.display = visible ? 'block' : 'none';
  }

  function setSpeaker(who) {
    const map = {
      'Матя': '#matyaCast',
      'Пим': '#pimCast',
      'Чарли': '#charlieCast',
      'Мистер Босс': '#bossCast',
      'Клиент': '#clientCast'
    };
    ['#matyaCast', '#pimCast', '#charlieCast', '#bossCast', '#clientCast'].forEach((sel) => {
      const el = $(sel);
      if (el) el.classList.toggle('speaking', sel === map[who]);
    });
  }

  function setLocation(locKey) {
    const svgMap = {
      'street-office': '#locStreetOffice',
      'reception': '#locReception',
      'main-office': '#locMainOffice',
      'boss-office': '#locBossOffice',
      'city-client': '#locCityClient',
      'secret-room': '#locSecretRoom',
      'finale-street': '#locFinaleStreet'
    };
    Object.entries(svgMap).forEach(([k, sel]) => {
      const g = $(sel);
      if (g) g.hidden = k !== locKey;
    });
  }

  /* ---------- Диалоги с посимвольной анимацией печати ---------- */
  let dlgQueue = [];
  let dlgDoneCallback = null;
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
    const pitch = who === 'Чарли' ? 320 : (who === 'Мистер Босс' ? 430 : 540);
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
        SFX.tone(pitch, 0.03, 'sine', 0.015, 0);
      }
    }, 20);
  }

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
          if (ch.reply) dlgQueue.unshift(ch.reply);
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

  /* ---------- Состояние главы 29 ---------- */
  const state = {
    episode: 1,
    officeItems: new Set(),
    clientClues: new Set(),
    clientHappy: false,
    evidenceItems: new Set(),
    ep4Steps: new Set(),
    puzzlesSolved: new Set()
  };

  function clearProps() {
    $('#sceneProps').innerHTML = '';
  }

  /* =========================================================
     ЭПИЗОД 1. НОВЕНЬКАЯ В SMILING FRIENDS
     ========================================================= */
  function startEpisode1Office() {
    state.episode = 1;
    state.officeItems.clear();
    clearProps();

    setLocation('street-office');
    setCastVisible('#matyaCast', true);
    setCastVisible('#pimCast', false);
    setCastVisible('#charlieCast', false);
    setCastVisible('#bossCast', false);
    setCastVisible('#clientCast', false);

    $('#hudEp').textContent = 'Эпизод 1/6: Новенькая в Smiling Friends';
    $('#missionBadge').textContent = 'SMILING FRIENDS · ПРИЁМНАЯ';
    $('#invBadge').textContent = 'Офис: 0/6';
    showSysNotify('NEXT CONNECTION: UNKNOWN CITY', 'ЗДАНИЕ SMILING FRIENDS ОБНАРУЖЕНО');

    runDialogue([
      { who: 'Матя', emotion: 'Удивление', text: 'Ничего себе! Здание в форме огромной жёлтой улыбки... Вывеска гласит: «Smiling Friends»!' }
    ], () => {
      setLocation('reception');
      setCastVisible('#pimCast', true);
      setCastVisible('#charlieCast', true);
      SFX.ring();

      runDialogue([
        { who: 'Пим', emotion: 'Радость', text: 'ПРИВЕТ! Добро пожаловать в Smiling Friends! Я Пим! Мы здесь помогаем людям снова улыбаться и находить радость в жизни!' },
        { who: 'Чарли', emotion: 'Скепсис', text: 'Э-э, привет. Я Чарли. Слушай, ты случайно не ошиблась дверью? У нас тут обычно просто странные звонки от клиентов, а не гости из других измерений.' },
        { who: 'Матя', emotion: 'Дружелюбие', text: 'Я Матя! Меня привёл сюда сигнал межпространственной сети — и, кажется, вам как раз нужна помощь!' }
      ], () => {
        setLocation('boss-office');
        setCastVisible('#bossCast', true);
        SFX.ok();

        runDialogue([
          { who: 'Мистер Босс', emotion: 'Энергия', text: 'ХА-ХА! Новое лицо! Обожаю инициативу! Сегодня в городе полно хмурых граждан, а в системе творится какая-то чертовщина!' },
          { who: 'Мистер Босс', emotion: 'Деловитость', text: 'Матя, официально назначаю тебя стажёром-помощником Пима и Чарли! Сначала осмотрите основной офис и беритесь за первый вызов!' }
        ], () => {
          setCastVisible('#bossCast', false);
          setLocation('main-office');
          renderEpisode1OfficeExplore();
        });
      });
    });
  }

  function renderEpisode1OfficeExplore() {
    clearProps();
    const panel = $('#epPanel');
    panel.hidden = false;

    const objs = [
      { id: 'desks', title: 'Рабочие столы', desc: 'Столы Пима и Чарли со стикерами.', msg: 'Чарли: «Не трогай мою кружку, она держится на честном слове.»', x: '36%', y: '62%' },
      { id: 'pc', title: 'Компьютеры', desc: 'Терминалы приёма заявок клиентов.', msg: 'На экране мигает странная строчка с кодом межпространственной сети!', x: '64%', y: '56%' },
      { id: 'phone', title: 'Телефон', desc: 'Красная горячая линия Smiling Friends.', msg: 'Пим: «Динь-динь! Каждый звонок — шанс сделать чей-то день лучше!»', x: '44%', y: '56%' },
      { id: 'board', title: 'Доска с заданиями', desc: 'Карточки текущих клиентов.', msg: 'Первое задание: «Клиент в парке отказывается улыбаться уже три недели».', x: '50%', y: '28%' },
      { id: 'coffee', title: 'Кофейный аппарат', desc: 'Жужжащая машина в углу офиса.', msg: 'Аппарат выдал кофе с пенкой в форме грустного смайлика. Чарли одобрительно кивнул.', x: '16%', y: '56%' },
      { id: 'odd', title: 'Необычный предмет интерьера', desc: 'Странная фигурка в банке на полке.', msg: 'Фигурка моргнула! Пим: «О, это наш талисман офиса!»', x: '82%', y: '34%' }
    ];

    panel.innerHTML = `
      <h3>Осмотр офиса Smiling Friends</h3>
      <p class="lead">Изучи объекты офиса (минимум 3 объекта, включая <b>Доску с заданиями</b>), чтобы отправиться на первый вызов.</p>
      <div class="grid-cards" id="ep1Grid"></div>
      <div class="feed-line" id="ep1Feed">Нажимай на объекты офиса, чтобы услышать комментарии Пима и Чарли.</div>
      <div style="margin-top:12px;">
        <button id="bToEp2Client" class="btn-primary sm" ${state.officeItems.has('board') && state.officeItems.size >= 3 ? '' : 'disabled'}>Выехать к первому клиенту</button>
      </div>
    `;

    const grid = $('#ep1Grid');
    objs.forEach((o) => {
      const done = state.officeItems.has(o.id);
      const card = document.createElement('div');
      card.className = `card-box ${done ? 'ok' : ''}`;
      card.innerHTML = `<b>${o.title}</b><span>${o.desc}</span><button class="btn-ghost" style="padding:6px 10px;font-size:12px;">${done ? 'Осмотрено ✓' : 'Проверить'}</button>`;
      const inspect = () => {
        state.officeItems.add(o.id);
        SFX.ok();
        $('#ep1Feed').textContent = o.msg;
        $('#invBadge').textContent = `Офис: ${state.officeItems.size}/6`;
        renderEpisode1OfficeExplore();
      };
      card.querySelector('button').addEventListener('click', inspect);
      grid.appendChild(card);

      const hs = document.createElement('button');
      hs.className = `world-hotspot ${done ? 'done' : ''}`;
      hs.style.left = o.x;
      hs.style.top = o.y;
      hs.textContent = done ? '✓' : '🔍';
      hs.addEventListener('click', inspect);
      $('#sceneProps').appendChild(hs);
    });

    $('#bToEp2Client').addEventListener('click', () => {
      panel.hidden = true;
      clearProps();
      startEpisode2SadClient();
    });
  }

  /* =========================================================
     ЭПИЗОД 2. КЛИЕНТ, КОТОРЫЙ НЕ УЛЫБАЕТСЯ
     ========================================================= */
  function startEpisode2SadClient() {
    state.episode = 2;
    state.clientClues.clear();
    state.clientHappy = false;

    setLocation('city-client');
    setCastVisible('#clientCast', true);
    const mouth = $('#clientMouth');
    if (mouth) mouth.setAttribute('d', 'M96 132 Q115 116 134 132');

    $('#hudEp').textContent = 'Эпизод 2/6: Клиент, который не улыбается';
    $('#missionBadge').textContent = 'ПЕРВЫЙ КЛИЕНТ · РАССЛЕДОВАНИЕ';
    $('#invBadge').textContent = 'Подсказки: 0/3';

    runDialogue([
      { who: 'Пим', emotion: 'Сочувствие', text: 'Ох, бедняга... Посмотрите, как он сгорбился на скамейке! Мы обязаны ему помочь!' },
      { who: 'Чарли', emotion: 'Скепсис', text: 'Пим, человек просто сидит на лавке. Может, он просто устал? Ладно, давайте хотя бы спросим, в чём дело, прежде чем петь ему песенки.' },
      {
        who: 'Клиент',
        emotion: 'Уныние',
        text: 'Вздох... Даже не пытайтесь меня развеселить. Всё в этом городе бессмысленно и скучно...',
        choices: [
          {
            label: '«Расскажи, что произошло на самом деле?»',
            reply: { who: 'Клиент', emotion: 'Грусть', text: 'Я потерял свой старый плеер с любимой мелодией и эскиз, над которым работал целый год...' }
          },
          {
            label: '«Может, осмотримся вокруг скамейки?»',
            reply: { who: 'Чарли', emotion: 'Деловитость', text: 'Во, разумная мысль, Матя. Поищем зацепки рядом, вместо того чтобы читать нотации.' }
          }
        ]
      }
    ], () => {
      renderEpisode2ClientPuzzle();
    });
  }

  function renderEpisode2ClientPuzzle() {
    clearProps();
    const panel = $('#epPanel');
    panel.hidden = false;

    const clues = [
      { id: 'bench', title: 'Под скамейкой', desc: 'Осмотреть траву у скамейки клиента.', msg: 'Матя нашла потёртый кассетный плеер клиента!', x: '48%', y: '72%' },
      { id: 'poster', title: 'Городская афиша', desc: 'Прочитать объявление на стене.', msg: 'На афише написано: «Сегодня в парке конкурс уличных художников и музыкантов»!', x: '22%', y: '48%' },
      { id: 'bag', title: 'Забытый блокнот', desc: 'Проверить блокнот на краю скамьи.', msg: 'В блокноте незаконченный рисунок — клиенту просто не хватало поддержки друзей!', x: '76%', y: '66%' }
    ];

    const readyToHelp = state.clientClues.size === 3;

    panel.innerHTML = `
      <h3>Помощь хмурому клиенту</h3>
      <p class="lead">Собери все 3 подсказки вокруг, чтобы понять истинную причину грусти клиента, а затем выбери подходящий способ помочь.</p>
      <div class="grid-cards" id="ep2Grid"></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">
        <button id="bHelpJoke" class="btn-ghost" style="padding:8px 12px;font-size:12.5px;" ${readyToHelp ? '' : 'disabled'}>🤡 Рассказать случайный анекдот</button>
        <button id="bHelpReal" class="btn-primary sm" ${readyToHelp ? '' : 'disabled'}>🎧 Вернуть плеер и поддержать его творчество</button>
      </div>
      <div class="feed-line" id="ep2Feed">Собери подсказки (0/3), чтобы подобрать правильный подход.</div>
    `;

    const grid = $('#ep2Grid');
    clues.forEach((c) => {
      const done = state.clientClues.has(c.id);
      const card = document.createElement('div');
      card.className = `card-box ${done ? 'ok' : ''}`;
      card.innerHTML = `<b>${c.title}</b><span>${c.desc}</span><button class="btn-ghost" style="padding:6px 10px;font-size:12px;">${done ? 'Найдено ✓' : 'Осмотреть'}</button>`;
      const find = () => {
        state.clientClues.add(c.id);
        SFX.ok();
        $('#invBadge').textContent = `Подсказки: ${state.clientClues.size}/3`;
        renderEpisode2ClientPuzzle();
        $('#ep2Feed').textContent = c.msg;
      };
      card.querySelector('button').addEventListener('click', find);
      grid.appendChild(card);

      const hs = document.createElement('button');
      hs.className = `world-hotspot ${done ? 'done' : ''}`;
      hs.style.left = c.x;
      hs.style.top = c.y;
      hs.textContent = done ? '✓' : '❗';
      hs.addEventListener('click', find);
      $('#sceneProps').appendChild(hs);
    });

    $('#bHelpJoke').addEventListener('click', () => {
      SFX.err();
      $('#ep2Feed').textContent = 'Клиент вздохнул: «Шутка так себе... Мне просто жаль свой плеер и рисунки.»';
    });

    $('#bHelpReal').addEventListener('click', () => {
      state.clientHappy = true;
      SFX.fanfare();
      clearProps();
      panel.hidden = true;
      const mouth = $('#clientMouth');
      if (mouth) mouth.setAttribute('d', 'M96 118 Q115 138 134 118');
      $('#pimCast').classList.add('bounce');
      setTimeout(() => $('#pimCast').classList.remove('bounce'), 1500);

      runDialogue([
        { who: 'Клиент', emotion: 'Счастье', text: 'Мой плеер! И вы правда оценили мой набросок?! Спасибо вам... Я впервые за месяц улыбаюсь!' },
        { who: 'Пим', emotion: 'Восторг', text: 'УРА-А-А! Сработало! Матя, ты просто прирождённый сотрудник Smiling Friends!' },
        { who: 'Чарли', emotion: 'Ухмылка', text: 'Ладно, признаю — это сработало лучше, чем я думал. Неплохо, новенькая.' }
      ], () => {
        startEpisode3SomethingWrong();
      });
    });
  }

  /* =========================================================
     ЭПИЗОД 3. ЧТО-ТО ПОШЛО НЕ ТАК (СБОР 3 ПРЕДМЕТОВ)
     ========================================================= */
  function startEpisode3SomethingWrong() {
    state.episode = 3;
    state.evidenceItems.clear();
    setCastVisible('#clientCast', false);
    setLocation('street-office');

    $('#hudEp').textContent = 'Эпизод 3/6: Что-то пошло не так';
    $('#missionBadge').textContent = 'СБОЙ СИСТЕМЫ · УЛИКИ';
    $('#invBadge').textContent = 'Предметы: 0/3';
    SFX.ring();
    showSysNotify('ВНИМАНИЕ: СБОЙ РЕГИСТРАЦИИ ЗАЯВОК', 'КЛИЕНТЫ ПЕРЕСТАЛИ РЕАГИРОВАТЬ НА ОТВЕТЫ');

    runDialogue([
      { who: 'Пим', emotion: 'Тревога', text: 'Ой-ой! Пейджер разрывается! Сразу несколько клиентов перестали реагировать на наши сообщения!' },
      { who: 'Чарли', emotion: 'Подозрение', text: 'Это уже не совпадение. Кто-то или что-то вмешалось в систему заявок компании. Осмотрим квартал вокруг офиса!' }
    ], () => {
      renderEpisode3Items();
    });
  }

  function renderEpisode3Items() {
    clearProps();
    const panel = $('#epPanel');
    panel.hidden = false;

    const items = [
      { id: 'note', title: '1. Странная записка', desc: 'Листок с обрывком координат возле почтового ящика.', msg: 'На записке написано: «Заявка #000 — не из этого города...»', x: '26%', y: '64%' },
      { id: 'device', title: '2. Необычный электронный прибор', desc: 'Мигающий ретранслятор за углом здания.', msg: 'Чарли: «Эта штука перехватывает входящие запросы Smiling Friends!»', x: '52%', y: '68%' },
      { id: 'badge', title: '3. Повреждённый пропуск', desc: 'Карточка доступа с неизвестным символом сети.', msg: 'Пим: «Похоже, сбой затронул базу данных прямо внутри нашего офиса!»', x: '76%', y: '64%' }
    ];

    panel.innerHTML = `
      <h3>Поиск следов сбоя</h3>
      <p class="lead">Найди все три предмета, чтобы понять, почему обращения клиентов искажаются.</p>
      <div class="grid-cards" id="ep3Grid"></div>
      <div class="feed-line" id="ep3Feed">Собери все 3 предмета на улице возле офиса.</div>
      <div style="margin-top:12px;">
        <button id="bToEp4Office" class="btn-primary sm" ${state.evidenceItems.size === 3 ? '' : 'disabled'}>Вернуться в офис Smiling Friends</button>
      </div>
    `;

    const grid = $('#ep3Grid');
    items.forEach((it) => {
      const done = state.evidenceItems.has(it.id);
      const card = document.createElement('div');
      card.className = `card-box ${done ? 'ok' : ''}`;
      card.innerHTML = `<b>${it.title}</b><span>${it.desc}</span><button class="btn-ghost" style="padding:6px 10px;font-size:12px;">${done ? 'Собрано ✓' : 'Подобрать'}</button>`;
      const pick = () => {
        state.evidenceItems.add(it.id);
        SFX.ok();
        $('#invBadge').textContent = `Предметы: ${state.evidenceItems.size}/3`;
        renderEpisode3Items();
        $('#ep3Feed').textContent = it.msg;
      };
      card.querySelector('button').addEventListener('click', pick);
      grid.appendChild(card);

      const hs = document.createElement('button');
      hs.className = `world-hotspot ${done ? 'done' : ''}`;
      hs.style.left = it.x;
      hs.style.top = it.y;
      hs.textContent = done ? '✓' : '📦';
      hs.addEventListener('click', pick);
      $('#sceneProps').appendChild(hs);
    });

    $('#bToEp4Office').addEventListener('click', () => {
      panel.hidden = true;
      clearProps();
      startEpisode4StrangestJob();
    });
  }

  /* =========================================================
     ЭПИЗОД 4. САМОЕ СТРАННОЕ ЗАДАНИЕ (3 ЭТАПА)
     ========================================================= */
  function startEpisode4StrangestJob() {
    state.episode = 4;
    state.ep4Steps.clear();
    setLocation('main-office');
    setCastVisible('#bossCast', true);

    $('#hudEp').textContent = 'Эпизод 4/6: Самое странное задание';
    $('#missionBadge').textContent = 'UNKNOWN REQUEST · 3 ЭТАПА';
    $('#invBadge').textContent = 'Этапы: 0/3';
    showSysNotify('NEW CLIENT REQUEST · CLIENT: UNKNOWN', 'LOCATION: UNKNOWN · STATUS: ACTIVE · MESSAGE: PLEASE HELP US SMILE.');

    runDialogue([
      { who: 'Мистер Босс', emotion: 'Шок', text: 'Ребята, взгляните на главный монитор! В системе висит заявка, которую НИКТО не создавал: «PLEASE HELP US SMILE»!' },
      { who: 'Пим', emotion: 'Воодушевление', text: 'Кто бы это ни был — им нужна наша помощь прямо сейчас!' },
      { who: 'Чарли', emotion: 'Настороженность', text: 'Пим, локация указана как UNKNOWN. Но раз Матя пришла из такой же сети, давайте проверим компьютер и здание.' }
    ], () => {
      setCastVisible('#bossCast', false);
      renderEpisode4Stages();
    });
  }

  function renderEpisode4Stages() {
    const panel = $('#epPanel');
    panel.hidden = false;

    const s1 = state.ep4Steps.has('pc');
    const s2 = state.ep4Steps.has('room');
    const s3 = state.ep4Steps.has('source');

    panel.innerHTML = `
      <h3>Расследование неизвестного запроса</h3>
      <p class="lead">Пройди три последовательных этапа: компьютер офиса → скрытое помещение → поиск источника.</p>
      <div class="grid-cards">
        <div class="card-box ${s1 ? 'ok' : ''}">
          <b>Этап 1 — Компьютер офиса</b>
          <span>Восстановить повреждённые метаданные заявки UNKNOWN.</span>
          <button id="bEp4S1" class="btn-ghost" style="padding:6px 10px;font-size:12px;" ${s1 ? 'disabled' : ''}>${s1 ? 'Восстановлено ✓' : 'Расшифровать запись'}</button>
        </div>
        <div class="card-box ${s2 ? 'ok' : ''}">
          <b>Этап 2 — Необычное помещение</b>
          <span>Открыть скрытую комнату, которой нет на плане здания.</span>
          <button id="bEp4S2" class="btn-ghost" style="padding:6px 10px;font-size:12px;" ${!s1 || s2 ? 'disabled' : ''}>${s2 ? 'Комната найдена ✓' : 'Войти за стеллаж'}</button>
        </div>
        <div class="card-box ${s3 ? 'ok' : ''}">
          <b>Этап 3 — Поиск источника</b>
          <span>Изучить аномальный маяк межпространственной сети.</span>
          <button id="bEp4S3" class="btn-ghost" style="padding:6px 10px;font-size:12px;" ${!s2 || s3 ? 'disabled' : ''}>${s3 ? 'Источник изучен ✓' : 'Сканировать сферу'}</button>
        </div>
      </div>
      <div class="feed-line" id="ep4Feed">Начни с Этапа 1 — расшифруй запись на компьютере офиса.</div>
      <div style="margin-top:12px;">
        <button id="bToEp5Repair" class="btn-primary sm" ${state.ep4Steps.size === 3 ? '' : 'disabled'}>Вернуться в офис и починить систему</button>
      </div>
    `;

    $('#bEp4S1').addEventListener('click', () => {
      state.ep4Steps.add('pc');
      SFX.ok();
      $('#invBadge').textContent = 'Этапы: 1/3';
      renderEpisode4Stages();
      $('#ep4Feed').textContent = 'Компьютер указал на потайную дверь за кофейным аппаратом!';
    });

    $('#bEp4S2').addEventListener('click', () => {
      state.ep4Steps.add('room');
      setLocation('secret-room');
      SFX.ring();
      $('#invBadge').textContent = 'Этапы: 2/3';
      renderEpisode4Stages();
      $('#ep4Feed').textContent = 'Чарли: «Что за... Этой комнаты точно не было в чертежах здания!»';
    });

    $('#bEp4S3').addEventListener('click', () => {
      state.ep4Steps.add('source');
      const orb = $('#anomalyOrb');
      if (orb) orb.setAttribute('fill', '#38bdf8');
      SFX.ok();
      $('#invBadge').textContent = 'Этапы: 3/3';
      renderEpisode4Stages();
      $('#ep4Feed').textContent = 'Источник сбоя — резонанс межпространственной сети! Пора восстановить работу офиса.';
    });

    $('#bToEp5Repair').addEventListener('click', () => {
      panel.hidden = true;
      startEpisode5LastSmile();
    });
  }

  /* =========================================================
     ЭПИЗОД 5. ПОСЛЕДНЯЯ УЛЫБКА (3 ГОЛОВОЛОМКИ)
     ========================================================= */
  function startEpisode5LastSmile() {
    state.episode = 5;
    state.puzzlesSolved.clear();
    setLocation('main-office');

    $('#hudEp').textContent = 'Эпизод 5/6: Последняя улыбка';
    $('#missionBadge').textContent = 'ВОССТАНОВЛЕНИЕ · 3 ГОЛОВОЛОМКИ';
    $('#invBadge').textContent = 'Головоломки: 0/3';

    runDialogue([
      { who: 'Пим', emotion: 'Решимость', text: 'Вся база клиентов перепуталась, но вместе мы быстро всё наладим!' },
      { who: 'Чарли', emotion: 'Вздох', text: 'Я подписывался просто развозить улыбки, а не чинить квантовые серверы... Ладно, Матя, руководи.' }
    ], () => {
      renderEpisode5Puzzles();
    });
  }

  function renderEpisode5Puzzles() {
    const panel = $('#epPanel');
    panel.hidden = false;

    const p1 = state.puzzlesSolved.has('records');
    const p2 = state.puzzlesSolved.has('nodes');
    const p3 = state.puzzlesSolved.has('signal');

    panel.innerHTML = `
      <h3>Восстановление системы Smiling Friends</h3>
      <p class="lead">Реши все три головоломки, чтобы вернуть компании нормальный режим работы.</p>
      <div class="grid-cards">
        <div class="card-box ${p1 ? 'ok' : ''}">
          <b>Головоломка 1 — Восстановление записей</b>
          <span>Сопоставь заявки по порядку номеров: #101 → #102 → #103.</span>
          <div style="display:flex;gap:6px;flex-wrap:wrap;" id="p1Box"></div>
        </div>
        <div class="card-box ${p2 ? 'ok' : ''}">
          <b>Головоломка 2 — Система офиса</b>
          <span>Соедини узлы: Приёмная → Сервер → Доска.</span>
          <div style="display:flex;gap:6px;flex-wrap:wrap;" id="p2Box"></div>
        </div>
        <div class="card-box ${p3 ? 'ok' : ''}">
          <b>Головоломка 3 — Неизвестный сигнал</b>
          <span>Выбери 3 параметра межпространственной сети: SIGNAL → NETWORK → NEXT.</span>
          <div style="display:flex;gap:6px;flex-wrap:wrap;" id="p3Box"></div>
        </div>
      </div>
      <div class="feed-line" id="ep5Feed">Подсказка: нажимай элементы каждой головоломки в указанной последовательности.</div>
      <div style="margin-top:12px;">
        <button id="bToEp6GoodDay" class="btn-primary sm" ${state.puzzlesSolved.size === 3 ? '' : 'disabled'}>Завершить восстановление офиса</button>
      </div>
    `;

    // Головоломка 1
    let seq1 = [];
    const t1 = ['#101', '#102', '#103'];
    t1.forEach((lbl) => {
      const b = document.createElement('button');
      b.className = 'puzzle-btn';
      b.textContent = lbl;
      b.disabled = p1;
      b.addEventListener('click', () => {
        seq1.push(lbl);
        if (seq1[seq1.length - 1] !== t1[seq1.length - 1]) {
          seq1 = [];
          SFX.err();
          $('#ep5Feed').textContent = 'Порядок нарушен — начни с заявки #101.';
          return;
        }
        SFX.ok();
        if (seq1.length === 3) {
          state.puzzlesSolved.add('records');
          $('#invBadge').textContent = `Головоломки: ${state.puzzlesSolved.size}/3`;
          renderEpisode5Puzzles();
        } else {
          $('#ep5Feed').textContent = `Записи: ${seq1.join(' → ')}...`;
        }
      });
      $('#p1Box').appendChild(b);
    });

    // Головоломка 2
    let seq2 = [];
    const t2 = ['Приёмная', 'Сервер', 'Доска'];
    t2.forEach((lbl) => {
      const b = document.createElement('button');
      b.className = 'puzzle-btn';
      b.textContent = lbl;
      b.disabled = p2;
      b.addEventListener('click', () => {
        seq2.push(lbl);
        if (seq2[seq2.length - 1] !== t2[seq2.length - 1]) {
          seq2 = [];
          SFX.err();
          $('#ep5Feed').textContent = 'Цепь прервалась — начни с узла «Приёмная».';
          return;
        }
        SFX.ok();
        if (seq2.length === 3) {
          state.puzzlesSolved.add('nodes');
          $('#invBadge').textContent = `Головоломки: ${state.puzzlesSolved.size}/3`;
          renderEpisode5Puzzles();
        } else {
          $('#ep5Feed').textContent = `Узлы: ${seq2.join(' → ')}...`;
        }
      });
      $('#p2Box').appendChild(b);
    });

    // Головоломка 3
    let seq3 = [];
    const t3 = ['SIGNAL', 'NETWORK', 'NEXT'];
    t3.forEach((lbl) => {
      const b = document.createElement('button');
      b.className = 'puzzle-btn';
      b.textContent = lbl;
      b.disabled = p3;
      b.addEventListener('click', () => {
        seq3.push(lbl);
        if (seq3[seq3.length - 1] !== t3[seq3.length - 1]) {
          seq3 = [];
          SFX.err();
          $('#ep5Feed').textContent = 'Неверный ключ — выбери SIGNAL → NETWORK → NEXT.';
          return;
        }
        SFX.ok();
        if (seq3.length === 3) {
          state.puzzlesSolved.add('signal');
          $('#invBadge').textContent = `Головоломки: ${state.puzzlesSolved.size}/3`;
          renderEpisode5Puzzles();
        } else {
          $('#ep5Feed').textContent = `Сигнал: ${seq3.join(' → ')}...`;
        }
      });
      $('#p3Box').appendChild(b);
    });

    $('#bToEp6GoodDay').addEventListener('click', () => {
      panel.hidden = true;
      SFX.fanfare();
      runDialogue([
        { who: 'Пим', emotion: 'Радость', text: 'Ура! Система снова работает! Мы снова можем помогать всем жителям города!' },
        { who: 'Чарли', emotion: 'Усталая улыбка', text: 'Всё это было подозрительно сложно для обычного вторника... Но мы справились.' }
      ], () => {
        startEpisode6GoodDay();
      });
    });
  }

  /* =========================================================
     ЭПИЗОД 6. ХОРОШИЙ ДЕНЬ И ФИНАЛЬНАЯ СЦЕНА
     ========================================================= */
  function startEpisode6GoodDay() {
    state.episode = 6;
    setLocation('main-office');
    setCastVisible('#bossCast', true);

    $('#hudEp').textContent = 'Эпизод 6/6: Хороший день';
    $('#missionBadge').textContent = 'НАГРАДА И ФИНАЛ';
    $('#invBadge').textContent = 'Эпизод 6/6';

    runDialogue([
      { who: 'Мистер Босс', emotion: 'Восторг', text: 'Потрясающая работа, команда! Матя, в знак благодарности вручаю тебе наш высший трофей — Золотой Значок Почётного Друга с пищалкой!' },
      { who: 'Матя', emotion: 'Радость', text: 'Ого, он правда пищит! Спасибо, Мистер Босс! Мне очень понравилось работать с вами!' }
    ], () => {
      setCastVisible('#bossCast', false);
      setLocation('finale-street');
      SFX.ring();
      showSysNotify(
        'SMILING FRIENDS: MISSION COMPLETED · CLIENT STATUS: HAPPY',
        'UNKNOWN SIGNAL: DETECTED · DIMENSIONAL NETWORK: CONNECTED · NEXT WORLD: UNKNOWN'
      );

      runDialogue([
        { who: 'Пим', emotion: 'Удивление', text: 'Ой! На мониторе у входа снова всплыл тот самый межпространственный сигнал!' },
        { who: 'Чарли', emotion: 'Дружелюбие', text: 'Похоже, тебе пора двигаться дальше, Матя. Если честно — это была лучшая смена за долгое время.' },
        { who: 'Пим', emotion: 'Теплота', text: 'Удачи в следующем мире, Матя! И помни — никогда не переставай улыбаться!' }
      ], () => {
        triggerChapter29Ending();
      });
    });
  }

  function triggerChapter29Ending() {
    SFX.fanfare();
    Bridge.saveProgress({
      chapter: 29,
      title: 'УЛЫБНИТЕСЬ, ПОЖАЛУЙСТА!',
      universe: 'Smiling Friends',
      completed: true,
      clientHappy: state.clientHappy,
      evidenceCollected: state.evidenceItems.size,
      puzzlesSolved: state.puzzlesSolved.size,
      nextWorld: 'UNKNOWN',
      nextChapter: 30,
      timestamp: Date.now()
    });

    const flash = $('#portalFlash');
    $('#portalBadge').textContent = 'DIMENSIONAL NETWORK: CONNECTED';
    const hint = $('#nextHintBanner');
    hint.hidden = false;
    hint.textContent = 'CHAPTER 29 COMPLETED · KEEP SMILING! · NEXT: CHAPTER 30';
    flash.hidden = false;

    setTimeout(() => {
      $('#fadeScreen').classList.add('on');
      setTimeout(() => {
        flash.hidden = true;
        $('#hud').hidden = true;
        $('#sysNotify').hidden = true;
        $('#fadeScreen').classList.remove('on');
        $('#end').hidden = false;
      }, 650);
    }, 2000);
  }

  /* ---------- Интерактивные клики по персонажам ---------- */
  $('#pimCast').addEventListener('click', () => {
    SFX.ok();
    toast('Пим: «Я так рад, что мы сегодня работаем одной командой!»');
  });
  $('#charlieCast').addEventListener('click', () => {
    toast('Чарли: «Слушай, главное — не нажимать подозрительные красные кнопки.»');
  });
  $('#matyaCast').addEventListener('click', () => {
    toast('Матя: «Улыбка действительно творит чудеса!»');
  });
  $('#bossCast').addEventListener('click', () => {
    SFX.ring();
    toast('Мистер Босс: «Ха-ха! Отличный настрой, стажёр!»');
  });
  $('#clientCast').addEventListener('click', () => {
    toast(state.clientHappy ? 'Клиент: «Спасибо за помощь!»' : 'Клиент: «Вздох...»');
  });

  /* ---------- Настройки и кнопки меню ---------- */
  function applyAnim() {
    document.body.classList.toggle('no-anim', !animEnabled);
  }
  function syncMuteIcon() {
    $('#bQuickMute').textContent = soundEnabled && volumeLevel > 0 ? '🔊' : '🔇';
  }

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
    syncMuteIcon();
  });
  $('#oVol').addEventListener('input', (e) => {
    volumeLevel = Math.max(0, Math.min(1, Number(e.target.value) / 100));
    try { localStorage.setItem('ch29_volume', String(Math.round(volumeLevel * 100))); } catch {}
    syncMuteIcon();
  });
  $('#bQuickMute').addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    $('#oSnd').checked = soundEnabled;
    try { localStorage.setItem('soundEnabled', String(soundEnabled)); } catch {}
    syncMuteIcon();
  });

  $('#bStart').addEventListener('click', () => {
    $('#menu').hidden = true;
    $('#sfViewport').hidden = false;
    startEpisode1Office();
  });
  $('#bMenuBack').addEventListener('click', () => Bridge.goMenu());
  $('#bHudMenu').addEventListener('click', () => Bridge.goMenu());
  $('#bMenu').addEventListener('click', () => Bridge.goMenu());
  $('#bNext').addEventListener('click', () => Bridge.goNext());
  $('#bAgain').addEventListener('click', () => location.reload());
})();
