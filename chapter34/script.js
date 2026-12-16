"use strict";
const $ = s => document.querySelector(s);
const KEY = "matya-ch34";
const ORDER = ["ep1", "ep2", "ep3", "ep4", "ep5", "ep6"];
let st = {
  stage: "new",
  hubSeen: false, board: false, nodesBroken: true,
  obbyCp: 0, obbyDone: false,
  coins: 0, upgrades: [], tycoonDone: false,
  frags: [], puzzles: 0, hiddenOpen: false, ep4Done: false,
  nodes: [], ep5Done: false, photo: false
};
try { Object.assign(st, JSON.parse(localStorage.getItem(KEY) || "{}")); } catch { /* */ }
if (!ORDER.includes(st.stage) && st.stage !== "end" && st.stage !== "new") st.stage = "ep1";
if (!Array.isArray(st.upgrades)) st.upgrades = [];
if (!Array.isArray(st.frags)) st.frags = [];
if (!Array.isArray(st.nodes)) st.nodes = [];
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* */ } };

function toast(t) {
  const e = $("#toast");
  e.textContent = t;
  e.classList.add("show");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => e.classList.remove("show"), 2400);
}
function setEp(n) { $("#epLabel").textContent = "Эпизод " + n + "/6"; }
function setGoal(t) { $("#goal").textContent = t; }
function setCoins() {
  const c = $("#coins");
  if (st.stage === "ep3") { c.hidden = false; c.textContent = "◆ " + st.coins; }
  else c.hidden = true;
}

const cv = $("#cv");
const ctx = cv.getContext("2d");
let W = 0, H = 0;
function resize() { W = cv.width = innerWidth; H = cv.height = innerHeight; }
addEventListener("resize", resize);
resize();

const pl = { x: 0, z: 0, y: 0, vy: 0, on: false, face: 1 };
const keys = {};
const joy = { on: false, x: 0, z: 0 };
let objs = [];
let near = null;
let locked = false;
let paused = false;
let running = false;
let sky = "#87ceeb";
let floorC = "#7cb342";
let camX = 0, camZ = 0;
const SCALE = 1.15;
const DEPTH = 0.62;

function project(x, z, y) {
  return {
    sx: W / 2 + (x - camX) * SCALE,
    sy: H * 0.62 + (z - camZ) * SCALE * DEPTH - y
  };
}

function box(o) {
  objs.push(o);
  return o;
}

function resetPl(x, z) {
  pl.x = x; pl.z = z; pl.y = 0; pl.vy = 0; pl.on = true;
}

function aabb(a, b) {
  return Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.z - b.z) < (a.d + b.d) / 2;
}

/* ---------- worlds ---------- */
function clearWorld() { objs = []; near = null; }

function hub(restored) {
  clearWorld();
  sky = restored ? "#4fc3f7" : "#90caf9";
  floorC = "#43a047";
  const portals = [
    { id: "pObby", x: -220, z: -80, label: "OBBY", color: "#ff7043", open: true },
    { id: "pTycoon", x: -40, z: -160, label: "TYCOON", color: "#ffd54f", open: st.obbyDone },
    { id: "pLost", x: 160, z: -80, label: "???", color: "#546e7a", open: st.tycoonDone },
    { id: "pLock", x: 40, z: 40, label: restored ? "NEW" : "LOCKED", color: restored ? "#69f0ae" : "#37474f", open: !!restored }
  ];
  portals.forEach(p => {
    box({ kind: "portal", id: p.id, x: p.x, z: p.z, w: 46, d: 18, h: 70, y: 0, color: p.color, label: p.label, solid: true, open: p.open });
  });
  box({ kind: "board", id: "board", x: -120, z: 70, w: 50, d: 16, h: 40, y: 0, color: "#5d4037", label: "ДОСКА", solid: true });
  box({ kind: "prop", id: "fountain", x: 0, z: -20, w: 40, d: 40, h: 22, y: 0, color: "#4fc3f7", label: "", solid: true });
  box({ kind: "sign", id: "s1", x: 120, z: 90, w: 28, d: 10, h: 36, y: 0, color: "#fff", label: "HUB", solid: true });
  if (!restored && st.stage === "ep5") {
    box({ kind: "node", id: "n1", x: -180, z: 120, w: 28, d: 28, h: 30, y: 0, color: st.nodes.includes("n1") ? "#69f0ae" : "#ef5350", label: "NODE 1", solid: true });
    box({ kind: "node", id: "n2", x: 0, z: 140, w: 28, d: 28, h: 30, y: 0, color: st.nodes.includes("n2") ? "#69f0ae" : "#ef5350", label: "NODE 2", solid: true });
    box({ kind: "node", id: "n3", x: 180, z: 120, w: 28, d: 28, h: 30, y: 0, color: st.nodes.includes("n3") ? "#69f0ae" : "#ef5350", label: "NODE 3", solid: true });
  }
  // walls
  [[-320, 0, 16, 420], [320, 0, 16, 420], [0, -240, 640, 16], [0, 200, 640, 16]].forEach(([x, z, w, d], i) => {
    box({ kind: "wall", id: "w" + i, x, z, w, d, h: 50, y: 0, color: "#2e7d32", solid: true });
  });
  resetPl(0, 80);
}

