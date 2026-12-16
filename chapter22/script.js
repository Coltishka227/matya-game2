"use strict";
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const KEY = "matya-ch22";
const ORDER = ["intro", "ep1", "ep2", "ep3", "ep4", "ep5"];
let st = {
  stage: "new", anim: true, snd: true,
  room: "hall",
  found0B: false, hasKey: false, doorOpen: false,
  notebooks: [], puzzleOk: false, missingSeen: false,
  items: []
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
  // low school hum
  const o1 = ac.createOscillator(), g1 = ac.createGain();
  o1.type = "sine"; o1.frequency.value = mood === "tense" ? 55 : mood === "class" ? 48 : 62;
  g1.gain.value = mood === "tense" ? .018 : .012;
  o1.connect(g1).connect(ac.destination);
  o1.start(t);
  ambNodes.push(o1);
  // soft mid drone
  const o2 = ac.createOscillator(), g2 = ac.createGain();
  o2.type = "triangle"; o2.frequency.value = mood === "tense" ? 110 : mood === "class" ? 92 : 124;
  g2.gain.value = mood === "tense" ? .01 : .006;
  o2.connect(g2).connect(ac.destination);
  o2.start(t);
  ambNodes.push(o2);
  if (mood === "tense" || mood === "class") {
    const o3 = ac.createOscillator(), g3 = ac.createGain();
    o3.type = "sawtooth"; o3.frequency.value = 36;
    g3.gain.value = .008;
    o3.connect(g3).connect(ac.destination);
    o3.start(t);
    ambNodes.push(o3);
  }
}
function ambientForRoom(room) {
  if (room === "class0B" || room === "door0B") startAmbient("class");
  else if (room === "wing" || room === "storage") startAmbient("tense");
  else startAmbient("hall");
}
const click = () => { tone(520, .06, "square", .05); noiseBurst(.04, .02, 1200); };
const ding = () => { tone(880, .2); setTimeout(() => tone(1320, .35), 90); };
const warn = () => {
  tone(180, .25, "sawtooth", .08);
  setTimeout(() => tone(140, .3, "sawtooth", .07), 120);
  noiseBurst(.3, .03, 200);
};
const stepSnd = () => {
  tone(90 + Math.random() * 40, .08, "triangle", .045);
  noiseBurst(.06, .025, 400 + Math.random() * 200);
  setTimeout(() => tone(70 + Math.random() * 30, .06, "triangle", .03), 80);
};
const baldiStep = () => {
  tone(70, .14, "sawtooth", .07);
  noiseBurst(.1, .04, 150);
  setTimeout(() => tone(55, .12, "sawtooth", .05), 100);
};
const creak = () => {
  tone(90, .45, "sawtooth", .055);
  setTimeout(() => tone(60, .5, "triangle", .045), 180);
  noiseBurst(.35, .035, 300);
};
const pageFlip = () => {
  noiseBurst(.12, .04, 1500);
  tone(220, .08, "triangle", .03);
  setTimeout(() => noiseBurst(.08, .03, 900), 60);
};
const chalk = () => {
  noiseBurst(.2, .035, 2200);
  tone(600 + Math.random() * 200, .15, "sawtooth", .025);
};
const heartbeat = () => {
  tone(80, .12, "sine", .06);
  setTimeout(() => tone(70, .18, "sine", .05), 160);
};
const keyPickup = () => {
  tone(720, .1, "square", .05);
  setTimeout(() => tone(960, .15, "square", .04), 70);
  noiseBurst(.08, .02, 1800);
};
const doorUnlock = () => {
  tone(150, .2, "square", .05);
  setTimeout(() => creak(), 150);
  noiseBurst(.15, .03, 500);
};
const tensionSting = () => {
  tone(200, .4, "sawtooth", .06);
  setTimeout(() => tone(160, .5, "sawtooth", .05), 200);
  setTimeout(() => tone(100, .6, "triangle", .04), 400);
  noiseBurst(.5, .03, 180);
};

function fade(on) {
  $("#fade").classList.toggle("on", !!on);
  return wait(on ? 900 : 700);
}

