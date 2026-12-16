"use strict";
const $ = s => document.querySelector(s);
const KEY = "matya-ch35";
const ORDER = ["ep1", "ep2", "ep3", "ep4", "ep5", "ep6"];
let st = {
  stage: "new",
  pass: false, sawShow: false, badge: false,
  fuse: false, power: false, terms: [],
  nodes: [],
  volM: 0.4, volS: 0.55, volT: 0.35
};
try { Object.assign(st, JSON.parse(localStorage.getItem(KEY) || "{}")); } catch { /* */ }
if (!Array.isArray(st.terms)) st.terms = [];
if (!Array.isArray(st.nodes)) st.nodes = [];
if (!ORDER.includes(st.stage) && st.stage !== "end" && st.stage !== "new") st.stage = "ep1";
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* */ } };

function toast(t) {
  const e = $("#toast");
  e.textContent = t;
  e.classList.add("show");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => e.classList.remove("show"), 2200);
}
const setEp = n => { $("#epLabel").textContent = "Эпизод " + n + "/6"; };
const setGoal = t => { $("#goal").textContent = t; };

/* ---------- audio (no voices) ---------- */
let actx, gM, gS, gT, musicTimer = 0, mood = "idle", stepT = 0;
function audio() {
  if (actx) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  actx = new AC();
  gM = actx.createGain(); gS = actx.createGain(); gT = actx.createGain();
  gM.connect(actx.destination); gS.connect(actx.destination); gT.connect(actx.destination);
  applyVol();
}
function applyVol() {
  if (!actx) return;
  gM.gain.value = st.volM;
  gS.gain.value = st.volS;
  gT.gain.value = st.volT;
}
function tone(freq, dur, type, gainNode, vol) {
  if (!actx || vol <= 0.01) return;
  const o = actx.createOscillator();
  const g = actx.createGain();
  o.type = type || "sine";
  o.frequency.value = freq;
  g.gain.setValueAtTime(vol, actx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + dur);
  o.connect(g); g.connect(gainNode);
  o.start(); o.stop(actx.currentTime + dur + 0.02);
}
function sfx(kind) {
  audio(); if (!actx) return;
  if (kind === "step") tone(140 + Math.random() * 40, 0.05, "triangle", gS, 0.05);
  if (kind === "door") tone(220, 0.12, "square", gS, 0.04);
  if (kind === "term") { tone(880, 0.06, "square", gS, 0.04); tone(1320, 0.08, "square", gS, 0.03); }
  if (kind === "err") tone(90, 0.2, "sawtooth", gS, 0.05);
  if (kind === "power") tone(440, 0.15, "sawtooth", gS, 0.04);
  if (kind === "blip") tone(700 + Math.random() * 250, 0.035, "square", gT, 0.05);
}
let musicNotes = [], musicI = 0, musicAcc = 0;
function setMood(m) {
  if (mood === m) return;
  mood = m;
  musicI = 0; musicAcc = 0;
  musicNotes = m === "tense"
    ? [196, 233, 196, 174, 196, 155, 174, 196]
    : m === "soft"
      ? [262, 330, 392, 330, 294, 330, 349, 330]
      : [349, 440, 523, 440, 392, 494, 440, 349];
}
function music(dt) {
  if (!actx || mood === "idle" || st.volM <= 0.01) return;
  musicAcc += dt;
  const gap = mood === "tense" ? 0.28 : 0.36;
  if (musicAcc < gap) return;
  musicAcc = 0;
  tone(musicNotes[musicI % musicNotes.length], mood === "tense" ? 0.22 : 0.3, "triangle", gM, 0.06);
  if (mood !== "tense" && musicI % 2 === 0) tone(musicNotes[musicI % musicNotes.length] / 2, 0.3, "sine", gM, 0.04);
  musicI++;
}

/* ---------- world ---------- */
const cv = $("#cv"), ctx = cv.getContext("2d");
let W = 0, H = 0;
const resize = () => { W = cv.width = innerWidth; H = cv.height = innerHeight; };
addEventListener("resize", resize); resize();

const pl = { x: 0, y: 0, dir: 0, face: 1, run: false, lamp: false, mood: "idle", hop: 0 };
const keys = {}, joy = { on: false, x: 0, y: 0 };
let walls = [], spots = [], npcs = [], theme = "atrium";
let near = null, locked = false, paused = false, running = false;
let camX = 0, camY = 0;
let dark = false;
let checkpoint = { x: 0, y: 0 };

function wall(x, y, w, h) { walls.push({ x, y, w, h }); }
function spot(o) { spots.push(o); }
function npc(o) { o.i = 0; o.notice = 0; o.bob = Math.random() * 6; npcs.push(o); }

function hit(nx, ny) {
  const r = 14;
  for (const w of walls) {
    if (nx + r > w.x && nx - r < w.x + w.w && ny + r > w.y && ny - r < w.y + w.h) return true;
  }
  return false;
}

