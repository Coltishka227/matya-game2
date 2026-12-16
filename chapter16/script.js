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
      writeJSON('ch16_progress', payload);
      try {
        if (window.parent && window.parent !== window && typeof window.parent.onChapterCompleted === 'function') {
          window.parent.onChapterCompleted(16, payload);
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
          window.parent.loadChapter(17);
          return;
        }
      } catch {}
      location.href = '../chapter17/index.html';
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

  const sessionState = {
    chosenDrive: null,
    volumeLabel: 'WIN_RESCUE'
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
    $('#world').style.transform = 'translateX(0%)';
    $('#world').style.visibility = 'visible';
    $('#cast').style.visibility = 'visible';
    $('#hud').hidden = false;
    $('#hudTask').textContent = 'Вступление: Цифровой мир USB-флешки';
    $('#matG').style.transform = 'translate(480px,818px)';

    showSysNotify('СИСТЕМНОЕ СООБЩЕНИЕ', 'Для восстановления операционной системы необходимо создать загрузочный носитель.');
    SFX.play('ok');

    runDialogue([
      { who: 'Матя', emotion: 'Удивление', text: 'Ого… Эта USB-флешка просто гигантская! А внутри неё — целый цифровой мир из потоков данных и парящих папок!' },
      { who: 'Неизвестный голос', text: 'Тебе предстоит подготовить устройство, собрать необходимые файлы и запустить установочную среду. Будь внимательна: не каждый носитель подходит для этой задачи.' },
      {
        who: 'Матя',
        emotion: 'Любопытство',
        text: 'Тогда начнём с хранилища устройств. Проверим характеристики каждой флешки, чтобы выбрать подходящую!',
        choices: [
          {
            label: '«Осмотреть виртуальные флешки»',
            reply: { who: 'Матя', emotion: 'Уверенность', text: 'Открою свойства носителей и сравню их объём.' }
          },
          {
            label: '«Узнать требования к объёму»',
            reply: { who: 'Матя', emotion: 'Любопытство', text: 'Нажму на накопители — в окне характеристик всё будет указано.' }
          }
        ]
      }
    ], () => {
      startTask1ChooseDrive();
    });
  }

  /* ---------- 4. ЗАДАНИЕ №1 — «Найти подходящий носитель» ---------- */
  const DRIVES = [
    {
      id: 'usb2',
      label: 'USB 2 GB',
      capacity: '2 ГБ (2 048 МБ)',
      interface: 'USB 2.0',
      ok: false,
      note: 'Недостаточно свободного места. Для современных установочных носителей обычно рекомендуется объём не менее 8 GB (хотя точные требования зависят от конкретного образа).'
    },
    {
      id: 'usb4',
      label: 'USB 4 GB',
      capacity: '4 ГБ (4 096 МБ)',
      interface: 'USB 2.0',
      ok: false,
      note: 'Слишком маленький объём для современного образа системы. Обычно рекомендуется носитель не менее 8 GB, в зависимости от состава конкретного установочного образа.'
    },
    {
      id: 'usb16',
      label: 'USB 16 GB',
      capacity: '16 ГБ (16 384 МБ)',
      interface: 'USB 3.2 Gen 1',
      ok: true,
      note: 'Отлично подходит! Для современных установочных носителей обычно рекомендуется объём не менее 8 GB (в зависимости от требований конкретного образа), так что 16 GB хватит с запасом.'
    },
    {
      id: 'usb32',
      label: 'USB 32 GB',
      capacity: '32 ГБ (32 768 МБ)',
      interface: 'USB 3.2 Gen 1',
      ok: true,
      note: 'Подходит для задачи! Для современных установочных носителей обычно рекомендуется объём не менее 8 GB (в зависимости от конкретного образа), и 32 GB полностью соответствует требованиям.'
    }
  ];

  function usbIconSvg(accent) {
    return `
      <svg class="usb-stick-svg" viewBox="0 0 64 76" aria-hidden="true">
        <rect x="20" y="4" width="24" height="18" rx="3" fill="#dce8f8" stroke="#7ce8ff" stroke-width="2"/>
        <rect x="24" y="9" width="5" height="6" fill="#183668"/>
        <rect x="35" y="9" width="5" height="6" fill="#183668"/>
        <rect x="14" y="22" width="36" height="48" rx="8" fill="${accent}" stroke="#9beeff" stroke-width="2.5"/>
        <circle cx="32" cy="46" r="6" fill="#fff" opacity=".85"/>
      </svg>
    `;
  }

  function startTask1ChooseDrive() {
    $('#hudTask').textContent = 'Задание 1/5: Найти подходящий носитель';
    let connected = false;

    const tray = $('#tray');
    tray.hidden = false;
    tray.innerHTML = `
      <div class="tt">Задание №1 — «Найти подходящий носитель»</div>
      <div class="tsub">Нажми на каждую виртуальную флешку в хранилище, изучи характеристики и подключи подходящий носитель</div>
      <div class="usb-grid" id="usbGrid"></div>
      <div class="sw-actions">
        <button type="button" class="mini-btn alt" id="bDriveHint">Подсказка</button>
        <button type="button" class="mini-btn alt" id="bDriveReset">Сбросить выбор</button>
      </div>
      <div class="pr" id="driveStatus">Выбери флешку, чтобы открыть окно её характеристик.</div>
      <div class="hint-box" id="driveHint" hidden></div>
    `;

    const grid = $('#usbGrid');
    DRIVES.forEach((d) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'usb-card';
      btn.dataset.id = d.id;
      btn.innerHTML = `
        ${usbIconSvg(d.ok ? '#228be6' : '#3b5b94')}
        <div class="usb-name">${d.label}</div>
        <div class="usb-tag">${d.interface}</div>
      `;
      btn.addEventListener('click', () => {
        if (connected) return;
        SFX.play('click');
        openDriveSpecModal(d, () => {
          connected = true;
          sessionState.chosenDrive = d;
          btn.classList.add('plugged');
          $('#matG').style.transform = 'translate(335px,818px)';
          const capLabel = $('#usbCapLabel');
          const coreBar = $('#usbCoreBar');
          if (capLabel) capLabel.textContent = `${d.label} · ПОДКЛЮЧЕНО`;
          if (coreBar) coreBar.setAttribute('fill', '#51cf66');
          $('#driveStatus').textContent = `Носитель ${d.label} подсвечен и подключён в виртуальный USB-разъём!`;
          SFX.play('ok');

          setTimeout(() => {
            tray.hidden = true;
            runDialogue([
              { who: 'Матя', emotion: 'Уверенность', text: `Отлично! Накопитель ${d.label} подключён к виртуальному USB-разъёму. Теперь переходим в лабораторию форматирования.` }
            ], () => {
              startTask2FormatLab();
            });
          }, 1250);
        });
      });
      grid.appendChild(btn);
    });

    $('#bDriveHint').addEventListener('click', () => {
      const h = $('#driveHint');
      h.hidden = false;
      h.textContent = 'Подсказка: для современных установочных носителей обычно рекомендуется объём не менее 8 GB (в зависимости от образа), поэтому выбери USB 16 GB или USB 32 GB.';
    });

    $('#bDriveReset').addEventListener('click', () => {
      if (connected) return;
      $('#driveHint').hidden = true;
      $('#driveStatus').textContent = 'Выбери флешку, чтобы открыть окно её характеристик.';
      SFX.play('click');
    });
  }

  function openDriveSpecModal(drive, onConnectSuccess) {
    const modal = $('#specModal');
    $('#specWinTitle').textContent = `Свойства устройства: ${drive.label}`;
    $('#specWinBody').innerHTML = `
      <div class="spec-table">
        <div class="spec-row"><span>Устройство:</span><b>${drive.label}</b></div>
        <div class="spec-row"><span>Ёмкость:</span><b>${drive.capacity}</b></div>
        <div class="spec-row"><span>Интерфейс:</span><b>${drive.interface}</b></div>
        <div class="spec-row"><span>Рекомендация:</span><b>Обычно не менее 8 GB (зависит от образа)</b></div>
      </div>
      <div style="font-size:.88rem;line-height:1.4;font-weight:700;color:${drive.ok ? '#1864ab' : '#a61e4d'}">
        ${drive.note}
      </div>
      <div class="sw-actions">
        <button type="button" class="act ${drive.ok ? 'green' : ''}" id="bUseDrive">Подключить в USB-разъём</button>
        <button type="button" class="mini-btn alt" id="bCloseSpecBtn">Выбрать другой</button>
      </div>
    `;
    modal.hidden = false;

    $('#bSpecClose').onclick = () => { modal.hidden = true; };
    $('#bCloseSpecBtn').onclick = () => { modal.hidden = true; };
    $('#bUseDrive').onclick = () => {
      if (!drive.ok) {
        SFX.play('err');
        modal.hidden = true;
        $('#driveStatus').textContent = `Носитель ${drive.label} слишком мал: обычно рекомендуется объём не менее 8 GB (зависит от образа). Выбери 16 GB или 32 GB.`;
        return;
      }
      modal.hidden = true;
      onConnectSuccess();
    };
  }

  /* ---------- 5. ЗАДАНИЕ №2 — «Подготовка флешки» (Игровая симуляция) ---------- */
  function startTask2FormatLab() {
    $('#hudTask').textContent = 'Задание 2/5: Подготовка флешки (Форматирование)';
    $('#matG').style.transform = 'translate(610px,818px)';

    let fsChoice = 'NTFS';
    let clusterSize = '4096 байт (Стандартный)';
    let quickFormat = true;
    let formatting = false;

    const tray = $('#tray');
    tray.hidden = false;

    function renderFormatUI() {
      tray.innerHTML = `
        <div class="tt">Задание №2 — «Подготовка флешки» (Виртуальная лаборатория)</div>
        <div class="tsub">Настрой параметры виртуального носителя для сценария UEFI и запусти подготовку</div>
        <div class="fmt-window">
          <div class="fmt-bar">Форматирование — ${sessionState.chosenDrive ? sessionState.chosenDrive.label : 'USB 16 GB'} (Игровая симуляция)</div>
          <div class="fmt-body">
            <div class="fmt-field">
              <span class="fmt-label">Имя устройства (метка тома):</span>
              <input type="text" class="fmt-input" id="inpVolLabel" value="${sessionState.volumeLabel}" maxlength="16" aria-label="Имя устройства">
            </div>

            <div class="fmt-field">
              <span class="fmt-label">Файловая система (для текущего сценария UEFI выбери FAT32):</span>
              <div class="fmt-chips" id="fsChips"></div>
            </div>

            <div class="fmt-field">
              <span class="fmt-label">Размер кластера:</span>
              <select class="fmt-select" id="selCluster" aria-label="Размер кластера">
                <option value="4096 байт (Стандартный)" ${clusterSize === '4096 байт (Стандартный)' ? 'selected' : ''}>4096 байт (Стандартный)</option>
                <option value="8192 байт" ${clusterSize === '8192 байт' ? 'selected' : ''}>8192 байт</option>
                <option value="16 килобайт" ${clusterSize === '16 килобайт' ? 'selected' : ''}>16 килобайт</option>
              </select>
            </div>

            <label class="fmt-check">
              <input type="checkbox" id="chkQuick" ${quickFormat ? 'checked' : ''}>
              <span>Быстрое форматирование (очистка виртуального оглавления)</span>
            </label>

            <div class="fmt-note">
              Справка: выбор файловой системы зависит от требований конкретного установочного образа и способа загрузки (например, в этом сценарии UEFI требуется <b>FAT32</b>, хотя для других образов и задач могут применяться иные варианты).
            </div>

            <div class="prog-bar" id="fmtProgWrap" hidden><div class="prog-fill" id="fmtProgFill"></div></div>
          </div>
        </div>
        <div class="sw-actions">
          <button type="button" class="act green" id="bStartFormat" ${formatting ? 'disabled' : ''}>Начать форматирование</button>
          <button type="button" class="mini-btn alt" id="bFmtHint">Подсказка</button>
          <button type="button" class="mini-btn alt" id="bFmtReset">Сброс</button>
        </div>
        <div class="pr" id="fmtStatus">Выбери файловую систему FAT32 для сценария UEFI, затем нажми «Начать форматирование».</div>
      `;

      const fsBox = $('#fsChips');
      ['FAT32', 'NTFS', 'exFAT'].forEach((fs) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'fmt-chip' + (fsChoice === fs ? ' sel' : '');
        b.textContent = fs;
        b.disabled = formatting;
        b.addEventListener('click', () => {
          fsChoice = fs;
          SFX.play('click');
          renderFormatUI();
        });
        fsBox.appendChild(b);
      });

      $('#inpVolLabel').addEventListener('input', (e) => {
        sessionState.volumeLabel = e.target.value.trim() || 'WIN_RESCUE';
      });
      $('#selCluster').addEventListener('change', (e) => {
        clusterSize = e.target.value;
      });
      $('#chkQuick').addEventListener('change', (e) => {
        quickFormat = e.target.checked;
      });

      $('#bFmtHint').addEventListener('click', () => {
        toast('Подсказка: в поле «Файловая система» выбери FAT32 (именно она нужна для данного сценария UEFI), затем нажми «Начать форматирование».');
      });

      $('#bFmtReset').addEventListener('click', () => {
        if (formatting) return;
        fsChoice = 'NTFS';
        clusterSize = '4096 байт (Стандартный)';
        quickFormat = true;
        SFX.play('click');
        renderFormatUI();
      });

      $('#bStartFormat').addEventListener('click', () => {
        if (formatting) return;
        if (fsChoice !== 'FAT32') {
          SFX.play('err');
          $('#fmtStatus').textContent = `Для данного сценария UEFI требуется файловая система FAT32 (выбрано: ${fsChoice}). Выбери FAT32 и попробуй снова.`;
          return;
        }
        formatting = true;
        $('#bStartFormat').disabled = true;
        const wrap = $('#fmtProgWrap');
        const fill = $('#fmtProgFill');
        wrap.hidden = false;
        SFX.play('click');

        const steps = [
          { pct: 35, msg: 'Создание виртуальной таблицы разделов GPT/UEFI…' },
          { pct: 72, msg: 'Разметка файловой системы FAT32…' },
          { pct: 100, msg: 'Устройство успешно подготовлено.' }
        ];

        steps.forEach((st, i) => {
          setTimeout(() => {
            fill.style.width = `${st.pct}%`;
            $('#fmtStatus').textContent = st.msg;
            SFX.play(i === steps.length - 1 ? 'ok' : 'click');
          }, i * 650);
        });

        setTimeout(() => {
          showSysNotify('ПОДГОТОВКА ЗАВЕРШЕНА', 'Устройство успешно подготовлено.', true);
          tray.hidden = true;
          runDialogue([
            { who: 'Матя', emotion: 'Уверенность', text: 'Устройство успешно подготовлено! Теперь отправляемся в архив цифровых файлов, чтобы собрать установочный носитель.' }
          ], () => {
            startTask3CopyFiles();
          });
        }, steps.length * 650 + 950);
      });
    }

    renderFormatUI();
  }

  /* ---------- 6. ЗАДАНИЕ №3 — «Создание установочного носителя» ---------- */
  const ARCHIVE_FILES = [
    { id: 'setup.exe', needed: true, desc: 'Главный исполняемый файл программы установки' },
    { id: 'boot', needed: true, desc: 'Папка загрузочных файлов' },
    { id: 'sources', needed: true, desc: 'Папка с установочным образом системы' },
    { id: 'efi', needed: true, desc: 'Папка загрузчика для режима UEFI' },
    { id: 'bootmgr', needed: true, desc: 'Диспетчер загрузки Windows' },
    { id: 'autorun.inf', needed: false, desc: 'Необязательный файл автозапуска' },
    { id: 'readme.txt', needed: false, desc: 'Текстовая справка' },
    { id: 'random_files', needed: false, desc: 'Посторонние пользовательские файлы' }
  ];

  function startTask3CopyFiles() {
    $('#hudTask').textContent = 'Задание 3/5: Создание установочного носителя';
    $('#matG').style.transform = 'translate(800px,818px)';

    const moved = new Set();
    let selectedFile = null;
    let copying = false;

    const tray = $('#tray');
    tray.hidden = false;

    function renderArchive() {
      const neededCount = ARCHIVE_FILES.filter((f) => f.needed).length;
      tray.innerHTML = `
        <div class="tt">Задание №3 — «Создание установочного носителя»</div>
        <div class="tsub">Перетащи 5 основных установочных элементов на виртуальную флешку справа или выбери файл и нажми «Переместить»</div>
        <div class="copy-arena">
          <div class="archive-box">
            <div class="box-cap">АРХИВ ЦИФРОВЫХ ФАЙЛОВ</div>
            <div class="file-chips" id="archPool"></div>
          </div>
          <div class="usb-drop-box" id="usbDropZone">
            <div>
              <div class="box-cap">ВИРТУАЛЬНАЯ ФЛЕШКА (${moved.size} / ${neededCount})</div>
              <div id="copiedList"></div>
            </div>
            <button type="button" class="mini-btn" id="bMoveSelected" ${!selectedFile || copying ? 'disabled' : ''}>
              ${selectedFile ? `Переместить «${selectedFile}» →` : 'Выбери файл слева'}
            </button>
          </div>
        </div>
        <div class="prog-bar" id="copyProgWrap" hidden><div class="prog-fill" id="copyProgFill"></div></div>
        <div class="sw-actions">
          <button type="button" class="mini-btn alt" id="bCopyHint">Подсказка</button>
          <button type="button" class="mini-btn alt" id="bCopyReset">Сбросить</button>
        </div>
        <div class="pr" id="copyStatus">Перенеси на флешку только ключевые файлы и папки установки Windows.</div>
      `;

      const pool = $('#archPool');
      ARCHIVE_FILES.forEach((f) => {
        const isMoved = moved.has(f.id);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'f-item' + (selectedFile === f.id ? ' sel' : '') + (isMoved ? ' moved' : '');
        btn.disabled = isMoved || copying;
        btn.draggable = !isMoved && !copying;
        btn.textContent = isMoved ? `${f.id} ✓` : f.id;

        btn.addEventListener('dragstart', (e) => {
          selectedFile = f.id;
          e.dataTransfer?.setData('text/plain', f.id);
        });

        btn.addEventListener('click', () => {
          if (isMoved || copying) return;
          selectedFile = selectedFile === f.id ? null : f.id;
          SFX.play('click');
          renderArchive();
        });
        pool.appendChild(btn);
      });

      const dropZone = $('#usbDropZone');
      dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropZone.classList.add('drag-over');
      });
      dropZone.addEventListener('dragleave', () => dropZone.classList.remove('drag-over'));
      dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZone.classList.remove('drag-over');
        const fid = e.dataTransfer?.getData('text/plain') || selectedFile;
        if (fid) tryMoveFile(fid);
      });

      const copiedBox = $('#copiedList');
      if (moved.size === 0) {
        copiedBox.innerHTML = `<div style="font-size:.82rem;color:#9beeff">Перетащи файлы сюда или выбери файл и нажми кнопку ниже.</div>`;
      } else {
        copiedBox.innerHTML = Array.from(moved).map((id) => `<span class="copied-pill">✅ ${id}</span>`).join('');
      }

      $('#bMoveSelected').addEventListener('click', () => {
        if (selectedFile) tryMoveFile(selectedFile);
      });

      $('#bCopyHint').addEventListener('click', () => {
        const nextMissing = ARCHIVE_FILES.find((f) => f.needed && !moved.has(f.id));
        if (nextMissing) {
          toast(`Подсказка: для загрузочного носителя нужен элемент «${nextMissing.id}» (${nextMissing.desc}).`);
        }
      });

      $('#bCopyReset').addEventListener('click', () => {
        if (copying) return;
        moved.clear();
        selectedFile = null;
        SFX.play('click');
        renderArchive();
      });
    }

    function tryMoveFile(fid) {
      if (copying || moved.has(fid)) return;
      const item = ARCHIVE_FILES.find((x) => x.id === fid);
      if (!item) return;

      if (!item.needed) {
        SFX.play('err');
        $('#usbDropZone').classList.add('shake');
        setTimeout(() => $('#usbDropZone').classList.remove('shake'), 350);
        $('#copyStatus').textContent = `Элемент «${item.id}» (${item.desc}) не входит в обязательный набор установочного носителя.`;
        selectedFile = null;
        renderArchive();
        return;
      }

      moved.add(fid);
      selectedFile = null;
      SFX.play('ok');
      renderArchive();

      if (moved.size === 5) {
        startCopySequence();
      }
    }

    function startCopySequence() {
      copying = true;
      renderArchive();
      const wrap = $('#copyProgWrap');
      const fill = $('#copyProgFill');
      wrap.hidden = false;

      const phases = [
        { pct: 33, text: 'Этап 1/3: Подготовка файлов…' },
        { pct: 68, text: 'Этап 2/3: Копирование данных (setup.exe, boot, sources, efi, bootmgr)…' },
        { pct: 100, text: 'Этап 3/3: Проверка целостности… Установочные файлы успешно скопированы.' }
      ];

      phases.forEach((ph, idx) => {
        setTimeout(() => {
          fill.style.width = `${ph.pct}%`;
          $('#copyStatus').textContent = ph.text;
          SFX.play(idx === phases.length - 1 ? 'ok' : 'click');
        }, idx * 750);
      });

      setTimeout(() => {
        showSysNotify('КОПИРОВАНИЕ ЗАВЕРШЕНО', 'Установочные файлы успешно скопированы.', true);
        tray.hidden = true;
        runDialogue([
          { who: 'Матя', emotion: 'Уверенность', text: 'Установочные файлы успешно скопированы! Теперь нужно выбрать загрузку с нашей флешки в UEFI Boot Menu.' }
        ], () => {
          startTask4UefiMenu();
        });
      }, phases.length * 750 + 1050);
    }

    renderArchive();
  }

  /* ---------- 7. ЗАДАНИЕ №4 — «Загрузочное меню» (Виртуальное UEFI Boot Menu) ---------- */
  function startTask4UefiMenu() {
    $('#hudTask').textContent = 'Задание 4/5: Загрузочное меню (UEFI Boot Menu)';
    $('#world').style.transform = 'translateX(-50%)';
    $('#matG').style.transform = 'translate(310px,822px)';

    const bootOptions = [
      { id: 'win', label: 'Windows Boot Manager', ok: false },
      { id: 'usb', label: 'USB Storage Device', ok: true },
      { id: 'net', label: 'Network Boot', ok: false },
      { id: 'ssd', label: 'Internal SSD', ok: false }
    ];
    let locked = false;

    const tray = $('#tray');
    tray.classList.add('uefi-mode');
    tray.hidden = false;
    tray.innerHTML = `
      <div class="tt">UEFI Boot Menu — Выбор загрузочного устройства</div>
      <div class="tsub">Укажи подготовленный внешний носитель, с которого нужно запустить установщик Windows</div>
      <div class="uefi-panel">
        <div style="font-size:.8rem;color:#7ce8ff;font-weight:800">BOOT PRIORITY OVERRIDE:</div>
        <div class="uefi-list" id="uefiList"></div>
      </div>
      <div class="sw-actions">
        <button type="button" class="mini-btn alt" id="bUefiHint">Подсказка</button>
        <button type="button" class="mini-btn alt" id="bUefiReset">Сбросить выбор</button>
      </div>
      <div class="pr" id="uefiStatus">Выбери внешнее USB-устройство в списке загрузки.</div>
    `;

    const list = $('#uefiList');
    bootOptions.forEach((opt) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'uefi-opt';
      btn.innerHTML = `<span>▸ ${opt.label}</span><span>[ENTER]</span>`;
      btn.addEventListener('click', () => {
        if (locked) return;
        if (!opt.ok) {
          SFX.play('err');
          list.classList.add('shake');
          setTimeout(() => list.classList.remove('shake'), 350);
          $('#uefiStatus').textContent = `Устройство «${opt.label}» не является подготовленной загрузочной флешкой. Выбери USB Storage Device.`;
          return;
        }
        locked = true;
        btn.classList.add('chosen');
        SFX.play('ok');
        $('#uefiStatus').textContent = 'Выбрано USB Storage Device! Компьютер может запускаться не только с внутреннего диска, но и с подготовленного внешнего носителя.';

        setTimeout(() => {
          tray.classList.remove('uefi-mode');
          tray.hidden = true;
          $('#world').style.transform = 'translateX(0%)';
          runDialogue([
            { who: 'Матя', emotion: 'Любопытство', text: 'Оказывается, система умеет запускаться не только с внутреннего диска, но и с подготовленного внешнего носителя! Загружаемся в установочную среду!' }
          ], () => {
            startTask5InstallerLaunch();
          });
        }, 1600);
      });
      list.appendChild(btn);
    });

    $('#bUefiHint').addEventListener('click', () => {
      toast('Подсказка: выбери пункт «USB Storage Device», чтобы загрузиться с подготовленной флешки.');
    });
    $('#bUefiReset').addEventListener('click', () => {
      if (locked) return;
      SFX.play('click');
      $('#uefiStatus').textContent = 'Выбери внешнее USB-устройство в списке загрузки.';
    });
  }

  /* ---------- 8. ЗАДАНИЕ №5 — «Запуск установщика» ---------- */
  function startTask5InstallerLaunch() {
    $('#hudTask').textContent = 'Задание 5/5: Запуск установщика Windows';
    $('#matG').style.transform = 'translate(540px,818px)';

    const stages = [
      { id: 0, text: '1. Загрузка установочных файлов' },
      { id: 1, text: '2. Подготовка установщика' },
      { id: 2, text: '3. Запуск установочной среды' }
    ];
    const poolOrder = [1, 2, 0];
    let chosen = [];
    let verified = false;
    let launched = false;

    const tray = $('#tray');
    tray.hidden = false;

    function renderStageBuilder() {
      tray.innerHTML = `
        <div class="tt">Задание №5 — «Запуск установщика» (Проверка загрузочного носителя)</div>
        <div class="tsub">Расположи три этапа инициализации в правильном порядке (1 → 2 → 3), затем запусти установщик</div>
        <div class="stage-slots" id="stageSlots"></div>
        <div style="margin:8px 0 4px;font-size:.82rem;font-weight:800;color:#9beeff">Доступные этапы:</div>
        <div class="stage-pool" id="stagePool"></div>
        <div class="term-log" id="instLog" hidden></div>
        <div class="sw-actions">
          <button type="button" class="act green" id="bLaunchSetup" ${!verified || launched ? 'disabled' : ''}>Запустить установщик</button>
          <button type="button" class="mini-btn alt" id="bInstHint">Подсказка</button>
          <button type="button" class="mini-btn alt" id="bInstReset">Сбросить порядок</button>
        </div>
        <div class="pr" id="instStatus">${verified ? 'Порядок этапов подтверждён! Нажми «Запустить установщик».' : `Выбрано этапов: ${chosen.length} из 3.`}</div>
      `;

      const slotsBox = $('#stageSlots');
      if (chosen.length === 0) {
        slotsBox.innerHTML = `<div style="font-size:.84rem;color:#9beeff">Нажимай на этапы ниже в правильной последовательности…</div>`;
      } else {
        chosen.forEach((sid, idx) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'stage-slot';
          b.disabled = verified || launched;
          b.textContent = `Шаг ${idx + 1}: ${stages[sid].text} ${verified ? '✓' : '✕'}`;
          b.addEventListener('click', () => {
            if (verified || launched) return;
            chosen.splice(idx, 1);
            SFX.play('click');
            renderStageBuilder();
          });
          slotsBox.appendChild(b);
        });
      }

      const poolBox = $('#stagePool');
      poolOrder.forEach((sid) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'stage-btn';
        b.disabled = chosen.includes(sid) || verified || launched;
        b.textContent = stages[sid].text;
        b.addEventListener('click', () => {
          if (chosen.includes(sid) || verified || launched) return;
          chosen.push(sid);
          SFX.play('click');
          if (chosen.length === 3) {
            if (chosen.every((v, i) => v === i)) {
              verified = true;
              SFX.play('ok');
            } else {
              SFX.play('err');
              toast('Неверный порядок этапов! Сбрось и расположи их от загрузки файлов к запуску среды.');
            }
          }
          renderStageBuilder();
        });
        poolBox.appendChild(b);
      });

      $('#bInstHint').addEventListener('click', () => {
        toast('Подсказка: сначала «Загрузка установочных файлов», затем «Подготовка установщика», и в конце «Запуск установочной среды».');
      });

      $('#bInstReset').addEventListener('click', () => {
        if (launched) return;
        chosen = [];
        verified = false;
        SFX.play('click');
        renderStageBuilder();
      });

      $('#bLaunchSetup').addEventListener('click', () => {
        if (!verified || launched) return;
        launched = true;
        $('#bLaunchSetup').disabled = true;
        const log = $('#instLog');
        log.hidden = false;
        SFX.play('ok');

        const msgs = [
          'WINDOWS SETUP INITIALIZED',
          'INSTALLATION ENVIRONMENT READY',
          'BOOTABLE MEDIA: VERIFIED'
        ];

        msgs.forEach((m, i) => {
          setTimeout(() => {
            const line = document.createElement('div');
            line.textContent = m;
            log.appendChild(line);
            SFX.play('click');
          }, i * 650);
        });

        setTimeout(() => {
          tray.hidden = true;
          startChapter16Finale();
        }, msgs.length * 650 + 1200);
      });
    }

    renderStageBuilder();
  }

  /* ---------- 9. ФИНАЛ ГЛАВЫ 16 ---------- */
  function startChapter16Finale() {
    $('#hudTask').textContent = 'Финал: Загрузочный носитель создан';
    $('#matG').style.transform = 'translate(800px,818px)';

    const door = $('#nextSystemDoor');
    if (door) {
      door.style.transition = 'opacity 1s ease';
      door.setAttribute('opacity', '1');
    }

    showSysNotify('ЗАГРУЗОЧНЫЙ НОСИТЕЛЬ СОЗДАН', 'Загрузочный носитель успешно создан. Следующий этап: запуск установщика Windows.', true);
    SFX.play('ok');

    runDialogue([
      { who: 'Матя', emotion: 'Удивление', text: 'Получилось! Флешка сияет, а впереди открылась огромная дверь в следующую часть системы!' },
      { who: 'Неизвестный голос', text: 'Загрузочный носитель успешно создан. Следующий этап: запуск установщика Windows.' },
      { who: 'Матя', emotion: 'Уверенность', text: 'Пора двигаться дальше — к установщику Windows!' }
    ], () => {
      showGoldCard016();
    });
  }

  function showGoldCard016() {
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
        chapter: 16,
        title: 'Флешка спасения',
        arc: 'Операция: Новая система',
        completed: true,
        record: '016',
        drive: sessionState.chosenDrive ? sessionState.chosenDrive.label : 'USB 16 GB',
        fileSystem: 'FAT32',
        nextChapter: 17,
        nextChapterTitle: 'Установщик Windows',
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