function say(who, text) {
  return new Promise(resolve => {
    const d = $("#dlg"), t = $("#txt");
    const md = $("#matyaDlg");
    d.hidden = false;
    d.className = who === "Матя" ? "matya" : who === "Балди" ? "baldi" : who === "Система" ? "principal" : "";
    $("#who").textContent = who;
    $("#nx").style.visibility = "hidden";
    t.textContent = "";
    if (md) md.hidden = who !== "Матя";
    let i = 0;
    const tick = () => {
      if (i < text.length) {
        t.textContent += text[i++];
        tone(who === "Балди" ? 260 : who === "Система" ? 140 : 340, .035, "triangle", .025);
        setTimeout(tick, 22 + Math.random() * 16);
      } else {
        $("#nx").style.visibility = "visible";
        const done = () => {
          d.removeEventListener("click", done);
          d.hidden = true;
          if (md) md.hidden = true;
          resolve();
        };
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
    const done = () => {
      h.hidden = true;
      ok.removeEventListener("click", done);
      toast("Иди к расписанию — ищи CLASS 0-B");
      resolve();
    };
    ok.addEventListener("click", done);
  });
}

function setGoal(t) { $("#goal").textContent = t; }
function setEp(n) { $("#epLabel").textContent = "Эпизод " + n + "/5"; }
function updateInv() {
  const inv = $("#inv");
  const parts = [];
  if (st.hasKey) parts.push("🔑 ключ");
  if (st.notebooks.length) parts.push("📓 " + st.notebooks.length + "/3");
  if (parts.length) {
    inv.hidden = false;
    $("#invItems").textContent = parts.join(" · ");
  } else inv.hidden = true;
}

/* Rooms */
const ROOMS = {
  hall: {
    title: "Главный коридор",
    far: "SCHOOL SESSION: ACTIVE\nSTUDENT: MATYA",
    exits: { left: "side", forward: "schedule", right: "wing", back: null },
    props: [
      { type: "locker", x: "14%", y: "42%", id: "lk1" },
      { type: "locker", x: "76%", y: "42%", id: "lk2" }
    ]
  },
  schedule: {
    title: "Расписание",
    far: "BOARD OF CLASSES\nСегодняшний день…",
    exits: { left: "hall", forward: null, right: "hall", back: "hall" },
    props: [
      { type: "stand", x: "36%", y: "34%", id: "sched", label: "SCHEDULE\n???" }
    ]
  },
  side: {
    title: "Боковой проход",
    far: "Тихий проход.\nПыль и эхо.",
    exits: { left: null, forward: "storage", right: "hall", back: "hall" },
    props: [
      { type: "locker", x: "30%", y: "40%", id: "lkS" },
      { type: "key-item", x: "55%", y: "48%", id: "key0B", hideUntil: "needKey" }
    ]
  },
  storage: {
    title: "Кладовка",
    far: "Старые коробки.\nЗапах мела.",
    exits: { left: null, forward: null, right: null, back: "side" },
    props: [
      { type: "desk", x: "40%", y: "50%", id: "box" },
      { type: "note", x: "48%", y: "42%", id: "hintKey", note: "Ключ от 0-B лежит у шкафчиков бокового прохода." }
    ]
  },
  wing: {
    title: "Западное крыло",
    far: "Коридор, которого\nнет на плане…",
    exits: { left: "hall", forward: "door0B", right: null, back: "hall" },
    props: [
      { type: "locker", x: "20%", y: "42%", id: "lkW" },
      { type: "board", x: "55%", y: "28%", id: "signW" }
    ]
  },
  door0B: {
    title: "Конец коридора",
    far: "Дверь без таблички.\nТолько царапина: 0-B",
    exits: { left: null, forward: null, right: null, back: "wing" },
    props: [
      { type: "door", x: "42%", y: "28%", id: "doorSpecial", special: true }
    ]
  },
  class0B: {
    title: "Класс 0-B",
    far: "CLASS 0-B\nПарты… но пусто.",
    exits: { left: null, forward: null, right: null, back: "door0B" },
    props: [
      { type: "board", x: "32%", y: "24%", id: "board0B" },
      { type: "desk", x: "22%", y: "52%", id: "d1" },
      { type: "desk", x: "52%", y: "52%", id: "d2" },
      { type: "notebook", x: "28%", y: "44%", id: "nb1", text: "Урок математики. Балди улыбался. Потом дверь закрылась." },
      { type: "notebook", x: "58%", y: "46%", id: "nb2", text: "Нас было трое. Потом двое. Потом… я одна." },
      { type: "notebook", x: "44%", y: "38%", id: "nb3", text: "STUDENT 002 не пришёл. В журнале написано: MISSING." }
    ]
  }
};

function renderRoom() {
  const r = ROOMS[st.room] || ROOMS.hall;
  $(".far").innerHTML = `<div class="status-text">${(r.far || r.title).replace(/\n/g, "<br>")}</div>`;
  const props = $("#props");
  const chars = $("#characters");
  props.innerHTML = ""; chars.innerHTML = "";

  (r.props || []).forEach(p => {
    if (p.hideUntil === "needKey" && !st.found0B) return;
    if (p.id === "key0B" && st.hasKey) return;
    if (p.type === "notebook" && st.notebooks.includes(p.id)) {
      /* still show as done */
    }
    const el = document.createElement("div");
    el.className = "prop hot " + p.type + (p.special ? " special" : "");
    el.style.left = p.x; el.style.top = p.y;
    el.dataset.id = p.id;
    if (p.type === "stand" && p.label) el.innerHTML = p.label.replace(/\n/g, "<br>");
    if (p.type === "notebook" && st.notebooks.includes(p.id)) el.classList.add("done");
    // pulses
    if (st.stage === "ep1" && p.id === "sched") el.classList.add("pulse");
    if (st.stage === "ep2" && p.id === "key0B" && st.found0B && !st.hasKey) el.classList.add("pulse");
    if (st.stage === "ep2" && p.id === "doorSpecial") el.classList.add("pulse");
    if (st.stage === "ep2" && p.id === "hintKey" && st.found0B && !st.hasKey) el.classList.add("pulse");
    if (st.stage === "ep3" && p.type === "notebook" && !st.notebooks.includes(p.id)) el.classList.add("pulse");
    if (st.stage === "ep4" && p.id === "board0B") el.classList.add("pulse", "glitch");
    if (st.stage === "ep5" && p.id === "board0B") el.classList.add("pulse");
    el.onclick = () => onInteract(p);
    props.appendChild(el);
  });

  // forward door if exit
  const exits = r.exits || {};
  if (exits.forward && st.room !== "door0B") {
    const d = document.createElement("div");
    d.className = "prop hot door";
    d.style.left = "44%"; d.style.top = "32%";
    d.onclick = () => go(exits.forward, "forward");
    props.appendChild(d);
  }

  updateNav();
  updateInv();
}

function updateNav() {
  const e = (ROOMS[st.room] || {}).exits || {};
  $("#nLeft").disabled = !e.left;
  $("#nForward").disabled = !e.forward;
  $("#nRight").disabled = !e.right;
  $("#nBack").disabled = !e.back;
  // class0B: back goes to door room
  if (st.room === "class0B") {
    $("#nBack").disabled = false;
  }
}

function go(room, dir) {
  if (!room || !ROOMS[room]) return;
  if (go.busy) return;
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
    ambientForRoom(room);
    if (mp) mp.classList.remove("walking", "dir-left", "dir-right", "dir-forward", "dir-back");
    go.busy = false;
  }, 520);
}

