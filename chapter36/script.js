"use strict";
const $ = s => document.querySelector(s);
const KEY = "matya-ch36";
const ORDER = ["ep1", "ep2", "ep3", "ep4", "ep5", "ep6"];
let st = {
  stage: "new", met: [], chores: [], parts: [], tasks: [], nodes: [],
  power: false, photo: false,
  volM: 0.45, volS: 0.55, volT: 0.3
};
try { Object.assign(st, JSON.parse(localStorage.getItem(KEY) || "{}")); } catch { /* */ }
["met", "chores", "parts", "tasks", "nodes"].forEach(k => { if (!Array.isArray(st[k])) st[k] = []; });
if (!ORDER.includes(st.stage) && st.stage !== "end" && st.stage !== "new") st.stage = "ep1";
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* */ } };
function toast(t) {
  const e = $("#toast"); e.textContent = t; e.classList.add("show");
  clearTimeout(toast._t); toast._t = setTimeout(() => e.classList.remove("show"), 2000);
}
const setEp = n => { $("#epLabel").textContent = "Эпизод " + n + "/6"; };
const setGoal = t => { $("#goal").textContent = t; };
const has = (a, id) => st[a].includes(id);

let actx, gM, gS, gT, mood = "idle", notes = [], mi = 0, macc = 0;
function audio() {
  if (actx) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  actx = new AC();
  gM = actx.createGain(); gS = actx.createGain(); gT = actx.createGain();
  gM.connect(actx.destination); gS.connect(actx.destination); gT.connect(actx.destination);
  applyVol();
}
function applyVol() { if (!actx) return; gM.gain.value = st.volM; gS.gain.value = st.volS; gT.gain.value = st.volT; }
function tone(f, d, type, node, v) {
  if (!actx || v <= 0.01) return;
  const o = actx.createOscillator(), g = actx.createGain();
  o.type = type; o.frequency.value = f;
  g.gain.setValueAtTime(v, actx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + d);
  o.connect(g); g.connect(node); o.start(); o.stop(actx.currentTime + d + 0.02);
}
function sfx(k) {
  audio(); if (!actx) return;
  if (k === "step") tone(180, 0.04, "triangle", gS, 0.04);
  if (k === "item") tone(520, 0.08, "square", gS, 0.05);
  if (k === "tv") tone(90 + Math.random() * 40, 0.12, "sawtooth", gS, 0.04);
  if (k === "blip") tone(740 + Math.random() * 180, 0.03, "square", gT, 0.045);
  if (k === "yay") tone(660, 0.1, "triangle", gS, 0.05);
  if (k === "door") tone(240, 0.08, "square", gS, 0.04);
}
function setMood(m) {
  if (mood === m) return;
  mood = m; mi = 0; macc = 0;
  notes = m === "tense" ? [220, 196, 174, 196, 164, 196] : m === "soft" ? [392, 440, 494, 440, 392, 349] : [392, 494, 587, 494, 440, 523, 440, 392];
}
function music(dt) {
  if (!actx || mood === "idle" || st.volM < 0.01) return;
  macc += dt;
  if (macc < (mood === "tense" ? 0.26 : 0.32)) return;
  macc = 0;
  tone(notes[mi % notes.length], 0.22, "triangle", gM, 0.05);
  mi++;
}

const cv = $("#cv"), ctx = cv.getContext("2d");
let W = 0, H = 0;
addEventListener("resize", () => { W = cv.width = innerWidth; H = cv.height = innerHeight; });
W = cv.width = innerWidth; H = cv.height = innerHeight;

const pl = { x: 0, y: 0, face: 1, mood: "idle" };
const keys = {}, joy = { x: 0, y: 0, on: false };
let walls = [], spots = [], npcs = [], floors = [];
let near = null, locked = false, paused = false, running = false, camX = 0, camY = 0, stepT = 0;
const wall = (x, y, w, h) => walls.push({ x, y, w, h });
const spot = o => spots.push(o);
const guy = o => { o.i = 0; o.bob = Math.random() * 5; npcs.push(o); };
function blocked(x, y) {
  const r = 12;
  return walls.some(w => x + r > w.x && x - r < w.x + w.w && y + r > w.y && y - r < w.y + w.h);
}