function obby() {
  clearWorld();
  sky = "#ffcc80";
  floorC = "#5d4037";
  // side-ish platforms laid along +x, player walks x and jumps y; z stays on a lane
  const plats = [
    { x: 0, w: 160 },
    { x: 200, w: 90 },
    { x: 340, w: 70, y: 28 },
    { x: 460, w: 80, move: true },
    { x: 620, w: 70, vanish: true },
    { x: 760, w: 100 },
    { x: 920, w: 60, y: 36 },
    { x: 1060, w: 140, cp: 1 },
    { x: 1260, w: 70 },
    { x: 1400, w: 80, move: true },
    { x: 1560, w: 60, vanish: true },
    { x: 1700, w: 90, y: 24 },
    { x: 1860, w: 160, cp: 2, end: true }
  ];
  plats.forEach((p, i) => {
    box({
      kind: "plat", id: "pl" + i, x: p.x, z: 0, w: p.w, d: 50, h: 16,
      baseY: p.y || 0, y: p.y || 0, color: p.end ? "#69f0ae" : p.vanish ? "#ce93d8" : "#ff8a65",
      solidTop: true, move: p.move, vanish: p.vanish, cp: p.cp || 0, end: !!p.end,
      phase: i * 0.7, shown: true
    });
  });
  box({ kind: "nodebox", id: "srv", x: 1960, z: 0, w: 36, d: 36, h: 40, y: 0, color: "#ef5350", label: "SERVER", solid: true });
  const cp = st.obbyCp;
  const startX = cp === 0 ? -40 : cp === 1 ? 1060 : 1860;
  resetPl(startX, 0);
  pl.y = 20;
}

function tycoon() {
  clearWorld();
  sky = "#b3e5fc";
  floorC = "#a5d6a7";
  box({ kind: "wall", id: "tw", x: 0, z: -160, w: 420, d: 16, h: 40, y: 0, color: "#558b2f", solid: true });
  box({ kind: "padcoin", id: "mine", x: -80, z: 40, w: 40, d: 40, h: 8, y: 0, color: "#ffd54f", label: "ШАХТА", solid: false });
  box({ kind: "buy", id: "room", x: 40, z: -40, w: 36, d: 24, h: 18, y: 0, color: "#fff", label: "КОМНАТА 40", price: 40, solid: true });
  box({ kind: "buy", id: "gen", x: 110, z: 20, w: 36, d: 24, h: 18, y: 0, color: "#fff", label: "ЭНЕРГИЯ 60", price: 60, solid: true });
  box({ kind: "buy", id: "pc", x: 40, z: 80, w: 36, d: 24, h: 18, y: 0, color: "#fff", label: "ПК 30", price: 30, solid: true });
  if (st.upgrades.includes("room")) {
    box({ kind: "built", id: "broom", x: -140, z: -60, w: 80, d: 70, h: 36, y: 0, color: "#8d6e63", solid: true });
  }
  if (st.upgrades.includes("gen")) {
    box({ kind: "built", id: "bgen", x: 160, z: -70, w: 36, d: 36, h: 48, y: 0, color: "#ffeb3b", solid: true });
  }
  if (st.upgrades.includes("pc")) {
    box({ kind: "pc", id: "bpc", x: -20, z: 90, w: 40, d: 28, h: 28, y: 0, color: "#263238", label: "PC", solid: true });
  }
  resetPl(0, 120);
}

function lost() {
  clearWorld();
  sky = "#263238";
  floorC = "#37474f";
  box({ kind: "wall", id: "lw1", x: -200, z: 0, w: 16, d: 280, h: 60, y: 0, color: "#212121", solid: true });
  box({ kind: "wall", id: "lw2", x: 200, z: 0, w: 16, d: 280, h: 60, y: 0, color: "#212121", solid: true });
  box({ kind: "bldg", id: "b1", x: -90, z: -40, w: 70, d: 60, h: 50, y: 0, color: "#455a64", label: "ДОМ", solid: true, door: true });
  box({ kind: "frag", id: "f1", x: -90, z: -10, w: 18, d: 18, h: 12, y: 0, color: "#80deea", label: "LOG", solid: false, got: st.frags.includes("f1") });
  box({ kind: "bldg", id: "b2", x: 90, z: -50, w: 70, d: 55, h: 44, y: 0, color: "#546e7a", label: "ЦЕХ", solid: true });
  box({ kind: "frag", id: "f2", x: 100, z: 20, w: 18, d: 18, h: 12, y: 0, color: "#80deea", label: "LOG", solid: false, got: st.frags.includes("f2") });
  box({ kind: "term", id: "t1", x: 0, z: 40, w: 30, d: 20, h: 28, y: 0, color: "#00695c", label: "TERM", solid: true });
  box({ kind: "switch", id: "sw", x: 40, z: 100, w: 22, d: 22, h: 16, y: 0, color: st.puzzles ? "#69f0ae" : "#ef5350", label: "SW", solid: true });
  if (st.hiddenOpen || st.frags.length >= 2) {
    box({ kind: "doorh", id: "hid", x: 0, z: -110, w: 28, d: 16, h: 36, y: 0, color: "#b71c1c", label: "??", solid: true });
  }
  if (st.hiddenOpen) {
    box({ kind: "coreterm", id: "core", x: 0, z: -150, w: 40, d: 24, h: 32, y: 0, color: "#1b5e20", label: "CORE", solid: true });
  }
  resetPl(0, 140);
}