function showPanel(html) {
  $("#panelContent").innerHTML = html;
  $("#overlay").hidden = false;
  const px = $("#px");
  if (px) px.onclick = closePanel;
  $("#overlay").onclick = e => { if (e.target.id === "overlay") closePanel(); };
}
function closePanel() { $("#overlay").hidden = true; }

async function onInteract(p) {
  click();

  // Schedule
  if (p.id === "sched") {
    showPanel(`
      <button class="close-x" id="px">×</button>
      <h3>РАСПИСАНИЕ</h3>
      <p>101 — Math — 09:00</p>
      <p>102 — English — 10:00</p>
      <p>103 — Science — 11:00</p>
      <p style="color:#ff8a80;margin-top:10px"><b>CLASS 0-B</b> — ??? — 13:??</p>
      <p style="margin-top:8px;color:#81c784">Кабинет не указан. Время повреждено.</p>
      <p style="margin-top:8px">Пометка мелом: «западное крыло»</p>
    `);
    if (st.stage === "ep1" && !st.found0B) {
      st.found0B = true;
      save();
      setTimeout(async () => {
        closePanel();
        await say("Матя", "Класс 0-B? Такого нет ни на одном плане…");
        await say("Матя", "Западное крыло. Нужно проверить.");
        setGoal("▶ Западное крыло → дверь без таблички");
        setEp(2);
        st.stage = "ep2";
        save();
        toast("Эпизод 2: найди закрытую дверь 0-B");
        ding();
      }, 900);
    }
    return;
  }

  // Key hint note
  if (p.id === "hintKey") {
    showPanel(`
      <button class="close-x" id="px">×</button>
      <h3>ЗАПИСКА</h3>
      <p>${p.note}</p>
    `);
    toast("Подсказка: ключ у шкафчиков бокового прохода");
    return;
  }

  // Key
  if (p.id === "key0B") {
    if (st.hasKey) return;
    st.hasKey = true;
    st.items.push("key");
    save();
    updateInv();
    keyPickup();
    await say("Матя", "Старый ключ. На бородке выцарапано: 0-B.");
    setGoal("Вернись к двери 0-B и открой её ключом");
    renderRoom();
    return;
  }

  // Special door
  if (p.id === "doorSpecial") {
    if (st.doorOpen) {
      go("class0B", "forward");
      return;
    }
    if (!st.hasKey) {
      creak();
      await say("Матя", "Закрыто. Нужен ключ… Может, поискать в боковых проходах?");
      setGoal("◀ Боковой проход / кладовка — найди ключ");
      return;
    }
    doorUnlock();
    st.doorOpen = true;
    save();
    await say("Матя", "Ключ подошёл. Дверь скрипит…");
    ding();
    setGoal("Войди в класс 0-B");
    ROOMS.door0B.exits.forward = "class0B";
    renderRoom();
    toast("Дверь открыта. Жми ▲");
    return;
  }

  // Notebooks in 0-B
  if (p.type === "notebook") {
    if (st.notebooks.includes(p.id)) {
      toast("Уже прочитано.");
      return;
    }
    st.notebooks.push(p.id);
    save();
    updateInv();
    pageFlip();
    showPanel(`
      <button class="close-x" id="px">×</button>
      <h3>ТЕТРАДЬ УЧЕНИКА</h3>
      <p style="margin-top:10px">${p.text}</p>
    `);
    ding();
    if (st.notebooks.length >= 3 && st.stage === "ep3") {
      setTimeout(async () => {
        closePanel();
        await say("Матя", "Трое… двое… пропавший ученик 002. Этот класс — ловушка?");
        setGoal("Подойди к доске — начинается странный урок");
        setEp(4);
        st.stage = "ep4";
        save();
        toast("Эпизод 4: урок без учителя");
        renderRoom();
      }, 800);
    } else {
      toast("Тетрадей: " + st.notebooks.length + "/3");
      renderRoom();
    }
    return;
  }

  // Board in 0-B — puzzle / final
  if (p.id === "board0B") {
    if (st.stage === "ep4" || (st.stage === "ep5" && !st.puzzleOk)) {
      openPuzzle();
      return;
    }
    if (st.stage === "ep5" || st.puzzleOk) {
      openMissing();
      return;
    }
    showPanel(`
      <button class="close-x" id="px">×</button>
      <h3>ДОСКА</h3>
      <p>Пыль и старые формулы.</p>
      <p style="color:#81c784">Словно кто-то недавно стирал мел.</p>
    `);
    return;
  }

  if (p.id === "signW") {
    showPanel(`
      <button class="close-x" id="px">×</button>
      <h3>ВЫВЕСКА</h3>
      <p>WEST WING</p>
      <p style="color:#ff8a80">Дальше — доступ ограничен.</p>
    `);
    return;
  }

  if (p.type === "locker") {
    toast(Math.random() > .5 ? "Пустой шкафчик." : "Старые учебники. Ничего полезного.");
    return;
  }
  if (p.type === "desk") {
    toast("Пыльная парта.");
    return;
  }
  if (p.type === "board") {
    toast("Обычная доска.");
    return;
  }
}

