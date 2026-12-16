"use strict";
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const KEY = "matya-ch30";
const ORDER = ["ep1", "ep2", "ep3", "ep4", "ep5", "ep6"];
let st = {
  stage: "new", anim: true, snd: true,
  cmds: [], mapFrags: [], stabs: [], coreSteps: [],
  metHeroes: false, photoDone: false, farewells: []
};
try { st = { ...st, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { /* */ }
if (!ORDER.includes(st.stage) && !["new", "end", "ep1"].includes(st.stage)) st.stage = "ep1";
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* */ } };
const wait = ms => new Promise(r => setTimeout(r, document.body.classList.contains("no-anim") ? Math.min(ms, 180) : ms));
function toast(t) {
  const e = $("#toast"); e.textContent = t; e.classList.add("show");
  setTimeout(() => e.classList.remove("show"), 2800);
}

/* Audio */
let ac, ambNodes = [];
function audio() {
  if (!st.snd) return;
  try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === "suspended") ac.resume(); } catch { ac = null; }
}
function tone(f, dur = .12, type = "square", vol = .07) {
  if (!ac || !st.snd) return;
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.value = f; g.gain.value = vol;
  g.gain.exponentialRampToValueAtTime(.0001, ac.currentTime + dur);
  o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + dur);
}
function noiseBurst(dur = .12, vol = .03, freq = 800) {
  if (!ac || !st.snd) return;
  const n = ac.createBufferSource(), buf = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (d.length * .3));
  n.buffer = buf;
  const f = ac.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = freq;
  const g = ac.createGain(); g.gain.value = vol;
  g.gain.exponentialRampToValueAtTime(.0001, ac.currentTime + dur);
  n.connect(f).connect(g).connect(ac.destination); n.start();
}
function stopAmbient() { ambNodes.forEach(n => { try { n.stop(); } catch { /* */ } }); ambNodes = []; }
function startAmbient(mood) {
  if (!ac || !st.snd) return; stopAmbient();
  const o1 = ac.createOscillator(), g1 = ac.createGain();
  o1.type = "sine"; o1.frequency.value = mood === "epic" ? 52 : mood === "soft" ? 70 : 58;
  g1.gain.value = mood === "epic" ? .015 : .01;
  o1.connect(g1).connect(ac.destination); o1.start(); ambNodes.push(o1);
  const o2 = ac.createOscillator(), g2 = ac.createGain();
  o2.type = "triangle"; o2.frequency.value = mood === "epic" ? 104 : 116;
  g2.gain.value = .006; o2.connect(g2).connect(ac.destination); o2.start(); ambNodes.push(o2);
}
const click = () => { tone(520, .05, "square", .04); };
const ding = () => { tone(880, .18); setTimeout(() => tone(1320, .3), 80); };
const warn = () => { tone(160, .2, "sawtooth", .06); noiseBurst(.2, .03, 200); };
const stepSnd = () => { if (Math.random() > .4) return; tone(80 + Math.random() * 30, .05, "triangle", .025); };
const termBeep = () => tone(600, .04, "square", .03);
const success = () => { ding(); tone(660, .15); setTimeout(() => tone(880, .2), 100); };

function fade(on) { $("#fade").classList.toggle("on", !!on); return wait(on ? 800 : 600); }
function setGoal(t) { $("#goal").textContent = t; }
function setEp(n) { $("#epLabel").textContent = "Эпизод " + n + "/6"; }
function updateInv() {
  const parts = [];
  if (st.mapFrags.length) parts.push("карта " + st.mapFrags.length + "/3");
  if (st.stabs.length) parts.push("стаб. " + st.stabs.length + "/5");
  const inv = $("#inv");
  if (parts.length) { inv.hidden = false; $("#invItems").textContent = parts.join(" · "); }
  else inv.hidden = true;
}

/* Dialogue */
let moveLocked = false;
function say(who, text) {
  return new Promise(resolve => {
    moveLocked = true;
    const d = $("#dlg"), t = $("#txt");
    d.hidden = false;
    d.className = who === "Матя" ? "matya" : "";
    $("#who").textContent = who;
    $("#nx").style.visibility = "hidden";
    t.textContent = "";
    let i = 0;
    const tick = () => {
      if (i < text.length) {
        t.textContent += text[i++];
        tone(who === "Матя" ? 340 : 280, .03, "triangle", .02);
        setTimeout(tick, 20 + Math.random() * 14);
      } else {
        $("#nx").style.visibility = "visible";
        const done = () => { d.removeEventListener("click", done); d.hidden = true; moveLocked = false; resolve(); };
        d.addEventListener("click", done);
      }
    };
    tick();
  });
}

/* ============ FREE MOVEMENT ============ */
const MAP_W = 2400, MAP_H = 1800;
const pl = { x: 1200, y: 900, speed: 3.2 };
const keys = {};
let joy = { active: false, dx: 0, dy: 0 };
let nearObj = null;
const walls = [];
const interactives = [];

