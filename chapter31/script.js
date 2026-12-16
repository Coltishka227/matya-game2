"use strict";
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const KEY = "matya-ch31";
const ORDER = ["ep1", "ep2", "ep3", "ep4", "ep5", "ep6"];
let st = {
  stage: "new", anim: true, snd: true,
  ticket: false, mapSeen: false, shellyItem: false,
  trials: [], pass: false, terminalSeen: false,
  power: false, switches: false, archive: false, photoDone: false
};
try { st = { ...st, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { /* */ }
if (!ORDER.includes(st.stage) && !["new", "end"].includes(st.stage)) st.stage = "ep1";
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* */ } };
const wait = ms => new Promise(r => setTimeout(r, document.body.classList.contains("no-anim") ? Math.min(ms, 160) : ms));
function toast(t) {
  const e = $("#toast"); e.textContent = t; e.classList.add("show");
  setTimeout(() => e.classList.remove("show"), 2800);
}
function fade(on) { $("#fade").classList.toggle("on", !!on); return wait(on ? 700 : 500); }
function setGoal(t) { $("#goal").textContent = t; }
function setEp(n) { $("#epLabel").textContent = "Эпизод " + n + "/6"; }
function updateInv() {
  const p = [];
  if (st.ticket) p.push("билет");
  if (st.shellyItem) p.push("патрон Шелли");
  if (st.pass) p.push("пропуск");
  if (st.trials.length) p.push("испытания " + st.trials.length + "/3");
  const inv = $("#inv");
  if (p.length) { inv.hidden = false; $("#invItems").textContent = p.join(" · "); }
  else inv.hidden = true;
}

/* Audio: music + voices (graceful if missing) */
let musicEl = null, voiceEl = null;
function stopMusic() {
  if (musicEl) { try { musicEl.pause(); musicEl.currentTime = 0; } catch { /* */ } musicEl = null; }
}
function playMusic(file) {
  stopMusic();
  if (!st.snd || !file) return;
  try {
    musicEl = new Audio("assets/audio/music/" + file);
    musicEl.loop = true; musicEl.volume = 0.45;
    musicEl.play().catch(() => {});
  } catch { /* */ }
}
function stopVoice() {
  if (voiceEl) { try { voiceEl.pause(); } catch { /* */ } voiceEl = null; }
}
function playVoice(file) {
  return new Promise(resolve => {
    if (!st.snd || !file) return resolve();
    try {
      stopVoice();
      voiceEl = new Audio("assets/audio/voices/" + file);
      voiceEl.volume = 0.9;
      const fin = () => resolve();
      voiceEl.onended = fin;
      voiceEl.onerror = fin;
      voiceEl.play().catch(fin);
    } catch { resolve(); }
  });
}

/* Dialogue: each of 9 voices plays at most once; skip text does not restart audio */
let moveLocked = false;
const playedVoice = new Set();
try {
  const pv = JSON.parse(localStorage.getItem(KEY + "-voices") || "[]");
  pv.forEach(k => playedVoice.add(k));
} catch { /* */ }
function markVoice(k) {
  playedVoice.add(k);
  try { localStorage.setItem(KEY + "-voices", JSON.stringify([...playedVoice])); } catch { /* */ }
}
/*
  Fixed 9 lines (exact once):
  matya_01  — ep1 вход
  shelly_01 — ep2 знакомство
  colt_01   — ep2 знакомство
  shelly_02 — ep2 нашла патрон
  colt_03   — ep3 старт испытаний
  matya_02  — ep4 служебная дверь
  shelly_03 — ep4 после терминала
  matya_03  — ep5 архив
  colt_02   — ep5 после архива
*/
function say(who, text, voiceKey) {
  return new Promise(resolve => {
    moveLocked = true;
    const d = $("#dlg"), t = $("#txt");
    d.hidden = false;
    $("#who").textContent = who;
    $("#who").className = who === "Шелли" ? "shelly" : who === "Кольт" ? "colt" : who === "Матя" ? "matya" : "";
    $("#dlgPort").className = "dlg-port " + (who === "Шелли" ? "shelly" : who === "Кольт" ? "colt" : who === "Матя" ? "matya" : who === "Спайк" ? "spike" : "");
    $("#nx").style.visibility = "hidden";
    t.textContent = "";

    // play voice only once per key
    let useVoice = !!(voiceKey && st.snd && !playedVoice.has(voiceKey));
    if (useVoice) {
      markVoice(voiceKey);
      playVoice(voiceKey + ".mp3"); // files: shelly_01.mp3 etc.
    }

    let i = 0, skipped = false;
    // slower typewriter when voice is playing so text lasts longer with audio
    const speed = useVoice ? 36 : 22;
    const tick = () => {
      if (skipped) return;
      if (i < text.length) {
        t.textContent += text[i++];
        setTimeout(tick, speed + Math.random() * 12);
      } else {
        $("#nx").style.visibility = "visible";
      }
    };
    tick();

    const done = () => {
      // first click: show full text (do NOT restart voice)
      if (i < text.length) {
        skipped = true;
        t.textContent = text;
        i = text.length;
        $("#nx").style.visibility = "visible";
        return;
      }
      // second click: close (stop voice if still playing)
      d.removeEventListener("click", done);
      stopVoice();
      d.hidden = true;
      moveLocked = false;
      resolve();
    };
    d.addEventListener("click", done);
  });
}

