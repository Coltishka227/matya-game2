"use strict";
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const KEY = "matya-ch23";
const ORDER = ["intro", "ep1", "ep2", "ep3", "ep4", "ep5"];
let st = {
  stage: "new", anim: true, snd: true, room: "corridor",
  anomalies: [], rulesPassed: false, playOk: false, sweepOk: false, note0B: false
};
try { st = { ...st, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { /* */ }
if (!ORDER.includes(st.stage) && !["new", "end"].includes(st.stage)) st.stage = "intro";
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* */ } };
function goNextChapter(nextNum, fallbackHref, progressKey, extraPayload) {
  try {
    const payload = Object.assign({ chapter: nextNum - 1, completed: true, nextChapter: nextNum, timestamp: Date.now() }, extraPayload || {});
    try { localStorage.setItem(progressKey, JSON.stringify(payload)); } catch {}
    if (window.parent && window.parent !== window && typeof window.parent.onChapterCompleted === 'function') {
      window.parent.onChapterCompleted(nextNum - 1, payload);
    }
  } catch {}
  try {
    if (window.parent && window.parent !== window && typeof window.parent.loadChapter === 'function') {
      window.parent.loadChapter(nextNum);
      return;
    }
  } catch {}
  location.href = fallbackHref;
}
function goMainMenu() {
  try {
    if (window.parent && window.parent !== window && typeof window.parent.openMainMenu === 'function') {
      window.parent.openMainMenu();
      return;
    }
  } catch {}
  location.href = '../index.html';
}

const wait = ms => new Promise(r => setTimeout(r, document.body.classList.contains("no-anim") ? Math.min(ms, 200) : ms));
function toast(t) {
  const e = $("#toast"); e.textContent = t; e.classList.add("show");
  setTimeout(() => e.classList.remove("show"), 2800);
}

/* Audio */
let ac, ambNodes = [];
function audio() {
  if (!st.snd) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === "suspended") ac.resume();
  } catch { ac = null; }
}
function tone(f, dur = .12, type = "square", vol = .07) {
  if (!ac || !st.snd) return;
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.value = f;
  g.gain.value = vol;
  g.gain.exponentialRampToValueAtTime(.0001, ac.currentTime + dur);
  o.connect(g).connect(ac.destination);
  o.start(); o.stop(ac.currentTime + dur);
}
function noiseBurst(dur = .15, vol = .04, freq = 800) {
  if (!ac || !st.snd) return;
  const n = ac.createBufferSource();
  const buf = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (d.length * .3));
  n.buffer = buf;
  const f = ac.createBiquadFilter();
  f.type = "bandpass"; f.frequency.value = freq; f.Q.value = .8;
  const g = ac.createGain();
  g.gain.value = vol;
  g.gain.exponentialRampToValueAtTime(.0001, ac.currentTime + dur);
  n.connect(f).connect(g).connect(ac.destination);
  n.start();
}
function stopAmbient() {
  ambNodes.forEach(n => { try { n.stop(); } catch { /* */ } });
  ambNodes = [];
}
function startAmbient(mood) {
  if (!ac || !st.snd) return;
  stopAmbient();
  const t = ac.currentTime;
  const o1 = ac.createOscillator(), g1 = ac.createGain();
  o1.type = "sine"; o1.frequency.value = mood === "crazy" ? 48 : 62;
  g1.gain.value = mood === "crazy" ? .016 : .012;
  o1.connect(g1).connect(ac.destination); o1.start(t); ambNodes.push(o1);
  const o2 = ac.createOscillator(), g2 = ac.createGain();
  o2.type = "triangle"; o2.frequency.value = mood === "crazy" ? 96 : 124;
  g2.gain.value = mood === "crazy" ? .009 : .006;
  o2.connect(g2).connect(ac.destination); o2.start(t); ambNodes.push(o2);
  if (mood === "crazy") {
    const o3 = ac.createOscillator(), g3 = ac.createGain();
    o3.type = "sawtooth"; o3.frequency.value = 40;
    g3.gain.value = .007;
    o3.connect(g3).connect(ac.destination); o3.start(t); ambNodes.push(o3);
  }
}
const click = () => { tone(520, .06, "square", .05); noiseBurst(.04, .02, 1200); };
const ding = () => { tone(880, .2); setTimeout(() => tone(1320, .35), 90); };
const warn = () => { tone(180, .25, "sawtooth", .08); setTimeout(() => tone(140, .3, "sawtooth", .07), 120); noiseBurst(.3, .03, 200); };
const stepSnd = () => {
  tone(90 + Math.random() * 40, .08, "triangle", .045);
  noiseBurst(.06, .025, 400 + Math.random() * 200);
};
const baldiStep = () => { tone(70, .14, "sawtooth", .07); noiseBurst(.1, .04, 150); };
const skipRope = () => { tone(400, .05, "square", .04); noiseBurst(.05, .02, 2000); };
const sweepSnd = () => { noiseBurst(.2, .04, 300); tone(100, .15, "sawtooth", .03); };
const tensionSting = () => {
  tone(200, .4, "sawtooth", .06); setTimeout(() => tone(160, .5, "sawtooth", .05), 200); noiseBurst(.4, .03, 180);
};