function addWall(x, y, w, h) {
  walls.push({ x, y, w, h });
  const el = document.createElement("div");
  el.className = "wall";
  el.style.left = x + "px"; el.style.top = y + "px";
  el.style.width = w + "px"; el.style.height = h + "px";
  $("#map").appendChild(el);
}

function collides(nx, ny) {
  const pw = 28, ph = 20, px = nx - pw / 2, py = ny - ph / 2;
  for (const w of walls) {
    if (px < w.x + w.w && px + pw > w.x && py < w.y + w.h && py + ph > w.y) return true;
  }
  if (nx < 20 || nx > MAP_W - 20 || ny < 20 || ny > MAP_H - 20) return true;
  return false;
}

function updateCamera() {
  const vw = innerWidth, vh = innerHeight;
  let cx = pl.x - vw / 2, cy = pl.y - vh / 2;
  cx = Math.max(0, Math.min(MAP_W - vw, cx));
  cy = Math.max(0, Math.min(MAP_H - vh, cy));
  $("#world").style.transform = `translate(${-cx}px,${-cy}px)`;
}

function setPlayerPos() {
  const p = $("#player");
  p.style.left = pl.x + "px";
  p.style.top = pl.y + "px";
  updateCamera();
  checkNear();
}

function checkNear() {
  nearObj = null;
  let best = 70;
  for (const o of interactives) {
    if (o.done) continue;
    const d = Math.hypot(o.x - pl.x, o.y - pl.y);
    if (d < best) { best = d; nearObj = o; }
  }
  $$(".interact").forEach(el => el.classList.toggle("near", nearObj && el.dataset.id === nearObj.id));
  $("#prompt").hidden = !nearObj || moveLocked;
}

function gameLoop() {
  if (!moveLocked && $("#gameWrap") && !$("#gameWrap").hidden) {
    let dx = 0, dy = 0;
    if (keys.w || keys.ArrowUp) dy -= 1;
    if (keys.s || keys.ArrowDown) dy += 1;
    if (keys.a || keys.ArrowLeft) dx -= 1;
    if (keys.d || keys.ArrowRight) dx += 1;
    if (joy.active) { dx += joy.dx; dy += joy.dy; }
    const len = Math.hypot(dx, dy);
    const p = $("#player");
    if (len > 0.1) {
      dx /= len; dy /= len;
      const nx = pl.x + dx * pl.speed, ny = pl.y + dy * pl.speed;
      if (!collides(nx, pl.y)) pl.x = nx;
      if (!collides(pl.x, ny)) pl.y = ny;
      p.classList.add("walk");
      p.classList.toggle("face-left", dx < -0.1);
      stepSnd();
      setPlayerPos();
    } else {
      p.classList.remove("walk");
    }
  }
  requestAnimationFrame(gameLoop);
}

