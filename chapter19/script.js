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
      writeJSON('ch19_progress', payload);
      try {
        if (window.parent && window.parent !== window && typeof window.parent.onChapterCompleted === 'function') {
          window.parent.onChapterCompleted(19, payload);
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
          window.parent.loadChapter(20);
          return;
        }
      } catch {}
      location.href = '../chapter20/index.html';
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
    toastTimer = setTimeout(() => el.classList.remove('show'), 2900);
  }

  function showSysNotify(title, body, kind = '') {
    const box = $('#sysNotify');
    box.className = kind;
    $('#snTitle').textContent = title;
    $('#snBody').textContent = body;
    box.hidden = false;
  }
  $('#bSnClose').addEventListener('click', () => { $('#sysNotify').hidden = true; });

  /* ---------- Состояние новой игровой системы в рамках главы 19 ---------- */
  const WALLPAPERS = [
    { id: 'blue', name: 'Синий абстрактный фон', css: 'linear-gradient(135deg,#0c3582,#1c7ed6,#4dabf7)' },
    { id: 'purple', name: 'Фиолетовый градиент', css: 'linear-gradient(135deg,#2b1c66,#5f3dc4,#9775fa)' },
    { id: 'pink', name: 'Розовый фон', css: 'linear-gradient(135deg,#6b1d4f,#c2255c,#f06595)' },
    { id: 'dark', name: 'Тёмный фон', css: 'linear-gradient(135deg,#090d1a,#16213e,#1e293b)' },
    { id: 'light', name: 'Светлый фон', css: 'linear-gradient(135deg,#dbeafe,#ede9fe,#f8fafc)' }
  ];

  const ACCENTS = [
    { id: 'blue', name: 'Синий', hex: '#228be6' },
    { id: 'pink', name: 'Розовый', hex: '#e64980' },
    { id: 'purple', name: 'Фиолетовый', hex: '#7950f2' },
    { id: 'teal', name: 'Бирюзовый', hex: '#0ca678' },
    { id: 'yellow', name: 'Жёлтый', hex: '#e67700' }
  ];

  const AVATARS = [
    { id: 'star', icon: '🌟', label: 'Звёздный' },
    { id: 'crown', icon: '👑', label: 'Корона' },
    { id: 'spark', icon: '✨', label: 'Искра' },
    { id: 'rocket', icon: '🚀', label: 'Ракета' }
  ];

  const DESKTOP_ICONS_ALL = [
    { id: 'pc', glyph: '💻', label: 'Этот компьютер' },
    { id: 'bin', glyph: '🗑️', label: 'Корзина' },
    { id: 'exp', glyph: '📁', label: 'Проводник' },
    { id: 'cfg', glyph: '⚙️', label: 'Настройки' }
  ];

  const oobeState = {
    region: 'Казахстан',
    language: 'Русский',
    keyboard: 'Русская',
    username: 'Matya',
    avatar: AVATARS[0],
    profileColor: '#228be6',
    wallpaper: WALLPAPERS[0],
    theme: 'dark',
    accent: ACCENTS[0],
    icons: ['pc', 'bin', 'exp', 'cfg']
  };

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
    $('#blackout').classList.add('on');
    setTimeout(() => {
      $('#world').style.visibility = 'visible';
      $('#cast').style.visibility = 'visible';
      $('#hud').hidden = false;
      $('#hudTask').textContent = 'WINDOWS 11 · FIRST BOOT';
      $('#matG').style.transform = 'translate(450px,818px)';
      $('#blackout').classList.remove('on');

      showSysNotify('WINDOWS 11', 'FIRST BOOT INITIALIZATION...');
      SFX.play('click');

      setTimeout(() => {
        const sub = $('#bootSubTxt');
        const wel = $('#bootWelcomeTxt');
        if (sub) sub.textContent = 'SYSTEM CORE ONLINE';
        if (wel) wel.setAttribute('opacity', '1');
        showSysNotify('WINDOWS 11', 'WELCOME TO YOUR NEW SYSTEM.', 'ok');
        SFX.play('ok');
      }, 900);

      setTimeout(() => {
        runDialogue([
          { who: 'Матя', emotion: 'Удивление', text: 'Логотип Windows загорелся, и вокруг начали оживать модули новой операционной системы!' },
          { who: 'Неизвестный голос', text: 'Установка завершена. Но система ещё не знает, кто ты. Давай познакомимся.' },
          {
            who: 'Матя',
            emotion: 'Любопытство',
            text: 'Впереди пять этапов первоначальной настройки! Начнём с активации компонентов первого запуска.',
            choices: [
              {
                label: '«Запустить первоначальную настройку»',
                reply: { who: 'Матя', emotion: 'Уверенность', text: 'Активирую системные модули и открою экран приветствия!' }
              },
              {
                label: '«Осмотреть цифровое пространство»',
                reply: { who: 'Матя', emotion: 'Любопытство', text: 'Как здесь светло и чисто — осталось настроить систему под себя!' }
              }
            ]
          }
        ], () => {
          startTask1FirstBoot();
        });
      }, 1500);
    }, 550);
  }

  /* ---------- 4. ЗАДАНИЕ №1 — «Первый запуск» ---------- */
  function startTask1FirstBoot() {
    $('#hudTask').textContent = 'Задание 1/5: Первый запуск';
    $('#matG').style.transform = 'translate(390px,818px)';

    let stepDone = 0;

    const tray = $('#tray');
    tray.hidden = false;

    function renderBootUI() {
      const pct = stepDone === 0 ? 10 : stepDone === 1 ? 45 : stepDone === 2 ? 80 : 100;
      tray.innerHTML = `
        <div class="tt">Задание №1 — «Первый запуск»</div>
        <div class="tsub">Выполни три последовательных действия, чтобы пробудить модули новой системы</div>
        <div class="boot-steps-grid">
          <button type="button" class="boot-step-btn ${stepDone === 0 ? 'active' : 'done'}" id="bBootStep1" ${stepDone !== 0 ? 'disabled' : ''}>
            <div style="font-weight:900">1. Активировать системные компоненты</div>
            <div style="font-size:.8rem;color:#aef6ff">${stepDone > 0 ? 'Компоненты включены ✓' : 'Нажми для запуска'}</div>
          </button>
          <button type="button" class="boot-step-btn ${stepDone === 1 ? 'active' : (stepDone > 1 ? 'done' : '')}" id="bBootStep2" ${stepDone !== 1 ? 'disabled' : ''}>
            <div style="font-weight:900">2. Завершить первоначальную подготовку</div>
            <div style="font-size:.8rem;color:#aef6ff">${stepDone > 1 ? 'Индикаторы готовы ✓' : 'Нажми для подготовки'}</div>
          </button>
          <button type="button" class="boot-step-btn ${stepDone === 2 ? 'active' : (stepDone > 2 ? 'done' : '')}" id="bBootStep3" ${stepDone !== 2 ? 'disabled' : ''}>
            <div style="font-weight:900">3. Запустить приветственный экран</div>
            <div style="font-size:.8rem;color:#aef6ff">${stepDone > 2 ? 'FIRST BOOT: SUCCESSFUL ✓' : 'Нажми для запуска'}</div>
          </button>
        </div>
        <div class="prog-bar"><div class="prog-fill" style="width:${pct}%"></div></div>
        <div class="sw-actions">
          <button type="button" class="mini-btn alt" id="bBootHint">Подсказка</button>
          <button type="button" class="mini-btn alt" id="bBootReset">Повторить действия</button>
        </div>
        <div class="pr" id="bootStatus">
          ${stepDone === 3
            ? 'FIRST BOOT: SUCCESSFUL.'
            : `Выполнено действий: ${stepDone} из 3.`}
        </div>
      `;

      $('#bBootStep1').addEventListener('click', () => {
        if (stepDone !== 0) return;
        stepDone = 1;
        SFX.play('click');
        renderBootUI();
      });

      $('#bBootStep2').addEventListener('click', () => {
        if (stepDone !== 1) return;
        stepDone = 2;
        SFX.play('click');
        renderBootUI();
      });

      $('#bBootStep3').addEventListener('click', () => {
        if (stepDone !== 2) return;
        stepDone = 3;
        SFX.play('ok');
        showSysNotify('ПЕРВЫЙ ЗАПУСК', 'FIRST BOOT: SUCCESSFUL.', 'ok');
        renderBootUI();

        setTimeout(() => {
          tray.hidden = true;
          runDialogue([
            { who: 'Матя', emotion: 'Уверенность', text: 'FIRST BOOT: SUCCESSFUL! Приветственный экран открылся — теперь настроим регион, язык и раскладку.' }
          ], () => {
            startTask2RegionSettings();
          });
        }, 1050);
      });

      $('#bBootHint').addEventListener('click', () => {
        toast('Подсказка: нажимай подсвеченные кнопки слева направо (1 → 2 → 3).');
      });

      $('#bBootReset').addEventListener('click', () => {
        if (stepDone === 3) return;
        stepDone = 0;
        SFX.play('click');
        renderBootUI();
      });
    }

    renderBootUI();
  }

  /* ---------- 5. ЗАДАНИЕ №2 — «Настройка региона» ---------- */
  const REGIONS = ['Казахстан', 'Украина', 'США', 'Германия'];
  const UI_LANGS = ['Русский', 'English', 'Українська'];
  const KB_LAYOUTS = ['Русская', 'Английская', 'Украинская'];

  function startTask2RegionSettings() {
    $('#hudTask').textContent = 'Задание 2/5: Настройка региона';
    $('#matG').style.transform = 'translate(560px,818px)';

    let applied = false;

    const tray = $('#tray');
    tray.hidden = false;

    function renderRegionUI() {
      tray.innerHTML = `
        <div class="tt">Задание №2 — «Настройка региона»</div>
        <div class="tsub">Выбери удобные для тебя регион, язык интерфейса и раскладку клавиатуры</div>
        <div class="reg-grid">
          <div class="reg-col">
            <div class="reg-col-title">Регион</div>
            <div id="colRegion"></div>
          </div>
          <div class="reg-col">
            <div class="reg-col-title">Язык интерфейса</div>
            <div id="colUiLang"></div>
          </div>
          <div class="reg-col">
            <div class="reg-col-title">Раскладка клавиатуры</div>
            <div id="colKbLayout"></div>
          </div>
        </div>
        <div class="sw-actions">
          <button type="button" class="act green" id="bApplyRegion" ${applied ? 'disabled' : ''}>Применить настройки</button>
          <button type="button" class="mini-btn alt" id="bRegHint">Подсказка</button>
          <button type="button" class="mini-btn alt" id="bRegReset">Сбросить выбор</button>
        </div>
        <div class="pr" id="regStatus">
          ${applied
            ? 'REGIONAL SETTINGS: APPLIED.'
            : `Выбрано: ${oobeState.region} · ${oobeState.language} · ${oobeState.keyboard}`}
        </div>
      `;

      const rBox = $('#colRegion');
      REGIONS.forEach((r) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'opt-choice' + (oobeState.region === r ? ' sel' : '');
        b.textContent = r;
        b.addEventListener('click', () => {
          if (applied) return;
          oobeState.region = r;
          SFX.play('click');
          renderRegionUI();
        });
        rBox.appendChild(b);
      });

      const lBox = $('#colUiLang');
      UI_LANGS.forEach((l) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'opt-choice' + (oobeState.language === l ? ' sel' : '');
        b.textContent = l;
        b.addEventListener('click', () => {
          if (applied) return;
          oobeState.language = l;
          SFX.play('click');
          renderRegionUI();
        });
        lBox.appendChild(b);
      });

      const kBox = $('#colKbLayout');
      KB_LAYOUTS.forEach((k) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'opt-choice' + (oobeState.keyboard === k ? ' sel' : '');
        b.textContent = k;
        b.addEventListener('click', () => {
          if (applied) return;
          oobeState.keyboard = k;
          SFX.play('click');
          renderRegionUI();
        });
        kBox.appendChild(b);
      });

      $('#bRegHint').addEventListener('click', () => {
        toast('Подсказка: здесь подходят любые варианты — выбери регион, язык и раскладку на свой вкус и нажми «Применить настройки».');
      });

      $('#bRegReset').addEventListener('click', () => {
        if (applied) return;
        oobeState.region = 'Казахстан';
        oobeState.language = 'Русский';
        oobeState.keyboard = 'Русская';
        SFX.play('click');
        renderRegionUI();
      });

      $('#bApplyRegion').addEventListener('click', () => {
        if (applied) return;
        applied = true;
        SFX.play('ok');
        showSysNotify('РЕГИОНАЛЬНЫЕ НАСТРОЙКИ', 'REGIONAL SETTINGS: APPLIED.', 'ok');
        renderRegionUI();

        setTimeout(() => {
          tray.hidden = true;
          runDialogue([
            { who: 'Матя', emotion: 'Уверенность', text: `Регион (${oobeState.region}), язык (${oobeState.language}) и раскладка (${oobeState.keyboard}) применены! Теперь создадим игровую учётную запись.` }
          ], () => {
            startTask3CreateUser();
          });
        }, 1050);
      });
    }

    renderRegionUI();
  }

  /* ---------- 6. ЗАДАНИЕ №3 — «Создание пользователя» ---------- */
  function startTask3CreateUser() {
    $('#hudTask').textContent = 'Задание 3/5: Создание пользователя';
    $('#matG').style.transform = 'translate(740px,818px)';

    let created = false;

    const tray = $('#tray');
    tray.hidden = false;

    function renderUserUI() {
      const cleanName = (oobeState.username || 'Matya').trim() || 'Matya';
      tray.innerHTML = `
        <div class="tt">Задание №3 — «Создание пользователя»</div>
        <div class="tsub">Заполни игровую карточку профиля: придумай игровое имя, выбери аватар и цвет профиля</div>
        <div class="profile-builder">
          <div class="pb-form">
            <div>
              <label class="pb-label" for="inpGameUser">1. Игровое имя пользователя (без почты и реальных данных):</label>
              <input type="text" class="pb-input" id="inpGameUser" value="${oobeState.username}" maxlength="18" placeholder="Например, Matya">
            </div>
            <div>
              <span class="pb-label">2. Выбери аватар:</span>
              <div class="av-row" id="avRow"></div>
            </div>
            <div>
              <span class="pb-label">3. Выбери цвет профиля:</span>
              <div class="color-row" id="colorRow"></div>
            </div>
          </div>

          <div class="user-preview-card" style="border-color:${oobeState.profileColor}">
            <div class="up-avatar" style="background:${oobeState.profileColor}">${oobeState.avatar.icon}</div>
            <div class="up-name">${cleanName}</div>
            <div class="up-sub">${created ? `USER CREATED. WELCOME, ${cleanName.toUpperCase()}.` : 'Игровой профиль Windows 11'}</div>
          </div>
        </div>
        <div class="sw-actions">
          <button type="button" class="act green" id="bCreateUser" ${created ? 'disabled' : ''}>4. Подтвердить создание учётной записи</button>
          <button type="button" class="mini-btn alt" id="bUserHint">Подсказка</button>
          <button type="button" class="mini-btn alt" id="bUserReset">Сбросить профиль</button>
        </div>
        <div class="pr" id="userStatus">
          ${created
            ? `USER CREATED. WELCOME, ${cleanName}.`
            : 'Введи игровое имя (например, Matya), выбери аватар и цвет профиля.'}
        </div>
      `;

      const inp = $('#inpGameUser');
      inp.disabled = created;
      inp.addEventListener('input', (e) => {
        oobeState.username = e.target.value;
        const nm = (oobeState.username || 'Matya').trim() || 'Matya';
        const upName = tray.querySelector('.up-name');
        if (upName) upName.textContent = nm;
      });

      const avBox = $('#avRow');
      AVATARS.forEach((av) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'av-btn' + (oobeState.avatar.id === av.id ? ' sel' : '');
        b.textContent = `${av.icon} ${av.label}`;
        b.addEventListener('click', () => {
          if (created) return;
          oobeState.avatar = av;
          SFX.play('click');
          renderUserUI();
        });
        avBox.appendChild(b);
      });

      const colBox = $('#colorRow');
      ['#228be6', '#7950f2', '#e64980', '#0ca678', '#e67700'].forEach((hex) => {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'col-dot' + (oobeState.profileColor === hex ? ' sel' : '');
        dot.style.background = hex;
        dot.setAttribute('aria-label', 'Цвет профиля');
        dot.addEventListener('click', () => {
          if (created) return;
          oobeState.profileColor = hex;
          SFX.play('click');
          renderUserUI();
        });
        colBox.appendChild(dot);
      });

      $('#bUserHint').addEventListener('click', () => {
        toast('Подсказка: введи любое игровое имя (например, Matya), выбери значок аватара и цвет, затем нажми «Подтвердить создание учётной записи».');
      });

      $('#bUserReset').addEventListener('click', () => {
        if (created) return;
        oobeState.username = 'Matya';
        oobeState.avatar = AVATARS[0];
        oobeState.profileColor = '#228be6';
        SFX.play('click');
        renderUserUI();
      });

      $('#bCreateUser').addEventListener('click', () => {
        if (created) return;
        oobeState.username = (oobeState.username || '').trim() || 'Matya';
        created = true;
        SFX.play('ok');
        showSysNotify('ПРОФИЛЬ СОЗДАН', `USER CREATED. WELCOME, ${oobeState.username}.`, 'ok');
        renderUserUI();

        setTimeout(() => {
          tray.hidden = true;
          runDialogue([
            { who: 'Матя', emotion: 'Уверенность', text: `Учётная запись «${oobeState.username}» создана! Теперь перейдём в пустой цифровой зал и оформим новый рабочий стол.` }
          ], () => {
            startTask4DesktopPersonalization();
          });
        }, 1150);
      });
    }

    renderUserUI();
  }

  /* ---------- 7. ЗАДАНИЕ №4 — «Новый рабочий стол» ---------- */
  function buildDesktopHtml(options = {}) {
    const showStart = Boolean(options.startOpen);
    const includeCh20 = Boolean(options.includeCh20);
    const uname = (oobeState.username || 'Matya').trim() || 'Matya';

    const iconsHtml = DESKTOP_ICONS_ALL
      .filter((ic) => oobeState.icons.includes(ic.id))
      .map((ic) => `<div class="d-icon">${ic.glyph} <span>${ic.label}</span></div>`)
      .join('');

    const ch20Html = includeCh20
      ? `<div class="d-icon ch20-folder" id="bFolderCh20">📁 <span>CHAPTER_20</span></div>`
      : '';

    return `
      <div class="win11-desktop theme-${oobeState.theme}" style="background:${oobeState.wallpaper.css}">
        <div class="desk-icons">
          ${iconsHtml}
          ${ch20Html}
        </div>
        ${showStart ? `
          <div class="start-flyout">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px">
              <span><b>Меню «Пуск»</b> · ${oobeState.accent.name}</span>
              <span>${oobeState.avatar.icon} ${uname}</span>
            </div>
            <div style="opacity:.85">Закреплено: Этот компьютер · Проводник · Настройки · Диагностика</div>
          </div>
        ` : ''}
        <div class="win11-taskbar">
          <button type="button" class="tb-start-btn" id="bToggleStart" style="background:${oobeState.accent.hex}">⊞ Пуск</button>
          <span>${oobeState.region} · ${oobeState.keyboard}</span>
          <span class="tb-user-pill">${oobeState.avatar.icon} ${uname}</span>
        </div>
      </div>
    `;
  }

  function startTask4DesktopPersonalization() {
    $('#hudTask').textContent = 'Задание 4/5: Новый рабочий стол';
    $('#matG').style.transform = 'translate(900px,818px)';

    let startOpen = true;
    let done = false;

    const tray = $('#tray');
    tray.hidden = false;

    function renderDeskUI() {
      tray.innerHTML = `
        <div class="tt">Задание №4 — «Новый рабочий стол» (Игровая персонализация)</div>
        <div class="tsub">Настрой обои, тему, акцентный цвет и значки — все изменения сразу применяются к игровому рабочему столу</div>
        <div class="desk-stage">
          ${buildDesktopHtml({ startOpen })}
          <div class="desk-controls">
            <div>
              <div style="font-weight:900;color:#aef6ff;margin-bottom:4px">1. Обои рабочего стола:</div>
              <div class="ctrl-row" id="wpRow"></div>
            </div>
            <div>
              <div style="font-weight:900;color:#aef6ff;margin-bottom:4px">2. Тема и 3. Акцентный цвет:</div>
              <div class="ctrl-row" id="themeRow" style="margin-bottom:6px"></div>
              <div class="ctrl-row" id="accRow"></div>
            </div>
            <div>
              <div style="font-weight:900;color:#aef6ff;margin-bottom:4px">4. Значки рабочего стола:</div>
              <div class="ctrl-row" id="icoRow"></div>
            </div>
          </div>
        </div>
        <div class="sw-actions">
          <button type="button" class="act green" id="bFinishDesk" ${done ? 'disabled' : ''}>Сохранить оформление рабочего стола</button>
          <button type="button" class="mini-btn alt" id="bDeskHint">Подсказка</button>
          <button type="button" class="mini-btn alt" id="bDeskReset">Сбросить оформление</button>
        </div>
        <div class="pr" id="deskStatus">
          ${done ? 'DESKTOP PERSONALIZATION: COMPLETE.' : 'Попробуй разные обои, тему, акцентный цвет и значки на столе слева!'}
        </div>
      `;

      const startBtn = $('#bToggleStart');
      if (startBtn) {
        startBtn.addEventListener('click', () => {
          startOpen = !startOpen;
          SFX.play('click');
          renderDeskUI();
        });
      }

      const wpBox = $('#wpRow');
      WALLPAPERS.forEach((w) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'chip-sm' + (oobeState.wallpaper.id === w.id ? ' sel' : '');
        b.textContent = w.name;
        b.addEventListener('click', () => {
          if (done) return;
          oobeState.wallpaper = w;
          SFX.play('click');
          renderDeskUI();
        });
        wpBox.appendChild(b);
      });

      const thBox = $('#themeRow');
      [
        { id: 'light', label: 'Светлая тема' },
        { id: 'dark', label: 'Тёмная тема' }
      ].forEach((t) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'chip-sm' + (oobeState.theme === t.id ? ' sel' : '');
        b.textContent = t.label;
        b.addEventListener('click', () => {
          if (done) return;
          oobeState.theme = t.id;
          SFX.play('click');
          renderDeskUI();
        });
        thBox.appendChild(b);
      });

      const acBox = $('#accRow');
      ACCENTS.forEach((a) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'chip-sm' + (oobeState.accent.id === a.id ? ' sel' : '');
        b.textContent = a.name;
        b.addEventListener('click', () => {
          if (done) return;
          oobeState.accent = a;
          SFX.play('click');
          renderDeskUI();
        });
        acBox.appendChild(b);
      });

      const icBox = $('#icoRow');
      DESKTOP_ICONS_ALL.forEach((ic) => {
        const active = oobeState.icons.includes(ic.id);
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'chip-sm' + (active ? ' sel' : '');
        b.textContent = `${ic.glyph} ${ic.label}`;
        b.addEventListener('click', () => {
          if (done) return;
          if (active) {
            oobeState.icons = oobeState.icons.filter((x) => x !== ic.id);
          } else {
            oobeState.icons.push(ic.id);
          }
          SFX.play('click');
          renderDeskUI();
        });
        icBox.appendChild(b);
      });

      $('#bDeskHint').addEventListener('click', () => {
        toast('Подсказка: выбери понравившиеся обои, тему, акцентный цвет и значки (можно нажать и на кнопку «Пуск» на столе), затем нажми «Сохранить оформление рабочего стола».');
      });

      $('#bDeskReset').addEventListener('click', () => {
        if (done) return;
        oobeState.wallpaper = WALLPAPERS[0];
        oobeState.theme = 'dark';
        oobeState.accent = ACCENTS[0];
        oobeState.icons = ['pc', 'bin', 'exp', 'cfg'];
        SFX.play('click');
        renderDeskUI();
      });

      $('#bFinishDesk').addEventListener('click', () => {
        if (done) return;
        done = true;
        SFX.play('ok');
        showSysNotify('ПЕРСОНАЛИЗАЦИЯ ЗАВЕРШЕНА', 'DESKTOP PERSONALIZATION: COMPLETE.', 'ok');
        renderDeskUI();

        setTimeout(() => {
          tray.hidden = true;
          runDialogue([
            { who: 'Матя', emotion: 'Удивление', text: 'Какой красивый рабочий стол получился! Остался последний этап — проверить работу всех модулей в центре системной диагностики.' }
          ], () => {
            startTask5Diagnostics();
          });
        }, 1150);
      });
    }

    renderDeskUI();
  }

  /* ---------- 8. ЗАДАНИЕ №5 — «Проверка системы» ---------- */
  const DIAG_MODULES = [
    {
      id: 'screen',
      title: '1. Экран',
      desc: 'Проверка разрешения и отображения интерфейса',
      result: 'Экран: OK · Отображение интерфейса чёткое'
    },
    {
      id: 'sound',
      title: '2. Звук',
      desc: 'Проверка виртуальной звуковой системы',
      result: 'Звук: OK · Виртуальный аудиоканал активен'
    },
    {
      id: 'net',
      title: '3. Сеть',
      desc: 'Проверка виртуального сетевого подключения',
      result: 'Сеть: OK · Виртуальное соединение стабильно'
    },
    {
      id: 'devices',
      title: '4. Устройства',
      desc: 'Проверка виртуальных системных компонентов',
      result: 'Устройства: OK · Все модули откликаются'
    }
  ];

  function startTask5Diagnostics() {
    $('#hudTask').textContent = 'Задание 5/5: Проверка системы';
    $('#matG').style.transform = 'translate(1060px,818px)';

    const checked = new Set();
    let busyId = null;
    let allFinished = false;

    const tray = $('#tray');
    tray.hidden = false;

    function renderDiagUI() {
      tray.innerHTML = `
        <div class="tt">Задание №5 — «Проверка системы» (Центр диагностики)</div>
        <div class="tsub">Нажми на каждый из четырёх диагностических модулей, чтобы провести симуляцию проверки</div>
        <div class="diag-grid" id="diagGrid"></div>
        ${allFinished ? `
          <div class="final-diag-banner">
            <div>SYSTEM DIAGNOSTICS: PASSED.</div>
            <div>ALL SYSTEMS OPERATIONAL.</div>
            <div>WINDOWS INSTALLATION: COMPLETE.</div>
          </div>
        ` : ''}
        <div class="sw-actions">
          <button type="button" class="mini-btn alt" id="bDiagHint">Подсказка</button>
          <button type="button" class="mini-btn alt" id="bDiagReset">Повторить диагностику</button>
        </div>
        <div class="pr" id="diagStatus">
          ${allFinished
            ? 'Все четыре проверки успешно пройдены! Возвращаемся на рабочий стол.'
            : `Проверено модулей: ${checked.size} из 4.`}
        </div>
      `;

      const grid = $('#diagGrid');
      DIAG_MODULES.forEach((m) => {
        const isOk = checked.has(m.id);
        const isBusy = busyId === m.id;
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'diag-card' + (isOk ? ' ok' : '');
        card.disabled = isOk || Boolean(busyId) || allFinished;
        card.innerHTML = `
          <div>
            <div class="diag-title">${m.title}</div>
            <div class="diag-desc">${m.desc}</div>
          </div>
          <div class="diag-res">${isOk ? m.result : (isBusy ? 'Выполняется проверка…' : 'Нажми для проверки')}</div>
        `;
        card.addEventListener('click', () => {
          if (isOk || busyId || allFinished) return;
          busyId = m.id;
          SFX.play('click');
          renderDiagUI();

          setTimeout(() => {
            busyId = null;
            checked.add(m.id);
            SFX.play('ok');
            if (checked.size === 4) {
              allFinished = true;
              showSysNotify('ДИАГНОСТИКА ЗАВЕРШЕНА', 'SYSTEM DIAGNOSTICS: PASSED. ALL SYSTEMS OPERATIONAL.', 'ok');
              renderDiagUI();
              setTimeout(() => {
                tray.hidden = true;
                startChapter19Finale();
              }, 1600);
            } else {
              renderDiagUI();
            }
          }, 550);
        });
        grid.appendChild(card);
      });

      $('#bDiagHint').addEventListener('click', () => {
        toast('Подсказка: нажми по очереди на все четыре карточки — Экран, Звук, Сеть и Устройства.');
      });

      $('#bDiagReset').addEventListener('click', () => {
        if (busyId || allFinished) return;
        checked.clear();
        SFX.play('click');
        renderDiagUI();
      });
    }

    renderDiagUI();
  }

  /* ---------- 9. ФИНАЛ — «Новая система» и папка CHAPTER_20 ---------- */
  function startChapter19Finale() {
    $('#hudTask').textContent = 'Финал: Новая система Windows 11';
    $('#matG').style.transform = 'translate(800px,818px)';

    let startOpen = true;
    let folderUnlockedAttempt = false;

    const tray = $('#tray');
    tray.hidden = false;

    function renderFinalDesktop(withCh20) {
      tray.innerHTML = `
        <div class="tt">Новая система Windows 11 — Работает!</div>
        <div class="tsub">${withCh20 ? 'На рабочем столе появилась неизвестная папка CHAPTER_20 — нажми на неё!' : 'Персонализированный рабочий стол, панель задач, меню «Пуск» и значки готовы'}</div>
        <div style="max-width:760px;margin:0 auto">
          ${buildDesktopHtml({ startOpen, includeCh20: withCh20 })}
        </div>
        <div class="pr" id="finalDeskStatus">
          ${withCh20
            ? 'NEW EVENT DETECTED: нажми на мерцающую папку CHAPTER_20 на рабочем столе.'
            : 'SYSTEM RESTORED. INSTALLATION COMPLETE. USER DETECTED: MATYA.'}
        </div>
      `;

      const startBtn = $('#bToggleStart');
      if (startBtn) {
        startBtn.addEventListener('click', () => {
          startOpen = !startOpen;
          SFX.play('click');
          renderFinalDesktop(withCh20);
        });
      }

      const folderBtn = $('#bFolderCh20');
      if (folderBtn) {
        folderBtn.addEventListener('click', () => {
          if (folderUnlockedAttempt) return;
          folderUnlockedAttempt = true;
          SFX.play('err');
          showSysNotify('ACCESS DENIED', 'UNKNOWN FILE DETECTED. Содержимое папки CHAPTER_20 зашифровано.', 'warn');
          $('#finalDeskStatus').textContent = 'ACCESS DENIED. UNKNOWN FILE DETECTED — содержимое неизвестного файла невозможно прочитать.';

          setTimeout(() => {
            tray.hidden = true;
            $('#world').classList.add('zoom-out');
            runDialogue([
              { who: 'Матя', emotion: 'Удивление', text: 'Откуда здесь папка CHAPTER_20?! Внутри мелькнул какой-то файл, но открыть его невозможно — система пишет ACCESS DENIED!' },
              { who: 'Неизвестный голос', text: 'Ты восстановила систему. Но Windows — далеко не единственный мир, который существует.' },
              { who: 'Матя', emotion: 'Уверенность', text: 'Операция «Новая система» завершена… но впереди нас явно ждёт новая тайна!' }
            ], () => {
              showFinalArcCard019();
            });
          }, 1250);
        });
      }
    }

    renderFinalDesktop(false);
    showSysNotify('SYSTEM RESTORED', 'INSTALLATION COMPLETE. USER DETECTED: MATYA.', 'ok');
    SFX.play('ok');

    runDialogue([
      { who: 'Матя', emotion: 'Уверенность', text: 'Я прошла весь путь: попала внутрь Windows, восстановила модули, создала загрузочную флешку, запустила установщик, подготовила диск и настроила новую систему!' }
    ], () => {
      showSysNotify('NEW EVENT DETECTED', 'На рабочем столе обнаружена неизвестная папка: CHAPTER_20.', 'warn');
      SFX.play('click');
      renderFinalDesktop(true);
    });
  }

  /* ---------- 10. ЗАВЕРШЕНИЕ WINDOWS-АРКИ (Карточка ГЛАВА №019) ---------- */
  function showFinalArcCard019() {
    const cardModal = $('#cardModal');
    const btn = $('#bCardFinish');
    cardModal.hidden = false;
    SFX.play('ok');

    btn.onclick = () => {
      cardModal.hidden = true;
      Bridge.saveProgress({
        chapter: 19,
        title: 'Добро пожаловать!',
        arc: 'Операция: Новая система',
        arcCompleted: true,
        chaptersInArc: 5,
        completed: true,
        record: '019',
        profile: {
          region: oobeState.region,
          language: oobeState.language,
          keyboard: oobeState.keyboard,
          username: oobeState.username,
          avatar: oobeState.avatar.id,
          theme: oobeState.theme,
          wallpaper: oobeState.wallpaper.id,
          accent: oobeState.accent.id
        },
        nextChapter: 20,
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
