"use strict";
const $ = s => document.querySelector(s);
const KEY = "matya-ch5", STK = "matya-stickers";
const B = "Губка Боб", P = "Патрик", M = "Матя", S = "Сквидвард";
const ORDER = ["intro", "tower", "mg1", "mg2", "mg3", "reveal"];
let st = { stage: "new", anim: true, snd: true };
try { st = { ...st, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { /* нет сохранения */ }
if (!ORDER.includes(st.stage) && !["new", "end"].includes(st.stage)) st.stage = "intro";
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* ok */ } };
const wait = ms => new Promise(r => setTimeout(r, document.body.classList.contains("no-anim") ? Math.min(ms, 280) : ms));
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function toast(t) { const e = $("#toast"); e.textContent = t; e.classList.add("show"); setTimeout(() => e.classList.remove("show"), 2600); }

/* ---------- звук ---------- */
let ac;
function audio() { if (!st.snd) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === "suspended") ac.resume(); } catch { ac = null; } }
function tone(f, dur = .15, type = "sine", vol = .1) {
  if (!ac || !st.snd) return;
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.value = f; g.gain.value = vol; g.gain.exponentialRampToValueAtTime(.0001, ac.currentTime + dur);
  o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + dur);
}
const ding = () => { tone(880, .5); setTimeout(() => tone(1320, .6), 120); };
const buzz = () => tone(110, .35, "sawtooth", .08);
const click = () => tone(420, .08, "square", .06);
const tickSnd = () => tone(600, .05, "triangle", .05);

/* ---------- камера и сцены ---------- */
function fit() {
  const por = innerHeight > innerWidth;
  document.querySelectorAll(".panel svg,#cast").forEach(s => {
    s.setAttribute("viewBox", por ? "300 0 1000 900" : "0 0 1600 900");
    s.setAttribute("preserveAspectRatio", por ? "xMidYMax meet" : "xMidYMid slice");
  });
}
const cam = i => { $("#world").style.transform = `translateX(${-i * 50}%)`; };
const bubble = (html, ms = 3800) => { const b = $("#bub"); b.innerHTML = html; b.hidden = false; clearTimeout(bubble.t); bubble.t = setTimeout(() => b.hidden = true, ms); };
const say1 = (who, t) => bubble(`<b>${who}:</b> ${t}`);
const pos = (id, x) => $(id).style.transform = `translate(${x}px,840px)`;
const moveB = x => pos("#bobG", x), moveP = x => pos("#patG", x), moveS = x => pos("#sqG", x);
function shake(el) { el.classList.remove("shake"); void el.offsetWidth; el.classList.add("shake"); }

/* ---------- лица ---------- */
const BM = { happy: "M-42 -240Q0 -190 42 -240Q0 -222 -42 -240Z", worried: "M-36 -220Q0 -250 36 -220Q0 -230 -36 -220Z", sad: "M-36 -214Q0 -252 36 -214Q0 -230 -36 -214Z", wow: "M-20 -246Q0 -190 20 -246Q0 -256 -20 -246Z" };
const PM = { happy: "M-30 -250Q0 -215 30 -250Q0 -238 -30 -250Z", worried: "M-26 -238Q0 -256 26 -238Q0 -246 -26 -238Z", sad: "M-26 -238Q0 -256 26 -238Q0 -246 -26 -238Z", wow: "M-14 -252Q0 -222 14 -252Q0 -258 -14 -252Z" };
const SM = { happy: "M-28 -226Q0 -206 28 -226", worried: "M-30 -214Q0 -240 30 -214", sad: "M-30 -214Q0 -240 30 -214", wow: "M-12 -224Q0 -204 12 -224Q0 -232 -12 -224Z" };
const BR = { happy: 0, worried: 7, sad: 9, wow: -7 };
function face(who, ex) {
  if (who === B) { $("#bPath").setAttribute("d", BM[ex] || BM.happy); [...$("#bBrows").children].forEach((p, k) => { p.style.transformBox = "fill-box"; p.style.transformOrigin = "center"; p.style.transform = `rotate(${(k ? -1 : 1) * (BR[ex] || 0)}deg)`; }); }
  if (who === P) $("#pPath").setAttribute("d", PM[ex] || PM.happy);
  if (who === S) $("#sPath").setAttribute("d", SM[ex] || "M-30 -222Q0 -232 30 -222");
}