/* Puzzle ep4 */
function openPuzzle() {
  chalk();
  showPanel(`
    <button class="close-x" id="px">×</button>
    <h3>УРОК БЕЗ УЧИТЕЛЯ</h3>
    <p style="margin-bottom:10px">На доске:</p>
    <p style="color:#ffe14d">Сколько учеников числится в 0-B,<br>если один MISSING, а двое «здесь»?</p>
    <div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap;justify-content:center">
      <button class="act" data-a="2">2</button>
      <button class="act" data-a="3">3</button>
      <button class="act" data-a="0">0</button>
      <button class="act" data-a="1">1</button>
    </div>
    <p id="pzHint" style="margin-top:10px;font-size:10px;color:#81c784"></p>
  `);
  $$("[data-a]").forEach(btn => {
    btn.onclick = async () => {
      const a = btn.dataset.a;
      if (a === "3") {
        ding();
        $("#pzHint").textContent = "Верно. Трое… даже если одного уже нет.";
        st.puzzleOk = true;
        save();
        await wait(1000);
        closePanel();
        // small glitches
        warn();
        await say("Матя", "Предметы… будто сдвинулись. На доске новая строка.");
        // Baldi appears briefly
        const chars = $("#characters");
        const b = document.createElement("div");
        b.className = "char char-baldi";
        b.style.left = "58%"; b.style.top = "30%";
        const ruler = document.createElement("div");
        ruler.className = "ruler";
        b.appendChild(ruler);
        chars.appendChild(b);
        baldiStep();
        tensionSting();
        await say("Балди", "Interesting answer! But class is over… for some.");
        chars.innerHTML = "";
        setGoal("Ещё раз к доске — последняя запись");
        setEp(5);
        st.stage = "ep5";
        save();
        toast("Эпизод 5: последний ученик");
        renderRoom();
      } else {
        warn();
        heartbeat();
        $("#pzHint").textContent = "Неверно. Подумай о тетрадях…";
      }
    };
  });
}