/* Movement */
const MAP_W = 2000, MAP_H = 1600;
const pl = { x: 280, y: 780, speed: 3.4 };
const keys = {};
let joy = { active: false, dx: 0, dy: 0 };
let nearObj = null;
const walls = [];
const interactives = [];

function addWall(x, y, w, h) {
  walls.push({ x, y, w, h });
  const el = document.createElement("div");
  el.className = "wall";
  el.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px`;
  $("#map").appendChild(el);
}
function collides(nx, ny) {
  const pw = 26, ph = 18, px = nx - pw / 2, py = ny - ph / 2;
  for (const w of walls) {
    if (px < w.x + w.w && px + pw > w.x && py < w.y + w.h && py + ph > w.y) return true;
  }
  return nx < 40 || nx > MAP_W - 40 || ny < 40 || ny > MAP_H - 40;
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
  p.style.left = pl.x + "px"; p.style.top = pl.y + "px";
  updateCamera(); checkNear();
}
function checkNear() {
  nearObj = null; let best = 68;
  for (const o of interactives) {
    if (o.done) continue;
    const d = Math.hypot(o.x - pl.x, o.y - pl.y);
    if (d < best) { best = d; nearObj = o; }
  }
  $$(".interact").forEach(el => el.classList.toggle("near", nearObj && el.dataset.id === nearObj.id));
  $("#prompt").hidden = !nearObj || moveLocked;
}
function gameLoop() {
  if (!moveLocked && $("#gameWrap") && !$("#gameWrap").hidden && $("#arena").hidden) {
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
      setPlayerPos();
    } else p.classList.remove("walk");
  }
  requestAnimationFrame(gameLoop);
}

/* Build Starr Park */
function buildMap() {
  const map = $("#map");
  map.innerHTML = "";
  $("#entities").innerHTML = "";
  walls.length = 0;
  interactives.length = 0;

  // grass patches
  for (let i = 0; i < 18; i++) {
    const g = document.createElement("div");
    g.className = "grass-patch";
    g.style.cssText = `left:${80 + Math.random() * 1800}px;top:${80 + Math.random() * 1400}px;width:${60 + Math.random() * 100}px;height:${40 + Math.random() * 80}px`;
    map.appendChild(g);
  }
  // paths
  [[200, 700, 1600, 50], [400, 300, 50, 900], [1000, 200, 50, 1000], [600, 500, 700, 40]].forEach(([x, y, w, h]) => {
    const p = document.createElement("div");
    p.className = "path";
    p.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px`;
    map.appendChild(p);
  });

  const buildings = [
    { cls: "b-gate", x: 120, y: 720, label: "ВХОД" },
    { cls: "b-ticket", x: 380, y: 620, label: "" },
    { cls: "b-shop", x: 700, y: 280, label: "" },
    { cls: "b-arcade", x: 1100, y: 300, label: "" },
    { cls: "b-closed", x: 1500, y: 650, label: "ЗАКРЫТО" }
  ];
  buildings.forEach(b => {
    const el = document.createElement("div");
    el.className = "building " + b.cls;
    el.style.left = b.x + "px"; el.style.top = b.y + "px";
    map.appendChild(el);
    addWall(b.x, b.y, parseInt(getComputedStyle(el).width) || 120, parseInt(getComputedStyle(el).height) || 100);
  });
  // force wall sizes
  walls.length = 0;
  addWall(120, 720, 180, 80);
  addWall(380, 620, 120, 100);
  addWall(700, 280, 140, 110);
  addWall(1100, 300, 130, 120);
  addWall(1500, 650, 160, 130);
  addWall(0, 0, MAP_W, 30); addWall(0, MAP_H - 30, MAP_W, 30);
  addWall(0, 0, 30, MAP_H); addWall(MAP_W - 30, 0, 30, MAP_H);

  // signs
  const signs = [
    [200, 680, "STARR PARK"],
    [720, 400, "SHOP"],
    [1120, 430, "ARCADE"],
    [1520, 600, "RESTRICTED"]
  ];
  signs.forEach(([x, y, t]) => {
    const s = document.createElement("div");
    s.className = "sign"; s.style.left = x + "px"; s.style.top = y + "px"; s.textContent = t;
    map.appendChild(s);
  });

  // Interactives by stage
  if (!st.ticket && (st.stage === "ep1" || st.stage === "ep2")) {
    addInt("ticket", 440, 740, "obj-ticket", "🎫", onTicket);
  }
  if (st.ticket && !st.mapSeen && st.stage === "ep1") {
    addInt("parkmap", 520, 760, "obj-map", "🗺️", onParkMap);
  }
  if (st.stage === "ep2" && !st.shellyItem) {
    addInt("item", 900, 1100, "obj-item", "🔫", onShellyItem);
  }
  if (st.stage === "ep2" && st.shellyItem) {
    addInt("train", 1050, 900, "obj-ticket", "🎯", onColtTrain);
  }
  if (st.stage === "ep3") {
    if (!st.trials.includes("gem")) addInt("gem", 600, 900, "obj-gem", "", () => startTrial("gem"));
    if (!st.trials.includes("ball")) addInt("ball", 900, 900, "obj-ball", "", () => startTrial("ball"));
    if (!st.trials.includes("show")) addInt("show", 1200, 900, "obj-ticket", "💀", () => startTrial("show"));
  }
  if (st.stage === "ep4") {
    addInt("svcDoor", 1480, 800, "obj-door", "🚪", onServiceDoor);
    if (st.terminalSeen === false && pl.x > 100) {
      /* terminal in service after door */
    }
  }
  if (st.stage === "ep4" || st.stage === "ep5") {
    if (st.terminalSeen || st.stage === "ep5") {
      addInt("term", 1700, 900, "obj-term", "PC", onTerminal);
    }
  }
  if (st.stage === "ep5") {
    if (!st.power) addInt("power", 1600, 1100, "obj-switch", "⚡", onPower);
    if (st.power && !st.switches) addInt("swPanel", 1750, 1100, "obj-switch", "1-2-3", onSwitches);
    if (st.switches && !st.archive) addInt("archive", 1700, 900, "obj-term", "ARCHIVE", onArchive);
  }
  if (st.stage === "ep6") {
    if (!st.photoDone) addInt("photo", 1000, 750, "obj-photo", "📷", onPhoto);
    else addInt("portal", 300, 750, "obj-door", "🟢", onPortal);
  }

  // NPCs
  if (["ep2", "ep3", "ep5", "ep6"].includes(st.stage) || (st.stage === "ep1" && st.mapSeen)) {
    spawnNpc("shelly", 750, 800);
    spawnNpc("colt", 820, 820);
    spawnNpc("spike", 880, 780);
  }

  setPlayerPos();
  updateInv();
  document.body.classList.toggle("dark-park", st.stage === "ep4" || st.stage === "ep5");
}