function fade(on) {
  $("#fade").classList.toggle("on", !!on);
  return wait(on ? 900 : 700);
}

function say(who, text) {
  return new Promise(resolve => {
    const d = $("#dlg"), t = $("#txt"), md = $("#matyaDlg");
    d.hidden = false;
    const cls = { "Матя": "matya", "Балди": "baldi", "Директор": "principal", "Playtime": "matya", "Gotta Sweep": "principal", "1st Prize": "principal" };
    d.className = cls[who] || "";
    $("#who").textContent = who;
    $("#nx").style.visibility = "hidden";
    t.textContent = "";
    if (md) md.hidden = who !== "Матя";
    let i = 0;
    const tick = () => {
      if (i < text.length) {
        t.textContent += text[i++];
        tone(who === "Балди" ? 260 : who === "Директор" ? 160 : who === "Playtime" ? 420 : 340, .035, "triangle", .025);
        setTimeout(tick, 22 + Math.random() * 16);
      } else {
        $("#nx").style.visibility = "visible";
        const done = () => { d.removeEventListener("click", done); d.hidden = true; if (md) md.hidden = true; resolve(); };
        d.addEventListener("click", done);
      }
    };
    tick();
  });
}

function showHint() {
  return new Promise(resolve => {
    const h = $("#hint");
    if (!h) return resolve();
    h.hidden = false;
    const ok = $("#hintOk");
    const done = () => { h.hidden = true; ok.removeEventListener("click", done); toast("Осмотри двери и странные объекты"); resolve(); };
    ok.addEventListener("click", done);
  });
}

function setGoal(t) { $("#goal").textContent = t; }
function setEp(n) { $("#epLabel").textContent = "Эпизод " + n + "/5"; }
function updateInv() {
  const inv = $("#inv");
  const parts = [];
  if (st.anomalies.length) parts.push("аномалии " + st.anomalies.length + "/3");
  if (st.note0B) parts.push("записка 0-B");
  if (parts.length) { inv.hidden = false; $("#invItems").textContent = parts.join(" · "); }
  else inv.hidden = true;
}