function loadStage() {
  const s = st.stage;
  if (s === "ep1") hub(false);
  else if (s === "ep2") obby();
  else if (s === "ep3") tycoon();
  else if (s === "ep4") lost();
  else if (s === "ep5") hub(false);
  else if (s === "ep6") hub(true);
  objs.forEach(o => { if (o.move) o._baseX = o.x; });
  setCoins();
}

/* ---------- interact ---------- */
function showPanel(html) {
  locked = true;
  $("#panel").innerHTML = html;
  $("#overlay").hidden = false;
}
function closePanel() {
  $("#overlay").hidden = true;
  locked = false;
}

function useNear() {
  if (!near || locked) return;
  const o = near;
  if (o.kind === "board") {
    st.board = true; save();
    showPanel(`<h3>МИРЫ ХАБА</h3>
      <p>OBBY — полоса открыта, но сервер мигает.</p>
      <p>TYCOON — ждёт данные с Obby.</p>
      <p>Третий мир — нет имени. Сигнал битый.</p>
      <p>Один портал закрыт. Миры работают неправильно.</p>
      <button class="act" id="okp" style="width:100%">Понятно</button>`);
    $("#okp").onclick = () => { closePanel(); setGoal("Зайди в оранжевый портал OBBY"); };
    return;
  }
  if (o.kind === "portal") {
    if (!o.open) { toast(o.label === "LOCKED" || o.label === "NEW" ? "Портал ещё закрыт" : "Портал закрыт — сначала другой мир"); return; }
    if (o.id === "pObby" && st.stage === "ep1") {
      st.hubSeen = true; st.stage = "ep2"; save();
      setEp(2); setGoal("Дойди до зелёной платформы. Упал — с чекпоинта");
      $("#hint").textContent = "Space — прыжок · чекпоинты на широких платформах";
      loadStage();
      toast("Эпизод 2: Прыжок за прыжком");
      return;
    }
    if (o.id === "pTycoon") {
      st.stage = "ep3"; save(); setEp(3);
      setGoal("Добывай ◆ на шахте и покупай улучшения");
      $("#hint").textContent = "Встань на жёлтую шахту · E на кнопках покупки";
      loadStage(); toast("Эпизод 3: Свой мир");
      return;
    }
    if (o.id === "pLost") {
      st.stage = "ep4"; save(); setEp(4);
      setGoal("Собери 2 лога, включи рубильник, открой скрытую комнату");
      $("#hint").textContent = "E — терминалы и предметы";
      loadStage(); toast("Эпизод 4: Сервер, которого нет");
      return;
    }
    if (o.id === "pLock" && st.stage === "ep6") {
      finishChapter();
    }
    return;
  }
  if (o.kind === "node") openNode(o.id);
  if (o.kind === "buy") buy(o);
  if (o.kind === "pc") {
    st.tycoonDone = true; save();
    showPanel(`<h3>ЗАПИСЬ СЕРВЕРА</h3>
      <p>NODE FAILURE SPREADING</p>
      <p>PLAYER TRACE: MATYA</p>
      <p>ORIGIN: UNKNOWN</p>
      <button class="act" id="okp" style="width:100%">В заброшенный мир</button>`);
    $("#okp").onclick = () => {
      closePanel();
      st.stage = "ep4"; save(); setEp(4);
      setGoal("Найди логи и серверный терминал");
      loadStage();
    };
  }
  if (o.kind === "frag" && !o.got) {
    o.got = true;
    if (!st.frags.includes(o.id)) st.frags.push(o.id);
    save();
    toast("Фрагмент " + st.frags.length + "/2");
    if (st.frags.length >= 2) { setGoal("Включи рубильник SW и зайди в ??"); loadStage(); }
  }
  if (o.kind === "term") {
    showPanel(`<h3>ТЕРМИНАЛ</h3><p>Фрагменты: ${st.frags.length}/2</p><p>Рубильник: ${st.puzzles ? "ON" : "OFF"}</p><p>Скрытая дверь ${st.frags.length >= 2 && st.puzzles ? "открыта" : "закрыта"}.</p><button class="act" id="okp" style="width:100%">Закрыть</button>`);
    $("#okp").onclick = closePanel;
  }
  if (o.kind === "switch") {
    if (st.frags.length < 2) { toast("Сначала 2 фрагмента"); return; }
    showPanel(`<h3>ЦЕПЬ</h3><p>Нажми 1 → 3 → 2</p>
      <div>${[1, 2, 3].map(n => `<button class="pz" data-n="${n}">${n}</button>`).join("")}</div>
      <p id="ph"></p>`);
    const seq = [1, 3, 2];
    let step = 0;
    document.querySelectorAll(".pz").forEach(b => {
      b.onclick = () => {
        if (+b.dataset.n === seq[step]) {
          b.classList.add("on"); step++;
          if (step === 3) {
            st.puzzles = 1; st.hiddenOpen = true; save();
            closePanel(); toast("Цепь восстановлена");
            setGoal("Зайди в красную дверь ?? и открой CORE");
            loadStage();
          }
        } else {
          step = 0;
          document.querySelectorAll(".pz").forEach(x => x.classList.remove("on"));
          $("#ph").textContent = "Сброс. Снова 1 → 3 → 2";
        }
      };
    });
  }
  if (o.kind === "doorh") {
    st.hiddenOpen = true; save();
    toast("Скрытая комната");
    loadStage();
    pl.x = 0; pl.z = -130;
  }
  if (o.kind === "coreterm") {
    st.ep4Done = true; save();
    showPanel(`<h3>SERVER</h3>
      <p>SERVER STATUS: UNKNOWN</p>
      <p>PLAYER: MATYA</p>
      <p>WORLD DATA: CORRUPTED</p>
      <p>UNKNOWN SIGNAL: ACTIVE</p>
      <p>OBSERVER: ONLINE</p>
      <button class="act" id="okp" style="width:100%">В хаб — чинить узлы</button>`);
    $("#okp").onclick = () => {
      closePanel();
      st.stage = "ep5"; save(); setEp(5);
      setGoal("Восстанови 3 серверных узла (красные кубы)");
      $("#hint").textContent = "E на NODE 1, 2 и 3";
      loadStage();
      toast("Эпизод 5: Последний сервер");
    };
  }
  if (o.kind === "nodebox" || (o.end && st.stage === "ep2")) {
    /* handled by landing */
  }
}