function addInt(id, x, y, cls, label, fn) {
  const el = document.createElement("div");
  el.className = "interact " + cls + " pulse";
  el.style.left = x + "px"; el.style.top = y + "px";
  el.dataset.id = id;
  el.textContent = label;
  el.onclick = () => { if (!moveLocked) fn(); };
  $("#entities").appendChild(el);
  interactives.push({ id, x, y, onUse: fn, done: false, el });
}
function spawnNpc(who, x, y) {
  const el = document.createElement("div");
  el.className = "npc npc-" + who + " idle";
  el.style.left = x + "px"; el.style.top = y + "px";
  const names = { shelly: "Шелли", colt: "Кольт", spike: "Спайк" };
  const sprites = {
    shelly: `<div class="spr"><div class="bandana"></div><div class="head"></div><div class="eyes"></div><div class="torso"></div><div class="skirt"></div><div class="gun"></div></div>`,
    colt: `<div class="spr"><div class="hair"></div><div class="head"></div><div class="eyes"></div><div class="torso"></div><div class="legs"></div><div class="gun-l"></div><div class="gun-r"></div></div>`,
    spike: `<div class="spr"><div class="spike1"></div><div class="spike2"></div><div class="spike3"></div><div class="spike4"></div><div class="head"></div><div class="eyes"></div><div class="blush"></div></div>`
  };
  el.innerHTML = (sprites[who] || "") + `<span class="npc-label">${names[who]}</span>`;
  el.onclick = () => onNpc(who);
  $("#entities").appendChild(el);
  interactives.push({ id: "npc_" + who, x, y, onUse: () => onNpc(who), done: false, el });
}