/* Build mixed dimension map */
function buildMap() {
  const map = $("#map");
  map.innerHTML = "";
  $("#entities").innerHTML = "";
  walls.length = 0;
  interactives.length = 0;

  const zones = [
    { cls: "zone-bb", x: 80, y: 80, w: 700, h: 520, label: "Bikini Bottom" },
    { cls: "zone-fut", x: 900, y: 60, w: 650, h: 480, label: "Future Lab" },
    { cls: "zone-troll", x: 1680, y: 100, w: 600, h: 500, label: "Troll Forest" },
    { cls: "zone-wander", x: 100, y: 700, w: 680, h: 520, label: "Wander Galaxy" },
    { cls: "zone-smile", x: 900, y: 650, w: 620, h: 480, label: "Smiling City" },
    { cls: "zone-core", x: 1650, y: 700, w: 650, h: 550, label: "Core Platform" }
  ];
  zones.forEach(z => {
    const el = document.createElement("div");
    el.className = "zone " + z.cls;
    el.style.left = z.x + "px"; el.style.top = z.y + "px";
    el.style.width = z.w + "px"; el.style.height = z.h + "px";
    el.innerHTML = `<span class="zone-label">${z.label}</span>`;
    map.appendChild(el);
  });

  // outer / zone walls (simple borders as collision strips)
  addWall(0, 0, MAP_W, 30); addWall(0, MAP_H - 30, MAP_W, 30);
  addWall(0, 0, 30, MAP_H); addWall(MAP_W - 30, 0, 30, MAP_H);
  // separators
  addWall(780, 80, 30, 520); addWall(1550, 80, 30, 500);
  addWall(80, 620, 700, 30); addWall(900, 560, 620, 30);

  // decor emojis as flavor (zones already colored)
  const decors = [
    [200, 200, "🍍"], [400, 350, "🌊"], [1100, 200, "🔬"], [1300, 350, "🤖"],
    [1850, 250, "🌸"], [2000, 400, "🎵"], [300, 900, "⭐"], [500, 1000, "🪐"],
    [1100, 850, "📁"], [1200, 950, "😊"], [1900, 900, "⚡"], [2000, 1050, "🔮"]
  ];
  decors.forEach(([x, y, e]) => {
    const d = document.createElement("div");
    d.className = "decor"; d.style.left = x + "px"; d.style.top = y + "px"; d.textContent = e;
    map.appendChild(d);
  });

  // Interactive: map fragments (ep2)
  if (st.stage === "ep2" || (st.mapFrags.length < 3 && st.stage !== "ep1")) {
    const frags = [
      { id: "frag1", x: 350, y: 300, emoji: "🧩" },
      { id: "frag2", x: 1200, y: 280, emoji: "🧩" },
      { id: "frag3", x: 500, y: 950, emoji: "🧩" }
    ];
    frags.forEach(f => {
      if (st.mapFrags.includes(f.id)) return;
      addInteractive(f.id, f.x, f.y, "frag", f.emoji, () => collectFrag(f.id));
    });
  }

  // Central platform marker
  const plat = document.createElement("div");
  plat.className = "platform";
  plat.style.left = "1750px"; plat.style.top = "850px";
  plat.style.width = "400px"; plat.style.height = "280px";
  map.appendChild(plat);

  // Stabilizers (ep4)
  if (st.stage === "ep4" || st.stage === "ep5") {
    const stabs = [
      { id: "s1", x: 300, y: 400, name: "WATER", helper: "Губка Боб & Патрик" },
      { id: "s2", x: 1150, y: 320, name: "TECH", helper: "Уилбур" },
      { id: "s3", x: 1900, y: 350, name: "MUSIC", helper: "Поппи & Бранч" },
      { id: "s4", x: 400, y: 1000, name: "SPACE", helper: "Wander & Sylvia" },
      { id: "s5", x: 1150, y: 900, name: "COMMS", helper: "Pim & Charlie" }
    ];
    stabs.forEach(s => {
      const on = st.stabs.includes(s.id);
      addInteractive(s.id, s.x, s.y, "stab " + (on ? "on" : "off"), on ? "ON" : s.name, () => openStab(s), on);
    });
  }

  // Core switch (ep5)
  if (st.stage === "ep5") {
    addInteractive("core", 1950, 1000, "stab off", "CORE", () => openCore());
  }

  // Heroes for ep3 / ep6
  if (st.stage === "ep3" || st.stage === "ep6" || st.metHeroes) {
    spawnHeroes(st.stage === "ep6");
  }

  // Photo spot ep6
  if (st.stage === "ep6" && !st.photoDone) {
    addInteractive("photo", 1950, 980, "frag", "📷", () => startPhoto());
  }

  // Exit door ep6 end
  if (st.stage === "ep6" && st.photoDone) {
    addInteractive("exitDoor", 2200, 1600, "stab on", "→", () => finishChapter());
  }

  setPlayerPos();
  updateInv();
}

function addInteractive(id, x, y, cls, label, onUse, done) {
  const el = document.createElement("div");
  el.className = "interact " + cls + (done ? "" : " pulse");
  el.style.left = x + "px"; el.style.top = y + "px";
  el.dataset.id = id;
  el.textContent = label;
  el.onclick = () => { if (!moveLocked) onUse(); };
  $("#entities").appendChild(el);
  interactives.push({ id, x, y, onUse, done: !!done, el });
}

const HEROES = [
  { id: "bob", cls: "npc-bob", name: "Губка Боб", x: 1820, y: 920 },
  { id: "pat", cls: "npc-pat", name: "Патрик", x: 1880, y: 940 },
  { id: "wilbur", cls: "npc-wilbur", name: "Уилбур", x: 1940, y: 910 },
  { id: "poppy", cls: "npc-poppy", name: "Поппи", x: 2000, y: 930 },
  { id: "branch", cls: "npc-branch", name: "Бранч", x: 2060, y: 950 },
  { id: "wander", cls: "npc-wander", name: "Wander", x: 1840, y: 1020 },
  { id: "sylvia", cls: "npc-sylvia", name: "Sylvia", x: 1910, y: 1040 },
  { id: "pim", cls: "npc-pim", name: "Pim", x: 1980, y: 1020 },
  { id: "charlie", cls: "npc-charlie", name: "Charlie", x: 2050, y: 1040 }
];

function spawnHeroes(farewell) {
  HEROES.forEach(h => {
    const el = document.createElement("div");
    el.className = "npc " + h.cls + " idle";
    el.style.left = h.x + "px"; el.style.top = h.y + "px";
    el.innerHTML = `<span class="npc-label">${h.name}</span>`;
    el.onclick = () => talkHero(h, farewell);
    $("#entities").appendChild(el);
    if (farewell && !st.farewells.includes(h.id)) {
      interactives.push({ id: "hero_" + h.id, x: h.x, y: h.y, onUse: () => talkHero(h, true), done: false, el });
    }
  });
}

