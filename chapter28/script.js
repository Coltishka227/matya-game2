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
      const v = localStorage.getItem('ch28_volume');
      return v !== null ? Math.max(0, Math.min(1, Number(v) / 100)) : 0.75;
    } catch { return 0.75; }
  })();
  let animEnabled = rootSettings.anim !== false;

  const Bridge = {
    saveProgress(payload) {
      writeJSON('ch28_progress', payload);
      try {
        if (window.parent && window.parent !== window && typeof window.parent.onChapterCompleted === 'function') {
          window.parent.onChapterCompleted(28, payload);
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
          window.parent.loadChapter(29);
          return;
        }
      } catch {}
      location.href = '../chapter29/index.html';
    }
  };

  /* ---------- Звуковой движок (Web Audio API) ---------- */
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
    tone(freq, dur = 0.16, type = 'triangle', vol = 0.04, delay = 0) {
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
      this.tone(523.25, 0.11, 'triangle', 0.045, 0);
      this.tone(659.25, 0.15, 'triangle', 0.045, 0.09);
    },
    err() {
      this.tone(210, 0.16, 'sawtooth', 0.035, 0);
      this.tone(175, 0.18, 'sawtooth', 0.03, 0.1);
    },
    banjo() {
      [392, 493.88, 587.33, 783.99, 587.33, 659.25].forEach((f, i) => {
        this.tone(f, 0.13, 'triangle', 0.045, i * 0.09);
      });
    },
    fanfare() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        this.tone(f, 0.22, 'triangle', 0.05, i * 0.12);
      });
    }
  };

  /* ---------- Генерация разноцветных звёзд в космосе ---------- */
  function buildStarField() {
    const box = $('#starField');
    if (!box) return;
    box.innerHTML = '';
    const colors = ['#ffffff', '#fde047', '#38bdf8', '#f472b6', '#a7f3d0'];
    for (let i = 0; i < 64; i++) {
      const s = document.createElement('span');
      s.className = 'star-dot';
      const size = 2 + (i % 4);
      s.style.width = `${size}px`;
      s.style.height = `${size}px`;
      s.style.left = `${(i * 37) % 100}%`;
      s.style.top = `${(i * 53) % 72}%`;
      s.style.background = colors[i % colors.length];
      s.style.animationDelay = `${(i % 10) * 0.25}s`;
      box.appendChild(s);
    }
  }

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

  /* ---------- Персонажи, эмоции и переключение 7 локаций ---------- */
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
      'Уондер': '#wanderCast',
      'Сильвия': '#sylviaCast',
      'Лорд Хейтер': '#haterCast',
      'Командир Пиперс': '#peepersCast'
    };
    ['#matyaCast', '#wanderCast', '#sylviaCast', '#haterCast', '#peepersCast'].forEach((sel) => {
      const el = $(sel);
      if (el) el.classList.toggle('speaking', sel === map[who]);
    });
  }

  function setLocation(locKey) {
    const vp = $('#galaxyViewport');
    vp.classList.remove(
      'loc-space',
      'loc-station',
      'loc-planet-surface',
      'loc-planet-forest',
      'loc-complex',
      'loc-core-room',
      'loc-finale-pad'
    );
    vp.classList.add(`loc-${locKey}`);

    const svgMap = {
      'space': '#locSpace',
      'station': '#locStation',
      'planet-surface': '#locPlanetSurface',
      'planet-forest': '#locPlanetForest',
      'complex': '#locComplex',
      'core-room': '#locCoreRoom',
      'finale-pad': '#locFinalePad'
    };
    Object.entries(svgMap).forEach(([k, sel]) => {
      const g = $(sel);
      if (g) g.hidden = k !== locKey;
    });
  }

  /* ---------- Диалоги с анимацией печати ---------- */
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
    const pitch = who === 'Лорд Хейтер' ? 280 : (who === 'Сильвия' ? 360 : 520);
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

  /* ---------- Состояние главы 28 ---------- */
  const state = {
    episode: 1,
    stationObjects: new Set(),
    sandwichQuestDone: false,
    planetZones: new Set(),
    terminalsHacked: new Set(),
    puzzlesSolved: new Set(),
    coreSteps: new Set()
  };

  function setCounter(text) {
    $('#counterBadge').textContent = text;
  }

  function clearProps() {
    $('#sceneProps').innerHTML = '';
  }

  /* =========================================================
     ЭПИЗОД 1. НЕИЗВЕСТНАЯ ГАЛАКТИКА (КОСМОС + СТАНЦИЯ)
     ========================================================= */
  function startEpisode1SpaceAndStation() {
    state.episode = 1;
    state.stationObjects.clear();
    clearProps();

    setLocation('space');
    setCastVisible('#matyaCast', true);
    setCastVisible('#wanderCast', false);
    setCastVisible('#sylviaCast', false);
    setCastVisible('#haterCast', false);
    setCastVisible('#peepersCast', false);

    $('#hudEp').textContent = 'Эпизод 1/6: Неизвестная галактика';
    $('#missionBadge').textContent = 'THE GALAXY · ВСТРЕЧА';
    setCounter('Эпизод 1/6');
    showSysNotify('NEXT CONNECTION: THE GALAXY', 'НЕИЗВЕСТНАЯ ГАЛАКТИКА · СТАНЦИЯ ВПЕРЕДИ');

    runDialogue([
      { who: 'Матя', emotion: 'Удивление', text: 'Ого! После мира троллей я оказалась посреди разноцветного космоса! А вон там парит необычная станция.' }
    ], () => {
      setLocation('station');
      setCastVisible('#wanderCast', true);
      setCastVisible('#sylviaCast', true);
      SFX.banjo();

      runDialogue([
        { who: 'Уондер', emotion: 'Радость', text: 'Приве-е-ет, новый друг! Я Уондер, а это моя лучшая напарница Сильвия! Добро пожаловать в самую дружелюбную точку галактики!' },
        { who: 'Сильвия', emotion: 'Осторожность', text: 'Привет, Матя! Рады знакомству, но в этом секторе сейчас творится что-то странное — приборы фиксируют скачки энергии.' },
        {
          who: 'Матя',
          emotion: 'Любопытство',
          text: 'Я пришла по межпространственному сигналу! Давайте осмотрим станцию и посмотрим карту!',
          choices: [
            {
              label: '«Уондер, тебе чем-нибудь помочь на станции?»',
              reply: { who: 'Уондер', emotion: 'Восторг', text: 'О! Я как раз пытаюсь помочь грустному инопланетянину найти его потерянный космический бутерброд!' }
            },
            {
              label: '«Сильвия, что именно показывают приборы?»',
              reply: { who: 'Сильвия', emotion: 'Задумчивость', text: 'Странный импульс исходит из координат, где по каталогу вообще нет ни одной планеты!' }
            }
          ]
        }
      ], () => {
        renderEpisode1Station();
      });
    });
  }

  function renderEpisode1Station() {
    clearProps();
    const panel = $('#epPanel');
    panel.hidden = false;

    const items = [
      { id: 'map', title: 'Космическая карта', desc: 'Звёздный атлас сектора и каталог планет.', msg: 'На карте обнаружена неизвестная планета, которой нет ни в одном каталоге!', x: '50%', y: '34%' },
      { id: 'vending', title: 'Инопланетный автомат', desc: 'Яркий автомат с космическими закусками.', msg: 'Автомат весело пискнул и выдал галактический стикер!', x: '18%', y: '56%' },
      { id: 'console', title: 'Пульт управления', desc: 'Панель связи и сканеров станции.', msg: 'Сильвия: «Сканер подтверждает: на неизвестной планете мощный источник энергии!»', x: '78%', y: '58%' },
      { id: 'table', title: 'Стол с предметами и объявлениями', desc: 'Забавные плакаты и банджо Уондера.', msg: 'Объявление на столе: «Не кормить космических хомяков после полуночи!»', x: '50%', y: '68%' },
      { id: 'porthole', title: 'Иллюминатор', desc: 'Вид на разноцветные туманности.', msg: 'За стеклом пролетают улыбающиеся звёздные кометы!', x: '50%', y: '22%' }
    ];

    panel.innerHTML = `
      <h3>Исследование станции Уондера</h3>
      <p class="lead">Осмотри объекты станции (обязательно изучи <b>Космическую карту</b> и ещё минимум 2 объекта). По желанию помоги Уондеру в смешном мини-задании!</p>
      <div class="grid-cards" id="ep1Grid"></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
        <button id="bSideSandwich" class="btn-ghost" style="padding:8px 12px;font-size:12.5px;">${state.sandwichQuestDone ? '🥪 Бутерброд найден! ✓' : '🥪 Побочное задание Уондера: найти бутерброд'}</button>
        <button id="bExplorePlanets" class="btn-ghost" style="padding:8px 12px;font-size:12.5px;">🪐 Изучить соседние планеты на карте</button>
      </div>
      <div class="feed-line" id="ep1Feed">Уондер: «Нажимай на всё подряд — здесь полно интересных штуковин!»</div>
      <div style="margin-top:12px;">
        <button id="bToEp2Planet" class="btn-primary sm" ${state.stationObjects.has('map') && state.stationObjects.size >= 3 ? '' : 'disabled'}>Лететь на неизвестную планету</button>
      </div>
    `;

    const grid = $('#ep1Grid');
    items.forEach((it) => {
      const done = state.stationObjects.has(it.id);
      const card = document.createElement('div');
      card.className = `card-box ${done ? 'ok' : ''}`;
      card.innerHTML = `<b>${it.title}</b><span>${it.desc}</span><button class="btn-ghost" style="padding:6px 10px;font-size:12px;">${done ? 'Изучено ✓' : 'Осмотреть'}</button>`;
      const act = () => {
        state.stationObjects.add(it.id);
        SFX.ok();
        $('#ep1Feed').textContent = it.msg;
        setCounter(`Станция: ${state.stationObjects.size}/${items.length}`);
        renderEpisode1Station();
      };
      card.querySelector('button').addEventListener('click', act);
      grid.appendChild(card);

      const hs = document.createElement('button');
      hs.className = `world-hotspot ${done ? 'done' : ''}`;
      hs.style.left = it.x;
      hs.style.top = it.y;
      hs.textContent = it.id === 'map' ? '🗺 Карта' : '✨';
      hs.addEventListener('click', act);
      $('#sceneProps').appendChild(hs);
    });

    $('#bSideSandwich').addEventListener('click', () => {
      state.sandwichQuestDone = true;
      $('#wanderCast').classList.add('goofy');
      setTimeout(() => $('#wanderCast').classList.remove('goofy'), 1400);
      SFX.banjo();
      $('#ep1Feed').textContent = 'Уондер: «Ура! Бутерброд прятался под моей шляпой! Инопланетянин счастлив!»';
      renderEpisode1Station();
    });

    $('#bExplorePlanets').addEventListener('click', () => {
      SFX.ok();
      $('#ep1Feed').textContent = 'Карта галактики: Планета Блесток, Туманность Бананов и скрытая Планета Без Имени.';
    });

    $('#bToEp2Planet').addEventListener('click', () => {
      panel.hidden = true;
      clearProps();
      runDialogue([
        { who: 'Уондер', emotion: 'Энтузиазм', text: 'Планета, которой нет ни на одной карте?! Звучит как самое лучшее приключение дня! Вперёд!' },
        { who: 'Сильвия', emotion: 'Решимость', text: 'Держись крепче, Матя — спускаемся на поверхность!' }
      ], () => {
        startEpisode2MissingPlanet();
      });
    });
  }

  /* =========================================================
     ЭПИЗОД 2. ПЛАНЕТА, КОТОРОЙ НЕТ (ПОВЕРХНОСТЬ + СВЕТЯЩИЙСЯ ЛЕС)
     ========================================================= */
  function startEpisode2MissingPlanet() {
    state.episode = 2;
    state.planetZones.clear();
    setLocation('planet-surface');
    $('#hudEp').textContent = 'Эпизод 2/6: Планета, которой нет';
    $('#missionBadge').textContent = 'НЕИЗВЕСТНАЯ ПЛАНЕТА · 3 ЗОНЫ';
    setCounter('Зоны: 0/3');

    runDialogue([
      { who: 'Уондер', emotion: 'Восторг', text: 'Ух ты! Парящие камни и светящиеся деревья! Смотрите, какие милые создания на заднем плане!' },
      { who: 'Сильвия', emotion: 'Подозрение', text: 'Красиво, да, но кто-то здесь уже побывал. Нужно проверить три зоны: Светящийся лес, Заброшенную площадку и Старый терминал.' }
    ], () => {
      renderEpisode2Zones();
    });
  }

  function renderEpisode2Zones() {
    clearProps();
    const panel = $('#epPanel');
    panel.hidden = false;

    const zones = [
      {
        id: 'forest',
        loc: 'planet-forest',
        title: 'Зона 1 — Светящийся лес',
        desc: 'Найти первый фрагмент данных среди необычных растений.',
        msg: 'Матя нашла первый фрагмент данных! Растения реагируют на энергетические волны.',
        x: '24%', y: '62%'
      },
      {
        id: 'pad',
        loc: 'planet-surface',
        title: 'Зона 2 — Заброшенная площадка',
        desc: 'Найти повреждённый энергетический прибор.',
        msg: 'Сильвия: «Этот прибор вскрыли совсем недавно — следы ведут к энергетическому ядру!»',
        x: '52%', y: '66%'
      },
      {
        id: 'terminal',
        loc: 'complex',
        title: 'Зона 3 — Старый терминал',
        desc: 'Восстановить доступ к архиву планеты (код: 3-1-4).',
        msg: 'Архив открыт! Планета питается от уникального энергетического ядра — и в архиве видна подсказка символов: ★ → ◆ → ▲.',
        x: '78%', y: '62%'
      }
    ];

    panel.innerHTML = `
      <h3>Исследование неизвестной планеты</h3>
      <p class="lead">Изучи все три зоны планеты, чтобы раскрыть тайну её источника энергии.</p>
      <div class="grid-cards" id="ep2Grid"></div>
      <div class="feed-line" id="ep2Feed">Выбери любую из трёх зон на экране или в списке ниже.</div>
      <div style="margin-top:12px;">
        <button id="bToEp3Hater" class="btn-primary sm" ${state.planetZones.size === 3 ? '' : 'disabled'}>Перейти к энергетической площадке</button>
      </div>
    `;

    const grid = $('#ep2Grid');
    zones.forEach((z) => {
      const done = state.planetZones.has(z.id);
      const card = document.createElement('div');
      card.className = `card-box ${done ? 'ok' : ''}`;
      card.innerHTML = `<b>${z.title}</b><span>${z.desc}</span><button class="btn-ghost" style="padding:6px 10px;font-size:12px;">${done ? 'Исследовано ✓' : 'Исследовать зону'}</button>`;
      const explore = () => {
        setLocation(z.loc);
        state.planetZones.add(z.id);
        SFX.ok();
        $('#ep2Feed').textContent = z.msg;
        setCounter(`Зоны: ${state.planetZones.size}/3`);
        renderEpisode2Zones();
      };
      card.querySelector('button').addEventListener('click', explore);
      grid.appendChild(card);

      const hs = document.createElement('button');
      hs.className = `world-hotspot ${done ? 'done' : ''}`;
      hs.style.left = z.x;
      hs.style.top = z.y;
      hs.textContent = done ? '✓' : '🔭';
      hs.addEventListener('click', explore);
      $('#sceneProps').appendChild(hs);
    });

    $('#bToEp3Hater').addEventListener('click', () => {
      panel.hidden = true;
      clearProps();
      startEpisode3BadNews();
    });
  }

  /* =========================================================
     ЭПИЗОД 3. ОЧЕНЬ ПЛОХИЕ НОВОСТИ (ЛОРД ХЕЙТЕР И ПИПЕРС)
     ========================================================= */
  function startEpisode3BadNews() {
    state.episode = 3;
    state.terminalsHacked.clear();
    setLocation('complex');
    setCastVisible('#haterCast', true);
    setCastVisible('#peepersCast', true);

    $('#hudEp').textContent = 'Эпизод 3/6: Очень плохие новости';
    $('#missionBadge').textContent = 'ЭНЕРГОКОМПЛЕКС · ТЕРМИНАЛЫ';
    setCounter('Терминалы: 0/3');
    SFX.err();
    showSysNotify('ТРЕВОГА', 'ОБНАРУЖЕН КОРАБЛЬ ЛОРДА ХЕЙТЕРА');

    runDialogue([
      { who: 'Лорд Хейтер', emotion: 'Торжество', text: 'ХА-ХА-ХА! Вся энергия этой безымянной планеты скоро будет МОЕЙ! Я стану величайшим правителем во всей галактике!' },
      { who: 'Командир Пиперс', emotion: 'Деловитость', text: 'Сэр, энергетическое ядро почти готово к извлечению. Осталось завершить перекачку мощности!' },
      { who: 'Уондер', emotion: 'Азарт', text: 'О! Это же Хейтер! Я отвлеку охрану своим фирменным танцем со шляпой, а вы с Сильвией проберитесь к терминалам!' },
      { who: 'Сильвия', emotion: 'Решимость', text: 'Действуем быстро и тихо, Матя: нужно отключить наблюдение, переключить питание и забрать схему комплекса!' }
    ], () => {
      $('#wanderCast').classList.add('goofy');
      renderEpisode3Terminals();
    });
  }

  function renderEpisode3Terminals() {
    const panel = $('#epPanel');
    panel.hidden = false;

    const tasks = [
      { id: 'cam', title: '1. Система наблюдения', desc: 'Отключить камеры охраны комплекса.', msg: 'Камеры отключены! Охрана засмотрелась на фокус Уондера со шляпой.' },
      { id: 'pwr', title: '2. Переключение питания', desc: 'Снять блокировку шлюзов.', msg: 'Питание переключено — путь в центральное помещение открыт!' },
      { id: 'map', title: '3. Схема энергетического комплекса', desc: 'Скачать план ядра и систем охлаждения.', msg: 'Схема получена! Внимание: из-за вмешательства Хейтера ядро стало нестабильным!' }
    ];

    panel.innerHTML = `
      <h3>Проникновение в комплекс</h3>
      <p class="lead">Пока Уондер отвлекает охрану, получи доступ ко всем трём терминалам.</p>
      <div class="grid-cards" id="ep3Grid"></div>
      <div class="feed-line" id="ep3Feed">Уондер вдалеке: «Эй, ребята, смотрите, как я умею жонглировать звёздочками!»</div>
      <div style="margin-top:12px;">
        <button id="bToEp4Plan" class="btn-primary sm" ${state.terminalsHacked.size === 3 ? '' : 'disabled'}>Пробраться к центральному ядру</button>
      </div>
    `;

    const grid = $('#ep3Grid');
    tasks.forEach((t) => {
      const done = state.terminalsHacked.has(t.id);
      const card = document.createElement('div');
      card.className = `card-box ${done ? 'ok' : ''}`;
      card.innerHTML = `<b>${t.title}</b><span>${t.desc}</span><button class="btn-ghost" style="padding:6px 10px;font-size:12px;">${done ? 'Выполнено ✓' : 'Активировать'}</button>`;
      card.querySelector('button').addEventListener('click', () => {
        state.terminalsHacked.add(t.id);
        SFX.ok();
        $('#ep3Feed').textContent = t.msg;
        setCounter(`Терминалы: ${state.terminalsHacked.size}/3`);
        renderEpisode3Terminals();
      });
      grid.appendChild(card);
    });

    $('#bToEp4Plan').addEventListener('click', () => {
      $('#wanderCast').classList.remove('goofy');
      panel.hidden = true;
      startEpisode4RescuePlan();
    });
  }

  /* =========================================================
     ЭПИЗОД 4. ПЛАН СПАСЕНИЯ (3 ГОЛОВОЛОМКИ)
     ========================================================= */
  function startEpisode4RescuePlan() {
    state.episode = 4;
    state.puzzlesSolved.clear();
    setLocation('core-room');
    setCastVisible('#haterCast', false);
    setCastVisible('#peepersCast', false);

    $('#hudEp').textContent = 'Эпизод 4/6: План спасения';
    $('#missionBadge').textContent = 'ПЛАН СПАСЕНИЯ · 3 ГОЛОВОЛОМКИ';
    setCounter('Головоломки: 0/3');

    runDialogue([
      { who: 'Сильвия', emotion: 'Тревога', text: 'Ядро перегружено! Действуем осторожно: нужно восстановить линии питания, символы доступа и клапаны охлаждения.' },
      { who: 'Уондер', emotion: 'Решимость', text: 'Мы обязательно спасём эту планету, Матя! Я буду подавать ключи и подсказки!' }
    ], () => {
      renderEpisode4Puzzles();
    });
  }

  function renderEpisode4Puzzles() {
    const panel = $('#epPanel');
    panel.hidden = false;

    const p1Done = state.puzzlesSolved.has('lines');
    const p2Done = state.puzzlesSolved.has('symbols');
    const p3Done = state.puzzlesSolved.has('cooling');

    panel.innerHTML = `
      <h3>Восстановление систем комплекса</h3>
      <p class="lead">Реши все три головоломки, чтобы стабилизировать энергетическую установку.</p>
      <div class="grid-cards">
        <div class="card-box ${p1Done ? 'ok' : ''}">
          <b>Головоломка 1 — Энергетические линии</b>
          <span>Соедини 3 канала: Альфа → Бета → Гамма.</span>
          <div style="display:flex;gap:6px;flex-wrap:wrap;" id="p1Btns"></div>
        </div>
        <div class="card-box ${p2Done ? 'ok' : ''}">
          <b>Головоломка 2 — Последовательность символов</b>
          <span>Подсказка из архива: ★ → ◆ → ▲.</span>
          <div style="display:flex;gap:6px;flex-wrap:wrap;" id="p2Btns"></div>
        </div>
        <div class="card-box ${p3Done ? 'ok' : ''}">
          <b>Головоломка 3 — Система охлаждения</b>
          <span>Переключи клапаны по убыванию температуры: 90° → 60° → 30°.</span>
          <div style="display:flex;gap:6px;flex-wrap:wrap;" id="p3Btns"></div>
        </div>
      </div>
      <div class="feed-line" id="ep4Feed">Подсказка: нажимай элементы каждой головоломки в указанном порядке. При ошибке попытка сбрасывается без штрафа.</div>
      <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap;">
        <button id="bSecretRoom" class="btn-ghost" style="padding:8px 12px;font-size:12.5px;">🚪 Проверить скрытую комнату комплекса</button>
        <button id="bToEp5Core" class="btn-primary sm" ${state.puzzlesSolved.size === 3 ? '' : 'disabled'}>Запустить восстановление системы</button>
      </div>
    `;

    // Головоломка 1
    let seq1 = [];
    const target1 = ['Альфа', 'Бета', 'Гамма'];
    target1.forEach((lbl) => {
      const b = document.createElement('button');
      b.className = 'puzzle-btn';
      b.textContent = lbl;
      b.disabled = p1Done;
      b.addEventListener('click', () => {
        seq1.push(lbl);
        if (seq1[seq1.length - 1] !== target1[seq1.length - 1]) {
          seq1 = [];
          SFX.err();
          $('#ep4Feed').textContent = 'Линия разомкнулась — начни с канала «Альфа».';
          return;
        }
        SFX.ok();
        if (seq1.length === 3) {
          state.puzzlesSolved.add('lines');
          setCounter(`Головоломки: ${state.puzzlesSolved.size}/3`);
          renderEpisode4Puzzles();
        } else {
          $('#ep4Feed').textContent = `Линии: ${seq1.join(' → ')}...`;
        }
      });
      $('#p1Btns').appendChild(b);
    });

    // Головоломка 2
    let seq2 = [];
    const target2 = ['★', '◆', '▲'];
    target2.forEach((sym) => {
      const b = document.createElement('button');
      b.className = 'puzzle-btn';
      b.textContent = sym;
      b.disabled = p2Done;
      b.addEventListener('click', () => {
        seq2.push(sym);
        if (seq2[seq2.length - 1] !== target2[seq2.length - 1]) {
          seq2 = [];
          SFX.err();
          $('#ep4Feed').textContent = 'Неверный символ — подсказка из архива: ★ → ◆ → ▲.';
          return;
        }
        SFX.ok();
        if (seq2.length === 3) {
          state.puzzlesSolved.add('symbols');
          setCounter(`Головоломки: ${state.puzzlesSolved.size}/3`);
          renderEpisode4Puzzles();
        } else {
          $('#ep4Feed').textContent = `Символы: ${seq2.join(' → ')}...`;
        }
      });
      $('#p2Btns').appendChild(b);
    });

    // Головоломка 3
    let seq3 = [];
    const target3 = ['90°', '60°', '30°'];
    target3.forEach((deg) => {
      const b = document.createElement('button');
      b.className = 'puzzle-btn';
      b.textContent = deg;
      b.disabled = p3Done;
      b.addEventListener('click', () => {
        seq3.push(deg);
        if (seq3[seq3.length - 1] !== target3[seq3.length - 1]) {
          seq3 = [];
          SFX.err();
          $('#ep4Feed').textContent = 'Клапаны нужно открывать от самой горячей ступени: 90° → 60° → 30°.';
          return;
        }
        SFX.ok();
        if (seq3.length === 3) {
          state.puzzlesSolved.add('cooling');
          setCounter(`Головоломки: ${state.puzzlesSolved.size}/3`);
          renderEpisode4Puzzles();
        } else {
          $('#ep4Feed').textContent = `Охлаждение: ${seq3.join(' → ')}...`;
        }
      });
      $('#p3Btns').appendChild(b);
    });

    $('#bSecretRoom').addEventListener('click', () => {
      SFX.banjo();
      $('#ep4Feed').textContent = 'Скрытая комната: табличка на стене гласит «Не нажимать красную кнопку ради печенья — печенье уже съедено».';
    });

    $('#bToEp5Core').addEventListener('click', () => {
      panel.hidden = true;
      showSysNotify('ENERGY SYSTEM: PARTIALLY RESTORED', 'ВНИМАНИЕ: ВМЕШАТЕЛЬСТВО ЛОРДА ХЕЙТЕРА');
      startEpisode5LastHope();
    });
  }

  /* =========================================================
     ЭПИЗОД 5. ПОСЛЕДНЯЯ НАДЕЖДА (СТАБИЛИЗАЦИЯ ЯДРА)
     ========================================================= */
  function startEpisode5LastHope() {
    state.episode = 5;
    state.coreSteps.clear();
    setLocation('core-room');
    setCastVisible('#haterCast', true);
    setCastVisible('#peepersCast', true);

    const sphere = $('#coreSphereSvg');
    const aura = $('#coreAuraSvg');
    if (sphere) sphere.setAttribute('fill', '#ef4444');
    if (aura) aura.setAttribute('fill', 'url(#coreDanger)');

    $('#hudEp').textContent = 'Эпизод 5/6: Последняя надежда';
    $('#missionBadge').textContent = 'ЯДРО ПЛАНЕТЫ · КУЛЬМИНАЦИЯ';
    setCounter('Шаги: 0/4');

    runDialogue([
      { who: 'Лорд Хейтер', emotion: 'Ярость', text: 'Никто не посмеет отключать мой луч извлечения! Пиперс, подними мощность на максимум!' },
      { who: 'Командир Пиперс', emotion: 'Паника', text: 'Сэр, ядро не выдержит такой перегрузки! Оно вот-вот пойдёт вразнос!' },
      { who: 'Уондер', emotion: 'Энергия', text: 'Эй, Хейтер! А у меня тут корзинка с комплиментами и космическими кексами — хочешь один?!' },
      { who: 'Сильвия', emotion: 'Решимость', text: 'Путь к главному пульту свободен, Матя! Выполняй шаги стабилизации ядра по порядку!' }
    ], () => {
      renderEpisode5CoreSequence();
    });
  }

  function renderEpisode5CoreSequence() {
    const panel = $('#epPanel');
    panel.hidden = false;

    const actions = [
      { id: 's1', title: '1. Активировать аварийный переключатель', msg: 'Аварийный контур включён! Энергетические потоки замедлились.' },
      { id: 's2', title: '2. Выбрать безопасный канал возврата', msg: 'Канал возврата энергии в недра планеты выбран!' },
      { id: 's3', title: '3. Синхронизировать три энергетических блока', msg: 'Все три блока синхронизированы с частотой планеты!' },
      { id: 's4', title: '4. Запустить восстановление ядра', msg: 'ЯДРО СТАБИЛИЗИРОВАНО! Энергия вернулась планете!' }
    ];

    panel.innerHTML = `
      <h3>Стабилизация энергетического ядра</h3>
      <p class="lead">Выполни 4 действия по порядку (1 → 2 → 3 → 4), чтобы спасти планету.</p>
      <div class="grid-cards" id="ep5Grid"></div>
      <div class="feed-line" id="ep5Feed">Ядро пульсирует красным светом — активируй шаг 1!</div>
    `;

    const grid = $('#ep5Grid');
    actions.forEach((act, idx) => {
      const done = state.coreSteps.has(act.id);
      const card = document.createElement('div');
      card.className = `card-box ${done ? 'ok' : ''}`;
      card.innerHTML = `<b>${act.title}</b><span>Этап ${idx + 1}/4</span><button class="btn-ghost" style="padding:7px 10px;font-size:12.5px;" ${done ? 'disabled' : ''}>${done ? 'Готово ✓' : 'Выполнить'}</button>`;
      card.querySelector('button').addEventListener('click', () => {
        if (idx !== state.coreSteps.size) {
          SFX.err();
          panel.classList.remove('shake');
          void panel.offsetWidth;
          panel.classList.add('shake');
          $('#ep5Feed').textContent = `Сначала выполни этап №${state.coreSteps.size + 1}!`;
          return;
        }
        state.coreSteps.add(act.id);
        SFX.ok();
        setCounter(`Шаги: ${state.coreSteps.size}/4`);
        $('#ep5Feed').textContent = act.msg;

        if (state.coreSteps.size === 4) {
          const sphere = $('#coreSphereSvg');
          const aura = $('#coreAuraSvg');
          if (sphere) sphere.setAttribute('fill', '#4ade80');
          if (aura) aura.setAttribute('fill', 'url(#coreGlow)');
          SFX.fanfare();
          panel.hidden = true;
          showSysNotify('PLANET STATUS: SAVED', 'ЭНЕРГЕТИЧЕСКОЕ ЯДРО ПОЛНОСТЬЮ СТАБИЛИЗИРОВАНО');

          runDialogue([
            { who: 'Лорд Хейтер', emotion: 'Досада', text: 'ЧТО?! Моя великолепная машина отсоединилась?! Уондер, это опять твоих рук дело?!' },
            { who: 'Командир Пиперс', emotion: 'Вздох', text: 'Операция провалена, сэр... Энергия полностью вернулась в ядро планеты. Отступаем на корабль!' }
          ], () => {
            startEpisode6Finale();
          });
        } else {
          renderEpisode5CoreSequence();
        }
      });
      grid.appendChild(card);
    });
  }

  /* =========================================================
     ЭПИЗОД 6. МАЛЕНЬКОЕ БОЛЬШОЕ ПРИКЛЮЧЕНИЕ И ФИНАЛ
     ========================================================= */
  function startEpisode6Finale() {
    state.episode = 6;
    setLocation('finale-pad');
    setCastVisible('#haterCast', false);
    setCastVisible('#peepersCast', false);

    $('#hudEp').textContent = 'Эпизод 6/6: Маленькое большое приключение';
    $('#missionBadge').textContent = 'ГАЛАКТИКА СПАСЕНА · ФИНАЛ';
    setCounter('Эпизод 6/6');

    runDialogue([
      { who: 'Уондер', emotion: 'Восторг', text: 'Ура-а-а! Хейтер улетел, а планета снова сияет! Давайте устроим маленький праздник прямо здесь!' },
      { who: 'Сильвия', emotion: 'Улыбка', text: 'Отличная работа, Матя! Ты не растерялась ни на секунду — настоящая героиня галактики.' },
      { who: 'Матя', emotion: 'Радость', text: 'Спасибо, Уондер и Сильвия! С вами любое космическое приключение становится незабываемым!' },
      { who: 'Уондер', emotion: 'Теплота', text: 'В галактике ещё столько удивительных миров, но вижу — твоё устройство уже зовёт тебя дальше!' },
      { who: 'Сильвия', emotion: 'Дружелюбие', text: 'Удачи в следующих путешествиях, Матя! Заглядывай в нашу галактику в любое время!' }
    ], () => {
      triggerChapter28Ending();
    });
  }

  function triggerChapter28Ending() {
    SFX.fanfare();
    showSysNotify(
      'GALACTIC SYSTEM: STABLE · PLANET STATUS: SAVED',
      'UNKNOWN SIGNAL: DETECTED · DIMENSIONAL NETWORK: CONNECTED · NEXT CONNECTION: UNKNOWN CITY'
    );

    Bridge.saveProgress({
      chapter: 28,
      title: 'ГАЛАКТИКА НЕ ЖДЁТ!',
      universe: 'Wander Over Yonder',
      completed: true,
      sandwichQuestDone: state.sandwichQuestDone,
      planetZonesExplored: state.planetZones.size,
      puzzlesSolved: state.puzzlesSolved.size,
      coreStabilized: true,
      nextConnection: 'UNKNOWN CITY',
      nextChapter: 29,
      timestamp: Date.now()
    });

    const flash = $('#portalFlash');
    $('#portalBadge').textContent = 'NEXT CONNECTION: UNKNOWN CITY';
    const hint = $('#nextHintBanner');
    hint.hidden = false;
    hint.textContent = 'DIMENSIONAL NETWORK: CONNECTED · NEXT: CHAPTER 29 — SMILING FRIENDS';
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
  $('#wanderCast').addEventListener('click', () => {
    SFX.banjo();
    toast('Уондер: «Помогать друзьям — самое весёлое дело во Вселенной!»');
  });
  $('#sylviaCast').addEventListener('click', () => {
    toast('Сильвия: «Держим курс вперёд и не даём Хейтеру спутать карты!»');
  });
  $('#matyaCast').addEventListener('click', () => {
    toast('Матя: «Галактика полна сюрпризов!»');
  });
  $('#haterCast').addEventListener('click', () => {
    toast('Лорд Хейтер: «Я величайший! Не отвлекайте меня!»');
  });
  $('#peepersCast').addEventListener('click', () => {
    toast('Командир Пиперс: «Всё идёт строго по плану... почти.»');
  });

  /* ---------- Настройки и кнопки меню ---------- */
  function applyAnim() {
    document.body.classList.toggle('no-anim', !animEnabled);
  }
  function syncMuteIcon() {
    $('#bQuickMute').textContent = soundEnabled && volumeLevel > 0 ? '🔊' : '🔇';
  }

  buildStarField();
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
    try { localStorage.setItem('ch28_volume', String(Math.round(volumeLevel * 100))); } catch {}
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
    $('#galaxyViewport').hidden = false;
    startEpisode1SpaceAndStation();
  });
  $('#bMenuBack').addEventListener('click', () => Bridge.goMenu());
  $('#bHudMenu').addEventListener('click', () => Bridge.goMenu());
  $('#bMenu').addEventListener('click', () => Bridge.goMenu());
  $('#bNext').addEventListener('click', () => Bridge.goNext());
  $('#bAgain').addEventListener('click', () => location.reload());
})();
