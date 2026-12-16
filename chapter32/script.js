"use strict";
const $ = s => document.querySelector(s);
const KEY = "matya-ch32";
const ORDER = ["ep1", "ep2", "ep3", "ep4", "ep5", "ep6"];
let st = {
  stage: "new", anim: true,
  ep2Done: false, ep3Done: false, ep4Done: false, ep5Done: false,
  checkpoint: 0
};
try { st = { ...st, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { /* */ }
if (!ORDER.includes(st.stage) && !["new", "end"].includes(st.stage)) st.stage = "ep1";
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* */ } };
const wait = ms => new Promise(r => setTimeout(r, document.body.classList.contains("no-anim") ? Math.min(ms, 150) : ms));
function toast(t) {
  const e = $("#toast"); e.textContent = t; e.classList.add("show");
  setTimeout(() => e.classList.remove("show"), 2600);
}
function fade(on) { $("#fade").classList.toggle("on", !!on); return wait(on ? 650 : 450); }
function setGoal(t) { $("#goal").textContent = t; }
function setEp(n) { $("#epLabel").textContent = "Эпизод " + n + "/6"; }
function setMode(m) {
  const tag = $("#modeTag");
  if (!m) { tag.hidden = true; return; }
  tag.hidden = false;
  tag.textContent = "MODE: " + m.toUpperCase();
  const spr = $("#matyaSprite");
  spr.classList.remove("mode-cube", "mode-ship", "mode-ball", "mode-ufo");
  spr.classList.add("mode-" + (m === "cube" ? "cube" : m));
}

/* NO AUDIO — fully silent chapter */

const cv = $("#cv");
const ctx = cv.getContext("2d");
let W = 0, H = 0, groundY = 0;
function resize() {
  W = cv.width = innerWidth;
  H = cv.height = innerHeight;
  groundY = H * 0.72;
}
addEventListener("resize", resize);
resize();

/* Player */
const pl = {
  x: 120, y: 0, vx: 0, vy: 0,
  w: 40, h: 52,
  onGround: false, dead: false, won: false,
  mode: "cube", // cube | ship | ball | ufo
  grav: 1, // 1 or -1 for ball
  speed: 4.2
};
function resetPlayer(x, y) {
  pl.x = x; pl.y = y; pl.vx = 0; pl.vy = 0;
  pl.onGround = false; pl.dead = false; pl.won = false;
  pl.grav = 1;
}

/* Level data helpers */
function solid(x, y, w, h) { return { type: "solid", x, y, w, h }; }
function spike(x, y, w = 28, h = 28) { return { type: "spike", x, y, w, h }; }
function pad(x, y, w, h) { return { type: "pad", x, y, w, h }; }
function portal(x, y, mode) { return { type: "portal", x, y, w: 36, h: 56, mode }; }
function check(x, y) { return { type: "check", x, y, w: 20, h: 60 }; }
function finish(x, y) { return { type: "finish", x, y, w: 40, h: 70 }; }
function decor(x, y, w, h, color) { return { type: "decor", x, y, w, h, color }; }

let level = { objs: [], length: 3000, bg: "#120820", accent: "#7c4dff", name: "" };
let camX = 0;
let holding = false;
let jumpBuffered = false;
let paused = false;
let running = false;
let particles = [];