function build() {
  walls = []; spots = []; npcs = [];
  const s = st.stage;
  dark = s === "ep2" || s === "ep4" || s === "ep5";
  $("#lamp").hidden = !dark;
  if (s === "ep1" || s === "ep6") atrium(s === "ep6");
  else if (s === "ep2") halls();
  else if (s === "ep3") friends();
  else if (s === "ep4") utility();
  else if (s === "ep5") servers();
  checkpoint = { x: pl.x, y: pl.y };
}

function border(W0, H0) {
  wall(-20, -20, W0 + 40, 20);
  wall(-20, H0, W0 + 40, 20);
  wall(-20, 0, 20, H0);
  wall(W0, 0, 20, H0);
}

function atrium(restored) {
  theme = restored ? "dawn" : "atrium";
  border(1500, 980);
  wall(80, 80, 260, 180); wall(80, 300, 40, 40);
  wall(1160, 80, 260, 180);
  wall(560, 60, 380, 40);
  wall(560, 100, 30, 160);
  wall(910, 100, 30, 160);
  spot({ id: "arcade", x: 180, y: 200, r: 36, kind: "look", label: "АВТОМАТЫ", color: "#7c4dff" });
  spot({ id: "diner", x: 1280, y: 180, r: 36, kind: "look", label: "ЗАКУСОЧНАЯ", color: "#ff2d95" });
  spot({ id: "shop", x: 1280, y: 420, r: 34, kind: "look", label: "ЛАВКА", color: "#26c6da" });
  spot({ id: "term", x: 240, y: 640, r: 30, kind: "term1", label: "ТЕРМИНАЛ", color: "#69f0ae" });
  spot({ id: "stage", x: 750, y: 180, r: 40, kind: "stage", label: "СЦЕНА", color: "#ffd36b" });
  if (!restored) {
    npc({ id: "bruno", name: "Бруно", x: 680, y: 200, color: "#8d6e63", accent: "#26c6da", kind: "bear", path: [[680, 200], [720, 210], [680, 200]] });
    npc({ id: "kiki", name: "Кики", x: 750, y: 210, color: "#f8bbd0", accent: "#e91e63", kind: "bird", path: [[750, 210], [780, 190], [750, 210]] });
    npc({ id: "moss", name: "Мосс", x: 820, y: 220, color: "#9ccc65", accent: "#33691e", kind: "gator", path: [[820, 220], [800, 250], [840, 240]] });
    npc({ id: "vera", name: "Вера", x: 890, y: 200, color: "#cfd8dc", accent: "#5c6bc0", kind: "wolf", path: [[890, 200], [860, 180], [890, 200]] });
  } else {
    npc({ id: "bruno", name: "Бруно", x: 700, y: 520, color: "#8d6e63", accent: "#26c6da", kind: "bear", friendly: true, path: [[700, 520], [760, 540], [700, 520]] });
    npc({ id: "kiki", name: "Кики", x: 900, y: 560, color: "#f8bbd0", accent: "#e91e63", kind: "bird", path: [[900, 560], [940, 540]] });
    npc({ id: "sol", name: "Сол", x: 500, y: 540, color: "#ffeb3b", accent: "#ff9800", kind: "sun", path: [[500, 540], [540, 500]] });
    spot({ id: "portal", x: 750, y: 820, r: 36, kind: "portal", label: "ПОРТАЛ", color: "#69f0ae" });
  }
  pl.x = 750; pl.y = 860;
}

function halls() {
  theme = "hall";
  border(1600, 900);
  // gaps: left y 200–340, middle y 620–900, right y 300–480
  wall(240, 0, 28, 200);
  wall(240, 340, 28, 560);
  wall(620, 0, 28, 620);
  wall(1040, 0, 28, 300);
  wall(1040, 480, 28, 420);
  wall(1320, 160, 28, 520);
  spot({ id: "badge", x: 400, y: 260, r: 28, kind: "badge", label: "ПРОПУСК", color: "#ffd36b", gone: st.badge });
  spot({ id: "term2", x: 820, y: 160, r: 26, kind: "term2", label: "ТЕРМИНАЛ", color: "#69f0ae" });
  spot({ id: "service", x: 1460, y: 780, r: 34, kind: "service", label: "СЛУЖЕБНАЯ", color: "#ff2d95" });
  npc({ id: "kiki", name: "Кики", x: 120, y: 720, color: "#f8bbd0", accent: "#e91e63", kind: "bird", hostile: true, path: [[120, 720], [120, 480], [180, 480], [180, 720]] });
  npc({ id: "moss", name: "Мосс", x: 1180, y: 180, color: "#9ccc65", accent: "#33691e", kind: "gator", hostile: true, path: [[1180, 180], [1480, 180], [1480, 320], [1180, 320]] });
  pl.x = 80; pl.y = 120;
}