function buy(o) {
  if (st.upgrades.includes(o.id)) { toast("Уже куплено"); return; }
  if (st.coins < o.price) { toast("Нужно ◆ " + o.price); return; }
  st.coins -= o.price;
  st.upgrades.push(o.id);
  save(); setCoins();
  toast("Построено: " + o.id);
  loadStage();
  if (st.upgrades.includes("room") && st.upgrades.includes("gen") && st.upgrades.includes("pc")) {
    setGoal("Прочитай запись на компьютере (PC)");
  }
}

function openNode(id) {
  if (st.nodes.includes(id)) { toast("Узел уже онлайн"); return; }
  if (id === "n1") {
    showPanel(`<h3>СОЕДИНЕНИЯ</h3><p>Соедини пары: нажми A1, A2, B1, B2 по порядку A1 B1 A2 B2</p>
      <div id="wires"></div><p id="ph"></p>`);
    const order = ["A1", "B1", "A2", "B2"];
    let i = 0;
    const w = $("#wires");
    order.forEach(name => {
      /* buttons shuffled visually: show fixed labels in order user must press listed */
    });
    ["A1", "A2", "B1", "B2"].forEach(name => {
      const b = document.createElement("button");
      b.className = "pz"; b.textContent = name;
      b.onclick = () => {
        if (name === order[i]) { b.classList.add("on"); i++; if (i === 4) doneNode(id); }
        else { i = 0; w.querySelectorAll(".pz").forEach(x => x.classList.remove("on")); $("#ph").textContent = "Не та пара"; }
      };
      w.appendChild(b);
    });
  } else if (id === "n2") {
    showPanel(`<h3>ЭНЕРГИЯ</h3><p>Включи линии слева направо: 1 2 3</p><div id="wires"></div>`);
    let i = 1;
    const w = $("#wires");
    [1, 2, 3].forEach(n => {
      const b = document.createElement("button");
      b.className = "pz"; b.textContent = n;
      b.onclick = () => {
        if (n === i) { b.classList.add("on"); i++; if (i > 3) doneNode(id); }
        else { i = 1; w.querySelectorAll(".pz").forEach(x => x.classList.remove("on")); }
      };
      w.appendChild(b);
    });
  } else {
    showPanel(`<h3>СИНХРОНИЗАЦИЯ</h3><p>Введи код мира: 34</p>
      <input id="code" inputmode="numeric" style="font:inherit;font-weight:900;padding:8px;width:100%;border:3px solid #000;border-radius:8px" placeholder="код">
      <button class="act" id="okc" style="width:100%;margin-top:8px">Синхронизировать</button>`);
    $("#okc").onclick = () => {
      if ($("#code").value.trim() === "34") doneNode(id);
      else toast("Неверный код. Подсказка: номер главы");
    };
  }
}
function doneNode(id) {
  if (!st.nodes.includes(id)) st.nodes.push(id);
  save();
  closePanel();
  toast("Узел " + st.nodes.length + "/3");
  loadStage();
  if (st.nodes.length >= 3) {
    st.ep5Done = true; save();
    showPanel(`<h3>ХАБ ONLINE</h3><p>Узлы восстановлены.</p><p>UNKNOWN SIGNAL: DETECTED</p><p>Источник не определён.</p><button class="act" id="okp" style="width:100%">Вернуться на площадь</button>`);
    $("#okp").onclick = () => {
      closePanel();
      st.stage = "ep6"; save(); setEp(6);
      setGoal("Осмотри хаб и зайди в новый зелёный портал");
      $("#hint").textContent = "Порталы снова горят";
      loadStage();
      toast("Эпизод 6: Бесконечная игра");
    };
  }
}