function buildEp1() {
  const g = groundY;
  const objs = [];
  // ground segments
  objs.push(solid(0, g, 900, 200));
  objs.push(solid(1000, g, 400, 200));
  objs.push(solid(1500, g - 40, 200, 240));
  objs.push(solid(1800, g, 600, 200));
  objs.push(solid(2500, g, 500, 200));
  // platforms
  objs.push(pad(920, g - 50, 70, 16));
  objs.push(pad(1200, g - 90, 80, 16));
  objs.push(pad(1400, g - 50, 70, 16));
  // spikes mild
  objs.push(spike(1100, g - 28));
  objs.push(spike(1700, g - 28));
  objs.push(spike(2100, g - 28));
  objs.push(spike(2128, g - 28));
  // decor blocks
  for (let i = 0; i < 12; i++) {
    objs.push(decor(200 + i * 220, 40 + (i % 3) * 30, 24, 24, i % 2 ? "#7c4dff" : "#ff4d9a"));
  }
  objs.push(finish(2800, g - 70));
  level = { objs, length: 3000, bg: "#0d0620", accent: "#7c4dff", name: "Мир геометрии", auto: false };
  resetPlayer(80, g - pl.h - 2);
  pl.mode = "cube"; setMode("cube");
}

function buildEp2() {
  const g = groundY;
  const objs = [];
  let x = 0;
  // continuous segments with small jump gaps (fair)
  const segs = [
    { w: 420, dy: 0 },
    { w: 60, gap: 45 },   // small gap
    { w: 280, dy: 0, spike: true },
    { w: 55, gap: 50 },
    { w: 220, dy: 0 },
    { w: 200, dy: -45 },  // raised
    { w: 160, dy: -45, check: true },
    { w: 50, gap: 48 },
    { w: 300, dy: 0, spike2: true },
    { w: 180, dy: -55 },
    { w: 200, dy: 0 },
    { w: 350, dy: 0 }
  ];
  segs.forEach(s => {
    if (s.gap) { x += s.gap; return; }
    const dy = s.dy || 0;
    objs.push(solid(x, g + dy, s.w, 240 - dy));
    if (s.spike) objs.push(spike(x + s.w * 0.55, g + dy - 28));
    if (s.spike2) {
      objs.push(spike(x + 80, g + dy - 28));
      objs.push(spike(x + 108, g + dy - 28));
    }
    if (s.check) objs.push(check(x + 20, g + dy - 60));
    x += s.w;
  });
  objs.push(finish(x + 30, g - 70));
  objs.push(decor(500, 80, 30, 30, "#00e5ff"));
  objs.push(decor(900, 60, 20, 20, "#ff4d9a"));
  objs.push(decor(1400, 100, 28, 28, "#ffe566"));
  level = { objs, length: x + 200, bg: "#100828", accent: "#00e5ff", name: "Прыжок в неизвестность", auto: true };
  resetPlayer(60, g - pl.h - 2);
  pl.mode = "cube"; setMode("cube");
  st.checkpoint = 0; save();
}

function buildEp3() {
  const g = groundY;
  const objs = [];
  let x = 0;
  // intro cube
  objs.push(solid(0, g, 350, 200));
  objs.push(spike(280, g - 28));
  x = 350;
  // ship portal
  objs.push(portal(x + 20, g - 56, "ship"));
  objs.push(solid(x, g, 100, 200));
  x += 100;
  // ship corridor
  objs.push(solid(x, g + 40, 700, 160)); // floor lower feel
  objs.push(solid(x, 0, 700, 80)); // ceiling
  objs.push(solid(x + 150, g - 80, 40, 40));
  objs.push(solid(x + 320, 120, 40, 50));
  objs.push(solid(x + 480, g - 100, 40, 40));
  objs.push(check(x + 600, g - 50));
  x += 700;
  // ball portal
  objs.push(portal(x + 10, g - 56, "ball"));
  objs.push(solid(x, g, 120, 200));
  x += 120;
  // ball section
  objs.push(solid(x, g, 500, 200));
  objs.push(solid(x, 0, 500, 70));
  objs.push(spike(x + 180, g - 28));
  objs.push(spike(x + 320, 70));
  objs.push(check(x + 420, g - 50));
  x += 500;
  // ufo
  objs.push(portal(x + 10, g - 56, "ufo"));
  objs.push(solid(x, g, 100, 200));
  x += 100;
  objs.push(solid(x, g + 20, 550, 180));
  objs.push(solid(x + 100, g - 120, 50, 20));
  objs.push(solid(x + 250, g - 160, 50, 20));
  objs.push(solid(x + 400, g - 100, 50, 20));
  x += 550;
  objs.push(solid(x, g, 300, 200));
  objs.push(finish(x + 180, g - 70));
  level = { objs, length: x + 350, bg: "#061428", accent: "#00bcd4", name: "За пределами гравитации", auto: true };
  resetPlayer(50, g - pl.h - 2);
  pl.mode = "cube"; setMode("cube");
}

