(() => {
  'use strict';

  /**
   * Адаптер интеграции с основным проектом.
   * Если в родительском окне или глобальной области уже есть свои обработчики,
   * подставь нужные вызовы сюда, не меняя главы 1–6 и главное меню.
   */
  const Chapter7Bridge = {
    isSoundEnabled() {
      try {
        if (window.parent && window.parent !== window && typeof window.parent.isSoundEnabled === 'function') {
          return Boolean(window.parent.isSoundEnabled());
        }
        const saved = localStorage.getItem('soundEnabled');
        if (saved !== null) return saved !== 'false';
      } catch (_) {}
      return true;
    },
    setSoundEnabled(val) {
      try {
        localStorage.setItem('soundEnabled', String(Boolean(val)));
        if (window.parent && window.parent !== window && typeof window.parent.setSoundEnabled === 'function') {
          window.parent.setSoundEnabled(Boolean(val));
        }
      } catch (_) {}
    },
    saveChapterProgress(data) {
      try {
        // Не ломаем существующие ключи: пишем только в отдельный ключ главы 7
        localStorage.setItem('ch7_progress', JSON.stringify(data));
        if (window.parent && window.parent !== window && typeof window.parent.onChapterCompleted === 'function') {
          window.parent.onChapterCompleted(7, data);
        }
      } catch (_) {}
    },
    goToMenu() {
      try {
        if (window.parent && window.parent !== window && typeof window.parent.openMainMenu === 'function') {
          window.parent.openMainMenu();
          return;
        }
      } catch (_) {}
      if (window.history.length > 1) {
        window.history.back();
      } else {
        window.location.href = '../index.html';
      }
    },
    goToNextChapter() {
      try {
        if (window.parent && window.parent !== window && typeof window.parent.loadChapter === 'function') {
          window.parent.loadChapter(8);
          return;
        }
      } catch (_) {}
      window.location.href = '../chapter8/index.html';
    }
  };

  // Лёгкий звуковой синтезатор на Web Audio API (учитывает настройку звука)
  const SoundFX = {
    ctx: null,
    play(type) {
      if (!Chapter7Bridge.isSoundEnabled()) return;
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        if (!this.ctx) this.ctx = new AudioCtx();
        if (this.ctx.state === 'suspended') this.ctx.resume();

        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.connect(gain);
        gain.connect(this.ctx.destination);

        const now = this.ctx.currentTime;
        if (type === 'ok') {
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(523.25, now);
          osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.16);
          gain.gain.setValueAtTime(0.08, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
          osc.start(now);
          osc.stop(now + 0.19);
        } else if (type === 'err') {
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(220, now);
          osc.frequency.linearRampToValueAtTime(165, now + 0.18);
          gain.gain.setValueAtTime(0.06, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
          osc.start(now);
          osc.stop(now + 0.21);
        } else if (type === 'chime') {
          osc.type = 'sine';
          osc.frequency.setValueAtTime(659.25, now);
          osc.frequency.exponentialRampToValueAtTime(987.77, now + 0.35);
          gain.gain.setValueAtTime(0.07, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
          osc.start(now);
          osc.stop(now + 0.4);
        }
      } catch (_) {}
    }
  };

  // Мягкие частицы фона
  function initParticles() {
    const canvas = document.getElementById('particles-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const dots = Array.from({ length: 28 }, (_, i) => ({
      x: (i * 97) % Math.max(width, 1),
      y: (i * 61) % Math.max(height, 1),
      r: 1.5 + (i % 3),
      vy: 0.2 + (i % 4) * 0.08,
      vx: ((i % 5) - 2) * 0.08,
      alpha: 0.25 + (i % 4) * 0.12
    }));

    window.addEventListener('resize', () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    });

    function tick() {
      ctx.clearRect(0, 0, width, height);
      for (const d of dots) {
        d.x += d.vx;
        d.y -= d.vy;
        if (d.y < -10) d.y = height + 10;
        if (d.x < -10) d.x = width + 10;
        if (d.x > width + 10) d.x = -10;

        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 236, 179, ${d.alpha})`;
        ctx.fill();
      }
      requestAnimationFrame(tick);
    }
    tick();
  }

  // Состояние главы 7
  const state = {
    scene: 'intro',
    completed: false,
    dialogueQueue: [],
    onDialogueDone: null,
    mg1: {
      selectedItemId: null,
      sortedCount: 0
    },
    mg2: {
      selectedItemId: null,
      returnedCount: 0
    },
    mg3: {
      selectedItemId: null,
      placedCount: 0
    },
    twistTriggered: false
  };

  const els = {
    app: document.getElementById('game-app'),
    stageLabel: document.getElementById('hud-stage-label'),
    soundBtn: document.getElementById('btn-sound-toggle'),
    exitBtn: document.getElementById('btn-exit-chapter'),
    scenes: {
      intro: document.getElementById('scene-intro'),
      city: document.getElementById('scene-city'),
      minigame1: document.getElementById('scene-minigame1'),
      minigame2: document.getElementById('scene-minigame2'),
      minigame3: document.getElementById('scene-minigame3'),
      twist: document.getElementById('scene-twist'),
      ending: document.getElementById('scene-ending')
    },
    dialogueBox: document.getElementById('dialogue-box'),
    dialogueSpeaker: document.getElementById('dialogue-speaker'),
    dialogueText: document.getElementById('dialogue-text'),
    dialogueNext: document.getElementById('btn-dialogue-next'),
    chars: {
      Матя: document.getElementById('char-matya'),
      'Губка Боб': document.getElementById('char-spongebob'),
      Патрик: document.getElementById('char-patrick')
    },
    dragGhost: document.getElementById('drag-ghost'),
    vignette: document.getElementById('twist-vignette')
  };

  const STAGE_TITLES = {
    intro: 'Финал главы 6 — Портал',
    city: 'Город забытых вещей',
    minigame1: 'Мини-игра №1: Бюро потерянных вещей',
    minigame2: 'Мини-игра №2: Верни владельцу',
    minigame3: 'Мини-игра №3: Восстанови улицу',
    twist: 'Чужое воспоминание',
    ending: 'Финал главы 7'
  };

  function setScene(name) {
    state.scene = name;
    Object.entries(els.scenes).forEach(([key, sec]) => {
      sec.classList.toggle('scene-active', key === name);
    });
    if (els.stageLabel && STAGE_TITLES[name]) {
      els.stageLabel.textContent = STAGE_TITLES[name];
    }
  }

  function highlightSpeaker(speaker) {
    Object.entries(els.chars).forEach(([name, el]) => {
      if (el) el.classList.toggle('speaking', name === speaker);
    });
  }

  function startDialogue(lines, onDone) {
    state.dialogueQueue = lines.slice();
    state.onDialogueDone = typeof onDone === 'function' ? onDone : null;
    els.dialogueBox.classList.remove('hidden');
    showNextDialogueLine();
  }

  function showNextDialogueLine() {
    if (!state.dialogueQueue.length) {
      els.dialogueBox.classList.add('hidden');
      highlightSpeaker(null);
      const cb = state.onDialogueDone;
      state.onDialogueDone = null;
      if (cb) cb();
      return;
    }
    const item = state.dialogueQueue.shift();
    els.dialogueSpeaker.textContent = item.speaker;
    els.dialogueText.textContent = item.text;
    highlightSpeaker(item.speaker);
  }

  els.dialogueBox.addEventListener('click', showNextDialogueLine);
  els.dialogueNext.addEventListener('click', (e) => {
    e.stopPropagation();
    showNextDialogueLine();
  });

  // Звук и выход
  function refreshSoundButton() {
    els.soundBtn.textContent = Chapter7Bridge.isSoundEnabled() ? 'Звук: ВКЛ' : 'Звук: ВЫКЛ';
  }

  els.soundBtn.addEventListener('click', () => {
    Chapter7Bridge.setSoundEnabled(!Chapter7Bridge.isSoundEnabled());
    refreshSoundButton();
  });

  els.exitBtn.addEventListener('click', () => {
    Chapter7Bridge.goToMenu();
  });

  // СЦЕНА 1: Золотая карточка и портал
  const goldenCardBtn = document.getElementById('golden-card-btn');
  const portalStage = document.querySelector('.portal-stage');
  let portalActivated = false;

  goldenCardBtn.addEventListener('click', () => {
    if (portalActivated) return;
    portalActivated = true;
    goldenCardBtn.classList.add('glowing');
    portalStage.classList.add('portal-open');
    SoundFX.play('chime');

    setTimeout(() => {
      setScene('city');
      startDialogue([
        {
          speaker: 'Губка Боб',
          text: 'Невероятно! Здесь хранится всё, что когда-либо теряли!'
        },
        {
          speaker: 'Патрик',
          text: 'А если я потерял печенье, оно тоже здесь?'
        },
        {
          speaker: 'Губка Боб',
          text: 'Патрик, ты только о еде и думаешь!'
        },
        {
          speaker: 'Губка Боб',
          text: 'Смотри, Матя: одни вещи выглядят совсем новыми, а другие будто забыты уже очень давно. Поможешь навести здесь порядок?'
        }
      ], () => {
        document.getElementById('btn-to-minigame1').classList.remove('hidden');
      });
    }, 1150);
  });

  document.getElementById('btn-to-minigame1').addEventListener('click', () => {
    initMinigame1();
    setScene('minigame1');
  });

  // Универсальный перетаскиватель для мыши и сенсорных экранов
  const PointerDrag = {
    activePayload: null,
    onDrop: null,

    bind(el, payload, onDropCallback) {
      el.addEventListener('pointerdown', (e) => {
        if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
        this.activePayload = payload;
        this.onDrop = onDropCallback;
        els.dragGhost.textContent = payload.label;
        els.dragGhost.classList.remove('hidden');
        els.dragGhost.style.left = `${e.clientX}px`;
        els.dragGhost.style.top = `${e.clientY}px`;
      });
    }
  };

  window.addEventListener('pointermove', (e) => {
    if (!PointerDrag.activePayload) return;
    els.dragGhost.style.left = `${e.clientX}px`;
    els.dragGhost.style.top = `${e.clientY}px`;
  });

  window.addEventListener('pointerup', (e) => {
    if (!PointerDrag.activePayload) return;
    els.dragGhost.classList.add('hidden');
    const target = document.elementFromPoint(e.clientX, e.clientY);
    const cb = PointerDrag.onDrop;
    const payload = PointerDrag.activePayload;
    PointerDrag.activePayload = null;
    PointerDrag.onDrop = null;
    if (target && typeof cb === 'function') {
      cb(target, payload);
    }
  });

  // МИНИ-ИГРА №1: «Бюро потерянных вещей»
  const MG1_ITEMS = [
    { id: 'photo', label: 'Фотография', category: 'memories', color: '#ffd166' },
    { id: 'vinyl', label: 'Музыкальная пластинка', category: 'music', color: '#4ecdc4' },
    { id: 'toy', label: 'Игрушка', category: 'toys', color: '#ff8fab' },
    { id: 'book', label: 'Книга', category: 'memories', color: '#9b87ff' },
    { id: 'ornament', label: 'Украшение', category: 'misc', color: '#ff9f1c' },
    { id: 'clock', label: 'Часы', category: 'misc', color: '#90e0ef' }
  ];

  function initMinigame1() {
    state.mg1.selectedItemId = null;
    state.mg1.sortedCount = 0;
    document.getElementById('mg1-counter').textContent = '0';
    document.getElementById('mg1-total').textContent = String(MG1_ITEMS.length);
    document.getElementById('mg1-feedback').textContent = '';
    document.getElementById('bureau-lamp-glow').classList.remove('bright');
    document.getElementById('btn-after-mg1').classList.add('hidden');

    document.querySelectorAll('[data-cat-slots]').forEach((slot) => {
      slot.innerHTML = '';
    });

    const pool = document.getElementById('mg1-items-pool');
    pool.innerHTML = '';

    MG1_ITEMS.forEach((item) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'draggable-chip';
      btn.dataset.itemId = item.id;
      btn.innerHTML = `<span class="chip-dot" style="background:${item.color}"></span><span>${item.label}</span>`;

      btn.addEventListener('click', () => {
        pool.querySelectorAll('.draggable-chip').forEach((c) => c.classList.remove('selected'));
        btn.classList.add('selected');
        state.mg1.selectedItemId = item.id;
      });

      PointerDrag.bind(btn, item, (dropTarget, payload) => {
        const catBox = dropTarget.closest('.category-box');
        if (catBox) {
          handleMg1Sort(payload.id, catBox.dataset.category, btn, catBox);
        }
      });

      pool.appendChild(btn);
    });

    document.querySelectorAll('.category-box').forEach((catBox) => {
      catBox.onclick = () => {
        if (!state.mg1.selectedItemId) {
          setFeedback('mg1-feedback', 'Сначала выбери предмет на столе или перетащи его сюда.');
          return;
        }
        const chipEl = pool.querySelector(`[data-item-id="${state.mg1.selectedItemId}"]`);
        const itemObj = MG1_ITEMS.find((x) => x.id === state.mg1.selectedItemId);
        if (itemObj && chipEl) {
          handleMg1Sort(itemObj.id, catBox.dataset.category, chipEl, catBox);
        }
      };
    });
  }

  function handleMg1Sort(itemId, targetCategory, chipEl, catBox) {
    const item = MG1_ITEMS.find((x) => x.id === itemId);
    if (!item || chipEl.classList.contains('hidden')) return;

    if (item.category === targetCategory) {
      SoundFX.play('ok');
      chipEl.classList.add('hidden');
      chipEl.classList.remove('selected');
      state.mg1.selectedItemId = null;

      const slot = catBox.querySelector('[data-cat-slots]');
      const badge = document.createElement('span');
      badge.className = 'sorted-badge';
      badge.textContent = item.label;
      slot.appendChild(badge);

      state.mg1.sortedCount += 1;
      document.getElementById('mg1-counter').textContent = String(state.mg1.sortedCount);
      setFeedback('mg1-feedback', `Отлично! «${item.label}» на своём месте.`);

      if (state.mg1.sortedCount === MG1_ITEMS.length) {
        document.getElementById('bureau-lamp-glow').classList.add('bright');
        setFeedback('mg1-feedback', 'Порядок наведён — свет в бюро стал ярче!');
        SoundFX.play('chime');

        startDialogue([
          {
            speaker: 'Патрик',
            text: 'Я нашёл кое-что!'
          },
          {
            speaker: 'Губка Боб',
            text: 'Это музыкальная пластинка, Патрик.'
          },
          {
            speaker: 'Патрик',
            text: 'А я думал, это большая печенька.'
          }
        ], () => {
          document.getElementById('btn-after-mg1').classList.remove('hidden');
        });
      }
    } else {
      SoundFX.play('err');
      catBox.classList.add('shake-err');
      setTimeout(() => catBox.classList.remove('shake-err'), 380);
      setFeedback('mg1-feedback', `«${item.label}» лучше подойдёт для другой категории — попробуй ещё раз.`);
    }
  }

  document.getElementById('btn-after-mg1').addEventListener('click', () => {
    initMinigame2();
    setScene('minigame2');
  });

  // МИНИ-ИГРА №2: «Верни владельцу»
  const MG2_TASKS = [
    {
      id: 't-photo',
      itemLabel: 'Фотография',
      ownerId: 'o-holiday',
      ownerName: 'Житель с шарфом',
      badge: 'ШФ',
      badgeColor: '#ffd166',
      desc: 'Потерял воспоминание о празднике',
      hint: 'Подсказка: поищи того, кто утратил память о торжестве и празднике.'
    },
    {
      id: 't-vinyl',
      itemLabel: 'Музыкальная пластинка',
      ownerId: 'o-musician',
      ownerName: 'Житель с нотным ключом',
      badge: 'НК',
      badgeColor: '#4ecdc4',
      desc: 'Забыл свою любимую мелодию',
      hint: 'Подсказка: эта вещь нужна тому, кто связан с музыкой и мелодиями.'
    },
    {
      id: 't-toy',
      itemLabel: 'Игрушка',
      ownerId: 'o-child',
      ownerName: 'Малыш в колпачке',
      badge: 'МК',
      badgeColor: '#ff8fab',
      desc: 'Давно искал любимую игрушку',
      hint: 'Подсказка: посмотри на самого юного жителя, который долго скучал по игрушке.'
    },
    {
      id: 't-decor',
      itemLabel: 'Новогоднее украшение',
      ownerId: 'o-prep',
      ownerName: 'Житель с фонариком',
      badge: 'ФН',
      badgeColor: '#9b87ff',
      desc: 'Забыл о подготовке к празднику',
      hint: 'Подсказка: подумай, кому украшение поможет вспомнить о подготовке к Новому году.'
    }
  ];

  function initMinigame2() {
    state.mg2.selectedItemId = null;
    state.mg2.returnedCount = 0;
    document.getElementById('mg2-counter').textContent = '0';
    document.getElementById('mg2-total').textContent = String(MG2_TASKS.length);
    document.getElementById('mg2-feedback').textContent = '';
    document.getElementById('btn-after-mg2').classList.add('hidden');

    const itemsList = document.getElementById('mg2-items-list');
    const ownersList = document.getElementById('mg2-owners-list');
    itemsList.innerHTML = '';
    ownersList.innerHTML = '';

    MG2_TASKS.forEach((task) => {
      const itemBtn = document.createElement('button');
      itemBtn.type = 'button';
      itemBtn.className = 'draggable-chip';
      itemBtn.dataset.taskId = task.id;
      itemBtn.innerHTML = `<span class="chip-dot" style="background:${task.badgeColor}"></span><span>${task.itemLabel}</span>`;
      itemBtn.addEventListener('click', () => {
        if (itemBtn.classList.contains('hidden')) return;
        itemsList.querySelectorAll('.draggable-chip').forEach((b) => b.classList.remove('selected'));
        itemBtn.classList.add('selected');
        state.mg2.selectedItemId = task.id;
      });
      itemsList.appendChild(itemBtn);

      const ownerCard = document.createElement('button');
      ownerCard.type = 'button';
      ownerCard.className = 'owner-card';
      ownerCard.dataset.ownerId = task.ownerId;
      ownerCard.innerHTML = `
        <span class="owner-avatar" style="background:${task.badgeColor}">${task.badge}</span>
        <span>
          <span class="owner-name">${task.ownerName}</span>
          <span class="owner-desc">${task.desc}</span>
          <span class="owner-returned-tag hidden"></span>
        </span>
      `;
      ownerCard.addEventListener('click', () => {
        if (!state.mg2.selectedItemId) {
          setFeedback('mg2-feedback', 'Сначала выбери забытую вещь слева.');
          return;
        }
        const selectedTask = MG2_TASKS.find((t) => t.id === state.mg2.selectedItemId);
        const selectedChip = itemsList.querySelector(`[data-task-id="${state.mg2.selectedItemId}"]`);
        if (!selectedTask) return;

        if (selectedTask.ownerId === task.ownerId) {
          SoundFX.play('ok');
          selectedChip.classList.add('hidden');
          selectedChip.classList.remove('selected');
          state.mg2.selectedItemId = null;

          ownerCard.classList.add('returned');
          const tag = ownerCard.querySelector('.owner-returned-tag');
          tag.textContent = `Возвращено: ${selectedTask.itemLabel}`;
          tag.classList.remove('hidden');

          state.mg2.returnedCount += 1;
          document.getElementById('mg2-counter').textContent = String(state.mg2.returnedCount);
          setFeedback('mg2-feedback', `«${selectedTask.itemLabel}» вернулась к владельцу!`);

          if (state.mg2.returnedCount === MG2_TASKS.length) {
            SoundFX.play('chime');
            startDialogue([
              {
                speaker: 'Житель города',
                text: 'Я вспомнил! Мы ведь готовились к Новому году!'
              },
              {
                speaker: 'Житель города',
                text: 'Хотя… почему я снова начинаю забывать?'
              }
            ], () => {
              document.getElementById('btn-after-mg2').classList.remove('hidden');
            });
          }
        } else {
          SoundFX.play('err');
          ownerCard.classList.add('shake-err');
          setTimeout(() => ownerCard.classList.remove('shake-err'), 380);
          setFeedback('mg2-feedback', selectedTask.hint);
        }
      });

      ownersList.appendChild(ownerCard);
    });
  }

  document.getElementById('btn-after-mg2').addEventListener('click', () => {
    initMinigame3();
    setScene('minigame3');
  });

  // МИНИ-ИГРА №3: «Восстанови улицу»
  const MG3_PARTS = [
    { id: 'clock', label: 'Часы', spotLabel: 'Часы установлены' },
    { id: 'garland', label: 'Праздничная гирлянда', spotLabel: 'Гирлянда сияет' },
    { id: 'instrument', label: 'Музыкальный инструмент', spotLabel: 'Инструмент на сцене' },
    { id: 'photos', label: 'Фотографии', spotLabel: 'Фотографии на стенде' },
    { id: 'ornaments', label: 'Новогодние украшения', spotLabel: 'Украшения на месте' }
  ];

  function initMinigame3() {
    state.mg3.selectedItemId = null;
    state.mg3.placedCount = 0;
    document.getElementById('mg3-counter').textContent = '0';
    document.getElementById('mg3-total').textContent = String(MG3_PARTS.length);
    document.getElementById('mg3-feedback').textContent = '';
    document.getElementById('street-canvas').classList.remove('lit-up');
    document.getElementById('btn-after-mg3').classList.add('hidden');

    document.querySelectorAll('.street-spot').forEach((spot) => {
      spot.classList.remove('filled');
      spot.querySelector('.spot-placed').textContent = '';
    });

    const tray = document.getElementById('mg3-tray');
    tray.innerHTML = '';

    MG3_PARTS.forEach((part) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'draggable-chip';
      chip.dataset.partId = part.id;
      chip.textContent = part.label;

      chip.addEventListener('click', () => {
        if (chip.classList.contains('hidden')) return;
        tray.querySelectorAll('.draggable-chip').forEach((c) => c.classList.remove('selected'));
        chip.classList.add('selected');
        state.mg3.selectedItemId = part.id;
      });

      PointerDrag.bind(chip, part, (dropTarget, payload) => {
        const spot = dropTarget.closest('.street-spot');
        if (spot) {
          handleMg3Place(payload.id, spot.dataset.spot, chip, spot);
        }
      });

      tray.appendChild(chip);
    });

    document.querySelectorAll('.street-spot').forEach((spot) => {
      spot.onclick = () => {
        if (!state.mg3.selectedItemId) {
          setFeedback('mg3-feedback', 'Выбери предмет снизу или перетащи его на подходящее место.');
          return;
        }
        const chip = tray.querySelector(`[data-part-id="${state.mg3.selectedItemId}"]`);
        const part = MG3_PARTS.find((p) => p.id === state.mg3.selectedItemId);
        if (part && chip) {
          handleMg3Place(part.id, spot.dataset.spot, chip, spot);
        }
      };
    });
  }

  function handleMg3Place(partId, targetSpotId, chipEl, spotEl) {
    if (partId !== targetSpotId) {
      SoundFX.play('err');
      spotEl.classList.add('shake-err');
      setTimeout(() => spotEl.classList.remove('shake-err'), 380);
      setFeedback('mg3-feedback', 'Этому предмету больше подойдёт другое место на улице.');
      return;
    }

    const part = MG3_PARTS.find((p) => p.id === partId);
    if (!part || spotEl.classList.contains('filled')) return;

    SoundFX.play('ok');
    chipEl.classList.add('hidden');
    chipEl.classList.remove('selected');
    state.mg3.selectedItemId = null;

    spotEl.classList.add('filled');
    spotEl.querySelector('.spot-placed').textContent = part.spotLabel;

    state.mg3.placedCount += 1;
    document.getElementById('mg3-counter').textContent = String(state.mg3.placedCount);
    setFeedback('mg3-feedback', `${part.spotLabel}!`);

    if (state.mg3.placedCount === MG3_PARTS.length) {
      document.getElementById('street-canvas').classList.add('lit-up');
      setFeedback('mg3-feedback', 'Улица ожила: загорелись огни и вывески!');
      SoundFX.play('chime');
      setTimeout(() => {
        document.getElementById('btn-after-mg3').classList.remove('hidden');
      }, 650);
    }
  }

  document.getElementById('btn-after-mg3').addEventListener('click', () => {
    setScene('twist');
  });

  // СЦЕНА 6: Сюжетный поворот «Чужое воспоминание»
  const relicBtn = document.getElementById('mysterious-relic-btn');
  const twistEchoBox = document.getElementById('twist-echo-box');
  const twistLine1 = document.getElementById('twist-line-1');
  const twistLine2 = document.getElementById('twist-line-2');

  relicBtn.addEventListener('click', () => {
    if (state.twistTriggered) return;
    state.twistTriggered = true;

    els.vignette.classList.add('active');
    SoundFX.play('err');
    twistEchoBox.classList.remove('hidden');
    twistLine1.textContent = 'ТЫ ТОЖЕ НАЧИНАЕШЬ ЗАБЫВАТЬ';
    twistLine2.textContent = '';

    setTimeout(() => {
      twistLine2.textContent = 'СКОРО ТЫ НЕ ВСПОМНИШЬ, ЗАЧЕМ ПРИШЛА';
    }, 1150);

    setTimeout(() => {
      els.vignette.classList.remove('active');
      startDialogue([
        {
          speaker: 'Губка Боб',
          text: 'Матя?.. Что это значит?'
        },
        {
          speaker: 'Патрик',
          text: 'Подождите… А мы вообще зачем сюда пришли?'
        },
        {
          speaker: 'Губка Боб',
          text: 'Патрик, мы пришли вернуть Новый год!'
        },
        {
          speaker: 'Патрик',
          text: 'ТОЧНО! Я ВСПОМНИЛ!'
        },
        {
          speaker: 'Губка Боб',
          text: 'Похоже, кто-то скрытный стирает воспоминания не только о празднике, но и о нас самих…'
        }
      ], () => {
        document.getElementById('btn-to-ending').classList.remove('hidden');
      });
    }, 2600);
  });

  document.getElementById('btn-to-ending').addEventListener('click', () => {
    setScene('ending');
    SoundFX.play('chime');
    startDialogue([
      {
        speaker: 'Губка Боб',
        text: 'Матя, кажется, мы нашли ещё один след. Но мне совсем не нравится, куда он нас ведёт…'
      },
      {
        speaker: 'Патрик',
        text: 'А там хотя бы будет еда?'
      },
      {
        speaker: 'Губка Боб',
        text: 'ПАТРИК!'
      }
    ], () => {
      document.getElementById('btn-show-summary').classList.remove('hidden');
    });
  });

  document.getElementById('btn-show-summary').addEventListener('click', () => {
    state.completed = true;
    Chapter7Bridge.saveChapterProgress({
      chapter: 7,
      title: 'Город забытых вещей',
      completed: true,
      nextChapter: 'Место, которого не должно существовать',
      timestamp: Date.now()
    });
    document.getElementById('ending-card-view').classList.add('hidden');
    document.getElementById('ending-summary-view').classList.remove('hidden');
  });

  document.getElementById('btn-next-chapter').addEventListener('click', () => {
    Chapter7Bridge.goToNextChapter();
  });

  document.getElementById('btn-replay-ch7').addEventListener('click', () => {
    portalActivated = false;
    state.twistTriggered = false;
    goldenCardBtn.classList.remove('glowing');
    portalStage.classList.remove('portal-open');
    document.getElementById('btn-to-minigame1').classList.add('hidden');
    document.getElementById('twist-echo-box').classList.add('hidden');
    document.getElementById('btn-to-ending').classList.add('hidden');
    document.getElementById('btn-show-summary').classList.add('hidden');
    document.getElementById('ending-summary-view').classList.add('hidden');
    document.getElementById('ending-card-view').classList.remove('hidden');
    setScene('intro');
  });

  function setFeedback(elId, msg) {
    const el = document.getElementById(elId);
    if (el) el.textContent = msg;
  }

  // Старт главы
  refreshSoundButton();
  initParticles();
  setScene('intro');
})();