function finishChapter() {
  locked = true; running = false;
  showPanel(`<h3>ROBLOX NETWORK: RESTORED</h3>
    <p>PLAYER: MATYA</p>
    <p>WORLDS VISITED: 4</p>
    <p>SERVER STATUS: STABLE</p>
    <p>UNKNOWN SIGNAL: DETECTED</p>
    <p>NEXT DESTINATION: UNKNOWN</p>
    <p>CHAPTER 34 COMPLETED</p>
    <p>THE GAME IS NEVER OVER...</p>
    <button class="act" id="okp" style="width:100%">Завершить</button>`);
  $("#okp").onclick = () => {
    closePanel();
    st.stage = "end"; save();
    $("#end").hidden = false;
  };
}

/* ---------- physics ---------- */
let mineT = 0;
function update(dt) {
  if (!running || paused || locked) return;
  // moving / vanishing plats
  objs.forEach(o => {
    if (o.move) {
      o.phase += dt * 1.4;
      o.x = o._baseX + Math.sin(o.phase) * 36;
    }
    if (o.vanish) {
      o.phase += dt;
      o.shown = Math.sin(o.phase) > -0.15;
    }
  });

  let ix = 0, iz = 0;
  if (keys.w || keys.W || keys.ArrowUp || keys["ц"] || keys["Ц"]) iz -= 1;
  if (keys.s || keys.S || keys.ArrowDown || keys["ы"] || keys["Ы"]) iz += 1;
  if (keys.a || keys.A || keys.ArrowLeft || keys["ф"] || keys["Ф"]) ix -= 1;
  if (keys.d || keys.D || keys.ArrowRight || keys["в"] || keys["В"]) ix += 1;
  ix += joy.x; iz += joy.z;
  const len = Math.hypot(ix, iz);
  const sp = (keys.Shift ? 220 : 150) * dt;
  if (len > 0.1 && st.stage !== "ep2") {
    ix /= len; iz /= len;
    tryMove(pl.x + ix * sp, pl.z);
    tryMove(pl.x, pl.z + iz * sp);
    pl.face = ix || pl.face;
  }
  if (st.stage === "ep2") {
    // obby: A/D move along x, jump, z locked
    const dir = (keys.d || keys.D || keys.ArrowRight || keys["в"] ? 1 : 0) - (keys.a || keys.A || keys.ArrowLeft || keys["ф"] ? 1 : 0) + joy.x;
    tryMove(pl.x + Math.max(-1, Math.min(1, dir)) * 160 * dt, 0);
    pl.z = 0;
  }

  // gravity
  pl.vy -= 520 * dt;
  pl.y += pl.vy * dt;
  let landed = null;
  if (st.stage === "ep2") {
    let support = null;
    objs.forEach(o => {
      if (!o.solidTop || o.shown === false) return;
      const onX = Math.abs(pl.x - o.x) < o.w / 2 + 8;
      const onZ = Math.abs(pl.z - o.z) < o.d / 2 + 10;
      const top = (o.baseY || 0) + o.h;
      if (onX && onZ && pl.vy <= 0 && pl.y <= top + 8 && pl.y >= top - 18) {
        support = o;
      }
    });
    if (support) {
      pl.y = (support.baseY || 0) + support.h;
      pl.vy = 0; pl.on = true; landed = support;
      if (support.move) pl.x += Math.cos(support.phase) * 36 * dt * 1.4;
      if (support.cp && support.cp > st.obbyCp) {
        st.obbyCp = support.cp; save(); toast("Чекпоинт " + support.cp);
      }
      if (support.end && !st.obbyDone) {
        st.obbyDone = true; save();
        toast("Obby пройден. Серверный узел повреждён.");
        setTimeout(() => {
          st.stage = "ep1"; save(); setEp(1);
          setGoal("Жёлтый портал TYCOON теперь открыт");
          loadStage();
          toast("Вернулась в хаб");
        }, 700);
      }
    } else if (pl.y < -40) {
      const back = st.obbyCp === 0 ? -40 : st.obbyCp === 1 ? 1060 : 1860;
      resetPl(back, 0); pl.y = 24;
      toast("С чекпоинта");
    } else pl.on = false;
  } else {
    if (pl.y <= 0) { pl.y = 0; pl.vy = 0; pl.on = true; }
    else pl.on = false;
    // coins
    if (st.stage === "ep3") {
      const mine = objs.find(o => o.id === "mine");
      if (mine && Math.hypot(pl.x - mine.x, pl.z - mine.z) < 28) {
        mineT += dt;
        if (mineT > 0.45) {
          mineT = 0;
          const mult = st.upgrades.includes("gen") ? 2 : 1;
          st.coins += 5 * mult; save(); setCoins();
        }
      }
    }
  }

  // bounds hub
  if (st.stage !== "ep2") {
    pl.x = Math.max(-290, Math.min(290, pl.x));
    pl.z = Math.max(-210, Math.min(180, pl.z));
  }

  camX += (pl.x - camX) * 0.12;
  camZ += (pl.z - camZ) * 0.12;

  near = null;
  let best = 46;
  objs.forEach(o => {
    if (!o.label && o.kind !== "padcoin" && o.kind !== "frag") return;
    if (o.got) return;
    const dist = Math.hypot(pl.x - o.x, pl.z - o.z);
    if (dist < best && (o.kind === "portal" || o.kind === "board" || o.kind === "buy" || o.kind === "pc" || o.kind === "frag" || o.kind === "term" || o.kind === "switch" || o.kind === "doorh" || o.kind === "coreterm" || o.kind === "node")) {
      best = dist; near = o;
    }
  });
  $("#prompt").hidden = !near;
}

