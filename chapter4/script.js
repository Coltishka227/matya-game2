"use strict";
const $ = s => document.querySelector(s);
const KEY = "matya-ch4", STK = "matya-stickers";
const B = "Губка Боб", P = "Патрик", M = "Матя", S = "Сквидвард";
const ORDER = ["intro", "house", "mg1", "mg2", "mg3", "warn"];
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
const sparkSnd = () => { tone(180, .12, "sawtooth", .07); setTimeout(() => tone(90, .2, "sawtooth", .05), 60); };

function collect(id) {
  let a = []; try { a = JSON.parse(localStorage.getItem(STK)) || []; } catch { /* пусто */ }
  if (!a.includes(id)) { a.push(id); try { localStorage.setItem(STK, JSON.stringify(a)); } catch { /* ok */ } }
}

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

/* ---------- построение сцен ---------- */
const ground = `<path d="M-1600 770Q0 720 400 770T1000 780T1600 760T3200 770V1500H-1600Z" fill="#2a3a4a"/><path d="M-1600 800Q300 750 700 810Q1100 860 1600 800Q2000 760 3200 810V1500H-1600Z" fill="#1a2838"/>`;
const groundLight = `<path d="M-1600 770Q0 720 400 770T1000 780T1600 760T3200 770V1500H-1600Z" fill="#f3d9a3"/><path d="M-1600 800Q300 750 700 810Q1100 860 1600 800Q2000 760 3200 810V1500H-1600Z" fill="#fbfeff"/>`;

function sceneSquare() {
  let h = `<rect x="-1600" y="-900" width="4800" height="2400" fill="url(#w)"/>`;
  h += `<g fill="#fff" opacity=".06"><polygon points="300,0 420,0 700,900 380,900"/><polygon points="1000,0 1100,0 1400,900 1100,900"/></g>`;
  // dark buildings
  h += `<ellipse cx="180" cy="660" rx="70" ry="90" fill="#3a2a40"/><circle cx="180" cy="630" r="18" fill="#1a3040"/>`;
  h += `<rect x="620" y="560" width="70" height="120" rx="12" fill="#4a3a20"/><rect x="635" y="585" width="40" height="30" rx="8" fill="#1a3040"/>`;
  h += `<ellipse cx="1050" cy="640" rx="65" ry="75" fill="#2a2a50"/><circle cx="1050" cy="620" r="16" fill="#1a3040"/>`;
  h += `<ellipse cx="1450" cy="650" rx="80" ry="90" fill="#4a2a30"/><circle cx="1450" cy="625" r="18" fill="#1a3040"/>`;
  // dark garlands
  h += `<path d="M100 420 Q400 380 700 430 Q1000 390 1300 440 Q1500 410 1550 450" stroke="#2a3a4a" stroke-width="6" fill="none"/>`;
  for (let i = 0; i < 12; i++) {
    const x = 180 + i * 120;
    h += `<circle cx="${x}" cy="${400 + Math.sin(i) * 20}" r="7" fill="#1a2535" opacity=".7"/>`;
  }
  // stage / podium remnant
  h += `<rect x="550" y="700" width="500" height="30" rx="6" fill="#2a3545"/><rect x="580" y="670" width="440" height="30" rx="4" fill="#1a2535"/>`;
  // big screen (off then can light)
  h += `<g id="bigScreen"><rect x="620" y="280" width="360" height="220" rx="12" fill="#0a1018" stroke="#2a3a50" stroke-width="10"/>
    <rect x="640" y="300" width="320" height="180" rx="4" fill="#050810"/>
    <g id="scrContent" opacity="0">
      <circle cx="800" cy="370" r="36" fill="none" stroke="#9fe8ff" stroke-width="4"/>
      <path d="M800 340L824 400H776Z" fill="none" stroke="#9fe8ff" stroke-width="3"/>
      <circle cx="800" cy="380" r="6" fill="#9fe8ff"/>
      <text x="800" y="440" text-anchor="middle" fill="#9fe8ff" font-size="18" font-weight="900" font-family="Nunito">СИГНАЛ ОБНАРУЖЕН</text>
      <text x="800" y="462" text-anchor="middle" fill="#6ab0c8" font-size="14" font-weight="700" font-family="Nunito">ИСТОЧНИК НЕ ОПРЕДЕЛЁН</text>
    </g>
  </g>`;
  h += ground;
  // faint snow
  for (let i = 0; i < 18; i++) h += `<circle cx="${100 + Math.random()*1400}" cy="${200 + Math.random()*500}" r="${1 + Math.random()*2.5}" fill="#fff" opacity=".25"/>`;
  return h;
}

