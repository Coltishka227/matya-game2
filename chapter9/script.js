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
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch {}
  }

  const rootSettings = readJSON('matya-settings', { snow: true, anim: true });
  let soundEnabled = (() => {
    try {
      const s = localStorage.getItem('soundEnabled');
      return s !== null ? s !== 'false' : true;
    } catch {
      return true;
    }
  })();
  let animEnabled = rootSettings.anim !== false;

  const Bridge = {
    saveProgress(payload) {
      writeJSON('ch9_progress', payload);
      try {
        if (
          window.parent &&
          window.parent !== window &&
          typeof window.parent.onChapterCompleted === 'function'
        ) {
          window.parent.onChapterCompleted(9, payload);
        }
      } catch {}
    },
    goMenu() {
      try {
        if (
          window.parent &&
          window.parent !== window &&
          typeof window.parent.openMainMenu === 'function'
        ) {
          window.parent.openMainMenu();
          return;
        }
      } catch {}
      location.href = '../index.html';
    },
    goNext() {
      const nextChapter = 10;
      try {
        if (
          window.parent &&
          window.parent !== window &&
          typeof window.parent.loadChapter === 'function'
        ) {
          window.parent.loadChapter(nextChapter);
          return;
        }
      } catch {}
      location.href = `../chapter${nextChapter}/index.html`;
    }
  };

  /* ---------- Звуковые эффекты Web Audio API ---------- */
  const SFX = {
    ctx: null,
    play(kind) {
      if (!soundEnabled) return;
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        if (!this.ctx) this.ctx = new AC();
        if (this.ctx.state === 'suspended') this.ctx.resume();

        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.connect(gain);
        gain.connect(this.ctx.destination);

        const presets = {
          ok: {
            type: 'triangle',
            startFreq: 523.25,
            endFreq: 880,
            dur: 0.18,
            stop: 0.21,
            peak: 0.08,
            ramp: 'exp'
          },
          err: {
            type: 'sawtooth',
            startFreq: 210,
            endFreq: 150,
            dur: 0.2,
            stop: 0.23,
            peak: 0.06,
            ramp: 'lin'
          },
          click: {
            type: 'sine',
            startFreq: 460,
            endFreq: null,
            dur: 0.06,
            stop: 0.07,
            peak: 0.04
          },
          portal: {
            type: 'sine',
            startFreq: 330,
            endFreq: 990,
            dur: 0.55,
            stop: 0.6,
            peak: 0.09,
            ramp: 'exp'
          },
          blip: {
            type: 'sine',
            startFreq: 640,
            endFreq: null,
            dur: 0.035,
            stop: 0.04,
            peak: 0.018
          }
        };

        const p = presets[kind];
        if (!p) return;

        osc.type = p.type;
        osc.frequency.setValueAtTime(p.startFreq, now);
        if (p.endFreq !== null) {
          if (p.ramp === 'exp') {
            osc.frequency.exponentialRampToValueAtTime(p.endFreq, now + p.dur);
          } else {
            osc.frequency.linearRampToValueAtTime(p.endFreq, now + p.dur);
          }
        }
        gain.gain.setValueAtTime(p.peak, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + p.dur + 0.02);

        osc.start(now);
        osc.stop(now + p.stop);
      } catch {}
    }
  };

  let toastTimer = null;
  function toast(msg) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2500);
  }

  /* ---------- Оригинальная локация «Архив чужих миров» ---------- */
  function renderArchiveWorld() {
    $('#sceneSvgA').innerHTML = `
      <rect width="1600" height="900" fill="url(#archiveBgGrad)"/>
      <circle cx="320" cy="210" r="190" fill="url(#archiveCyanGlow)"/>
      <circle cx="1280" cy="220" r="210" fill="url(#archiveGoldGlow)"/>

      <g stroke="#8a7aff" stroke-width="3" fill="#231d54">
        <rect x="70" y="130" width="330" height="580" rx="12"/>
        <line x1="70" y1="250" x2="400" y2="250"/>
        <line x1="70" y1="380" x2="400" y2="380"/>
        <line x1="70" y1="510" x2="400" y2="510"/>
      </g>
      <g stroke="none">
        <rect x="92" y="172" width="28" height="72" rx="4" fill="#ff5fa2"/>
        <rect x="128" y="164" width="34" height="80" rx="4" fill="#7ce8ff"/>
        <rect x="170" y="178" width="26" height="66" rx="4" fill="#ffd966"/>
        <rect x="210" y="168" width="44" height="76" rx="6" fill="#9b87ff"/>
        <rect x="266" y="184" width="68" height="60" rx="8" fill="#3a4c8c"/>
        <rect x="95" y="302" width="52" height="72" rx="6" fill="#ffd966"/>
        <rect x="158" y="310" width="40" height="64" rx="5" fill="#52b788"/>
        <rect x="210" y="298" width="76" height="76" rx="8" fill="#473899"/>
        <rect x="298" y="316" width="82" height="58" rx="8" fill="#2b4c7e"/>
      </g>

      <g transform="translate(475,355)">
        <rect x="-70" y="-120" width="140" height="240" rx="12" fill="#292263" stroke="#ffd966" stroke-width="3.5"/>
        <rect x="-52" y="-92" width="104" height="44" rx="6" fill="#18153d" stroke="#7ce8ff" stroke-width="2"/>
        <rect x="-52" y="-32" width="104" height="44" rx="6" fill="#18153d" stroke="#7ce8ff" stroke-width="2"/>
        <rect x="-52" y="28" width="104" height="44" rx="6" fill="#18153d" stroke="#ffd966" stroke-width="2"/>
        <circle cx="0" cy="-70" r="7" fill="#ffd966"/>
        <polygon points="0,-18 9,-2 -9,-2" fill="none" stroke="#ff5fa2" stroke-width="2.5"/>
      </g>

      <g transform="translate(800,210)">
        <circle r="76" fill="#191642" stroke="#ffd966" stroke-width="6"/>
        <circle r="60" fill="none" stroke="#7ce8ff" stroke-width="2" stroke-dasharray="6 6"/>
        <line x1="0" y1="0" x2="0" y2="-44" stroke="#ffd966" stroke-width="5" stroke-linecap="round"/>
        <line x1="0" y1="0" x2="34" y2="18" stroke="#7ce8ff" stroke-width="4" stroke-linecap="round"/>
        <circle r="7" fill="#ff5fa2"/>
        <rect x="-92" y="88" width="184" height="32" rx="10" fill="#241e59" stroke="#7ce8ff" stroke-width="2.5"/>
        <text x="0" y="110" text-anchor="middle" fill="#ffe699" font-weight="900" font-size="16">АРХИВ · СЕКТОР 09</text>
      </g>

      <g transform="translate(1150,435)">
        <rect x="-115" y="-85" width="130" height="104" rx="14" fill="#2a294d" stroke="#9b87ff" stroke-width="4"/>
        <rect x="-100" y="-70" width="96" height="72" rx="8" fill="#10243e" stroke="#7ce8ff" stroke-width="3"/>
        <polyline points="-86,-34 -64,-46 -44,-22 -22,-38" fill="none" stroke="#7ce8ff" stroke-width="3"/>
        <rect x="34" y="-65" width="92" height="84" rx="10" fill="#231d54" stroke="#ffd966" stroke-width="3.5"/>
        <line x1="50" y1="-38" x2="110" y2="-38" stroke="#ffd966" stroke-width="4" stroke-linecap="round"/>
        <line x1="50" y1="-16" x2="96" y2="-16" stroke="#ff5fa2" stroke-width="4" stroke-linecap="round"/>
      </g>

      <rect x="650" y="545" width="300" height="36" rx="12" fill="rgba(25,22,66,.92)" stroke="#7ce8ff" stroke-width="3"/>
      <text x="800" y="569" text-anchor="middle" fill="#ccf6ff" font-weight="900" font-size="16" class="pulseGlow">КАТАЛОГ ЗАПИСЕЙ И СИГНАЛОВ</text>
      <rect x="520" y="610" width="560" height="110" rx="18" fill="#2d2466" stroke="#ffd966" stroke-width="4"/>

      <path d="M0 745 Q400 725 800 745 T1600 735 L1600 900 L0 900 Z" fill="#1c1947" stroke="#8a7aff" stroke-width="4"/>
      <g class="floatDust" fill="#fff6c8" opacity=".7">
        <circle cx="260" cy="310" r="4"/><circle cx="620" cy="240" r="3"/><circle cx="980" cy="290" r="4.5"/>
        <circle cx="1360" cy="270" r="3.5"/><circle cx="510" cy="460" r="3"/><circle cx="1090" cy="520" r="4"/>
      </g>
    `;

    $('#sceneSvgB').innerHTML = `
      <rect width="1600" height="900" fill="url(#archiveInnerGrad)"/>
      <circle cx="800" cy="330" r="240" fill="url(#archiveCyanGlow)" opacity=".7"/>
      <polygon points="0,0 440,210 440,690 0,900" fill="#18143d" stroke="#8a7aff" stroke-width="3"/>
      <polygon points="1600,0 1160,210 1160,690 1600,900" fill="#18143d" stroke="#8a7aff" stroke-width="3"/>
      <rect x="440" y="210" width="720" height="480" fill="#231c59" stroke="#ffd966" stroke-width="4"/>
      <rect x="650" y="310" width="300" height="210" rx="18" fill="#141936" stroke="#7ce8ff" stroke-width="5"/>
      <rect x="676" y="336" width="248" height="148" rx="10" fill="#0d1326" stroke="#ffd966" stroke-width="3"/>
      <text x="800" y="405" text-anchor="middle" fill="#ffd966" font-weight="900" font-size="24">ТЕРМИНАЛ №009</text>
      <text x="800" y="442" text-anchor="middle" fill="#8ceeff" font-weight="800" font-size="18">ДИАГНОСТИКА КАНАЛА</text>
      <path d="M0 900 L440 690 L1160 690 L1600 900 Z" fill="#182447" stroke="#9b87ff" stroke-width="3"/>
    `;
  }

  /* ---------- Управление эмоциями Мати ---------- */
  const MATYA_EMOTIONS = {
    'Удивление': {
      brows: ['M-33 -274Q-20 -282 -9 -274', 'M9 -274Q20 -282 33 -274'],
      mouth: 'M-10 -217A10 12 0 1 0 10 -217A10 12 0 1 0 -10 -217'
    },
    'Любопытство': {
      brows: ['M-33 -272Q-20 -279 -9 -271', 'M9 -276Q20 -285 33 -276'],
      mouth: 'M-15 -218Q0 -208 15 -218'
    },
    'Растерянность': {
      brows: ['M-33 -264Q-20 -272 -9 -270', 'M9 -270Q20 -272 33 -264'],
      mouth: 'M-16 -215Q-4 -221 6 -213Q14 -209 18 -215'
    },
    'Испуг': {
      brows: ['M-33 -272L-9 -265', 'M9 -265L33 -272'],
      mouth: 'M-14 -213Q0 -225 14 -213'
    },
    'Уверенность': {
      brows: ['M-33 -270L-9 -264', 'M9 -264L33 -270'],
      mouth: 'M-18 -219Q2 -207 20 -221'
    },
    'Серьёзность': {
      brows: ['M-33 -266L-9 -262', 'M9 -262L33 -266'],
      mouth: 'M-16 -215L16 -215'
    },
    'Радость': {
      brows: ['M-33 -273Q-20 -280 -9 -273', 'M9 -273Q20 -280 33 -273'],
      mouth: 'M-17 -218Q0 -204 17 -218'
    }
  };

  function setMatyaEmotion(emotion) {
    const badge = $('#emoBadge');
    const cfg = emotion && MATYA_EMOTIONS[emotion];
    if (!cfg) {
      badge.hidden = true;
      return;
    }
    badge.textContent = `Матя: ${emotion}`;
    badge.hidden = false;
    const brows = $('#mBrows').querySelectorAll('path');
    if (brows[0]) brows[0].setAttribute('d', cfg.brows[0]);
    if (brows[1]) brows[1].setAttribute('d', cfg.brows[1]);
    $('#mPath').setAttribute('d', cfg.mouth);
  }

  /* ---------- Диалоговая система ---------- */
  let dlgQueue = [];
  let onDlgFinish = null;
  let waitingChoice = false;
  let currentLineData = null;
  let typeTimer = null;
  let isTyping = false;

  function stopTyping() {
    clearTimeout(typeTimer);
    typeTimer = null;
    isTyping = false;
  }

  function revealChoicesIfAny() {
    const choices = currentLineData?.choices;
    if (!Array.isArray(choices) || !choices.length) return;

    const choicesBox = $('#choices');
    choicesBox.innerHTML = '';
    waitingChoice = true;
    $('#nx').hidden = true;
    choicesBox.hidden = false;

    choices.forEach((ch) => {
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

    const step = () => {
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
    };

    typeTimer = setTimeout(step, 23);
  }

  function placeCast(matX, bobX, patX) {
    $('#matG').style.transform = `translate(${matX}px,840px)`;
    $('#bobG').style.transform = `translate(${bobX}px,840px)`;
    $('#patG').style.transform = `translate(${patX}px,840px)`;
  }

  function runDialogue(lines, doneCb) {
    stopTyping();
    dlgQueue = [...lines];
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

    setMatyaEmotion(line.who === 'Матя' ? (line.emotion || 'Любопытство') : null);
    animateText(line.text || '');
  }

  $('#dlg').addEventListener('click', nextLine);

  /* ---------- СЦЕНА 1: Вход в архив ---------- */
  function startIntroArchive() {
    $('#world').style.visibility = 'visible';
    $('#cast').style.visibility = 'visible';
    $('#hud').hidden = false;
    $('#hudTask').textContent = 'Вход в архив';
    placeCast(450, 750, 1130);

    const modal = $('#terminalModal');
    const scr = $('#termScreen');
    const linesBox = $('#termLines');
    const sym = $('#termSymbol');
    const btn = $('#bTermAction');

    modal.hidden = false;
    scr.classList.remove('blackout-scr');
    sym.setAttribute('opacity', '0');
    linesBox.innerHTML = `<div class="term-line cyan">СЛЕДУЮЩИЙ ОБЪЕКТ — НЕ ЧАСТЬ ЭТОГО МИРА.</div>`;
    btn.hidden = true;

    setTimeout(() => {
      scr.classList.add('flicker');
      SFX.play('portal');
      linesBox.innerHTML = `
        <div class="term-line">КООРДИНАТА: С-09 · ГЛУБИННОЕ ХРАНИЛИЩЕ</div>
        <div class="term-line cyan">АРХИВ. ДОСТУП РАЗРЕШЁН.</div>
      `;
      btn.textContent = 'Войти в открывшуюся дверь';
      btn.hidden = false;
    }, 1150);

    btn.onclick = () => {
      btn.hidden = true;
      modal.hidden = true;
      const flash = $('#portalFlash');
      flash.classList.add('on');
      setTimeout(() => {
        flash.classList.remove('on');
        runDialogue(
          [
            { who: 'Губка Боб', text: 'Ничего себе! Кто вообще построил такое место?' },
            { who: 'Матя', emotion: 'Любопытство', text: 'Похоже на огромную библиотеку, только здесь хранят не книги, а какие-то секреты.' },
            { who: 'Патрик', text: 'А секреты можно съесть?' },
            { who: 'Губка Боб', text: 'Патрик!' },
            {
              who: 'Матя',
              emotion: 'Уверенность',
              text: 'Впереди виден центральный архивный терминал. Сначала нужно навести порядок на столе и вернуть питание.',
              choices: [
                {
                  label: '«Разбираем карточки по категориям!»',
                  reply: { who: 'Матя', emotion: 'Уверенность', text: 'Тогда система откроет доступ к записям.' }
                },
                {
                  label: '«Осмотрим шкафы и карточки внимательнее»',
                  reply: { who: 'Матя', emotion: 'Любопытство', text: 'Каждая карточка явно хранит подсказку о том, что здесь происходило.' }
                }
              ]
            }
          ],
          startMinigame1
        );
      }, 650);
    };
  }

  /* ---------- Универсальный Pointer Drag & Drop ---------- */
  function bindPointerDrag(el, payloadId, onDrop) {
    let dragging = false;
    el.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      dragging = true;
      el.setPointerCapture(e.pointerId);
    });
    el.addEventListener('pointerup', (e) => {
      if (!dragging) return;
      dragging = false;
      el.style.visibility = 'hidden';
      const target = document.elementFromPoint(e.clientX, e.clientY);
      el.style.visibility = '';
      if (target) onDrop(target, payloadId);
    });
  }

  /* ---------- МИНИ-ИГРА №1: «Архивный порядок» ---------- */
  const SORT_CARDS = [
    { id: 'c1', title: 'Старые часы', desc: 'Механизм с медленным ходом секунд', icon: '🕰', cat: 'Время' },
    { id: 'c2', title: 'Фотография Бикини Боттом', desc: 'Снимок знакомых улочек и домов', icon: '🖼', cat: 'Воспоминания' },
    { id: 'c3', title: 'Новогоднее украшение', desc: 'Блестящий элемент зимнего праздника', icon: '❄', cat: 'Праздник' },
    { id: 'c4', title: 'Неизвестный символ', desc: 'Знак без подписи в архивном реестре', icon: '◈', cat: 'Неизвестное' },
    { id: 'c5', title: 'Пустая кассета', desc: 'Плёнка без названия и даты записи', icon: '📼', cat: 'Неизвестное' },
    { id: 'c6', title: 'Старая записная книжка', desc: 'Страницы с давними пометками', icon: '📓', cat: 'Воспоминания' }
  ];

  const SORT_CATEGORIES = ['Время', 'Воспоминания', 'Праздник', 'Неизвестное'];

  function startMinigame1() {
    $('#hudTask').textContent = 'Мини-игра 1/3: Архивный порядок';
    const state = {
      selectedCardId: 'c1',
      selectedCat: 'Время',
      placed: {},
      errors: 0
    };

    const tray = $('#tray');
    tray.hidden = false;
    tray.innerHTML = `
      <div class="tt">Архивный порядок (разложено: <span id="mg1Cnt">0</span> / ${SORT_CARDS.length})</div>
      <div class="tsub">Перетащи карточку в категорию или выбери карточку и категорию кнопками</div>
      <div class="sort-layout">
        <div class="sort-cats" id="sortCats"></div>
        <div>
          <div class="sort-pool" id="sortPool"></div>
          <div class="sort-actions">
            <button type="button" class="mini-btn" id="bPrevCard">← Карточка</button>
            <button type="button" class="mini-btn" id="bNextCard">Карточка →</button>
            <button type="button" class="mini-btn" id="bNextCat">След. категория</button>
            <button type="button" class="mini-btn" id="bPlaceSelected">Поместить в категорию</button>
          </div>
        </div>
      </div>
      <div class="pr" id="mg1Status">Выбери карточку и отправь её в подходящую категорию.</div>
      <div class="hint" id="mg1Hint" hidden></div>
    `;

    const catsBox = $('#sortCats');
    const poolBox = $('#sortPool');

    function tryAssign(cardId, catName, catEl) {
      const card = SORT_CARDS.find((x) => x.id === cardId);
      if (!card || state.placed[cardId]) return;

      if (card.cat === catName) {
        SFX.play('ok');
        state.placed[cardId] = catName;
        const doneCount = Object.keys(state.placed).length;
        $('#mg1Cnt').textContent = String(doneCount);
        $('#mg1Status').textContent = `Карточка «${card.title}» помещена в раздел «${catName}».`;

        const nextFree = SORT_CARDS.find((x) => !state.placed[x.id]);
        state.selectedCardId = nextFree ? nextFree.id : null;
        renderAll();

        if (doneCount === SORT_CARDS.length) {
          setTimeout(() => {
            tray.hidden = true;
            runDialogue(
              [
                { who: 'Матя', emotion: 'Радость', text: 'Готово! Теперь всё лежит на своих местах.' },
                { who: 'Губка Боб', text: 'Отлично! Ты очень быстро разобралась.' },
                { who: 'Патрик', text: 'А где категория вкусных вещей?' }
              ],
              startMinigame2
            );
          }, 550);
        }
      } else {
        SFX.play('err');
        state.errors += 1;
        if (catEl) {
          catEl.classList.add('shake');
          setTimeout(() => catEl.classList.remove('shake'), 360);
        }
        $('#mg1Status').textContent = `«${card.title}» не подходит для раздела «${catName}». Попробуй другую категорию.`;
        if (state.errors >= 2) {
          const h = $('#mg1Hint');
          h.hidden = false;
          h.textContent = `Подсказка для «${card.title}»: посмотри на смысл предмета — это относится к разделу «${card.cat}».`;
        }
      }
    }

    function renderAll() {
      catsBox.innerHTML = '';
      SORT_CATEGORIES.forEach((catName) => {
        const items = SORT_CARDS.filter((c) => state.placed[c.id] === catName);
        const catEl = document.createElement('div');
        catEl.className =
          'sort-cat' +
          (state.selectedCat === catName ? ' sel-cat' : '') +
          (items.length > 0 ? ' ok' : '');
        catEl.dataset.cat = catName;
        catEl.innerHTML = `
          <div class="cat-head"><span>${catName}</span><span>${items.length}</span></div>
          <div class="cat-items">${items.map((it) => `<span class="cat-chip">${it.icon} ${it.title}</span>`).join('')}</div>
        `;
        catEl.addEventListener('click', () => {
          state.selectedCat = catName;
          renderAll();
        });
        catsBox.appendChild(catEl);
      });

      poolBox.innerHTML = '';
      SORT_CARDS.forEach((card) => {
        if (state.placed[card.id]) return;
        const cardEl = document.createElement('div');
        cardEl.className = 'arch-card' + (state.selectedCardId === card.id ? ' sel' : '');
        cardEl.dataset.cid = card.id;
        cardEl.setAttribute('tabindex', '0');
        cardEl.innerHTML = `
          <div class="arch-card-top"><span>${card.icon}</span><span>${card.title}</span></div>
          <div class="arch-card-desc">${card.desc}</div>
        `;
        cardEl.addEventListener('click', () => {
          state.selectedCardId = card.id;
          renderAll();
        });
        bindPointerDrag(cardEl, card.id, (targetEl) => {
          const catEl = targetEl.closest('.sort-cat');
          if (catEl) tryAssign(card.id, catEl.dataset.cat, catEl);
        });
        poolBox.appendChild(cardEl);
      });
    }

    const cycleCard = (dir) => {
      const free = SORT_CARDS.filter((c) => !state.placed[c.id]);
      if (!free.length) return;
      const idx = free.findIndex((c) => c.id === state.selectedCardId);
      const safeIdx = idx === -1 ? 0 : idx;
      state.selectedCardId = free[(safeIdx + dir + free.length) % free.length].id;
      renderAll();
    };

    $('#bPrevCard').addEventListener('click', () => cycleCard(-1));
    $('#bNextCard').addEventListener('click', () => cycleCard(1));
    $('#bNextCat').addEventListener('click', () => {
      const idx = SORT_CATEGORIES.indexOf(state.selectedCat);
      state.selectedCat = SORT_CATEGORIES[(idx + 1) % SORT_CATEGORIES.length];
      renderAll();
    });
    $('#bPlaceSelected').addEventListener('click', () => {
      if (!state.selectedCardId) return;
      const targetEl = catsBox.querySelector(`.sort-cat[data-cat="${state.selectedCat}"]`);
      tryAssign(state.selectedCardId, state.selectedCat, targetEl);
    });

    renderAll();
  }

  /* ---------- МИНИ-ИГРА №2: «Восстановление терминала» ---------- */
  const NET_NODES = [
    { id: 'n1', label: 'Источник питания', role: 'source', validRots: [0, 90, 180, 270], initRot: 0, glyph: '⚡→' },
    { id: 'n2', label: 'Узел №2', role: 'relay', validRots: [0, 180], initRot: 90, glyph: '━' },
    { id: 'n3', label: 'Узел №3', role: 'relay', validRots: [90, 270], initRot: 0, glyph: '┃' },
    { id: 'n4', label: 'Узел №4', role: 'relay', validRots: [0, 180], initRot: 90, glyph: '━' },
    { id: 'n5', label: 'Узел №5', role: 'relay', validRots: [90, 270], initRot: 180, glyph: '┃' },
    { id: 'n6', label: 'Терминал №009', role: 'target', validRots: [0, 90, 180, 270], initRot: 0, glyph: '🖥' }
  ];

  function startMinigame2() {
    $('#world').style.transform = 'translateX(-50%)';
    $('#hudTask').textContent = 'Мини-игра 2/3: Восстановление терминала';
    placeCast(360, 560, 1240);

    runDialogue(
      [
        { who: 'Губка Боб', text: 'Матя, попробуй восстановить питание!' },
        { who: 'Матя', emotion: 'Уверенность', text: 'Кажется, я поняла, как это работает.' },
        { who: 'Патрик', text: 'А если просто подуть на компьютер?' },
        { who: 'Губка Боб', text: 'Нет, Патрик. Так это не работает.' }
      ],
      () => {
        const rots = {};
        NET_NODES.forEach((n) => {
          rots[n.id] = n.initRot;
        });
        let rotClicks = 0;

        const tray = $('#tray');
        tray.hidden = false;
        tray.innerHTML = `
          <div class="tt">Восстановление терминала</div>
          <div class="tsub">Поворачивай узлы так, чтобы энергия дошла от источника до терминала</div>
          <div class="net-wrap">
            <div class="net-grid" id="netGrid"></div>
            <div class="net-controls">
              <button type="button" class="mini-btn" id="bNetReset">Сбросить узлы</button>
            </div>
          </div>
          <div class="pr" id="mg2Status">Нажми на узел, чтобы повернуть его на 90°.</div>
          <div class="hint" id="mg2Hint" hidden>Подсказка: горизонтальные мосты (━) проводят сигнал при 0° и 180°, а вертикальные (┃) — при 90° и 270°.</div>
        `;

        function computePoweredSet() {
          const powered = new Set(['n1']);
          for (let i = 1; i < NET_NODES.length; i += 1) {
            const prev = NET_NODES[i - 1];
            const curr = NET_NODES[i];
            if (!powered.has(prev.id)) break;
            if (curr.role === 'target' || curr.validRots.includes(rots[curr.id] % 360)) {
              powered.add(curr.id);
            } else {
              break;
            }
          }
          return powered;
        }

        function checkComplete() {
          const powered = computePoweredSet();
          if (powered.size !== NET_NODES.length) return;
          SFX.play('ok');
          $('#world').classList.add('powered');
          $('#mg2Status').textContent = 'Цепь замкнута! Энергия прошла к терминалу №009.';
          $('#netGrid')
            .querySelectorAll('button')
            .forEach((b) => {
              b.disabled = true;
            });
          setTimeout(() => {
            tray.hidden = true;
            startMinigame3();
          }, 800);
        }

        function renderNet() {
          const powered = computePoweredSet();
          const grid = $('#netGrid');
          grid.innerHTML = '';

          NET_NODES.forEach((node) => {
            const isPow = powered.has(node.id);
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className =
              'net-node' +
              (node.role === 'source' ? ' source' : '') +
              (node.role === 'target' ? ' target' : '') +
              (isPow ? ' powered' : '');
            btn.innerHTML = `
              <div class="net-pipe" style="transform:rotate(${rots[node.id]}deg)">
                <span style="font-size:1.35rem;font-weight:900">${node.glyph}</span>
              </div>
              <span class="net-lbl">${node.label}</span>
              <span class="net-state">${isPow ? 'ПОД НАПРЯЖЕНИЕМ' : `Угол ${rots[node.id]}°`}</span>
            `;
            btn.addEventListener('click', () => {
              if (node.role === 'source' || node.role === 'target') {
                SFX.play('click');
                $('#mg2Status').textContent = `${node.label} закреплён — поверни промежуточные узлы цепи.`;
                return;
              }
              rots[node.id] = (rots[node.id] + 90) % 360;
              rotClicks += 1;
              SFX.play('click');
              if (rotClicks >= 4) $('#mg2Hint').hidden = false;
              renderNet();
              checkComplete();
            });
            grid.appendChild(btn);
          });
        }

        $('#bNetReset').addEventListener('click', () => {
          NET_NODES.forEach((n) => {
            rots[n.id] = n.initRot;
          });
          SFX.play('click');
          renderNet();
        });

        renderNet();
      }
    );
  }

  /* ---------- МИНИ-ИГРА №3: «Запись №009» ---------- */
  const CORRECT_ORDER = [
    { id: 's1', text: 'Когда Новый год исчезнет…' },
    { id: 's2', text: '…время перестанет двигаться…' },
    { id: 's3', text: '…воспоминания начнут исчезать…' },
    { id: 's4', text: '…и никто не вспомнит о празднике.' }
  ];

  function shuffleArray(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    if (copy.every((item, idx) => item.id === arr[idx].id)) {
      [copy[0], copy[1]] = [copy[1], copy[0]];
    }
    return copy;
  }

  function startMinigame3() {
    $('#hudTask').textContent = 'Мини-игра 3/3: Запись №009';
    let items = shuffleArray(CORRECT_ORDER);
    let dragSrcIndex = null;
    let tries = 0;

    const tray = $('#tray');
    tray.hidden = false;
    tray.innerHTML = `
      <div class="tt">Запись №009</div>
      <div class="tsub">Расположи четыре фрагмента сообщения в правильном порядке (перетаскиванием или кнопками ↑ / ↓)</div>
      <div class="seq-list" id="seqList"></div>
      <div class="seq-actions">
        <button type="button" class="act" id="bCheckSeq">Воспроизвести запись</button>
        <button type="button" class="mini-btn" id="bShuffleSeq">Перемешать заново</button>
      </div>
      <div class="pr" id="mg3Status">Собери последовательность от начала фразы к концу.</div>
      <div class="hint" id="mg3Hint" hidden>Подсказка: сначала исчезает праздник, затем останавливается время, следом стираются воспоминания и забывается сам праздник.</div>
    `;

    function swapItems(from, to) {
      if (to < 0 || to >= items.length || from === to) return;
      const [moved] = items.splice(from, 1);
      items.splice(to, 0, moved);
      SFX.play('click');
      renderSeq();
    }

    function renderSeq() {
      const list = $('#seqList');
      list.innerHTML = '';

      items.forEach((item, idx) => {
        const row = document.createElement('div');
        row.className = 'seq-item';
        row.dataset.idx = String(idx);
        row.innerHTML = `
          <span class="seq-text">${item.text}</span>
          <div class="seq-btns">
            <button type="button" class="seq-btn up-btn" aria-label="Поднять вверх">↑</button>
            <button type="button" class="seq-btn dn-btn" aria-label="Опустить вниз">↓</button>
          </div>
        `;

        row.querySelector('.up-btn').addEventListener('click', (e) => {
          e.stopPropagation();
          swapItems(idx, idx - 1);
        });

        row.querySelector('.dn-btn').addEventListener('click', (e) => {
          e.stopPropagation();
          swapItems(idx, idx + 1);
        });

        row.addEventListener('pointerdown', (e) => {
          if (e.target.closest('button')) return;
          if (e.pointerType === 'mouse' && e.button !== 0) return;
          dragSrcIndex = idx;
          row.setPointerCapture(e.pointerId);
        });

        row.addEventListener('pointerup', (e) => {
          if (dragSrcIndex === null) return;
          const fromIdx = dragSrcIndex;
          dragSrcIndex = null;

          row.style.visibility = 'hidden';
          const target = document.elementFromPoint(e.clientX, e.clientY);
          row.style.visibility = '';

          const targetRow = target?.closest('.seq-item');
          const toIdx = targetRow ? Number(targetRow.dataset.idx) : NaN;
          if (!Number.isNaN(toIdx)) swapItems(fromIdx, toIdx);
        });

        list.appendChild(row);
      });
    }

    $('#bShuffleSeq').addEventListener('click', () => {
      items = shuffleArray(CORRECT_ORDER);
      SFX.play('click');
      renderSeq();
    });

    $('#bCheckSeq').addEventListener('click', () => {
      const ok = items.every((it, idx) => it.id === CORRECT_ORDER[idx].id);
      if (ok) {
        SFX.play('ok');
        $('#seqList')
          .querySelectorAll('.seq-item')
          .forEach((el) => el.classList.add('ok-pulse'));
        $('#mg3Status').textContent = 'Запись №009 восстановлена. Терминал переходит в режим воспроизведения…';
        $('#bCheckSeq').disabled = true;

        setTimeout(() => {
          tray.hidden = true;
          const modal = $('#terminalModal');
          const scr = $('#termScreen');
          const linesBox = $('#termLines');
          const sym = $('#termSymbol');
          const btn = $('#bTermAction');

          modal.hidden = false;
          sym.setAttribute('opacity', '0');
          scr.classList.remove('blackout-scr');
          linesBox.innerHTML = CORRECT_ORDER.map((x) => `<div class="term-line cyan">${x.text}</div>`).join('');
          btn.hidden = true;

          setTimeout(() => {
            scr.classList.add('blackout-scr');
            linesBox.innerHTML = '';
            setTimeout(() => {
              modal.hidden = true;
              startDossier009();
            }, 700);
          }, 1600);
        }, 700);
      } else {
        SFX.play('err');
        tries += 1;
        const seqList = $('#seqList');
        seqList.classList.add('shake');
        setTimeout(() => seqList.classList.remove('shake'), 360);
        $('#mg3Status').textContent = 'Порядок фрагментов нарушен. Попробуй переставить строки ещё раз.';
        if (tries >= 2) $('#mg3Hint').hidden = false;
      }
    });

    renderSeq();
  }

  /* ---------- СЦЕНА 5: Главный сюжетный поворот — «Объект 009» ---------- */
  function startDossier009() {
    $('#hudTask').textContent = 'Объект 009';
    const modal = $('#terminalModal');
    const scr = $('#termScreen');
    const linesBox = $('#termLines');
    const sym = $('#termSymbol');
    const btn = $('#bTermAction');

    modal.hidden = false;
    scr.classList.remove('blackout-scr');
    sym.setAttribute('opacity', '0');
    btn.hidden = true;

    linesBox.innerHTML = `
      <div class="term-line">ДОСЬЕ №009</div>
      <div class="term-line cyan">СТАТУС: АКТИВЕН</div>
      <div class="term-line">ОБЪЕКТ: НОВЫЙ ГОД</div>
      <div class="term-line">МЕСТОНАХОЖДЕНИЕ: НЕИЗВЕСТНО</div>
      <div class="term-line">ПРИЧИНА ИСЧЕЗНОВЕНИЯ: ЗАСЕКРЕЧЕНО</div>
    `;

    setTimeout(() => {
      SFX.play('err');
      linesBox.innerHTML += `
        <div class="term-line alert">ОБНАРУЖЕНЫ ПОПЫТКИ ВОССТАНОВЛЕНИЯ</div>
        <div class="term-line alert">НЕИЗВЕСТНЫЕ УЧАСТНИКИ ОБНАРУЖЕНЫ</div>
        <div class="term-line alert">ДОСТУП К ЗАПИСИ ЗАПРЕЩЁН</div>
      `;
    }, 1500);

    setTimeout(() => {
      modal.hidden = true;
      runDialogue(
        [
          { who: 'Матя', emotion: 'Испуг', text: 'Подождите… Здесь действительно следят за тем, что мы делаем?' },
          { who: 'Губка Боб', text: 'Похоже, кто-то знает о каждом нашем шаге.' },
          { who: 'Патрик', text: 'А может, это просто очень умный компьютер?' }
        ],
        () => {
          modal.hidden = false;
          scr.classList.add('flicker');
          SFX.play('err');
          linesBox.innerHTML = `<div class="term-line alert">ВЫ НЕ ДОЛЖНЫ БЫЛИ НАЙТИ ЭТОТ АРХИВ</div>`;

          setTimeout(() => {
            scr.classList.add('flicker');
            linesBox.innerHTML = '';
            sym.setAttribute('opacity', '1');
            SFX.play('portal');
          }, 1450);

          setTimeout(() => {
            sym.setAttribute('opacity', '0');
            modal.hidden = true;
            startFinaleCard();
          }, 3000);
        }
      );
    }, 3100);
  }

  /* ---------- СЦЕНА 6: Финал главы и карточка «ЗАПИСЬ №010» ---------- */
  function startFinaleCard() {
    $('#hudTask').textContent = 'Запись №010';
    const cardModal = $('#cardModal');
    const goldCard = $('#goldCard');
    const btnContinue = $('#bCardContinue');

    goldCard.classList.remove('flipped');
    cardModal.hidden = false;
    SFX.play('ok');

    const toggleFlip = () => {
      goldCard.classList.toggle('flipped');
      SFX.play('click');
    };

    goldCard.onclick = toggleFlip;
    goldCard.onkeydown = (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggleFlip();
      }
    };

    btnContinue.onclick = () => {
      cardModal.hidden = true;
      runDialogue(
        [
          { who: 'Матя', emotion: 'Серьёзность', text: 'Кажется, мы нашли что-то очень важное.' },
          { who: 'Губка Боб', text: 'Да. Но теперь я ещё больше хочу узнать, кто за всем этим стоит.' },
          { who: 'Патрик', text: 'А можно сначала узнать, где здесь выход?' }
        ],
        () => {
          const modal = $('#terminalModal');
          const scr = $('#termScreen');
          const linesBox = $('#termLines');
          const sym = $('#termSymbol');
          const btn = $('#bTermAction');

          modal.hidden = false;
          scr.classList.remove('blackout-scr');
          scr.classList.add('flicker');
          sym.setAttribute('opacity', '0');
          linesBox.innerHTML = `<div class="term-line cyan">ПРОДОЛЖЕНИЕ ЗАПИСИ — ГЛАВА 10</div>`;
          btn.textContent = 'Завершить главу 9';
          btn.hidden = false;
          SFX.play('portal');

          btn.onclick = () => {
            btn.hidden = true;
            modal.hidden = true;
            Bridge.saveProgress({
              chapter: 9,
              title: 'Архив чужих миров',
              completed: true,
              nextChapter: 'Запись №010',
              timestamp: Date.now()
            });
            $('#blackout').classList.add('on');
            setTimeout(() => {
              $('#end').hidden = false;
            }, 600);
          };
        }
      );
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
    try {
      localStorage.setItem('soundEnabled', String(soundEnabled));
    } catch {}
  });

  $('#bStart').addEventListener('click', () => {
    $('#menu').hidden = true;
    renderArchiveWorld();
    startIntroArchive();
  });

  $('#bMenuBack').addEventListener('click', () => Bridge.goMenu());
  $('#bHudMenu').addEventListener('click', () => Bridge.goMenu());
  $('#bMenu').addEventListener('click', () => Bridge.goMenu());
  $('#bNext').addEventListener('click', () => Bridge.goNext());
  $('#bAgain').addEventListener('click', () => location.reload());
})();