"use strict";

(() => {
  const KEY = "matya-ch40";
  const $ = (s) => document.querySelector(s);
  const cv = $("#cv");
  const ctx = cv.getContext("2d");

  const ui = {
    menu: $("#menu"), bStart: $("#bStart"), bNew: $("#bNew"), bMenuBack: $("#bMenuBack"), oAnim: $("#oAnim"),
    gameWrap: $("#gameWrap"), epLabel: $("#epLabel"), goal: $("#goal"),
    hintBar: $("#hintBar"), dlgBox: $("#dlgBox"), dlgWho: $("#dlgWho"), dlgText: $("#dlgText"),
    overlay: $("#overlay"), modalBody: $("#modalBody"), bCloseModal: $("#bCloseModal"),
    btnPause: $("#btnPause"), btnWand: $("#btnWand"), toast: $("#toast"),
    touch: $("#touch"), joyBase: $("#joyBase"), joyKnob: $("#joyKnob"), tAct: $("#tAct"), tWand: $("#tWand")
  };

  const defaultState = () => ({ ep: 1, anim: true, inv: [], data: {} });
  let st = defaultState();
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && typeof s === "object") st = { ...defaultState(), ...s, inv: Array.isArray(s.inv) ? s.inv : [] };
  } catch { /* */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* */ } };

  const EPISODES = {
    1: { name: "Добро пожаловать на Мьюни", goal: "Познакомься со Стар и Марко и осмотри светящийся артефакт." },
    2: { name: "Волшебная палочка", goal: "Используй заклинание палочки (Пробел / ✨) на магическом кристалле." },
    3: { name: "За пределами замка", goal: "Собери 3 магических фрагмента по всему Мьюни." },
    4: { name: "Разломы измерений", goal: "Закрой 3 нестабильных разлома и проверь устройство." },
    5: { name: "Сердце порталов", goal: "Реши 3 магические головоломки у центрального механизма." },
    6: { name: "Новые горизонты", goal: "Сделай совместное фото со Стар и Марко и войди в новый портал." }
  };

  let worldW = 1800, worldH = 940;
  let walls = [], npcs = [], objects = [], sparks = [];
  let camX = 0, camY = 0, running = false, paused = false, lastT = 0, toastT = 0;
  const player = { x: 240, y: 520, dir: 1, anim: "idle" };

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

  function castWand() {
    if (!running || paused) return;
    for (let i = 0; i < 14; i++) {
      const a = (Math.PI * 2 * i) / 14;
      sparks.push({ x: player.x, y: player.y - 24, vx: Math.cos(a) * 180, vy: Math.sin(a) * 180, life: 0.45 });
    }
    const near = objects.find((o) => o.wand && Math.hypot(o.x - player.x, o.y - player.y) < 110);
    if (near && near.act) near.act();
    else toast("Магическая вспышка! (Заклинание работает на магических объектах)");
  }

  function buildEpisode(ep) {
    walls = [
      { x: 0, y: 0, w: worldW, h: 90, col: "#512da8" },
      { x: 180, y: 140, w: 360, h: 190, col: "#ba68c8", label: "Замок Баттерфляй" },
      { x: 1180, y: 140, w: 320, h: 180, col: "#7986cb", label: "Площадь Мьюни" }
    ];
    npcs = []; objects = []; st.data = st.data || {};
    player.x = 240; player.y = 540;

    if (ep === 1) {
      npcs.push(
        { id: "star", name: "Стар Баттерфляй", x: 520, y: 460, act: () => {
          startDialogue([
            { who: "Стар Баттерфляй", text: "Ух ты! Ещё одна путешественница через порталы! Добро пожаловать на Мьюни!" },
            { who: "Марко Диас", text: "Подожди, Стар, нужно выяснить, почему её портал открылся сам по себе." }
          ], () => { st.data.met = true; save(); });
        }},
        { id: "marco", name: "Марко Диас", x: 640, y: 480, act: () => toast("Марко: «Будь осторожна с магией, она сегодня странно себя ведёт.»") }
      );
      objects.push({ id: "art", x: 920, y: 500, label: "Светящийся артефакт", col: "#ffd54f", portal: true, act: () => {
        if (!st.data.met) return toast("Сначала познакомься со Стар!");
        advanceEp(2, "Артефакт вспыхнул! Стар показывает тебе волшебную палочку.");
      }});
    } else if (ep === 2) {
      npcs.push(
        { id: "star", name: "Стар Баттерфляй", x: 460, y: 480, act: () => toast("Стар: «Нажми Пробел или ✨ рядом с кристаллом!»") },
        { id: "marco", name: "Марко Диас", x: 580, y: 500, act: () => toast("Марко: «Только не взорви замок, ладно?»") }
      );
      objects.push({ id: "crys", x: 960, y: 520, label: "Магический кристалл (Пробел / ✨)", col: "#00e5ff", wand: true, portal: true, act: () => {
        advanceEp(3, "Заклинание открыло мини-портал! Пора исследовать Мьюни.");
      }});
    } else if (ep === 3) {
      const frags = st.data.frags || [];
      const pick = (id) => { if (!frags.includes(id)) { frags.push(id); st.data.frags = frags; addItem("Магический фрагмент"); toast(`Фрагмент (${frags.length}/3)`); } };
      objects.push(
        { id: "f1", x: 360, y: 700, label: "Фрагмент 1", col: "#ff80ab", act: () => pick("f1") },
        { id: "f2", x: 940, y: 380, label: "Фрагмент 2", col: "#ff80ab", act: () => pick("f2") },
        { id: "f3", x: 1460, y: 680, label: "Фрагмент 3", col: "#ff80ab", act: () => pick("f3") },
        { id: "go4", x: 1320, y: 440, label: "Проверить фрагменты", col: "#ffd54f", portal: true, act: () => {
          if (frags.length < 3) return toast(`Собери 3 фрагмента (${frags.length}/3)`);
          advanceEp(4, "Фрагменты отреагировали на неизвестный сигнал! Появились разломы.");
        }}
      );
    } else if (ep === 4) {
      const rifts = st.data.rifts || [];
      const fixRift = (id) => { if (!rifts.includes(id)) { rifts.push(id); st.data.rifts = rifts; toast(`Разлом закрыт (${rifts.length}/3)`); } };
      objects.push(
        { id: "r1", x: 420, y: 480, label: "Разлом 1 (Пробел / ✨)", col: "#7c4dff", wand: true, act: () => fixRift("r1") },
        { id: "r2", x: 860, y: 680, label: "Разлом 2 (Пробел / ✨)", col: "#7c4dff", wand: true, act: () => fixRift("r2") },
        { id: "r3", x: 1320, y: 480, label: "Разлом 3 (Пробел / ✨)", col: "#7c4dff", wand: true, act: () => fixRift("r3") },
        { id: "dev", x: 1520, y: 520, label: "Магический сканер", col: "#00e5ff", portal: true, act: () => {
          if (rifts.length < 3) return toast(`Закрой все 3 разлома заклинанием ✨ (${rifts.length}/3)`);
          showModal(`<div class="term-box">MEWNI MAGIC: UNSTABLE\nPORTAL NETWORK: ACTIVE\nPLAYER: MATYA\nUNKNOWN SIGNAL: DETECTED\nDIMENSIONAL TRACE: FOUND</div>
            <button class="act" id="goEp5" style="width:100%;margin-top:12px">К Сердцу порталов (Эпизод 5)</button>`);
          $("#goEp5").onclick = () => { closeModal(); advanceEp(5, "Стар, Марко и Матя прибывают к Сердцу порталов!"); };
        }}
      );
    } else if (ep === 5) {
      const puz = st.data.puz || {};
      const checkAll = () => { if (puz.a && puz.b && puz.c) advanceEp(6, "Магическая сеть Мьюни полностью восстановлена!"); };
      objects.push(
        { id: "pz1", x: 460, y: 500, label: "1. Символы магии", col: "#ff4081", act: () => {
          showModal(`<h2>1. Магические символы</h2><button class="act" id="ok1" style="width:100%">Восстановить последовательность</button>`);
          $("#ok1").onclick = () => { puz.a = true; st.data.puz = puz; save(); closeModal(); toast("Символы восстановлены!"); checkAll(); };
        }},
        { id: "pz2", x: 860, y: 500, label: "2. Потоки кристаллов", col: "#00bcd4", act: () => {
          showModal(`<h2>2. Направить энергию</h2><button class="act" id="ok2" style="width:100%">Соединить кристаллы</button>`);
          $("#ok2").onclick = () => { puz.b = true; st.data.puz = puz; save(); closeModal(); toast("Потоки направлены!"); checkAll(); };
        }},
        { id: "pz3", x: 1260, y: 500, label: "3. Синхронизация порталов", col: "#ffd54f", act: () => {
          showModal(`<h2>3. Синхронизация</h2><button class="act" id="ok3" style="width:100%">Синхронизировать сеть</button>`);
          $("#ok3").onclick = () => { puz.c = true; st.data.puz = puz; save(); closeModal(); toast("Порталы стабильны!"); checkAll(); };
        }}
      );
    } else if (ep === 6) {
      npcs.push(
        { id: "star", name: "Стар Баттерфляй", x: 520, y: 480, act: () => toast("Стар: «Ты лучшая, Матя! Возвращайся на Мьюни в любое время!»") },
        { id: "marco", name: "Марко Диас", x: 680, y: 480, act: () => toast("Марко: «Удачи в следующем измерении!»") }
      );
      objects.push(
        { id: "photo", x: 880, y: 560, label: "Сделать совместное фото", col: "#ff80ab", act: () => { st.data.photo = true; save(); toast("Щёлк! Фото со Стар и Марко сохранено!"); } },
        { id: "fin", x: 1480, y: 500, label: "Новый портал", col: "#7c4dff", portal: true, act: () => {
          showModal(`<div class="term-box">MEWNI: STABLE\nMAGIC SYSTEM: RESTORED\nPORTAL NETWORK: ACTIVE\nPLAYER: MATYA\nUNKNOWN SIGNAL: DETECTED\nNEXT DESTINATION: UNKNOWN\nCHAPTER 40 COMPLETED\nTHE MAGIC NEVER ENDS...</div>
            <button class="act" id="goMenu" style="width:100%;margin-top:12px">В главное меню</button>`);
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

  function drawNpc(n) {
    const x = Math.round(n.x - camX), y = Math.round(n.y - camY);
    ctx.save(); ctx.translate(x, y);
    if (n.id === "star") {
      ctx.fillStyle = "#80deea"; ctx.fillRect(-11, -34, 22, 22);
      ctx.fillStyle = "#fff59d"; ctx.beginPath(); ctx.arc(0, -44, 14, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#f5d0b0"; ctx.beginPath(); ctx.arc(0, -43, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#e53935"; ctx.fillRect(-9, -60, 4, 8); ctx.fillRect(5, -60, 4, 8);
    } else {
      ctx.fillStyle = "#e53935"; ctx.fillRect(-11, -34, 22, 20);
      ctx.fillStyle = "#4e342e"; ctx.beginPath(); ctx.arc(0, -44, 13, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#e0b589"; ctx.beginPath(); ctx.arc(0, -43, 10, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = "#fff"; ctx.font = "bold 12px Nunito"; ctx.textAlign = "center"; ctx.fillText(n.name, 0, -68);
    ctx.restore();
  }

  function render() {
    ctx.fillStyle = "#7e57c2"; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.fillStyle = "#aed581"; ctx.fillRect(0, 90 - camY, worldW, worldH);
    for (const w of walls) {
      ctx.fillStyle = w.col; ctx.fillRect(w.x - camX, w.y - camY, w.w, w.h);
      if (w.label) { ctx.fillStyle = "#fff"; ctx.font = "bold 16px Nunito"; ctx.textAlign = "center"; ctx.fillText(w.label, w.x + w.w / 2 - camX, w.y + w.h / 2 - camY); }
    }
    for (const o of objects) {
      ctx.fillStyle = o.col; ctx.beginPath(); ctx.arc(o.x - camX, o.y - camY, o.portal ? 20 : 13, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.stroke();
    }
    for (const s of sparks) {
      ctx.fillStyle = "#ffd54f"; ctx.fillRect(s.x - camX, s.y - camY, 5, 5);
    }
    npcs.forEach(drawNpc);
    drawMatya();
  }

  function update(dt) {
    for (let i = sparks.length - 1; i >= 0; i--) {
      sparks[i].x += sparks[i].vx * dt; sparks[i].y += sparks[i].vy * dt; sparks[i].life -= dt;
      if (sparks[i].life <= 0) sparks.splice(i, 1);
    }
    if (paused) return;
    let dx = (keys.d || keys.ArrowRight ? 1 : 0) - (keys.a || keys.ArrowLeft ? 1 : 0);
    let dy = (keys.s || keys.ArrowDown ? 1 : 0) - (keys.w || keys.ArrowUp ? 1 : 0);
    if (Math.hypot(joyX, joyY) > 0.2) { dx = joyX; dy = joyY; }
    const len = Math.hypot(dx, dy);
    if (len > 0) {
      dx /= len; dy /= len; player.dir = dx >= 0 ? 1 : -1; player.anim = "walk";
      const nx = Math.max(30, Math.min(worldW - 30, player.x + dx * 220 * dt));
      const ny = Math.max(115, Math.min(worldH - 30, player.y + dy * 220 * dt));
      if (!walls.some((w) => nx > w.x - 14 && nx < w.x + w.w + 14 && ny > w.y && ny < w.y + w.h + 14)) { player.x = nx; player.y = ny; }
    } else player.anim = "idle";
    const near = [...npcs, ...objects].find((o) => Math.hypot(o.x - player.x, o.y - player.y) < 75);
    if (near) { ui.hintBar.textContent = `${near.label || near.name} — нажми E`; ui.hintBar.hidden = false; } else ui.hintBar.hidden = true;
    camX = Math.max(0, Math.min(worldW - cv.width, player.x - cv.width / 2));
    camY = Math.max(0, Math.min(worldH - cv.height, player.y - cv.height / 2));
  }

  function interact() {
    if (paused) { advanceDlg(); return; }
    const near = [...npcs, ...objects].find((o) => Math.hypot(o.x - player.x, o.y - player.y) < 75);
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
    } else if (e.key.toLowerCase() === "e" || e.key.toLowerCase() === "у") interact();
    else if (e.key === " ") castWand();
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
  ui.tWand.onclick = ui.btnWand.onclick = castWand;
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