/* ---------- диалоги ---------- */
function say(who, ex, text) {
  return new Promise(resolve => {
    const d = $("#dlg"), t = $("#txt");
    $("#bub").hidden = true; d.hidden = false; d.className = who === M ? "matya" : who === P ? "pat" : who === S ? "sq" : "";
    $("#who").textContent = who; $("#nx").style.visibility = "hidden"; t.textContent = "";
    if (who !== M) face(who, ex);
    const mouth = who === B ? $("#bMouth") : who === P ? $("#pMouth") : who === S ? $("#sMouth") : null;
    $("#bobG").style.opacity = who === B || who === M ? 1 : .55;
    $("#patG").style.opacity = who === P || who === M ? 1 : .55;
    $("#sqG").style.opacity = who === S || who === M ? 1 : .55;
    if (mouth) mouth.classList.add("talk");
    let i = 0;
    const tick = () => {
      if (i < text.length) { t.textContent += text[i++]; tone(who === P ? 220 : who === S ? 180 : 340, .04, "triangle", .03); setTimeout(tick, 28 + Math.random() * 18); }
      else { if (mouth) mouth.classList.remove("talk"); $("#nx").style.visibility = "visible"; d.onclick = () => { d.onclick = null; d.hidden = true; resolve(); }; }
    };
    tick();
  });
}
function ask(opts) {
  return new Promise(resolve => {
    const c = $("#choices"); c.innerHTML = opts.map((o, i) => `<button class="act" data-i="${i}">${o}</button>`).join(""); c.hidden = false;
    c.onclick = e => { const b = e.target.closest("[data-i]"); if (!b) return; c.hidden = true; c.onclick = null; resolve(+b.dataset.i); };
  });
}
function setTray(title, html) {
  const t = $("#tray"); t.innerHTML = `<div class="tt">${title}</div>${html}<div class="pr" id="pr"></div>`; t.hidden = false; return t;
}
function hideTray() { $("#tray").hidden = true; }

function showScreenMsg(lines, ms = 4200) {
  return new Promise(resolve => {
    const el = $("#screenMsg"), scr = $("#scrLines");
    scr.innerHTML = lines.map(l => `<div class="line">${l}</div>`).join("");
    el.hidden = false;
    tone(660, .3, "sine", .08);
    setTimeout(() => { el.hidden = true; resolve(); }, ms);
  });
}

/* ---------- сцены ---------- */
function sceneIntro() {
  let h = `<rect x="-1600" y="-900" width="4800" height="2400" fill="url(#w)"/>`;
  h += `<g fill="#fff" opacity=".05"><polygon points="300,0 420,0 700,900 380,900"/><polygon points="1000,0 1100,0 1400,900 1100,900"/></g>`;
  // room / house remnant with big TV showing clocks
  h += `<rect x="200" y="80" width="1200" height="700" rx="8" fill="#3a2a18" stroke="#2a1a0a" stroke-width="10"/>`;
  h += `<rect x="240" y="120" width="1120" height="580" fill="#4a3520"/>`;
  // big TV
  h += `<g transform="translate(800,400)">
    <rect x="-200" y="-150" width="400" height="280" rx="14" fill="#1a1a1a" stroke="#111" stroke-width="8"/>
    <rect x="-180" y="-130" width="360" height="220" rx="6" fill="#050810"/>
    <g id="tvClock">
      <circle cx="0" cy="-20" r="70" fill="#0a1525" stroke="#c9a45c" stroke-width="6"/>
      <circle cx="0" cy="-20" r="4" fill="#c9a45c"/>
      <line id="tvH" x1="0" y1="-20" x2="0" y2="-50" stroke="#e8d48b" stroke-width="5" stroke-linecap="round"/>
      <line id="tvM" x1="0" y1="-20" x2="30" y2="-20" stroke="#9fe8ff" stroke-width="3" stroke-linecap="round"/>
      <text x="0" y="80" text-anchor="middle" fill="#9fe8ff" font-size="16" font-weight="900" font-family="Nunito">ЦЕНТРАЛЬНАЯ БАШНЯ</text>
    </g>
  </g>`;
  h += `<path d="M-1600 780Q0 740 400 780T1000 790T1600 780T3200 790V1500H-1600Z" fill="#2a1a0a"/>`;
  return h;
}