async function openMissing() {
  showPanel(`
    <button class="close-x" id="px">×</button>
    <h3>ДОКУМЕНТАЦИЯ</h3>
    <p>STUDENT 001 — UNKNOWN</p>
    <p style="color:#ff8a80"><b>STUDENT 002 — STATUS: MISSING</b></p>
    <p>STUDENT 003 — MATYA — ACTIVE</p>
    <p style="margin-top:12px;color:#ffe14d">Класс 0-B связан с исчезновениями.</p>
  `);
  st.missingSeen = true;
  save();
  setTimeout(async () => {
    closePanel();
    await say("Матя", "Ученик 002 пропал. А я — 003. Активна…");
    // Baldi final
    const chars = $("#characters");
    chars.innerHTML = "";
    const b = document.createElement("div");
    b.className = "char char-baldi";
    b.style.left = "42%"; b.style.top = "28%";
    b.style.transform = "scale(1.15)";
    const ruler = document.createElement("div");
    ruler.className = "ruler";
    b.appendChild(ruler);
    chars.appendChild(b);
    baldiStep();
    tensionSting();
    heartbeat();
    await wait(500);
    await say("Балди", "You shouldn't be here...");
    await fade(true);
    await wait(800);
    $(".far").innerHTML = `<div class="status-text" style="color:#ff8a80;font-size:13px">CLASS 0-B — ACCESS RESTRICTED</div>`;
    await fade(false);
    await wait(1600);
    st.stage = "end";
    save();
    showEnd();
  }, 1200);
}