/* ============ EP1 TERMINAL ============ */
const TERM_CMDS = {
  help: () => "Available: help, status, worlds, scan, connect",
  status: () => "NETWORK STATUS: UNSTABLE\nCOLLAPSE DETECTED\nCONNECTED WORLDS: 5",
  worlds: () => "1. Bikini Bottom\n2. Future (Wilbur)\n3. Troll Kingdom\n4. Wander Galaxy\n5. Smiling Friends City",
  scan: () => { st.cmds.push("scan"); save(); return "SCAN COMPLETE\nDamage: CRITICAL\nMultiple dimensional collisions"; },
  connect: () => { st.cmds.push("connect"); save(); return "CONNECTION CHECK\nAll 5 links: DEGRADING\nStabilizers: OFFLINE"; }
};

function termPrint(s) {
  const out = $("#termOut");
  out.textContent += s + "\n";
  out.scrollTop = out.scrollHeight;
  termBeep();
}

async function runTerminal() {
  $("#terminal").hidden = false;
  $("#termOut").textContent = "";
  $("#termIn").value = "";
  const boot = [
    "DIMENSIONAL NETWORK",
    "SYSTEM INITIALIZATION...",
    "",
    "CONNECTED WORLDS: 5",
    "NETWORK STATUS: UNSTABLE",
    "COLLAPSE DETECTED",
    "",
    "UNKNOWN USER DETECTED",
    "USER: MATYA",
    "",
    "OBSERVER: ONLINE",
    "",
    "Type 'help' for commands."
  ];
  for (const line of boot) { termPrint(line); await wait(180); }
  $("#termIn").focus();

  return new Promise(resolve => {
    const onKey = async e => {
      if (e.key !== "Enter") return;
      const cmd = $("#termIn").value.trim().toLowerCase();
      $("#termIn").value = "";
      termPrint("> " + cmd);
      if (TERM_CMDS[cmd]) termPrint(TERM_CMDS[cmd]());
      else termPrint("Unknown command. Type 'help'.");
      if (st.cmds.includes("scan") && st.cmds.includes("connect")) {
        $("#termIn").removeEventListener("keydown", onKey);
        await wait(400);
        termPrint("");
        termPrint("WARNING!");
        termPrint("MULTIPLE DIMENSIONAL COLLISIONS DETECTED.");
        termPrint("FIVE WORLDS ARE MERGING.");
        termPrint("COLLAPSE IN PROGRESS.");
        await wait(1200);
        $("#terminal").hidden = true;
        await showSilhouette("Ты прошла через множество миров. Но знаешь ли ты, что произойдёт, если они встретятся?");
        await fade(true);
        await wait(500);
        await fade(false);
        resolve();
      }
    };
    $("#termIn").addEventListener("keydown", onKey);
  });
}

function showSilhouette(text) {
  return new Promise(resolve => {
    const s = $("#silhouette");
    s.hidden = false;
    $("#silText").textContent = text;
    const ok = $("#silOk");
    ok.hidden = false;
    warn();
    const done = () => { s.hidden = true; ok.hidden = true; ok.removeEventListener("click", done); resolve(); };
    ok.addEventListener("click", done);
  });
}

/* ============ EP2 MAP FRAGS ============ */
async function collectFrag(id) {
  if (st.mapFrags.includes(id)) return;
  st.mapFrags.push(id);
  save();
  success();
  toast("Фрагмент карты " + st.mapFrags.length + "/3");
  const o = interactives.find(x => x.id === id);
  if (o) { o.done = true; o.el.remove(); }
  updateInv();
  if (st.mapFrags.length >= 3) {
    moveLocked = true;
    await say("Матя", "Карта восстановлена! Пять миров… и центральная платформа.");
    showPanel(`
      <h3>DIMENSIONAL MAP: RESTORED</h3>
      <p>CONNECTED WORLDS: 5</p>
      <p>STABILIZERS: 0/5</p>
      <p>CENTRAL PLATFORM: DETECTED</p>
      <button class="act" id="goPlat" style="width:100%;margin-top:12px">К платформе</button>
    `);
    $("#goPlat").onclick = async () => {
      closePanel();
      pl.x = 1900; pl.y = 980;
      setPlayerPos();
      st.stage = "ep3";
      setEp(3);
      setGoal("Подойди к друзьям на центральной платформе");
      save();
      buildMap();
      moveLocked = false;
      await runEp3();
    };
  }
}

function showPanel(html) {
  moveLocked = true;
  $("#panelContent").innerHTML = html;
  $("#overlay").hidden = false;
}
function closePanel() { $("#overlay").hidden = true; moveLocked = false; }