const ROOMS = {
  corridor: {
    title: "Коридор",
    far: "SCHOOL SESSION: ???\nКоридор… другой?",
    exits: { left: "leftHall", forward: "cross", right: "rightHall", back: null },
    props: [
      { type: "door", x: "18%", y: "30%", id: "dWrong1", wrong: true },
      { type: "door", x: "70%", y: "30%", id: "dWrong2", wrong: true },
      { type: "locker", x: "40%", y: "42%", id: "lk1" },
      { type: "poster", x: "55%", y: "28%", id: "posterA", label: "NO\nRUNNING?" }
    ]
  },
  leftHall: {
    title: "Левый проход",
    far: "Двери ведут\nне туда…",
    exits: { left: null, forward: "office", right: "corridor", back: "corridor" },
    props: [
      { type: "door", x: "42%", y: "30%", id: "dLoop", wrong: true },
      { type: "note", x: "60%", y: "48%", id: "anom1", note: "FLOOR PLAN ERROR — corridor shifted 2 rooms" }
    ]
  },
  rightHall: {
    title: "Правый проход",
    far: "Эхо шагов.\nНо никого нет.",
    exits: { left: "corridor", forward: "playArea", right: null, back: "corridor" },
    props: [
      { type: "locker", x: "30%", y: "40%", id: "lkR" },
      { type: "note", x: "50%", y: "46%", id: "anom2", note: "RULE BOOK: pages missing. Detention offline." }
    ]
  },
  cross: {
    title: "Перекрёсток",
    far: "Четыре пути.\nОдин — неправильный.",
    exits: { left: "corridor", forward: "sweepHall", right: "playArea", back: "corridor" },
    props: [
      { type: "stand", x: "36%", y: "34%", id: "anomBoard", label: "NOTICE\n???" },
      { type: "poster", x: "65%", y: "30%", id: "posterB", label: "0-B\n???" }
    ]
  },
  office: {
    title: "Зона директора",
    far: "PRINCIPAL'S ZONE\nNo running. No…?",
    exits: { left: null, forward: null, right: null, back: "leftHall" },
    props: [
      { type: "board", x: "30%", y: "26%", id: "ruleBoard" },
      { type: "desk", x: "48%", y: "50%", id: "pdesk" }
    ]
  },
  playArea: {
    title: "Игровая зона",
    far: "Скакалка\nна полу…",
    exits: { left: "cross", forward: null, right: "rightHall", back: "rightHall" },
    props: [
      { type: "desk", x: "40%", y: "50%", id: "bench" }
    ]
  },
  sweepHall: {
    title: "Коридор уборки",
    far: "GOTTA SWEEP\ncoming through!",
    exits: { left: null, forward: "endHall", right: null, back: "cross" },
    props: [
      { type: "locker", x: "15%", y: "40%", id: "hideL" },
      { type: "locker", x: "75%", y: "40%", id: "hideR" },
      { type: "note", x: "48%", y: "42%", id: "note0B", note: "0-B still restricted. Faculty knows. Student 003: watch yourself." }
    ]
  },
  endHall: {
    title: "Тупик",
    far: "SCHOOL STATUS:\nUNSTABLE",
    exits: { left: null, forward: null, right: null, back: "sweepHall" },
    props: [
      { type: "board", x: "34%", y: "26%", id: "finalBoard" },
      { type: "stand", x: "55%", y: "40%", id: "statusTerm", label: "STATUS\nTERM" }
    ]
  }
};