function sceneHouse() {
  let h = `<rect x="-1600" y="-900" width="4800" height="2400" fill="#2a1a0a"/>`;
  // walls
  h += `<rect x="0" y="0" width="1600" height="900" fill="#5a3a1a"/>`;
  h += `<rect x="40" y="40" width="1520" height="700" fill="#7a4a22" stroke="#3a2a10" stroke-width="8"/>`;
  // wood texture lines
  for (let i = 0; i < 8; i++) h += `<path d="M60 ${100 + i * 80}H1540" stroke="#6a3a18" stroke-width="2" opacity=".4"/>`;
  // floor
  h += `<rect x="0" y="740" width="1600" height="200" fill="#4a2a0e"/>`;
  for (let i = 0; i < 10; i++) h += `<path d="M${i*160} 740V940" stroke="#3a1a08" stroke-width="3" opacity=".5"/>`;
  // window
  h += `<rect x="80" y="120" width="180" height="220" rx="8" fill="#1a3040" stroke="#8a5a2b" stroke-width="12"/>`;
  h += `<path d="M170 120V340M80 230H260" stroke="#8a5a2b" stroke-width="8"/>`;
  h += `<circle cx="170" cy="230" r="40" fill="url(#screenGlow)" opacity=".3"/>`;
  // pineapple leaf decor
  h += `<path d="M1400 80 L1370 40 L1390 70 L1400 20 L1420 70 L1450 40 L1420 80Z" fill="#3fa84a"/>`;
  // old TV
  h += `<g id="oldTV" transform="translate(1050,380)">
    <rect x="-110" y="-90" width="220" height="160" rx="10" fill="#2a2a2a" stroke="#111" stroke-width="6"/>
    <rect x="-95" y="-75" width="190" height="120" rx="4" fill="#0a1018"/>
    <g id="tvScreen" opacity="0">
      <text x="0" y="-10" text-anchor="middle" fill="#9fe8ff" font-size="14" font-weight="900" font-family="Nunito">ПЕРЕДАЧА № 004</text>
      <text x="0" y="18" text-anchor="middle" fill="#ff9aa8" font-size="13" font-weight="800" font-family="Nunito">НЕ ВМЕШИВАЙТЕСЬ</text>
      <text x="0" y="42" text-anchor="middle" fill="#a8c8d8" font-size="11" font-weight="700" font-family="Nunito">ВЫ УЖЕ ИЗМЕНИЛИ</text>
      <text x="0" y="58" text-anchor="middle" fill="#a8c8d8" font-size="11" font-weight="700" font-family="Nunito">ХОД СОБЫТИЙ</text>
    </g>
    <circle cx="-70" cy="90" r="8" fill="#444"/><circle cx="-40" cy="90" r="8" fill="#444"/>
    <rect x="20" y="82" width="60" height="14" rx="4" fill="#333"/>
  </g>`;
  // radio / receiver
  h += `<g id="radio" transform="translate(400,520)">
    <rect x="-140" y="-70" width="280" height="120" rx="14" fill="#3a3a3a" stroke="#222" stroke-width="5"/>
    <rect x="-120" y="-50" width="160" height="50" rx="6" fill="#1a1a1a"/>
    <text x="-40" y="-20" text-anchor="middle" fill="#5a7a5a" font-size="12" font-weight="700" font-family="Nunito" id="radioLbl">ВЫКЛ</text>
    <circle cx="90" cy="-25" r="22" fill="#2a2a2a" stroke="#555" stroke-width="4"/>
    <circle cx="90" cy="-25" r="8" fill="#444"/>
    <rect x="-100" y="20" width="40" height="18" rx="4" fill="#222"/>
    <rect x="-40" y="20" width="40" height="18" rx="4" fill="#222"/>
    <rect x="20" y="20" width="40" height="18" rx="4" fill="#222"/>
  </g>`;
  // control panel area (switches will be overlaid via tray mostly, but visual)
  h += `<g id="panelVis" transform="translate(750,620)">
    <rect x="-180" y="-40" width="360" height="80" rx="10" fill="#2a2a35" stroke="#111" stroke-width="4"/>
    <text x="0" y="-18" text-anchor="middle" fill="#6a7a9a" font-size="11" font-weight="800" font-family="Nunito">ПАНЕЛЬ ПИТАНИЯ</text>
  </g>`;
  // furniture bits
  h += `<rect x="200" y="680" width="120" height="60" rx="6" fill="#6a3a18"/><rect x="1280" y="700" width="100" height="40" rx="4" fill="#5a2a10"/>`;
  return h;
}