/* ============ EP3 HEROES ============ */
async function runEp3() {
  moveLocked = true;
  startAmbient("soft");
  await say("Губка Боб", "Матя?! Это правда ты! И… все остальные?!");
  await say("Патрик", "Я думал, мы только в Бикини Боттом дружим…");
  await say("Уилбур", "Технически это невозможно. Пять измерений в одной точке — коллапс.");
  await say("Поппи", "Музыкальная энергия здесь вся дрожит! Миры поют не в лад!");
  await say("Бранч", "Нам нужно что-то сделать. Быстро.");
  await say("Wander", "Друзья из разных миров! Это же самое лучшее приключение!");
  await say("Sylvia", "Мило. Но если коллапс продолжится — миров не останется.");
  await say("Pim", "Мы можем помочь! Правда, Charlie?");
  await say("Charlie", "…Ладно. Один раз. И только потому что Матя нормальная.");
  await say("Матя", "Если мы вместе — сможем стабилизировать измерение. Вы со мной?");
  await say("Губка Боб", "Конечно!");
  await say("Wander", "Вперёд!");
  st.metHeroes = true;
  st.stage = "ep4";
  setEp(4);
  setGoal("Активируй 5 стабилизаторов в разных зонах");
  save();
  buildMap();
  moveLocked = false;
  toast("Эпизод 4: Сердце измерения");
}

async function talkHero(h, farewell) {
  if (!farewell) {
    const lines = {
      bob: "Я готов чинить водные трубы хоть весь день!",
      pat: "А я… тоже! Наверное.",
      wilbur: "Технологический стабилизатор — моя стихия.",
      poppy: "Давай сыграем правильную мелодию!",
      branch: "Только без лишнего шума… ладно, с шумом тоже можно.",
      wander: "Звёзды ждут, когда мы их расставим!",
      sylvia: "Координаты. Не перепутай.",
      pim: "Связь между мирами — это же про дружбу!",
      charlie: "Просто скажи, куда жать."
    };
    await say(h.name, lines[h.id] || "…");
    return;
  }
  if (st.farewells.includes(h.id)) { await say(h.name, "Удачи ещё раз!"); return; }
  const bye = {
    bob: "Спасибо за первое приключение и за это. Ты наш герой, Матя!",
    pat: "Если снова пропадёт Новый год — мы знаем, кого звать.",
    wilbur: "Это было одно из самых странных и крутых путешествий в моей жизни.",
    poppy: "Спасибо, что спасла наш музыкальный мир. Мы споём о тебе!",
    branch: "…Ты неплохо справляешься. Для человека из другого мира.",
    wander: "Куда бы ты ни отправилась — впереди всегда найдётся что-нибудь удивительное!",
    sylvia: "Удачи, Матя. И постарайся не попадать в неприятности хотя бы пять минут.",
    pim: "Спасибо за помощь! Ты настоящий друг.",
    charlie: "Ок. Ты была хорошей напарницей. Не привыкай."
  };
  await say(h.name, bye[h.id] || "Пока!");
  st.farewells.push(h.id);
  save();
  if (st.farewells.length >= 9 && st.photoDone) {
    toast("Все попрощались. Иди к двери →");
    buildMap();
  }
}

/* ============ EP4 STABILIZERS ============ */
async function openStab(s) {
  if (st.stabs.includes(s.id)) { toast("Уже активирован."); return; }
  moveLocked = true;
  const helpers = {
    s1: async () => { await say("Губка Боб", "Трубы! Соедини водные каналы!"); await say("Патрик", "Я буду держать… что-нибудь."); },
    s2: async () => { await say("Уилбур", "Цепь разомкнута. Включи переключатели в правильном порядке."); },
    s3: async () => { await say("Поппи", "Сыграй мелодию по порядку нот!"); await say("Бранч", "Не фальшивь."); },
    s4: async () => { await say("Wander", "Расставь звёзды по местам!"); await say("Sylvia", "По координатам, не наугад."); },
    s5: async () => { await say("Pim", "Соедини узлы связи!"); await say("Charlie", "И побыстрее."); }
  };
  if (helpers[s.id]) await helpers[s.id]();

  if (s.id === "s1") await puzzlePipes(s.id);
  else if (s.id === "s2") await puzzleSwitches(s.id);
  else if (s.id === "s3") await puzzleNotes(s.id);
  else if (s.id === "s4") await puzzleStars(s.id);
  else if (s.id === "s5") await puzzleLinks(s.id);
}

function markStabDone(id) {
  st.stabs.push(id);
  save();
  updateInv();
  success();
  toast("Стабилизатор " + st.stabs.length + "/5");
  buildMap();
  if (st.stabs.length >= 5) {
    setTimeout(async () => {
      await say("Матя", "Все пять… Но ядро всё ещё заблокировано.");
      showPanel(`<h3>ALL CONNECTIONS RESTORED</h3><p>CORE STATUS: LOCKED</p><p>AUTHORIZATION REQUIRED</p><p>OBSERVER: ONLINE</p>
        <button class="act" id="toCore" style="width:100%;margin-top:10px">К ядру</button>`);
      $("#toCore").onclick = async () => {
        closePanel();
        await showSilhouette("Интересно… Ты действительно смогла их объединить? Нет. Ещё не совсем.");
        st.stage = "ep5";
        setEp(5);
        setGoal("Запусти ядро измерения — аварийный протокол");
        save();
        pl.x = 1950; pl.y = 1000;
        buildMap();
        toast("Эпизод 5: Последний коллапс");
      };
    }, 500);
  }
}