function friends() {
  theme = "back";
  border(1200, 800);
  wall(300, 0, 24, 500);
  wall(700, 240, 24, 560);
  spot({ id: "bruno", x: 180, y: 360, r: 40, kind: "talkB", label: "БРУНО", color: "#26c6da" });
  spot({ id: "trace", x: 480, y: 180, r: 28, kind: "trace", label: "СЛЕДЫ", color: "#ff8a65" });
  spot({ id: "panel", x: 520, y: 560, r: 28, kind: "together", label: "ЩИТОК", color: "#ffd36b" });
  spot({ id: "exit3", x: 980, y: 640, r: 32, kind: "to4", label: "ДАЛЬШЕ", color: "#ff2d95" });
  npc({ id: "bruno", name: "Бруно", x: 180, y: 400, color: "#8d6e63", accent: "#26c6da", kind: "bear", friendly: true, path: [[180, 400], [220, 460], [180, 400]] });
  npc({ id: "vera", name: "Вера", x: 860, y: 180, color: "#cfd8dc", accent: "#5c6bc0", kind: "wolf", path: [[860, 180], [980, 180], [860, 220]] });
  npc({ id: "nox", name: "Нокс", x: 480, y: 640, color: "#311b92", accent: "#7e57c2", kind: "moon", path: [[480, 640], [560, 680], [420, 680]] });
  pl.x = 120; pl.y = 120;
}

function utility() {
  theme = "util";
  border(1300, 860);
  wall(360, 0, 26, 520);
  wall(700, 280, 26, 580);
  wall(1000, 0, 26, 460);
  spot({ id: "fuse", x: 180, y: 240, r: 24, kind: "fuse", label: "ПРЕДОХРАНИТЕЛЬ", color: "#ffd36b", gone: st.fuse || st.power });
  spot({ id: "power", x: 520, y: 180, r: 30, kind: "power", label: "ЩИТ", color: "#ffeb3b" });
  spot({ id: "tA", x: 520, y: 520, r: 26, kind: "tlog", label: "ЖУРНАЛ", color: "#69f0ae" });
  spot({ id: "tB", x: 860, y: 200, r: 26, kind: "tdoor", label: "ДВЕРИ", color: "#7c4dff" });
  spot({ id: "arch", x: 1120, y: 680, r: 30, kind: "archive", label: "АРХИВ", color: "#ff2d95" });
  npc({ id: "bruno", name: "Бруно", x: 240, y: 680, color: "#8d6e63", accent: "#26c6da", kind: "bear", friendly: true, path: [[240, 680], [280, 620]] });
  pl.x = 100; pl.y = 740;
}

function servers() {
  theme = "server";
  border(1100, 760);
  spot({ id: "p1", x: 220, y: 220, r: 34, kind: "pz", which: "n1", label: "ЭНЕРГИЯ", color: st.nodes.includes("n1") ? "#69f0ae" : "#ffeb3b" });
  spot({ id: "p2", x: 540, y: 220, r: 34, kind: "pz", which: "n2", label: "ДОСТУП", color: st.nodes.includes("n2") ? "#69f0ae" : "#7c4dff" });
  spot({ id: "p3", x: 860, y: 220, r: 34, kind: "pz", which: "n3", label: "СИНХРО", color: st.nodes.includes("n3") ? "#69f0ae" : "#26c6da" });
  spot({ id: "core", x: 540, y: 560, r: 36, kind: "core", label: "ЯДРО", color: "#ff2d95" });
  npc({ id: "bruno", name: "Бруно", x: 540, y: 420, color: "#8d6e63", accent: "#26c6da", kind: "bear", friendly: true, path: [[540, 420], [580, 450], [500, 450]] });
  pl.x = 120; pl.y = 640;
}

/* ---------- dialogue ---------- */
let printing = false, printed = "", full = "", dlgResolve = null, typeTimer = 0;
function say(name, text, portrait) {
  return new Promise(res => {
    audio();
    locked = true;
    printing = true;
    printed = "";
    full = text;
    dlgResolve = res;
    $("#dlg").hidden = false;
    $("#dlgName").textContent = name;
    $("#dlgText").textContent = "";
    $("#portrait").className = portrait || "p-sys";
    $("#caret").style.visibility = "visible";
  });
}
function typeStep(dt) {
  if (!printing) return;
  typeTimer += dt;
  if (typeTimer < 0.028) return;
  typeTimer = 0;
  if (printed.length < full.length) {
    printed += full[printed.length];
    $("#dlgText").textContent = printed;
    sfx("blip");
  } else {
    printing = false;
    $("#caret").style.visibility = "hidden";
  }
}
function dlgClick() {
  if ($("#dlg").hidden) return;
  if (printing) {
    printing = false;
    printed = full;
    $("#dlgText").textContent = full;
    $("#caret").style.visibility = "hidden";
    return;
  }
  $("#dlg").hidden = true;
  locked = false;
  const r = dlgResolve;
  dlgResolve = null;
  if (r) r();
}

function showPanel(html) {
  locked = true;
  $("#panel").innerHTML = html;
  $("#overlay").hidden = false;
}
function closePanel() {
  $("#overlay").hidden = true;
  locked = false;
}