function sceneTower() {
  let h = `<rect x="-1600" y="-900" width="4800" height="2400" fill="url(#towerBg)"/>`;
  // stone walls
  h += `<rect x="40" y="40" width="1520" height="820" fill="#3a2a18" stroke="#2a1a0c" stroke-width="12"/>`;
  // arches / beams
  h += `<path d="M80 200Q400 80 800 200Q1200 80 1520 200" stroke="#5a3a1a" stroke-width="18" fill="none"/>`;
  h += `<rect x="780" y="40" width="40" height="200" fill="#5a3a1a"/>`;
  // big gears in background (decorative)
  h += `<g opacity=".35" fill="none" stroke="#8a6a3a" stroke-width="8">
    <circle cx="220" cy="280" r="90"/><circle cx="220" cy="280" r="50"/>
    <circle cx="1380" cy="320" r="110"/><circle cx="1380" cy="320" r="60"/>
    <circle cx="300" cy="600" r="70"/><circle cx="1300" cy="580" r="80"/>
  </g>`;
  // tooth marks on gears
  for (let a = 0; a < 360; a += 30) {
    const r = a * Math.PI / 180;
    h += `<circle cx="${220 + Math.cos(r)*100}" cy="${280 + Math.sin(r)*100}" r="8" fill="#8a6a3a" opacity=".4"/>`;
    h += `<circle cx="${1380 + Math.cos(r)*120}" cy="${320 + Math.sin(r)*120}" r="10" fill="#8a6a3a" opacity=".4"/>`;
  }
  // main clock face on wall
  h += `<g id="mainClock" transform="translate(800,280)">
    <circle r="130" fill="#0a1525" stroke="#c9a45c" stroke-width="12"/>
    <circle r="110" fill="none" stroke="#5a7a9a" stroke-width="2"/>
    <g fill="#a8c8d8" font-size="18" font-weight="900" font-family="Nunito" text-anchor="middle">
      <text x="0" y="-85">12</text><text x="70" y="-40">3</text><text x="0" y="95">6</text><text x="-70" y="-40">9</text>
    </g>
    <line id="mcH" x1="0" y1="0" x2="0" y2="-55" stroke="#e8d48b" stroke-width="8" stroke-linecap="round"/>
    <line id="mcM" x1="0" y1="0" x2="45" y2="0" stroke="#9fe8ff" stroke-width="5" stroke-linecap="round"/>
    <circle r="10" fill="#c9a45c"/>
  </g>`;
  // pendulum visual
  h += `<g id="pendVis" transform="translate(800,520)">
    <line x1="0" y1="0" x2="0" y2="160" stroke="#8a6a3a" stroke-width="6"/>
    <circle cy="180" r="28" fill="#c9a020" stroke="#8a6a3a" stroke-width="4"/>
  </g>`;
  // pipes / levers
  h += `<path d="M100 700H400M400 700V500M150 650H350" stroke="#5a6a7a" stroke-width="14" fill="none" stroke-linecap="round"/>`;
  h += `<path d="M1200 720H1500M1200 720V480" stroke="#5a6a7a" stroke-width="14" fill="none" stroke-linecap="round"/>`;
  // festive garland faint
  h += `<path d="M100 100 Q400 60 800 110 Q1200 60 1500 100" stroke="#5a3a2a" stroke-width="5" fill="none" opacity=".6"/>`;
  for (let i = 0; i < 10; i++) h += `<circle cx="${160 + i * 140}" cy="${90 + Math.sin(i)*15}" r="6" fill="${i%2?"#6a3a2a":"#5a4a20"}" opacity=".5"/>`;
  // floor
  h += `<path d="M-1600 780Q0 750 400 780T1000 790T1600 780T3200 790V1500H-1600Z" fill="#2a1808"/>`;
  // soft light rays
  h += `<g fill="#fff6a8" opacity=".06"><polygon points="700,0 900,0 1000,900 600,900"/></g>`;
  // bubbles
  for (let i = 0; i < 12; i++) h += `<circle cx="${120 + Math.random()*1360}" cy="${150 + Math.random()*500}" r="${2 + Math.random()*4}" fill="#9fe8ff" opacity=".15"/>`;
  return h;
}