function puzzlePipes(id) {
  return new Promise(resolve => {
    // connect 4 pipes in order 0-1-2-3
    const order = [0, 1, 2, 3];
    let step = 0;
    showPanel(`<button class="close-x" id="px">×</button><h3>ВОДНЫЙ СТАБИЛИЗАТОР</h3>
      <p>Нажми трубы по порядку: 1 → 2 → 3 → 4</p>
      <div class="pipe-row">${[1, 2, 3, 4].map(n => `<button class="pipe" data-i="${n - 1}">${n}</button>`).join("")}</div>
      <p id="pzH" style="color:#81c784"></p>`);
    $("#px").onclick = () => { closePanel(); resolve(); };
    $$(".pipe").forEach(btn => {
      btn.onclick = () => {
        const i = +btn.dataset.i;
        if (i === order[step]) {
          btn.classList.add("on"); step++; click();
          if (step >= 4) { closePanel(); markStabDone(id); resolve(); }
        } else { warn(); step = 0; $$(".pipe").forEach(b => b.classList.remove("on")); $("#pzH").textContent = "Сброс — начни с 1"; }
      };
    });
  });
}

function puzzleSwitches(id) {
  return new Promise(resolve => {
    const seq = [2, 0, 3, 1];
    let step = 0;
    showPanel(`<button class="close-x" id="px">×</button><h3>ТЕХНО-СТАБИЛИЗАТОР</h3>
      <p>Порядок: C → A → D → B</p>
      <div class="sw-row">${["A", "B", "C", "D"].map((n, i) => `<button class="sw" data-i="${i}">${n}</button>`).join("")}</div>
      <p id="pzH" style="color:#81c784"></p>`);
    $("#px").onclick = () => { closePanel(); resolve(); };
    $$(".sw").forEach(btn => {
      btn.onclick = () => {
        const i = +btn.dataset.i;
        if (i === seq[step]) {
          btn.classList.add("on"); step++; click();
          if (step >= 4) { closePanel(); markStabDone(id); resolve(); }
        } else { warn(); step = 0; $$(".sw").forEach(b => b.classList.remove("on")); $("#pzH").textContent = "Неверный порядок"; }
      };
    });
  });
}

function puzzleNotes(id) {
  return new Promise(resolve => {
    const seq = [0, 2, 1, 3, 2];
    let step = 0;
    const notes = ["Do", "Re", "Mi", "Fa"];
    showPanel(`<button class="close-x" id="px">×</button><h3>МУЗЫКАЛЬНЫЙ СТАБИЛИЗАТОР</h3>
      <p>Мелодия: Do → Mi → Re → Fa → Mi</p>
      <div class="note-row">${notes.map((n, i) => `<button class="note-btn" data-i="${i}">${n}</button>`).join("")}</div>
      <p id="pzH" style="color:#81c784"></p>`);
    $("#px").onclick = () => { closePanel(); resolve(); };
    $$(".note-btn").forEach(btn => {
      btn.onclick = () => {
        const i = +btn.dataset.i;
        tone(260 + i * 60, .12, "sine", .06);
        if (i === seq[step]) {
          btn.classList.add("on"); step++;
          setTimeout(() => btn.classList.remove("on"), 200);
          if (step >= seq.length) { closePanel(); markStabDone(id); resolve(); }
        } else { warn(); step = 0; $("#pzH").textContent = "С начала!"; }
      };
    });
  });
}

function puzzleStars(id) {
  return new Promise(resolve => {
    // place stars: click in order N E S W
    const seq = [0, 1, 2, 3];
    let step = 0;
    showPanel(`<button class="close-x" id="px">×</button><h3>КОСМИЧЕСКИЙ СТАБИЛИЗАТОР</h3>
      <p>Порядок: Север → Восток → Юг → Запад</p>
      <div class="star-row">${["N", "E", "S", "W"].map((n, i) => `<button class="star" data-i="${i}">${n}</button>`).join("")}</div>
      <p id="pzH" style="color:#81c784"></p>`);
    $("#px").onclick = () => { closePanel(); resolve(); };
    $$(".star").forEach(btn => {
      btn.onclick = () => {
        const i = +btn.dataset.i;
        if (i === seq[step]) {
          btn.classList.add("on"); step++; click();
          if (step >= 4) { closePanel(); markStabDone(id); resolve(); }
        } else { warn(); step = 0; $$(".star").forEach(b => b.classList.remove("on")); $("#pzH").textContent = "Не те координаты"; }
      };
    });
  });
}