async function useNear() {
  if (!near || locked) return;
  const o = near;
  sfx("term");
  if (o.kind === "look") {
    await say("Матя", o.id === "arcade" ? "Автоматы ещё мигают. Будто ночь здесь не наступает." : o.id === "diner" ? "Закусочная пахнет попкорном и неоном." : "Витрина полна блестящих мелочей. Ни одного знакомого лица.", "p-matya");
    return;
  }
  if (o.kind === "stage") {
    st.sawShow = true; save();
    await say("Матя", "На сцене четверо: медведь, птица, крокодил и волчица. Пока они просто репетируют.", "p-matya");
    await say("Система", "PIZZA— нет. NOVA SYSTEM: ACTIVE. VISITOR: MATYA. SECURITY STATUS: NORMAL.", "p-sys");
    if (st.pass) await lockdown();
    else setGoal("Возьми гостевой пропуск у зелёного терминала");
    return;
  }
  if (o.kind === "term1") {
    st.pass = true; save();
    sfx("door");
    await say("Система", "ГОСТЕВОЙ ПРОПУСК ВЫДАН. VISITOR: MATYA.", "p-sys");
    toast("Пропуск в кармане");
    if (st.sawShow) await lockdown();
    else setGoal("Посмотри главную сцену");
    return;
  }
  if (o.kind === "badge" && !st.badge) {
    st.badge = true; o.gone = true; save();
    toast("Охранный пропуск");
    setGoal("Открой двери и дойди до служебной");
    return;
  }
  if (o.kind === "door") {
    if (!st.badge) { toast("Нужен охранный пропуск"); sfx("err"); return; }
    sfx("door");
    toast("Замок щёлкнул");
    pl.x = 700; pl.y = 300;
    return;
  }
  if (o.kind === "term2") {
    await say("Система", "НОЧНОЙ РЕЖИМ. ДОСТУП ОГРАНИЧЕН. АНИМАТРОНИКИ НА МАРШРУТЕ.", "p-sys");
    return;
  }
  if (o.kind === "service") {
    if (!st.badge) { toast("Дверь не слушается"); return; }
    sfx("door");
    st.stage = "ep3"; save();
    await say("Матя", "Служебная дверь поддалась. Внутри кто-то ждёт.", "p-matya");
    beginStage(3, "Поговори с Бруно", "Эпизод 3");
    return;
  }
  if (o.kind === "talkB") {
    await say("Бруно", "Ты не гостья ночной смены. Я Бруно. Система сегодня сама себя не узнаёт.", "p-bruno");
    await say("Бруно", "Кики ищет «нарушителя», Мосс ломает всё, что мигает, Вера обижена на камеры. Я тебя не трону.", "p-bruno");
    await say("Матя", "Меня записали в систему ещё до того, как я вошла?", "p-matya");
    await say("Бруно", "Похоже на то. Пойдём к щитку — вместе проверим питание.", "p-bruno");
    setGoal("Осмотри следы и подойди к щитку");
    return;
  }
  if (o.kind === "trace") {
    await say("Матя", "Царапины, конфетти и чья-то звезда с гримом. Они ходят здесь давно.", "p-matya");
    return;
  }
  if (o.kind === "together") {
    sfx("power");
    await say("Бруно", "Держись. Я прикрою лапой, ты жми рычаг.", "p-bruno");
    await say("Матя", "Есть контакт. Дальше — технические коридоры.", "p-matya");
    return;
  }
  if (o.kind === "to4") {
    st.stage = "ep4"; save();
    beginStage(4, "Найди предохранитель и включи щит", "Эпизод 4");
    return;
  }
  if (o.kind === "fuse" && !st.fuse && !st.power) {
    st.fuse = true; o.gone = true; save();
    toast("Предохранитель у Мати");
    setGoal("Вставь его в жёлтый щит");
    return;
  }
  if (o.kind === "power") {
    if (!st.fuse && !st.power) { toast("Нет предохранителя"); sfx("err"); return; }
    st.power = true; save(); sfx("power");
    await say("Система", "РЕЗЕРВНОЕ ПИТАНИЕ: ЧАСТИЧНО.", "p-sys");
    setGoal("Журнал, двери, затем архив");
    return;
  }
  if (o.kind === "tlog") {
    if (!st.power) { toast("Нет питания"); return; }
    if (!st.terms.includes("log")) st.terms.push("log");
    save();
    await say("Система", "ЖУРНАЛ: посетитель MATYA отмечен за 11 минут ДО входа.", "p-sys");
    return;
  }
  if (o.kind === "tdoor") {
    if (!st.power) { toast("Нет питания"); return; }
    if (!st.terms.includes("door")) st.terms.push("door");
    save(); sfx("door");
    await say("Система", "СЛУЖЕБНЫЕ ДВЕРИ РАЗБЛОКИРОВАНЫ.", "p-sys");
    return;
  }
  if (o.kind === "archive") {
    if (!st.power || st.terms.length < 2) { toast("Сначала питание, журнал и двери"); return; }
    await say("Система", "PIZZAPLEX— NOVA SYSTEM: ACTIVE. SECURITY RECORDS: UPDATED. UNAUTHORIZED ACCESS: DETECTED. VISITOR: MATYA. RECORD STATUS: UNKNOWN.", "p-sys");
    await say("Матя", "Меня внесли в архив раньше, чем я появилась.", "p-matya");
    await say("Бруно", "Тогда идём в серверную. Кто-то смотрит из другой сети.", "p-bruno");
    st.stage = "ep5"; save();
    beginStage(5, "Три стойки: энергия, доступ, синхро", "Эпизод 5");
    return;
  }
  if (o.kind === "pz") openPuzzle(o.which);
  if (o.kind === "core") {
    if (st.nodes.length < 3) { toast("Сначала три стойки"); return; }
    await say("Система", "DIMENSIONAL SIGNATURE: DETECTED. SOURCE: UNKNOWN. VISITOR: MATYA. CONNECTION: ACTIVE. PREVIOUS NETWORK TRACE: FOUND.", "p-sys");
    await say("Бруно", "Сеть жива. Кто на том конце — не говорит имени. Я доведу тебя до атриума.", "p-bruno");
    st.stage = "ep6"; save();
    beginStage(6, "Поговори с Бруно и найди новый портал", "Эпизод 6");
  }
  if (o.kind === "bye") {
    await say("Бруно", "Если снова стемнеет — ищи сцену. Я махну лапой, не клыками.", "p-bruno");
    pl.mood = "happy";
    return;
  }
  if (o.kind === "portal") finish();
}