/* Interactions */
async function onTicket() {
  st.ticket = true; save(); updateInv();
  toast("Билет посетителя получен!");
  const o = interactives.find(x => x.id === "ticket");
  if (o) { o.done = true; o.el.remove(); }
  // matya_01 already at chapter start — text only here
  await say("Матя", "Билет есть. Теперь можно осмотреть парк!", null);
  setGoal("Изучи карту парка (🗺️ рядом)");
  buildMap();
}
async function onParkMap() {
  st.mapSeen = true; save();
  showPanel(`<button class="close-x" id="px">×</button><h3>КАРТА STARR PARK</h3>
    <p>Вход · Магазин · Аркада · Тренировочная зона</p>
    <p style="color:#c62828">⚠ Закрытая зона — на карте не отмечена</p>
    <p>Похоже, туда пока нельзя…</p>`);
  $("#px").onclick = async () => {
    closePanel();
    setGoal("Подойди к бойцам справа — Шелли и Кольт");
    st.stage = "ep2"; setEp(2); save();
    stopMusic();
    buildMap();
    toast("Эпизод 2: Знакомство с бойцами");
  };
}
async function onNpc(who) {
  if (st.stage === "ep2") {
    if (who === "shelly") {
      await say("Шелли", "Эй! Ты новая? Я Шелли. Помоги найти мой тренировочный патрон — куда-то закатился!", "shelly_01");
      setGoal("Найди патрон Шелли (юг парка, 🔫)");
    } else if (who === "colt") {
      await say("Кольт", "Кольт. Видела, как я стреляю? На тренировке покажу. Сначала помоги Шелли.", "colt_01");
    } else {
      await say("Спайк", "… 🌵 *машет шипами*", null);
      toast("Спайк что-то показывает лапками");
    }
  } else if (st.stage === "ep5") {
    // voices already used in story beats — gestures / short text only
    if (who === "shelly") await say("Шелли", "Давай быстрее — архив ждёт.", null);
    else if (who === "colt") await say("Кольт", "Я на подхвате.", null);
    else await say("Спайк", "… *кивает*", null);
  } else if (st.stage === "ep6") {
    const el = interactives.find(x => x.id === "npc_" + who);
    if (el && el.el) el.el.classList.add("wave");
    toast(who === "spike" ? "Спайк дарит сувенир 🌵" : who === "shelly" ? "Шелли машет рукой" : "Кольт — thumbs up");
  } else {
    toast(who === "spike" ? "Спайк молча наблюдает" : "…");
  }
}
async function onShellyItem() {
  st.shellyItem = true; save(); updateInv();
  const o = interactives.find(x => x.id === "item");
  if (o) { o.done = true; o.el.remove(); }
  await say("Шелли", "Нашла! Спасибо. Ты быстро ориентируешься в парке.", "shelly_02");
  setGoal("Пройди тренировку Кольта (🎯)");
  buildMap();
}
async function onColtTrain() {
  // colt_03 plays at start of trials (ep3)
  await say("Кольт", "Неплохо! А теперь — настоящие испытания Starr Park. Три режима. Готова?", "colt_03");
  st.stage = "ep3"; setEp(3); save();
  setGoal("Пройди 3 испытания: кристаллы, мяч, выживание");
  playMusic("ep3_gem_grab.mp3");
  buildMap();
  toast("Эпизод 3: Испытание Starr Park");
}