function buildEp4() {
  const g = groundY;
  const objs = [];
  let x = 0;
  objs.push(solid(0, g, 280, 200));
  x = 280;
  // vanishing feel — staggered pads
  for (let i = 0; i < 8; i++) {
    const yy = g - (i % 2) * 50 - 10;
    objs.push(pad(x, yy, 70, 14));
    if (i % 3 === 2) objs.push(spike(x + 20, yy - 28));
    x += 95;
  }
  objs.push(solid(x, g, 150, 200));
  objs.push(portal(x + 40, g - 56, "ball"));
  x += 150;
  objs.push(solid(x, g, 400, 200));
  objs.push(solid(x, 0, 400, 60));
  objs.push(spike(x + 100, g - 28));
  objs.push(spike(x + 250, 60));
  x += 400;
  objs.push(solid(x, g - 30, 200, 230));
  objs.push(check(x + 40, g - 80));
  x += 200;
  // false paths
  objs.push(pad(x, g - 80, 60, 12));
  objs.push(pad(x + 90, g - 140, 60, 12));
  objs.push(pad(x + 180, g - 60, 60, 12));
  x += 280;
  objs.push(solid(x, g, 350, 200));
  objs.push(finish(x + 220, g - 70));
  // terminal marker as finish interaction zone
  level = { objs, length: x + 400, bg: "#1a0520", accent: "#ef5350", name: "Искажение", auto: true, glitch: true };
  resetPlayer(40, g - pl.h - 2);
  pl.mode = "cube"; setMode("cube");
}

function buildEp5() {
  const g = groundY;
  const objs = [];
  let x = 0;
  // cube
  objs.push(solid(0, g, 400, 200));
  objs.push(spike(200, g - 28)); objs.push(spike(228, g - 28));
  objs.push(pad(320, g - 70, 60, 12));
  x = 400;
  objs.push(portal(x + 10, g - 56, "ship"));
  objs.push(solid(x, g, 80, 200));
  x += 80;
  objs.push(solid(x, g + 30, 600, 170));
  objs.push(solid(x, 0, 600, 90));
  objs.push(solid(x + 200, g - 70, 36, 36));
  objs.push(solid(x + 400, 130, 36, 40));
  objs.push(check(x + 520, g - 40));
  x += 600;
  objs.push(portal(x + 10, g - 56, "ball"));
  objs.push(solid(x, g, 80, 200));
  x += 80;
  objs.push(solid(x, g, 450, 200));
  objs.push(solid(x, 0, 450, 70));
  objs.push(spike(x + 150, g - 28));
  objs.push(spike(x + 300, 70));
  objs.push(check(x + 380, g - 50));
  x += 450;
  objs.push(portal(x + 10, g - 56, "ufo"));
  objs.push(solid(x, g, 80, 200));
  x += 80;
  objs.push(solid(x, g + 10, 500, 190));
  objs.push(solid(x + 80, g - 110, 48, 14));
  objs.push(solid(x + 200, g - 150, 48, 14));
  objs.push(solid(x + 340, g - 90, 48, 14));
  x += 500;
  // mixed final
  objs.push(portal(x + 10, g - 56, "cube"));
  objs.push(solid(x, g, 100, 200));
  x += 100;
  objs.push(solid(x, g, 200, 200));
  objs.push(spike(x + 60, g - 28));
  objs.push(pad(x + 120, g - 80, 55, 12));
  x += 220;
  objs.push(solid(x, g - 20, 400, 220));
  objs.push(finish(x + 280, g - 90));
  level = { objs, length: x + 450, bg: "#050518", accent: "#ffe566", name: "Последний уровень", auto: true };
  resetPlayer(40, g - pl.h - 2);
  pl.mode = "cube"; setMode("cube");
}