function house(extra) {
  walls = []; spots = []; npcs = []; floors = [];
  floors.push({ x: 40, y: 40, w: 980, h: 700, c: "#c8e6c9" });
  floors.push({ x: 80, y: 80, w: 900, h: 560, c: "#ffe0b2" });
  wall(60, 60, 940, 16); wall(60, 640, 940, 16); wall(60, 60, 16, 580); wall(984, 60, 16, 596);
  wall(60, 300, 280, 16); wall(420, 300, 200, 16); // gap door 340-420
  wall(500, 76, 16, 240);
  wall(700, 76, 16, 180); wall(700, 320, 16, 180);
  if (!extra) {
    spot({ id: "tv", x: 220, y: 180, kind: "tv", label: "ТЕЛЕВИЗОР", color: "#37474f" });
    spot({ id: "cola", x: 250, y: 420, kind: "meet", who: "rick", label: "РИК", color: "#ff8a65" });
    spot({ id: "sofa", x: 430, y: 180, kind: "meet", who: "neil", label: "НИЛ", color: "#546e7a" });
    spot({ id: "mirror", x: 860, y: 290, kind: "meet", who: "len", label: "ЛЕН", color: "#ab47bc" });
    spot({ id: "fridge", x: 860, y: 460, kind: "look", label: "ХОЛОДИЛЬНИК", color: "#4fc3f7" });
    spot({ id: "garage", x: 500, y: 560, kind: "look", label: "ГАРАЖ", color: "#8d6e63" });
    guy({ id: "rick", name: "Рик", x: 250, y: 460, color: "#ff8a65", kind: "rick", path: [[250, 460], [320, 480], [250, 460]] });
    guy({ id: "neil", name: "Нил", x: 430, y: 220, color: "#455a64", kind: "neil", path: [[430, 220], [480, 200]] });
    guy({ id: "len", name: "Лен", x: 820, y: 290, color: "#8e24aa", kind: "len", path: [[820, 290], [880, 300], [820, 290]] });
  }
  pl.x = 200; pl.y = 560;
}
function choresMap() {
  house(true);
  spot({ id: "sink", x: 860, y: 400, kind: "chore", need: "sink", label: "ПОСУДА", color: "#4fc3f7" });
  spot({ id: "poster", x: 820, y: 180, kind: "chore", need: "poster", label: "ЗЕРКАЛО", color: "#ce93d8" });
  spot({ id: "can", x: 280, y: 420, kind: "chore", need: "can", label: "БАНКИ", color: "#ff8a65" });
  spot({ id: "box", x: 520, y: 500, kind: "powerbox", label: "ЩИТОК", color: "#ffeb3b" });
  spot({ id: "tv", x: 220, y: 180, kind: "tv2", label: "ТЕЛЕВИЗОР", color: "#263238" });
  guy({ id: "rick", name: "Рик", x: 300, y: 500, color: "#ff8a65", kind: "rick", path: [[300, 500], [360, 520]] });
  guy({ id: "neil", name: "Нил", x: 460, y: 200, color: "#455a64", kind: "neil", path: [[460, 200], [420, 230]] });
  guy({ id: "len", name: "Лен", x: 800, y: 240, color: "#8e24aa", kind: "len", path: [[800, 240], [860, 220]] });
  pl.x = 200; pl.y = 560;
}
function shed() {
  walls = []; spots = []; npcs = []; floors = [{ x: 40, y: 40, w: 1000, h: 680, c: "#b0bec5" }];
  wall(40, 40, 1000, 16); wall(40, 700, 1000, 16); wall(40, 40, 16, 676); wall(1024, 40, 16, 676);
  wall(360, 40, 16, 280); wall(360, 420, 16, 280);
  ["coil", "lamp", "chip"].forEach((id, i) => {
    spot({ id, x: 160 + i * 70, y: 200, kind: "part", label: id.toUpperCase(), color: "#ffd54f", gone: has("parts", id) });
  });
  spot({ id: "lock1", x: 520, y: 220, kind: "locker", label: "ШКАФ", color: "#6d4c41" });
  spot({ id: "tx", x: 760, y: 360, kind: "tx", label: "ПЕРЕДАТЧИК", color: "#ef5350" });
  guy({ id: "kai", name: "Кай", x: 700, y: 480, color: "#37474f", kind: "kai", path: [[700, 480], [780, 500], [700, 480]] });
  guy({ id: "rick", name: "Рик", x: 500, y: 520, color: "#ff8a65", kind: "rick", path: [[500, 520], [560, 540]] });
  pl.x = 140; pl.y = 560;
}
function town() {
  walls = []; spots = []; npcs = []; floors = [{ x: 20, y: 20, w: 1100, h: 760, c: "#bbdefb" }];
  wall(20, 20, 1100, 16); wall(20, 760, 1100, 16); wall(20, 20, 16, 756); wall(1104, 20, 16, 756);
  wall(380, 20, 16, 400); wall(380, 520, 16, 256);
  wall(760, 180, 16, 260);
  wall(760, 560, 16, 200);
  spot({ id: "pwr", x: 200, y: 200, kind: "task", need: "pwr", label: "ПИТАНИЕ", color: "#ffeb3b" });
  spot({ id: "code", x: 560, y: 240, kind: "task", need: "code", label: "КОД", color: "#7e57c2" });
  spot({ id: "ant", x: 900, y: 500, kind: "task", need: "ant", label: "АНТЕННА", color: "#26c6da" });
  spot({ id: "screen", x: 560, y: 560, kind: "screen", label: "ЭКРАН", color: "#111" });
  guy({ id: "kai", name: "Кай", x: 560, y: 400, color: "#37474f", kind: "kai", path: [[560, 400], [620, 420]] });
  guy({ id: "len", name: "Лен", x: 900, y: 280, color: "#8e24aa", kind: "len", path: [[900, 280], [960, 300]] });
  pl.x = 120; pl.y = 640;
}
function lab() {
  walls = []; spots = []; npcs = []; floors = [{ x: 30, y: 30, w: 1040, h: 700, c: "#eceff1" }];
  wall(30, 30, 1040, 16); wall(30, 710, 1040, 16); wall(30, 30, 16, 696); wall(1054, 30, 16, 696);
  spot({ id: "n1", x: 220, y: 220, kind: "pz", which: "n1", label: "ЦЕПЬ", color: has("nodes", "n1") ? "#69f0ae" : "#ffeb3b" });
  spot({ id: "n2", x: 520, y: 220, kind: "pz", which: "n2", label: "БЛОКИ", color: has("nodes", "n2") ? "#69f0ae" : "#ff8a65" });
  spot({ id: "n3", x: 820, y: 220, kind: "pz", which: "n3", label: "СИГНАЛ", color: has("nodes", "n3") ? "#69f0ae" : "#26c6da" });
  spot({ id: "core", x: 520, y: 520, kind: "core", label: "ЯДРО", color: "#ef5350" });
  ["rick", "neil", "len", "kai"].forEach((id, i) => {
    const meta = { rick: ["Рик", "#ff8a65"], neil: ["Нил", "#455a64"], len: ["Лен", "#8e24aa"], kai: ["Кай", "#37474f"] }[id];
    guy({ id, name: meta[0], x: 180 + i * 180, y: 620, color: meta[1], kind: id, path: [[180 + i * 180, 620], [200 + i * 180, 650]] });
  });
  pl.x = 120; pl.y = 480;
}
function yard() {
  walls = []; spots = []; npcs = []; floors = [{ x: 20, y: 20, w: 1100, h: 760, c: "#a5d6a7" }];
  wall(20, 20, 1100, 16); wall(20, 760, 1100, 16); wall(20, 20, 16, 756); wall(1104, 20, 16, 756);
  spot({ id: "cam", x: 520, y: 360, kind: "photo", label: "ФОТО", color: "#fff" });
  spot({ id: "portal", x: 860, y: 560, kind: "portal", label: "ПОРТАЛ", color: "#69f0ae" });
  ["rick", "neil", "len", "kai"].forEach((id, i) => {
    const meta = { rick: ["Рик", "#ff8a65"], neil: ["Нил", "#455a64"], len: ["Лен", "#8e24aa"], kai: ["Кай", "#37474f"] }[id];
    guy({ id, name: meta[0], x: 360 + i * 90, y: 420, color: meta[1], kind: id, path: [[360 + i * 90, 420], [370 + i * 90, 450]] });
  });
  pl.x = 200; pl.y = 600;
}
function build() {
  const s = st.stage;
  if (s === "ep1") house(false);
  else if (s === "ep2") choresMap();
  else if (s === "ep3") shed();
  else if (s === "ep4") town();
  else if (s === "ep5") lab();
  else yard();
  $("#bag").hidden = s !== "ep3";
  if (s === "ep3") $("#bag").textContent = "детали " + st.parts.length + "/3";
}