function openPuzzle(id) {
  if (st.nodes.includes(id)) { toast("Уже готово"); return; }
  if (id === "n1") {
    showPanel(`<h3>ЭНЕРГИЯ</h3><p>Включи линии по порядку 1 → 2 → 3</p><div id="pz"></div><p id="ph"></p>`);
    let step = 1;
    const box = $("#pz");
    [1, 2, 3].forEach(n => {
      const b = document.createElement("button");
      b.className = "pz"; b.textContent = "Линия " + n;
      b.onclick = () => {
        if (n === step) { b.classList.add("on"); step++; sfx("power"); if (step > 3) doneNode(id); }
        else { step = 1; box.querySelectorAll(".pz").forEach(x => x.classList.remove("on")); $("#ph").textContent = "Сброс"; sfx("err"); }
      };
      box.appendChild(b);
    });
  } else if (id === "n2") {
    showPanel(`<h3>ДОСТУП</h3><p>Порядок: B, A, C</p><div id="pz"></div><p id="ph"></p>`);
    const seq = ["B", "A", "C"];
    let i = 0;
    const box = $("#pz");
    ["A", "B", "C"].forEach(n => {
      const b = document.createElement("button");
      b.className = "pz"; b.textContent = n;
      b.onclick = () => {
        if (n === seq[i]) { b.classList.add("on"); i++; if (i === 3) doneNode(id); }
        else { i = 0; box.querySelectorAll(".pz").forEach(x => x.classList.remove("on")); $("#ph").textContent = "Не та буква"; sfx("err"); }
      };
      box.appendChild(b);
    });
  } else {
    showPanel(`<h3>СИНХРОНИЗАЦИЯ</h3><p>Код комплекса: 35</p>
      <input id="code" inputmode="numeric" style="width:100%;padding:8px;border-radius:8px;border:0;font:inherit;font-weight:900">
      <button class="act" id="okc" style="width:100%;margin-top:8px">Запустить</button>`);
    $("#okc").onclick = () => {
      if ($("#code").value.trim() === "35") doneNode(id);
      else { toast("Неверный код"); sfx("err"); }
    };
  }
}
function doneNode(id) {
  if (!st.nodes.includes(id)) st.nodes.push(id);
  save(); closePanel(); sfx("power");
  toast("Узел " + st.nodes.length + "/3");
  build();
  if (st.nodes.length >= 3) setGoal("Подойди к ядру");
}

async function lockdown() {
  sfx("err");
  await say("Система", "НОЧНАЯ БЛОКИРОВКА. ГОСТИ: 0. ОСТАВАЙТЕСЬ НА МЕСТАХ.", "p-sys");
  await say("Матя", "Свет прыгает. Двери сами решают, кого пускать.", "p-matya");
  st.stage = "ep2"; save();
  beginStage(2, "Найди охранный пропуск и служебную дверь. Фонарик — F", "Эпизод 2");
}

async function finish() {
  await say("Бруно", "Если ночь снова начнётся — я буду на сцене. Иди. Сигнал зовёт дальше, не назад.", "p-bruno");
  await say("Матя", "До следующей ночи, Бруно.", "p-matya");
  showPanel(`<h3>NOVA MEGAPLEX: RESTORED</h3>
    <p>VISITOR: MATYA</p>
    <p>SYSTEM STATUS: STABLE</p>
    <p>DIMENSIONAL SIGNAL: DETECTED</p>
    <p>SIGNAL ORIGIN: UNKNOWN</p>
    <p>NEXT DESTINATION: UNKNOWN</p>
    <p>CHAPTER 35 COMPLETED</p>
    <p>THE NIGHT IS NOT OVER...</p>
    <button class="act" id="fin" style="width:100%">Завершить</button>`);
  $("#fin").onclick = () => {
    closePanel();
    st.stage = "end"; save();
    running = false;
    setMood("idle");
    $("#end").hidden = false;
  };
}