const SCENES = [sceneIntro, sceneTower];
const showWorld = () => { $("#world").style.visibility = "visible"; $("#cast").style.visibility = "visible"; };

/* ---------- TV clock backward animation ---------- */
function animateTvClock(ms = 2800) {
  return new Promise(resolve => {
    const h = document.querySelector("#tvH"), m = document.querySelector("#tvM");
    if (!h || !m) { resolve(); return; }
    let angH = 30, angM = 90, steps = 0;
    const max = Math.floor(ms / 80);
    const tick = () => {
      angH -= 3; angM -= 7;
      h.setAttribute("transform", `rotate(${angH} 0 -20)`);
      m.setAttribute("transform", `rotate(${angM} 0 -20)`);
      tickSnd();
      steps++;
      if (steps < max) setTimeout(tick, 80);
      else resolve();
    };
    tick();
  });
}

/* ---------- Мини-игра 1: шестерёнки ---------- */
// sizes: s, m, l — slots need matching size in order left-to-right: m, s, l
const GEAR_SLOTS = ["md", "sm", "lg"]; // correct size for each slot
function miniGame1() {
  return new Promise(resolve => {
    let placed = [null, null, null]; // size placed in each slot
    let fails = 0;
    const poolSizes = shuffle(["sm", "md", "lg"]);

    const render = () => {
      const slotsHtml = GEAR_SLOTS.map((sz, i) => {
        const g = placed[i];
        return `<div class="slot-g ${sz}${g ? " filled" : ""}" data-slot="${i}" data-need="${sz}">
          ${g ? `<div class="gear ${g}${g ? " spin" : ""}" data-size="${g}">⚙</div>` : ""}
        </div>`;
      }).join("");
      const poolHtml = poolSizes.filter(s => !placed.includes(s)).map(s =>
        `<div class="gear ${s}" data-size="${s}" draggable="true">⚙</div>`
      ).join("");
      setTray("Соедини шестерёнки", `
        <div class="gear-board" id="slots">${slotsHtml}</div>
        <div class="pool" id="pool">${poolHtml || "<span style='opacity:.6'>Все шестерёнки на местах</span>"}</div>
        <div class="hint" id="hint"></div>
        <button class="act" id="bCheckG" style="margin-top:8px">Проверить</button>`);
      bindGears();
    };

    function bindGears() {
      let dragSize = null, dragFromSlot = null;

      const onDragStart = (el, size, fromSlot) => {
        dragSize = size; dragFromSlot = fromSlot;
        el.classList.add("drag");
      };
      const onDragEnd = el => el.classList.remove("drag");

      document.querySelectorAll("#pool .gear, #slots .gear").forEach(g => {
        const size = g.dataset.size;
        const parentSlot = g.closest("[data-slot]");
        const fromSlot = parentSlot ? +parentSlot.dataset.slot : null;
        g.addEventListener("dragstart", e => {
          onDragStart(g, size, fromSlot);
          e.dataTransfer.setData("text/plain", size);
          e.dataTransfer.effectAllowed = "move";
        });
        g.addEventListener("dragend", () => onDragEnd(g));
        // touch
        let sx = 0, sy = 0;
        g.addEventListener("touchstart", e => {
          if (e.touches.length !== 1) return;
          sx = e.touches[0].clientX; sy = e.touches[0].clientY;
          onDragStart(g, size, fromSlot);
        }, { passive: true });
        g.addEventListener("touchend", e => {
          onDragEnd(g);
          const t = e.changedTouches[0];
          if (!t) return;
          const el = document.elementFromPoint(t.clientX, t.clientY);
          const slot = el && el.closest("[data-slot]");
          if (slot) tryPlace(+slot.dataset.slot, size, fromSlot);
        });
      });

      document.querySelectorAll(".slot-g").forEach(sl => {
        sl.addEventListener("dragover", e => { e.preventDefault(); e.dataTransfer.dropEffect = "move"; });
        sl.addEventListener("drop", e => {
          e.preventDefault();
          const size = e.dataTransfer.getData("text/plain") || dragSize;
          if (size) tryPlace(+sl.dataset.slot, size, dragFromSlot);
        });
        // click-to-place from pool
        sl.addEventListener("click", () => {
          if (placed[+sl.dataset.slot]) return;
          const first = poolSizes.find(s => !placed.includes(s));
          if (first) tryPlace(+sl.dataset.slot, first, null);
        });
      });

      // click gear in pool to select then click slot — simpler mobile path
      let selected = null;
      document.querySelectorAll("#pool .gear").forEach(g => {
        g.addEventListener("click", () => {
          document.querySelectorAll("#pool .gear").forEach(x => x.style.outline = "");
          selected = g.dataset.size;
          g.style.outline = "3px solid #ffd93b";
        });
      });
      document.querySelectorAll(".slot-g").forEach(sl => {
        sl.addEventListener("click", () => {
          if (selected && !placed[+sl.dataset.slot]) {
            tryPlace(+sl.dataset.slot, selected, null);
            selected = null;
          }
        });
      });

      $("#bCheckG").onclick = () => {
        const ok = placed.every((sz, i) => sz === GEAR_SLOTS[i]);
        if (ok && placed.every(Boolean)) {
          ding();
          document.querySelectorAll(".gear").forEach(g => g.classList.add("spin"));
          $("#pr").textContent = "Механизм запущен!";
          face(B, "happy");
          setTimeout(() => { hideTray(); resolve(); }, 1200);
        } else {
          fails++;
          buzz();
          shake($("#tray"));
          document.querySelectorAll(".slot-g").forEach((sl, i) => {
            if (placed[i] && placed[i] !== GEAR_SLOTS[i]) sl.classList.add("wrong");
          });
          setTimeout(() => document.querySelectorAll(".slot-g").forEach(sl => sl.classList.remove("wrong")), 400);
          face(B, "worried");
          say1(B, pick(["Не те размеры… Попробуй ещё!", "Шестерёнки должны совпасть по размеру."]));
          if (fails >= 2) $("#hint").textContent = "Подсказка: средняя → маленькая → большая (слева направо)";
          if (fails >= 4) {
            // auto-correct soft
            placed = [...GEAR_SLOTS];
            render();
            $("#hint").textContent = "Почти! Проверь ещё раз.";
          }
        }
      };
    }

    function tryPlace(slotIdx, size, fromSlot) {
      if (fromSlot !== null && fromSlot !== undefined) placed[fromSlot] = null;
      // remove size from any other slot
      placed = placed.map(p => p === size ? null : p);
      placed[slotIdx] = size;
      click();
      render();
    }

    render();
  });
}