function buildEp6() {
  const g = groundY;
  const objs = [];
  objs.push(solid(0, g, 2000, 200));
  for (let i = 0; i < 10; i++) {
    objs.push(decor(150 + i * 180, 60 + (i % 4) * 25, 22 + (i % 3) * 8, 22, ["#7c4dff", "#ff4d9a", "#00e5ff", "#69f0ae", "#ffe566"][i % 5]));
  }
  // minecraft hint blocks at end
  objs.push(decor(1600, g - 40, 36, 36, "#8B8B8B"));
  objs.push(decor(1640, g - 40, 36, 36, "#7d9b4e"));
  objs.push(decor(1680, g - 40, 36, 36, "#8B8B8B"));
  objs.push(decor(1640, g - 76, 36, 36, "#6b8e23"));
  objs.push(finish(1850, g - 70));
  level = { objs, length: 2100, bg: "#0a1520", accent: "#69f0ae", name: "За пределами уровня", auto: false };
  resetPlayer(80, g - pl.h - 2);
  pl.mode = "cube"; setMode(null);
}

/* Physics */
function jump() {
  if (pl.dead || pl.won || paused || !running) return;
  if (pl.mode === "cube" || !pl.mode) {
    if (pl.onGround) {
      pl.vy = -11.5;
      pl.onGround = false;
    } else {
      jumpBuffered = true;
      setTimeout(() => { jumpBuffered = false; }, 120);
    }
  } else if (pl.mode === "ball") {
    pl.grav *= -1;
    pl.vy = pl.grav * 2.5;
  } else if (pl.mode === "ufo") {
    pl.vy = -8.5;
  }
  // ship: hold Space / touch
}

function rectHit(ax, ay, aw, ah, b) {
  return ax < b.x + b.w && ax + aw > b.x && ay < b.y + b.h && ay + ah > b.y;
}

function die() {
  if (pl.dead || pl.won) return;
  pl.dead = true;
  // particles
  for (let i = 0; i < 14; i++) {
    particles.push({
      x: pl.x + pl.w / 2, y: pl.y + pl.h / 2,
      vx: (Math.random() - 0.5) * 8, vy: (Math.random() - 0.5) * 8,
      life: 30 + Math.random() * 20, color: "#ff4d9a"
    });
  }
  setTimeout(() => {
    // respawn at checkpoint
    const checks = level.objs.filter(o => o.type === "check");
    let rx = 60, ry = groundY - pl.h - 2;
    if (st.checkpoint > 0 && checks[st.checkpoint - 1]) {
      const c = checks[st.checkpoint - 1];
      rx = c.x; ry = c.y;
    }
    resetPlayer(rx, ry);
    pl.mode = "cube";
    setMode(level.auto ? "cube" : null);
    // restore mode from last portal before checkpoint roughly
    camX = Math.max(0, pl.x - W * 0.3);
  }, 500);
}

function winLevel() {
  if (pl.won) return;
  pl.won = true;
  running = false;
  $("#matyaSprite").classList.add("happy");
  setTimeout(() => onLevelComplete(), 600);
}