function renderRoom() {
  const r = ROOMS[st.room] || ROOMS.corridor;
  $(".far").innerHTML = `<div class="status-text">${(r.far || r.title).replace(/\n/g, "<br>")}</div>`;
  const props = $("#props");
  const chars = $("#characters");
  props.innerHTML = ""; chars.innerHTML = "";

  (r.props || []).forEach(p => {
    if (p.id === "note0B" && st.note0B) { /* show done */ }
    const el = document.createElement("div");
    el.className = "prop hot " + p.type + (p.wrong ? " wrong-door" : "");
    el.style.left = p.x; el.style.top = p.y;
    el.dataset.id = p.id;
    if (p.type === "stand" && p.label) el.innerHTML = p.label.replace(/\n/g, "<br>");
    if (p.type === "poster" && p.label) el.innerHTML = p.label.replace(/\n/g, "<br>");
    if (p.type === "note" && st.anomalies.includes(p.id)) el.classList.add("done");
    if (p.id === "note0B" && st.note0B) el.classList.add("done");
    // pulses
    if (st.stage === "ep1" && (p.wrong || p.type === "note" || p.id === "anomBoard" || p.type === "poster")) {
      if (!(p.type === "note" && st.anomalies.includes(p.id))) el.classList.add("pulse");
    }
    if (st.stage === "ep2" && st.room === "office" && p.id === "ruleBoard") el.classList.add("pulse");
    if (st.stage === "ep4" && p.id === "note0B" && !st.note0B) el.classList.add("pulse");
    if (st.stage === "ep5" && (p.id === "finalBoard" || p.id === "statusTerm")) el.classList.add("pulse");
    el.onclick = () => onInteract(p);
    props.appendChild(el);
  });

  // NPCs by room/stage
  if (st.room === "office" && (st.stage === "ep2" || !st.rulesPassed)) spawnPrincipal(chars);
  if (st.room === "playArea" && st.stage === "ep3" && !st.playOk) spawnPlaytime(chars);
  if (st.room === "sweepHall" && st.stage === "ep4") spawnSweep(chars);
  if (st.room === "endHall" && st.stage === "ep5") spawnBaldi(chars);
  if (st.room === "cross" && st.stage === "ep1" && st.anomalies.length >= 3) spawnArts(chars);

  const exits = r.exits || {};
  if (exits.forward) {
    const d = document.createElement("div");
    d.className = "prop hot door";
    d.style.left = "44%"; d.style.top = "32%";
    d.onclick = () => go(exits.forward, "forward");
    props.appendChild(d);
  }

  updateNav();
  updateInv();
}

function spawnPrincipal(chars) {
  const p = document.createElement("div");
  p.className = "char char-principal";
  p.style.left = "50%"; p.style.top = "26%";
  const al = document.createElement("div"); al.className = "long-arm l";
  const ar = document.createElement("div"); ar.className = "long-arm r";
  p.appendChild(al); p.appendChild(ar);
  p.style.cursor = "pointer";
  p.onclick = () => interactPrincipal();
  chars.appendChild(p);
}
function spawnPlaytime(chars) {
  const p = document.createElement("div");
  p.className = "char char-playtime";
  p.style.left = "48%"; p.style.top = "28%";
  const rope = document.createElement("div"); rope.className = "rope";
  p.appendChild(rope);
  p.style.cursor = "pointer";
  p.onclick = () => startPlaytime();
  chars.appendChild(p);
}
function spawnSweep(chars) {
  const p = document.createElement("div");
  p.className = "char char-sweep moving";
  p.style.left = "30%"; p.style.top = "28%";
  p.style.cursor = "pointer";
  p.onclick = () => interactSweep();
  chars.appendChild(p);
}
function spawnBaldi(chars) {
  const b = document.createElement("div");
  b.className = "char char-baldi";
  b.style.left = "45%"; b.style.top = "28%";
  const ruler = document.createElement("div"); ruler.className = "ruler";
  b.appendChild(ruler);
  b.style.cursor = "pointer";
  b.onclick = () => interactBaldiFinal();
  chars.appendChild(b);
}
function spawnArts(chars) {
  const a = document.createElement("div");
  a.className = "char char-arts";
  a.style.left = "20%"; a.style.top = "45%";
  chars.appendChild(a);
}

function updateNav() {
  const e = (ROOMS[st.room] || {}).exits || {};
  $("#nLeft").disabled = !e.left;
  $("#nForward").disabled = !e.forward;
  $("#nRight").disabled = !e.right;
  $("#nBack").disabled = !e.back;
}

