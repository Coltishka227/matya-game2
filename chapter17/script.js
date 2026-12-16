(() => {
  'use strict';

  const $ = (s) => document.querySelector(s);

  /* ---------- Интеграция с основным проектом, прогрессом и настройками ---------- */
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
      writeJSON('ch17_progress', payload);
      try {
        if (window.parent && window.parent !== window && typeof window.parent.onChapterCompleted === 'function') {
          window.parent.onChapterCompleted(17, payload);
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
          window.parent.loadChapter(18);
          return;
        }
      } catch {}
      location.href = '../chapter18/index.html';
    }
  };

  /* ---------- Звуковые эффекты ---------- */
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
          gain.gain.setValueAtTime(0.075, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
          osc.start(now); osc.stop(now + 0.21);
        } else if (kind === 'err') {
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(215, now);
          osc.frequency.linearRampToValueAtTime(150, now + 0.18);
          gain.gain.setValueAtTime(0.055, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
          osc.start(now); osc.stop(now + 0.21);
        } else if (kind === 'click') {
          osc.type = 'sine';
          osc.frequency.setValueAtTime(520, now);
          gain.gain.setValueAtTime(0.038, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
          osc.start(now); osc.stop(now + 0.07);
        } else if (kind === 'blip') {
          osc.type = 'sine';
          osc.frequency.setValueAtTime(660, now);
          gain.gain.setValueAtTime(0.016, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
          osc.start(now); osc.stop(now + 0.04);
        }
      } catch {}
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

  function showSysNotify(title, body, ok = false) {
    const box = $('#sysNotify');
    box.className = ok ? 'ok' : '';
    $('#snTitle').textContent = title;
    $('#snBody').textContent = body;
    box.hidden = false;
  }
  $('#bSnClose').addEventListener('click', () => { $('#sysNotify').hidden = true; });

  /* ---------- Состояние настроек установщика в рамках главы 17 ---------- */
  const setupConfig = {
    installLanguage: 'Русский',
    timeCurrencyFormat: 'Россия (РУБ, 24ч)',
    keyboardLayout: 'Русская (ЙЦУКЕН)',
    edition: 'Windows 11 Pro',
    installType: 'Выборочная установка'
  };

  function syncWorldPreview() {
    const line = $('#worldConfigLine');
    if (line) {
      line.textContent = `Язык: ${setupConfig.installLanguage} · Раскладка: ${setupConfig.keyboardLayout} · Редакция: ${setupConfig.edition}`;
    }
  }

  /* ---------- Эмоции и диалоги Мати ---------- */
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
        const delay = /[.!?…]/.test(ch) ? 85 : /[,;:—-]/.test(ch) ? 48 : 22;
        typeTimer = setTimeout(step, delay);
      } else {
        isTyping = false;
        typeTimer = null;
        revealChoicesIfAny();
      }
    }
    typeTimer = setTimeout(step, 22);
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

  /* ---------- 3. Сюжетное вступление ---------- */
  function startIntroScene() {
    $('#world').style.transform = 'translateX(0%)';
    $('#world').style.visibility = 'visible';
    $('#cast').style.visibility = 'visible';
    $('#hud').hidden = false;
    $('#hudTask').textContent = 'WINDOWS SETUP · Вступление';
    $('#matG').style.transform = 'translate(470px,818px)';
    syncWorldPreview();

    showSysNotify('WINDOWS SETUP', 'Добро пожаловать в среду установки Windows.');
    SFX.play('ok');

    runDialogue([
      { who: 'Матя', emotion: 'Удивление', text: 'Огромный синий зал с парящими панелями и пятью светящимися дверями! Вот она — среда установки Windows!' },
      { who: 'Неизвестный голос', text: 'Загрузочный носитель готов. Но прежде чем система сможет начать установку, необходимо подготовить её параметры.' },
      {
        who: 'Матя',
        emotion: 'Любопытство',
        text: 'Каждая дверь ведёт к своему этапу подготовки. Начнём с первого — зала языков!',
        choices: [
          {
            label: '«Войти в зал языков»',
            reply: { who: 'Матя', emotion: 'Уверенность', text: 'Настрою язык установки, формат времени и раскладку клавиатуры.' }
          },
          {
            label: '«Осмотреть двери этапов»',
            reply: { who: 'Матя', emotion: 'Любопытство', text: 'Пять дверей впереди — пройдём все по порядку от языка до проверки.' }
          }
        ]
      }
    ], () => {
      startTask1LanguageHall();
    });
  }

  /* ---------- 4. ЗАДАНИЕ №1 — «Язык новой системы» ---------- */
  const LANG_OPTIONS = [
    { id: 'Русский', label: 'Русский', sample: 'Добро пожаловать в установщик Windows', badge: 'РУС · ЯЗЫК УСТАНОВКИ' },
    { id: 'English', label: 'English', sample: 'Welcome to the Windows Setup environment', badge: 'ENG · SETUP LANGUAGE' },
    { id: 'Українська', label: 'Українська', sample: 'Ласкаво просимо до середовища встановлення Windows', badge: 'UKR · МОВА ВСТАНОВЛЕННЯ' }
  ];

  const TIME_CURRENCY_OPTIONS = [
    { id: 'Россия (РУБ, 24ч)', sampleTime: '23:48 · 1 500,00 ₽' },
    { id: 'Казахстан (KZT, 24ч)', sampleTime: '23:48 · 1 500,00 ₸' },
    { id: 'United States (USD, 12h)', sampleTime: '11:48 PM · $1,500.00' },
    { id: 'Україна (UAH, 24ч)', sampleTime: '23:48 · 1 500,00 ₴' }
  ];

  const KEYBOARD_OPTIONS = [
    { id: 'Русская (ЙЦУКЕН)', sampleKeys: 'Й Ц У К Е Н · А Б В Г' },
    { id: 'Английская (QWERTY)', sampleKeys: 'Q W E R T Y · A S D F' },
    { id: 'Українська (ЙЦУКЕН)', sampleKeys: 'Й Ц У К Е Н · Ї І Є Ґ' }
  ];

  function startTask1LanguageHall() {
    $('#hudTask').textContent = 'Задание 1/5: Язык новой системы';
    $('#matG').style.transform = 'translate(390px,818px)';

    const tray = $('#tray');
    tray.hidden = false;

    function renderLangUI() {
      const langObj = LANG_OPTIONS.find((x) => x.id === setupConfig.installLanguage) || LANG_OPTIONS[0];
      const timeObj = TIME_CURRENCY_OPTIONS.find((x) => x.id === setupConfig.timeCurrencyFormat) || TIME_CURRENCY_OPTIONS[0];
      const kbObj = KEYBOARD_OPTIONS.find((x) => x.id === setupConfig.keyboardLayout) || KEYBOARD_OPTIONS[0];

      const modeBadge = $('#worldModeBadge');
      if (modeBadge) modeBadge.textContent = langObj.badge;
      syncWorldPreview();

      tray.innerHTML = `
        <div class="tt">Задание №1 — «Язык новой системы»</div>
        <div class="tsub">Выбери параметры установки, формат времени и денег и раскладку клавиатуры — они сразу отразятся на сцене</div>
        <div class="lang-grid">
          <div class="lang-col">
            <div class="lang-col-title">1. Язык установки</div>
            <div id="colLang"></div>
          </div>
          <div class="lang-col">
            <div class="lang-col-title">2. Формат времени и денежных единиц</div>
            <div id="colTime"></div>
          </div>
          <div class="lang-col">
            <div class="lang-col-title">3. Метод ввода (раскладка)</div>
            <div id="colKb"></div>
          </div>
        </div>
        <div class="live-preview-box">
          <div>Приветствие сцены: <b>${langObj.sample}</b></div>
          <div>Пример времени и валюты: <b>${timeObj.sampleTime}</b> · Раскладка: <b>${kbObj.sampleKeys}</b></div>
        </div>
        <div class="sw-actions">
          <button type="button" class="act green" id="bConfirmLang">Подтвердить языковые настройки</button>
          <button type="button" class="mini-btn alt" id="bLangHint">Подсказка</button>
          <button type="button" class="mini-btn alt" id="bLangReset">Сбросить выбор</button>
        </div>
        <div class="pr" id="langStatus">Текущий выбор: ${setupConfig.installLanguage} · ${setupConfig.timeCurrencyFormat} · ${setupConfig.keyboardLayout}</div>
      `;

      const colLang = $('#colLang');
      LANG_OPTIONS.forEach((opt) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'opt-choice' + (setupConfig.installLanguage === opt.id ? ' sel' : '');
        b.textContent = opt.label;
        b.addEventListener('click', () => {
          setupConfig.installLanguage = opt.id;
          SFX.play('click');
          renderLangUI();
        });
        colLang.appendChild(b);
      });

      const colTime = $('#colTime');
      TIME_CURRENCY_OPTIONS.forEach((opt) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'opt-choice' + (setupConfig.timeCurrencyFormat === opt.id ? ' sel' : '');
        b.textContent = opt.id;
        b.addEventListener('click', () => {
          setupConfig.timeCurrencyFormat = opt.id;
          SFX.play('click');
          renderLangUI();
        });
        colTime.appendChild(b);
      });

      const colKb = $('#colKb');
      KEYBOARD_OPTIONS.forEach((opt) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'opt-choice' + (setupConfig.keyboardLayout === opt.id ? ' sel' : '');
        b.textContent = opt.id;
        b.addEventListener('click', () => {
          setupConfig.keyboardLayout = opt.id;
          SFX.play('click');
          renderLangUI();
        });
        colKb.appendChild(b);
      });

      $('#bLangHint').addEventListener('click', () => {
        toast('Подсказка: здесь нет единственно верного набора — выбери удобные язык, формат времени/валюты и раскладку, затем нажми «Подтвердить языковые настройки».');
      });

      $('#bLangReset').addEventListener('click', () => {
        setupConfig.installLanguage = 'Русский';
        setupConfig.timeCurrencyFormat = 'Россия (РУБ, 24ч)';
        setupConfig.keyboardLayout = 'Русская (ЙЦУКЕН)';
        SFX.play('click');
        renderLangUI();
      });

      $('#bConfirmLang').addEventListener('click', () => {
        $('#bConfirmLang').disabled = true;
        SFX.play('ok');
        showSysNotify('ЯЗЫК НОВОЙ СИСТЕМЫ', 'LANGUAGE SETTINGS: CONFIGURED.', true);
        $('#langStatus').textContent = 'LANGUAGE SETTINGS: CONFIGURED.';

        setTimeout(() => {
          tray.hidden = true;
          runDialogue([
            { who: 'Матя', emotion: 'Уверенность', text: `Языковые параметры настроены: ${setupConfig.installLanguage}, формат «${setupConfig.timeCurrencyFormat}» и раскладка «${setupConfig.keyboardLayout}». Идём в зал редакций Windows!` }
          ], () => {
            startTask2EditionHall();
          });
        }, 1050);
      });
    }

    renderLangUI();
  }

  /* ---------- 5. ЗАДАНИЕ №2 — «Выбор редакции Windows» ---------- */
  const EDITIONS = [
    {
      id: 'Windows 11 Home',
      shortTag: 'Домашняя редакция',
      desc: 'Базовая редакция для домашнего использования. Подходит для повседневных задач, игр, браузера и домашних устройств.'
    },
    {
      id: 'Windows 11 Pro',
      shortTag: 'Для работы и управления',
      desc: 'Дополнительные функции для профессиональной работы и управления устройством (например, расширенные средства администрирования и безопасности).'
    },
    {
      id: 'Windows 11 Education',
      shortTag: 'Для учебных заведений',
      desc: 'Редакция с возможностями, ориентированными на образовательные учреждения и учебные среды.'
    }
  ];

  function startTask2EditionHall() {
    $('#hudTask').textContent = 'Задание 2/5: Выбор редакции Windows';
    $('#matG').style.transform = 'translate(580px,818px)';

    let inspectedEdition = EDITIONS.find((e) => e.id === setupConfig.edition) || EDITIONS[1];
    let confirmed = false;

    const tray = $('#tray');
    tray.hidden = false;

    function renderEditionUI() {
      syncWorldPreview();
      tray.innerHTML = `
        <div class="tt">Задание №2 — «Выбор редакции Windows»</div>
        <div class="tsub">Нажми на любую из трёх платформ, изучи различия и подтверди свой выбор</div>
        <div class="edition-grid" id="editionGrid"></div>
        <div class="ed-detail">
          <div><b>Выбрана платформа:</b> ${inspectedEdition.id}</div>
          <div style="margin-top:4px">${inspectedEdition.desc}</div>
          <div style="margin-top:6px;color:#364fc7"><b>Подтверждение решения:</b> проверь описание и нажми «Подтвердить редакцию», чтобы продолжить.</div>
        </div>
        <div class="sw-actions">
          <button type="button" class="act green" id="bConfirmEdition" ${confirmed ? 'disabled' : ''}>Подтвердить редакцию (${inspectedEdition.id})</button>
          <button type="button" class="mini-btn alt" id="bEdHint">Подсказка</button>
          <button type="button" class="mini-btn alt" id="bEdReset">Сбросить выбор</button>
        </div>
        <div class="pr" id="edStatus">${confirmed ? 'WINDOWS EDITION SELECTED.' : 'Любая из трёх редакций допустима в рамках игры — выбери подходящую и подтверди.'}</div>
      `;

      const grid = $('#editionGrid');
      EDITIONS.forEach((ed) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'ed-card' + (inspectedEdition.id === ed.id ? ' sel' : '');
        b.innerHTML = `<div class="ed-name">${ed.id}</div><div class="ed-tag">${ed.shortTag}</div>`;
        b.addEventListener('click', () => {
          if (confirmed) return;
          inspectedEdition = ed;
          setupConfig.edition = ed.id;
          SFX.play('click');
          renderEditionUI();
        });
        grid.appendChild(b);
      });

      $('#bEdHint').addEventListener('click', () => {
        toast('Подсказка: нажми на платформу Home, Pro или Education, чтобы прочесть описание, затем нажми «Подтвердить редакцию».');
      });

      $('#bEdReset').addEventListener('click', () => {
        if (confirmed) return;
        inspectedEdition = EDITIONS[0];
        setupConfig.edition = EDITIONS[0].id;
        SFX.play('click');
        renderEditionUI();
      });

      $('#bConfirmEdition').addEventListener('click', () => {
        if (confirmed) return;
        confirmed = true;
        setupConfig.edition = inspectedEdition.id;
        syncWorldPreview();
        SFX.play('ok');
        showSysNotify('РЕДАКЦИЯ ВЫБРАНА', 'WINDOWS EDITION SELECTED.', true);
        renderEditionUI();

        setTimeout(() => {
          tray.hidden = true;
          runDialogue([
            { who: 'Матя', emotion: 'Уверенность', text: `Редакция ${setupConfig.edition} подтверждена! Теперь заглянем в библиотеку системных документов — к лицензионному соглашению.` }
          ], () => {
            startTask3LicenseLibrary();
          });
        }, 1050);
      });
    }

    renderEditionUI();
  }

  /* ---------- 6. ЗАДАНИЕ №3 — «Лицензионное соглашение» ---------- */
  const EULA_QUESTIONS = [
    {
      q: 'Вопрос 1 из 3: Зачем нужно ознакомиться с условиями использования программного обеспечения?',
      options: [
        { text: 'Чтобы знать основные правила работы с программой и лицензионные условия', ok: true },
        { text: 'Чтобы изменить физический размер жёсткого диска', ok: false }
      ],
      wrongMsg: 'Не совсем так: соглашение описывает правила использования ПО и лицензии, а не размер диска.'
    },
    {
      q: 'Вопрос 2 из 3: Что важно учитывать в отношении правил лицензирования и распространения?',
      options: [
        { text: 'Существуют правила лицензирования и ограничения на распространение', ok: true },
        { text: 'Никаких правил и ограничений не существует вовсе', ok: false }
      ],
      wrongMsg: 'Обрати внимание на пункты о правилах лицензирования и ограничениях на распространение.'
    },
    {
      q: 'Вопрос 3 из 3: Что требуется от пользователя после изучения краткого изложения соглашения?',
      options: [
        { text: 'Подтвердить, что краткое изложение прочитано, и соблюдать лицензионные условия', ok: true },
        { text: 'Пропустить чтение и отключить все системные проверки навсегда', ok: false }
      ],
      wrongMsg: 'Нужно подтвердить ознакомление с кратким изложением соглашения и соблюдать лицензионные условия.'
    }
  ];

  function startTask3LicenseLibrary() {
    $('#hudTask').textContent = 'Задание 3/5: Лицензионное соглашение';
    $('#matG').style.transform = 'translate(760px,818px)';

    let readConfirmed = false;
    let qIndex = 0;
    let passed = false;

    const tray = $('#tray');
    tray.hidden = false;

    function renderEulaUI() {
      const curQ = EULA_QUESTIONS[qIndex];
      tray.innerHTML = `
        <div class="tt">Задание №3 — «Лицензионное соглашение»</div>
        <div class="tsub">Библиотека системных документов: изучи краткие пункты и пройди проверку из 3 вопросов</div>
        <div class="eula-points">
          <div style="font-weight:900;margin-bottom:6px">Краткое игровое изложение лицензионного соглашения:</div>
          <ul>
            <li><b>Условия использования программного обеспечения:</b> определяют допустимые сценарии работы с системой.</li>
            <li><b>Правила лицензирования:</b> поясняют, как предоставляется право использования ПО.</li>
            <li><b>Ограничения на распространение:</b> задают рамки копирования и передачи программных компонентов.</li>
            <li><b>Соблюдение лицензионных условий:</b> пользователь подтверждает принятие правил перед продолжением установки.</li>
          </ul>
        </div>
        <div class="sw-actions">
          <button type="button" class="mini-btn ${readConfirmed ? '' : 'alt'}" id="bReadEula">
            ${readConfirmed ? 'Ознакомление с кратким изложением подтверждено ✓' : 'Я прочитал(а) краткое изложение соглашения'}
          </button>
          <button type="button" class="mini-btn alt" id="bEulaHint">Подсказка</button>
          <button type="button" class="mini-btn alt" id="bEulaReset">Начать проверку заново</button>
        </div>
        ${readConfirmed && !passed ? `
          <div class="quiz-box">
            <div class="quiz-q">${curQ.q}</div>
            <div class="quiz-opts" id="quizOpts"></div>
          </div>
        ` : ''}
        <div class="pr" id="eulaStatus">
          ${passed
            ? 'LICENSE AGREEMENT: ACCEPTED.'
            : (readConfirmed
              ? `Проверка понимания: вопрос ${qIndex + 1} из ${EULA_QUESTIONS.length}.`
              : 'Сначала нажми «Я прочитал(а) краткое изложение соглашения», чтобы открыть 3 вопроса.')}
        </div>
      `;

      $('#bReadEula').addEventListener('click', () => {
        if (passed) return;
        readConfirmed = true;
        SFX.play('click');
        renderEulaUI();
      });

      $('#bEulaHint').addEventListener('click', () => {
        toast('Подсказка: сначала отметь, что прочитал(а) краткое изложение, а затем ответь на 3 простых вопроса — при ошибке можно просто выбрать другой вариант.');
      });

      $('#bEulaReset').addEventListener('click', () => {
        readConfirmed = false;
        qIndex = 0;
        passed = false;
        SFX.play('click');
        renderEulaUI();
      });

      const optsBox = $('#quizOpts');
      if (optsBox && readConfirmed && !passed) {
        curQ.options.forEach((op) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'quiz-opt';
          b.textContent = op.text;
          b.addEventListener('click', () => {
            if (!op.ok) {
              SFX.play('err');
              optsBox.classList.add('shake');
              setTimeout(() => optsBox.classList.remove('shake'), 350);
              $('#eulaStatus').textContent = curQ.wrongMsg;
              return;
            }
            SFX.play('ok');
            if (qIndex + 1 < EULA_QUESTIONS.length) {
              qIndex += 1;
              renderEulaUI();
            } else {
              passed = true;
              showSysNotify('СОГЛАШЕНИЕ ПРИНЯТО', 'LICENSE AGREEMENT: ACCEPTED.', true);
              renderEulaUI();
              setTimeout(() => {
                tray.hidden = true;
                runDialogue([
                  { who: 'Матя', emotion: 'Уверенность', text: 'Лицензионное соглашение принято! Теперь нужно выбрать способ установки системы.' }
                ], () => {
                  startTask4InstallMode();
                });
              }, 1050);
            }
          });
          optsBox.appendChild(b);
        });
      }
    }

    renderEulaUI();
  }

  /* ---------- 7. ЗАДАНИЕ №4 — «Как установить систему?» ---------- */
  function startTask4InstallMode() {
    $('#hudTask').textContent = 'Задание 4/5: Как установить систему?';
    $('#matG').style.transform = 'translate(940px,818px)';

    let chosenDoor = false;

    const tray = $('#tray');
    tray.hidden = false;
    tray.innerHTML = `
      <div class="tt">Задание №4 — «Как установить систему?»</div>
      <div class="tsub">Перед Матей две большие двери: выбери «Выборочная установка» для дальнейшей работы с разделами диска</div>
      <div class="install-doors">
        <button type="button" class="door-card" id="bDoorUpgrade">
          <div class="door-title">Вариант 1 — Обновление системы</div>
          <div class="door-desc">Обновление существующей установки с возможностью сохранить совместимые файлы, настройки и приложения. Доступность зависит от конкретного сценария установки.</div>
        </button>
        <button type="button" class="door-card" id="bDoorCustom">
          <div class="door-title">Вариант 2 — Выборочная установка</div>
          <div class="door-desc">Установка Windows с выбором места установки и дополнительными действиями с разделами диска.</div>
        </button>
      </div>
      <div class="sw-actions">
        <button type="button" class="mini-btn alt" id="bDoorHint">Подсказка</button>
        <button type="button" class="mini-btn alt" id="bDoorReset">Сбросить выбор</button>
      </div>
      <div class="pr" id="doorStatus">Выбери дверь «Выборочная установка», чтобы перейти к разделам диска в следующей главе.</div>
    `;

    $('#bDoorUpgrade').addEventListener('click', () => {
      if (chosenDoor) return;
      SFX.play('err');
      $('#bDoorUpgrade').classList.add('shake');
      setTimeout(() => $('#bDoorUpgrade').classList.remove('shake'), 350);
      $('#doorStatus').textContent = '«Обновление системы» сохраняет текущую установку (и зависит от сценария). Для работы с разделами в следующей главе выбери «Выборочная установка».';
    });

    $('#bDoorCustom').addEventListener('click', () => {
      if (chosenDoor) return;
      chosenDoor = true;
      setupConfig.installType = 'Выборочная установка';
      $('#bDoorCustom').classList.add('picked');
      SFX.play('ok');
      showSysNotify('СПОСОБ УСТАНОВКИ', 'INSTALLATION TYPE: CUSTOM.', true);
      $('#doorStatus').textContent = 'INSTALLATION TYPE: CUSTOM. В следующей главе Мате предстоит разобраться с виртуальными дисками и разделами!';

      setTimeout(() => {
        tray.hidden = true;
        runDialogue([
          { who: 'Матя', emotion: 'Любопытство', text: 'Выбрана выборочная установка! В следующей главе мне предстоит разобраться с виртуальными дисками и разделами.' }
        ], () => {
          startTask5FinalCheck();
        });
      }, 1250);
    });

    $('#bDoorHint').addEventListener('click', () => {
      toast('Подсказка: нажми правую дверь «Вариант 2 — Выборочная установка».');
    });

    $('#bDoorReset').addEventListener('click', () => {
      if (chosenDoor) return;
      SFX.play('click');
      $('#doorStatus').textContent = 'Выбери дверь «Выборочная установка», чтобы перейти к разделам диска в следующей главе.';
    });
  }

  /* ---------- 8. ЗАДАНИЕ №5 — «Последняя проверка» ---------- */
  function startTask5FinalCheck() {
    $('#hudTask').textContent = 'Задание 5/5: Последняя проверка';
    $('#matG').style.transform = 'translate(1100px,818px)';

    let checking = false;

    const tray = $('#tray');
    tray.hidden = false;
    tray.innerHTML = `
      <div class="tt">Задание №5 — «Последняя проверка»</div>
      <div class="tsub">Проверь сводку выбранных параметров и нажми «Подтвердить параметры»</div>
      <div class="summary-grid">
        <div class="sum-item"><span class="sum-k">ЯЗЫК УСТАНОВКИ</span><span class="sum-v">${setupConfig.installLanguage}</span></div>
        <div class="sum-item"><span class="sum-k">ФОРМАТ ВРЕМЕНИ И ДЕНЕГ</span><span class="sum-v">${setupConfig.timeCurrencyFormat}</span></div>
        <div class="sum-item"><span class="sum-k">РАСКЛАДКА КЛАВИАТУРЫ</span><span class="sum-v">${setupConfig.keyboardLayout}</span></div>
        <div class="sum-item"><span class="sum-k">РЕДАКЦИЯ WINDOWS</span><span class="sum-v">${setupConfig.edition}</span></div>
        <div class="sum-item" style="grid-column:1 / -1"><span class="sum-k">ТИП УСТАНОВКИ</span><span class="sum-v">${setupConfig.installType}</span></div>
      </div>
      <div class="prog-bar" id="chkProgWrap" hidden><div class="prog-fill" id="chkProgFill"></div></div>
      <div class="check-steps" id="chkSteps" hidden></div>
      <div class="sw-actions">
        <button type="button" class="act green" id="bConfirmAll">Подтвердить параметры</button>
        <button type="button" class="mini-btn alt" id="bChkHint">Подсказка</button>
        <button type="button" class="mini-btn alt" id="bChkReset">Пересмотреть этапы с 1-го</button>
      </div>
      <div class="pr" id="chkStatus">Убедись, что все параметры верны, и нажми «Подтвердить параметры».</div>
    `;

    $('#bChkHint').addEventListener('click', () => {
      toast('Подсказка: нажми зелёную кнопку «Подтвердить параметры», чтобы запустить проверку 1 → 2 → 3 и перейти к финалу.');
    });

    $('#bChkReset').addEventListener('click', () => {
      if (checking) return;
      SFX.play('click');
      tray.hidden = true;
      startTask1LanguageHall();
    });

    $('#bConfirmAll').addEventListener('click', () => {
      if (checking) return;
      checking = true;
      $('#bConfirmAll').disabled = true;
      $('#chkProgWrap').hidden = false;
      const stepsBox = $('#chkSteps');
      stepsBox.hidden = false;
      stepsBox.innerHTML = '';

      const seq = [
        { pct: 34, line: '1. Проверка установочных параметров… OK' },
        { pct: 68, line: '2. Проверка загрузочной среды… OK' },
        { pct: 100, line: '3. Подготовка к выбору диска… SETUP CONFIGURATION: COMPLETE · DISK SELECTION: NEXT STEP.' }
      ];

      seq.forEach((item, idx) => {
        setTimeout(() => {
          $('#chkProgFill').style.width = `${item.pct}%`;
          const div = document.createElement('div');
          div.textContent = item.line;
          stepsBox.appendChild(div);
          $('#chkStatus').textContent = idx === seq.length - 1
            ? 'SETUP CONFIGURATION: COMPLETE. DISK SELECTION: NEXT STEP.'
            : item.line;
          SFX.play(idx === seq.length - 1 ? 'ok' : 'click');
        }, idx * 750);
      });

      setTimeout(() => {
        showSysNotify('ПРОВЕРКА ЗАВЕРШЕНА', 'SETUP CONFIGURATION: COMPLETE. DISK SELECTION: NEXT STEP.', true);
        tray.hidden = true;
        startChapter17Finale();
      }, seq.length * 750 + 1150);
    });
  }

  /* ---------- 9. ФИНАЛ ГЛАВЫ 17 ---------- */
  function startChapter17Finale() {
    $('#hudTask').textContent = 'Финал: Дверь DISK MANAGEMENT';
    $('#world').style.transform = 'translateX(-50%)';
    $('#matG').style.transform = 'translate(660px,818px)';

    showSysNotify('DISK MANAGEMENT', 'Впереди виртуальные диски, разделы и потоки данных.', true);
    SFX.play('ok');

    runDialogue([
      { who: 'Матя', emotion: 'Удивление', text: 'Перед нами огромная металлическая дверь с надписью DISK MANAGEMENT! За ней видны виртуальные диски, разделы и потоки данных.' },
      { who: 'Неизвестный голос', text: 'Ты почти добралась до цели. Но будь осторожна. Не каждый диск подходит для установки.' },
      { who: 'Матя', emotion: 'Уверенность', text: 'Теперь мне предстоит выбрать место, куда установится новая система. Пойдём дальше!' }
    ], () => {
      showGoldCard017();
    });
  }

  function showGoldCard017() {
    const cardModal = $('#cardModal');
    const goldCard = $('#goldCard');
    const btn = $('#bCardFinish');

    goldCard.classList.remove('flipped');
    cardModal.hidden = false;
    SFX.play('ok');

    goldCard.onclick = () => {
      goldCard.classList.toggle('flipped');
      SFX.play('click');
    };

    btn.onclick = () => {
      cardModal.hidden = true;
      Bridge.saveProgress({
        chapter: 17,
        title: 'Установщик Windows',
        arc: 'Операция: Новая система',
        completed: true,
        record: '017',
        config: Object.assign({}, setupConfig),
        nextChapter: 18,
        nextChapterTitle: 'Чистый диск',
        timestamp: Date.now()
      });

      $('#blackout').classList.add('on');
      setTimeout(() => {
        $('#hud').hidden = true;
        $('#sysNotify').hidden = true;
        $('#blackout').classList.remove('on');
        $('#end').hidden = false;
      }, 850);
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
    try { localStorage.setItem('soundEnabled', String(soundEnabled)); } catch {}
  });

  $('#bStart').addEventListener('click', () => {
    $('#menu').hidden = true;
    startIntroScene();
  });
  $('#bMenuBack').addEventListener('click', () => Bridge.goMenu());
  $('#bHudMenu').addEventListener('click', () => Bridge.goMenu());
  $('#bMenu').addEventListener('click', () => Bridge.goMenu());
  $('#bNext').addEventListener('click', () => Bridge.goNext());
  $('#bAgain').addEventListener('click', () => location.reload());
})();