function puzzleLinks(id) {
  return new Promise(resolve => {
    // pair matching: click pairs
    const pairs = { 0: 1, 1: 0, 2: 3, 3: 2 };
    let first = null, matched = 0;
    showPanel(`<button class="close-x" id="px">×</button><h3>СВЯЗЬ</h3>
      <p>Соедини пары узлов: A–B и C–D</p>
      <div class="link-row">${["A", "B", "C", "D"].map((n, i) => `<button class="link" data-i="${i}">${n}</button>`).join("")}</div>
      <p id="pzH" style="color:#81c784"></p>`);
    $("#px").onclick = () => { closePanel(); resolve(); };
    $$(".link").forEach(btn => {
      btn.onclick = () => {
        const i = +btn.dataset.i;
        if (btn.classList.contains("on")) return;
        click();
        if (first === null) { first = i; btn.classList.add("on"); }
        else {
          if (pairs[first] === i) {
            btn.classList.add("on"); matched += 2; first = null;
            if (matched >= 4) { closePanel(); markStabDone(id); resolve(); }
          } else {
            warn();
            $$(".link").forEach(b => { if (!b.dataset.locked) b.classList.remove("on"); });
            first = null;
            $("#pzH").textContent = "Неверная пара";
          }
        }
      };
    });
  });
}

/* ============ EP5 CORE ============ */
async function openCore() {
  moveLocked = true;
  await say("Матя", "Аварийный протокол… Нужно синхронизировать ядро.");
  showPanel(`<h3>DIMENSIONAL CORE</h3>
    <p>Активируй шаги по порядку:</p>
    <button class="core-btn" data-c="1">1. Аварийный переключатель</button>
    <button class="core-btn" data-c="2">2. Пять соединений</button>
    <button class="core-btn" data-c="3">3. Три блока</button>
    <button class="core-btn" data-c="4">4. Запуск ядра</button>
    <p id="pzH" style="color:#81c784;margin-top:8px"></p>`);
  let step = 1;
  $$("[data-c]").forEach(btn => {
    btn.onclick = async () => {
      const c = +btn.dataset.c;
      if (c !== step) { warn(); $("#pzH").textContent = "Сначала шаг " + step; return; }
      btn.style.borderColor = "#69f0ae";
      success();
      step++;
      if (step > 4) {
        closePanel();
        // flash, then messages ON TOP of scene (never talk under black fade)
        await fade(true);
        await wait(500);
        await fade(false);
        await say("Система", "DIMENSIONAL CORE: ONLINE");
        await say("Система", "FIVE WORLDS: STABILIZED");
        await say("Система", "NETWORK STATUS: RESTORED");
        await showSilhouette("Интересно… Ты действительно смогла их объединить.");
        await say("Матя", "Кто ты?!");
        await say("Силуэт", "…");
        st.stage = "ep6";
        setEp(6);
        setGoal("Подойди к 📷 на платформе — общее фото");
        save();
        pl.x = 1920; pl.y = 980;
        startAmbient("soft");
        buildMap();
        moveLocked = false;
        toast("Эпизод 6: До новых встреч");
        await say("Wander", "Мы справились! Давайте все вместе — на память!");
      }
    };
  });
}

/* ============ EP6 PHOTO & END ============ */
async function startPhoto() {
  moveLocked = true;
  $("#photoScene").hidden = false;
  const stage = $("#photoStage");
  stage.innerHTML = "";
  // place all heroes + matya for photo
  const lineup = [
    ...HEROES.map((h, i) => ({ ...h, x: 60 + i * 85, y: 220 })),
    { id: "matya", cls: "", name: "Матя", x: 450, y: 200 }
  ];
  lineup.forEach(h => {
    const el = document.createElement("div");
    if (h.id === "matya") {
      el.style.cssText = `position:absolute;left:${h.x}px;top:${h.y}px;width:50px;height:70px;transform:translate(-50%,-80%)`;
      el.innerHTML = $("#player").innerHTML;
    } else {
      el.className = "npc " + h.cls;
      el.style.left = h.x + "px"; el.style.top = h.y + "px";
      el.innerHTML = `<span class="npc-label">${h.name}</span>`;
    }
    stage.appendChild(el);
  });
  await wait(800);
  const flash = $("#photoFlash");
  flash.classList.add("on");
  tone(1200, .1, "sine", .08);
  await wait(500);
  flash.classList.remove("on");
  const cap = $("#photoCaptions");
  cap.hidden = false;
  cap.innerHTML = "FIVE WORLDS<br>MANY FRIENDS<br>ONE BIG ADVENTURE<br><br>CARTOON ARC: COMPLETED<br>DIMENSIONAL NETWORK: RESTORED";
  await wait(3500);
  $("#photoScene").hidden = true;
  cap.hidden = true;
  st.photoDone = true;
  save();
  await say("Wander", "Куда бы ты ни отправилась, впереди всегда найдётся что-нибудь удивительное!");
  await say("Sylvia", "Удачи, Матя. И постарайся не попадать в неприятности хотя бы следующие пять минут.");
  await say("Матя", "Спасибо вам всем… Правда.");
  setGoal("Попрощайся с героями (E) и иди к двери внизу справа");
  buildMap();
  moveLocked = false;
}

async function finishChapter() {
  moveLocked = true;
  await fade(true);
  await wait(400);
  await fade(false);
  await say("Система", "NEXT ADVENTURE DETECTED");
  await say("Система", "DESTINATION: UNKNOWN");
  await say("Система", "WORLD TYPE: GAME UNIVERSE");
  await say("Система", "CONNECTION: AVAILABLE");
  st.stage = "end";
  save();
  $("#end").hidden = false;
  ding();
}