function go(room, dir) {
  if (!room || !ROOMS[room]) return;
  if (go.busy) return;
  // ep2: running check in office zone path
  if (st.stage === "ep2" && !st.rulesPassed && (room === "office" || st.room === "office")) {
    // allowed
  }
  go.busy = true;
  stepSnd();
  const mp = $("#matyaPlayer");
  if (mp) {
    mp.classList.remove("walking", "dir-left", "dir-right", "dir-forward", "dir-back");
    void mp.offsetWidth;
    const d = dir === "left" ? "dir-left" : dir === "right" ? "dir-right" : dir === "back" ? "dir-back" : "dir-forward";
    mp.classList.add("walking", d);
  }
  setTimeout(() => {
    st.room = room;
    save();
    renderRoom();
    if (mp) mp.classList.remove("walking", "dir-left", "dir-right", "dir-forward", "dir-back");
    go.busy = false;
    // stage triggers on enter
    if (st.stage === "ep2" && room === "office" && !st.rulesPassed) {
      setTimeout(() => interactPrincipal(), 400);
    }
    if (st.stage === "ep3" && room === "playArea" && !st.playOk) {
      setTimeout(() => startPlaytime(), 400);
    }
    if (st.stage === "ep4" && room === "sweepHall") {
      sweepSnd();
    }
  }, 520);
}

function showPanel(html) {
  $("#panelContent").innerHTML = html;
  $("#overlay").hidden = false;
  const px = $("#px");
  if (px) px.onclick = () => { $("#overlay").hidden = true; };
  $("#overlay").onclick = e => { if (e.target.id === "overlay") $("#overlay").hidden = true; };
}
function closePanel() { $("#overlay").hidden = true; }

async function onInteract(p) {
  click();

  if (p.wrong || p.id === "dWrong1" || p.id === "dWrong2" || p.id === "dLoop") {
    warn();
    toast("Дверь ведёт… обратно? Коридор сдвинулся.");
    if (st.stage === "ep1" && !st.anomalies.includes("door")) {
      st.anomalies.push("door");
      save();
      updateInv();
      checkAnomalies();
    }
    return;
  }

  if (p.type === "note" && p.note) {
    if (p.id === "note0B") {
      if (st.note0B) { toast("Уже прочитано."); return; }
      st.note0B = true;
      save();
      updateInv();
      showPanel(`<button class="close-x" id="px">×</button><h3>ЗАПИСКА</h3><p>${p.note}</p>`);
      ding();
      if (st.stage === "ep4") {
        setTimeout(async () => {
          closePanel();
          await say("Матя", "Факультет знает. Student 003 — это я. Нужно идти дальше.");
          setGoal("▲ В тупик — поговорить с Балди");
          setEp(5);
          st.stage = "ep5";
          save();
          toast("Эпизод 5: Они что-то знают");
          renderRoom();
        }, 600);
      }
      return;
    }
    if (st.anomalies.includes(p.id)) { toast("Уже найдено."); return; }
    st.anomalies.push(p.id);
    save();
    updateInv();
    showPanel(`<button class="close-x" id="px">×</button><h3>СТРАННАЯ ЗАПИСЬ</h3><p>${p.note}</p>`);
    ding();
    checkAnomalies();
    return;
  }

  if (p.id === "anomBoard" || p.id === "posterA" || p.id === "posterB") {
    if (st.anomalies.includes(p.id)) { toast("Уже осмотрено."); return; }
    st.anomalies.push(p.id);
    save();
    updateInv();
    const texts = {
      anomBoard: "NOTICE: Building layout temporarily unstable. Do not trust room numbers.",
      posterA: "Правило «не бегать» перечёркнуто. Кто-то написал: «или бегай».",
      posterB: "0-B — ACCESS RESTRICTED. Status: faculty only."
    };
    showPanel(`<button class="close-x" id="px">×</button><h3>ОБЪЕКТ</h3><p>${texts[p.id] || "…"}</p>`);
    ding();
    checkAnomalies();
    return;
  }

  if (p.id === "ruleBoard") {
    await interactPrincipal();
    return;
  }

  if (p.id === "finalBoard" || p.id === "statusTerm") {
    await interactBaldiFinal();
    return;
  }

  if (p.type === "locker") {
    toast(Math.random() > .5 ? "Шкафчик скрипит. Пусто." : "Эхо внутри шкафчика.");
    return;
  }
  if (p.type === "desk") {
    toast("Пыль. Ничего полезного.");
    return;
  }
}