let printing = false, printed = "", full = "", dlgRes = null, typeT = 0;
function say(name, text, portrait) {
  return new Promise(res => {
    audio(); locked = true; printing = true; printed = ""; full = text; dlgRes = res;
    $("#dlg").hidden = false;
    $("#dlgName").textContent = name;
    $("#dlgText").textContent = "";
    $("#portrait").className = portrait;
  });
}
function typeStep(dt) {
  if (!printing) return;
  typeT += dt;
  if (typeT < 0.028) return;
  typeT = 0;
  if (printed.length < full.length) { printed += full[printed.length]; $("#dlgText").textContent = printed; sfx("blip"); }
  else printing = false;
}
function dlgClick() {
  if ($("#dlg").hidden) return;
  if (printing) { printing = false; printed = full; $("#dlgText").textContent = full; return; }
  $("#dlg").hidden = true; locked = false;
  const r = dlgRes; dlgRes = null; if (r) r();
}
function showPanel(html) { locked = true; $("#panel").innerHTML = html; $("#overlay").hidden = false; }
function closePanel() { $("#overlay").hidden = true; locked = false; }

const LINES = {
  rick: ["Рик", "Я Рик. Если в доме тихо — это подозрительно. Будешь с нами? Газировка в холодильнике, только банку оставь.", "p-rick"],
  neil: ["Нил", "Нил. Я собирался ничего не делать. Ты из портала? Ладно. Только не включай телевизор на полную.", "p-neil"],
  len: ["Лен", "Лен. Сначала скажи, что причёска в порядке. ...Ладно, ты нормальная. Оставайся, только зеркало моё.", "p-len"]
};