function tryMove(nx, nz) {
  const body = { x: nx, z: pl.z, w: 18, d: 18 };
  if (st.stage === "ep2") { pl.x = nx; return; }
  for (const o of objs) {
    if (!o.solid) continue;
    if (o.kind === "portal") continue;
    const b = { x: o.x, z: o.z, w: o.w, d: o.d };
    if (Math.abs(nx - o.x) < (18 + o.w) / 2 && Math.abs(pl.z - o.z) < (18 + o.d) / 2) return;
  }
  pl.x = nx;
  for (const o of objs) {
    if (!o.solid || o.kind === "portal") continue;
    if (Math.abs(pl.x - o.x) < (18 + o.w) / 2 && Math.abs(nz - o.z) < (18 + o.d) / 2) return;
  }
  pl.z = nz;
}

function jump() {
  if (!running || locked || paused) return;
  if (pl.on) { pl.vy = st.stage === "ep2" ? 280 : 220; pl.on = false; }
}

/* ---------- draw: Roblox-like plastic blocks ---------- */
function poly(pts, fill) {
  ctx.beginPath();
  ctx.moveTo(pts[0].sx, pts[0].sy);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].sx, pts[i].sy);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function draw() {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  if (st.stage === "ep4") {
    g.addColorStop(0, "#1a2333");
    g.addColorStop(1, "#3a4458");
  } else if (st.stage === "ep2") {
    g.addColorStop(0, "#7ec8ff");
    g.addColorStop(0.55, "#b9e0ff");
    g.addColorStop(1, "#ffe0b2");
  } else {
    g.addColorStop(0, "#5eb0ff");
    g.addColorStop(0.45, "#9fd4ff");
    g.addColorStop(1, "#d7f0ff");
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // soft clouds
  if (st.stage !== "ep4") {
    ctx.fillStyle = "rgba(255,255,255,.55)";
    const t = performance.now() / 80;
    for (let i = 0; i < 5; i++) {
      const cx = ((i * 280 + t) % (W + 200)) - 100;
      const cy = 40 + (i % 3) * 28;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 46, 16, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 28, cy + 4, 32, 14, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawBaseplate();

  const drawables = objs.filter(o => o.shown !== false).map(o => ({ o, z: o.z + (o.x || 0) * 0.001 }));
  drawables.push({ o: { kind: "matya" }, z: pl.z });
  drawables.sort((a, b) => a.z - b.z);
  for (const d of drawables) {
    if (d.o.kind === "matya") drawMatya();
    else if (d.o.kind === "portal") drawPortal(d.o);
    else drawObj(d.o);
  }
}

function drawBaseplate() {
  const step = 48;
  const x0 = Math.floor((camX - 420) / step) * step;
  const x1 = camX + 420;
  const z0 = Math.floor((camZ - 320) / step) * step;
  const z1 = camZ + 320;
  for (let x = x0; x < x1; x += step) {
    for (let z = z0; z < z1; z += step) {
      const shadeI = ((x / step + z / step) & 1) ? 10 : -8;
      const col = st.stage === "ep4" ? shade("#5c6778", shadeI) : st.stage === "ep2" ? shade("#d08a4c", shadeI) : shade("#5ea84a", shadeI);
      isoBox(x + step / 2, z + step / 2, -3, step - 1.5, step - 1.5, 3, col, false);
    }
  }
}

function isoBox(x, z, y, w, d, h, color, studs) {
  const y0 = y, y1 = y + h;
  const hw = w / 2, hd = d / 2;
  const P = (px, pz, py) => project(px, pz, py);
  const t0 = P(x - hw, z - hd, y1), t1 = P(x + hw, z - hd, y1), t2 = P(x + hw, z + hd, y1), t3 = P(x - hw, z + hd, y1);
  const b1 = P(x + hw, z - hd, y0), b2 = P(x + hw, z + hd, y0), b3 = P(x - hw, z + hd, y0);
  poly([t1, t2, b2, b1], shade(color, -28));
  poly([t3, t2, b2, b3], shade(color, -12));
  poly([t0, t1, t2, t3], shade(color, 18));
  if (studs && w > 18 && h > 8) {
    const c = P(x, z, y1 + 0.2);
    ctx.fillStyle = "rgba(255,255,255,.28)";
    ctx.beginPath();
    ctx.ellipse(c.sx, c.sy, Math.max(3, w * 0.08), Math.max(2, w * 0.045), 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawObj(o) {
  const y = o.baseY || 0;
  isoBox(o.x, o.z, y, o.w, o.d, o.h || 20, o.color || "#ccc", o.kind !== "wall");
  if (o.label) nameTag(o.x, o.z, y + (o.h || 20) + 10, o.label);
}

function drawPortal(o) {
  isoBox(o.x - 16, o.z, 0, 10, 10, 62, shade(o.color, -20), false);
  isoBox(o.x + 16, o.z, 0, 10, 10, 62, shade(o.color, -20), false);
  isoBox(o.x, o.z, 58, 42, 10, 10, o.color, false);
  const p = project(o.x, o.z, 30);
  const glow = ctx.createRadialGradient(p.sx, p.sy, 4, p.sx, p.sy, 28);
  glow.addColorStop(0, "rgba(255,255,255,.85)");
  glow.addColorStop(1, o.open ? "rgba(255,255,255,0)" : "rgba(0,0,0,.25)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.ellipse(p.sx, p.sy, 16, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = o.color;
  ctx.lineWidth = 4;
  ctx.stroke();
  nameTag(o.x, o.z, 78, o.label);
}

function nameTag(x, z, y, text) {
  const p = project(x, z, y);
  ctx.font = "800 12px Nunito,sans-serif";
  const tw = ctx.measureText(text).width;
  ctx.fillStyle = "rgba(20,20,20,.72)";
  roundRect(p.sx - tw / 2 - 6, p.sy - 14, tw + 12, 18, 6);
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.textAlign = "center";
  ctx.fillText(text, p.sx, p.sy);
}

function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function shade(hex, amt) {
  if (!hex || hex[0] !== "#" || hex.length < 7) return "#888";
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) + amt, g = ((n >> 8) & 255) + amt, b = (n & 255) + amt;
  r = Math.max(0, Math.min(255, r));
  g = Math.max(0, Math.min(255, g));
  b = Math.max(0, Math.min(255, b));
  return "#" + ((r << 16) | (g << 8) | b).toString(16).padStart(6, "0");
}

function drawMatya() {
  const walking = pl.on && (keys.w || keys.a || keys.s || keys.d || keys.ArrowUp || keys.ArrowDown || keys.ArrowLeft || keys.ArrowRight || joy.on);
  const sw = walking ? Math.sin(performance.now() / 140) * 5 : 0;
  const air = pl.on ? 0 : Math.min(10, Math.abs(pl.vy) * 0.02);
  const x = pl.x, z = pl.z, y = pl.y;
  // shadow
  const sh = project(x, z + 2, 0);
  ctx.fillStyle = "rgba(0,0,0,.22)";
  ctx.beginPath();
  ctx.ellipse(sh.sx, sh.sy, 16, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  // R6-like parts, Matya colors
  isoBox(x - 4, z, y + air, 7, 7, 14 + (sw > 0 ? 2 : 0), "#3e2723", false);
  isoBox(x + 4, z, y + air, 7, 7, 14 + (sw < 0 ? 2 : 0), "#3e2723", false);
  isoBox(x, z, y + 14 + air, 18, 10, 16, "#ff4d9a", false);
  isoBox(x - 12, z, y + 16 + air - Math.max(0, sw) * 0.3, 6, 6, 14, "#ffd0e4", false);
  isoBox(x + 12, z, y + 16 + air - Math.max(0, -sw) * 0.3, 6, 6, 14, "#ffd0e4", false);
  // stars on torso as small cubes
  isoBox(x - 4, z + 5, y + 22 + air, 4, 2, 4, "#ffeb3b", false);
  isoBox(x + 4, z + 5, y + 18 + air, 4, 2, 4, "#ffeb3b", false);
  // head
  isoBox(x, z, y + 30 + air, 16, 14, 14, "#ffd3b6", false);
  // curly hair shell
  isoBox(x, z, y + 40 + air, 20, 16, 8, "#c9a06a", false);
  isoBox(x - 9, z, y + 34 + air, 6, 12, 10, "#c9a06a", false);
  isoBox(x + 9, z, y + 34 + air, 6, 12, 10, "#c9a06a", false);
  // party hat
  isoBox(x, z - 1, y + 48 + air, 8, 8, 4, "#e53935", false);
  isoBox(x, z - 1, y + 52 + air, 5, 5, 4, "#fff", false);
  isoBox(x, z - 1, y + 56 + air, 3, 3, 3, "#e53935", false);
  // face
  const f = project(x, z + 8, y + 38 + air);
  ctx.fillStyle = "#2b2b2b";
  ctx.beginPath();
  ctx.ellipse(f.sx - 4, f.sy, 2.2, 2.8, 0, 0, Math.PI * 2);
  ctx.ellipse(f.sx + 4, f.sy, 2.2, 2.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#5d4037";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(f.sx, f.sy + 5, 3, 0.15, Math.PI - 0.15);
  ctx.stroke();
}

let last = performance.now();
function loop(t) {
  const dt = Math.min(0.033, (t - last) / 1000);
  last = t;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}

function bind() {
  const setk = (e, v) => {
    keys[e.key] = v;
    keys[e.code] = v;
    if (e.key && e.key.length === 1) keys[e.key.toLowerCase()] = v;
    if (e.code === "KeyA") keys.a = v;
    if (e.code === "KeyD") keys.d = v;
    if (e.code === "KeyW") keys.w = v;
    if (e.code === "KeyS") keys.s = v;
  };
  addEventListener("keydown", e => {
    setk(e, true);
    if (e.code === "Space" || e.key === " " || e.code === "ArrowUp") {
      if (st.stage === "ep2" || !keys._jump) { e.preventDefault(); jump(); }
    }
    if ((e.key === "e" || e.key === "E" || e.code === "KeyE") && !e.repeat) useNear();
    if (e.key === "Escape") { paused = !paused; $("#pause").hidden = !paused; }
  });
  addEventListener("keyup", e => setk(e, false));
  addEventListener("blur", () => { for (const k in keys) keys[k] = false; });

  const joyEl = $("#joy"), knob = $("#knob");
  const moveJoy = (cx, cy) => {
    const r = joyEl.getBoundingClientRect();
    let x = cx - (r.left + r.width / 2), y = cy - (r.top + r.height / 2);
    const m = r.width / 2 - 8, L = Math.hypot(x, y) || 1, c = Math.min(L, m);
    joy.x = (x / L) * (c / m);
    joy.z = (y / L) * (c / m);
    knob.style.transform = `translate(${(x / L) * c}px, ${(y / L) * c}px)`;
  };
  joyEl.addEventListener("pointerdown", e => { joy.on = true; joyEl.setPointerCapture(e.pointerId); moveJoy(e.clientX, e.clientY); });
  joyEl.addEventListener("pointermove", e => { if (joy.on) moveJoy(e.clientX, e.clientY); });
  const endJ = () => { joy.on = false; joy.x = joy.z = 0; knob.style.transform = ""; };
  joyEl.addEventListener("pointerup", endJ);
  joyEl.addEventListener("pointercancel", endJ);
  $("#btnJump").addEventListener("pointerdown", e => { e.preventDefault(); jump(); });
  $("#btnE").addEventListener("pointerdown", e => { e.preventDefault(); useNear(); });
}

function boot() {
  running = true;
  $("#game").hidden = false;
  $("#touch").hidden = false;
  $("#hint").hidden = false;
  const n = Math.max(1, ORDER.indexOf(st.stage) + 1);
  setEp(n);
  if (st.stage === "ep1") {
    setGoal(st.obbyDone ? "Зайди в портал TYCOON" : "Осмотри хаб: доска и портал OBBY");
    $("#hint").textContent = "WASD / джойстик · Space прыжок · E взаимодействие";
  } else if (st.stage === "ep2") {
    setGoal("Полоса препятствий до зелёной платформы");
    $("#hint").textContent = "A/D · Space прыжок";
  } else if (st.stage === "ep3") setGoal("Шахта и 3 покупки, затем PC");
  else if (st.stage === "ep4") setGoal("Логи, рубильник, CORE");
  else if (st.stage === "ep5") setGoal("3 узла на площади");
  else if (st.stage === "ep6") setGoal("Новый портал");
  // remember move bases
  loadStage();
  objs.forEach(o => { if (o.move) o._baseX = o.x; });
}

function restart() {
  localStorage.removeItem(KEY);
  location.reload();
}

function init() {
  bind();
  requestAnimationFrame(loop);
  const resumed = ORDER.includes(st.stage);
  $("#bStart").textContent = st.stage === "end" ? "Финал" : resumed && st.stage !== "ep1" ? "Продолжить" : "Начать";
  $("#bNew").hidden = !resumed && st.stage !== "end";
  $("#bStart").onclick = () => {
    $("#menu").hidden = true;
    if (st.stage === "end") { $("#end").hidden = false; return; }
    if (st.stage === "new") st.stage = "ep1";
    boot();
  };
  $("#bNew").onclick = restart;
  $("#bAgain").onclick = restart;
  $("#bMenu").onclick = () => { location.href = "../index.html"; };
  $("#bNext").onclick = () => { location.href = "../chapter35/index.html"; };
  $("#bResume").onclick = () => { paused = false; $("#pause").hidden = true; };
  objs.forEach(o => { if (o.move) o._baseX = o.x; });
}
init();