/* Ep3 trials */
function startTrial(type) {
  if (st.trials.includes(type)) { toast("Уже пройдено"); return; }
  moveLocked = true;
  stopMusic();
  if (type === "gem") playMusic("ep3_gem_grab.mp3");
  if (type === "ball") playMusic("ep3_brawl_ball.mp3");
  if (type === "show") playMusic("ep3_showdown.mp3");
  $("#arena").hidden = false;
  $("#gameWrap").style.visibility = "hidden";
  const field = $("#arenaField");
  field.className = type === "gem" ? "gem" : type === "ball" ? "ball" : "show";
  field.innerHTML = "";
  field.onclick = null;
  $("#arenaTitle").textContent = type === "gem" ? "GEM GRAB" : type === "ball" ? "BRAWL BALL" : "SHOWDOWN";
  $("#arenaScore").textContent = type === "gem" ? "0 / 5 💎" : type === "ball" ? "Мяч → жёлтые ворота" : "Выживи 15с";

  const ap = { x: 15, y: 50 };
  const player = document.createElement("div");
  player.className = "arena-player";
  field.appendChild(player);
  const place = () => { player.style.left = ap.x + "%"; player.style.top = ap.y + "%"; };
  place();

  let done = false;
  let onKey = null;
  let onKeyUp = null;
  let loopId = 0;
  const held = {};
  let extraCleanup = () => {};

  const endTrial = (win) => {
    if (done) return;
    done = true;
    if (onKey) window.removeEventListener("keydown", onKey);
    if (onKeyUp) window.removeEventListener("keyup", onKeyUp);
    cancelAnimationFrame(loopId);
    field.onclick = null;
    try { extraCleanup(); } catch { /* */ }
    stopMusic();
    if (win) {
      st.trials.push(type);
      save();
      updateInv();
      const names = { gem: "Gem Grab", ball: "Brawl Ball", show: "Showdown" };
      $("#arenaTitle").textContent = "★ ПОБЕДА ★";
      $("#arenaScore").textContent = (names[type] || type) + " — пройдено! " + st.trials.length + "/3";
      // short victory pause so player sees it
      setTimeout(() => {
        $("#arena").hidden = true;
        $("#gameWrap").style.visibility = "";
        moveLocked = false;
        toast("★ " + (names[type] || "Испытание") + " пройдено! (" + st.trials.length + "/3)");
        if (st.trials.length >= 3) {
          st.pass = true;
          save();
          setTimeout(async () => {
            await say("Кольт", "Все три! Держи пропуск Starr Park. Ты свой в парке.", null);
            st.stage = "ep4";
            setEp(4);
            save();
            setGoal("В парке тихо… Найди служебную дверь у закрытой зоны");
            buildMap();
            toast("Эпизод 4: Что-то не так");
          }, 300);
        } else {
          buildMap();
          setGoal("Ещё испытания: " + ["gem", "ball", "show"].filter(t => !st.trials.includes(t)).map(t => t === "gem" ? "💎" : t === "ball" ? "⚽" : "💀").join(" "));
        }
      }, 900);
    } else {
      $("#arena").hidden = true;
      $("#gameWrap").style.visibility = "";
      moveLocked = false;
      toast("Не вышло — попробуй ещё");
      buildMap();
    }
  };

  // continuous WASD while keys held
  const startMoveLoop = (stepFn) => {
    onKey = e => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (["w", "a", "s", "d", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key) || ["w", "a", "s", "d"].includes(k)) {
        e.preventDefault();
        held[e.key] = true;
        if (e.key.length === 1) held[k] = true;
      }
    };
    onKeyUp = e => {
      held[e.key] = false;
      if (e.key.length === 1) held[e.key.toLowerCase()] = false;
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKeyUp);
    const loop = () => {
      if (done) return;
      const sp = 1.8;
      if (held.w || held.ArrowUp) ap.y = Math.max(4, ap.y - sp);
      if (held.s || held.ArrowDown) ap.y = Math.min(96, ap.y + sp);
      if (held.a || held.ArrowLeft) ap.x = Math.max(4, ap.x - sp);
      if (held.d || held.ArrowRight) ap.x = Math.min(96, ap.x + sp);
      place();
      stepFn();
      loopId = requestAnimationFrame(loop);
    };
    loopId = requestAnimationFrame(loop);
  };

  if (type === "gem") {
    let gems = 0;
    const gemPos = [[25, 25], [75, 20], [50, 55], [20, 75], [80, 70]];
    const gemEls = gemPos.map(([gx, gy]) => {
      const g = document.createElement("div");
      g.className = "arena-gem";
      g.style.left = gx + "%";
      g.style.top = gy + "%";
      field.appendChild(g);
      return { el: g, x: gx, y: gy, taken: false };
    });
    // soft hazard zones (slow flash, not instant fail — only warn)
    [[45, 40, 12, 10], [62, 58, 10, 10]].forEach(([x, y, w, h]) => {
      const hz = document.createElement("div");
      hz.className = "arena-hazard";
      hz.style.cssText = `left:${x}%;top:${y}%;width:${w}%;height:${h}%;opacity:.55`;
      field.appendChild(hz);
    });
    const safe = document.createElement("div");
    safe.style.cssText = "position:absolute;right:4px;bottom:4px;width:18%;height:22%;border:3px dashed #ffe566;border-radius:10px;pointer-events:none";
    safe.innerHTML = "<span style='position:absolute;bottom:4px;right:6px;font-size:11px;font-weight:900;color:#ffe566;text-shadow:0 1px 0 #000'>SAFE</span>";
    field.appendChild(safe);

    const stepFn = () => {
      if (done) return;
      gemEls.forEach(g => {
        if (!g.taken && Math.hypot(g.x - ap.x, g.y - ap.y) < 9) {
          g.taken = true;
          g.el.remove();
          gems++;
          $("#arenaScore").textContent = gems + " / 5 💎";
          toast("💎 " + gems + "/5");
          if (gems >= 5) endTrial(true);
        }
      });
    };
    startMoveLoop(stepFn);
    field.onclick = e => {
      if (done) return;
      const r = field.getBoundingClientRect();
      ap.x = Math.max(4, Math.min(96, ((e.clientX - r.left) / r.width) * 100));
      ap.y = Math.max(4, Math.min(96, ((e.clientY - r.top) / r.height) * 100));
      place();
      stepFn();
    };
  }

  if (type === "ball") {
    const ball = { x: 50, y: 50, held: false };
    const ballEl = document.createElement("div");
    ballEl.className = "arena-ball";
    field.appendChild(ballEl);
    const goal = document.createElement("div");
    goal.className = "arena-goal";
    field.appendChild(goal);
    const placeBall = () => {
      ballEl.style.left = ball.x + "%";
      ballEl.style.top = ball.y + "%";
      ballEl.style.display = ball.held ? "none" : "block";
      if (ball.held) {
        player.style.boxShadow = "0 0 12px #fff, 0 3px 0 #000";
      }
    };
    placeBall();
    const stepFn = () => {
      if (done) return;
      if (!ball.held && Math.hypot(ball.x - ap.x, ball.y - ap.y) < 9) {
        ball.held = true;
        toast("Мяч подобран! Беги к жёлтым воротам →");
      }
      if (ball.held) { ball.x = ap.x; ball.y = ap.y; }
      placeBall();
      if (ball.held && ap.x > 86 && ap.y > 32 && ap.y < 68) endTrial(true);
    };
    startMoveLoop(stepFn);
    field.onclick = e => {
      if (done) return;
      const r = field.getBoundingClientRect();
      ap.x = Math.max(4, Math.min(96, ((e.clientX - r.left) / r.width) * 100));
      ap.y = Math.max(4, Math.min(96, ((e.clientY - r.top) / r.height) * 100));
      place();
      stepFn();
    };
  }

  if (type === "show") {
    let time = 15;
    $("#arenaScore").textContent = time + "с";
    [[20, 20, 20, 15], [55, 50, 25, 12], [30, 70, 18, 14]].forEach(([x, y, w, h]) => {
      const c = document.createElement("div");
      c.className = "arena-cover";
      c.style.cssText = `left:${x}%;top:${y}%;width:${w}%;height:${h}%`;
      field.appendChild(c);
    });
    const hazards = [];
    const spawnHz = () => {
      if (done) return;
      const hz = document.createElement("div");
      hz.className = "arena-hazard";
      const hx = 10 + Math.random() * 75, hy = 10 + Math.random() * 75;
      hz.style.cssText = `left:${hx}%;top:${hy}%;width:11%;height:11%`;
      field.appendChild(hz);
      const rec = { el: hz, x: hx, y: hy };
      hazards.push(rec);
      setTimeout(() => {
        hz.remove();
        const i = hazards.indexOf(rec);
        if (i >= 0) hazards.splice(i, 1);
      }, 2200);
    };
    const hzInt = setInterval(spawnHz, 1400);
    const timer = setInterval(() => {
      if (done) return;
      time--;
      $("#arenaScore").textContent = time + "с";
      if (time <= 0) endTrial(true);
    }, 1000);
    extraCleanup = () => { clearInterval(timer); clearInterval(hzInt); };
    const stepFn = () => {
      if (done) return;
      for (const h of hazards) {
        if (Math.hypot(h.x + 5 - ap.x, h.y + 5 - ap.y) < 9) {
          endTrial(false);
          return;
        }
      }
    };
    startMoveLoop(stepFn);
    field.onclick = e => {
      if (done) return;
      const r = field.getBoundingClientRect();
      ap.x = Math.max(4, Math.min(96, ((e.clientX - r.left) / r.width) * 100));
      ap.y = Math.max(4, Math.min(96, ((e.clientY - r.top) / r.height) * 100));
      place();
      stepFn();
    };
  }
}