function beginStage(n, goal, toastText) {
  setEp(n); setGoal(goal);
  build();
  toast(toastText);
  setMood(n === 2 || n === 4 || n === 5 ? "tense" : n === 6 ? "soft" : "atrium");
  $("#hint").textContent = n === 2 || n === 4 ? "WASD · Shift бег · F фонарик · E смотреть" : "WASD · E взаимодействие · Esc пауза";
}

/* ---------- sim ---------- */
function update(dt) {
  music(dt);
  typeStep(dt);
  if (!running || paused || locked) return;
  let ix = 0, iy = 0;
  if (keys.w || keys.ArrowUp || keys.ц) iy -= 1;
  if (keys.s || keys.ArrowDown || keys.ы) iy += 1;
  if (keys.a || keys.ArrowLeft || keys.ф) ix -= 1;
  if (keys.d || keys.ArrowRight || keys.в) ix += 1;
  ix += joy.x; iy += joy.y;
  const len = Math.hypot(ix, iy);
  const sp = (pl.run ? 230 : 130) * dt;
  if (len > 0.15) {
    ix /= len; iy /= len;
    const nx = pl.x + ix * sp, ny = pl.y + iy * sp;
    if (!hit(nx, pl.y)) pl.x = nx;
    if (!hit(pl.x, ny)) pl.y = ny;
    pl.dir = Math.atan2(iy, ix);
    pl.face = ix < -0.1 ? -1 : ix > 0.1 ? 1 : pl.face;
    pl.mood = pl.run ? "run" : "walk";
    stepT += dt;
    if (stepT > (pl.run ? 0.24 : 0.38)) { stepT = 0; sfx("step"); }
  } else {
    pl.mood = "idle";
    stepT = 0;
  }
  if (pl.hop > 0) pl.hop -= dt * 3;

  npcs.forEach(n => {
    const path = n.path;
    if (!path || path.length < 2) return;
    const b = path[(n.i + 1) % path.length];
    const dx = b[0] - n.x, dy = b[1] - n.y;
    const d = Math.hypot(dx, dy) || 1;
    const v = (n.hostile ? 70 : 36) * dt;
    n.x += dx / d * v; n.y += dy / d * v;
    n.face = dx < 0 ? -1 : 1;
    if (d < 8) n.i = (n.i + 1) % path.length;
    if (n.hostile && st.stage === "ep2") {
      const pd = Math.hypot(pl.x - n.x, pl.y - n.y);
      if (pd < 92) {
        n.notice += dt;
        if (n.notice > 0.85) {
          n.notice = 0;
          pl.mood = "scared";
          pl.x = checkpoint.x; pl.y = checkpoint.y;
          sfx("err");
          toast(n.name + " заметил(а). Ты снова у входа коридора");
        }
      } else n.notice = Math.max(0, n.notice - dt);
    }
  });

  near = null;
  let best = 48;
  spots.forEach(o => {
    if (o.gone) return;
    const d = Math.hypot(pl.x - o.x, pl.y - o.y);
    if (d < best) { best = d; near = o; }
  });
  // talk to friendly by proximity label
  npcs.forEach(n => {
    if (!n.friendly) return;
    const d = Math.hypot(pl.x - n.x, pl.y - n.y);
    if (d < 46 && (!near || d < best)) {
      best = d;
      if (st.stage === "ep6") near = { kind: "bye", name: n.name };
      else if (st.stage === "ep3") near = { kind: "talkB" };
    }
  });
  $("#prompt").hidden = !near;
  camX += (pl.x - camX) * 0.12;
  camY += (pl.y - camY) * 0.12;
}

function worldToScreen(x, y) {
  return { sx: W / 2 + (x - camX), sy: H / 2 + (y - camY) };
}