/* ---------- Мини-игра 2: настрой часы ---------- */
// Target synchronized time: 12:00
// Clock 0 starts at 10:00 (lags 2h) → need +2h
// Clock 1 starts at 13:00 (ahead 1h) → need -1h
// Clock 2 starts stopped at 03:00 → set to 12:00
function miniGame2() {
  return new Promise(resolve => {
    // store hours (0-11) and minutes (0 or 30 for simplicity — full hours mostly)
    let times = [
      { h: 10, m: 0 }, // lag 2
      { h: 13 % 12, m: 0 }, // 1 o'clock visually if 13→1, wait: 13:00 is 1:00 on 12h face. Better use 0-11.
      { h: 3, m: 0 }
    ];
    // Fix: use 12-hour values 0-11 where 0 = 12
    // Start: clock0 = 10, clock1 = 1 (13:00), clock2 = 3
    // Target all = 0 (12:00)
    times = [{ h: 10, m: 0 }, { h: 1, m: 0 }, { h: 3, m: 0 }];
    const TARGET = { h: 0, m: 0 };
    let fails = 0;

    const fmt = t => {
      const hh = t.h === 0 ? 12 : t.h;
      return `${String(hh).padStart(2, "0")}:${String(t.m).padStart(2, "0")}`;
    };
    const angH = t => (t.h % 12) * 30 + t.m * 0.5;
    const angM = t => t.m * 6;

    const render = () => {
      const html = times.map((t, i) => `
        <div class="clk" data-i="${i}">
          <div class="clk-time">${fmt(t)}</div>
          <div class="clk-face">
            <div class="hh" style="transform:rotate(${angH(t)}deg)"></div>
            <div class="mm" style="transform:rotate(${angM(t)}deg)"></div>
            <div class="dot"></div>
          </div>
          <div class="clk-ctrls">
            <button data-i="${i}" data-d="-1" aria-label="Минус час">−</button>
            <button data-i="${i}" data-d="1" aria-label="Плюс час">+</button>
          </div>
        </div>`).join("");
      setTray("Синхронизируй часы", `
        <p class="hint" style="margin-bottom:8px">Цель: все показывают <b>12:00</b><br>
        1-е отстают на 2 ч · 2-е спешат на 1 ч · 3-и остановились</p>
        <div class="clocks-row" id="clks">${html}</div>
        <div class="hint" id="hint2"></div>
        <button class="act" id="bCheckC" style="margin-top:10px">Проверить</button>`);
      document.querySelectorAll(".clk-ctrls button").forEach(btn => {
        btn.onclick = () => {
          const i = +btn.dataset.i, d = +btn.dataset.d;
          times[i].h = (times[i].h + d + 12) % 12;
          click();
          render();
        };
      });
      // also allow clicking face to +1 hour for touch ease
      document.querySelectorAll(".clk-face").forEach((f, i) => {
        f.onclick = () => { times[i].h = (times[i].h + 1) % 12; click(); render(); };
      });
      $("#bCheckC").onclick = check;
    };

    function check() {
      const ok = times.every(t => t.h === TARGET.h && t.m === TARGET.m);
      if (ok) {
        ding();
        document.querySelectorAll(".clk").forEach(c => c.classList.add("ok"));
        $("#pr").textContent = "Часы синхронизированы!";
        face(B, "happy");
        setTimeout(() => { hideTray(); resolve(); }, 1200);
      } else {
        fails++;
        buzz();
        shake($("#tray"));
        face(B, "worried");
        say1(B, pick(["Ещё не все совпали…", "Проверь каждый циферблат внимательно."]));
        if (fails >= 2) $("#hint2").textContent = "Нужно: 12:00 · 12:00 · 12:00. Кнопки ± меняют часы.";
        if (fails >= 4) {
          times = [{ h: 0, m: 0 }, { h: 0, m: 0 }, { h: 0, m: 0 }];
          render();
          $("#hint2").textContent = "Почти готово — нажми «Проверить».";
        }
      }
    }

    render();
  });
}