async function useNear() {
  if (!near || locked) return;
  const o = near;
  if (o.kind === "meet") {
    if (!has("met", o.who)) st.met.push(o.who);
    save();
    const L = LINES[o.who];
    await say(L[0], L[1], L[2]);
    if (st.met.length >= 3) setGoal("Включи телевизор в гостиной");
    return;
  }
  if (o.kind === "look") {
    await say("Матя", o.id === "fridge" ? "В холодильнике три банки и одна загадочная коробка." : "В гараже инструменты и чей-то плакат.", "p-matya");
    return;
  }
  if (o.kind === "tv") {
    if (st.met.length < 3) { toast("Сначала познакомься со всеми тремя"); return; }
    sfx("tv");
    await say("Матя", "Экран сыпется. Это не обычные помехи.", "p-matya");
    await say("Сигнал", "…… …… MATYA ……", "p-sys");
    await say("Рик", "Так. Обычный день отменяется. Идём разбираться, но сначала дом.", "p-rick");
    st.stage = "ep2"; save();
    begin(2, "Посуда, зеркало, банки, потом щиток и телевизор", "Эпизод 2");
    return;
  }
  if (o.kind === "chore") {
    if (!has("chores", o.need)) st.chores.push(o.need);
    save(); sfx("item");
    const t = { sink: "Посуда вымыта. Нил даже хмыкнул.", poster: "Лен доволен: отражение на месте.", can: "Банки в ряд. Рик назвал это искусством." }[o.need];
    await say("Матя", t, "p-matya");
    setGoal("Дела " + st.chores.length + "/3, потом жёлтый щиток");
    return;
  }
  if (o.kind === "powerbox") {
    if (st.chores.length < 3) { toast("Сначала три домашних дела"); return; }
    st.power = true; save(); sfx("yay");
    await say("Нил", "Щиток щёлкает сам. Кто-то дёргает сеть снаружи.", "p-neil");
    setGoal("Теперь телевизор");
    return;
  }
  if (o.kind === "tv2") {
    if (!st.power) { toast("Сначала щиток"); return; }
    sfx("tv");
    await say("Сигнал", "△ ○ □  —  36  —  ???", "p-sys");
    await say("Рик", "Это уже не наш канал. Слышите мотор у сарая?", "p-rick");
    st.stage = "ep3"; save();
    begin(3, "Собери 3 детали и включи передатчик", "Эпизод 3");
    return;
  }
  if (o.kind === "part" && !o.gone) {
    st.parts.push(o.id); o.gone = true; save(); sfx("item");
    $("#bag").textContent = "детали " + st.parts.length + "/3";
    toast(o.label);
    return;
  }
  if (o.kind === "locker") {
    await say("Кай", "В шкафу схемы старых антенн. И чья-то кружка. Не моя.", "p-kai");
    return;
  }
  if (o.kind === "tx") {
    if (st.parts.length < 3) { toast("Нужны 3 детали"); return; }
    sfx("tv");
    await say("Кай", "Я Кай. Передатчик ловит не город, а следы чужих миров. Ты уже была в нескольких.", "p-kai");
    await say("Передатчик", "TRACE: HUB / PARK / RHYTHM / BLOCKS / NIGHT", "p-sys");
    st.stage = "ep4"; save();
    begin(4, "Питание, код и антенна — три метки", "Эпизод 4");
    return;
  }
  if (o.kind === "task") {
    if (has("tasks", o.need)) { toast("Уже сделано"); return; }
    if (o.need === "pwr") {
      st.tasks.push("pwr"); save(); sfx("yay");
      await say("Кай", "Питание передатчика вернулось. Не трогай красный провод. Он для вида.", "p-kai");
    } else if (o.need === "code") {
      const ok = await askCode();
      if (!ok) return;
      st.tasks.push("code"); save();
      await say("Нил", "Код 36. Как номер этого дня. Слишком в лоб, поэтому и подходит.", "p-neil");
    } else {
      st.tasks.push("ant"); save(); sfx("item");
      await say("Лен", "Антенну повернул. Заодно проверил, не помялась ли чёлка. Не помялась.", "p-len");
    }
    setGoal("Задачи " + st.tasks.length + "/3, затем экран");
    return;
  }
  if (o.kind === "screen") {
    if (st.tasks.length < 3) { toast("Сначала три задачи"); return; }
    await say("Сигнал", "SIGNAL SOURCE: UNKNOWN. PREVIOUS WORLDS: DETECTED. PLAYER: MATYA. CONNECTION: ACTIVE.", "p-sys");
    await say("Кай", "Все к стойкам. Рик на кнопках, Нил на схемах, Лен таскает детали, я держу частоту. Ты — главная.", "p-kai");
    st.stage = "ep5"; save();
    begin(5, "Цепь, блоки и сигнал, потом ядро", "Эпизод 5");
    return;
  }
  if (o.kind === "pz") return openPz(o.which);
  if (o.kind === "core") {
    if (st.nodes.length < 3) { toast("Сначала три головоломки"); return; }
    sfx("yay");
    await say("Рик", "Гудит ровно. Я бы даже включил музыку, но Нил смотрит.", "p-rick");
    await say("Кай", "Передатчик стабилен. Сигнал ещё где-то есть, но дом больше не прыгает.", "p-kai");
    st.stage = "ep6"; save();
    begin(6, "Фото у дома, потом портал", "Эпизод 6");
    return;
  }
  if (o.kind === "photo") {
    st.photo = true; save(); sfx("yay");
    await say("Рик", "Всем встать. Лен, это не только твой кадр.", "p-rick");
    await say("Нил", "Если моргну, переснимать не буду.", "p-neil");
    await say("Лен", "Я в центре. Ладно, почти в центре.", "p-len");
    await say("Кай", "Портал справа. Он не наш. Я только вижу, что он открылся.", "p-kai");
    pl.mood = "happy";
    return;
  }
  if (o.kind === "portal") {
    if (!st.photo) { toast("Сначала общее фото"); return; }
    await say("Матя", "Спасибо за самый странный обычный день.", "p-matya");
    showPanel(`<h3>THAT WAS A WEIRD DAY...</h3>
      <p>EDDS— нет.</p>
      <p>HOUSE: STABLE</p>
      <p>TEAM STATUS: UNITED</p>
      <p>TRANSMITTER: RESTORED</p>
      <p>UNKNOWN SIGNAL: DETECTED</p>
      <p>NEXT DESTINATION: UNKNOWN</p>
      <p>CHAPTER 36 COMPLETED</p>
      <button class="act" id="fin" style="width:100%">Завершить</button>`);
    $("#fin").onclick = () => {
      closePanel(); st.stage = "end"; save(); running = false; setMood("idle"); $("#end").hidden = false;
    };
  }
}
function askCode() {
  return new Promise(res => {
    showPanel(`<h3>КОД ОБОРУДОВАНИЯ</h3><p>Номер этого дня</p>
      <input id="code" inputmode="numeric" style="width:100%;padding:8px;font:inherit;font-weight:900;border:3px solid #111;border-radius:8px">
      <button class="act" id="okc" style="width:100%;margin-top:8px">Открыть</button>`);
    $("#okc").onclick = () => {
      if ($("#code").value.trim() === "36") { closePanel(); sfx("yay"); res(true); }
      else { toast("Не тот код"); sfx("tv"); }
    };
  });
}
function openPz(id) {
  if (has("nodes", id)) { toast("Уже готово"); return; }
  if (id === "n1") {
    showPanel(`<h3>ЦЕПЬ</h3><p>Порядок: 1, затем 2, затем 3</p><div id="pz"></div>`);
    let step = 1;
    [1, 2, 3].forEach(n => {
      const b = document.createElement("button");
      b.className = "pz"; b.textContent = n;
      b.onclick = () => {
        if (n !== step) { step = 1; $("#pz").querySelectorAll(".pz").forEach(x => x.classList.remove("on")); return; }
        b.classList.add("on"); step++;
        if (step > 3) doneNode(id);
      };
      $("#pz").appendChild(b);
    });
  } else if (id === "n2") {
    showPanel(`<h3>БЛОКИ</h3><p>Слева направо: катушка, лампа, чип. Нажми К Л Ч</p><div id="pz"></div>`);
    const seq = ["К", "Л", "Ч"]; let i = 0;
    ["Л", "К", "Ч"].forEach(n => {
      const b = document.createElement("button");
      b.className = "pz"; b.textContent = n;
      b.onclick = () => {
        if (n !== seq[i]) { i = 0; $("#pz").querySelectorAll(".pz").forEach(x => x.classList.remove("on")); return; }
        b.classList.add("on"); i++;
        if (i === 3) doneNode(id);
      };
      $("#pz").appendChild(b);
    });
  } else {
    showPanel(`<h3>СИГНАЛЫ</h3><p>Совмести пары: A1 B1 A2 B2</p><div id="pz"></div>`);
    const seq = ["A1", "B1", "A2", "B2"]; let i = 0;
    seq.forEach(n => {
      const b = document.createElement("button");
      b.className = "pz"; b.textContent = n;
      b.onclick = () => {
        if (n !== seq[i]) { i = 0; $("#pz").querySelectorAll(".pz").forEach(x => x.classList.remove("on")); return; }
        b.classList.add("on"); i++;
        if (i === 4) doneNode(id);
      };
      $("#pz").appendChild(b);
    });
  }
}
function doneNode(id) {
  if (!has("nodes", id)) st.nodes.push(id);
  save(); closePanel(); sfx("yay");
  toast("Узел " + st.nodes.length + "/3");
  build();
  if (st.nodes.length >= 3) setGoal("Подойди к красному ядру");
}
function begin(n, goal, t) {
  setEp(n); setGoal(goal); build(); toast(t);
  setMood(n === 4 || n === 5 ? "tense" : n === 6 ? "soft" : "fun");
}