async function onLevelComplete() {
  const stage = st.stage;
  if (stage === "ep1") {
    st.stage = "ep2"; setEp(2); save();
    setGoal("Space / тап — прыжок · A/D — скорость");
    $("#hintBar").hidden = false;
    $("#hintBar").textContent = "Автобег → · Space/тап/W — прыжок · A замедлить · D ускорить";
    startLevel(buildEp2);
  } else if (stage === "ep2") {
    st.ep2Done = true; st.stage = "ep3"; setEp(3); save();
    setGoal("Корабль · Шар · НЛО — три режима");
    $("#hintBar").textContent = "SHIP: удерживай · BALL: тап = гравитация · UFO: тап = импульс";
    startLevel(buildEp3);
  } else if (stage === "ep3") {
    st.ep3Done = true; st.stage = "ep4"; setEp(4); save();
    setGoal("Пройди зону искажения до терминала");
    $("#hintBar").textContent = "Мир глючит — осторожнее с шипами";
    startLevel(buildEp4);
  } else if (stage === "ep4") {
    st.ep4Done = true;
    showTerminal();
  } else if (stage === "ep5") {
    st.ep5Done = true; st.stage = "ep6"; setEp(6); save();
    setGoal("Осмотри мир и иди к новому проходу");
    $("#hintBar").textContent = "A/D — ходить · дойди до портала впереди";
    setMode(null);
    startLevel(buildEp6);
  } else if (stage === "ep6") {
    await fade(true);
    st.stage = "end"; save();
    $("#end").hidden = false;
    await fade(false);
  }
}

function showTerminal() {
  running = false;
  $("#overlay").hidden = false;
  $("#panelContent").innerHTML = `
    <h3>WORLD STATUS: UNSTABLE</h3>
    <p>GEOMETRY ERROR: DETECTED</p>
    <p>UNKNOWN SIGNAL: ACTIVE</p>
    <p>PLAYER: MATYA</p>
    <p style="margin-top:10px;color:#ffe566">Искажение связано с межпространственной сетью…</p>
    <button class="act" id="goEp5">Последний уровень</button>`;
  $("#goEp5").onclick = () => {
    $("#overlay").hidden = true;
    st.stage = "ep5"; setEp(5); save();
    setGoal("Составной уровень: все режимы → ядро");
    $("#hintBar").textContent = "Контрольные точки сохраняют прогресс";
    startLevel(buildEp5);
  };
}

function startLevel(builder) {
  builder();
  camX = 0;
  particles = [];
  running = true;
  $("#matyaSprite").classList.remove("happy", "scared");
  st.checkpoint = 0;
}

function pressed(...list) {
  return list.some(k => keys[k]);
}

function update() {
  if (!running || paused || pl.dead || pl.won) return;

  // horizontal — A/D and arrows always work
  const left = pressed("a", "A", "ArrowLeft", "ф", "Ф"); // RU layout too
  const right = pressed("d", "D", "ArrowRight", "в", "В");
  if (level.auto) {
    // auto-run forward, but player can slow/stop/nudge with A/D
    pl.vx = pl.speed;
    if (left) pl.vx = Math.max(0.8, pl.speed * 0.35); // slow down, don't go back off-screen much
    if (right) pl.vx = pl.speed * 1.35;
  } else {
    pl.vx = 0;
    if (left) pl.vx = -pl.speed;
    if (right) pl.vx = pl.speed;
  }

  // vertical physics by mode
  const gravStr = pl.mode === "ship" ? 0.28 : pl.mode === "ufo" ? 0.35 : 0.55;
  if (pl.mode === "ship") {
    if (holding) pl.vy -= 0.55;
    else pl.vy += gravStr;
    pl.vy = Math.max(-7, Math.min(7, pl.vy));
  } else if (pl.mode === "ball") {
    pl.vy += gravStr * pl.grav;
  } else {
    pl.vy += gravStr;
    if (pl.vy > 14) pl.vy = 14;
  }

  // move X then resolve, then Y then resolve (stable platforming)
  pl.x += pl.vx;
  resolveHits("x");
  pl.y += pl.vy;
  pl.onGround = false;
  resolveHits("y");

  // triggers (portals, spikes, finish, checks) — after position settled
  for (const o of level.objs) {
    if (o.type === "spike") {
      if (rectHit(pl.x + 8, pl.y + 8, pl.w - 16, pl.h - 16, o)) die();
    } else if (o.type === "portal") {
      if (rectHit(pl.x, pl.y, pl.w, pl.h, o) && pl.mode !== o.mode) {
        pl.mode = o.mode;
        setMode(o.mode);
        pl.vy = 0;
        pl.grav = 1;
      }
    } else if (o.type === "check") {
      if (rectHit(pl.x, pl.y, pl.w, pl.h, o)) {
        const idx = level.objs.filter(x => x.type === "check").indexOf(o) + 1;
        if (idx > st.checkpoint) { st.checkpoint = idx; save(); toast("Чекпоинт " + idx); }
      }
    } else if (o.type === "finish") {
      if (rectHit(pl.x, pl.y, pl.w, pl.h, o)) winLevel();
    }
  }

  if (pl.y > H + 40 || pl.y < -100) die();

  camX = Math.max(0, Math.min(Math.max(0, level.length - W), pl.x - W * 0.35));

  const spr = $("#matyaSprite");
  spr.style.left = (pl.x - camX + pl.w / 2) + "px";
  spr.style.top = (pl.y + pl.h) + "px";
  spr.classList.toggle("flip", pl.grav < 0 && pl.mode === "ball");
  spr.classList.toggle("walk", Math.abs(pl.vx) > 0.5 && pl.onGround);
  spr.classList.toggle("jump", !pl.onGround);
}