/* ---------- Мини-игра 3: маятник ---------- */
function miniGame3() {
  return new Promise(resolve => {
    let hits = 0, period = 1400, angle = 0, dir = 1, running = true, canHit = true;
    const MAX_HITS = 3;
    const ZONE = 12; // degrees from center considered "in zone"

    setTray("Поймай маятник", `
      <div class="pend-wrap" id="pendWrap">
        <div class="pend-bar" id="pendBar"></div>
        <div class="pend-bob" id="pendBob"></div>
        <div class="pend-zone" id="pendZone"></div>
      </div>
      <div class="hits" id="hitCount">Попаданий: 0 / ${MAX_HITS}</div>
      <button class="act" id="hitBtn">Стоп!</button>
      <div class="hint">Нажми, когда маятник в зелёной зоне</div>`);

    const bar = $("#pendBar");
    let start = performance.now();

    function frame(now) {
      if (!running) return;
      const t = (now - start) / period;
      // smooth pendulum: sin wave, amplitude ~55 deg
      angle = Math.sin(t * Math.PI * 2) * 55;
      bar.style.transform = `rotate(${angle}deg)`;
      // bob follows via bar transform origin
      const bob = $("#pendBob");
      if (bob) {
        const rad = angle * Math.PI / 180;
        bob.style.left = `calc(50% + ${Math.sin(rad) * 100}px)`;
        bob.style.bottom = `${8 + (1 - Math.cos(rad)) * 20}px`;
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);

    $("#hitBtn").onclick = () => {
      if (!canHit) return;
      canHit = false;
      const inZone = Math.abs(angle) <= ZONE;
      const zone = $("#pendZone");
      if (inZone) {
        hits++;
        ding();
        zone.classList.add("flash");
        setTimeout(() => zone.classList.remove("flash"), 300);
        $("#hitCount").textContent = `Попаданий: ${hits} / ${MAX_HITS}`;
        face(B, "happy");
        say1(B, pick(["Есть!", "Отлично!", "Ещё немного!"]));
        period = Math.max(900, period - 120); // slightly faster
        if (hits >= MAX_HITS) {
          running = false;
          $("#pr").textContent = "Главный механизм запущен!";
          setTimeout(() => { hideTray(); resolve(); }, 1000);
          return;
        }
      } else {
        buzz();
        shake($("#tray"));
        face(B, "worried");
        say1(B, pick(["Мимо! Попробуй ещё.", "Подожди центра…", "Почти!"]));
      }
      setTimeout(() => { canHit = true; }, 400);
    };
  });
}

/* ---------- финальное видение ---------- */
function showVision() {
  return new Promise(resolve => {
    const v = $("#vision");
    const screens = v.querySelector(".vision-screens");
    screens.innerHTML = Array.from({ length: 6 }, () => "<span></span>").join("");
    v.hidden = false;
    tone(140, .6, "sawtooth", .08);
    setTimeout(() => { v.hidden = true; resolve(); }, 3200);
  });
}

function animateMainClockForward() {
  return new Promise(resolve => {
    const h = document.querySelector("#mcH"), m = document.querySelector("#mcM");
    if (!h || !m) { resolve(); return; }
    let angH = -40, angM = 20, steps = 0;
    const tick = () => {
      angH += 4; angM += 9;
      h.setAttribute("transform", `rotate(${angH})`);
      m.setAttribute("transform", `rotate(${angM})`);
      tickSnd();
      steps++;
      if (steps < 20) setTimeout(tick, 70);
      else resolve();
    };
    tick();
  });
}

/* ---------- сюжет ---------- */
const STAGES = {
  async intro() {
    cam(0); moveB(420); moveP(900); moveS(1250); await wait(1400);
    await animateTvClock(2400);
    await say(B, "worried", "Матя, если это действительно часы центральной башни, нам нужно срочно туда попасть!");
    await say(P, "happy", "А если мы просто переведём их вперёд?");
    await say(S, "sad", "Патрик, это не настенные часы у тебя дома!");
    await say(B, "wow", "Телевизор гаснет… Похоже, путь один — к башне!");
    // TV fade
    const tv = document.querySelector("#tvClock");
    if (tv) { tv.style.transition = "opacity .8s"; tv.style.opacity = "0"; }
    await wait(1000);
    const c = await ask(["Бежим к башне!", "А вдруг там опасно?"]);
    if (c === 1) await say(B, "worried", "Может и опасно. Но Новый год сам себя не спасёт!");
    else await say(B, "happy", "Вперёд! Патрик, Сквидвард — за мной!");
    await say(P, "happy", "Я возьму печенье на всякий случай!");
  },

  async tower() {
    document.body.classList.add("tower");
    cam(1); moveB(480); moveP(820); moveS(1150); await wait(1800);
    await say(B, "wow", "Мы внутри… Смотри, какие огромные шестерёнки!");
    await say(P, "worried", "А маятник… он почти не двигается.");
    await say(S, "sad", "Всё здесь выглядит так, будто время само сдалось.");
    await say(B, "happy", "Кажется, механизм часов работает неправильно! Нам нужно его восстановить!");
  },

  async mg1() {
    cam(1); moveB(480); moveP(820); moveS(1150);
    await say(B, "happy", "Сначала шестерёнки. Поставь каждую на своё место по размеру!");
    await miniGame1();
    await say(B, "wow", "Слышишь? Часть механизма ожила!");
  },

  async mg2() {
    cam(1);
    await say(B, "happy", "Теперь циферблаты. Нужно выставить правильное время на всех трёх!");
    await say(P, "worried", "А какое время правильное, если часы идут назад?");
    await say(B, "happy", "Синхронизируем их на 12:00 — как будто Новый год вот-вот начнётся!");
    await miniGame2();
    await say(B, "happy", "Стрелки выровнялись. Остался главный маятник!");
  },

  async mg3() {
    cam(1);
    await say(P, "happy", "Я тоже могу! Я очень хорошо умею раскачиваться!");
    await say(B, "worried", "Патрик, пожалуйста, не трогай маятник!");
    await say(B, "happy", "Матя, лови момент — когда груз в зелёной зоне, жми «Стоп!»");
    await miniGame3();
    await say(B, "wow", "Получилось! Весь механизм ожил!");
  },

  async reveal() {
    cam(1); moveB(520); moveP(860); moveS(1180);
    await wait(600);
    // gears spin visual — main clock starts then freezes
    await animateMainClockForward();
    await wait(400);
    // freeze
    tone(90, .8, "sawtooth", .1);
    $("#glitch").textContent = "ВРЕМЕННАЯ ПОСЛЕДОВАТЕЛЬНОСТЬ НАРУШЕНА";
    $("#glitch").classList.add("on");
    $("#sym").classList.add("on");
    await wait(2800);
    $("#glitch").classList.remove("on");
    await wait(600);
    await say(B, "worried", "Матя… Кажется, эти часы не просто показывают время.");
    await say(S, "sad", "Великолепно. Теперь у нас ещё и проблемы со временем.");
    await showVision();
    await say(B, "wow", "Что это было? Комната… с кучей экранов и часов?");
    // clocks run forward, show date
    await animateMainClockForward();
    await showScreenMsg(["31 ДЕКАБРЯ"], 3200);
    $("#sym").classList.remove("on");
    await say(B, "sad", "31 декабря… Новый год всё ещё здесь. Но кто-то очень хочет, чтобы он не наступил.");
    await say(P, "worried", "Мне уже не до печенья…");
    await say(B, "happy", "Мы не сдадимся, Матя. Следующая остановка — туда, где прячется потерянное время!");
  }
};

function showEnd() {
  showWorld();
  $("#end").hidden = false;
  ding();
}

async function play() {
  try {
    audio();
    showWorld();
    if (st.stage === "end") return showEnd();
    if (st.stage === "new") st.stage = "intro";
    let from = ORDER.indexOf(st.stage);
    if (from < 0) { st.stage = "intro"; from = 0; }
    if (from >= 1) {
      document.body.classList.add("tower");
      cam(1);
    } else {
      cam(0);
    }
    for (let k = from; k < ORDER.length; k++) {
      st.stage = ORDER[k];
      save();
      await STAGES[ORDER[k]]();
    }
    st.stage = "end";
    save();
    showEnd();
  } catch (e) {
    console.error(e);
    toast("Что-то пошло не так. Обнови страницу — прогресс сохранён.");
  }
}

function restart() {
  st.stage = "new";
  save();
  location.reload();
}

function init() {
  SCENES.forEach((f, i) => {
    document.querySelectorAll(".panel svg")[i].innerHTML = f();
  });
  fit();
  addEventListener("resize", fit);
  const ap = () => document.body.classList.toggle("no-anim", !st.anim);
  ap();
  $("#oAnim").checked = st.anim;
  $("#oSnd").checked = st.snd;
  $("#oAnim").onchange = e => { st.anim = e.target.checked; ap(); save(); };
  $("#oSnd").onchange = e => { st.snd = e.target.checked; audio(); save(); };

  const res = ORDER.includes(st.stage) && st.stage !== "intro";
  $("#bStart").textContent = st.stage === "end" ? "Показать финал" : res ? "Продолжить" : "Начать";
  $("#bNew").hidden = st.stage === "new";
  $("#bStart").onclick = () => { $("#menu").hidden = true; play(); };
  $("#bNew").onclick = restart;
  $("#bAgain").onclick = restart;
  $("#bMenu").onclick = () => { location.href = "../index.html"; };
  $("#bNext").onclick = () => { location.href = "../chapter6/index.html"; };
}
init();