async function checkAnomalies() {
  updateInv();
  renderRoom();
  if (st.stage === "ep1" && st.anomalies.length >= 3) {
    await wait(500);
    await say("Матя", "Три странности. Коридор действительно другой.");
    // Arts and Crafters cameo
    tensionSting();
    await say("Матя", "Кто-то мелькнул у перекрёстка… sock puppet?");
    setGoal("◀ Зона директора — правила ломаются");
    setEp(2);
    st.stage = "ep2";
    save();
    toast("Эпизод 2: Правила больше не работают");
  }
}

async function interactPrincipal() {
  if (st.rulesPassed) {
    await say("Директор", "Правила… всё ещё offline. Иди.");
    return;
  }
  await say("Директор", "No running in the halls. No entering faculty only rooms. No…");
  await say("Директор", "Система правил не отвечает. Detention — offline.");
  await say("Матя", "Значит, вы меня не задержите?");
  await say("Директор", "Я всё ещё здесь. Но школа — нет. Пройди. И не нарушай то, что ещё работает.");

  // mini choice: how to pass
  showPanel(`
    <button class="close-x" id="px">×</button>
    <h3>КАК ПРОЙТИ?</h3>
    <p>Директор смотрит. Выбери действие:</p>
    <button class="act" id="aWalk" style="width:100%;margin:6px 0">Идти спокойно (не бежать)</button>
    <button class="act" id="aRun" style="width:100%;margin:6px 0">Пробежать мимо</button>
  `);
  $("#aWalk").onclick = async () => {
    closePanel();
    ding();
    await say("Директор", "Хорошо. Ты соблюла правило. Подсказка: игровая зона справа. Playtime ждёт.");
    st.rulesPassed = true;
    save();
    setGoal("▶ Игровая зона — встретить Playtime");
    setEp(3);
    st.stage = "ep3";
    save();
    toast("Эпизод 3: Игры не по правилам");
    renderRoom();
  };
  $("#aRun").onclick = async () => {
    closePanel();
    warn();
    await say("Директор", "No running! …Но detention offline. Всё равно — не делай так.");
    await say("Директор", "Иди к Playtime. И больше не бегай.");
    st.rulesPassed = true;
    save();
    setGoal("▶ Игровая зона — встретить Playtime");
    setEp(3);
    st.stage = "ep3";
    save();
    toast("Эпизод 3: Игры не по правилам");
    renderRoom();
  };
}

async function startPlaytime() {
  if (st.playOk) {
    await say("Playtime", "Let's play again sometime!");
    return;
  }
  await say("Playtime", "Let's play! Jump rope time!");
  $("#miniGame").hidden = false;
  $("#mgTitle").textContent = "Скакалка Playtime";
  $("#mgText").textContent = "Нажми 5 раз вовремя, когда верёвка внизу!";
  $("#mgHint").textContent = "";
  let hits = 0;
  let phase = 0;
  const area = $("#mgArea");
  area.innerHTML = `<button class="rope-btn" id="jumpBtn">ПРЫЖОК!</button><p style="margin-top:8px">Попадания: <b id="hitN">0</b> / 5</p>`;
  const btn = $("#jumpBtn");
  let windowOpen = false;
  const cycle = setInterval(() => {
    phase = (phase + 1) % 4;
    windowOpen = phase === 0;
    btn.style.opacity = windowOpen ? "1" : ".45";
    btn.style.transform = windowOpen ? "scale(1.05)" : "scale(1)";
    if (windowOpen) skipRope();
  }, 450);
  btn.onclick = () => {
    if (!windowOpen) {
      warn();
      $("#mgHint").textContent = "Мимо! Жди, когда кнопка яркая.";
      return;
    }
    skipRope();
    hits++;
    $("#hitN").textContent = hits;
    $("#mgHint").textContent = "Есть!";
    if (hits >= 5) {
      clearInterval(cycle);
      ding();
      $("#miniGame").hidden = true;
      finishPlaytime();
    }
  };
}

