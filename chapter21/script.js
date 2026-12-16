"use strict";
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const KEY = "matya-ch21";
const ORDER = ["intro", "ep1", "ep2", "ep3", "ep4", "ep5"];
let st = {
  stage: "new", anim: true, snd: true,
  notes: [], rulesOk: false, archiveSeen: false,
  room: "corridor", facing: 0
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
let ac;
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
  g.gain.value = vol; g.gain.exponentialRampToValueAtTime(.0001, ac.currentTime + dur);
  o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + dur);
}
const click = () => tone(520, .06, "square", .05);
const ding = () => { tone(880, .2); setTimeout(() => tone(1320, .35), 90); };
const warn = () => { tone(180, .25, "sawtooth", .08); setTimeout(() => tone(140, .3, "sawtooth", .07), 120); };
const stepSnd = () => tone(90 + Math.random() * 40, .08, "triangle", .04);
const baldiStep = () => tone(70, .12, "sawtooth", .06);

/* Fade */
function fade(on) {
  $("#fade").classList.toggle("on", !!on);
  return wait(on ? 900 : 700);
}

/* Dialogue */
function say(who, text) {
  return new Promise(resolve => {
    const d = $("#dlg"), t = $("#txt");
    const md = $("#matyaDlg");
    d.hidden = false;
    d.className = who === "Матя" ? "matya" : who === "Балди" ? "baldi" : who === "Директор" ? "principal" : "";
    $("#who").textContent = who;
    $("#nx").style.visibility = "hidden";
    t.textContent = "";
    if (md) md.hidden = who !== "Матя";
    let i = 0;
    const tick = () => {
      if (i < text.length) {
        t.textContent += text[i++];
        tone(who === "Балди" ? 260 : who === "Директор" ? 160 : 340, .035, "triangle", .025);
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

/* Tutorial hint */
function showHint() {
  return new Promise(resolve => {
    const h = $("#hint");
    if (!h) return resolve();
    h.hidden = false;
    const ok = $("#hintOk");
    const done = () => {
      h.hidden = true;
      ok.removeEventListener("click", done);
      toast("Иди вперёд (▲) к стенду с расписанием");
      resolve();
    };
    ok.addEventListener("click", done);
  });
}

/* Goal / inv */
function setGoal(t) { $("#goal").textContent = t; }
function updateInv() {
  const inv = $("#inv");
  if (st.notes.length || st.stage === "ep2" || st.stage === "ep3" || st.stage === "ep4") {
    inv.hidden = false;
    $("#notesCount").textContent = st.notes.length + " / 3";
  } else inv.hidden = true;
}

/* Rooms map — simple graph */
const ROOMS = {
  corridor: {
    title: "Коридор",
    far: "SCHOOL SESSION: ACTIVE\nSTUDENT: MATYA",
    exits: { left: "lockers", forward: "stand", right: "classroom1", back: null },
    props: [
      { type: "locker", x: "12%", y: "42%", id: "lk1" },
      { type: "locker", x: "78%", y: "42%", id: "lk2" }
    ]
  },
  lockers: {
    title: "Шкафчики",
    far: "Ряды шкафчиков.\nПахнет мелом и старыми тетрадями.",
    exits: { left: null, forward: "classroom2", right: "corridor", back: "corridor" },
    props: [
      { type: "locker", x: "20%", y: "40%", id: "lkA" },
      { type: "locker", x: "40%", y: "40%", id: "lkB" },
      { type: "locker", x: "60%", y: "40%", id: "lkC" },
      { type: "note", x: "48%", y: "58%", id: "note1", note: "She was here before." }
    ]
  },
  stand: {
    title: "Информационный стенд",
    far: "TODAY'S STUDENT: MATYA\nCLASSROOM: UNKNOWN",
    exits: { left: "corridor", forward: "office", right: "classroom1", back: "corridor" },
    props: [
      { type: "stand", x: "38%", y: "38%", id: "schedule", label: "РАСПИСАНИЕ\n???" }
    ]
  },
  classroom1: {
    title: "Кабинет 1",
    far: "Пустой класс.\nДоска чистая… почти.",
    exits: { left: "corridor", forward: null, right: null, back: "corridor" },
    props: [
      { type: "board", x: "35%", y: "28%", id: "bd1" },
      { type: "desk", x: "25%", y: "55%", id: "d1" },
      { type: "desk", x: "55%", y: "55%", id: "d2" },
      { type: "note", x: "58%", y: "48%", id: "note2", note: "The school remembers." }
    ]
  },
  classroom2: {
    title: "Кабинет 2",
    far: "Ещё один пустой кабинет.\nТетради разбросаны.",
    exits: { left: null, forward: null, right: "lockers", back: "lockers" },
    props: [
      { type: "board", x: "32%", y: "26%", id: "bd2" },
      { type: "desk", x: "40%", y: "52%", id: "d3" },
      { type: "note", x: "42%", y: "42%", id: "note3", note: "Don't trust the schedule." }
    ]
  },
  office: {
    title: "Кабинет директора",
    far: "PRINCIPAL'S OFFICE\nПравила на стене.",
    exits: { left: null, forward: null, right: null, back: "stand" },
    props: [
      { type: "board", x: "30%", y: "24%", id: "rulesBoard" },
      { type: "desk", x: "45%", y: "50%", id: "pdesk" }
    ]
  },
  archive: {
    title: "Архив учеников",
    far: "STUDENT ARCHIVE\nТерминал мерцает.",
    exits: { left: null, forward: null, right: null, back: "office" },
    props: [
      { type: "comp", x: "38%", y: "40%", id: "archivePC", label: "ARCHIVE\nTERMINAL" }
    ]
  },
  hide: {
    title: "Укрытие",
    far: "Тихий угол за шкафчиками.",
    exits: { left: null, forward: null, right: null, back: "lockers" },
    props: []
  }
};

/* Render room */
function renderRoom() {
  const r = ROOMS[st.room] || ROOMS.corridor;
  const far = $(".far");
  far.innerHTML = `<div class="status-text">${(r.far || r.title).replace(/\n/g, "<br>")}</div>`;
  const props = $("#props");
  const hot = $("#hotspots");
  const chars = $("#characters");
  props.innerHTML = ""; hot.innerHTML = ""; chars.innerHTML = "";

  (r.props || []).forEach(p => {
    const el = document.createElement("div");
    el.className = "prop hot " + p.type;
    el.style.left = p.x; el.style.top = p.y;
    el.dataset.id = p.id;
    if (p.type === "stand" && p.label) el.innerHTML = p.label.replace(/\n/g, "<br>");
    if (p.type === "comp" && p.label) el.innerHTML = p.label.replace(/\n/g, "<br>");
    if (p.type === "note") {
      if (st.notes.includes(p.note)) el.classList.add("done");
    }
    // highlight important targets
    if (st.stage === "ep1" && (p.id === "schedule" || p.type === "stand")) el.classList.add("pulse");
    if (st.stage === "ep2" && p.type === "note" && !st.notes.includes(p.note)) el.classList.add("pulse");
    if (st.stage === "ep3" && st.room === "office" && p.id === "rulesBoard") el.classList.add("pulse");
    if (st.stage === "ep5" && p.id === "archivePC") el.classList.add("pulse");
    el.onclick = () => onInteract(p);
    props.appendChild(el);
  });

  // exits as visible doors when applicable
  const exits = r.exits || {};
  if (exits.forward && (st.stage === "ep1" || st.stage === "ep2" || st.stage === "ep3" || st.stage === "ep4" || st.stage === "ep5")) {
    const d = document.createElement("div");
    d.className = "prop hot door";
    d.style.left = "44%"; d.style.top = "32%";
    d.dataset.id = "doorF";
    d.onclick = () => go(exits.forward, "forward");
    props.appendChild(d);
  }

  updateNav();
  updateInv();
}

function updateNav() {
  const r = ROOMS[st.room] || {};
  const e = r.exits || {};
  $("#nLeft").disabled = !e.left;
  $("#nForward").disabled = !e.forward;
  $("#nRight").disabled = !e.right;
  $("#nBack").disabled = !e.back;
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
    if (mp) {
      mp.classList.remove("walking", "dir-left", "dir-right", "dir-forward", "dir-back");
    }
    go.busy = false;
  }, 520);
}

/* Interactions */
async function onInteract(p) {
  click();
  if (p.type === "note" && p.note) {
    if (st.notes.includes(p.note)) {
      toast("Эта записка уже собрана.");
      return;
    }
    st.notes.push(p.note);
    save();
    updateInv();
    await say("Матя", "Записка: «" + p.note + "»");
    if (p.note === "HE DOESN'T KNOW EVERYTHING.") {
      toast("Секретная записка!");
      ding();
      renderRoom();
      // chase starts via ep4 loop
      return;
    }
    toast("Записка собрана (" + st.notes.length + "/3)");
    ding();
    renderRoom();
    if (st.notes.length >= 3 && st.stage === "ep2") {
      await wait(400);
      await say("Матя", "Три записки… «Она была здесь раньше. Школа помнит. Не доверяй расписанию.»");
      setGoal("Найти директора — узнать новые правила");
      st.stage = "ep3";
      save();
      toast("Эпизод 2 завершён");
    }
    return;
  }
  if (p.id === "schedule" || p.type === "stand") {
    showPanel(`
      <button class="close-x" id="px">×</button>
      <h3>РАСПИСАНИЕ</h3>
      <p>TODAY'S STUDENT: <b>MATYA</b></p>
      <p>CLASSROOM: <b style="color:#ff5252">UNKNOWN</b></p>
      <p style="margin-top:12px;color:#81c784">Предыдущая сессия: INTERRUPTED</p>
      <p style="margin-top:10px">Нет кабинета. Расписание сломано… или скрыто.</p>
    `);
    if (st.stage === "ep1") {
      setTimeout(async () => {
        closePanel();
        await say("Матя", "Кабинет неизвестен? Школа сама решает, куда меня отправить?");
        setGoal("Собери 3 записки: шкафчики ◀ и кабинеты ▶");
        st.stage = "ep2";
        save();
        toast("Ищи светящиеся записки 📝 в комнатах");
        updateInv();
      }, 1200);
    }
    return;
  }
  if (p.id === "rulesBoard" || (p.type === "board" && st.room === "office")) {
    if (st.stage === "ep3" || st.rulesOk) openRules();
    else toast("Сначала найдите директора.");
    return;
  }
  if (p.id === "archivePC") {
    if (st.stage === "ep5") openArchive();
    else toast("Терминал пока недоступен.");
    return;
  }
  if (p.type === "board") {
    showPanel(`
      <button class="close-x" id="px">×</button>
      <h3>ДОСКА</h3>
      <p style="color:#c8e6c9">На доске мелом:</p>
      <p style="margin-top:10px;font-size:1.1em">«Она вернётся.»</p>
      <p style="margin-top:8px;color:#81c784">Подпись отсутствует.</p>
    `);
    return;
  }
  if (p.type === "locker") {
    toast(Math.random() > .5 ? "Пустой шкафчик." : "Старые тетради и запах пыли.");
    return;
  }
  if (p.type === "desk") {
    toast("Пыльная парта. Ничего полезного.");
    return;
  }
}

function showPanel(html) {
  $("#panelContent").innerHTML = html;
  $("#overlay").hidden = false;
  const px = $("#px");
  if (px) px.onclick = closePanel;
  $("#overlay").onclick = e => { if (e.target.id === "overlay") closePanel(); };
}
function closePanel() { $("#overlay").hidden = true; }

/* Rules mini-game */
const RULES = [
  { id: 0, text: "Не бегать по коридорам.", correct: true },
  { id: 1, text: "Не входить в закрытые кабинеты.", correct: true },
  { id: 2, text: "Не трогать школьные тетради.", correct: false },
  { id: 3, text: "Не разговаривать с Балди после звонка.", correct: false },
  { id: 4, text: "Всегда следовать расписанию.", correct: true }
];
let selectedRules = new Set();

function openRules() {
  selectedRules = new Set();
  let html = `<button class="close-x" id="px">×</button><h3>НОВЫЕ ПРАВИЛА</h3>
    <p style="margin-bottom:10px;color:#ffe14d">Выбери 3 правильных правила</p>`;
  RULES.forEach(r => {
    html += `<div class="rule-item" data-id="${r.id}"><div class="rule-check"></div><div>${r.text}</div></div>`;
  });
  html += `<button class="act" id="checkRules" style="margin-top:14px;width:100%">Проверить</button>
    <p class="hint" id="ruleHint" style="margin-top:8px;font-size:10px;color:#81c784"></p>`;
  showPanel(html);
  $$(".rule-item").forEach(el => {
    el.onclick = () => {
      const id = +el.dataset.id;
      if (selectedRules.has(id)) { selectedRules.delete(id); el.classList.remove("selected"); }
      else if (selectedRules.size < 3) { selectedRules.add(id); el.classList.add("selected"); }
      else toast("Можно выбрать только 3 правила.");
    };
  });
  $("#checkRules").onclick = checkRules;
}

async function checkRules() {
  if (selectedRules.size !== 3) {
    $("#ruleHint").textContent = "Нужно выбрать ровно 3 правила.";
    buzzSoft();
    return;
  }
  const correctIds = RULES.filter(r => r.correct).map(r => r.id);
  const ok = correctIds.every(id => selectedRules.has(id)) && selectedRules.size === 3;
  $$(".rule-item").forEach(el => {
    const id = +el.dataset.id;
    if (correctIds.includes(id)) el.classList.add("correct");
    if (selectedRules.has(id) && !correctIds.includes(id)) el.classList.add("wrong");
  });
  if (ok) {
    ding();
    $("#ruleHint").textContent = "Верно! Правила приняты школой.";
    st.rulesOk = true;
    save();
    await wait(1400);
    closePanel();
    await say("Директор", "Хм. Ты внимательна. Правила изменены. Не нарушай их… или столкнёшься с последствиями.");
    await say("Матя", "Поняла. Но почему расписание показывает UNKNOWN?");
    await say("Директор", "Школа сама решает. Иди.");
    setGoal("Найти скрытую записку. Балди не должен знать.");
    st.stage = "ep4";
    save();
    toast("Эпизод 3 завершён");
    // place secret note once
    const hasSecret = ROOMS.classroom1.props.some(x => x.id === "noteSecret");
    if (!hasSecret) {
      ROOMS.classroom1.props.push({ type: "note", x: "30%", y: "48%", id: "noteSecret", note: "HE DOESN'T KNOW EVERYTHING." });
    }
    if (st.room === "classroom1") renderRoom();
  } else {
    warn();
    $("#ruleHint").textContent = "Неверно. Подумай ещё раз. Можно попробовать снова.";
    selectedRules.clear();
    setTimeout(() => {
      $$(".rule-item").forEach(el => el.classList.remove("selected", "correct", "wrong"));
      $("#ruleHint").textContent = "";
    }, 1800);
  }
}
function buzzSoft() { tone(120, .2, "sawtooth", .06); }

/* Chase */
let chaseActive = false;
let chaseProgress = 0;
let chaseTimer = null;

async function startChase() {
  chaseActive = true;
  chaseProgress = 0;
  $("#chaseBar").hidden = false;
  setGoal("Убежать от Балди! Доберись до кабинета директора.");
  warn();
  await say("Балди", "Ой… Что это у тебя? Дай посмотреть!");
  renderBaldiNear();
  chaseTimer = setInterval(() => {
    if (!chaseActive) return;
    chaseProgress = Math.min(100, chaseProgress + 4 + Math.random() * 3);
    $("#chaseFill").style.width = chaseProgress + "%";
    baldiStep();
    if (chaseProgress >= 100) {
      clearInterval(chaseTimer);
      caughtByBaldi();
    }
  }, 700);
}

function renderBaldiNear() {
  const chars = $("#characters");
  chars.innerHTML = "";
  const b = document.createElement("div");
  b.className = "char char-baldi";
  b.style.left = "55%"; b.style.top = "35%";
  b.style.transform = "scale(0.85)";
  const ruler = document.createElement("div");
  ruler.className = "ruler";
  b.appendChild(ruler);
  chars.appendChild(b);
}

async function caughtByBaldi() {
  chaseActive = false;
  clearInterval(chaseTimer);
  $("#chaseBar").hidden = true;
  $("#characters").innerHTML = "";
  await fade(true);
  await say("Балди", "Попалась! Но… ладно. В этот раз отпущу. Не показывай мне больше странных записок!");
  chaseProgress = 0;
  $("#chaseFill").style.width = "0%";
  st.room = "corridor";
  await fade(false);
  renderRoom();
  toast("Ты избежала худшего. Доберись до кабинета директора!");
  // allow one more chase attempt after short pause
  setTimeout(() => {
    if (st.stage === "ep4" && !st.archiveSeen && !chaseActive) startChase();
  }, 3000);
}

function stopChaseSuccess() {
  if (!chaseActive) return;
  chaseActive = false;
  clearInterval(chaseTimer);
  $("#chaseBar").hidden = true;
  $("#characters").innerHTML = "";
  ding();
}

/* Archive */
async function openArchive() {
  showPanel(`
    <button class="close-x" id="px">×</button>
    <h3>STUDENT ARCHIVE</h3>
    <p>STUDENT 001 — UNKNOWN</p>
    <p>STUDENT 002 — UNKNOWN</p>
    <p style="color:#ffe14d">STUDENT 003 — MATYA</p>
    <p>STATUS: <b style="color:#4caf50">ACTIVE</b></p>
    <button class="act" id="openCard" style="margin-top:14px;width:100%">Открыть карточку 003</button>
  `);
  $("#openCard").onclick = async () => {
    closePanel();
    await say("Система", "YOU WERE NOT SUPPOSED TO FIND THIS.");
    warn();
    await wait(600);
    await say("Матя", "Что…?");
    // Baldi appears
    const chars = $("#characters");
    chars.innerHTML = "";
    const b = document.createElement("div");
    b.className = "char char-baldi";
    b.style.left = "42%"; b.style.top = "30%";
    b.style.transform = "scale(1.1)";
    const ruler = document.createElement("div");
    ruler.className = "ruler";
    b.appendChild(ruler);
    chars.appendChild(b);
    baldiStep();
    await wait(800);
    await say("Балди", "Well… that's strange.");
    await fade(true);
    await wait(1000);
    const far = $(".far");
    far.innerHTML = `<div class="status-text" style="font-size:14px;color:#ff8a80">THE SCHOOL KNOWS YOU.</div>`;
    await fade(false);
    await wait(1800);
    st.stage = "end";
    st.archiveSeen = true;
    save();
    showEnd();
  };
}

/* Stages */
const STAGES = {
  async intro() {
    await fade(true);
    st.room = "corridor";
    renderRoom();
    $("#session").innerHTML = "SCHOOL SESSION: ACTIVE<br>STUDENT: MATYA<br>PREVIOUS SESSION: INTERRUPTED";
    await fade(false);
    await wait(400);
    await say("Матя", "Снова коридор… Но он будто чуть другой.");
    // Baldi appears
    const chars = $("#characters");
    const b = document.createElement("div");
    b.className = "char char-baldi";
    b.style.left = "48%"; b.style.top = "32%";
    const ruler = document.createElement("div");
    ruler.className = "ruler";
    b.appendChild(ruler);
    chars.appendChild(b);
    await say("Балди", "Oh, hi! You're back! Ready for another day of learning?");
    await say("Матя", "Балди? Ты… не помнишь, что было?");
    await say("Балди", "Помню только, что сегодня отличный день для математики! Иди, найди расписание.");
    chars.innerHTML = "";
    setGoal("▲ Вперёд → информационный стенд с расписанием");
    st.stage = "ep1";
    save();
    // clear tutorial
    await showHint();
  },
  async ep1() {
    setGoal("▲ Вперёд → стенд с расписанием. Нажми на него.");
    // pulse forward button
    const nf = $("#nForward");
    if (nf) {
      nf.style.boxShadow = "0 0 0 3px #ffe14d, 0 4px 0 #26752f";
      setTimeout(() => { nf.style.boxShadow = ""; }, 4000);
    }
    while (st.stage === "ep1") await wait(500);
  },
  async ep2() {
    setGoal("Собери 3 записки: ◀ шкафчики, ▶ кабинеты — жми на 📝");
    updateInv();
    while (st.stage === "ep2") await wait(500);
  },
  async ep3() {
    setGoal("Иди к стенду ▲, затем в кабинет директора — выбери 3 правила");
    // place principal when entering office
    const origGo = go;
    // inject principal on office enter via render
    const checkPrincipal = async () => {
      if (st.room === "office" && st.stage === "ep3" && !st.rulesOk) {
        const chars = $("#characters");
        if (!chars.querySelector(".char-principal")) {
          const p = document.createElement("div");
          p.className = "char char-principal";
          p.style.left = "50%"; p.style.top = "28%";
          const al = document.createElement("div"); al.className = "long-arm l";
          const ar = document.createElement("div"); ar.className = "long-arm r";
          p.appendChild(al); p.appendChild(ar);
          chars.appendChild(p);
          await say("Директор", "Стоп. Новые правила. Изучи стенд. Выбери три верных.");
        }
      }
    };
    // poll
    while (st.stage === "ep3") {
      await checkPrincipal();
      await wait(600);
    }
  },
  async ep4() {
    setGoal("Найти скрытую записку в кабинетах. Балди не должен её увидеть.");
    let chaseStarted = false;
    while (st.stage === "ep4") {
      if (st.notes.includes("HE DOESN'T KNOW EVERYTHING.") && !chaseStarted && !st.archiveSeen) {
        chaseStarted = true;
        await startChase();
      }
      if (st.notes.includes("HE DOESN'T KNOW EVERYTHING.") && st.room === "office") {
        if (chaseActive) stopChaseSuccess();
        await say("Матя", "Фух… Здесь безопасно. Записка говорит, что он знает не всё.");
        await say("Матя", "Нужно найти архив.");
        ROOMS.office.exits.forward = "archive";
        setGoal("Войти в архив учеников");
        st.stage = "ep5";
        save();
        renderRoom();
        toast("Архив открыт");
        break;
      }
      await wait(350);
    }
  },
  async ep5() {
    setGoal("Открыть архив учеников");
    while (st.stage === "ep5") await wait(500);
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
    // restore unlocks from save
    if (st.rulesOk || st.stage === "ep4" || st.stage === "ep5") {
      const hasSecret = ROOMS.classroom1.props.some(x => x.id === "noteSecret");
      if (!hasSecret) {
        ROOMS.classroom1.props.push({ type: "note", x: "30%", y: "48%", id: "noteSecret", note: "HE DOESN'T KNOW EVERYTHING." });
      }
    }
    if (st.stage === "ep5" || st.archiveSeen) {
      ROOMS.office.exits.forward = "archive";
    }
    let from = ORDER.indexOf(st.stage);
    if (from < 0) { st.stage = "intro"; from = 0; }
    renderRoom();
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
    toast("Ошибка. Обнови страницу — прогресс сохранён.");
  }
}

function restart() {
  st = { stage: "new", anim: st.anim, snd: st.snd, notes: [], rulesOk: false, archiveSeen: false, room: "corridor", facing: 0 };
  save();
  location.reload();
}

/* Nav buttons */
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
  $("#oSnd").onchange = e => { st.snd = e.target.checked; audio(); save(); };

  const res = ORDER.includes(st.stage) && st.stage !== "intro";
  $("#bStart").textContent = st.stage === "end" ? "Показать финал" : res ? "Продолжить" : "Начать";
  $("#bNew").hidden = st.stage === "new";
  $("#bStart").onclick = () => { $("#menu").hidden = true; play(); };
  $("#bNew").onclick = restart;
  $("#bAgain").onclick = restart;
  $("#bMenu").onclick = () => goMainMenu();
  $("#bNext").onclick = () => goNextChapter(22, "../chapter22/index.html", "ch21_progress", { notes: st.notes, rulesOk: st.rulesOk, archiveSeen: st.archiveSeen });

  // touch / keyboard support
  addEventListener("keydown", e => {
    if ($("#menu") && !$("#menu").hidden) return;
    if (e.key === "ArrowLeft" || e.key === "a") $("#nLeft").click();
    if (e.key === "ArrowUp" || e.key === "w") $("#nForward").click();
    if (e.key === "ArrowRight" || e.key === "d") $("#nRight").click();
    if (e.key === "ArrowDown" || e.key === "s") $("#nBack").click();
  });
}
init();