function update(dt) {
  music(dt); typeStep(dt);
  if (!running || paused || locked) return;
  let ix = 0, iy = 0;
  if (keys.w || keys.ArrowUp) iy -= 1;
  if (keys.s || keys.ArrowDown) iy += 1;
  if (keys.a || keys.ArrowLeft) ix -= 1;
  if (keys.d || keys.ArrowRight) ix += 1;
  ix += joy.x; iy += joy.y;
  const len = Math.hypot(ix, iy);
  if (len > 0.12) {
    ix /= len; iy /= len;
    const sp = 150 * dt;
    if (!blocked(pl.x + ix * sp, pl.y)) pl.x += ix * sp;
    if (!blocked(pl.x, pl.y + iy * sp)) pl.y += iy * sp;
    if (ix < -0.1) pl.face = -1; else if (ix > 0.1) pl.face = 1;
    pl.mood = "walk";
    stepT += dt; if (stepT > 0.34) { stepT = 0; sfx("step"); }
  } else { pl.mood = "idle"; stepT = 0; }
  npcs.forEach(n => {
    if (!n.path || n.path.length < 2) return;
    const b = n.path[(n.i + 1) % n.path.length];
    const dx = b[0] - n.x, dy = b[1] - n.y, d = Math.hypot(dx, dy) || 1;
    n.x += dx / d * 28 * dt; n.y += dy / d * 28 * dt;
    if (d < 6) n.i = (n.i + 1) % n.path.length;
  });
  near = null; let best = 42;
  spots.forEach(o => {
    if (o.gone) return;
    const d = Math.hypot(pl.x - o.x, pl.y - o.y);
    if (d < best) { best = d; near = o; }
  });
  $("#prompt").hidden = !near;
  if (near) $("#prompt").textContent = "E — " + near.label;
  camX += (pl.x - camX) * 0.14;
  camY += (pl.y - camY) * 0.14;
}