async function finishPlaytime() {
  st.playOk = true;
  save();
  await say("Playtime", "Yay! You win! But… the rope feels weird today.");
  await say("Матя", "Всё в школе сегодня странное.");
  await say("Playtime", "Gotta Sweep is cleaning the next hall. Be careful!");
  // brief 1st Prize cameo
  const chars = $("#characters");
  const pr = document.createElement("div");
  pr.className = "char char-prize";
  pr.style.left = "15%"; pr.style.top = "40%";
  chars.appendChild(pr);
  await say("1st Prize", "I love you… Congratulations, winner.");
  pr.remove();
  setGoal("▲ Коридор уборки — Gotta Sweep");
  setEp(4);
  st.stage = "ep4";
  save();
  toast("Эпизод 4: Последняя уборка");
  renderRoom();
}

async function interactSweep() {
  sweepSnd();
  if (st.sweepOk && st.note0B) {
    await say("Gotta Sweep", "Gotta sweep…");
    return;
  }
  await say("Gotta Sweep", "GOTTA SWEEP SWEEP SWEEP!");
  await say("Матя", "Он несётся по коридору… Нужно проскочить, когда он у края.");
  showPanel(`
    <button class="close-x" id="px">×</button>
    <h3>УБОРКА</h3>
    <p>Gotta Sweep летает туда-сюда. Выбери момент:</p>
    <button class="act" id="swNow" style="width:100%;margin:8px 0">Проскочить сейчас</button>
    <button class="act" id="swWait" style="width:100%;margin:8px 0">Подождать у шкафчика</button>
  `);
  $("#swNow").onclick = async () => {
    closePanel();
    if (Math.random() > .4) {
      warn();
      await say("Gotta Sweep", "SWEEP!");
      toast("Задело! Попробуй ещё — подожди у шкафчика.");
    } else {
      ding();
      st.sweepOk = true;
      save();
      await say("Матя", "Проскочила! На полу — записка про 0-B.");
      setGoal("Подбери записку 0-B в этом коридоре");
      renderRoom();
    }
  };
  $("#swWait").onclick = async () => {
    closePanel();
    await wait(600);
    sweepSnd();
    ding();
    st.sweepOk = true;
    save();
    await say("Матя", "Он проехал мимо. Безопасно. Ищи записку!");
    setGoal("Подбери записку 0-B (мигает)");
    renderRoom();
  };
}

let baldiDone = false;
async function interactBaldiFinal() {
  if (baldiDone || st.stage === "end") return;
  baldiDone = true;
  baldiStep();
  await say("Балди", "Oh! It's you again.");
  await say("Матя", "Балди. Класс 0-B, пропавший 002, двери не туда… Что происходит?");
  await say("Балди", "The school is changing...");
  await say("Матя", "Кто это делает? Кто управляет?");
  await say("Балди", "Hmm. Learning is important. But some lessons… aren't on the schedule.");
  await say("Балди", "Tomorrow is a special day. Your last school day here.");
  tensionSting();
  await fade(true);
  $(".far").innerHTML = `<div class="status-text" style="color:#ff8a80">SCHOOL STATUS: UNSTABLE</div>`;
  await fade(false);
  await wait(1000);
  await fade(true);
  $(".far").innerHTML = `<div class="status-text" style="color:#ffe14d">FINAL SCHOOL DAY: TOMORROW</div>`;
  await fade(false);
  await say("Матя", "Последний день в этой школе… Завтра.");
  st.stage = "end";
  save();
  showEnd();
}