const SCENES = [sceneSquare, sceneHouse];

const showWorld = () => { $("#world").style.visibility = "visible"; $("#cast").style.visibility = "visible"; };

/* ---------- экранные сообщения ---------- */
function showScreenMsg(lines, ms = 4200) {
  return new Promise(resolve => {
    const el = $("#screenMsg"), scr = $("#scrLines");
    scr.innerHTML = lines.map(l => `<div class="line">${l}</div>`).join("");
    el.hidden = false;
    tone(660, .3, "sine", .08);
    setTimeout(() => { el.hidden = true; resolve(); }, ms);
  });
}

/* ---------- мини-игра 1: переключатели ---------- */
const SWITCH_ORDER = [1, 3, 0, 2]; // индексы 0..3
function miniGame1() {
  return new Promise(resolve => {
    let step = 0, fails = 0;
    const labels = ["α", "β", "γ", "δ"];
    const tray = setTray("Восстанови питание приёмника", `
      <div class="row" id="switches">
        ${labels.map((l, i) => `<button class="sw" data-i="${i}" aria-label="Переключатель ${l}"><span class="kn"></span><small style="position:absolute;bottom:-18px;left:50%;transform:translateX(-50%);font-size:.7rem;color:#aef6ff">${l}</small></button>`).join("")}
      </div>
      <div class="hint" id="hint"></div>`);
    $("#pr").textContent = "Включи переключатели в правильном порядке";

    const resetSw = () => {
      document.querySelectorAll(".sw").forEach(s => { s.classList.remove("on", "err"); });
      step = 0;
    };

    const sparks = (btn) => {
      sparkSnd();
      const r = btn.getBoundingClientRect();
      for (let i = 0; i < 4; i++) {
        const sp = document.createElement("div");
        sp.className = "sparks";
        sp.textContent = pick(["✦", "⚡", "✧"]);
        sp.style.left = (r.left + r.width / 2 + (Math.random() - .5) * 40) + "px";
        sp.style.top = (r.top + 10) + "px";
        sp.style.position = "fixed";
        document.body.appendChild(sp);
        setTimeout(() => sp.remove(), 700);
      }
    };

    tray.onclick = e => {
      const btn = e.target.closest(".sw");
      if (!btn || btn.classList.contains("on")) return;
      const i = +btn.dataset.i;
      click();
      if (i === SWITCH_ORDER[step]) {
        btn.classList.add("on");
        tone(440 + step * 120, .2, "triangle", .12);
        step++;
        $("#pr").textContent = step < 4 ? `Хорошо… ${step}/4` : "Питание восстановлено!";
        if (step === 4) {
          ding();
          tray.onclick = null;
          setTimeout(() => { hideTray(); resolve(); }, 900);
        }
      } else {
        fails++;
        btn.classList.add("err");
        sparks(btn);
        buzz();
        face(B, "worried");
        say1(B, pick(["Ой! Искры! Не тот порядок.", "Аккуратнее, Матя!", "Хм, кажется, не так…"]));
        setTimeout(() => {
          resetSw();
          if (fails >= 2) {
            $("#hint").textContent = "Подсказка: начни со второго слева (β), потом крайний правый…";
          }
          if (fails >= 4) {
            $("#hint").textContent = "Порядок: β → δ → α → γ";
          }
        }, 500);
      }
    };
  });
}