function draw() {
  const sky = theme === "util" || theme === "server" ? "#120814" : theme === "hall" ? "#0c0614" : theme === "dawn" ? "#241028" : "#1a0c28";
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(W / 2 - camX, H / 2 - camY);
  // floor tiles
  const col = theme === "dawn" ? "#3a2048" : "#241433";
  ctx.fillStyle = col;
  ctx.fillRect(-40, -40, 1700, 1100);
  ctx.strokeStyle = "rgba(255,255,255,.04)";
  for (let x = 0; x < 1600; x += 48) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 1000); ctx.stroke();
  }
  for (let y = 0; y < 1000; y += 48) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1600, y); ctx.stroke();
  }
  // neon strips
  ctx.strokeStyle = theme === "hall" ? "rgba(255,45,149,.25)" : "rgba(38,198,218,.35)";
  ctx.lineWidth = 6;
  ctx.strokeRect(30, 30, theme === "server" ? 1040 : 1440, theme === "friends" ? 740 : 900);

  walls.forEach(w => {
    ctx.fillStyle = "#2a1840";
    ctx.fillRect(w.x, w.y, w.w, w.h);
    ctx.strokeStyle = "rgba(255,45,149,.55)";
    ctx.lineWidth = 2;
    ctx.strokeRect(w.x, w.y, w.w, w.h);
  });
  spots.forEach(o => {
    if (o.gone) return;
    ctx.fillStyle = o.color;
    ctx.shadowColor = o.color;
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.arc(o.x, o.y, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#fff";
    ctx.font = "800 11px Nunito";
    ctx.textAlign = "center";
    ctx.fillText(o.label, o.x, o.y - 24);
  });
  npcs.forEach(drawNpc);
  drawMatya(pl.x, pl.y);
  ctx.restore();

  if (dark) {
    const p = worldToScreen(pl.x, pl.y);
    const rad = pl.lamp ? 200 : 70;
    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,.82)";
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    ctx.arc(p.sx, p.sy, rad, 0, Math.PI * 2, true);
    ctx.fill("evenodd");
    const g = ctx.createRadialGradient(p.sx, p.sy, rad * 0.55, p.sx, p.sy, rad);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(1, "rgba(0,0,0,.55)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.sx, p.sy, rad, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawNpc(n) {
  const bob = Math.sin(performance.now() / 200 + n.bob) * 2;
  ctx.save();
  ctx.translate(n.x, n.y + bob);
  ctx.fillStyle = "rgba(0,0,0,.35)";
  ctx.beginPath(); ctx.ellipse(0, 16, 16, 6, 0, 0, 7); ctx.fill();
  ctx.fillStyle = n.color;
  roundBody(0, 0, 22, 26);
  ctx.fillStyle = n.accent;
  ctx.fillRect(-8, -4, 16, 8);
  if (n.kind === "bear") ears(-14, -16);
  if (n.kind === "bird") { ctx.fillStyle = "#ffab00"; ctx.beginPath(); ctx.moveTo(8, -2); ctx.lineTo(20, 2); ctx.lineTo(8, 6); ctx.fill(); }
  if (n.kind === "gator") { ctx.fillStyle = "#7cb342"; ctx.fillRect(8, -2, 14, 6); }
  if (n.kind === "wolf") { ctx.fillStyle = n.accent; tri( -10, -18); tri(8, -18); }
  if (n.kind === "sun") { ctx.strokeStyle = "#ff9800"; ctx.lineWidth = 3; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 14, Math.sin(a) * 14 - 6); ctx.lineTo(Math.cos(a) * 22, Math.sin(a) * 22 - 6); ctx.stroke(); } }
  if (n.kind === "moon") { ctx.fillStyle = "#b39ddb"; ctx.beginPath(); ctx.arc(6, -14, 8, 0, 7); ctx.fill(); }
  ctx.fillStyle = "#111";
  ctx.beginPath(); ctx.arc(-5, -6, 2, 0, 7); ctx.arc(5, -6, 2, 0, 7); ctx.fill();
  if (n.notice > 0.2) { ctx.fillStyle = "#ff5252"; ctx.fillText("!", 0, -28); }
  ctx.restore();
}
function ears(x, y) {
  ctx.fillStyle = "#5d4037";
  ctx.beginPath(); ctx.arc(x, y, 6, 0, 7); ctx.arc(-x, y, 6, 0, 7); ctx.fill();
}
function tri(x, y) {
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 6, y + 12); ctx.lineTo(x - 6, y + 12); ctx.fill();
}
function roundBody(x, y, w, h) {
  ctx.beginPath();
  ctx.roundRect ? ctx.roundRect(x - w / 2, y - h / 2, w, h, 8) : ctx.rect(x - w / 2, y - h / 2, w, h);
  ctx.fill();
}

