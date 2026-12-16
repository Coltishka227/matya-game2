"use strict";

(() => {
  const KEY = "matya-ch39";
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
    1: { name: "Новые соседи", goal: "Познакомься с Шейком, Фрайлоком, Митвадом и Карлом, затем поговори с Шейком." },
    2: { name: "Гениальный план Шейка", goal: "Найди 2 предмета для плана Шейка и проверь, что из этого выйдет." },
    3: { name: "Эксперимент Фрайлока", goal: "Найди 3 детали для Фрайлока и собери лабораторный прибор." },
    4: { name: "Карл больше не удивляется", goal: "Обыщи пригород, найди 3 части устройства и проверь экран наблюдения." },
    5: { name: "Самый плохой эксперимент", goal: "Реши 3 головоломки, чтобы отключить неизвестный сигнал." },
    6: { name: "Обычный день", goal: "Попрощайся с соседями, забери сувенир и войди в портал." }
  };

  let worldW = 1750, worldH = 920;
  let walls = [], npcs = [], objects = [];
  let camX = 0, camY = 0, running = false, paused = false, lastT = 0, toastT = 0;
  const player = { x: 240, y: 540, dir: 1, anim: "idle" };

  let dlgQueue = [], dlgCb = null, dlgStr = "", dlgIdx = 0;
  function startDialogue(lines, cb) { dlgQueue = [...lines]; dlgCb = cb || null; paused = true; nextDlg(); }
  function nextDlg() {
    if (!dlgQueue.length) { ui.dlgBox.hidden = true; paused = false; if (dlgCb) { const c = dlgCb; dlgCb = null; c(); } return; }
    const cur = dlgQueue.shift();
    ui.dlgWho.textContent = cur.who; dlgStr = cur.text; dlgIdx = 0; ui.dlgText.textContent = ""; ui.dlgBox.hidden = false;
  }
  function advanceDlg() {
    if (ui.dlgBox.hidden) return;
    if (dlgIdx < dlgStr.length) { dlgIdx = dlgStr.length; ui.dlgText.textContent = dlgStr; } else nextDlg();
  }
  ui.dlgBox.onclick = advanceDlg;

  function toast(t) { ui.toast.textContent = t; ui.toast.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(() => ui.toast.classList.remove("show"), 2600); }
  function addItem(n) { if (!st.inv.includes(n)) { st.inv.push(n); save(); } }
  function showModal(html) { paused = true; ui.modalBody.innerHTML = html; ui.overlay.hidden = false; }
  function closeModal() { ui.overlay.hidden = true; paused = false; }

  function buildEpisode(ep) {
    walls = [
      { x: 0, y: 0, w: worldW, h: 80, col: "#546e7a" },
      { x: 180, y: 140, w: 420, h: 200, col: "#ffe082", label: "Дом Aqua Teens" },
      { x: 1080, y: 140, w: 360, h: 200, col: "#b0bec5", label: "Дом Карла" }
    ];
    npcs = []; objects = []; st.data = st.data || {};
    player.x = 240; player.y = 540;

    if (ep === 1) {
      npcs.push(
        { id: "shake", name: "Мастер Шейк", x: 460, y: 460, act: () => {
          startDialogue([
            { who: "Мастер Шейк", text: "Эй, ты! Я здесь главный, а это мой особняк. Хочешь увидеть мой гениальный план?" },
            { who: "Матя", text: "Привет! Я просто ищу, куда ведёт сигнал..." }
          ], () => { st.data.shake = true; save(); });
        }},
        { id: "frylock", name: "Фрайлок", x: 640, y: 440, act: () => { st.data.fry = true; save(); toast("Фрайлок: «Не слушай Шейка, лучше осмотри приборы.»"); } },
        { id: "meatwad", name: "Митвад", x: 540, y: 600, act: () => { st.data.meat = true; save(); toast("Митвад: «Привет! Хочешь, я превращусь в машинку?»"); } },
        { id: "carl", name: "Карл", x: 1180, y: 450, act: () => { st.data.carl = true; save(); toast("Карл: «Только не паркуйтесь у моего бассейна!»"); } }
      );
      objects.push({ id: "next1", x: 850, y: 520, label: "Начать план Шейка (Эпизод 2)", col: "#ffeb3b", portal: true, act: () => {
        if (!st.data.shake) return toast("Сначала поговори с Мастер Шейком!");
        advanceEp(2, "Мастер Шейк объявляет свой гениальный план!");
      }});
    } else if (ep === 2) {
      const items = st.data.items || [];
      const pick = (id, name) => { if (!items.includes(id)) { items.push(id); st.data.items = items; addItem(name); toast(`Найдено: ${name} (${items.length}/2)`); } };
      objects.push(
        { id: "p1", x: 360, y: 680, label: "Батарейка Шейка", col: "#ff7043", act: () => pick("p1", "Батарейка") },
        { id: "p2", x: 1260, y: 620, label: "Магнит", col: "#42a5f5", act: () => pick("p2", "Магнит") },
        { id: "plan", x: 580, y: 460, label: "Запустить план Шейка", col: "#e53935", portal: true, act: () => {
          if (items.length < 2) return toast(`Найди 2 предмета (${items.length}/2)`);
          startDialogue([
            { who: "Мастер Шейк", text: "Включаю! Сейчас я стану миллионером!" },
            { who: "Фрайлок", text: "Шейк, это просто старый тостер с магнитом... БАБАХ!" }
          ], () => advanceEp(3, "После взрыва появилось странное устройство!"));
        }}
      );
      npcs.push({ id: "shake", name: "Мастер Шейк", x: 500, y: 440, act: () => toast("Шейк: «Быстрее неси детали!»") });
    } else if (ep === 3) {
      const parts = st.data.parts || [];
      const pick = (id, name) => { if (!parts.includes(id)) { parts.push(id); st.data.parts = parts; addItem(name); toast(`Деталь: ${name} (${parts.length}/3)`); } };
      objects.push(
        { id: "d1", x: 320, y: 440, label: "Антенна", col: "#26c6da", act: () => pick("d1", "Антенна") },
        { id: "d2", x: 760, y: 700, label: "Плата", col: "#66bb6a", act: () => pick("d2", "Плата") },
        { id: "d3", x: 1380, y: 440, label: "Кабель", col: "#ffa726", act: () => pick("d3", "Кабель") },
        { id: "lab", x: 640, y: 440, label: "Собрать прибор Фрайлока", col: "#ab47bc", portal: true, act: () => {
          if (parts.length < 3) return toast(`Собери 3 детали (${parts.length}/3)`);
          showModal(`<h2>Лаборатория Фрайлока</h2><p>Подключи все 3 детали:</p><div class="grid-cards">
            <button class="card-btn" data-c="1">Антенна</button><button class="card-btn" data-c="2">Плата</button><button class="card-btn" data-c="3">Кабель</button></div>`);
          let cnt = 0;
          ui.modalBody.querySelectorAll("[data-c]").forEach((b) => {
            b.onclick = () => { if (!b.classList.contains("ok")) { b.classList.add("ok"); cnt++; if (cnt === 3) { closeModal(); advanceEp(4, "Митвад случайно нажал кнопку, и на улице начались странности!"); } } };
          });
        }}
      );
      npcs.push({ id: "frylock", name: "Фрайлок", x: 560, y: 440, act: () => toast("Фрайлок: «Мне нужны 3 детали для анализа сигнала.»") });
    } else if (ep === 4) {
      const dev = st.data.dev || [];
      const pick = (id) => { if (!dev.includes(id)) { dev.push(id); st.data.dev = dev; addItem("Часть устройства"); toast(`Найдена часть (${dev.length}/3)`); } };
      npcs.push({ id: "carl", name: "Карл", x: 1120, y: 480, act: () => toast("Карл: «Опять у вас во дворе что-то светится! Я уже даже не удивляюсь.»") });
      objects.push(
        { id: "u1", x: 400, y: 740, label: "Часть устройства 1", col: "#69f0ae", act: () => pick("u1") },
        { id: "u2", x: 900, y: 380, label: "Часть устройства 2", col: "#69f0ae", act: () => pick("u2") },
        { id: "u3", x: 1460, y: 680, label: "Часть устройства 3", col: "#69f0ae", act: () => pick("u3") },
        { id: "scr", x: 1240, y: 420, label: "Экран наблюдения", col: "#ffeb3b", portal: true, act: () => {
          if (dev.length < 3) return toast(`Найди 3 части устройства (${dev.length}/3)`);
          showModal(`<div class="term-box">SUBURBAN AREA: UNSTABLE\nDEVICE STATUS: UNKNOWN\nPLAYER: MATYA\nDIMENSIONAL TRACE: DETECTED\nOBSERVER: ONLINE</div>
            <button class="act" id="goEp5" style="width:100%;margin-top:12px">Отключить сигнал (Эпизод 5)</button>`);
          $("#goEp5").onclick = () => { closeModal(); advanceEp(5, "Пора отключить источник сигнала!"); };
        }}
      );
    } else if (ep === 5) {
      const puz = st.data.puz || {};
      const checkAll = () => { if (puz.a && puz.b && puz.c) advanceEp(6, "Сигнал отключён! Пригород в безопасности."); };
      objects.push(
        { id: "pz1", x: 460, y: 500, label: "1. Энергоэлементы", col: "#ff7043", act: () => {
          showModal(`<h2>1. Подключи питание</h2><button class="act" id="ok1" style="width:100%">Соединить контакты</button>`);
          $("#ok1").onclick = () => { puz.a = true; st.data.puz = puz; save(); closeModal(); toast("Питание подключено!"); checkAll(); };
        }},
        { id: "pz2", x: 860, y: 500, label: "2. Детали механизма", col: "#42a5f5", act: () => {
          showModal(`<h2>2. Расположи детали</h2><button class="act" id="ok2" style="width:100%">Синхронизировать шестерни</button>`);
          $("#ok2").onclick = () => { puz.b = true; st.data.puz = puz; save(); closeModal(); toast("Механизм собран!"); checkAll(); };
        }},
        { id: "pz3", x: 1260, y: 500, label: "3. Передача сигнала", col: "#ab47bc", act: () => {
          showModal(`<h2>3. Отключи передачу</h2><button class="act" id="ok3" style="width:100%">Сбросить частоту сигнала</button>`);
          $("#ok3").onclick = () => { puz.c = true; st.data.puz = puz; save(); closeModal(); toast("Сигнал отключён!"); checkAll(); };
        }}
      );
    } else if (ep === 6) {
      npcs.push(
        { id: "shake", name: "Мастер Шейк", x: 460, y: 480, act: () => toast("Шейк: «Да, это я всё спас. Можешь не благодарить!»") },
        { id: "frylock", name: "Фрайлок", x: 640, y: 480, act: () => toast("Фрайлок: «Удачи в пути, Матя!»") },
        { id: "meatwad", name: "Митвад", x: 820, y: 480, act: () => toast("Митвад: «Пока, Матя! Приходи ещё!»") },
        { id: "carl", name: "Карл", x: 1120, y: 480, act: () => toast("Карл: «Счастливо, малая.»") }
      );
      objects.push(
        { id: "gift", x: 960, y: 560, label: "Памятный сувенир", col: "#ffeb3b", act: () => { addItem("Картошка Фрайлока"); toast("Получен памятный сувенир!"); } },
        { id: "fin", x: 1480, y: 500, label: "Портал в следующую вселенную", col: "#7c4dff", portal: true, act: () => {
          showModal(`<div class="term-box">AQUA TEENS: ACTIVE\nSUBURBAN AREA: STABLE\nEXPERIMENT: COMPLETED\nUNKNOWN SIGNAL: DETECTED\nNEXT DESTINATION: UNKNOWN\nCHAPTER 39 COMPLETED\nWHAT WAS THAT?!</div>
            <button class="act" id="goCh40" style="width:100%;margin-top:12px">Перейти к главе 40</button>
            <button class="act ghost" id="goMenu" style="width:100%;margin-top:8px">В главное меню</button>`);
          $("#goCh40").onclick = () => { location.href = "../chapter40/index.html"; };
          $("#goMenu").onclick = () => { location.href = "../index.html"; };
        }}
      );
    }
    ui.epLabel.textContent = `Эпизод ${ep}/6`;
    ui.goal.textContent = EPISODES[ep].goal;
  }

  function advanceEp(nextEp, msg) { st.ep = nextEp; st.data = {}; save(); buildEpisode(nextEp); toast(msg); }

  function drawMatya() {
    const x = Math.round(player.x - camX), y = Math.round(player.y - camY);
    const bob = player.anim === "walk" ? Math.abs(Math.sin(performance.now() / 100)) * 4 : 0;
    ctx.save(); ctx.translate(x, y - bob); if (player.dir < 0) ctx.scale(-1, 1);
    ctx.fillStyle = "#3b2d4c"; ctx.fillRect(-8, -14, 6, 14); ctx.fillRect(2, -14, 6, 14);
    ctx.fillStyle = "#ff4d9a"; ctx.fillRect(-11, -34, 22, 20);
    ctx.fillStyle = "#ffd54f"; ctx.fillRect(-3, -27, 6, 6);
    ctx.fillStyle = "#c9a66b"; ctx.fillRect(-12, -52, 24, 18);
    ctx.fillStyle = "#f5d0b0"; ctx.fillRect(-8, -48, 18, 14);
    ctx.fillStyle = "#5d4037"; ctx.fillRect(-2, -45, 3, 4); ctx.fillRect(5, -45, 3, 4);
    ctx.fillStyle = "#e53935"; ctx.fillRect(-10, -58, 20, 6);
    ctx.fillStyle = "#fff"; ctx.fillRect(-11, -54, 22, 4);
    ctx.fillStyle = "#ffd54f"; ctx.fillRect(-2, -62, 5, 4);
    ctx.restore();
  }

  function drawNpc(n) {
    const x = Math.round(n.x - camX), y = Math.round(n.y - camY);
    ctx.save(); ctx.translate(x, y);
    if (n.id === "shake") {
      ctx.fillStyle = "#fff"; ctx.fillRect(-14, -48, 28, 44);
      ctx.fillStyle = "#ec407a"; ctx.fillRect(-2, -64, 4, 18);
      ctx.fillStyle = "#ffeb3b"; ctx.fillRect(-14, -10, 28, 8);
    } else if (n.id === "frylock") {
      ctx.fillStyle = "#d32f2f"; ctx.fillRect(-14, -44, 28, 38);
      ctx.fillStyle = "#ffeb3b"; ctx.fillRect(-12, -58, 5, 16); ctx.fillRect(-2, -62, 5, 20); ctx.fillRect(7, -56, 5, 14);
    } else if (n.id === "meatwad") {
      ctx.fillStyle = "#8d493a"; ctx.beginPath(); ctx.arc(0, -18, 18, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = "#fff"; ctx.fillRect(-12, -44, 24, 24);
      ctx.fillStyle = "#42a5f5"; ctx.fillRect(-12, -20, 24, 20);
      ctx.fillStyle = "#f5d0b0"; ctx.fillRect(-10, -58, 20, 14);
    }
    ctx.fillStyle = "#111"; ctx.font = "bold 12px Nunito"; ctx.textAlign = "center"; ctx.fillText(n.name, 0, -68);
    ctx.restore();
  }

  function render() {
    ctx.fillStyle = "#90caf9"; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.fillStyle = "#8bc34a"; ctx.fillRect(0, 80 - camY, worldW, worldH);
    for (const w of walls) {
      ctx.fillStyle = w.col; ctx.fillRect(w.x - camX, w.y - camY, w.w, w.h);
      if (w.label) { ctx.fillStyle = "#111"; ctx.font = "bold 16px Nunito"; ctx.textAlign = "center"; ctx.fillText(w.label, w.x + w.w / 2 - camX, w.y + w.h / 2 - camY); }
    }
    for (const o of objects) {
      ctx.fillStyle = o.col; ctx.beginPath(); ctx.arc(o.x - camX, o.y - camY, o.portal ? 20 : 13, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#000"; ctx.lineWidth = 2; ctx.stroke();
    }
    npcs.forEach(drawNpc);
    drawMatya();
  }

  function update(dt) {
    if (paused) return;
    let dx = (keys.d || keys.ArrowRight ? 1 : 0) - (keys.a || keys.ArrowLeft ? 1 : 0);
    let dy = (keys.s || keys.ArrowDown ? 1 : 0) - (keys.w || keys.ArrowUp ? 1 : 0);
    if (Math.hypot(joyX, joyY) > 0.2) { dx = joyX; dy = joyY; }
    const len = Math.hypot(dx, dy);
    if (len > 0) {
      dx /= len; dy /= len; player.dir = dx >= 0 ? 1 : -1; player.anim = "walk";
      const nx = Math.max(30, Math.min(worldW - 30, player.x + dx * 220 * dt));
      const ny = Math.max(110, Math.min(worldH - 30, player.y + dy * 220 * dt));
      if (!walls.some((w) => nx > w.x - 14 && nx < w.x + w.w + 14 && ny > w.y && ny < w.y + w.h + 14)) { player.x = nx; player.y = ny; }
    } else player.anim = "idle";
    const near = [...npcs, ...objects].find((o) => Math.hypot(o.x - player.x, o.y - player.y) < 68);
    if (near) { ui.hintBar.textContent = `${near.label || near.name} — нажми E`; ui.hintBar.hidden = false; } else ui.hintBar.hidden = true;
    camX = Math.max(0, Math.min(worldW - cv.width, player.x - cv.width / 2));
    camY = Math.max(0, Math.min(worldH - cv.height, player.y - cv.height / 2));
  }

  function interact() {
    if (paused) { advanceDlg(); return; }
    const near = [...npcs, ...objects].find((o) => Math.hypot(o.x - player.x, o.y - player.y) < 68);
    if (near && near.act) near.act();
  }

  const keys = {}; let joyX = 0, joyY = 0, joyOn = false;
  addEventListener("keydown", (e) => {
    keys[e.key] = true; keys[e.key.toLowerCase()] = true;
    if (!running) return;
    if (e.key === "Escape") {
      if (!ui.overlay.hidden) closeModal();
      else {
        showModal(`<h2>Пауза</h2><p>Эпизод ${st.ep}/6: ${EPISODES[st.ep].name}</p>
          <button class="act" id="pRes" style="width:100%;margin-bottom:8px">Продолжить</button>
          <button class="act ghost" id="pMenu" style="width:100%">В главное меню</button>`);
        $("#pRes").onclick = closeModal; $("#pMenu").onclick = () => { location.href = "../index.html"; };
      }
    } else if (e.key.toLowerCase() === "e" || e.key.toLowerCase() === "у" || e.key === " ") interact();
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
  ui.tInv.onclick = ui.btnInv.onclick = () => showModal(`<h2>Инвентарь Мати</h2><p>${st.inv.length ? st.inv.join(", ") : "Пока пусто"}</p>`);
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
    buildEpisode(st.ep); running = true;
  }
  ui.bStart.onclick = () => start(false);
  ui.bNew.onclick = () => start(true);
  ui.bMenuBack.onclick = () => { location.href = "../index.html"; };

  function loop(t) { const dt = Math.min(0.033, (t - lastT) / 1000 || 0); lastT = t; if (running) { update(dt); render(); } requestAnimationFrame(loop); }
  requestAnimationFrame(loop);
})();
