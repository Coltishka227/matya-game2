"use strict";

(() => {
  const KEY = "matya-ch38";
  const $ = (s) => document.querySelector(s);
  const cv = $("#cv");
  const ctx = cv.getContext("2d");

  const ui = {
    menu: $("#menu"), bStart: $("#bStart"), bNew: $("#bNew"), bMenuBack: $("#bMenuBack"), oAnim: $("#oAnim"),
    gameWrap: $("#gameWrap"), epLabel: $("#epLabel"), goal: $("#goal"),
    hintBar: $("#hintBar"), dlgBox: $("#dlgBox"), dlgWho: $("#dlgWho"), dlgText: $("#dlgText"),
    overlay: $("#overlay"), modalBody: $("#modalBody"), bCloseModal: $("#bCloseModal"),
    btnPause: $("#btnPause"), btnInv: $("#btnInv"), toast: $("#toast"),
    touch: $("#touch"), joyBase: $("#joyBase"), joyKnob: $("#joyKnob"), tAct: $("#tAct"), tInv: $("#tInv")
  };

  const defaultState = () => ({ ep: 1, anim: true, inv: [], data: {} });
  let st = defaultState();
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && typeof s === "object") st = { ...defaultState(), ...s, inv: Array.isArray(s.inv) ? s.inv : [] };
  } catch { /* */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* */ } };

  const EPISODES = {
    1: { name: "Добро пожаловать в Понивиль", goal: "Познакомься с Пинки Пай и осмотри Sugarcube Corner (E)." },
    2: { name: "Пропавшие украшения", goal: "Найди 3 пропавших украшения по Понивилю и укрась площадь." },
    3: { name: "Сладкая проблема", goal: "Собери 3 ингредиента на кухне и приготовь праздничный торт с Пинки." },
    4: { name: "Магия пропадает", goal: "Поговори с пони, собери 3 фрагмента энергии и проверь терминал." },
    5: { name: "Самый важный праздник", goal: "Реши 3 магические головоломки и восстанови праздничную магию." },
    6: { name: "Праздник для всех", goal: "Поучаствуй в празднике, сделай фото и войди в новый портал." }
  };

  /* ---------- Персонажи MLP ---------- */
  const PONIES = {
    pinkie: { name: "Пинки Пай", body: "#ff80ab", mane: "#ec407a", eye: "#29b6f6" },
    twilight: { name: "Твайлайт Спаркл", body: "#ce93d8", mane: "#4a148c", eye: "#7b1fa2", horn: true },
    rainbow: { name: "Рэйнбоу Дэш", body: "#4fc3f7", mane: "#ff5252", eye: "#e91e63", wing: true },
    flutter: { name: "Флаттершай", body: "#fff59d", mane: "#f48fb1", eye: "#26a69a", wing: true },
    rarity: { name: "Рарити", body: "#f5f5f5", mane: "#6a1b9a", eye: "#1e88e5", horn: true },
    apple: { name: "Эпплджек", body: "#ffb74d", mane: "#ffe082", eye: "#43a047", hat: true }
  };

  let worldW = 1800, worldH = 950;
  let walls = [];
  let npcs = [];
  let objects = [];
  let camX = 0, camY = 0;
  let running = false, paused = false, lastT = 0;
  let toastT = 0;

  const player = { x: 220, y: 520, vx: 0, vy: 0, dir: 1, anim: "idle", mood: "", moodT: 0 };

  /* ---------- Диалоги ---------- */
  let dlgQueue = [], dlgCb = null, dlgStr = "", dlgIdx = 0, dlgTimer = 0;
  function startDialogue(lines, cb) {
    dlgQueue = [...lines];
    dlgCb = cb || null;
    paused = true;
    nextDlgLine();
  }
  function nextDlgLine() {
    if (dlgQueue.length === 0) {
      ui.dlgBox.hidden = true;
      paused = false;
      if (dlgCb) { const c = dlgCb; dlgCb = null; c(); }
      return;
    }
    const cur = dlgQueue.shift();
    ui.dlgWho.textContent = cur.who;
    dlgStr = cur.text;
    dlgIdx = 0;
    ui.dlgText.textContent = "";
    ui.dlgBox.hidden = false;
  }
  function advanceDialogue() {
    if (ui.dlgBox.hidden) return;
    if (dlgIdx < dlgStr.length) {
      dlgIdx = dlgStr.length;
      ui.dlgText.textContent = dlgStr;
    } else {
      nextDlgLine();
    }
  }
  ui.dlgBox.onclick = advanceDialogue;

  function toast(txt) {
    ui.toast.textContent = txt;
    ui.toast.classList.add("show");
    clearTimeout(toastT);
    toastT = setTimeout(() => ui.toast.classList.remove("show"), 2600);
  }
  function addItem(name) {
    if (!st.inv.includes(name)) { st.inv.push(name); save(); }
  }
  function showModal(html) {
    paused = true;
    ui.modalBody.innerHTML = html;
    ui.overlay.hidden = false;
  }
  function closeModal() {
    ui.overlay.hidden = true;
    paused = false;
  }

  /* ---------- Генерация 6 эпизодов ---------- */
  function buildEpisode(ep) {
    walls = [
      { x: 0, y: 0, w: worldW, h: 90, col: "#7e57c2" },
      { x: 160, y: 150, w: 300, h: 170, col: "#ff80ab", label: "Sugarcube Corner" },
      { x: 1180, y: 150, w: 320, h: 180, col: "#9575cd", label: "Библиотека / Замок" }
    ];
    npcs = [];
    objects = [];
    st.data = st.data || {};
    player.x = 220; player.y = 520;

    if (ep === 1) {
      npcs.push({ id: "pinkie", ...PONIES.pinkie, x: 520, y: 480, vx: 35, minX: 460, maxX: 620, act: () => {
        startDialogue([
          { who: "Пинки Пай", text: "Ура!! Новая гостья! Я Пинки Пай, и мы готовим самый большой праздник в Понивиле!" },
          { who: "Матя", text: "Привет, Пинки! Я Матя. Но почему праздничные огни вдруг замерцали?" },
          { who: "Пинки Пай", text: "Ой! Осмотри сладости у Sugarcube Corner, а потом пойдём готовить площадь!" }
        ], () => { st.data.metPinkie = true; save(); });
      }});
      objects.push(
        { id: "cake", x: 310, y: 360, label: "Праздничный стенд со сладостями", col: "#f48fb1", act: () => {
          st.data.sawCake = true; save();
          toast("Матя осмотрела сладости! Праздничные огни странно мигнули...");
        }},
        { id: "next1", x: 1520, y: 500, label: "Площадь Понивиля (Эпизод 2)", col: "#ab47bc", portal: true, act: () => {
          if (!st.data.metPinkie) return toast("Сначала познакомься с Пинки Пай!");
          advanceEp(2, "Пинки обнаружила, что часть украшений пропала!");
        }}
      );
    } else if (ep === 2) {
      const decs = st.data.decs || [];
      const pickDec = (id, name) => {
        if (!decs.includes(id)) { decs.push(id); st.data.decs = decs; addItem(name); toast(`Найдено: ${name} (${decs.length}/3)`); }
        else toast("Уже собрано.");
      };
      objects.push(
        { id: "d1", x: 380, y: 700, label: "Ленточка праздника", col: "#ff4081", act: () => pickDec("d1", "Ленточка") },
        { id: "d2", x: 960, y: 260, label: "Воздушный шарик", col: "#ffd54f", act: () => pickDec("d2", "Шарик") },
        { id: "d3", x: 1440, y: 740, label: "Гирлянда звёзд", col: "#4fc3f7", act: () => pickDec("d3", "Гирлянда") },
        { id: "board", x: 860, y: 520, label: "Украсить площадь", col: "#ec407a", portal: true, act: () => {
          if (decs.length < 3) return toast(`Собери все 3 украшения (${decs.length}/3)`);
          showModal(`<h2>Украшение площади</h2><p>Выбери, куда повесить украшения:</p>
            <div class="grid-cards">
              <button class="card-btn" id="decA">На арку площади</button>
              <button class="card-btn" id="decB">Вокруг Sugarcube Corner</button>
            </div>`);
          $("#decA").onclick = $("#decB").onclick = () => { closeModal(); advanceEp(3, "Площадь украшена! Пора на кухню к Пинки."); };
        }}
      );
      npcs.push({ id: "pinkie", ...PONIES.pinkie, x: 760, y: 500, vx: 0, act: () => toast("Пинки: «Нам нужно 3 украшения, и площадь снова засияет!»") });
    } else if (ep === 3) {
      const ing = st.data.ing || [];
      const pickIng = (id, name) => {
        if (!ing.includes(id)) { ing.push(id); st.data.ing = ing; addItem(name); toast(`Ингредиент: ${name} (${ing.length}/3)`); }
      };
      objects.push(
        { id: "i1", x: 320, y: 400, label: "Мука", col: "#fff", act: () => pickIng("i1", "Мука") },
        { id: "i2", x: 640, y: 680, label: "Сахарная пудра", col: "#f8bbd0", act: () => pickIng("i2", "Сахар") },
        { id: "i3", x: 1120, y: 420, label: "Клубника", col: "#ef5350", act: () => pickIng("i3", "Клубника") },
        { id: "oven", x: 860, y: 460, label: "Плита Sugarcube Corner", col: "#ff7043", portal: true, act: () => {
          if (ing.length < 3) return toast(`Собери все 3 ингредиента (${ing.length}/3)`);
          let step = 0;
          showModal(`<h2>Приготовление торта</h2><p>Нажимай ингредиенты по порядку: 1. Мука → 2. Сахар → 3. Клубника</p>
            <div class="grid-cards">
              <button class="card-btn" data-s="0">1. Мука</button>
              <button class="card-btn" data-s="1">2. Сахар</button>
              <button class="card-btn" data-s="2">3. Клубника</button>
            </div><p id="cookStatus">Шаг 1/3</p>`);
          ui.modalBody.querySelectorAll("[data-s]").forEach((b) => {
            b.onclick = () => {
              if (Number(b.dataset.s) === step) {
                b.classList.add("ok"); step++;
                $("#cookStatus").textContent = step < 3 ? `Шаг ${step + 1}/3` : "Торт готов! Обнаружен странный символ в рецепте!";
                if (step === 3) setTimeout(() => { closeModal(); advanceEp(4, "Магия Понивиля начинает пропадать!"); }, 900);
              } else toast("Неверный порядок!");
            };
          });
        }}
      );
    } else if (ep === 4) {
      npcs.push(
        { id: "twilight", ...PONIES.twilight, x: 520, y: 420, vx: 0, act: () => toast("Твайлайт: «Неизвестный сигнал нарушает магию! Собери 3 фрагмента.»") },
        { id: "rainbow", ...PONIES.rainbow, x: 820, y: 360, vx: 60, minX: 740, maxX: 980, act: () => toast("Рэйнбоу Дэш: «Я проверила небо — там странные искры!»") },
        { id: "flutter", ...PONIES.flutter, x: 460, y: 690, vx: 0, act: () => toast("Флаттершай: «Зверушки тоже почувствовали помехи...»") },
        { id: "rarity", ...PONIES.rarity, x: 1080, y: 650, vx: 0, act: () => toast("Рарити: «Мои кристаллы потеряли блеск!»") },
        { id: "apple", ...PONIES.apple, x: 1350, y: 520, vx: 0, act: () => toast("Эпплджек: «Держись, Матя, мы разберёмся!»") }
      );
      const frags = st.data.frags || [];
      const pickFrag = (id) => {
        if (!frags.includes(id)) { frags.push(id); st.data.frags = frags; addItem("Фрагмент энергии"); toast(`Фрагмент энергии (${frags.length}/3)`); }
      };
      objects.push(
        { id: "f1", x: 300, y: 640, label: "Фрагмент энергии", col: "#80ffdb", act: () => pickFrag("f1") },
        { id: "f2", x: 900, y: 740, label: "Фрагмент энергии", col: "#80ffdb", act: () => pickFrag("f2") },
        { id: "f3", x: 1460, y: 390, label: "Фрагмент энергии", col: "#80ffdb", act: () => pickFrag("f3") },
        { id: "term", x: 1320, y: 370, label: "Старый терминал", col: "#4a148c", portal: true, act: () => {
          if (frags.length < 3) return toast(`Найди все 3 фрагмента (${frags.length}/3)`);
          showModal(`<div class="term-box">PONYVILLE STATUS: UNSTABLE\nMAGIC SIGNATURE: UNKNOWN\nPLAYER: MATYA\nDIMENSIONAL SIGNAL: ACTIVE</div>
            <button class="act" id="goEp5" style="width:100%;margin-top:12px">Восстановить магию (Эпизод 5)</button>`);
          $("#goEp5").onclick = () => { closeModal(); advanceEp(5, "Пора восстановить три магических источника!"); };
        }}
      );
    } else if (ep === 5) {
      const puz = st.data.puz || {};
      const checkAll = () => {
        if (puz.p1 && puz.p2 && puz.p3) {
          advanceEp(6, "Праздничная магия полностью восстановлена!");
        }
      };
      objects.push(
        { id: "pz1", x: 460, y: 480, label: "Головоломка 1: Символы", col: "#ab47bc", act: () => {
          let seq = 0;
          showModal(`<h2>1. Магические символы</h2><p>Нажми в порядке: ★ → ◆ → ●</p><div class="grid-cards">
            <button class="card-btn" data-v="0">★ Звезда</button><button class="card-btn" data-v="1">◆ Кристалл</button><button class="card-btn" data-v="2">● Сфера</button></div>`);
          ui.modalBody.querySelectorAll("[data-v]").forEach((b) => {
            b.onclick = () => {
              if (Number(b.dataset.v) === seq) { b.classList.add("ok"); seq++; if (seq === 3) { puz.p1 = true; st.data.puz = puz; save(); closeModal(); toast("Источник 1 активирован!"); checkAll(); } }
              else toast("Начни со ★");
            };
          });
        }},
        { id: "pz2", x: 860, y: 480, label: "Головоломка 2: Кристаллы", col: "#26c6da", act: () => {
          showModal(`<h2>2. Соедини кристаллы</h2><p>Активируй все 3 кристалла:</p><div class="grid-cards">
            <button class="card-btn" data-c="1">Кристалл 1</button><button class="card-btn" data-c="2">Кристалл 2</button><button class="card-btn" data-c="3">Кристалл 3</button></div>`);
          let cnt = 0;
          ui.modalBody.querySelectorAll("[data-c]").forEach((b) => {
            b.onclick = () => { if (!b.classList.contains("ok")) { b.classList.add("ok"); cnt++; if (cnt === 3) { puz.p2 = true; st.data.puz = puz; save(); closeModal(); toast("Источник 2 активирован!"); checkAll(); } } };
          });
        }},
        { id: "pz3", x: 1260, y: 480, label: "Головоломка 3: Механизм", col: "#ffca28", act: () => {
          showModal(`<h2>3. Праздничный механизм</h2><p>Выстави частоту магии на 100%:</p><button class="act" id="tuneOk" style="width:100%">Синхронизировать 100%</button>`);
          $("#tuneOk").onclick = () => { puz.p3 = true; st.data.puz = puz; save(); closeModal(); toast("Источник 3 активирован!"); checkAll(); };
        }}
      );
    } else if (ep === 6) {
      Object.entries(PONIES).forEach(([id, p], i) => {
        npcs.push({ id, ...p, x: 460 + i * 150, y: 500, vx: 0, act: () => toast(`${p.name}: «С праздником, Матя! Дружба — это чудо!»`) });
      });
      objects.push(
        { id: "photo", x: 840, y: 620, label: "Сделать общее фото", col: "#ff80ab", act: () => {
          st.data.photo = true; save(); toast("Щёлк! Памятное фото с пони сделано!");
        }},
        { id: "finPortal", x: 1480, y: 480, label: "Портал в следующую вселенную", col: "#7c4dff", portal: true, act: () => {
          showModal(`<div class="term-box">PONYVILLE: HAPPY\nFESTIVAL: COMPLETED\nMAGIC SYSTEM: RESTORED\nUNKNOWN SIGNAL: DETECTED\nNEXT DESTINATION: UNKNOWN\nCHAPTER 38 COMPLETED\nFRIENDSHIP MAKES MAGIC!</div>
            <button class="act" id="goCh39" style="width:100%;margin-top:12px">Перейти к главе 39</button>
            <button class="act ghost" id="goMenu" style="width:100%;margin-top:8px">В главное меню</button>`);
          $("#goCh39").onclick = () => { location.href = "../chapter39/index.html"; };
          $("#goMenu").onclick = () => { location.href = "../index.html"; };
        }}
      );
    }
    ui.epLabel.textContent = `Эпизод ${ep}/6`;
    ui.goal.textContent = EPISODES[ep].goal;
  }

  function advanceEp(nextEp, msg) {
    st.ep = nextEp;
    st.data = {};
    save();
    buildEpisode(nextEp);
    toast(msg);
  }

  /* ---------- Отрисовка ---------- */
  function drawMatya() {
    const x = Math.round(player.x - camX), y = Math.round(player.y - camY);
    const t = performance.now() / 1000;
    const bob = player.anim === "walk" ? Math.abs(Math.sin(t * 10)) * 4 : Math.sin(t * 3) * 1.5;
    ctx.save();
    ctx.translate(x, y - bob);
    if (player.dir < 0) ctx.scale(-1, 1);
    ctx.fillStyle = "rgba(0,0,0,0.2)"; ctx.beginPath(); ctx.ellipse(0, 6 + bob, 16, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#3b2d4c"; ctx.fillRect(-9, -14, 7, 16); ctx.fillRect(2, -14, 7, 16);
    ctx.fillStyle = "#ff4d9a"; ctx.fillRect(-12, -34, 24, 20);
    ctx.fillStyle = "#ffd54f"; ctx.fillRect(-3, -27, 6, 6);
    ctx.fillStyle = "#c9a66b"; ctx.beginPath(); ctx.arc(0, -44, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#f5d0b0"; ctx.beginPath(); ctx.arc(2, -43, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#5d4037"; ctx.fillRect(0, -46, 3, 4); ctx.fillRect(6, -46, 3, 4);
    ctx.fillStyle = "#e53935"; ctx.fillRect(-10, -59, 20, 7);
    ctx.fillStyle = "#fff"; ctx.fillRect(-11, -54, 22, 4);
    ctx.fillStyle = "#ffd54f"; ctx.beginPath(); ctx.arc(0, -61, 4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawPony(p) {
    const x = Math.round(p.x - camX), y = Math.round(p.y - camY);
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = p.body; ctx.fillRect(-16, -24, 32, 18);
    ctx.fillRect(-14, -6, 6, 12); ctx.fillRect(8, -6, 6, 12);
    ctx.beginPath(); ctx.arc(10, -30, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = p.mane; ctx.fillRect(2, -44, 14, 8); ctx.fillRect(-18, -24, 8, 14);
    ctx.fillStyle = p.eye; ctx.fillRect(12, -33, 4, 4);
    if (p.horn) { ctx.fillStyle = p.body; ctx.beginPath(); ctx.moveTo(10, -42); ctx.lineTo(14, -54); ctx.lineTo(18, -42); ctx.fill(); }
    ctx.fillStyle = "#fff"; ctx.font = "bold 12px Nunito"; ctx.textAlign = "center"; ctx.fillText(p.name, 0, -56);
    ctx.restore();
  }

  function render() {
    ctx.fillStyle = st.ep === 4 ? "#5e35b1" : "#8ce0ff";
    ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.fillStyle = "#81c784";
    ctx.fillRect(0, 90 - camY, worldW, worldH);

    for (const w of walls) {
      ctx.fillStyle = w.col;
      ctx.fillRect(w.x - camX, w.y - camY, w.w, w.h);
      if (w.label) {
        ctx.fillStyle = "#fff"; ctx.font = "bold 16px Nunito"; ctx.textAlign = "center";
        ctx.fillText(w.label, w.x + w.w / 2 - camX, w.y + w.h / 2 - camY);
      }
    }

    for (const o of objects) {
      const ox = o.x - camX, oy = o.y - camY;
      ctx.fillStyle = o.col;
      ctx.beginPath(); ctx.arc(ox, oy, o.portal ? 22 : 14, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.stroke();
    }

    npcs.forEach(drawPony);
    drawMatya();
  }

  function update(dt) {
    if (paused) return;
    let dx = (keys.d || keys.ArrowRight ? 1 : 0) - (keys.a || keys.ArrowLeft ? 1 : 0);
    let dy = (keys.s || keys.ArrowDown ? 1 : 0) - (keys.w || keys.ArrowUp ? 1 : 0);
    if (Math.hypot(joyX, joyY) > 0.2) { dx = joyX; dy = joyY; }
    const len = Math.hypot(dx, dy);
    if (len > 0) {
      dx /= len; dy /= len;
      player.dir = dx >= 0 ? 1 : -1;
      player.anim = "walk";
      const nx = Math.max(30, Math.min(worldW - 30, player.x + dx * 220 * dt));
      const ny = Math.max(120, Math.min(worldH - 30, player.y + dy * 220 * dt));
      if (!walls.some((w) => nx > w.x - 14 && nx < w.x + w.w + 14 && ny > w.y && ny < w.y + w.h + 14)) {
        player.x = nx; player.y = ny;
      }
    } else {
      player.anim = "idle";
    }

    for (const n of npcs) {
      if (n.vx) {
        n.x += n.vx * dt;
        if (n.x < n.minX || n.x > n.maxX) n.vx *= -1;
      }
    }

    const near = [...npcs, ...objects].find((o) => Math.hypot(o.x - player.x, o.y - player.y) < 68);
    if (near) {
      ui.hintBar.textContent = `${near.label || near.name} — нажми E`;
      ui.hintBar.hidden = false;
    } else {
      ui.hintBar.hidden = true;
    }

    camX = Math.max(0, Math.min(worldW - cv.width, player.x - cv.width / 2));
    camY = Math.max(0, Math.min(worldH - cv.height, player.y - cv.height / 2));
  }

  function interact() {
    if (paused) { advanceDialogue(); return; }
    const near = [...npcs, ...objects].find((o) => Math.hypot(o.x - player.x, o.y - player.y) < 68);
    if (near && near.act) near.act();
  }

  /* ---------- Ввод и меню ---------- */
  const keys = {};
  let joyX = 0, joyY = 0, joyOn = false;

  addEventListener("keydown", (e) => {
    keys[e.key] = true; keys[e.key.toLowerCase()] = true;
    if (!running) return;
    if (e.key === "Escape") {
      if (!ui.overlay.hidden) closeModal();
      else {
        showModal(`<h2>Пауза</h2><p>Эпизод ${st.ep}/6: ${EPISODES[st.ep].name}</p>
          <button class="act" id="pRes" style="width:100%;margin-bottom:8px">Продолжить</button>
          <button class="act ghost" id="pMenu" style="width:100%">В главное меню</button>`);
        $("#pRes").onclick = closeModal;
        $("#pMenu").onclick = () => { location.href = "../index.html"; };
      }
    } else if (e.key.toLowerCase() === "e" || e.key.toLowerCase() === "у" || e.key === " ") {
      interact();
    }
  });
  addEventListener("keyup", (e) => { keys[e.key] = false; keys[e.key.toLowerCase()] = false; });

  ui.joyBase.addEventListener("pointerdown", () => { joyOn = true; });
  addEventListener("pointermove", (e) => {
    if (!joyOn) return;
    const r = ui.joyBase.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    const d = Math.min(32, Math.hypot(dx, dy)), a = Math.atan2(dy, dx);
    joyX = (Math.cos(a) * d) / 32; joyY = (Math.sin(a) * d) / 32;
    ui.joyKnob.style.transform = `translate(${Math.cos(a) * d}px,${Math.sin(a) * d}px)`;
  });
  addEventListener("pointerup", () => { joyOn = false; joyX = 0; joyY = 0; ui.joyKnob.style.transform = ""; });

  ui.tAct.onclick = interact;
  ui.tInv.onclick = ui.btnInv.onclick = () => {
    showModal(`<h2>Инвентарь Мати</h2><p>${st.inv.length ? st.inv.join(", ") : "Пока пусто"}</p>`);
  };
  ui.btnPause.onclick = () => dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
  ui.bCloseModal.onclick = closeModal;

  function resize() { cv.width = innerWidth; cv.height = innerHeight; }
  addEventListener("resize", resize); resize();

  if (st.ep > 1 || st.inv.length > 0) { ui.bStart.textContent = "Продолжить"; ui.bNew.hidden = false; }
  ui.oAnim.checked = st.anim;
  ui.oAnim.onchange = () => { st.anim = ui.oAnim.checked; document.body.classList.toggle("no-anim", !st.anim); save(); };

  function start(reset) {
    if (reset) { st = defaultState(); save(); }
    ui.menu.hidden = true; ui.gameWrap.hidden = false;
    if ("ontouchstart" in window || navigator.maxTouchPoints > 0) ui.touch.hidden = false;
    buildEpisode(st.ep);
    running = true;
  }
  ui.bStart.onclick = () => start(false);
  ui.bNew.onclick = () => start(true);
  ui.bMenuBack.onclick = () => { location.href = "../index.html"; };

  function loop(t) {
    const dt = Math.min(0.033, (t - lastT) / 1000 || 0);
    lastT = t;
    if (running) { update(dt); render(); }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