function resolveHits(axis) {
  for (const o of level.objs) {
    if (o.type !== "solid" && o.type !== "pad") continue;
    if (!rectHit(pl.x, pl.y, pl.w, pl.h, o)) continue;
    if (axis === "x") {
      if (pl.vx > 0) pl.x = o.x - pl.w;
      else if (pl.vx < 0) pl.x = o.x + o.w;
      pl.vx = 0;
    } else {
      if (pl.vy > 0) {
        pl.y = o.y - pl.h;
        pl.vy = 0;
        pl.onGround = true;
        if (jumpBuffered && pl.mode === "cube") {
          jumpBuffered = false;
          pl.vy = -11.5;
          pl.onGround = false;
        }
      } else if (pl.vy < 0) {
        pl.y = o.y + o.h;
        pl.vy = 0;
        if (pl.mode === "ball" && pl.grav < 0) pl.onGround = true;
      }
    }
  }
}

function draw() {
  // background
  ctx.fillStyle = level.bg || "#0b0b18";
  ctx.fillRect(0, 0, W, H);
  // parallax grid
  ctx.strokeStyle = "rgba(255,255,255,0.04)";
  ctx.lineWidth = 1;
  const off = camX * 0.3;
  for (let x = -((off | 0) % 40); x < W; x += 40) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
  }
  for (let y = 0; y < H; y += 40) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }
  // glow orbs
  if (level.glitch && Math.random() > 0.92) {
    ctx.fillStyle = "rgba(239,83,83,0.08)";
    ctx.fillRect(0, 0, W, H);
  }

  for (const o of level.objs) {
    const x = o.x - camX;
    if (x + o.w < -20 || x > W + 20) continue;
    if (o.type === "solid" || o.type === "pad") {
      ctx.fillStyle = o.type === "pad" ? level.accent : "#2a1a4a";
      ctx.strokeStyle = "#000";
      ctx.lineWidth = 3;
      roundRect(x, o.y, o.w, o.h, 4);
      ctx.fill(); ctx.stroke();
      // top highlight
      ctx.fillStyle = "rgba(255,255,255,0.12)";
      ctx.fillRect(x + 2, o.y + 2, o.w - 4, 5);
    } else if (o.type === "spike") {
      ctx.fillStyle = "#e8eaf6";
      ctx.strokeStyle = "#000";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, o.y + o.h);
      ctx.lineTo(x + o.w / 2, o.y);
      ctx.lineTo(x + o.w, o.y + o.h);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    } else if (o.type === "portal") {
      const colors = { ship: "#00e5ff", ball: "#ffeb3b", ufo: "#69f0ae", cube: "#ff4d9a" };
      ctx.fillStyle = colors[o.mode] || "#fff";
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.ellipse(x + o.w / 2, o.y + o.h / 2, o.w / 2, o.h / 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = "#000";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = "#000";
      ctx.font = "9px Press Start 2P";
      ctx.fillText(o.mode[0].toUpperCase(), x + 10, o.y + o.h / 2 + 3);
    } else if (o.type === "check") {
      ctx.fillStyle = st.checkpoint >= level.objs.filter(z => z.type === "check").indexOf(o) + 1 ? "#69f0ae" : "#fff59d";
      ctx.fillRect(x + 6, o.y, 8, o.h);
      ctx.strokeStyle = "#000"; ctx.lineWidth = 2; ctx.strokeRect(x + 6, o.y, 8, o.h);
    } else if (o.type === "finish") {
      ctx.fillStyle = "#69f0ae";
      ctx.strokeStyle = "#000";
      ctx.lineWidth = 3;
      roundRect(x, o.y, o.w, o.h, 6);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#000";
      ctx.font = "10px Press Start 2P";
      ctx.fillText("END", x + 4, o.y + o.h / 2 + 4);
    } else if (o.type === "decor") {
      ctx.fillStyle = o.color;
      ctx.strokeStyle = "#000";
      ctx.lineWidth = 2;
      ctx.fillRect(x, o.y, o.w, o.h);
      ctx.strokeRect(x, o.y, o.w, o.h);
    }
  }

  // particles
  particles.forEach(p => {
    p.x += p.vx; p.y += p.vy; p.life--;
    ctx.globalAlpha = Math.max(0, p.life / 40);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - camX, p.y, 5, 5);
    ctx.globalAlpha = 1;
  });
  particles = particles.filter(p => p.life > 0);

  // death flash
  if (pl.dead) {
    ctx.fillStyle = "rgba(255,50,80,0.15)";
    ctx.fillRect(0, 0, W, H);
  }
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