/* Ep4-5 */
async function onServiceDoor() {
  st.terminalSeen = true; save();
  await say("Матя", "Служебная дверь открыта… Мониторы мигают. Кто-то вёл запись обо мне.", "matya_02");
  pl.x = 1680; pl.y = 950;
  setGoal("Осмотри компьютер в служебной зоне");
  buildMap();
}
async function onTerminal() {
  if (st.stage === "ep4") {
    showPanel(`<button class="close-x" id="px">×</button><h3>PARK SYSTEM</h3>
      <p>PARK SYSTEM: ACTIVE</p>
      <p>VISITOR RECORDS: UPDATED</p>
      <p style="color:#c62828">UNAUTHORIZED ACCESS: DETECTED</p>
      <p>VISITOR: MATYA</p>
      <p>RECORD STATUS: UNKNOWN</p>`);
    $("#px").onclick = async () => {
      closePanel();
      await say("Шелли", "Это уже не шутки. Покажем Кольту и полезем в технический блок.", "shelly_03");
      st.stage = "ep5"; setEp(5); save();
      setGoal("Восстанови питание, переключатели и архив");
      buildMap();
      toast("Эпизод 5: Тайна парка");
    };
  } else {
    toast("Сначала восстанови питание и переключатели");
  }
}
async function onPower() {
  showPanel(`<button class="close-x" id="px">×</button><h3>ПИТАНИЕ</h3>
    <p>Включи 4 линии по кругу</p>
    <div class="puzzle-row">${[1, 2, 3, 4].map(n => `<button class="pz-btn" data-i="${n}">${n}</button>`).join("")}</div>
    <p id="pzH"></p>`);
  $("#px").onclick = () => closePanel();
  let step = 1;
  $$(".pz-btn").forEach(b => {
    b.onclick = () => {
      if (+b.dataset.i === step) {
        b.classList.add("on"); step++;
        if (step > 4) {
          closePanel(); st.power = true; save();
          toast("Питание восстановлено");
          buildMap();
          setGoal("Панель переключателей (1-2-3)");
        }
      } else { step = 1; $$(".pz-btn").forEach(x => x.classList.remove("on")); $("#pzH").textContent = "Сначала 1"; }
    };
  });
}
async function onSwitches() {
  const seq = [2, 1, 3];
  let step = 0;
  showPanel(`<button class="close-x" id="px">×</button><h3>ПЕРЕКЛЮЧАТЕЛИ</h3>
    <p>Порядок: 2 → 1 → 3</p>
    <div class="puzzle-row">${[1, 2, 3].map(n => `<button class="pz-btn" data-i="${n}">${n}</button>`).join("")}</div>
    <p id="pzH"></p>`);
  $("#px").onclick = () => closePanel();
  $$(".pz-btn").forEach(b => {
    b.onclick = () => {
      if (+b.dataset.i === seq[step]) {
        b.classList.add("on"); step++;
        if (step >= 3) {
          closePanel(); st.switches = true; save();
          toast("Переключатели OK");
          buildMap();
          setGoal("Разблокируй ARCHIVE на терминале");
        }
      } else { step = 0; $$(".pz-btn").forEach(x => x.classList.remove("on")); $("#pzH").textContent = "Неверный порядок"; }
    };
  });
}
async function onArchive() {
  await say("Матя", "Dimensional signature… Парк связан с теми мирами, где я уже была!", "matya_03");
  showPanel(`<button class="close-x" id="px">×</button><h3>ARCHIVE</h3>
    <p>DIMENSIONAL SIGNATURE: DETECTED</p>
    <p>SOURCE: UNKNOWN</p>
    <p>VISITOR: MATYA</p>
    <p>CONNECTION: ACTIVE</p>
    <p>PREVIOUS NETWORK TRACE: FOUND</p>`);
  $("#px").onclick = async () => {
    closePanel();
    st.archive = true; save();
    await say("Кольт", "Связь с другими мирами? Восстановим парк — и разберёмся.", "colt_02");
    st.stage = "ep6"; setEp(6); save();
    setGoal("Вернись на площадь — фото 📷 (без голоса)");
    document.body.classList.remove("dark-park");
    pl.x = 1000; pl.y = 780;
    buildMap();
    toast("Эпизод 6: Последний аттракцион");
  };
}