function rr(x, y, w, h, c) {
  ctx.fillStyle = c;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = "#111"; ctx.lineWidth = 3; ctx.strokeRect(x, y, w, h);
}
function draw() {
  ctx.fillStyle = "#87d6ff";
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(W / 2 - camX, H / 2 - camY);
  floors.forEach(f => { ctx.fillStyle = f.c; ctx.fillRect(f.x, f.y, f.w, f.h); });
  walls.forEach(w => rr(w.x, w.y, w.w, w.h, "#fff8e1"));
  spots.forEach(o => {
    if (o.gone) return;
    ctx.fillStyle = o.color;
    ctx.beginPath(); ctx.arc(o.x, o.y, 14, 0, 7); ctx.fill();
    ctx.strokeStyle = "#111"; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = "#111"; ctx.font = "800 12px Nunito"; ctx.textAlign = "center";
    ctx.fillText(o.label, o.x, o.y - 20);
  });
  npcs.forEach(drawPal);
  drawMatya(pl.x, pl.y);
  if (st.stage === "ep6" && st.photo) {
    ctx.strokeStyle = "#111"; ctx.lineWidth = 4;
    ctx.strokeRect(300, 300, 520, 220);
    ctx.fillStyle = "#111"; ctx.font = "900 16px Nunito"; ctx.fillText("КАДР", 560, 290);
  }
  ctx.restore();
}
function drawPal(n) {
  const b = Math.sin(performance.now() / 180 + n.bob) * 2;
  ctx.save(); ctx.translate(n.x, n.y + b);
  ctx.fillStyle = n.color;
  ctx.fillRect(-12, -8, 24, 22); ctx.strokeRect(-12, -8, 24, 22);
  ctx.fillStyle = "#ffe0b2";
  ctx.fillRect(-10, -26, 20, 16); ctx.strokeRect(-10, -26, 20, 16);
  ctx.fillStyle = "#111";
  ctx.fillRect(-6, -20, 3, 3); ctx.fillRect(3, -20, 3, 3);
  if (n.kind === "rick") { ctx.fillStyle = "#e53935"; ctx.fillRect(10, -4, 6, 10); }
  if (n.kind === "len") { ctx.strokeStyle = "#111"; ctx.strokeRect(12, -18, 10, 14); }
  if (n.kind === "kai") { ctx.fillStyle = "#ef5350"; ctx.fillRect(-14, -30, 8, 6); }
  if (n.kind === "neil") { ctx.fillStyle = "#111"; ctx.fillRect(-11, -28, 22, 5); }
  ctx.restore();
}
function drawMatya(x, y) {
  const b = pl.mood === "walk" ? Math.sin(performance.now() / 90) * 3 : Math.sin(performance.now() / 300);
  ctx.save(); ctx.translate(x, y + b); ctx.scale(pl.face, 1);
  ctx.fillStyle = "#5d4037"; ctx.fillRect(-8, 8, 6, 10); ctx.fillRect(2, 8, 6, 10);
  ctx.fillStyle = "#ff4d9a"; ctx.fillRect(-11, -8, 22, 18); ctx.strokeStyle = "#111"; ctx.strokeRect(-11, -8, 22, 18);
  ctx.fillStyle = "#ffd54f"; ctx.fillRect(-6, -2, 4, 4); ctx.fillRect(2, 0, 4, 4);
  ctx.fillStyle = "#f6d2b5"; ctx.fillRect(-9, -24, 18, 14); ctx.strokeRect(-9, -24, 18, 14);
  ctx.fillStyle = "#c9a66b"; ctx.fillRect(-12, -30, 24, 10); ctx.strokeRect(-12, -30, 24, 10);
  ctx.fillStyle = "#e53935"; ctx.fillRect(-4, -36, 3, 6);
  ctx.fillStyle = "#fff"; ctx.fillRect(-1, -36, 3, 6);
  ctx.fillStyle = "#e53935"; ctx.fillRect(2, -36, 3, 6);
  ctx.fillStyle = "#5d4037"; ctx.fillRect(-5, -20, 3, 3); ctx.fillRect(2, -20, 3, 3);
  ctx.restore();
}