/* ============ FLOW ============ */
async function play() {
  try {
    audio();
    document.body.classList.toggle("no-anim", !st.anim);
    if (st.stage === "end") { $("#end").hidden = false; return; }
    if (st.stage === "new" || st.stage === "ep1") {
      st.stage = "ep1";
      setEp(1);
      setGoal("Введи команды: help, status, worlds, scan, connect");
      save();
      await runTerminal();
      st.stage = "ep2";
      setEp(2);
      setGoal("Исследуй измерение — собери 3 фрагмента карты 🧩");
      save();
      $("#gameWrap").hidden = false;
      $("#touch").hidden = false;
      startAmbient("epic");
      pl.x = 400; pl.y = 350;
      buildMap();
      toast("Эпизод 2: Мир, которого не должно быть");
      return;
    }
    // resume mid-game
    $("#gameWrap").hidden = false;
    $("#touch").hidden = false;
    startAmbient(st.stage === "ep6" ? "soft" : "epic");
    setEp(ORDER.indexOf(st.stage) + 1);
    if (st.stage === "ep2") setGoal("Собери 3 фрагмента карты 🧩");
    if (st.stage === "ep3") setGoal("Подойди к друзьям на платформе");
    if (st.stage === "ep4") setGoal("Активируй 5 стабилизаторов");
    if (st.stage === "ep5") setGoal("Запусти ядро");
    if (st.stage === "ep6") setGoal("Фото и прощания");
    if (st.stage === "ep3") { pl.x = 1900; pl.y = 980; }
    buildMap();
    if (st.stage === "ep3" && !st.metHeroes) await runEp3();
  } catch (e) {
    console.error(e);
    toast("Ошибка. Прогресс сохранён.");
  }
}

function restart() {
  st = { stage: "new", anim: st.anim, snd: st.snd, cmds: [], mapFrags: [], stabs: [], coreSteps: [], metHeroes: false, photoDone: false, farewells: [] };
  save();
  location.reload();
}

function bindInput() {
  addEventListener("keydown", e => {
    keys[e.key.length === 1 ? e.key.toLowerCase() : e.key] = true;
    if (e.key === "e" || e.key === "E" || e.key === " ") {
      e.preventDefault();
      if (nearObj && !moveLocked) nearObj.onUse();
    }
    if (e.key === "Escape") { closePanel(); $("#dlg").hidden = true; moveLocked = false; }
  });
  addEventListener("keyup", e => { keys[e.key.length === 1 ? e.key.toLowerCase() : e.key] = false; });

  // Joystick
  const base = $("#joyBase"), knob = $("#joyKnob");
  const joyHandler = (cx, cy) => {
    const r = base.getBoundingClientRect();
    const kx = cx - (r.left + r.width / 2), ky = cy - (r.top + r.height / 2);
    const max = r.width / 2 - 10;
    const len = Math.hypot(kx, ky) || 1;
    const cl = Math.min(len, max);
    joy.dx = (kx / len) * (cl / max);
    joy.dy = (ky / len) * (cl / max);
    knob.style.transform = `translate(${(kx / len) * cl}px,${(ky / len) * cl}px)`;
  };
  const joyEnd = () => { joy.active = false; joy.dx = 0; joy.dy = 0; knob.style.transform = ""; };
  base.addEventListener("pointerdown", e => { joy.active = true; base.setPointerCapture(e.pointerId); joyHandler(e.clientX, e.clientY); });
  base.addEventListener("pointermove", e => { if (joy.active) joyHandler(e.clientX, e.clientY); });
  base.addEventListener("pointerup", joyEnd);
  base.addEventListener("pointercancel", joyEnd);
  $("#btnE").onclick = () => { if (nearObj && !moveLocked) nearObj.onUse(); };
}

function init() {
  bindInput();
  gameLoop();
  document.body.classList.toggle("no-anim", !st.anim);
  $("#oAnim").checked = st.anim;
  $("#oSnd").checked = st.snd;
  $("#oAnim").onchange = e => { st.anim = e.target.checked; document.body.classList.toggle("no-anim", !st.anim); save(); };
  $("#oSnd").onchange = e => {
    st.snd = e.target.checked;
    if (!st.snd) stopAmbient(); else { audio(); startAmbient("epic"); }
    save();
  };
  const res = ORDER.includes(st.stage);
  $("#bStart").textContent = st.stage === "end" ? "Показать финал" : res && st.stage !== "ep1" ? "Продолжить" : "Начать";
  $("#bNew").hidden = st.stage === "new";
  $("#bStart").onclick = () => { $("#menu").hidden = true; play(); };
  $("#bNew").onclick = restart;
  $("#bAgain").onclick = restart;
  $("#bMenu").onclick = () => { location.href = "../index.html"; };
  $("#bNext").onclick = () => { location.href = "../chapter31/index.html"; };
}
init();