/* ---------- мини-игра 2: повтори сигнал ---------- */
const SYM = ["△", "○", "◇", "☆"];
const FREQ = [392, 494, 587, 740];
function miniGame2() {
  return new Promise(resolve => {
    let round = 0, seq = [], inp = [], accept = false;
    const lens = [3, 4, 5];
    const tray = setTray("Повтори сигнал", `
      <div class="row" id="sigBtns">
        ${SYM.map((s, i) => `<button class="sigBtn" data-i="${i}" aria-label="Символ ${s}">${s}</button>`).join("")}
      </div>`);
    const btns = [...document.querySelectorAll(".sigBtn")];

    const flash = async (k) => {
      btns[k].classList.add("lit");
      tone(FREQ[k], .28, "triangle", .14);
      await wait(340);
      btns[k].classList.remove("lit");
    };

    const playSeq = async () => {
      accept = false;
      $("#pr").textContent = `Раунд ${round + 1} из 3. Слушай…`;
      await wait(700);
      for (const k of seq) {
        await flash(k);
        await wait(140);
      }
      $("#pr").textContent = "Твоя очередь!";
      accept = true;
      inp = [];
    };

    const startRound = async (keep) => {
      if (!keep) seq = Array.from({ length: lens[round] }, () => Math.floor(Math.random() * 4));
      await playSeq();
    };

    tray.onclick = async e => {
      const b = e.target.closest(".sigBtn");
      if (!b || !accept) return;
      const k = +b.dataset.i;
      accept = false;
      await flash(k);
      if (k !== seq[inp.length]) {
        buzz();
        face(B, "worried");
        say1(B, pick(["Не то… Давай ещё раз с начала!", "Сигнал сбился. Смотри внимательно!"]));
        await wait(1200);
        startRound(true);
        return;
      }
      inp.push(k);
      if (inp.length === seq.length) {
        ding();
        round++;
        if (round === lens.length) {
          tray.onclick = null;
          $("#pr").textContent = "Сигнал принят!";
          await wait(800);
          hideTray();
          resolve();
        } else {
          face(B, "happy");
          say1(B, "Отлично! Теперь сложнее…");
          await wait(1100);
          startRound(false);
        }
      } else {
        accept = true;
      }
    };

    startRound(false);
  });
}

/* ---------- мини-игра 3: собери передачу ---------- */
const FRAGS = [
  "Когда часы начнут отсчёт…",
  "…сигнал исчезнет…",
  "…и праздник никогда…",
  "…не наступит."
];
const CORRECT = [0, 1, 2, 3];

