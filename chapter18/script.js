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
      writeJSON('ch18_progress', payload);
      try {
        if (window.parent && window.parent !== window && typeof window.parent.onChapterCompleted === 'function') {
          window.parent.onChapterCompleted(18, payload);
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
          window.parent.loadChapter(19);
          return;
        }
      } catch {}
      location.href = '../chapter19/index.html';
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

  function showSysNotify(title, body, ok = false) {
    const box = $('#sysNotify');
    box.className = ok ? 'ok' : '';
    $('#snTitle').textContent = title;
    $('#snBody').textContent = body;
    box.hidden = false;
  }
  $('#bSnClose').addEventListener('click', () => { $('#sysNotify').hidden = true; });

  /* ---------- Игровое состояние целевого виртуального накопителя ---------- */
  const diskState = {
    targetDisk: 'Disk 0',
    storageType: 'SSD',
    capacity: '256 GB',
    partitionTable: 'GPT',
    installPartition: 'Windows (C:)'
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
    $('#world').style.visibility = 'visible';
    $('#cast').style.visibility = 'visible';
    $('#hud').hidden = false;
    $('#hudTask').textContent = 'DISK MANAGEMENT ENVIRONMENT';
    $('#matG').style.transform = 'translate(470px,818px)';

    showSysNotify(
      'DISK MANAGEMENT ENVIRONMENT',
      'Установочная среда готова. Теперь необходимо определить подходящий накопитель и подготовить пространство для новой системы.'
    );
    SFX.play('ok');

    runDialogue([
      { who: 'Матя', emotion: 'Удивление', text: 'Ничего себе! Вокруг парят гигантские диски-платформы, а на каждом светится объём и состояние!' },
      { who: 'Неизвестный голос', text: 'Будь внимательна. Неправильный выбор может привести к потере данных. Сначала изучи накопители, а потом принимай решение.' },
      {
        who: 'Матя',
        emotion: 'Любопытство',
        text: 'Тогда зайдём в зал устройства накопителей и разберёмся, чем отличаются HDD, SSD и USB!',
        choices: [
          {
            label: '«Изучить модели накопителей»',
            reply: { who: 'Матя', emotion: 'Уверенность', text: 'Сопоставлю каждую модель с её устройством и свойствами.' }
          },
          {
            label: '«Осмотреть цифровые тоннели»',
            reply: { who: 'Матя', emotion: 'Любопытство', text: 'Потоки данных ведут прямо к трём гигантским моделям впереди!' }
          }
        ]
      }
    ], () => {
      startTask1StorageTypes();
    });
  }

  /* ---------- 4. ЗАДАНИЕ №1 — «Что находится внутри диска?» ---------- */
  const STORAGE_MODELS = [
    {
      id: 'HDD',
      title: 'HDD (Жёсткий диск)',
      points: [
        'использует магнитные пластины;',
        'имеет механические движущиеся части;',
        'обычно медленнее SSD.'
      ]
    },
    {
      id: 'SSD',
      title: 'SSD (Твердотельный накопитель)',
      points: [
        'использует флеш-память;',
        'не имеет механических движущихся частей;',
        'обычно обеспечивает более высокую скорость доступа к данным.'
      ]
    },
    {
      id: 'USB',
      title: 'USB-накопитель',
      points: [
        'переносной накопитель;',
        'подключается через USB;',
        'может использоваться для хранения файлов и загрузки системы.'
      ]
    }
  ];

  function startTask1StorageTypes() {
    $('#hudTask').textContent = 'Задание 1/5: Что находится внутри диска?';
    $('#matG').style.transform = 'translate(390px,818px)';

    let selectedModel = 'HDD';
    const matched = new Set();
    const descOrder = ['SSD', 'USB', 'HDD'];

    const tray = $('#tray');
    tray.hidden = false;

    function renderStorageUI() {
      const doneAll = matched.size === 3;
      tray.innerHTML = `
        <div class="tt">Задание №1 — «Что находится внутри диска?»</div>
        <div class="tsub">Нажми на модель накопителя сверху, затем выбери соответствующую ей информационную панель снизу</div>
        <div class="hw-models" id="hwModels"></div>
        <div class="hw-descs" id="hwDescs"></div>
        <div class="sw-actions">
          <button type="button" class="mini-btn alt" id="bHwHint">Подсказка</button>
          <button type="button" class="mini-btn alt" id="bHwReset">Сбросить сопоставление</button>
        </div>
        <div class="pr" id="hwStatus">
          ${doneAll
            ? 'STORAGE TYPES: IDENTIFIED. Все три модели активированы!'
            : `Выбрана модель: ${selectedModel}. Сопоставлено: ${matched.size} из 3.`}
        </div>
      `;

      const modelsBox = $('#hwModels');
      STORAGE_MODELS.forEach((m) => {
        const isDone = matched.has(m.id);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'hw-card' + (selectedModel === m.id && !doneAll ? ' sel' : '') + (isDone ? ' done' : '');
        btn.innerHTML = `
          <div class="hw-title">${m.title}</div>
          <div class="hw-slot-hint">${isDone ? 'Активировано ✓' : 'Нажми для выбора модели'}</div>
        `;
        btn.addEventListener('click', () => {
          if (doneAll) return;
          selectedModel = m.id;
          SFX.play('click');
          renderStorageUI();
        });
        modelsBox.appendChild(btn);
      });

      const descsBox = $('#hwDescs');
      descOrder.forEach((did) => {
        const item = STORAGE_MODELS.find((x) => x.id === did);
        const isDone = matched.has(did);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'desc-card';
        btn.disabled = isDone || doneAll;
        btn.innerHTML = `<ul>${item.points.map((p) => `<li>${p}</li>`).join('')}</ul>`;
        btn.addEventListener('click', () => {
          if (doneAll || isDone) return;
          if (selectedModel !== did) {
            SFX.play('err');
            btn.classList.add('shake');
            setTimeout(() => btn.classList.remove('shake'), 350);
            $('#hwStatus').textContent = `Эта информационная панель относится не к ${selectedModel}. Попробуй другую карточку!`;
            return;
          }
          matched.add(did);
          const nextUnmatched = STORAGE_MODELS.find((x) => !matched.has(x.id));
          if (nextUnmatched) selectedModel = nextUnmatched.id;
          SFX.play('ok');
          renderStorageUI();

          if (matched.size === 3) {
            const pill = $('#diskStatePill');
            if (pill) pill.textContent = 'STORAGE TYPES: IDENTIFIED';
            showSysNotify('МОДЕЛИ ИЗУЧЕНЫ', 'STORAGE TYPES: IDENTIFIED.', true);
            setTimeout(() => {
              tray.hidden = true;
              runDialogue([
                { who: 'Матя', emotion: 'Уверенность', text: 'Все три модели накопителей активированы! Теперь выйдем на цифровую платформу и выберем нужный диск для установки.' }
              ], () => {
                startTask2SelectDisk();
              });
            }, 1250);
          }
        });
        descsBox.appendChild(btn);
      });

      $('#bHwHint').addEventListener('click', () => {
        toast('Подсказка: HDD — магнитные пластины и механика; SSD — флеш-память без движущихся частей; USB — переносной накопитель через порт USB.');
      });

      $('#bHwReset').addEventListener('click', () => {
        if (doneAll) return;
        matched.clear();
        selectedModel = 'HDD';
        SFX.play('click');
        renderStorageUI();
      });
    }

    renderStorageUI();
  }

  /* ---------- 5. ЗАДАНИЕ №2 — «Найти нужный диск» ---------- */
  const VIRTUAL_DISKS = [
    {
      id: 'disk0',
      name: 'Disk 0',
      type: 'SSD',
      capacity: '256 GB',
      table: 'GPT',
      role: 'Выделен в данном игровом сценарии под установку новой системы',
      ok: true,
      note: 'В рамках этого игрового сценария именно Disk 0 (SSD 256 GB) выделен под установку Windows (в реальных системах Windows можно устанавливать и на другие подходящие накопители).'
    },
    {
      id: 'disk1',
      name: 'Disk 1',
      type: 'HDD',
      capacity: '1 TB',
      table: 'GPT',
      role: 'Резервный архив файлов и медиатеки',
      ok: false,
      note: 'В этом сценарии Disk 1 отведён под хранение архивных данных. Для установки новой системы выделен Disk 0.'
    },
    {
      id: 'disk2',
      name: 'Disk 2',
      type: 'USB',
      capacity: '32 GB',
      table: 'GPT',
      role: 'Загрузочная флешка с установочной средой',
      ok: false,
      note: 'Это наша загрузочная USB-флешка из предыдущих глав, с которой сейчас запущен установщик.'
    },
    {
      id: 'disk3',
      name: 'Disk 3',
      type: 'SSD',
      capacity: '512 GB',
      table: 'GPT',
      role: 'Рабочий накопитель проектов и резервных копий',
      ok: false,
      note: 'Этот SSD занят рабочими проектами в рамках текущего сценария. Под новую систему выделен Disk 0 (SSD 256 GB).'
    }
  ];

  function startTask2SelectDisk() {
    $('#hudTask').textContent = 'Задание 2/5: Найти нужный диск';
    $('#matG').style.transform = 'translate(580px,818px)';

    let selectedId = null;

    const tray = $('#tray');
    tray.hidden = false;

    function renderDiskGrid() {
      tray.innerHTML = `
        <div class="tt">Задание №2 — «Найти нужный диск»</div>
        <div class="tsub">Изучи характеристики каждого накопителя через кнопку «Свойства» и выбери целевой диск для установки</div>
        <div class="disk-grid" id="diskGrid"></div>
        <div class="sw-actions">
          <button type="button" class="mini-btn alt" id="bDiskHint">Подсказка</button>
          <button type="button" class="mini-btn alt" id="bDiskReset">Сбросить выбор</button>
        </div>
        <div class="pr" id="diskPickStatus">Нажми «Свойства» у любого из четырёх виртуальных накопителей.</div>
      `;

      const grid = $('#diskGrid');
      VIRTUAL_DISKS.forEach((d) => {
        const card = document.createElement('div');
        card.className = 'disk-card' + (selectedId ? (selectedId === d.id ? ' selected' : ' dimmed') : '');
        card.innerHTML = `
          <div>
            <div class="disk-name">${d.name}</div>
            <div class="disk-spec">${d.type}, ${d.capacity}</div>
          </div>
          <div style="display:flex;flex-direction:column;gap:6px">
            <button type="button" class="mini-btn alt" data-prop="${d.id}">Свойства</button>
            <button type="button" class="mini-btn" data-pick="${d.id}">Выбрать диск</button>
          </div>
        `;
        card.querySelector(`[data-prop="${d.id}"]`).addEventListener('click', () => {
          SFX.play('click');
          openDiskPropsModal(d, () => pickVirtualDisk(d));
        });
        card.querySelector(`[data-pick="${d.id}"]`).addEventListener('click', () => {
          pickVirtualDisk(d);
        });
        grid.appendChild(card);
      });

      $('#bDiskHint').addEventListener('click', () => {
        toast('Подсказка: открой «Свойства» дисков — для данного игрового сценария под установку Windows выделен Disk 0 — SSD, 256 GB.');
      });

      $('#bDiskReset').addEventListener('click', () => {
        if (selectedId) return;
        SFX.play('click');
        $('#diskPickStatus').textContent = 'Нажми «Свойства» у любого из четырёх виртуальных накопителей.';
      });
    }

    function pickVirtualDisk(d) {
      if (selectedId) return;
      if (!d.ok) {
        SFX.play('err');
        $('#diskPickStatus').textContent = `${d.name} (${d.type}, ${d.capacity}): ${d.note}`;
        return;
      }
      selectedId = d.id;
      diskState.targetDisk = d.name;
      diskState.storageType = d.type;
      diskState.capacity = d.capacity;
      SFX.play('ok');
      renderDiskGrid();

      const pill = $('#diskStatePill');
      if (pill) pill.textContent = 'TARGET DISK: SELECTED (Disk 0 · 256 GB)';
      showSysNotify('ЦЕЛЕВОЙ ДИСК ВЫБРАН', 'TARGET DISK: SELECTED.', true);
      $('#diskPickStatus').textContent = 'TARGET DISK: SELECTED. В рамках этого игрового сценария именно Disk 0 (SSD 256 GB) выделен под установку Windows.';

      setTimeout(() => {
        tray.hidden = true;
        runDialogue([
          { who: 'Матя', emotion: 'Уверенность', text: 'Отлично! В рамках нашего сценария именно Disk 0 (SSD 256 GB) выделен под установку новой системы. Войдём внутрь диска и подготовим структуру разделов!' }
        ], () => {
          startTask3PartitionLayout();
        });
      }, 1350);
    }

    renderDiskGrid();
  }

  function openDiskPropsModal(disk, onChooseDisk) {
    const modal = $('#propModal');
    $('#propWinTitle').textContent = `Свойства: ${disk.name} (${disk.type}, ${disk.capacity})`;
    $('#propWinBody').innerHTML = `
      <div class="spec-table">
        <div class="spec-row"><span>Накопитель:</span><b>${disk.name}</b></div>
        <div class="spec-row"><span>Тип памяти:</span><b>${disk.type}</b></div>
        <div class="spec-row"><span>Объём:</span><b>${disk.capacity}</b></div>
        <div class="spec-row"><span>Схема разделов:</span><b>${disk.table}</b></div>
        <div class="spec-row"><span>Назначение:</span><b>${disk.role}</b></div>
      </div>
      <div style="font-size:.88rem;line-height:1.4;font-weight:700;color:${disk.ok ? '#1864ab' : '#862e9c'}">
        ${disk.note}
      </div>
      <div class="sw-actions">
        <button type="button" class="act ${disk.ok ? 'green' : ''}" id="bModalSelectDisk">Выбрать ${disk.name}</button>
        <button type="button" class="mini-btn alt" id="bModalCloseDisk">Закрыть</button>
      </div>
    `;
    modal.hidden = false;

    $('#bPropClose').onclick = () => { modal.hidden = true; };
    $('#bModalCloseDisk').onclick = () => { modal.hidden = true; };
    $('#bModalSelectDisk').onclick = () => {
      modal.hidden = true;
      onChooseDisk();
    };
  }

  /* ---------- 6. ЗАДАНИЕ №3 — «Архитектура разделов» ---------- */
  const PARTITIONS = [
    { id: 'efi', label: 'EFI System Partition', size: '260 MB', role: 'Загрузочные файлы' },
    { id: 'msr', label: 'MSR', size: '16 MB', role: 'Служебный раздел Microsoft' },
    { id: 'win', label: 'Windows (C:)', size: '200 GB', role: 'Основная система' },
    { id: 'rec', label: 'Recovery', size: '1 GB', role: 'Среда восстановления' }
  ];

  function startTask3PartitionLayout() {
    $('#hudTask').textContent = 'Задание 3/5: Архитектура разделов (UEFI/GPT)';
    $('#matG').style.transform = 'translate(760px,818px)';

    const placed = new Set();
    let selectedPart = null;
    let completed = false;

    const tray = $('#tray');
    tray.hidden = false;

    function renderPartitions() {
      tray.innerHTML = `
        <div class="tt">Задание №3 — «Архитектура разделов» (Учебная схема UEFI/GPT)</div>
        <div class="tsub">Диск можно разделить на логические части: перетащи каждый раздел в слот с его назначением или выбери раздел и нажми «Разместить»</div>
        <div class="part-pool" id="partPool"></div>
        <div class="part-slots" id="partSlots"></div>
        <div class="sw-actions">
          <button type="button" class="mini-btn" id="bPlaceSelected" ${!selectedPart || completed ? 'disabled' : ''}>
            ${selectedPart ? `Разместить «${PARTITIONS.find((p) => p.id === selectedPart).label}»` : 'Выбери раздел выше'}
          </button>
          <button type="button" class="mini-btn alt" id="bPartHint">Подсказка</button>
          <button type="button" class="mini-btn alt" id="bPartReset">Повторить попытку</button>
        </div>
        <div class="pr" id="partStatus">
          ${completed
            ? 'PARTITION STRUCTURE: CREATED. Пространство накопителя светится!'
            : `Учебная схема: размещено ${placed.size} из 4 разделов (+ свободное пространство).`}
        </div>
      `;

      const pool = $('#partPool');
      PARTITIONS.forEach((p) => {
        const isPlaced = placed.has(p.id);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'part-chip' + (selectedPart === p.id ? ' sel' : '') + (isPlaced ? ' placed' : '');
        btn.disabled = isPlaced || completed;
        btn.draggable = !isPlaced && !completed;
        btn.textContent = isPlaced ? `${p.label} (${p.size}) ✓` : `${p.label} (${p.size})`;

        btn.addEventListener('dragstart', (e) => {
          selectedPart = p.id;
          e.dataTransfer?.setData('text/plain', p.id);
        });
        btn.addEventListener('click', () => {
          if (isPlaced || completed) return;
          selectedPart = selectedPart === p.id ? null : p.id;
          SFX.play('click');
          renderPartitions();
        });
        pool.appendChild(btn);
      });

      const slots = $('#partSlots');
      PARTITIONS.forEach((p) => {
        const isPlaced = placed.has(p.id);
        const slot = document.createElement('div');
        slot.className = 'part-slot' + (isPlaced ? ' filled' : '');
        slot.innerHTML = `
          <div>
            <div class="slot-role">${p.role}</div>
            <div class="slot-size">Учебный размер: ${p.size}</div>
          </div>
          <div style="font-size:.82rem;font-weight:900;color:${isPlaced ? '#96f2d7' : '#ffd166'}">
            ${isPlaced ? `✅ ${p.label}` : 'Нажми или перетащи сюда'}
          </div>
        `;
        slot.addEventListener('dragover', (e) => {
          e.preventDefault();
          slot.classList.add('drag-over');
        });
        slot.addEventListener('dragleave', () => slot.classList.remove('drag-over'));
        slot.addEventListener('drop', (e) => {
          e.preventDefault();
          slot.classList.remove('drag-over');
          const pid = e.dataTransfer?.getData('text/plain') || selectedPart;
          if (pid) tryAssignSlot(pid, p.id);
        });
        slot.addEventListener('click', () => {
          if (selectedPart && !isPlaced && !completed) {
            tryAssignSlot(selectedPart, p.id);
          }
        });
        slots.appendChild(slot);
      });

      const freeSlot = document.createElement('div');
      freeSlot.className = 'part-slot free-space';
      freeSlot.innerHTML = `
        <div>
          <div class="slot-role">Оставшееся пространство</div>
          <div class="slot-size">Свободная территория</div>
        </div>
        <div style="font-size:.8rem;font-weight:800;color:#e5dbff">Неразмеченный резерв</div>
      `;
      slots.appendChild(freeSlot);

      $('#bPlaceSelected').addEventListener('click', () => {
        if (selectedPart && !completed) {
          tryAssignSlot(selectedPart, selectedPart);
        }
      });

      $('#bPartHint').addEventListener('click', () => {
        toast('Подсказка: EFI (260 MB) — загрузочные файлы; MSR (16 MB) — служебный раздел; Windows (C:) (200 GB) — основная система; Recovery (1 GB) — среда восстановления.');
      });

      $('#bPartReset').addEventListener('click', () => {
        if (completed) return;
        placed.clear();
        selectedPart = null;
        SFX.play('click');
        renderPartitions();
      });
    }

    function tryAssignSlot(pid, targetSlotId) {
      if (completed || placed.has(pid)) return;
      if (pid !== targetSlotId) {
        SFX.play('err');
        $('#partSlots').classList.add('shake');
        setTimeout(() => $('#partSlots').classList.remove('shake'), 350);
        $('#partStatus').textContent = 'Этот раздел предназначен для другой роли. Сверься с подписью назначения на слоте!';
        return;
      }
      placed.add(pid);
      selectedPart = null;
      SFX.play('ok');
      renderPartitions();

      if (placed.size === 4) {
        completed = true;
        renderPartitions();
        const pill = $('#diskStatePill');
        if (pill) pill.textContent = 'PARTITION STRUCTURE: CREATED';
        showSysNotify('СТРУКТУРА РАЗДЕЛОВ СОЗДАНА', 'PARTITION STRUCTURE: CREATED.', true);

        setTimeout(() => {
          tray.hidden = true;
          runDialogue([
            { who: 'Матя', emotion: 'Уверенность', text: 'Пространство накопителя засияло! Все четыре учебных раздела на своих местах. Теперь подойдём к дверям разделов и выберем, куда ставить основную систему.' }
          ], () => {
            startTask4ChoosePartition();
          });
        }, 1250);
      }
    }

    renderPartitions();
  }

  /* ---------- 7. ЗАДАНИЕ №4 — «Не ошибись с разделом» ---------- */
  function startTask4ChoosePartition() {
    $('#hudTask').textContent = 'Задание 4/5: Не ошибись с разделом';
    $('#matG').style.transform = 'translate(940px,818px)';

    const doors = [
      { id: 'EFI', ok: false, hint: 'EFI используется для загрузки системы.' },
      { id: 'MSR', ok: false, hint: 'MSR является служебным разделом.' },
      { id: 'Windows (C:)', ok: true, hint: 'Windows (C:) — основной раздел для файлов установленной системы.' },
      { id: 'Recovery', ok: false, hint: 'Recovery используется для среды восстановления.' }
    ];

    let chosenDoor = null;
    let confirmed = false;

    const tray = $('#tray');
    tray.hidden = false;

    function renderDoors() {
      tray.innerHTML = `
        <div class="tt">Задание №4 — «Не ошибись с разделом»</div>
        <div class="tsub">Найди раздел, предназначенный для установки основной операционной системы</div>
        <div class="part-doors" id="partDoors"></div>
        ${chosenDoor ? `
          <div class="explain-box">
            <div><b>Выбрана дверь:</b> ${chosenDoor.id}</div>
            <div style="margin-top:4px">${chosenDoor.hint}</div>
            <div style="margin-top:6px;font-size:.84rem;color:#364fc7">
              Справка: <b>EFI</b> — загрузка системы · <b>MSR</b> — служебный раздел · <b>Windows (C:)</b> — основной раздел для файлов системы · <b>Recovery</b> — среда восстановления.
            </div>
          </div>
        ` : ''}
        <div class="sw-actions">
          <button type="button" class="act green" id="bConfirmPart" ${!chosenDoor || confirmed ? 'disabled' : ''}>
            Подтвердить выбор раздела
          </button>
          <button type="button" class="mini-btn alt" id="bDoor4Hint">Подсказка</button>
          <button type="button" class="mini-btn alt" id="bDoor4Reset">Сбросить выбор</button>
        </div>
        <div class="pr" id="door4Status">
          ${confirmed
            ? 'INSTALLATION PARTITION: CONFIRMED.'
            : 'Нажми на дверь нужного раздела, затем нажми «Подтвердить выбор раздела».'}
        </div>
      `;

      const box = $('#partDoors');
      doors.forEach((d) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'pdoor-btn' + (chosenDoor && chosenDoor.id === d.id ? (confirmed ? ' ok' : ' sel') : '');
        b.innerHTML = `<div class="pdoor-name">${d.id}</div>`;
        b.addEventListener('click', () => {
          if (confirmed) return;
          chosenDoor = d;
          SFX.play('click');
          renderDoors();
        });
        box.appendChild(b);
      });

      $('#bDoor4Hint').addEventListener('click', () => {
        toast('Подсказка: для установки основной операционной системы предназначен раздел Windows (C:).');
      });

      $('#bDoor4Reset').addEventListener('click', () => {
        if (confirmed) return;
        chosenDoor = null;
        SFX.play('click');
        renderDoors();
      });

      $('#bConfirmPart').addEventListener('click', () => {
        if (!chosenDoor || confirmed) return;
        if (!chosenDoor.ok) {
          SFX.play('err');
          box.classList.add('shake');
          setTimeout(() => box.classList.remove('shake'), 350);
          $('#door4Status').textContent = `${chosenDoor.hint} Для основной системы выбери дверь Windows (C:).`;
          return;
        }
        confirmed = true;
        diskState.installPartition = chosenDoor.id;
        SFX.play('ok');
        showSysNotify('РАЗДЕЛ ПОДТВЕРЖДЁН', 'INSTALLATION PARTITION: CONFIRMED.', true);
        renderDoors();

        setTimeout(() => {
          tray.hidden = true;
          runDialogue([
            { who: 'Матя', emotion: 'Уверенность', text: 'Раздел Windows (C:) подтверждён! Теперь вернёмся к главному пульту накопителя и запустим установку.' }
          ], () => {
            startTask5StartInstall();
          });
        }, 1250);
      });
    }

    renderDoors();
  }

  /* ---------- 8. ЗАДАНИЕ №5 — «Начало установки» ---------- */
  function startTask5StartInstall() {
    $('#hudTask').textContent = 'Задание 5/5: Начало установки';
    $('#matG').style.transform = 'translate(1080px,818px)';

    let installing = false;

    const tray = $('#tray');
    tray.hidden = false;
    tray.innerHTML = `
      <div class="tt">Задание №5 — «Начало установки» (Итоговая проверка)</div>
      <div class="tsub">Проверь параметры виртуального накопителя и нажми «Начать установку»</div>
      <div class="final-summary">
        <div class="fsum-cell"><span class="fsum-k">TARGET DISK</span><span class="fsum-v">${diskState.targetDisk}</span></div>
        <div class="fsum-cell"><span class="fsum-k">STORAGE</span><span class="fsum-v">${diskState.storageType}</span></div>
        <div class="fsum-cell"><span class="fsum-k">CAPACITY</span><span class="fsum-v">${diskState.capacity}</span></div>
        <div class="fsum-cell"><span class="fsum-k">PARTITION TABLE</span><span class="fsum-v">${diskState.partitionTable}</span></div>
        <div class="fsum-cell" style="grid-column:span 2"><span class="fsum-k">INSTALLATION PARTITION</span><span class="fsum-v">${diskState.installPartition}</span></div>
      </div>
      <div class="prog-bar" id="instProgWrap" hidden><div class="prog-fill" id="instProgFill"></div></div>
      <div class="inst-log" id="instLogBox" hidden></div>
      <div class="sw-actions">
        <button type="button" class="act green" id="bStartInstall">Начать установку</button>
        <button type="button" class="mini-btn alt" id="bInst5Hint">Подсказка</button>
        <button type="button" class="mini-btn alt" id="bInst5Reset">Повторить этапы с 1-го</button>
      </div>
      <div class="pr" id="inst5Status">Игровая симуляция готова к запуску на виртуальном Disk 0.</div>
    `;

    $('#bInst5Hint').addEventListener('click', () => {
      toast('Подсказка: нажми «Начать установку», чтобы выполнить 4 этапа копирования и подготовки файлов на виртуальный Disk 0.');
    });

    $('#bInst5Reset').addEventListener('click', () => {
      if (installing) return;
      SFX.play('click');
      tray.hidden = true;
      startTask1StorageTypes();
    });

    $('#bStartInstall').addEventListener('click', () => {
      if (installing) return;
      installing = true;
      $('#bStartInstall').disabled = true;
      $('#instProgWrap').hidden = false;
      const logBox = $('#instLogBox');
      logBox.hidden = false;
      logBox.innerHTML = '';

      const steps = [
        { pct: 25, text: '1. Подготовка раздела Windows (C:)…' },
        { pct: 55, text: '2. Копирование установочных файлов…' },
        { pct: 82, text: '3. Подготовка системных компонентов…' },
        { pct: 100, text: '4. Проверка файлов… Завершено!' }
      ];

      steps.forEach((st, idx) => {
        setTimeout(() => {
          $('#instProgFill').style.width = `${st.pct}%`;
          const div = document.createElement('div');
          div.textContent = st.text;
          logBox.appendChild(div);
          $('#inst5Status').textContent = st.text;
          SFX.play(idx === steps.length - 1 ? 'ok' : 'click');
        }, idx * 650);
      });

      setTimeout(() => {
        const finalLines = [
          'INSTALLATION FILES: COPIED.',
          'SYSTEM COMPONENTS: PREPARED.',
          'REBOOT REQUIRED.'
        ];
        finalLines.forEach((ln) => {
          const d = document.createElement('div');
          d.style.color = '#ffd166';
          d.textContent = ln;
          logBox.appendChild(d);
        });
        $('#inst5Status').textContent = 'INSTALLATION FILES: COPIED. SYSTEM COMPONENTS: PREPARED. REBOOT REQUIRED.';
        showSysNotify('УСТАНОВКА ПОДГОТОВЛЕНА', 'INSTALLATION FILES: COPIED. SYSTEM COMPONENTS: PREPARED. REBOOT REQUIRED.', true);

        setTimeout(() => {
          tray.hidden = true;
          startChapter18Finale();
        }, 1350);
      }, steps.length * 650 + 400);
    });
  }

  /* ---------- 9. ФИНАЛ ГЛАВЫ 18 ---------- */
  function startChapter18Finale() {
    $('#hudTask').textContent = 'Финал: Перезапуск перед первым запуском';
    $('#matG').style.transform = 'translate(820px,818px)';

    const world = $('#world');
    if (animEnabled) world.classList.add('flicker');
    const corridor = $('#rebootCorridor');
    if (corridor) {
      corridor.style.transition = 'opacity 1s ease';
      corridor.setAttribute('opacity', '1');
    }

    showSysNotify('ПЕРЕЗАПУСК СИСТЕМЫ', 'Установка подготовлена. Для продолжения необходимо перезапустить систему.', true);
    SFX.play('ok');

    runDialogue([
      { who: 'Матя', emotion: 'Удивление', text: 'Поверхность диска заполнилась светящимися системными элементами, а впереди открылся яркий коридор!' },
      { who: 'Неизвестный голос', text: 'Ты подготовила место для новой системы. Осталось самое важное — впервые запустить её.' },
      { who: 'Матя', emotion: 'Уверенность', text: 'Вперёд — навстречу первому запуску новой Windows!' }
    ], () => {
      world.classList.remove('flicker');
      showGoldCard018();
    });
  }

  function showGoldCard018() {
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
        chapter: 18,
        title: 'Чистый диск',
        arc: 'Операция: Новая система',
        completed: true,
        record: '018',
        diskSummary: Object.assign({}, diskState),
        nextChapter: 19,
        nextChapterTitle: 'Добро пожаловать!',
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