function loop() {
  update();
  draw();
  requestAnimationFrame(loop);
}

/* Input */
const keys = {};
function setKey(e, down) {
  keys[e.key] = down;
  keys[e.code] = down;
  if (e.key.length === 1) {
    keys[e.key.toLowerCase()] = down;
    keys[e.key.toUpperCase()] = down;
  }
  // map common codes
  if (e.code === "KeyA") keys.a = keys.A = down;
  if (e.code === "KeyD") keys.d = keys.D = down;
  if (e.code === "KeyW") keys.w = keys.W = down;
  if (e.code === "KeyS") keys.s = keys.S = down;
  if (e.code === "ArrowLeft") keys.ArrowLeft = down;
  if (e.code === "ArrowRight") keys.ArrowRight = down;
  if (e.code === "ArrowUp") keys.ArrowUp = down;
}
function isJumpKey(e) {
  return e.code === "Space" || e.key === " " || e.code === "ArrowUp" || e.key === "ArrowUp" ||
    e.code === "KeyW" || e.key === "w" || e.key === "W" || e.key === "ц" || e.key === "Ц";
}
function bindInput() {
  addEventListener("keydown", e => {
    setKey(e, true);
    if (isJumpKey(e)) {
      e.preventDefault();
      if (!e.repeat) { holding = true; jump(); }
      else holding = true;
    }
    if (e.key === "Escape" || e.code === "Escape") togglePause();
  });
  addEventListener("keyup", e => {
    setKey(e, false);
    if (isJumpKey(e)) holding = false;
  });
  // blur safety — release keys
  addEventListener("blur", () => {
    for (const k of Object.keys(keys)) keys[k] = false;
    holding = false;
  });
  addEventListener("mousedown", e => {
    if (e.button === 0 && running && !paused) {
      // don't jump if clicking UI
      if (e.target.closest && e.target.closest(".ov, .box, .panel, .act, #menu, #pause, #end, #overlay")) return;
      holding = true;
      jump();
    }
  });
  addEventListener("mouseup", () => { holding = false; });
  const tj = $("#touchJump");
  tj.addEventListener("pointerdown", e => {
    e.preventDefault();
    holding = true;
    jump();
  });
  tj.addEventListener("pointerup", () => { holding = false; });
  tj.addEventListener("pointercancel", () => { holding = false; });
  tj.addEventListener("pointerleave", () => { holding = false; });
}