function miniGame3() {
  return new Promise(resolve => {
    let order = shuffle([0, 1, 2, 3]);
    let selected = null;

    const render = () => {
      const html = order.map((fi, pos) => `
        <div class="card-row" data-pos="${pos}">
          <button class="mv" data-dir="-1" data-pos="${pos}" ${pos === 0 ? "disabled" : ""} aria-label="Вверх">↑</button>
          <div class="card" data-pos="${pos}" data-fi="${fi}" draggable="true">${FRAGS[fi]}</div>
          <button class="mv" data-dir="1" data-pos="${pos}" ${pos === 3 ? "disabled" : ""} aria-label="Вниз">↓</button>
        </div>`).join("");
      setTray("Собери передачу в правильном порядке", `<div class="cards" id="cards">${html}</div>
        <button class="act" id="bCheck" style="margin-top:10px">Проверить</button>
        <div class="hint">Перетаскивай карточки или используй стрелки</div>`);
      bindCards();
    };

    const swap = (a, b) => {
      if (a < 0 || b < 0 || a > 3 || b > 3) return;
      [order[a], order[b]] = [order[b], order[a]];
      click();
      render();
    };

    function bindCards() {
      const root = $("#cards");
      // buttons
      root.querySelectorAll(".mv").forEach(btn => {
        btn.onclick = e => {
          e.stopPropagation();
          const pos = +btn.dataset.pos;
          const dir = +btn.dataset.dir;
          swap(pos, pos + dir);
        };
      });
      // click select + swap
      root.querySelectorAll(".card").forEach(card => {
        card.onclick = () => {
          const pos = +card.dataset.pos;
          if (selected === null) {
            selected = pos;
            card.classList.add("sel");
          } else if (selected === pos) {
            selected = null;
            card.classList.remove("sel");
          } else {
            swap(selected, pos);
            selected = null;
          }
        };
      });
      // drag
      let dragPos = null;
      root.querySelectorAll(".card").forEach(card => {
        card.addEventListener("dragstart", e => {
          dragPos = +card.dataset.pos;
          card.classList.add("drag");
          e.dataTransfer.effectAllowed = "move";
          e.dataTransfer.setData("text/plain", String(dragPos));
        });
        card.addEventListener("dragend", () => card.classList.remove("drag"));
        card.addEventListener("dragover", e => { e.preventDefault(); e.dataTransfer.dropEffect = "move"; });
        card.addEventListener("drop", e => {
          e.preventDefault();
          const to = +card.dataset.pos;
          const from = +e.dataTransfer.getData("text/plain");
          if (from !== to) swap(from, to);
        });
        // touch
        let touchId = null, startY = 0;
        card.addEventListener("touchstart", e => {
          if (e.touches.length !== 1) return;
          touchId = e.touches[0].identifier;
          startY = e.touches[0].clientY;
          dragPos = +card.dataset.pos;
          card.classList.add("drag");
        }, { passive: true });
        card.addEventListener("touchmove", e => {
          const t = [...e.changedTouches].find(x => x.identifier === touchId);
          if (!t) return;
        }, { passive: true });
        card.addEventListener("touchend", e => {
          const t = [...e.changedTouches].find(x => x.identifier === touchId);
          card.classList.remove("drag");
          if (!t) return;
          const dy = t.clientY - startY;
          if (Math.abs(dy) > 40) {
            const dir = dy > 0 ? 1 : -1;
            swap(dragPos, dragPos + dir);
          }
          touchId = null;
        });
      });

      $("#bCheck").onclick = () => {
        const ok = order.every((v, i) => v === CORRECT[i]);
        if (ok) {
          ding();
          document.querySelectorAll(".card").forEach(c => c.classList.add("ok"));
          $("#pr").textContent = "Передача собрана!";
          face(B, "wow");
          setTimeout(() => { hideTray(); resolve(); }, 1100);
        } else {
          buzz();
          shake($("#tray"));
          face(B, "worried");
          say1(B, pick(["Порядок ещё неверный…", "Подумай, с чего начинается сообщение."]));
          $("#pr").textContent = "Не совсем так. Попробуй ещё!";
        }
      };
    }

    render();
  });
}

/* ---------- часы ---------- */
function showClocks() {
  return new Promise(resolve => {
    const el = $("#clocks");
    el.hidden = false;
    const h = $("#hHand"), m = $("#mHand");
    let angH = 40, angM = 180;
    h.style.transform = `rotate(${angH}deg)`;
    m.style.transform = `rotate(${angM}deg)`;
    tone(200, .4, "sine", .08);
    let steps = 0;
    const tick = () => {
      angH -= 4;
      angM -= 9;
      h.style.transform = `rotate(${angH}deg)`;
      m.style.transform = `rotate(${angM}deg)`;
      tone(160 + (steps % 3) * 20, .08, "triangle", .04);
      steps++;
      if (steps < 24) setTimeout(tick, 120);
      else setTimeout(() => { el.hidden = true; resolve(); }, 800);
    };
    setTimeout(tick, 600);
  });
}