let last = performance.now();
function loop(t) {
  const dt = Math.min(0.033, (t - last) / 1000); last = t;
  update(dt); if (running) draw();
  requestAnimationFrame(loop);
}
async function boot() {
  audio(); running = true;
  $("#game").hidden = false; $("#touch").hidden = false; $("#hint").hidden = false;
  $("#hint").textContent = "WASD или джойстик · E · Esc пауза";
  if (st.stage === "new") st.stage = "ep1";
  const n = Math.max(1, ORDER.indexOf(st.stage) + 1);
  setEp(n); build();
  setMood(st.stage === "ep4" || st.stage === "ep5" ? "tense" : "fun");
  const goals = {
    ep1: "Поговори с Риком, Нилом и Леном, затем телевизор",
    ep2: "Три дела, щиток, телевизор",
    ep3: "3 детали и передатчик",
    ep4: "Питание, код 36, антенна, экран",
    ep5: "Три стойки и ядро",
    ep6: "Фото, затем портал"
  };
  setGoal(goals[st.stage] || "—");
  if (st.stage === "ep1") await say("Матя", "Лужайка, кривой дом и кто-то уже спорит на крыльце. Обычный день, значит.", "p-matya");
}
function restart() { localStorage.removeItem(KEY); location.reload(); }
function bind() {
  const setk = (e, v) => {
    keys[e.key] = v;
    if (e.code === "KeyW" || e.code === "ArrowUp") keys.w = keys.ArrowUp = v;
    if (e.code === "KeyS" || e.code === "ArrowDown") keys.s = keys.ArrowDown = v;
    if (e.code === "KeyA" || e.code === "ArrowLeft") keys.a = keys.ArrowLeft = v;
    if (e.code === "KeyD" || e.code === "ArrowRight") keys.d = keys.ArrowRight = v;
  };
  addEventListener("keydown", e => {
    audio(); setk(e, true);
    if ((e.code === "KeyE" || e.code === "Space") && !e.repeat) { e.preventDefault(); if (!$("#dlg").hidden) dlgClick(); else useNear(); }
    if (e.key === "Escape") { paused = !paused; $("#pause").hidden = !paused; }
  });
  addEventListener("keyup", e => setk(e, false));
  $("#dlg").onclick = dlgClick;
  const joyEl = $("#joy"), knob = $("#knob");
  const mv = (cx, cy) => {
    const r = joyEl.getBoundingClientRect();
    let x = cx - r.left - r.width / 2, y = cy - r.top - r.height / 2;
    const m = r.width / 2 - 6, L = Math.hypot(x, y) || 1, c = Math.min(L, m);
    joy.x = x / L * (c / m); joy.y = y / L * (c / m);
    knob.style.transform = `translate(${x / L * c}px,${y / L * c}px)`;
  };
  joyEl.addEventListener("pointerdown", e => { joy.on = true; joyEl.setPointerCapture(e.pointerId); mv(e.clientX, e.clientY); });
  joyEl.addEventListener("pointermove", e => { if (joy.on) mv(e.clientX, e.clientY); });
  const end = () => { joy.on = false; joy.x = joy.y = 0; knob.style.transform = ""; };
  joyEl.addEventListener("pointerup", end);
  joyEl.addEventListener("pointercancel", end);
  $("#btnE").onclick = () => { if (!$("#dlg").hidden) dlgClick(); else useNear(); };
  $("#vM").oninput = e => { st.volM = e.target.value / 100; applyVol(); save(); };
  $("#vS").oninput = e => { st.volS = e.target.value / 100; applyVol(); save(); };
  $("#vT").oninput = e => { st.volT = e.target.value / 100; applyVol(); save(); };
}
function init() {
  bind(); requestAnimationFrame(loop);
  $("#vM").value = Math.round(st.volM * 100);
  $("#vS").value = Math.round(st.volS * 100);
  $("#vT").value = Math.round(st.volT * 100);
  const resumed = ORDER.includes(st.stage);
  $("#bStart").textContent = st.stage === "end" ? "Финал" : resumed && st.stage !== "ep1" ? "Продолжить" : "Начать";
  $("#bNew").hidden = st.stage === "new";
  $("#bStart").onclick = () => {
    $("#menu").hidden = true;
    if (st.stage === "end") { $("#end").hidden = false; return; }
    boot();
  };
  $("#bNew").onclick = restart;
  $("#bAgain").onclick = restart;
  $("#bMenu").onclick = () => { location.href = "../index.html"; };
  $("#bNext").onclick = () => { location.href = "../chapter37/index.html"; };
  $("#bResume").onclick = () => { paused = false; $("#pause").hidden = true; };
}
init();