/* Ep6 silent */
async function onPhoto() {
  moveLocked = true;
  $("#photoScene").hidden = false;
  const stage = $("#photoStage");
  stage.innerHTML = "";
  // matya + 3 fighters
  [{ x: 160, who: "shelly" }, { x: 280, who: "colt" }, { x: 400, who: "spike" }, { x: 520, who: "matya" }].forEach(p => {
    const el = document.createElement("div");
    if (p.who === "matya") {
      el.style.cssText = `position:absolute;left:${p.x}px;top:200px;width:56px;height:80px;transform:translate(-50%,-80%)`;
      el.innerHTML = $("#player").innerHTML;
    } else {
      el.className = "npc npc-" + p.who;
      el.style.left = p.x + "px"; el.style.top = "210px";
      const sprites = {
        shelly: `<div class="spr"><div class="bandana"></div><div class="head"></div><div class="eyes"></div><div class="torso"></div><div class="skirt"></div><div class="gun"></div></div>`,
        colt: `<div class="spr"><div class="hair"></div><div class="head"></div><div class="eyes"></div><div class="torso"></div><div class="legs"></div><div class="gun-l"></div><div class="gun-r"></div></div>`,
        spike: `<div class="spr"><div class="spike1"></div><div class="spike2"></div><div class="spike3"></div><div class="spike4"></div><div class="head"></div><div class="eyes"></div><div class="blush"></div></div>`
      };
      el.innerHTML = sprites[p.who] || "";
    }
    stage.appendChild(el);
  });
  await wait(700);
  $("#photoFlash").classList.add("on");
  await wait(500);
  $("#photoFlash").classList.remove("on");
  $("#photoCap").hidden = false;
  $("#photoCap").textContent = "STARR PARK CREW ⭐";
  await wait(2500);
  $("#photoScene").hidden = true;
  $("#photoCap").hidden = true;
  st.photoDone = true; save();
  toast("Сувенир от Спайка получен 🌵");
  setGoal("Зелёный портал у входа");
  buildMap();
  moveLocked = false;
}
async function onPortal() {
  moveLocked = true;
  await fade(true);
  await wait(400);
  await fade(false);
  showPanel(`<h3>STARR PARK: STABLE</h3>
    <p>VISITOR: MATYA</p>
    <p>PARK MISSION: COMPLETED</p>
    <p style="color:#c62828">UNKNOWN SIGNAL: DETECTED</p>
    <p>NEXT DESTINATION: UNKNOWN</p>
    <p style="margin-top:10px;color:#2e7d32">…зелёные кубы? Geometry Dash?</p>
    <button class="act" id="fin" style="width:100%;margin-top:12px">Завершить главу</button>`);
  $("#fin").onclick = () => {
    closePanel();
    st.stage = "end"; save();
    $("#end").hidden = false;
  };
}

