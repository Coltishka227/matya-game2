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
      writeJSON('ch15_progress', payload);
      try {
        if (window.parent && window.parent !== window && typeof window.parent.onChapterCompleted === 'function') {
          window.parent.onChapterCompleted(15, payload);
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
          window.parent.loadChapter(16);
          return;
        }
      } catch {}
      location.href = '../chapter16/index.html';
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
          osc.frequency.setValueAtTime(210, now);
          osc.frequency.linearRampToValueAtTime(145, now + 0.2);
          gain.gain.setValueAtTime(0.06, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
          osc.start(now); osc.stop(now + 0.23);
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
    toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
  }

  function showNotification(title, body, tone = 'warn') {
    const box = $('#winNotify');
    box.className = tone;
    $('#wnTitle').textContent = title;
    $('#wnBody').textContent = body;
    box.hidden = false;
  }
  $('#bWnClose').addEventListener('click', () => { $('#winNotify').hidden = true; });

  /* ---------- Состояние прохождения главы 15 ---------- */
  const state = {
    step: 1, // 1: рабочий стол, 2: проводник, 3: параметры, 4: BSOD, 5: SYSTEM CORE, 6: финал
    inspected: {},
    explorerDone: false,
    settingsDone: false,
    bsodDone: false,
    coreDone: false,
    windowHistory: []
  };

  /* ---------- Эмоции и диалоги Мати ---------- */
  const MATYA_EMOTIONS = {
    'Удивление': { brows: 'M-33 -274Q-20 -282 -9 -274|M9 -274Q20 -282 33 -274', mouth: 'M-10 -217A10 12 0 1 0 10 -217A10 12 0 1 0 -10 -217' },
    'Любопытство': { brows: 'M-33 -272Q-20 -279 -9 -271|M9 -276Q20 -285 33 -276', mouth: 'M-15 -218Q0 -208 15 -218' },
    'Уверенность': { brows: 'M-33 -270L-9 -264|M9 -264L33 -270', mouth: 'M-18 -219Q2 -207 20 -221' },
    'Тревога': { brows: 'M-33 -264Q-20 -272 -9 -268|M9 -268Q20 -272 33 -264', mouth: 'M-14 -214Q0 -222 14 -214' }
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

  /* ---------- Управление окнами Windows 11 ---------- */
  function openWinWindow({ icon, title, dark = false, canBack = false, render }) {
    $('#startMenu').hidden = true;
    $('#ctxMenu').hidden = true;
    const card = $('#winCard');
    card.classList.toggle('dark-term', dark);
    $('#winTicon').textContent = icon;
    $('#winTitle').textContent = title;
    $('#bWinBack').hidden = !canBack;
    const body = $('#winBody');
    body.innerHTML = '';
    render(body);
    $('#winWindow').hidden = false;
    SFX.play('click');
  }

  function closeWinWindow() {
    $('#winWindow').hidden = true;
    state.windowHistory = [];
    SFX.play('click');
  }

  $('#bWinClose').addEventListener('click', closeWinWindow);
  $('#bWinBack').addEventListener('click', () => {
    const prev = state.windowHistory.pop();
    if (typeof prev === 'function') prev();
    else closeWinWindow();
  });

  /* ---------- СЦЕНА 1: Попадание в Windows ---------- */
  function startScene1BootAndDesktop() {
    const boot = $('#bootScreen');
    boot.classList.remove('fade-out');
    boot.hidden = false;
    SFX.play('ok');

    const bootDelay = animEnabled ? 2100 : 400;
    setTimeout(() => {
      boot.classList.add('fade-out');
      setTimeout(() => {
        boot.hidden = true;
        enterDesktopScene();
      }, animEnabled ? 700 : 50);
    }, bootDelay);
  }

  function enterDesktopScene() {
    $('#world').style.transform = 'translateX(0%)';
    $('#world').style.visibility = 'visible';
    $('#cast').style.visibility = 'visible';
    $('#hud').hidden = false;
    $('#desktopIcons').hidden = false;
    $('#taskbar').hidden = false;
    $('#hudTask').textContent = 'Задание 1/5: Незнакомый рабочий стол';
    $('#smStatus').textContent = 'Статус: SYSTEM STATUS: UNSTABLE';

    runDialogue([
      { who: 'Матя', emotion: 'Удивление', text: 'Эм... Где я вообще оказалась?' },
      { who: 'Неизвестный голос', text: 'Добро пожаловать. Ты находишься внутри операционной системы.' },
      { who: 'Матя', emotion: 'Удивление', text: 'Подождите... ВНУТРИ WINDOWS?!' },
      { who: 'Неизвестный голос', text: 'Именно. Но с этой системой что-то не так.' }
    ], () => {
      showNotification('SYSTEM STATUS: UNSTABLE', 'Некоторые компоненты системы работают неправильно', 'warn');
      SFX.play('err');
      runDialogue([
        { who: 'Матя', emotion: 'Тревога', text: 'И как мне отсюда выбраться?' },
        { who: 'Неизвестный голос', text: 'Сначала придётся восстановить систему.' },
        {
          who: 'Матя',
          emotion: 'Любопытство',
          text: 'Хорошо. Начну с осмотра значков на этом огромном рабочем столе — нужно проверить три основных компонента системы.',
          choices: [
            {
              label: '«Осмотреть значки рабочего стола»',
              reply: { who: 'Матя', emotion: 'Уверенность', text: 'Нажму на «Этот компьютер», «Корзину» и «Проводник».' }
            },
            {
              label: '«Сначала заглянуть в меню „Пуск“»',
              reply: { who: 'Матя', emotion: 'Любопытство', text: 'Отличная идея — можно нажимать и на значки, и на меню «Пуск».' }
            }
          ]
        }
      ]);
    });
  }

  /* ---------- ЗАДАНИЕ №1: Незнакомый рабочий стол ---------- */
  const DESKTOP_INFO = {
    thispc: {
      icon: '🖥️',
      title: 'Этот компьютер',
      valid: true,
      desc: 'Этот компьютер — здесь хранятся диски и устройства.',
      extra: 'Системный том (C:) доступен, но часть служебных файлов перемещена из системной папки.'
    },
    recycle: {
      icon: '🗑️',
      title: 'Корзина',
      valid: true,
      desc: 'Корзина — здесь находятся удалённые файлы.',
      extra: 'Внутри видны следы недавнего системного сбоя, но основные данные ещё можно спасти.'
    },
    explorer: {
      icon: '📁',
      title: 'Проводник',
      valid: true,
      desc: 'Проводник — позволяет просматривать файлы и папки.',
      extra: 'Через Проводник можно найти потерянные системные файлы и вернуть их на место.'
    },
    settings: {
      icon: '⚙️',
      title: 'Параметры',
      valid: false,
      desc: 'Параметры Windows — центр настройки языка, экрана и системного времени.',
      extra: 'Сейчас здесь сбиты три параметра. Матя займётся ими сразу после Проводника!'
    },
    unknown: {
      icon: '❓',
      title: 'Неизвестный файл (SYS_TRACE.DAT)',
      valid: false,
      desc: 'Повреждённый фрагмент журнала загрузки.',
      extra: 'Файл зашифрован. Сначала изучи три стандартных значка: «Этот компьютер», «Корзина» и «Проводник».'
    }
  };

  function handleDesktopObject(appId) {
    if (appId === 'core') {
      if (state.step < 5 && !state.coreDone) {
        toast('Ядро системы откроется после устранения критической ошибки.');
        return;
      }
      openSystemCoreWindow();
      return;
    }

    if (appId === 'explorer' && state.step === 2 && !state.explorerDone) {
      openExplorerWindow();
      return;
    }
    if (appId === 'settings' && state.step === 3 && !state.settingsDone) {
      openSettingsWindow();
      return;
    }

    const info = DESKTOP_INFO[appId];
    if (!info) return;

    openWinWindow({
      icon: info.icon,
      title: info.title,
      render: (body) => {
        const countBefore = Object.keys(state.inspected).length;
        let statusLine = '';
        if (info.valid) {
          state.inspected[appId] = true;
          const iconEl = document.querySelector(`.d-icon[data-app="${appId}"]`);
          if (iconEl) iconEl.classList.add('done');
          const countNow = Object.keys(state.inspected).length;
          statusLine = `Изучено объектов рабочего стола: ${countNow} из 3.`;
          if (countNow > countBefore) SFX.play('ok');
        } else {
          statusLine = 'Это вспомогательный объект. Для первого задания нужно изучить: «Этот компьютер», «Корзина» и «Проводник».';
        }

        body.innerHTML = `
          <div class="set-card">
            <div class="set-head"><span>${info.icon} ${info.title}</span></div>
            <p style="margin:0;font-weight:800;font-size:.98rem">${info.desc}</p>
            <p style="margin:0;font-size:.88rem;color:#3b5d8f">${info.extra}</p>
          </div>
          <div style="font-weight:900;color:#14489e">${statusLine}</div>
          <div class="sw-actions">
            <button type="button" class="act" id="bInfoOk">Понятно</button>
          </div>
        `;

        $('#bInfoOk').addEventListener('click', () => {
          closeWinWindow();
          if (state.step === 1 && Object.keys(state.inspected).length >= 3) {
            completeTask1Desktop();
          }
        });
      }
    });
  }

  function completeTask1Desktop() {
    state.step = 2;
    $('#hudTask').textContent = 'Задание 2/5: Потерянные файлы (Проводник)';
    showNotification('ПЕРВАЯ ОБЛАСТЬ ИЗУЧЕНА', 'Рабочий стол обследован. Открой Проводник для поиска потерянных файлов.', 'ok');
    SFX.play('ok');

    runDialogue([
      { who: 'Матя', emotion: 'Уверенность', text: 'Кажется, я начинаю понимать, как здесь всё устроено.' },
      { who: 'Матя', emotion: 'Любопытство', text: 'Теперь открою «Проводник» — нужно найти три потерянных файла и вернуть их в папку «Система».' }
    ], () => {
      openExplorerWindow();
    });
  }

  /* ---------- ЗАДАНИЕ №2: Потерянные файлы (Проводник Windows) ---------- */
  function openExplorerWindow() {
    const folders = {
      docs: {
        name: 'Документы',
        files: [
          { id: 'f_note', name: 'Заметка_пользователя.txt', lost: false, desc: 'Обычный текстовый файл' },
          { id: 'lost_boot', name: 'boot_map.sys', lost: true, desc: 'Потерянный системный файл загрузки' }
        ]
      },
      downloads: {
        name: 'Загрузки',
        files: [
          { id: 'f_arch', name: 'theme_pack.zip', lost: false, desc: 'Пакет оформления' },
          { id: 'lost_kernel', name: 'win_bridge.dll', lost: true, desc: 'Потерянная библиотека ядра' }
        ]
      },
      pictures: {
        name: 'Изображения',
        files: [
          { id: 'f_wall', name: 'Bloom_Blue.png', lost: false, desc: 'Обои рабочего стола Windows 11' }
        ]
      },
      music: {
        name: 'Музыка',
        files: [
          { id: 'f_snd', name: 'startup_chime.wav', lost: false, desc: 'Системный звук запуска' },
          { id: 'lost_reg', name: 'registry_core.dat', lost: true, desc: 'Потерянный файл конфигурации' }
        ]
      },
      system: {
        name: 'Система',
        files: []
      }
    };

    const movedIds = new Set();
    let currentFolder = 'docs';
    let selectedLostId = null;

    openWinWindow({
      icon: '📁',
      title: 'Проводник Windows',
      render: (body) => {
        function renderExplorer() {
          const allLost = ['lost_boot', 'lost_kernel', 'lost_reg'];
          const restoredCount = movedIds.size;

          body.innerHTML = `
            <div style="font-weight:800;font-size:.9rem">
              Найди <b>3 потерянных системных файла</b> в папках и перемести их в папку <b>«Система»</b> (перетаскиванием или кнопкой «Переместить»).
            </div>
            <div class="exp-layout">
              <div class="exp-sidebar" id="expSidebar"></div>
              <div class="exp-main" id="expMain"></div>
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
              <span style="font-weight:900;color:#14489e">Восстановлено файлов: ${restoredCount} из 3</span>
              <div class="sw-actions" style="margin:0">
                <button type="button" class="mini-btn alt" id="bExpHint">Подсказка</button>
                <button type="button" class="mini-btn alt" id="bExpReset">Сбросить</button>
              </div>
            </div>
          `;

          const sidebar = $('#expSidebar');
          Object.entries(folders).forEach(([key, fObj]) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'exp-folder' + (currentFolder === key ? ' active' : '') + (key === 'system' ? ' sys' : '');
            const badge = key === 'system' ? `${restoredCount}/3` : '';
            btn.innerHTML = `<span>${key === 'system' ? '🛡️' : '📂'} ${fObj.name}</span><span>${badge}</span>`;

            // Поддержка перетаскивания файла на папку «Система»
            if (key === 'system') {
              btn.addEventListener('dragover', (e) => e.preventDefault());
              btn.addEventListener('drop', (e) => {
                e.preventDefault();
                const fid = e.dataTransfer?.getData('text/plain') || selectedLostId;
                if (fid) moveLostFile(fid);
              });
            }

            btn.addEventListener('click', () => {
              if (key === 'system' && selectedLostId) {
                moveLostFile(selectedLostId);
                return;
              }
              currentFolder = key;
              SFX.play('click');
              renderExplorer();
            });
            sidebar.appendChild(btn);
          });

          const main = $('#expMain');
          const curObj = folders[currentFolder];
          main.innerHTML = `<div class="exp-path">Этот компьютер &gt; Локальный диск (C:) &gt; ${curObj.name}</div>`;

          if (currentFolder === 'system') {
            if (movedIds.size === 0) {
              main.innerHTML += `<div style="color:#4a6b99;font-weight:700">Папка «Система» пока пуста. Выбери потерянный файл в другой папке и нажми «Переместить».</div>`;
            } else {
              allLost.filter((id) => movedIds.has(id)).forEach((id) => {
                const orig = Object.values(folders).flatMap((x) => x.files).find((f) => f.id === id);
                main.innerHTML += `
                  <div class="file-row restored">
                    <div>
                      <div class="file-name">✅ ${orig.name}</div>
                      <div class="file-meta">Восстановлен в системный каталог</div>
                    </div>
                  </div>
                `;
              });
            }
          } else {
            curObj.files.forEach((f) => {
              if (f.lost && movedIds.has(f.id)) return;
              const row = document.createElement('div');
              row.className = 'file-row' + (f.lost ? ' lost' : '');
              if (f.lost) {
                row.draggable = true;
                row.addEventListener('dragstart', (e) => {
                  selectedLostId = f.id;
                  e.dataTransfer?.setData('text/plain', f.id);
                });
              }

              row.innerHTML = `
                <div>
                  <div class="file-name">${f.lost ? '⚠️' : '📄'} ${f.name}</div>
                  <div class="file-meta">${f.desc}</div>
                </div>
              `;

              if (f.lost) {
                const actBtn = document.createElement('button');
                actBtn.type = 'button';
                actBtn.className = 'mini-btn';
                actBtn.textContent = selectedLostId === f.id ? 'Выбран → Нажми «Система»' : 'Переместить в «Система»';
                actBtn.addEventListener('click', () => {
                  moveLostFile(f.id);
                });
                row.appendChild(actBtn);
              }
              main.appendChild(row);
            });
          }

          $('#bExpHint').addEventListener('click', () => {
            const missingFolder = ['docs', 'downloads', 'music'].find((k) =>
              folders[k].files.some((f) => f.lost && !movedIds.has(f.id))
            );
            if (missingFolder) {
              currentFolder = missingFolder;
              renderExplorer();
              toast(`Подсказка: в папке «${folders[missingFolder].name}» есть потерянный системный файл!`);
            }
          });

          $('#bExpReset').addEventListener('click', () => {
            movedIds.clear();
            selectedLostId = null;
            currentFolder = 'docs';
            SFX.play('click');
            renderExplorer();
          });
        }

        function moveLostFile(fid) {
          if (movedIds.has(fid)) return;
          movedIds.add(fid);
          selectedLostId = null;
          SFX.play('ok');
          renderExplorer();

          if (movedIds.size >= 3) {
            currentFolder = 'system';
            renderExplorer();
            setTimeout(() => {
              closeWinWindow();
              completeTask2Explorer();
            }, 900);
          }
        }

        renderExplorer();
      }
    });
  }

  function completeTask2Explorer() {
    state.explorerDone = true;
    state.step = 3;
    $('#hudTask').textContent = 'Задание 3/5: Системные настройки (Параметры)';
    showNotification('ФАЙЛЫ ВОССТАНОВЛЕНЫ', 'Все три потерянных файла возвращены в папку «Система».', 'ok');
    SFX.play('ok');

    runDialogue([
      { who: 'Матя', emotion: 'Уверенность', text: 'Хорошо. Кажется, система понемногу приходит в себя.' },
      { who: 'Матя', emotion: 'Любопытство', text: 'Теперь нужно открыть «Параметры» и исправить три сбитые настройки: язык, разрешение экрана и время.' }
    ], () => {
      openSettingsWindow();
    });
  }

  /* ---------- ЗАДАНИЕ №3: Системные настройки (Параметры Windows) ---------- */
  function openSettingsWindow() {
    let lang = 'ERR_404_CODE';
    let res = '320 × 200 (Искажено)';
    let hour = 3;
    let minute = 47;

    openWinWindow({
      icon: '⚙️',
      title: 'Параметры Windows',
      render: (body) => {
        function renderSettings() {
          const langOk = lang === 'Русский (Россия)';
          const resOk = res === '1920 × 1080 (Рекомендуется)';
          const timeOk = hour === 12 && minute === 0;
          const totalOk = (langOk ? 1 : 0) + (resOk ? 1 : 0) + (timeOk ? 1 : 0);

          body.innerHTML = `
            <div style="font-weight:800;font-size:.9rem">
              Исправь три нарушенные игровые настройки Windows: <b>язык интерфейса</b>, <b>разрешение экрана</b> и <b>системное время (12:00)</b>.
            </div>

            <div class="set-card ${langOk ? 'fixed' : ''}">
              <div class="set-head">
                <span>1. Язык интерфейса</span>
                <span>${langOk ? '✅ Исправлено' : '⚠️ Сбой кодировки'}</span>
              </div>
              <div class="set-opts" id="langOpts"></div>
            </div>

            <div class="set-card ${resOk ? 'fixed' : ''}">
              <div class="set-head">
                <span>2. Разрешение экрана</span>
                <span>${resOk ? '✅ Исправлено' : '⚠️ Неверный масштаб'}</span>
              </div>
              <div class="set-opts" id="resOpts"></div>
            </div>

            <div class="set-card ${timeOk ? 'fixed' : ''}">
              <div class="set-head">
                <span>3. Системное время (установи 12:00)</span>
                <span>${timeOk ? '✅ Синхронизировано' : '⚠️ Часы сбиты'}</span>
              </div>
              <div class="clock-controls">
                <span class="clock-face">${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}</span>
                <button type="button" class="mini-btn alt" id="bHourPlus">+1 час</button>
                <button type="button" class="mini-btn alt" id="bMinZero">Сбросить минуты (:00)</button>
                <button type="button" class="mini-btn" id="bSync12">Установить 12:00</button>
              </div>
            </div>

            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
              <span style="font-weight:900;color:#14489e">Восстановлено параметров: ${totalOk} из 3</span>
              <div class="sw-actions" style="margin:0">
                <button type="button" class="mini-btn alt" id="bSetHint">Подсказка</button>
                <button type="button" class="mini-btn alt" id="bSetReset">Сбросить</button>
              </div>
            </div>
          `;

          ['ERR_404_CODE', 'Русский (Россия)', '???_UNKNOWN'].forEach((item) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'opt-chip' + (lang === item ? ' sel' : '');
            b.textContent = item;
            b.addEventListener('click', () => {
              lang = item;
              SFX.play(item === 'Русский (Россия)' ? 'ok' : 'click');
              checkAllSettings();
            });
            $('#langOpts').appendChild(b);
          });

          ['320 × 200 (Искажено)', '800 × 600 (Сжато)', '1920 × 1080 (Рекомендуется)'].forEach((item) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'opt-chip' + (res === item ? ' sel' : '');
            b.textContent = item;
            b.addEventListener('click', () => {
              res = item;
              SFX.play(item === '1920 × 1080 (Рекомендуется)' ? 'ok' : 'click');
              checkAllSettings();
            });
            $('#resOpts').appendChild(b);
          });

          $('#bHourPlus').addEventListener('click', () => {
            hour = (hour + 1) % 24;
            SFX.play('click');
            checkAllSettings();
          });
          $('#bMinZero').addEventListener('click', () => {
            minute = 0;
            SFX.play('click');
            checkAllSettings();
          });
          $('#bSync12').addEventListener('click', () => {
            hour = 12;
            minute = 0;
            SFX.play('ok');
            checkAllSettings();
          });

          $('#bSetHint').addEventListener('click', () => {
            toast('Подсказка: выбери «Русский (Россия)», «1920 × 1080» и установи часы на 12:00.');
          });
          $('#bSetReset').addEventListener('click', () => {
            lang = 'ERR_404_CODE';
            res = '320 × 200 (Искажено)';
            hour = 3;
            minute = 47;
            SFX.play('click');
            renderSettings();
          });
        }

        function checkAllSettings() {
          renderSettings();
          if (lang === 'Русский (Россия)' && res === '1920 × 1080 (Рекомендуется)' && hour === 12 && minute === 0) {
            $('#tbClock').textContent = '12:00';
            setTimeout(() => {
              closeWinWindow();
              completeTask3Settings();
            }, 850);
          }
        }

        renderSettings();
      }
    });
  }

  function completeTask3Settings() {
    state.settingsDone = true;
    state.step = 4;
    showNotification('СИСТЕМНЫЕ ПАРАМЕТРЫ ВОССТАНОВЛЕНЫ', 'Язык, разрешение экрана и системные часы приведены в норму.', 'ok');
    SFX.play('ok');

    runDialogue([
      { who: 'Матя', emotion: 'Уверенность', text: 'Неплохо! Я уже почти чувствую себя компьютерным специалистом.' }
    ], () => {
      triggerTask4BlueScreen();
    });
  }

  /* ---------- ЗАДАНИЕ №4: Синий экран и среда восстановления ---------- */
  function triggerTask4BlueScreen() {
    $('#hudTask').textContent = 'Задание 4/5: Синий экран (Восстановление)';
    if (animEnabled) {
      document.body.classList.add('flash-bsod');
      setTimeout(() => document.body.classList.remove('flash-bsod'), 1150);
    }
    SFX.play('err');
    $('#world').style.transform = 'translateX(-50%)';
    $('#desktopIcons').hidden = true;
    showNotification('CRITICAL_PROCESS_DIED', ':( На вашем компьютере возникла проблема.', 'warn');

    runDialogue([
      { who: 'Матя', emotion: 'Тревога', text: 'ОЙ! Что произошло?!' },
      { who: 'Неизвестный голос', text: 'Обнаружена критическая ошибка. Необходимо восстановить повреждённые компоненты.' }
    ], () => {
      startRecoveryMiniGame();
    });
  }

  function startRecoveryMiniGame() {
    const pairs = [
      { id: 'c1', comp: '1. Загрузчик', fix: 'Реконструкция сектора запуска' },
      { id: 'c2', comp: '2. Системные файлы', fix: 'Проверка целостности модулей' },
      { id: 'c3', comp: '3. Конфигурация', fix: 'Откат повреждённых параметров' }
    ];
    const fixOrder = ['c2', 'c3', 'c1'];
    let selComp = 'c1';
    let selFix = null;
    const matched = {};
    let verifying = false;

    const tray = $('#tray');
    tray.hidden = false;

    function renderRecovery() {
      const doneCount = Object.keys(matched).length;
      tray.innerHTML = `
        <div class="tt">Среда восстановления Windows — Критическая ошибка</div>
        <div class="tsub">Сопоставь каждый повреждённый компонент слева с подходящим способом восстановления справа</div>
        <div class="rec-grid" id="recGrid">
          <div class="rec-col" id="recComps"></div>
          <div class="rec-col" id="recFixes"></div>
        </div>
        <div class="prog-bar"><div class="prog-fill" id="recProgFill" style="width:${doneCount === 3 ? 25 : 0}%"></div></div>
        <div class="sw-actions">
          <button type="button" class="act green" id="bRunCheck" ${doneCount < 3 || verifying ? 'disabled' : ''}>Запустить проверку системы</button>
          <button type="button" class="mini-btn" id="bRecHint">Подсказка</button>
          <button type="button" class="mini-btn" id="bRecReset">Сброс</button>
        </div>
        <div class="pr" id="recStatus">${doneCount < 3 ? `Сопоставлено компонентов: ${doneCount} из 3.` : 'Все компоненты сопоставлены! Нажми «Запустить проверку системы».'}</div>
      `;

      pairs.forEach((p) => {
        const isDone = Boolean(matched[p.id]);
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'rec-btn' + (!isDone && selComp === p.id ? ' sel' : '') + (isDone ? ' done' : '');
        b.disabled = isDone || verifying;
        b.textContent = isDone ? `${p.comp} ✓` : p.comp;
        b.addEventListener('click', () => {
          selComp = p.id;
          SFX.play('click');
          tryPair();
          renderRecovery();
        });
        $('#recComps').appendChild(b);
      });

      fixOrder.forEach((fid) => {
        const p = pairs.find((x) => x.id === fid);
        const isDone = Boolean(matched[p.id]);
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'rec-btn' + (!isDone && selFix === p.id ? ' sel' : '') + (isDone ? ' done' : '');
        b.disabled = isDone || verifying;
        b.textContent = isDone ? `${p.fix} ✓` : p.fix;
        b.addEventListener('click', () => {
          selFix = p.id;
          SFX.play('click');
          tryPair();
          renderRecovery();
        });
        $('#recFixes').appendChild(b);
      });

      $('#bRecHint').addEventListener('click', () => {
        const next = pairs.find((x) => !matched[x.id]);
        if (next) toast(`Подсказка: «${next.comp}» → «${next.fix}».`);
      });

      $('#bRecReset').addEventListener('click', () => {
        if (verifying) return;
        Object.keys(matched).forEach((k) => delete matched[k]);
        selComp = 'c1';
        selFix = null;
        SFX.play('click');
        renderRecovery();
      });

      $('#bRunCheck').addEventListener('click', () => {
        if (doneCount < 3 || verifying) return;
        verifying = true;
        $('#bRunCheck').disabled = true;
        const stages = [
          { pct: 45, text: 'Этап 1/3: Реконструкция сектора запуска…' },
          { pct: 75, text: 'Этап 2/3: Проверка целостности системных модулей…' },
          { pct: 100, text: 'Этап 3/3: Применение безопасной конфигурации…' }
        ];

        stages.forEach((st, idx) => {
          setTimeout(() => {
            const fill = $('#recProgFill');
            const stat = $('#recStatus');
            if (fill) fill.style.width = `${st.pct}%`;
            if (stat) stat.textContent = st.text;
            SFX.play('click');
          }, idx * 750);
        });

        setTimeout(() => {
          SFX.play('ok');
          const stat = $('#recStatus');
          if (stat) stat.textContent = 'КРИТИЧЕСКАЯ ОШИБКА УСТРАНЕНА. Возвращаемся на рабочий стол…';
        }, stages.length * 750 + 200);

        setTimeout(() => {
          tray.hidden = true;
          completeTask4BlueScreen();
        }, stages.length * 750 + 1300);
      });
    }

    function tryPair() {
      if (!selComp || !selFix) return;
      if (selComp === selFix) {
        matched[selComp] = true;
        SFX.play('ok');
        const next = pairs.find((x) => !matched[x.id]);
        selComp = next ? next.id : null;
        selFix = null;
      } else {
        SFX.play('err');
        $('#recGrid').classList.add('shake');
        setTimeout(() => $('#recGrid').classList.remove('shake'), 350);
        toast('Этот способ восстановления относится к другому компоненту.');
        selFix = null;
      }
    }

    renderRecovery();
  }

  function completeTask4BlueScreen() {
    state.bsodDone = true;
    state.step = 5;
    $('#world').style.transform = 'translateX(0%)';
    $('#desktopIcons').hidden = false;
    $('#iconCore').hidden = false;
    $('#tbCoreBtn').hidden = false;
    $('#hudTask').textContent = 'Задание 5/5: Секрет системного ядра';
    showNotification('КРИТИЧЕСКАЯ ОШИБКА УСТРАНЕНА', 'На рабочем столе появился неизвестный значок терминала SYSTEM CORE.', 'ok');
    SFX.play('ok');

    runDialogue([
      { who: 'Матя', emotion: 'Уверенность', text: 'Фух... Я уже подумала, что всё сломалось окончательно.' },
      { who: 'Неизвестный голос', text: 'КРИТИЧЕСКАЯ ОШИБКА УСТРАНЕНА.' },
      { who: 'Матя', emotion: 'Любопытство', text: 'Смотрите! На рабочем столе появился новый значок терминала — SYSTEM CORE. Открою его!' }
    ], () => {
      openSystemCoreWindow();
    });
  }

  /* ---------- ЗАДАНИЕ №5: Секрет системного ядра (SYSTEM CORE) ---------- */
  function openSystemCoreWindow() {
    const commands = [
      { id: 0, code: 'INIT_CORE_DIAGNOSTIC' },
      { id: 1, code: 'SCAN_MEMORY_TRACE' },
      { id: 2, code: 'VERIFY_USER_SIGNATURE' },
      { id: 3, code: 'LOCATE_BOOT_DEVICE' }
    ];
    const shuffled = [2, 0, 3, 1];
    let chosen = [];

    openWinWindow({
      icon: '⬛',
      title: 'SYSTEM CORE',
      dark: true,
      render: (body) => {
        function renderCore() {
          body.innerHTML = `
            <div class="term-box">
              <div>&gt; SYSTEM CORE ARCHIVE // ДОСТУП К ЖУРНАЛУ ПЕРЕМЕЩЕНИЯ</div>
              <div>&gt; Введите 4 безопасные диагностические команды в правильном порядке:</div>
              <div>&gt; 1) Инициализация ядра → 2) Сканирование памяти → 3) Проверка пользователя → 4) Поиск загрузочного устройства</div>
            </div>

            <div style="font-weight:800;font-size:.86rem;color:#9beeff">Выбранная последовательность (${chosen.length}/4):</div>
            <div class="cmd-slots" id="cmdSlots"></div>

            <div style="font-weight:800;font-size:.86rem;color:#cfe8ff">Доступные команды (нажимай по порядку):</div>
            <div class="cmd-pool" id="cmdPool"></div>

            <div class="term-box" id="coreOut" hidden></div>

            <div class="sw-actions">
              <button type="button" class="mini-btn" id="bCoreHint">Подсказка</button>
              <button type="button" class="mini-btn alt" id="bCoreReset">Очистить ввод</button>
            </div>
          `;

          const slots = $('#cmdSlots');
          if (chosen.length === 0) {
            slots.innerHTML = `<span style="color:#89b4fa;font-size:.84rem">[ Ожидание выбора первой команды… ]</span>`;
          } else {
            chosen.forEach((cid, idx) => {
              const cmd = commands[cid];
              const sBtn = document.createElement('button');
              sBtn.type = 'button';
              sBtn.className = 'cmd-slot';
              sBtn.textContent = `${idx + 1}. ${cmd.code} ✕`;
              sBtn.addEventListener('click', () => {
                chosen.splice(idx, 1);
                SFX.play('click');
                renderCore();
              });
              slots.appendChild(sBtn);
            });
          }

          const pool = $('#cmdPool');
          shuffled.forEach((cid) => {
            const cmd = commands[cid];
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'cmd-chip';
            btn.disabled = chosen.includes(cid);
            btn.textContent = cmd.code;
            btn.addEventListener('click', () => {
              if (chosen.includes(cid)) return;
              chosen.push(cid);
              SFX.play('click');
              if (chosen.length === 4) {
                checkCoreSequence();
              } else {
                renderCore();
              }
            });
            pool.appendChild(btn);
          });

          $('#bCoreHint').addEventListener('click', () => {
            const nextId = chosen.length;
            if (nextId < 4) {
              toast(`Подсказка: следующей должна идти команда «${commands[nextId].code}».`);
            }
          });

          $('#bCoreReset').addEventListener('click', () => {
            chosen = [];
            SFX.play('click');
            renderCore();
          });
        }

        function checkCoreSequence() {
          const isCorrect = chosen.every((v, idx) => v === idx);
          renderCore();
          const out = $('#coreOut');
          out.hidden = false;

          if (isCorrect) {
            SFX.play('ok');
            out.innerHTML = `
              <div style="color:#63e6be;font-weight:900">SYSTEM RESTORED: PARTIALLY</div>
              <div style="color:#ffd166;font-weight:900">USER DETECTED: MATYA</div>
              <div style="color:#7ce8ff;font-weight:900">NEXT LOCATION: BOOT DEVICE</div>
            `;
            setTimeout(() => {
              closeWinWindow();
              completeTask5SystemCore();
            }, 1700);
          } else {
            SFX.play('err');
            out.innerHTML = `<div style="color:#ff8fa3">ОШИБКА ПОСЛЕДОВАТЕЛЬНОСТИ: неверный порядок команд. Нажми «Очистить ввод» и попробуй снова.</div>`;
          }
        }

        renderCore();
      }
    });
  }

  function completeTask5SystemCore() {
    state.coreDone = true;
    state.step = 6;

    runDialogue([
      { who: 'Матя', emotion: 'Удивление', text: 'Стоп... Здесь написано моё имя?' },
      { who: 'Неизвестный голос', text: 'Твоё появление здесь не было случайностью.' },
      { who: 'Матя', emotion: 'Любопытство', text: 'Кто вообще меня сюда привёл?' },
      { who: 'Неизвестный голос', text: 'Ответ находится за пределами этой системы.' }
    ], () => {
      startChapter15Finale();
    });
  }

  /* ---------- 9. ФИНАЛ ГЛАВЫ 15 ---------- */
  function startChapter15Finale() {
    $('#hudTask').textContent = 'Финал: Система частично восстановлена';
    const badge = $('#tbSysBadge');
    badge.className = 'tb-badge ok';
    badge.textContent = '✅ PARTIALLY RESTORED';
    $('#smStatus').textContent = 'Статус: СИСТЕМА ЧАСТИЧНО ВОССТАНОВЛЕНА';

    showNotification('СИСТЕМА ЧАСТИЧНО ВОССТАНОВЛЕНА', 'Основные модули работают стабильно.', 'ok');
    SFX.play('ok');

    setTimeout(() => {
      showNotification('ТРЕБУЕТСЯ ЗАГРУЗОЧНЫЙ НОСИТЕЛЬ', 'ДЛЯ ПОЛНОГО ВОССТАНОВЛЕНИЯ НЕОБХОДИМ ЗАГРУЗОЧНЫЙ НОСИТЕЛЬ.', 'warn');
      SFX.play('click');

      runDialogue([
        { who: 'Матя', emotion: 'Любопытство', text: 'Загрузочный носитель? Значит, мне понадобится флешка...' }
      ], () => {
        showGoldCard015();
      });
    }, 1150);
  }

  function showGoldCard015() {
    const cardModal = $('#cardModal');
    const goldCard = $('#goldCard');
    const btn = $('#bCardDone');

    goldCard.classList.remove('flipped');
    cardModal.hidden = false;
    SFX.play('ok');

    goldCard.onclick = () => {
      goldCard.classList.toggle('flipped');
      SFX.play('click');
    };

    btn.onclick = () => {
      cardModal.hidden = true;
      runDialogue([
        { who: 'Матя', emotion: 'Уверенность', text: 'Ладно. Похоже, впереди ещё много работы.' }
      ], () => {
        Bridge.saveProgress({
          chapter: 15,
          title: 'Добро пожаловать в Windows',
          arc: 'Арка 2: Операция «Новая система»',
          completed: true,
          record: '015',
          nextChapter: 16,
          nextChapterTitle: 'Флешка спасения',
          timestamp: Date.now()
        });

        $('#blackout').classList.add('on');
        setTimeout(() => {
          $('#hud').hidden = true;
          $('#taskbar').hidden = true;
          $('#desktopIcons').hidden = true;
          $('#winNotify').hidden = true;
          $('#blackout').classList.remove('on');
          $('#end').hidden = false;
        }, 900);
      });
    };
  }

  /* ---------- Панель задач, меню «Пуск» и контекстное меню ---------- */
  $('#bStartWin').addEventListener('click', (e) => {
    e.stopPropagation();
    $('#ctxMenu').hidden = true;
    $('#startMenu').hidden = !$('#startMenu').hidden;
    SFX.play('click');
  });

  $('#startMenu').addEventListener('click', (e) => {
    const item = e.target.closest('[data-sm]');
    if (!item) return;
    $('#startMenu').hidden = true;
    const act = item.dataset.sm;
    if (act === 'menu') Bridge.goMenu();
    else if (act === 'hint') showCurrentHint();
    else handleDesktopObject(act);
  });

  $('#taskbar').addEventListener('click', (e) => {
    const tb = e.target.closest('[data-tb]');
    if (!tb) return;
    handleDesktopObject(tb.dataset.tb);
  });

  $('#desktopIcons').addEventListener('click', (e) => {
    const icon = e.target.closest('[data-app]');
    if (!icon) return;
    handleDesktopObject(icon.dataset.app);
  });

  function showCurrentHint() {
    if (state.step === 1) {
      toast('Задание 1: нажми на «Этот компьютер», «Корзина» и «Проводник».');
    } else if (state.step === 2) {
      toast('Задание 2: открой «Проводник» и перенеси 3 потерянных файла в папку «Система».');
    } else if (state.step === 3) {
      toast('Задание 3: открой «Параметры» и исправь язык, разрешение и время (12:00).');
    } else if (state.step === 4) {
      toast('Задание 4: сопоставь 3 компонента восстановления и запусти проверку системы.');
    } else if (state.step === 5) {
      toast('Задание 5: открой SYSTEM CORE и введи 4 диагностические команды по порядку.');
    } else {
      toast('Глава завершена! Нажми на золотую карточку №015.');
    }
  }

  document.addEventListener('contextmenu', (e) => {
    if ($('#menu').hidden === false || $('#end').hidden === false) return;
    e.preventDefault();
    $('#startMenu').hidden = true;
    const cm = $('#ctxMenu');
    cm.style.left = `${Math.min(e.clientX, innerWidth - 235)}px`;
    cm.style.top = `${Math.min(e.clientY, innerHeight - 140)}px`;
    cm.hidden = false;
  });

  $('#ctxMenu').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-ctx]');
    $('#ctxMenu').hidden = true;
    if (!btn) return;
    const act = btn.dataset.ctx;
    if (act === 'refresh') {
      SFX.play('click');
      toast('Рабочий стол Windows 11 обновлён.');
    } else if (act === 'status') {
      toast(state.coreDone ? 'Статус: СИСТЕМА ЧАСТИЧНО ВОССТАНОВЛЕНА' : 'Статус: SYSTEM STATUS: UNSTABLE');
    } else if (act === 'hint') {
      showCurrentHint();
    }
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('#startMenu') && !e.target.closest('#bStartWin')) {
      $('#startMenu').hidden = true;
    }
    if (!e.target.closest('#ctxMenu')) {
      $('#ctxMenu').hidden = true;
    }
  });

  /* ---------- Часы в панели задач ---------- */
  function updateClock() {
    const d = new Date();
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    if (!state.settingsDone) {
      $('#tbClock').textContent = `${hh}:${mm}`;
    }
  }
  updateClock();
  setInterval(updateClock, 30000);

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
    startScene1BootAndDesktop();
  });
  $('#bMenuBack').addEventListener('click', () => Bridge.goMenu());
  $('#bHudMenu').addEventListener('click', () => Bridge.goMenu());
  $('#bMenu').addEventListener('click', () => Bridge.goMenu());
  $('#bNext').addEventListener('click', () => Bridge.goNext());
  $('#bAgain').addEventListener('click', () => location.reload());
})();
