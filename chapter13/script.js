(() => {
  'use strict';

  const $ = (s) => document.querySelector(s);

  /* ---------- Интеграция с основным проектом и настройками ---------- */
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
      writeJSON('ch13_progress', payload);
      try {
        if (window.parent && window.parent !== window && typeof window.parent.onChapterCompleted === 'function') {
          window.parent.onChapterCompleted(13, payload);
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
          window.parent.loadChapter(14);
          return;
        }
      } catch {}

      const nextUrl = '../chapter14/index.html';
      fetch(nextUrl, { method: 'HEAD' })
        .then((res) => {
          if (res.ok) {
            location.href = nextUrl;
          } else {
            toast('Глава 14 «Тот, кто помнит» ещё не добавлена в папку chapter14.');
          }
        })
        .catch(() => {
          try {
            location.href = nextUrl;
          } catch {
            toast('Глава 14 «Тот, кто помнит» ещё не добавлена.');
          }
        });
    }
  };

  /* ---------- Звуковые эффекты Web Audio API ---------- */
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
          gain.gain.setValueAtTime(0.08, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
          osc.start(now); osc.stop(now + 0.21);
        } else if (kind === 'err') {
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(220, now);
          osc.frequency.linearRampToValueAtTime(160, now + 0.18);
          gain.gain.setValueAtTime(0.055, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
          osc.start(now); osc.stop(now + 0.21);
        } else if (kind === 'click') {
          osc.type = 'sine';
          osc.frequency.setValueAtTime(500, now);
          gain.gain.setValueAtTime(0.04, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
          osc.start(now); osc.stop(now + 0.07);
        } else if (kind === 'blip') {
          osc.type = 'sine';
          osc.frequency.setValueAtTime(640, now);
          gain.gain.setValueAtTime(0.018, now);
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
    toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
  }

  /* ---------- Локации: заброшенное здание и комната коллекционера ---------- */
  function renderChapter13World() {
    // Панель A: Заброшенное здание в старой части Бикини Боттом
    $('#sceneSvgA').innerHTML = `
      <rect width="1600" height="900" fill="url(#archGrad)"/>
      <circle cx="800" cy="310" r="260" fill="url(#goldAura)" opacity=".45"/>
      <circle cx="290" cy="240" r="190" fill="url(#cyanAura)"/>

      <!-- Старые архивные шкафы по бокам -->
      <rect x="130" y="250" width="210" height="420" rx="16" fill="#182c5c" stroke="#8ceeff" stroke-width="3.5"/>
      <line x1="130" y1="385" x2="340" y2="385" stroke="#8ceeff" stroke-width="2.5"/>
      <line x1="130" y1="525" x2="340" y2="525" stroke="#8ceeff" stroke-width="2.5"/>

      <rect x="1260" y="250" width="210" height="420" rx="16" fill="#182c5c" stroke="#8ceeff" stroke-width="3.5"/>
      <line x1="1260" y1="385" x2="1470" y2="385" stroke="#8ceeff" stroke-width="2.5"/>
      <line x1="1260" y1="525" x2="1470" y2="525" stroke="#8ceeff" stroke-width="2.5"/>

      <!-- Настенные часы и выключенные лампы -->
      <circle cx="435" cy="220" r="46" fill="#132347" stroke="#ffd966" stroke-width="3.5"/>
      <line x1="435" y1="220" x2="435" y2="192" stroke="#ffd966" stroke-width="3.5" stroke-linecap="round"/>
      <line x1="435" y1="220" x2="458" y2="220" stroke="#8ceeff" stroke-width="3" stroke-linecap="round"/>

      <line x1="1165" y1="120" x2="1165" y2="195" stroke="#7aa2e8" stroke-width="4"/>
      <path d="M1135 195 Q1165 175 1195 195 Z" fill="#2b3f75" stroke="#8ceeff" stroke-width="2.5"/>
      <circle cx="1165" cy="202" r="10" fill="#475c8f"/>

      <!-- Необычная стена в центре с золотой замочной скважиной -->
      <g id="secretWallGroup">
        <rect x="560" y="185" width="480" height="495" rx="22" fill="#1c346b" stroke="#ffd966" stroke-width="4.5"/>
        <rect x="595" y="220" width="410" height="425" rx="16" fill="none" stroke="#8ceeff" stroke-width="2.5" stroke-dasharray="14 8"/>
        <circle cx="800" cy="420" r="42" fill="#13244a" stroke="#ffd966" stroke-width="4"/>
        <!-- Золотая замочная скважина -->
        <circle cx="800" cy="410" r="11" fill="#ffd93b"/>
        <polygon points="793,416 807,416 811,440 789,440" fill="#ffd93b"/>
      </g>

      <!-- Разбросанные бумаги и пылинки -->
      <g fill="#dbeafe" opacity=".75">
        <rect x="430" y="715" width="44" height="28" rx="4" transform="rotate(-12 430 715)"/>
        <rect x="505" y="732" width="38" height="24" rx="4" transform="rotate(9 505 732)"/>
        <rect x="1040" y="722" width="46" height="28" rx="4" transform="rotate(-7 1040 722)"/>
      </g>
      <g fill="#fff8d6" opacity=".68">
        <circle cx="520" cy="260" r="3"/><circle cx="710" cy="150" r="2.5"/><circle cx="940" cy="165" r="3"/><circle cx="1090" cy="275" r="2.5"/>
      </g>

      <path d="M0 685 Q400 668 800 685 T1600 680 L1600 900 L0 900 Z" fill="#162b57" stroke="#8ceeff" stroke-width="4"/>
    `;

    // Панель B: Скрытая комната коллекционера (стеллажи, контейнеры с ожившими сценами, витрина №000, терминал)
    $('#sceneSvgB').innerHTML = `
      <rect width="1600" height="900" fill="url(#vaultGrad)"/>
      <circle cx="800" cy="300" r="290" fill="url(#violetAura)"/>
      <circle cx="800" cy="310" r="190" fill="url(#goldAura)" opacity=".45"/>

      <!-- Левый стеллаж со стеклянными контейнерами -->
      <rect x="120" y="180" width="330" height="490" rx="20" fill="rgba(124,232,255,.09)" stroke="#8ceeff" stroke-width="3.5"/>
      <!-- Контейнер: праздничная площадь -->
      <rect x="148" y="210" width="128" height="120" rx="12" fill="#172d5e" stroke="#ffd966" stroke-width="2.5"/>
      <polygon points="212,232 188,274 236,274" fill="#2b9348"/>
      <circle cx="212" cy="226" r="5" fill="#ffd93b"/>
      <text x="212" y="316" text-anchor="middle" fill="#9beeff" font-size="12" font-weight="800">ПЛОЩАДЬ</text>

      <!-- Контейнер: Губка Боб украшает дом -->
      <rect x="296" y="210" width="128" height="120" rx="12" fill="#172d5e" stroke="#ffd966" stroke-width="2.5"/>
      <circle cx="360" cy="262" r="24" fill="#f7a21b"/>
      <polygon points="360,224 364,232 372,232 366,237 368,245 360,240 352,245 354,237 348,232 356,232" fill="#ffd93b"/>
      <text x="360" y="316" text-anchor="middle" fill="#9beeff" font-size="12" font-weight="800">ДОМ БОБА</text>

      <!-- Контейнер: Патрик держит подарок -->
      <rect x="148" y="355" width="128" height="120" rx="12" fill="#172d5e" stroke="#ffd966" stroke-width="2.5"/>
      <rect x="194" y="395" width="36" height="32" rx="5" fill="#ff5fa2"/>
      <line x1="212" y1="395" x2="212" y2="427" stroke="#ffd93b" stroke-width="4"/>
      <text x="212" y="460" text-anchor="middle" fill="#9beeff" font-size="12" font-weight="800">ПОДАРОК</text>

      <!-- Пустой контейнер -->
      <rect x="296" y="355" width="128" height="120" rx="12" fill="rgba(255,255,255,.03)" stroke="#8ceeff" stroke-width="2" stroke-dasharray="8 6"/>
      <text x="360" y="420" text-anchor="middle" fill="#9beeff" font-size="12" font-weight="800">ПУСТО</text>

      <!-- Правый стеллаж со стеклянными контейнерами -->
      <rect x="1150" y="180" width="330" height="490" rx="20" fill="rgba(124,232,255,.09)" stroke="#8ceeff" stroke-width="3.5"/>
      <!-- Контейнер: жители встречают Новый год -->
      <rect x="1178" y="210" width="128" height="120" rx="12" fill="#172d5e" stroke="#ffd966" stroke-width="2.5"/>
      <circle cx="1224" cy="264" r="10" fill="#ffd93b"/><circle cx="1260" cy="264" r="10" fill="#ff5fa2"/>
      <text x="1242" y="316" text-anchor="middle" fill="#9beeff" font-size="12" font-weight="800">НОВЫЙ ГОД</text>

      <!-- Контейнер: праздничная улица -->
      <rect x="1326" y="210" width="128" height="120" rx="12" fill="#172d5e" stroke="#ffd966" stroke-width="2.5"/>
      <path d="M1340 245 Q1390 268 1440 245" fill="none" stroke="#ffd966" stroke-width="3" stroke-dasharray="6 4"/>
      <text x="1390" y="316" text-anchor="middle" fill="#9beeff" font-size="12" font-weight="800">УЛИЦА</text>

      <!-- Часы и пустой контейнер справа -->
      <rect x="1178" y="355" width="128" height="120" rx="12" fill="#172d5e" stroke="#ffd966" stroke-width="2.5"/>
      <circle cx="1242" cy="408" r="26" fill="none" stroke="#ffd966" stroke-width="3"/>
      <line x1="1242" y1="408" x2="1242" y2="392" stroke="#ffd966" stroke-width="3"/>
      <text x="1242" y="460" text-anchor="middle" fill="#9beeff" font-size="12" font-weight="800">ЧАСЫ</text>

      <rect x="1326" y="355" width="128" height="120" rx="12" fill="rgba(255,255,255,.03)" stroke="#8ceeff" stroke-width="2" stroke-dasharray="8 6"/>
      <text x="1390" y="420" text-anchor="middle" fill="#9beeff" font-size="12" font-weight="800">ПУСТО</text>

      <!-- Центральная стеклянная витрина ЭКСПОНАТ №000 -->
      <rect x="640" y="165" width="320" height="330" rx="22" fill="rgba(255,248,214,.09)" stroke="#ffd966" stroke-width="4.5"/>
      <text x="800" y="206" text-anchor="middle" fill="#ffd966" font-weight="900" font-size="19">ЭКСПОНАТ №000</text>
      <text x="800" y="232" text-anchor="middle" fill="#9beeff" font-weight="800" font-size="14">ДАТА: 31 ДЕКАБРЯ</text>

      <!-- Старый терминал перед витриной -->
      <rect x="705" y="520" width="190" height="135" rx="16" fill="#182b59" stroke="#8ceeff" stroke-width="3.5"/>
      <rect x="728" y="540" width="144" height="58" rx="8" fill="#0d1936" stroke="#ffd966" stroke-width="2"/>
      <text x="800" y="575" text-anchor="middle" fill="#7ce8ff" font-weight="900" font-size="15">ТЕРМИНАЛ АРХИВА</text>

      <path d="M0 695 Q400 675 800 695 T1600 690 L1600 900 L0 900 Z" fill="#15264f" stroke="#8ceeff" stroke-width="4"/>
    `;
  }

  /* ---------- Управление эмоциями Мати ---------- */
  const MATYA_EMOTIONS = {
    'Удивление': { brows: 'M-33 -274Q-20 -282 -9 -274|M9 -274Q20 -282 33 -274', mouth: 'M-10 -217A10 12 0 1 0 10 -217A10 12 0 1 0 -10 -217' },
    'Любопытство': { brows: 'M-33 -272Q-20 -279 -9 -271|M9 -276Q20 -285 33 -276', mouth: 'M-15 -218Q0 -208 15 -218' },
    'Растерянность': { brows: 'M-33 -264Q-20 -272 -9 -270|M9 -270Q20 -272 33 -264', mouth: 'M-16 -215Q-4 -221 6 -213Q14 -209 18 -215' },
    'Испуг': { brows: 'M-33 -272L-9 -265|M9 -265L33 -272', mouth: 'M-14 -213Q0 -225 14 -213' },
    'Уверенность': { brows: 'M-33 -270L-9 -264|M9 -264L33 -270', mouth: 'M-18 -219Q2 -207 20 -221' },
    'Серьёзность': { brows: 'M-33 -266L-9 -262|M9 -262L33 -266', mouth: 'M-16 -215L16 -215' }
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

  /* ---------- Диалоговая система с анимацией печати реплик ---------- */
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
        const delay = /[.!?…]/.test(ch) ? 90 : /[,;:—-]/.test(ch) ? 52 : 23;
        typeTimer = setTimeout(step, delay);
      } else {
        isTyping = false;
        typeTimer = null;
        revealChoicesIfAny();
      }
    }
    typeTimer = setTimeout(step, 23);
  }

  function placeCast(matX, bobX, patX) {
    $('#matG').style.transform = `translate(${matX}px,840px)`;
    $('#bobG').style.transform = `translate(${bobX}px,840px)`;
    $('#patG').style.transform = `translate(${patX}px,840px)`;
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
    dlg.className = line.who === 'Матя' ? 'matya' : line.who === 'Патрик' ? 'pat' : '';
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

  /* ---------- СЦЕНА 1: Золотой ключ и карточка №013 ---------- */
  function startScene1GoldenKey() {
    $('#world').style.transform = 'translateX(0%)';
    $('#world').style.visibility = 'visible';
    $('#cast').style.visibility = 'visible';
    $('#hud').hidden = false;
    $('#hudTask').textContent = 'Сцена 1: Золотой ключ';
    placeCast(440, 740, 1140);

    runDialogue([
      { who: 'Губка Боб', text: 'Интересно, куда может подходить такой ключ?' },
      { who: 'Патрик', text: 'Может, к двери?' },
      { who: 'Матя', emotion: 'Уверенность', text: 'Спасибо, Патрик. Очень полезное предположение.' },
      { who: 'Патрик', text: 'Всегда пожалуйста!' }
    ], () => {
      showCard013Modal();
    });
  }

  function showCard013Modal() {
    const cardModal = $('#cardModal');
    const goldCard = $('#goldCard');
    const btn = $('#bCardContinue');

    $('#cardPill').textContent = 'НАХОДКА ИЗ ГЛАВЫ 12';
    $('#keyPreviewBox').hidden = false;
    $('#cardFrontLabel').textContent = 'ЗОЛОТАЯ КАРТОЧКА';
    $('#cardFrontTitle').textContent = 'ЗАПИСЬ №013';
    $('#cardFrontNote').textContent = 'Карточка светится! Нажми, чтобы посмотреть оборот';
    $('#cardBackLabel').textContent = 'ОБОРОТНАЯ СТОРОНА';
    $('#cardBackQuote').textContent = '«ТО, ЧТО БЫЛО ЗАБРАНО, МОЖНО НАЙТИ»';
    $('#cardBuildingArt').hidden = false;

    goldCard.classList.add('flipped');
    cardModal.hidden = false;
    SFX.play('ok');

    goldCard.onclick = () => {
      goldCard.classList.toggle('flipped');
      SFX.play('click');
    };

    btn.textContent = 'Отправиться к зданию';
    btn.onclick = () => {
      cardModal.hidden = true;
      $('#keyPreviewBox').hidden = true;
      $('#cardBuildingArt').hidden = true;
      runDialogue([
        { who: 'Губка Боб', text: 'Я узнаю это место! Это заброшенное здание в старой части Бикини Боттом, неподалёку от старого городского архива!' },
        { who: 'Матя', emotion: 'Любопытство', text: 'Значит, нам туда. Пойдёмте проверим, что открывает этот золотой ключ.' }
      ], () => {
        startScene2AbandonedBuilding();
      });
    };
  }

  /* ---------- СЦЕНА 2: Заброшенное здание и золотая замочная скважина ---------- */
  function startScene2AbandonedBuilding() {
    $('#hudTask').textContent = 'Сцена 2: Заброшенное здание';
    placeCast(390, 620, 1210);

    runDialogue([
      { who: 'Матя', emotion: 'Серьёзность', text: 'Кажется, мы пришли не просто так.' },
      { who: 'Губка Боб', text: 'Это может быть то самое место, для которого нужен ключ!' },
      { who: 'Патрик', text: 'А если там клад?' },
      { who: 'Матя', emotion: 'Растерянность', text: 'Патрик, пожалуйста, хотя бы пять минут без сокровищ.' }
    ], () => {
      const hotspot = $('#wallKeyHotspot');
      hotspot.hidden = false;
      hotspot.onclick = () => {
        hotspot.hidden = true;
        SFX.play('ok');
        const wallGroup = $('#secretWallGroup');
        if (wallGroup) {
          wallGroup.style.transition = 'transform 1.1s ease, opacity 1s ease';
          wallGroup.style.transform = 'translateX(-150px)';
          wallGroup.style.opacity = '0.35';
        }
        showAccessGrantedScreen();
      };
    });
  }

  function showAccessGrantedScreen() {
    const modal = $('#turnModal');
    const lines = $('#turnLines');
    const led = $('#turnLed');
    const sym = $('#turnSymbolGroup');
    const btn = $('#bTurnAction');

    $('#turnHeader').textContent = 'СКРЫТЫЙ ПРОХОД · ЗАБРОШЕННОЕ ЗДАНИЕ';
    sym.setAttribute('opacity', '0');
    led.classList.remove('alert');
    modal.hidden = false;
    btn.hidden = true;

    lines.innerHTML = `<div class="turn-line cyan">ОБЪЕКТ ОБНАРУЖЕН</div>`;
    setTimeout(() => {
      lines.innerHTML += `<div class="turn-line gold">ДОСТУП РАЗРЕШЁН</div>`;
      SFX.play('ok');
      btn.textContent = 'Осмотреть механизм двери';
      btn.hidden = false;
      btn.onclick = () => {
        btn.hidden = true;
        modal.hidden = true;
        startScene3MiniGame1Rings();
      };
    }, 850);
  }

  /* ---------- СЦЕНА 3: Мини-игра №1 — «Золотой механизм» ---------- */
  const RING_SYMBOLS = [
    { id: 'clock', glyph: '🕒', label: 'Часы' },
    { id: 'snow', glyph: '❄️', label: 'Снежинка' },
    { id: 'star', glyph: '⭐', label: 'Золотая звезда' },
    { id: 'photo', glyph: '🖼️', label: 'Фотография' },
    { id: 'unknown', glyph: '◈', label: 'Неизвестный знак' }
  ];
  // Подсказка с правильной комбинацией (индексы в RING_SYMBOLS)
  const TARGET_RINGS = [1, 2, 4]; // Снежинка, Золотая звезда, Неизвестный знак

  function startScene3MiniGame1Rings() {
    $('#hudTask').textContent = 'Мини-игра 1/3: Золотой механизм';
    let current = [0, 4, 2]; // Гарантированно решаемая стартовая позиция
    let unlocked = false;

    const tray = $('#tray');
    tray.hidden = false;
    tray.innerHTML = `
      <div class="tt">Мини-игра №1 — «Золотой механизм»</div>
      <div class="tsub">Нажимай на каждое кольцо, чтобы повернуть его на одно деление и совместить символы с подсказкой</div>
      <div class="mech-wrap">
        <div class="rings-row" id="ringsRow"></div>
        <div class="mech-clue-box">
          <div class="mech-clue-title">Подсказка комбинации</div>
          <div class="mech-clue-items" id="mechClueItems"></div>
        </div>
      </div>
      <div class="sw-actions">
        <button type="button" class="mini-btn" id="bRingsHint">Подсказка</button>
        <button type="button" class="mini-btn" id="bRingsReset">Сброс</button>
      </div>
      <div class="pr" id="ringsStatus">Совмещено колец: 0 из 3.</div>
      <div class="hint" id="ringsHint" hidden></div>
    `;

    function renderClue() {
      const box = $('#mechClueItems');
      box.innerHTML = '';
      TARGET_RINGS.forEach((symIdx, i) => {
        const s = RING_SYMBOLS[symIdx];
        const pill = document.createElement('div');
        pill.className = 'mech-clue-pill';
        pill.textContent = `${i + 1}: ${s.glyph} ${s.label}`;
        box.appendChild(pill);
      });
    }

    function renderRings() {
      const row = $('#ringsRow');
      row.innerHTML = '';
      let matchedCount = 0;

      current.forEach((symIdx, ringIdx) => {
        const isMatch = symIdx === TARGET_RINGS[ringIdx];
        if (isMatch) matchedCount += 1;
        const sym = RING_SYMBOLS[symIdx];

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ring-card' + (isMatch ? ' matched' : '');
        btn.disabled = unlocked;
        btn.innerHTML = `
          <span class="ring-name">Кольцо ${ringIdx + 1}</span>
          <div class="ring-dial">
            <span class="ring-glyph">${sym.glyph}</span>
            <span class="ring-label">${sym.label}</span>
          </div>
          <span class="ring-tap">${isMatch ? 'Совпало ✓' : 'Нажми для поворота'}</span>
        `;

        btn.addEventListener('click', () => {
          if (unlocked) return;
          current[ringIdx] = (current[ringIdx] + 1) % RING_SYMBOLS.length;
          SFX.play('click');
          renderRings();
          checkRingsSolved();
        });

        row.appendChild(btn);
      });

      if (!unlocked) {
        $('#ringsStatus').textContent = `Совмещено колец: ${matchedCount} из 3.`;
      }
    }

    function checkRingsSolved() {
      const ok = current.every((v, i) => v === TARGET_RINGS[i]);
      if (!ok) return;
      unlocked = true;
      SFX.play('ok');
      $('#ringsStatus').textContent = 'Золотой механизм щёлкнул — потайная дверь открывается!';
      setTimeout(() => {
        tray.hidden = true;
        startScene4CollectorRoom();
      }, 950);
    }

    $('#bRingsHint').addEventListener('click', () => {
      const wrongRing = current.findIndex((v, i) => v !== TARGET_RINGS[i]);
      const hintEl = $('#ringsHint');
      hintEl.hidden = false;
      if (wrongRing === -1) {
        hintEl.textContent = 'Все три кольца уже выставлены верно!';
        return;
      }
      const targetSym = RING_SYMBOLS[TARGET_RINGS[wrongRing]];
      hintEl.textContent = `Подсказка: нажми на Кольцо ${wrongRing + 1}, пока не появится символ «${targetSym.glyph} ${targetSym.label}».`;
      toast(`Кольцо ${wrongRing + 1}: нужен символ «${targetSym.label}».`);
    });

    $('#bRingsReset').addEventListener('click', () => {
      current = [0, 4, 2];
      unlocked = false;
      $('#ringsHint').hidden = true;
      SFX.play('click');
      renderRings();
    });

    renderClue();
    renderRings();
  }

  /* ---------- СЦЕНА 4: Комната коллекционера ---------- */
  function startScene4CollectorRoom() {
    $('#world').style.transform = 'translateX(-50%)';
    $('#hudTask').textContent = 'Сцена 4: Комната коллекционера';
    placeCast(370, 610, 1220);

    runDialogue([
      { who: 'Губка Боб', text: 'Это… всё наши воспоминания?' },
      { who: 'Матя', emotion: 'Удивление', text: 'Получается, их не уничтожили. Их действительно хранят здесь.' },
      { who: 'Патрик', text: 'А можно посмотреть воспоминание, где я ем?' },
      { who: 'Матя', emotion: 'Серьёзность', text: 'Патрик, тут, кажется, целая коллекция украденных воспоминаний!' },
      {
        who: 'Матя',
        emotion: 'Любопытство',
        text: 'Смотрите — часть стеклянных контейнеров погасла, а рядом лежат карточки. Давайте вернём каждое воспоминание в свой контейнер!',
        choices: [
          {
            label: '«Сопоставим карточки с контейнерами»',
            reply: { who: 'Матя', emotion: 'Уверенность', text: 'Отлично, проверим все шесть контейнеров.' }
          },
          {
            label: '«Осмотрим пустые контейнеры поближе»',
            reply: { who: 'Матя', emotion: 'Любопытство', text: 'Сначала активируем шесть контейнеров с карточками, а затем изучим центральную витрину.' }
          }
        ]
      }
    ], () => {
      startScene5MiniGame2Collection();
    });
  }

  /* ---------- СЦЕНА 5: Мини-игра №2 — «Коллекция воспоминаний» ---------- */
  const COLLECTION_PAIRS = [
    { id: 'c1', card: '1. Праздничная площадь', bin: 'Снежинка', icon: '❄️', scene: 'Огни площади ожили' },
    { id: 'c2', card: '2. Украшение дома', bin: 'Звезда', icon: '⭐', scene: 'Ананасовый дом сияет' },
    { id: 'c3', card: '3. Новогодняя музыка', bin: 'Ноты', icon: '🎶', scene: 'Мелодия праздника звучит' },
    { id: 'c4', card: '4. Подарок', bin: 'Бант', icon: '🎀', scene: 'Патрик с подарком ожил' },
    { id: 'c5', card: '5. Городские часы', bin: 'Часы', icon: '🕒', scene: 'Стрелки пошли вперёд' },
    { id: 'c6', card: '6. Неизвестный сигнал', bin: 'Загадочный знак', icon: '◈', scene: 'Сигнал зафиксирован' }
  ];
  const BINS_ORDER = ['c3', 'c1', 'c5', 'c2', 'c6', 'c4'];

  function startScene5MiniGame2Collection() {
    $('#hudTask').textContent = 'Мини-игра 2/3: Коллекция воспоминаний';
    let selectedCardId = COLLECTION_PAIRS[0].id;
    const matched = {};
    let allAlive = false;

    const tray = $('#tray');
    tray.hidden = false;
    tray.innerHTML = `
      <div class="tt">Мини-игра №2 — «Коллекция воспоминаний»</div>
      <div class="tsub">Перетащи карточку в контейнер или выбери карточку, затем нажми на подходящий контейнер</div>
      <div class="coll-cards" id="collCards"></div>
      <div class="coll-bins" id="collBins"></div>
      <div class="sw-actions">
        <button type="button" class="mini-btn" id="bCollHint">Подсказка</button>
        <button type="button" class="mini-btn" id="bCollReset">Сброс</button>
      </div>
      <div class="pr" id="collStatus">Прогресс: 0/6.</div>
      <div class="hint" id="collHint" hidden></div>
    `;

    function renderCollection() {
      const cardsEl = $('#collCards');
      const binsEl = $('#collBins');
      cardsEl.innerHTML = '';
      binsEl.innerHTML = '';

      COLLECTION_PAIRS.forEach((item) => {
        const isDone = Boolean(matched[item.id]);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'coll-card'
          + (!isDone && selectedCardId === item.id ? ' sel' : '')
          + (isDone ? ' placed' : '');
        btn.disabled = isDone;
        btn.textContent = isDone ? `${item.card} ✓` : item.card;

        btn.addEventListener('click', () => {
          if (isDone) return;
          selectedCardId = item.id;
          SFX.play('click');
          renderCollection();
        });

        if (!isDone) {
          let dragging = false;
          btn.addEventListener('pointerdown', (e) => {
            if (e.pointerType === 'mouse' && e.button !== 0) return;
            dragging = true;
            selectedCardId = item.id;
            btn.setPointerCapture(e.pointerId);
          });
          btn.addEventListener('pointerup', (e) => {
            if (!dragging) return;
            dragging = false;
            btn.style.visibility = 'hidden';
            const hit = document.elementFromPoint(e.clientX, e.clientY);
            btn.style.visibility = '';
            const binEl = hit ? hit.closest('.coll-bin') : null;
            if (binEl) tryMatchBin(item.id, binEl.dataset.binId);
          });
        }

        cardsEl.appendChild(btn);
      });

      BINS_ORDER.forEach((binId) => {
        const item = COLLECTION_PAIRS.find((x) => x.id === binId);
        const isLit = Boolean(matched[item.id]);

        const bin = document.createElement('button');
        bin.type = 'button';
        bin.className = 'coll-bin' + (isLit ? ' lit' : '') + (allAlive ? ' alive' : '');
        bin.dataset.binId = item.id;
        bin.innerHTML = `
          <span class="bin-icon">${item.icon}</span>
          <span class="bin-title">${item.bin}</span>
          <span class="bin-scene">${isLit ? `✨ ${item.scene}` : 'Ожидает карточку'}</span>
        `;

        bin.addEventListener('click', () => {
          if (!selectedCardId || matched[selectedCardId]) return;
          tryMatchBin(selectedCardId, item.id);
        });

        binsEl.appendChild(bin);
      });
    }

    function tryMatchBin(cardId, binId) {
      const cardObj = COLLECTION_PAIRS.find((x) => x.id === cardId);
      const binObj = COLLECTION_PAIRS.find((x) => x.id === binId);
      if (!cardObj || !binObj || matched[cardId]) return;

      if (cardId === binId) {
        matched[cardId] = true;
        SFX.play('ok');
        const nextFree = COLLECTION_PAIRS.find((x) => !matched[x.id]);
        selectedCardId = nextFree ? nextFree.id : null;
        const count = Object.keys(matched).length;
        renderCollection();
        $('#collStatus').textContent = `Контейнер загорелся! Прогресс: ${count}/6.`;

        if (count === COLLECTION_PAIRS.length) {
          allAlive = true;
          renderCollection();
          $('#collStatus').textContent = 'Прогресс: 6/6. Все найденные воспоминания ненадолго ожили!';
          setTimeout(() => {
            tray.hidden = true;
            runDialogue([
              { who: 'Губка Боб', text: 'Все контейнеры засветились! Сцены внутри словно ожили!' },
              { who: 'Матя', emotion: 'Любопытство', text: 'А в центре комнаты гудит старый терминал. Посмотрим, что в его памяти!' }
            ], () => {
              startScene6MiniGame3Terminal();
            });
          }, 1250);
        }
      } else {
        SFX.play('err');
        $('#collBins').classList.add('shake');
        setTimeout(() => $('#collBins').classList.remove('shake'), 350);
        $('#collStatus').textContent = `Ошибка: символ «${binObj.bin}» не подходит для воспоминания «${cardObj.card}». Попробуй другой контейнер.`;
      }
    }

    $('#bCollHint').addEventListener('click', () => {
      const next = COLLECTION_PAIRS.find((x) => !matched[x.id]);
      if (!next) return;
      selectedCardId = next.id;
      renderCollection();
      const hintEl = $('#collHint');
      hintEl.hidden = false;
      hintEl.textContent = `Подсказка: «${next.card}» → контейнер «${next.icon} ${next.bin}».`;
      toast(`Подсказка: «${next.card}» → «${next.bin}».`);
    });

    $('#bCollReset').addEventListener('click', () => {
      Object.keys(matched).forEach((k) => { delete matched[k]; });
      selectedCardId = COLLECTION_PAIRS[0].id;
      allAlive = false;
      $('#collHint').hidden = true;
      SFX.play('click');
      renderCollection();
      $('#collStatus').textContent = 'Прогресс: 0/6.';
    });

    renderCollection();
  }

  /* ---------- СЦЕНА 6: Мини-игра №3 — «Повреждённая запись» ---------- */
  const RECORD_FRAGMENTS = [
    { order: 0, text: '«ВОСПОМИНАНИЯ СОБИРАЮТСЯ…»' },
    { order: 1, text: '«…ЧТОБЫ СОХРАНИТЬ ПРОШЛОЕ…»' },
    { order: 2, text: '«…НО ОДНО ИЗ НИХ…»' },
    { order: 3, text: '«…ЕЩЁ НЕ СУЩЕСТВУЕТ».' }
  ];
  const SHUFFLED_FRAGMENTS = [2, 0, 3, 1];

  function startScene6MiniGame3Terminal() {
    $('#hudTask').textContent = 'Мини-игра 3/3: Повреждённая запись';
    let placedSlots = [];
    let solved = false;

    const tray = $('#tray');
    tray.hidden = false;
    tray.innerHTML = `
      <div class="tt">Мини-игра №3 — «Повреждённая запись»</div>
      <div class="tsub">Нажимай на фрагменты сообщения в правильном порядке (1 → 4), чтобы восстановить запись терминала</div>
      <div class="term-screen">
        <div class="term-slots" id="termSlots"></div>
      </div>
      <div class="term-pool" id="termPool"></div>
      <div class="sw-actions">
        <button type="button" class="mini-btn" id="bTermHint">Подсказка</button>
        <button type="button" class="mini-btn" id="bTermReset">Сброс</button>
      </div>
      <div class="pr" id="termStatus">Восстановлено фрагментов: 0 из 4.</div>
      <div class="hint" id="termHint" hidden></div>
    `;

    function renderTerminal() {
      const slotsEl = $('#termSlots');
      const poolEl = $('#termPool');
      slotsEl.innerHTML = '';
      poolEl.innerHTML = '';

      for (let i = 0; i < 4; i++) {
        const fragOrder = placedSlots[i];
        const hasFrag = fragOrder !== undefined;
        const slot = document.createElement('div');
        slot.className = 'term-slot' + (hasFrag ? ' filled' : '');
        slot.textContent = hasFrag
          ? `${i + 1}. ${RECORD_FRAGMENTS[fragOrder].text}`
          : `Фрагмент ${i + 1} — ожидает выбора`;
        slotsEl.appendChild(slot);
      }

      SHUFFLED_FRAGMENTS.forEach((fragOrder) => {
        const frag = RECORD_FRAGMENTS[fragOrder];
        const isUsed = placedSlots.includes(fragOrder);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'term-frag' + (isUsed ? ' used' : '');
        btn.disabled = isUsed || solved;
        btn.textContent = frag.text;

        btn.addEventListener('click', () => {
          if (isUsed || solved) return;
          const expectedOrder = placedSlots.length;
          if (fragOrder === expectedOrder) {
            placedSlots.push(fragOrder);
            SFX.play('ok');
            renderTerminal();
            $('#termStatus').textContent = `Восстановлено фрагментов: ${placedSlots.length} из 4.`;

            if (placedSlots.length === 4) {
              solved = true;
              $('#termStatus').textContent = 'Запись восстановлена! Терминал запускает воспроизведение…';
              setTimeout(() => {
                tray.hidden = true;
                showTerminalPlaybackModal();
              }, 900);
            }
          } else {
            SFX.play('err');
            $('#termPool').classList.add('shake');
            setTimeout(() => $('#termPool').classList.remove('shake'), 350);
            $('#termStatus').textContent = `Этот фрагмент не подходит на позицию ${expectedOrder + 1}. Попробуй другой.`;
          }
        });

        poolEl.appendChild(btn);
      });
    }

    $('#bTermHint').addEventListener('click', () => {
      const nextStep = placedSlots.length;
      const hintEl = $('#termHint');
      hintEl.hidden = false;
      if (nextStep >= 4) {
        hintEl.textContent = 'Все четыре фрагмента уже расставлены!';
        return;
      }
      hintEl.textContent = `Подсказка для позиции ${nextStep + 1}: выбери ${RECORD_FRAGMENTS[nextStep].text}`;
      toast(`Следующий фрагмент: ${RECORD_FRAGMENTS[nextStep].text}`);
    });

    $('#bTermReset').addEventListener('click', () => {
      placedSlots = [];
      solved = false;
      $('#termHint').hidden = true;
      SFX.play('click');
      renderTerminal();
      $('#termStatus').textContent = 'Восстановлено фрагментов: 0 из 4.';
    });

    renderTerminal();
  }

  function showTerminalPlaybackModal() {
    const modal = $('#turnModal');
    const lines = $('#turnLines');
    const led = $('#turnLed');
    const sym = $('#turnSymbolGroup');
    const btn = $('#bTurnAction');

    $('#turnHeader').textContent = 'ТЕРМИНАЛ · НЕИЗВЕСТНАЯ ЗАПИСЬ';
    sym.setAttribute('opacity', '0.9');
    led.classList.add('alert');
    lines.innerHTML = `<div class="turn-line cyan">КОЛЛЕКЦИЯ НЕ ЗАВЕРШЕНА</div>`;
    modal.hidden = false;
    btn.hidden = true;
    SFX.play('ok');

    setTimeout(() => {
      lines.innerHTML += `<div class="turn-line warn">ОДНО ВОСПОМИНАНИЕ ОТСУТСТВУЕТ</div>`;
      SFX.play('err');
      btn.textContent = 'Подойти к центральной витрине';
      btn.hidden = false;
      btn.onclick = () => {
        btn.hidden = true;
        modal.hidden = true;
        sym.setAttribute('opacity', '0');
        startScene7Exhibit000();
      };
    }, 1100);
  }

  /* ---------- СЦЕНА 7: Главный сюжетный поворот — ЭКСПОНАТ №000 ---------- */
  function startScene7Exhibit000() {
    $('#hudTask').textContent = 'Сцена 7: Экспонат №000';
    const modal = $('#turnModal');
    const lines = $('#turnLines');
    const led = $('#turnLed');
    const btn = $('#bTurnAction');

    $('#turnHeader').textContent = 'ЦЕНТРАЛЬНАЯ СТЕКЛЯННАЯ ВИТРИНА';
    led.classList.remove('alert');
    lines.innerHTML = `
      <div class="turn-line gold">ЭКСПОНАТ №000</div>
      <div class="turn-line">«ВОСПОМИНАНИЕ, КОТОРОЕ ЕЩЁ НЕ БЫЛО СОЗДАНО»</div>
      <div class="turn-line cyan">СТАТУС: ОЖИДАЕТ СОЗДАНИЯ · ДАТА: 31 ДЕКАБРЯ</div>
      <div class="turn-line">СОДЕРЖАНИЕ: НЕИЗВЕСТНО</div>
    `;
    modal.hidden = false;
    btn.textContent = 'Осмотреть табличку';
    btn.hidden = false;

    btn.onclick = () => {
      btn.hidden = true;
      modal.hidden = true;
      runDialogue([
        { who: 'Матя', emotion: 'Удивление', text: 'Подождите… Как можно хранить воспоминание, которого ещё не существует?' },
        { who: 'Губка Боб', text: 'Может быть, оно должно произойти в будущем?' },
        { who: 'Патрик', text: 'То есть это воспоминание из будущего?' },
        { who: 'Матя', emotion: 'Серьёзность', text: 'Похоже, именно это нам и пытаются показать…' }
      ], () => {
        showExhibit000Warning();
      });
    };
  }

  function showExhibit000Warning() {
    const modal = $('#turnModal');
    const lines = $('#turnLines');
    const led = $('#turnLed');
    const btn = $('#bTurnAction');

    $('#turnHeader').textContent = 'ПРЕДУПРЕЖДЕНИЕ ВИТРИНЫ №000';
    led.classList.add('alert');
    lines.innerHTML = `<div class="turn-line warn">«НЕ ПЫТАЙТЕСЬ СОЗДАТЬ ЭТО ВОСПОМИНАНИЕ»</div>`;
    modal.hidden = false;
    btn.hidden = true;
    SFX.play('err');

    setTimeout(() => {
      modal.hidden = true;
      $('#blackout').classList.add('on');
      setTimeout(() => {
        $('#blackout').classList.remove('on');
        runDialogue([
          { who: 'Матя', emotion: 'Испуг', text: 'Свет в зале погас… Кто-то не просто забирает прошлое — он пытается контролировать то, что ещё должно произойти!' },
          { who: 'Губка Боб', text: 'Смотрите, терминал снова замигал — он печатает новую золотую карточку!' }
        ], () => {
          startScene8Finale();
        });
      }, 950);
    }, 1800);
  }

  /* ---------- СЦЕНА 8: Финал главы — ЗАПИСЬ №014 ---------- */
  function startScene8Finale() {
    $('#hudTask').textContent = 'Сцена 8: Запись №014';
    const cardModal = $('#cardModal');
    const goldCard = $('#goldCard');
    const btn = $('#bCardContinue');

    $('#cardPill').textContent = 'ПЕЧАТЬ ТЕРМИНАЛА';
    $('#keyPreviewBox').hidden = true;
    $('#cardBuildingArt').hidden = true;
    $('#cardFrontLabel').textContent = 'НОВАЯ ЗОЛОТАЯ КАРТОЧКА';
    $('#cardFrontTitle').textContent = 'ЗАПИСЬ №014';
    $('#cardFrontNote').textContent = 'Нажмите, чтобы прочесть оборотную сторону';
    $('#cardBackLabel').textContent = 'ОБОРОТНАЯ СТОРОНА';
    $('#cardBackQuote').textContent = '«НАЙДИТЕ ТОГО, КТО ПОМНИТ»';

    goldCard.classList.remove('flipped');
    cardModal.hidden = false;
    SFX.play('ok');

    goldCard.onclick = () => {
      goldCard.classList.toggle('flipped');
      SFX.play('click');
    };

    btn.textContent = 'Забрать карточку №014';
    btn.onclick = () => {
      cardModal.hidden = true;
      runDialogue([
        { who: 'Губка Боб', text: 'Значит, где-то есть тот, кто знает обо всём этом?' },
        { who: 'Матя', emotion: 'Уверенность', text: 'И, возможно, он единственный, кто может рассказать нам правду.' },
        { who: 'Патрик', text: 'А он знает, где находится Новый год?' },
        { who: 'Матя', emotion: 'Любопытство', text: 'Надеюсь, Патрик. Очень надеюсь.' }
      ], () => {
        Bridge.saveProgress({
          chapter: 13,
          title: 'Дверь, которой не было',
          completed: true,
          record: '014',
          nextChapter: 14,
          nextChapterTitle: 'Тот, кто помнит',
          timestamp: Date.now()
        });
        $('#blackout').classList.add('on');
        setTimeout(() => {
          $('#end').hidden = false;
        }, 650);
      });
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
    renderChapter13World();
    startScene1GoldenKey();
  });
  $('#bMenuBack').addEventListener('click', () => Bridge.goMenu());
  $('#bHudMenu').addEventListener('click', () => Bridge.goMenu());
  $('#bMenu').addEventListener('click', () => Bridge.goMenu());
  $('#bNext').addEventListener('click', () => Bridge.goNext());
  $('#bAgain').addEventListener('click', () => location.reload());
})();