const STAGES = {
  async intro() {
    await fade(true);
    st.room = "hall";
    renderRoom();
    await fade(false);
    await wait(300);
    await say("Матя", "Архив ещё не отпускает. Класс, которого нет на плане…");
    await say("Матя", "Нужно снова посмотреть расписание.");
    setEp(1);
    setGoal("▲ К расписанию — найди CLASS 0-B");
    st.stage = "ep1";
    save();
    await showHint();
  },
  async ep1() {
    setEp(1);
    setGoal("▲ К расписанию — найди CLASS 0-B");
    while (st.stage === "ep1") await wait(400);
  },
  async ep2() {
    setEp(2);
    setGoal("▶ Западное крыло → дверь 0-B. Ключ — ◀ боковой проход");
    while (st.stage === "ep2") {
      if (st.room === "class0B") {
        setEp(3);
        st.stage = "ep3";
        save();
        setGoal("Осмотри тетради в классе 0-B (3 шт.)");
        toast("Эпизод 3: чужие тетради");
        break;
      }
      await wait(400);
    }
  },
  async ep3() {
    setEp(3);
    setGoal("Собери 3 тетради в классе 0-B");
    if (st.room !== "class0B" && st.doorOpen) {
      // ensure access
      ROOMS.door0B.exits.forward = "class0B";
    }
    while (st.stage === "ep3") await wait(400);
  },
  async ep4() {
    setEp(4);
    setGoal("Реши задание на доске в классе 0-B");
    while (st.stage === "ep4") await wait(400);
  },
  async ep5() {
    setEp(5);
    setGoal("Открой последнюю запись на доске");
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
    if (st.doorOpen) ROOMS.door0B.exits.forward = "class0B";
    let from = ORDER.indexOf(st.stage);
    if (from < 0) { st.stage = "intro"; from = 0; }
    renderRoom();
    ambientForRoom(st.room);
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
    toast("Ошибка. Прогресс сохранён — обнови страницу.");
  }
}

function restart() {
  st = {
    stage: "new", anim: st.anim, snd: st.snd, room: "hall",
    found0B: false, hasKey: false, doorOpen: false,
    notebooks: [], puzzleOk: false, missingSeen: false, items: []
  };
  save();
  location.reload();
}

function bindNav() {
  $("#nLeft").onclick = () => { const e = (ROOMS[st.room] || {}).exits; if (e && e.left) go(e.left, "left"); };
  $("#nForward").onclick = () => {
    const e = (ROOMS[st.room] || {}).exits;
    if (st.room === "door0B" && st.doorOpen) { go("class0B", "forward"); return; }
    if (e && e.forward) go(e.forward, "forward");
  };
  $("#nRight").onclick = () => { const e = (ROOMS[st.room] || {}).exits; if (e && e.right) go(e.right, "right"); };
  $("#nBack").onclick = () => {
    if (st.room === "class0B") { go("door0B", "back"); return; }
    const e = (ROOMS[st.room] || {}).exits; if (e && e.back) go(e.back, "back");
  };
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
    else { audio(); ambientForRoom(st.room); }
    save();
  };

  const res = ORDER.includes(st.stage) && st.stage !== "intro";
  $("#bStart").textContent = st.stage === "end" ? "Показать финал" : res ? "Продолжить" : "Начать";
  $("#bNew").hidden = st.stage === "new";
  $("#bStart").onclick = () => { $("#menu").hidden = true; play(); };
  $("#bNew").onclick = restart;
  $("#bAgain").onclick = restart;
  $("#bMenu").onclick = () => goMainMenu();
  $("#bNext").onclick = () => goNextChapter(23, "../chapter23/index.html", "ch22_progress", { notes: st.notes, rulesOk: st.rulesOk, archiveSeen: st.archiveSeen });

  addEventListener("keydown", e => {
    if ($("#menu") && !$("#menu").hidden) return;
    if (e.key === "ArrowLeft" || e.key === "a") $("#nLeft").click();
    if (e.key === "ArrowUp" || e.key === "w") $("#nForward").click();
    if (e.key === "ArrowRight" || e.key === "d") $("#nRight").click();
    if (e.key === "ArrowDown" || e.key === "s") $("#nBack").click();
  });
}
init();