function showPanel(html) {
  moveLocked = true;
  $("#panelContent").innerHTML = html;
  $("#overlay").hidden = false;
}
function closePanel() { $("#overlay").hidden = true; moveLocked = false; }

/* Flow */
async function play() {
  try {
    document.body.classList.toggle("no-anim", !st.anim);
    if (st.stage === "end") { $("#end").hidden = false; return; }
    if (st.stage === "new") st.stage = "ep1";
    $("#gameWrap").hidden = false;
    $("#touch").hidden = false;
    setEp(ORDER.indexOf(st.stage) + 1 || 1);
    if (st.stage === "ep1") {
      setGoal("Возьми билет у стойки регистрации 🎫");
      playMusic("ep1_starr_park.mp3");
      pl.x = 280; pl.y = 780;
      buildMap();
      await say("Матя", "Где это я? Аттракционы, яркие огни… Starr Park!", "matya_01");
    } else {
      if (st.stage === "ep1") playMusic("ep1_starr_park.mp3");
      if (st.stage === "ep2") setGoal("Поговори с Шелли и Кольтом");
      if (st.stage === "ep3") setGoal("Три испытания");
      if (st.stage === "ep4") setGoal("Служебная дверь у закрытой зоны");
      if (st.stage === "ep5") setGoal("Питание → переключатели → архив");
      if (st.stage === "ep6") setGoal("Фото, затем портал");
      if (st.stage === "ep5" || st.stage === "ep6") { pl.x = 1000; pl.y = 800; }
      buildMap();
    }
  } catch (e) {
    console.error(e);
    toast("Ошибка. Прогресс сохранён.");
  }
}

function restart() {
  st = { stage: "new", anim: st.anim, snd: st.snd, ticket: false, mapSeen: false, shellyItem: false, trials: [], pass: false, terminalSeen: false, power: false, switches: false, archive: false, photoDone: false };
  save();
  try { localStorage.removeItem(KEY + "-voices"); } catch { /* */ }
  location.reload();
}

function bindInput() {
  addEventListener("keydown", e => {
    keys[e.key.length === 1 ? e.key.toLowerCase() : e.key] = true;
    if ((e.key === "e" || e.key === "E" || e.key === " ") && nearObj && !moveLocked) {
      e.preventDefault(); nearObj.onUse();
    }
    if (e.key === "Escape") { closePanel(); $("#dlg").hidden = true; moveLocked = false; }
  });
  addEventListener("keyup", e => { keys[e.key.length === 1 ? e.key.toLowerCase() : e.key] = false; });
  const base = $("#joyBase"), knob = $("#joyKnob");
  const joyHandler = (cx, cy) => {
    const r = base.getBoundingClientRect();
    const kx = cx - (r.left + r.width / 2), ky = cy - (r.top + r.height / 2);
    const max = r.width / 2 - 10, len = Math.hypot(kx, ky) || 1, cl = Math.min(len, max);
    joy.dx = (kx / len) * (cl / max); joy.dy = (ky / len) * (cl / max);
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
  $("#oAnim").checked = st.anim;
  $("#oSnd").checked = st.snd;
  $("#oAnim").onchange = e => { st.anim = e.target.checked; document.body.classList.toggle("no-anim", !st.anim); save(); };
  $("#oSnd").onchange = e => { st.snd = e.target.checked; if (!st.snd) stopMusic(); save(); };
  const res = ORDER.includes(st.stage);
  $("#bStart").textContent = st.stage === "end" ? "Финал" : res && st.stage !== "ep1" ? "Продолжить" : "Начать";
  $("#bNew").hidden = st.stage === "new";
  $("#bStart").onclick = () => { $("#menu").hidden = true; play(); };
  $("#bNew").onclick = restart;
  $("#bAgain").onclick = restart;
  $("#bMenu").onclick = () => { location.href = "../index.html"; };
  $("#bNext").onclick = () => { location.href = "../chapter32/index.html"; };
}
init();