/* ---------- сюжет ---------- */
const STAGES = {
  async intro() {
    document.body.classList.add("dark-sq");
    cam(0); moveB(420); moveP(900); moveS(1250); await wait(1600);

    await say(B, "worried", "Матя?.. Ты тоже это видела?");
    await say(P, "worried", "Я видел! Но я не понял. Это было представление или нас кто-то выключил?");
    await say(S, "sad", "Великолепно. Мы потратили столько времени на репетиции, чтобы в итоге получить темноту.");

    // screen turns on
    await wait(600);
    const scr = document.querySelector("#scrContent");
    if (scr) {
      scr.style.transition = "opacity .8s";
      scr.setAttribute("opacity", "1");
    }
    tone(880, .4, "sine", .1);
    await wait(500);
    $("#sym").classList.add("on");
    await wait(1800);
    $("#sym").classList.remove("on");

    await showScreenMsg(["СИГНАЛ ОБНАРУЖЕН", "ИСТОЧНИК НЕ ОПРЕДЕЛЁН"], 3800);

    await say(B, "wow", "Смотрите! На экране снова тот символ… и сообщение!");
    await say(P, "worried", "«Источник не определён»… Звучит как что-то из страшных историй.");
    await say(B, "happy", "У меня есть идея! Дома у меня стоит старый приёмник. Он ловит даже самые странные передачи!");
    const c = await ask(["Пойдём к тебе домой!", "А вдруг это опасно?"]);
    if (c === 1) await say(B, "worried", "Может и опасно… Но мы уже слишком далеко зашли, чтобы просто уйти.");
    else await say(B, "happy", "Отлично! Патрик, Сквидвард — вы с нами?");
    await say(P, "happy", "Если там есть печенье — я готов!");
    await say(S, "sad", "…Ладно. Лучше я буду рядом, чем потом слушать ваши рассказы.");
  },

  async house() {
    document.body.classList.remove("dark-sq");
    document.body.classList.add("house");
    cam(1); moveB(480); moveP(780); moveS(1100); await wait(1800);

    await say(B, "happy", "Вот он! Мой старый приёмник. Он ловит даже самые странные передачи!");
    await say(P, "happy", "А он ловит передачу с едой?");
    await say(B, "worried", "Патрик…");
    await say(B, "happy", "Сначала нужно восстановить питание. Матя, помоги с переключателями!");
  },

  async mg1() {
    cam(1); moveB(480); moveP(780); moveS(1100);
    await miniGame1();
    ding();
    const lbl = $("#radioLbl");
    if (lbl) lbl.textContent = "ВКЛ";
    await say(B, "wow", "Работает! Теперь нужно поймать сам сигнал…");
  },

  async mg2() {
    cam(1);
    await say(B, "happy", "На панели четыре кнопки. Приёмник проиграет последовательность — повтори её!");
    await miniGame2();
    // distorted message
    await wait(400);
    tone(90, .9, "sawtooth", .1);
    await showScreenMsg(["…если вы слышите это сообщение…", "…не позволяйте ему", "добраться до часов…"], 4800);
    await say(B, "worried", "Вы это слышали? «Не позволяйте ему добраться до часов…»");
    await say(P, "worried", "Каких часов? И кто этот «он»?");
    await say(S, "sad", "Чем дальше, тем страннее. Давайте дослушаем, раз уж начали.");
  },

  async mg3() {
    cam(1);
    await say(B, "happy", "Кажется, приёмник поймал ещё фрагменты. Нужно собрать сообщение целиком!");
    await miniGame3();
    await say(B, "wow", "«Когда часы начнут отсчёт, сигнал исчезнет, и праздник никогда не наступит»…");
    await say(P, "sad", "Это очень грустное сообщение. Я не хочу, чтобы праздник не наступил.");
  },

  async warn() {
    cam(1); moveB(520); moveP(820); moveS(1120);
    await wait(600);
    // TV turns on by itself
    const tv = document.querySelector("#tvScreen");
    if (tv) { tv.style.transition = "opacity .7s"; tv.setAttribute("opacity", "1"); }
    tone(220, .5, "square", .08);
    await wait(900);
    await showScreenMsg([
      "ПЕРЕДАЧА № 004",
      "НЕ ВМЕШИВАЙТЕСЬ",
      "ВЫ УЖЕ ИЗМЕНИЛИ ХОД СОБЫТИЙ",
      "СЛЕДУЮЩЕЕ ПРЕДУПРЕЖДЕНИЕ НЕ ПОСЛЕДУЕТ"
    ], 5200);

    await say(P, "worried", "А можно мы просто сделаем вид, что ничего не слышали?");
    await say(B, "sad", "Нет, Патрик. Мы уже слишком далеко зашли.");
    await say(B, "wow", "Матя… Смотри на экран!");

    await showClocks();
    await say(B, "worried", "Это часы на центральной башне города! Стрелки… они идут назад!");
    await say(S, "worried", "Время само по себе не ходит задом. Кто-то вмешивается.");
    await say(B, "sad", "Матя, кажется, наш Новый год в ещё большей опасности, чем мы думали…");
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
    // restore visual context for mid-chapter continue
    if (from >= 1) {
      document.body.classList.remove("dark-sq");
      document.body.classList.add("house");
      cam(1);
    } else {
      document.body.classList.add("dark-sq");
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
  $("#bNext").onclick = () => { location.href = "../chapter5/index.html"; };
}
init();