function togglePause() {
  if (!running && !paused) return;
  paused = !paused;
  $("#pause").hidden = !paused;
}

async function play() {
  document.body.classList.toggle("no-anim", !st.anim);
  $("#gameWrap").hidden = false;
  $("#touchJump").hidden = false;
  if (st.stage === "end") { $("#end").hidden = false; return; }
  if (st.stage === "new") st.stage = "ep1";
  setEp(ORDER.indexOf(st.stage) + 1 || 1);
  await fade(true);
  await fade(false);

  if (st.stage === "ep1") {
    setGoal("Осмотри мир · A/D ходить · Space прыжок · дойди до END");
    $("#hintBar").hidden = false;
    $("#hintBar").textContent = "A/D — ходьба · Space / тап — прыжок · дойди до зелёного END";
    startLevel(buildEp1);
  } else if (st.stage === "ep2") {
    setGoal("Space / тап — прыжок · A/D — скорость");
    $("#hintBar").hidden = false;
    $("#hintBar").textContent = "Автобег → · Space/тап/W — прыжок · A замедлить · D ускорить";
    startLevel(buildEp2);
  } else if (st.stage === "ep3") {
    setGoal("Три режима: корабль, шар, НЛО");
    $("#hintBar").hidden = false;
    startLevel(buildEp3);
  } else if (st.stage === "ep4") {
    setGoal("Зона искажения");
    startLevel(buildEp4);
  } else if (st.stage === "ep5") {
    setGoal("Финальный составной уровень");
    startLevel(buildEp5);
  } else if (st.stage === "ep6") {
    setGoal("Новый проход впереди");
    $("#hintBar").hidden = false;
    $("#hintBar").textContent = "A/D — ходить · дойди до END";
    startLevel(buildEp6);
  }
}

function restart() {
  st = { stage: "new", anim: st.anim, ep2Done: false, ep3Done: false, ep4Done: false, ep5Done: false, checkpoint: 0 };
  save(); location.reload();
}

function init() {
  bindInput();
  loop();
  $("#oAnim").checked = st.anim;
  $("#oAnim").onchange = e => { st.anim = e.target.checked; document.body.classList.toggle("no-anim", !st.anim); save(); };
  const res = ORDER.includes(st.stage);
  $("#bStart").textContent = st.stage === "end" ? "Финал" : res && st.stage !== "ep1" ? "Продолжить" : "Начать";
  $("#bNew").hidden = st.stage === "new";
  $("#bStart").onclick = () => { $("#menu").hidden = true; play(); };
  $("#bNew").onclick = restart;
  $("#bAgain").onclick = restart;
  $("#bMenu").onclick = () => { location.href = "../index.html"; };
  $("#bNext").onclick = () => { location.href = "../chapter33/index.html"; };
  $("#bResume").onclick = () => { paused = false; $("#pause").hidden = true; };
  $("#bRestartEp").onclick = () => {
    paused = false; $("#pause").hidden = true;
    if (st.stage === "ep1") startLevel(buildEp1);
    else if (st.stage === "ep2") startLevel(buildEp2);
    else if (st.stage === "ep3") startLevel(buildEp3);
    else if (st.stage === "ep4") startLevel(buildEp4);
    else if (st.stage === "ep5") startLevel(buildEp5);
    else startLevel(buildEp6);
  };
}
init();