function drawMatya(x, y) {
  const bob = pl.mood === "idle" ? Math.sin(performance.now() / 280) * 1.5 : Math.sin(performance.now() / 90) * 3;
  const hop = pl.hop > 0 ? -8 * Math.sin(pl.hop * Math.PI) : 0;
  ctx.save();
  ctx.translate(x, y + bob + hop);
  ctx.scale(pl.face, 1);
  ctx.fillStyle = "rgba(0,0,0,.35)";
  ctx.beginPath(); ctx.ellipse(0, 18, 14, 5, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "#5d4037";
  ctx.fillRect(-8, 6, 6, 10); ctx.fillRect(2, 6, 6, 10);
  ctx.fillStyle = "#ff4d9a";
  roundBody(0, 0, 22, 18);
  ctx.fillStyle = "#ffd54f";
  ctx.fillRect(-6, -2, 4, 4); ctx.fillRect(3, 1, 4, 4);
  ctx.fillStyle = "#f5d0b0";
  roundBody(0, -16, 16, 14);
  ctx.fillStyle = "#c9a66b";
  ctx.beginPath(); ctx.arc(0, -20, 11, Math.PI, 0); ctx.fill();
  ctx.fillRect(-11, -20, 22, 6);
  ctx.fillStyle = "#e53935";
  ctx.fillRect(-6, -28, 4, 6);
  ctx.fillStyle = "#fff";
  ctx.fillRect(-2, -28, 4, 6);
  ctx.fillStyle = "#e53935";
  ctx.fillRect(2, -28, 4, 6);
  ctx.fillStyle = "#5d4037";
  ctx.fillRect(-5, -18, 3, 3); ctx.fillRect(2, -18, 3, 3);
  if (pl.mood === "scared") { ctx.strokeStyle = "#fff"; ctx.strokeRect(-14, -32, 28, 48); }
  ctx.restore();
}

let last = performance.now();
function loop(t) {
  const dt = Math.min(0.033, (t - last) / 1000);
  last = t;
  update(dt);
  if (running) draw();
  requestAnimationFrame(loop);
}

async function boot() {
  audio();
  running = true;
  $("#game").hidden = false;
  $("#touch").hidden = false;
  $("#hint").hidden = false;
  const n = Math.max(1, ORDER.indexOf(st.stage) + 1);
  setEp(ORDER.includes(st.stage) ? n : 1);
  if (st.stage === "new") st.stage = "ep1";
  build();
  setMood(st.stage === "ep2" || st.stage === "ep4" || st.stage === "ep5" ? "tense" : "atrium");
  const goals = {
    ep1: "Осмотри сцену и возьми пропуск у терминала",
    ep2: "Пропуск охраны и служебная дверь. F — фонарик",
    ep3: "Поговори с Бруно",
    ep4: "Предохранитель, щит, архив",
    ep5: "Три стойки, затем ядро",
    ep6: "Прощание и портал"
  };
  setGoal(goals[st.stage] || "—");
  $("#hint").textContent = "WASD / джойстик · E · Shift бег · F фонарик · Esc пауза";
  if (st.stage === "ep1") {
    await say("Матя", "Это уже не хаб из кубиков. Неоновый мегаплекс. Ночь здесь, кажется, не заканчивается.", "p-matya");
  }
  if (st.stage === "ep6") {
    await say("Бруно", "Свет снова тёплый. Спасибо, что не убежала одна.", "p-bruno");
  }
}

function restart() { localStorage.removeItem(KEY); location.reload(); }

function bind() {
  const setk = (e, v) => {
    keys[e.key] = v;
    if (e.key && e.key.length === 1) keys[e.key.toLowerCase()] = v;
    if (e.code === "KeyA") keys.a = v;
    if (e.code === "KeyD") keys.d = v;
    if (e.code === "KeyW") keys.w = v;
    if (e.code === "KeyS") keys.s = v;
    if (e.code === "ShiftLeft" || e.code === "ShiftRight") pl.run = v;
  };
  addEventListener("keydown", e => {
    audio();
    setk(e, true);
    if (e.code === "KeyE" && !e.repeat) { if (!$("#dlg").hidden) dlgClick(); else useNear(); }
    if ((e.code === "Space" || e.key === " ") && !e.repeat) { e.preventDefault(); if (!$("#dlg").hidden) dlgClick(); else pl.hop = 1; }
    if (e.code === "KeyF" && !e.repeat) pl.lamp = !pl.lamp;
    if (e.key === "Escape") {
      if (!$("#dlg").hidden) return;
      paused = !paused;
      $("#pause").hidden = !paused;
    }
    if (e.key === "Enter" && !$("#dlg").hidden) dlgClick();
  });
  addEventListener("keyup", e => setk(e, false));
  $("#dlg").onclick = () => dlgClick();
  const joyEl = $("#joy"), knob = $("#knob");
  const mv = (cx, cy) => {
    const r = joyEl.getBoundingClientRect();
    let x = cx - (r.left + r.width / 2), y = cy - (r.top + r.height / 2);
    const m = r.width / 2 - 8, L = Math.hypot(x, y) || 1, c = Math.min(L, m);
    joy.x = (x / L) * (c / m); joy.y = (y / L) * (c / m);
    knob.style.transform = `translate(${(x / L) * c}px,${(y / L) * c}px)`;
  };
  joyEl.addEventListener("pointerdown", e => { joy.on = true; joyEl.setPointerCapture(e.pointerId); mv(e.clientX, e.clientY); });
  joyEl.addEventListener("pointermove", e => { if (joy.on) mv(e.clientX, e.clientY); });
  const end = () => { joy.on = false; joy.x = joy.y = 0; knob.style.transform = ""; };
  joyEl.addEventListener("pointerup", end);
  joyEl.addEventListener("pointercancel", end);
  $("#btnE").onclick = () => { if (!$("#dlg").hidden) dlgClick(); else useNear(); };
  $("#btnRun").addEventListener("pointerdown", () => { pl.run = true; });
  $("#btnRun").addEventListener("pointerup", () => { pl.run = false; });
  $("#btnLamp").onclick = () => { pl.lamp = !pl.lamp; };
  $("#vM").oninput = e => { st.volM = e.target.value / 100; applyVol(); save(); };
  $("#vS").oninput = e => { st.volS = e.target.value / 100; applyVol(); save(); };
  $("#vT").oninput = e => { st.volT = e.target.value / 100; applyVol(); save(); };
}

function init() {
  bind();
  requestAnimationFrame(loop);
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
  $("#bNext").onclick = () => { location.href = "../chapter36/index.html"; };
  $("#bResume").onclick = () => { paused = false; $("#pause").hidden = true; };
}
init();