const STAGES = {
  async intro() {
    await fade(true);
    st.room = "corridor";
    renderRoom();
    startAmbient("crazy");
    await fade(false);
    await say("Матя", "STUDENT 002 — MISSING. А коридор… будто переставили.");
    setEp(1);
    setGoal("Найди 3 странности в коридорах (двери, записки, объявления)");
    st.stage = "ep1";
    save();
    await showHint();
  },
  async ep1() {
    setEp(1);
    while (st.stage === "ep1") await wait(400);
  },
  async ep2() {
    setEp(2);
    setGoal("◀ Зона директора — поговори с ним");
    while (st.stage === "ep2") await wait(400);
  },
  async ep3() {
    setEp(3);
    setGoal("▶ Игровая зона — Playtime");
    while (st.stage === "ep3") await wait(400);
  },
  async ep4() {
    setEp(4);
    setGoal("▲ Коридор уборки — Gotta Sweep и записка");
    while (st.stage === "ep4") await wait(400);
  },
  async ep5() {
    setEp(5);
    setGoal("▲ Тупик — Балди");
    // ensure path
    while (st.stage === "ep5") await wait(400);
  }
};

function showEnd() {
  $("#end").hidden = false;
  ding();
}

async function play() {
  try {
    audio();
    document.body.classList.toggle("no-anim", !st.anim);
    if (st.stage === "end") return showEnd();
    if (st.stage === "new") st.stage = "intro";
    let from = ORDER.indexOf(st.stage);
    if (from < 0) { st.stage = "intro"; from = 0; }
    renderRoom();
    startAmbient("crazy");
    for (let k = from; k < ORDER.length; k++) {
      st.stage = ORDER[k];
      save();
      await STAGES[ORDER[k]]();
    }
    if (st.stage !== "end") {
      st.stage = "end";
      save();
      showEnd();
    }
  } catch (e) {
    console.error(e);
    toast("Ошибка. Прогресс сохранён.");
  }
}

function restart() {
  st = { stage: "new", anim: st.anim, snd: st.snd, room: "corridor", anomalies: [], rulesPassed: false, playOk: false, sweepOk: false, note0B: false };
  save();
  location.reload();
}

function bindNav() {
  $("#nLeft").onclick = () => { const e = (ROOMS[st.room] || {}).exits; if (e && e.left) go(e.left, "left"); };
  $("#nForward").onclick = () => { const e = (ROOMS[st.room] || {}).exits; if (e && e.forward) go(e.forward, "forward"); };
  $("#nRight").onclick = () => { const e = (ROOMS[st.room] || {}).exits; if (e && e.right) go(e.right, "right"); };
  $("#nBack").onclick = () => { const e = (ROOMS[st.room] || {}).exits; if (e && e.back) go(e.back, "back"); };
}

function init() {
  bindNav();
  document.body.classList.toggle("no-anim", !st.anim);
  $("#oAnim").checked = st.anim;
  $("#oSnd").checked = st.snd;
  $("#oAnim").onchange = e => { st.anim = e.target.checked; document.body.classList.toggle("no-anim", !st.anim); save(); };
  $("#oSnd").onchange = e => {
    st.snd = e.target.checked;
    if (!st.snd) stopAmbient();
    else { audio(); startAmbient("crazy"); }
    save();
  };
  const res = ORDER.includes(st.stage) && st.stage !== "intro";
  $("#bStart").textContent = st.stage === "end" ? "Показать финал" : res ? "Продолжить" : "Начать";
  $("#bNew").hidden = st.stage === "new";
  $("#bStart").onclick = () => { $("#menu").hidden = true; play(); };
  $("#bNew").onclick = restart;
  $("#bAgain").onclick = restart;
  $("#bMenu").onclick = () => goMainMenu();
  $("#bNext").onclick = () => goNextChapter(24, "../chapter24/index.html", "ch23_progress", { notes: st.notes, rulesOk: st.rulesOk, archiveSeen: st.archiveSeen });
  addEventListener("keydown", e => {
    if ($("#menu") && !$("#menu").hidden) return;
    if (e.key === "ArrowLeft" || e.key === "a") $("#nLeft").click();
    if (e.key === "ArrowUp" || e.key === "w") $("#nForward").click();
    if (e.key === "ArrowRight" || e.key === "d") $("#nRight").click();
    if (e.key === "ArrowDown" || e.key === "s") $("#nBack").click();
  });
}
init();
