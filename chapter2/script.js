"use strict";
const $ = s => document.querySelector(s);
const KEY = "matya-ch2", STK = "matya-stickers";
const B = "Губка Боб", P = "Патрик", M = "Матя", S = "Сквидвард";
const ORDER = ["intro", "t1", "t2", "t3", "t4", "final"];
let st = { stage: "new", anim: true, snd: true };
try { st = { ...st, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { /* нет сохранения */ }
if (!ORDER.includes(st.stage) && !["new", "end"].includes(st.stage)) st.stage = "intro"; // старые сохранения прежней версии главы
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* ok */ } };
const wait = ms => new Promise(r => setTimeout(r, document.body.classList.contains("no-anim") ? Math.min(ms, 300) : ms));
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
function collect(id) {
  let a = []; try { a = JSON.parse(localStorage.getItem(STK)) || []; } catch { /* пусто */ }
  if (!a.includes(id)) { a.push(id); try { localStorage.setItem(STK, JSON.stringify(a)); } catch { /* ok */ } }
}

/* ---------- иконки ---------- */
const IC = {
  star: '<polygon points="0,-30 9,-10 30,-9 13,5 19,27 0,15 -19,27 -13,5 -30,-9 -9,-10" fill="#ffd93b" stroke="#c9a000" stroke-width="3"/>',
  ball: '<circle r="22" fill="#e5484d"/><rect x="-6" y="-31" width="12" height="9" fill="#ccc"/><path d="M-12 -6Q0 -18 12 -6" stroke="#fff" opacity=".6" stroke-width="4" fill="none"/>',
  lights: '<path d="M-32 -6Q0 22 32 -6" stroke="#2a6b3a" stroke-width="4" fill="none"/><circle cx="-22" cy="4" r="6" fill="#ff5470"/><circle cx="-7" cy="10" r="6" fill="#ffe14d"/><circle cx="9" cy="10" r="6" fill="#5cc8ff"/><circle cx="24" cy="3" r="6" fill="#a855f7"/>',
  wreath: '<circle r="22" fill="none" stroke="#2e9b56" stroke-width="12"/><polygon points="-12,20 0,10 12,20 8,32 -8,32" fill="#e5484d"/>',
  stocking: '<path d="M-14 -28H14V8Q30 14 28 28Q22 34 6 28L-14 20Z" fill="#e5484d"/><rect x="-17" y="-32" width="34" height="10" fill="#fff"/>',
  gift: '<rect x="-24" y="-10" width="48" height="34" rx="4" fill="#3b82f6"/><rect x="-4" y="-10" width="8" height="34" fill="#fff"/><path d="M0 -10Q-18 -30 -8 -14M0 -10Q18 -30 8 -14" stroke="#ffe14d" stroke-width="5" fill="none"/>',
  flour: '<path d="M-18 -26H18L24 24H-24Z" fill="#f4efe4" stroke="#aaa" stroke-width="3"/><rect x="-14" y="-6" width="28" height="12" fill="#e5484d"/>',
  egg: '<ellipse rx="16" ry="22" fill="#fff6e0" stroke="#c9b27a" stroke-width="3"/>',
  sugar: '<rect x="-18" y="-18" width="36" height="36" rx="5" fill="#fff" stroke="#9bb" stroke-width="3"/><path d="M-10 -4h20M-10 8h20" stroke="#cde" stroke-width="3"/>',
  flake: '<g stroke="#8fd8ff" stroke-width="5" stroke-linecap="round"><path d="M0 -28V28M-24 -14L24 14M-24 14L24 -14"/></g>',
  cherry: '<circle r="15" fill="#c0392b"/><path d="M0 -14Q6 -28 14 -30" stroke="#3a7a3a" stroke-width="4" fill="none"/>',
  shell: '<path d="M0 24Q-28 10 -24 -10Q0 -34 24 -10Q28 10 0 24Z" fill="#ff9ec7" stroke="#c4568a" stroke-width="3"/>',
  jelly: '<path d="M-24 4Q0 -34 24 4Z" fill="#c9a6ff"/><path d="M-14 4v18M0 4v24M14 4v18" stroke="#c9a6ff" stroke-width="4"/>'
};
const icon = (k, s = 64) => `<svg viewBox="-36 -36 72 72" width="${s}" height="${s}">${IC[k]}</svg>`;

/* ---------- сцены ---------- */
const rng = s => () => (s = s * 16807 % 2147483647) / 2147483647;
const flower = (x, y) => `<g opacity=".8"><g transform="translate(${x} ${y})"><g class="sway">${[0, 1, 2, 3, 4, 5].map(i => `<circle cx="${Math.cos(i * 1.047) * 34}" cy="${Math.sin(i * 1.047) * 34}" r="26" fill="#ffb6d5"/>`).join("")}<circle r="22" fill="#ffe14d"/></g></g></g>`;
const house = (x, y, s, c, t) => `<g transform="translate(${x} ${y}) scale(${s})">${t ? `<rect x="-55" y="-190" width="110" height="190" rx="40" fill="${c}"/><circle cy="-140" r="22" fill="#cfeeff" stroke="#fff" stroke-width="6"/>` : `<path d="M-95 0V-60Q-95 -150 0 -150Q95 -150 95 -60V0Z" fill="${c}"/><circle cx="-35" cy="-85" r="20" fill="#cfeeff" stroke="#fff" stroke-width="6"/><circle cx="35" cy="-85" r="20" fill="#cfeeff" stroke="#fff" stroke-width="6"/>`}<path d="M-30 0V-40Q0 -62 30 -40V0Z" fill="#7a4b17"/><path d="M-80 -20Q0 20 80 -20" stroke="#355" stroke-width="4" fill="none"/>${[-60, -30, 0, 30, 60].map(i => `<circle class="gb" cx="${i}" cy="${Math.abs(i) < 60 ? 2 - Math.abs(i) / 8 : -8}" r="7"/>`).join("")}<circle class="glow" cy="-70" r="150" fill="url(#lg)"/></g>`;
const coral = (x, c) => `<path class="sway" d="M${x} 800V740M${x} 800Q${x - 30} 765 ${x - 40} 720M${x} 800Q${x + 30} 765 ${x + 40} 720" stroke="${c}" stroke-width="16" fill="none" stroke-linecap="round"/>`;
const kelp = x => `<path class="sway" d="M${x} 800Q${x - 25} 720 ${x} 650T${x} 520" stroke="#3fa84a" stroke-width="14" fill="none" stroke-linecap="round"/>`;
const jelly = (x, y, c, d) => `<g class="jelly" style="animation-delay:-${d}s"><path d="M${x - 40} ${y}Q${x} ${y - 70} ${x + 40} ${y}Z" fill="${c}" opacity=".85"/><path d="M${x - 24} ${y}v30M${x} ${y}v40M${x + 24} ${y}v30" stroke="${c}" stroke-width="4" fill="none"/></g>`;
function base(i) {
  const r = rng(11 + i * 7); let h = `<rect x="-1600" y="-900" width="4800" height="2400" fill="url(#w)"/>`;
  for (let k = 0; k < 4; k++) h += flower(150 + k * 430 + r() * 120, 70 + r() * 110);
  h += `<g fill="#fff" opacity=".13"><polygon points="300,0 420,0 700,900 380,900"/><polygon points="1000,0 1100,0 1400,900 1100,900"/></g>`;
  for (let k = 0; k < 8; k++) h += `<circle class="bubl" cx="${100 + r() * 1400}" cy="${700 + r() * 200}" r="${3 + r() * 6}" fill="none" stroke="#fff" opacity=".7" style="animation-delay:-${r() * 7}s"/>`;
  for (let k = 0; k < 3; k++) h += jelly(150 + r() * 1300, 220 + r() * 200, ["#ff9ec7", "#c9a6ff", "#ffd1a6"][k], r() * 6);
  return h;
}
const ground = i => `<path d="M-1600 770Q0 720 400 770T1000 780T1600 760T3200 770V1500H-1600Z" fill="#f3d9a3"/><path d="M-1600 800Q300 750 700 810Q1100 860 1600 800Q2000 760 3200 810V1500H-1600Z" fill="#fbfeff"/>`;
const sprinkles = `<g fill="#fff"><ellipse cx="260" cy="790" rx="60" ry="14"/><ellipse cx="1350" cy="800" rx="80" ry="16"/></g>`;
const COL = ["#ff4d6d", "#ffd93b", "#3b9cff", "#3ddc84"], BX = [640, 760, 880, 1000];
const bulbY = x => { const t = (x - 560) / 480; return 250 + 220 * t * (1 - t); };
const slot = (id, x, y) => `<g class="slot" data-slot="${id}" transform="translate(${x} ${y})"><circle r="44" fill="rgba(255,255,255,.12)" stroke="#fff" stroke-width="4" stroke-dasharray="10 8" class="sl"/><g class="ph"></g></g>`;
const SCENES = [
  i => base(i) + house(160, 770, 1, "#f08fb0") + house(400, 760, .8, "#ffb347", 1) + house(1250, 770, 1, "#8d7cd6") + house(1500, 765, .9, "#ff7d6b", 1) + ground(i) + sprinkles + coral(100, "#ff7d9c") + kelp(1560) + coral(1180, "#ffb347") +
    `<g transform="translate(1060 760)"><rect x="-4" y="-120" width="8" height="120" fill="#7a4b17"/><rect x="-80" y="-130" width="160" height="40" rx="8" fill="#e5484d" stroke="#fff" stroke-width="4"/><text y="-102" text-anchor="middle" font-family="Nunito" font-weight="900" font-size="18" fill="#fff">Конч-стрит</text></g>` +
    `<path d="M560 250Q800 360 1040 250" stroke="#1d3a2a" stroke-width="9" fill="none"/><rect x="545" y="190" width="14" height="80" fill="#7a4b17"/><rect x="1041" y="190" width="14" height="80" fill="#7a4b17"/>` +
    BX.map((x, k) => `<g class="bulb" data-b="${k}"><circle class="glow" cx="${x}" cy="${bulbY(x)}" r="110" fill="url(#lg)"/><circle class="bb" cx="${x}" cy="${bulbY(x) + 22}" r="30" fill="${COL[k]}" stroke="#fff" stroke-width="5"/></g>`).join("") + `<g id="fxs"></g>`,
  i => `<rect x="-1600" y="-900" width="4800" height="2400" fill="#e9a93d"/><g stroke="#c9822a" stroke-width="6" opacity=".5" fill="none"><path d="M-200 0L2000 1100M0 0L2200 1100M200 0L2400 1100M400 0L2600 1100M-400 0L1800 1100M600 -200L1400 1100M-200 1100L2000 0M0 1100L2200 0M200 1100L2400 0M-400 1100L1800 0M400 1100L2600 0"/></g>` +
    `<rect x="-1600" y="690" width="4800" height="800" fill="#8a5a34"/><g stroke="#6e4524" stroke-width="3"><path d="M-1600 750H3200M-1600 820H3200M300 690V900M800 690V900M1300 690V900"/></g>` +
    `<g transform="translate(1100 300)"><circle r="95" fill="#7a4b17"/><circle r="78" fill="#7fe0dc"/><path d="M-78 20Q-20 -20 78 30V60Q0 78 -78 40Z" fill="#fff" opacity=".6"/></g>` +
    `<g transform="translate(1100 600)"><rect x="-100" y="-90" width="200" height="190" rx="14" fill="#8e8a84" stroke="#6b6761" stroke-width="6"/><path d="M-60 100V10Q0 -50 60 10V100Z" fill="#2a2420"/><path class="tw" d="M-20 100Q-30 50 0 30Q30 50 20 100Z" fill="#ff9a3c"/><rect x="-120" y="-110" width="240" height="26" rx="8" fill="#6b4019"/></g>` +
    `<g transform="translate(800 650)"><polygon points="0,-470 -120,-290 120,-290" fill="#1f7a43"/><polygon points="0,-380 -160,-160 160,-160" fill="#26904f"/><polygon points="0,-270 -200,-40 200,-40" fill="#2ea85a"/><rect x="-22" y="-50" width="44" height="80" fill="#6b4019"/></g>` +
    slot("treetop", 800, 230) + slot("treebody", 800, 420) + slot("wall", 540, 250) + slot("window", 1100, 300) + slot("stocking", 1100, 520) + slot("gift", 800, 640) +
    `<circle class="room" cx="800" cy="450" r="900" fill="url(#lg)" opacity="0"/>`,
  i => base(i) + house(1350, 770, .9, "#ffb347") + ground(i) + sprinkles + kelp(200) + coral(1500, "#a855f7") +
    `<g transform="translate(800 790)"><path d="M-300 0Q-300 -290 0 -310Q300 -290 300 0Z" fill="#9a8f87"/><path d="M-90 0V-70Q0 -120 90 -70V0Z" fill="#2a2420"/><path d="M-260 -190Q0 -400 260 -190Q150 -250 0 -250Q-150 -250 -260 -190Z" fill="#fff"/></g>` +
    `<g transform="translate(800 520)"><path d="M-130 -40Q0 150 130 -40Z" fill="#e8e0d0" stroke="#9a8f7a" stroke-width="6"/><rect x="-140" y="-52" width="280" height="20" rx="10" fill="#c9bfa8"/><g id="bowlfill"></g></g>`,
  i => base(i) + house(300, 770, .8, "#8d7cd6") + ground(i) + sprinkles + kelp(1500) + coral(200, "#ff7d9c") +
    `<g transform="translate(800 790)"><path d="M-170 0V-190Q-170 -420 0 -430Q170 -420 170 -190V0Z" fill="#6c7f9e"/><rect x="-120" y="-250" width="90" height="16" rx="8" fill="#334"/><rect x="30" y="-250" width="90" height="16" rx="8" fill="#334"/><path d="M-22 -240Q-40 -150 0 -130Q40 -150 22 -240Z" fill="#5e7190"/><path d="M-60 0V-80Q0 -120 60 -80V0Z" fill="#33415c"/></g>` +
    `<rect x="580" y="320" width="440" height="110" rx="14" fill="#fffbe8" stroke="#6b4019" stroke-width="6"/><g stroke="#333" stroke-width="2.5">${[340, 355, 370, 385, 400].map(y => `<path d="M600 ${y}H1000"/>`).join("")}</g><g id="staff"></g>`
];

/* ---------- камера ---------- */
function fit() {
  const por = innerHeight > innerWidth;
  document.querySelectorAll(".panel svg,#cast").forEach(s => {
    s.setAttribute("viewBox", por ? "400 0 800 900" : "0 0 1600 900");
    s.setAttribute("preserveAspectRatio", por ? "xMidYMax meet" : "xMidYMid slice");
  });
}
const cam = i => { $("#world").style.transform = `translateX(${-i * 25}%)`; };
const bubble = (html, ms = 3800) => { const b = $("#bub"); b.innerHTML = html; b.hidden = false; clearTimeout(bubble.t); bubble.t = setTimeout(() => b.hidden = true, ms); };
const say1 = (who, t) => bubble(`<b>${who}:</b> ${t}`);
const pos = (id, x) => $(id).style.transform = `translate(${x}px,840px)`;
const moveB = x => pos("#bobG", x), moveP = x => pos("#patG", x), moveS = x => pos("#sqG", x);
function shake(el) { el.classList.remove("shake"); void el.getBoundingClientRect(); el.classList.add("shake"); }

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
let typing;
function say(who, ex, text) {
  return new Promise(resolve => {
    const d = $("#dlg"), t = $("#txt");
    $("#bub").hidden = true; d.hidden = false; d.className = who === M ? "matya" : who === P ? "pat" : who === S ? "sq" : "";
    $("#who").textContent = who; $("#nx").style.visibility = "hidden"; t.textContent = "";
    if (who !== M) face(who, ex);
    const mouth = who === B ? $("#bMouth") : who === P ? $("#pMouth") : who === S ? $("#sMouth") : null;
    $("#bobG").style.opacity = who === B || who === M ? 1 : .8; $("#patG").style.opacity = who === P || who === M ? 1 : .8; $("#sqG").style.opacity = who === S || who === M ? 1 : .8;
    if (mouth && st.anim) mouth.classList.add("talk");
    let n = 0, done = false;
    const fin = () => { clearInterval(typing); t.textContent = text; done = true; mouth?.classList.remove("talk"); $("#nx").style.visibility = "visible"; };
    typing = setInterval(() => { n++; t.textContent = text.slice(0, n); if (n % 3 === 0) tone(who === M ? 520 : who === P ? 300 : who === S ? 250 : 400, .05, "triangle", .05); if (n >= text.length) fin(); }, st.anim ? 30 : 0);
    d.onclick = () => { if (!done) fin(); else { d.onclick = null; d.hidden = true; resolve(); } };
  });
}
document.addEventListener("keydown", e => { if ((e.key === " " || e.key === "Enter") && !$("#dlg").hidden) { e.preventDefault(); $("#dlg").click(); } });
function ask(opts) {
  return new Promise(resolve => {
    const c = $("#choices"); c.innerHTML = opts.map((o, i) => `<button class="act" data-i="${i}">${o}</button>`).join(""); c.hidden = false;
    c.onclick = e => { const b = e.target.closest("[data-i]"); if (b) { c.hidden = true; c.onclick = null; tone(660, .12); resolve(+b.dataset.i); } };
  });
}
const setTray = (title, html) => { const t = $("#tray"); t.innerHTML = `<div class="tt">${title}</div>${html}`; t.hidden = false; return t; };
const hideTray = () => { $("#tray").hidden = true; $("#tray").innerHTML = ""; $("#tray").onclick = null; };

/* ---------- портал ---------- */
async function portal() {
  const p = $("#portal"), tv = p.querySelector(".tvf"), c = $("#pn").getContext("2d");
  p.hidden = false;
  const iv = setInterval(() => { for (let k = 0; k < 160; k++) { c.fillStyle = `hsl(${Math.random() * 360},90%,${30 + Math.random() * 50}%)`; c.fillRect(Math.random() * 120, Math.random() * 80, 10, 4); } }, 60);
  tone(100, 1.5, "sawtooth", .05); await wait(2400);
  $(".swirl").classList.add("on"); await wait(1200);
  $(".tvf h2").classList.add("on"); ding(); await wait(1900);
  tv.classList.add("zoom"); await wait(1100); $("#flash").classList.add("on"); tone(1500, .8, "sine", .1); await wait(500);
  clearInterval(iv); p.hidden = true; showWorld();
  await wait(300); $("#flash").classList.remove("on"); await wait(1200);
}
function showWorld() { $("#world").style.visibility = "visible"; $("#cast").style.visibility = "visible"; }

/* ---------- задание 1: украшаем дом ---------- */
const DEC = { star: ["Звезда", "treetop", "Звезда на верхушке — идеально!"], ball: ["Шары", "treebody", "Шары на ёлке! Красота!"], lights: ["Огоньки", "wall", "Огоньки на стену — вот это уют!"], wreath: ["Венок", "window", "Венок на окне — как в сказке!"], stocking: ["Носок", "stocking", "Носок у камина — туда придут подарки!"], gift: ["Подарок", "gift", "Подарок под ёлкой. Хоть бы не пустой!"] };
const SLOTN = { treetop: "верхушку ёлки", treebody: "ветки ёлки", wall: "стену", window: "окно", stocking: "камин", gift: "пол под ёлкой" };
function task1() {
  return new Promise(resolve => {
    let sel = null, placed = 0, err = 0;
    const tray = setTray("Выбери украшение и нажми на место в комнате", `<div class="row">${Object.entries(DEC).map(([k, v]) => `<button class="tb" data-d="${k}" aria-label="${v[0]}">${icon(k)}<small>${v[0]}</small></button>`).join("")}</div>`);
    say1(B, "Выбери украшение внизу, а потом нажми на место, куда оно подойдёт!");
    tray.onclick = e => { const b = e.target.closest("[data-d]"); if (!b || b.disabled) return; sel = b.dataset.d; tray.querySelectorAll(".tb").forEach(x => x.classList.toggle("sel", x === b)); tone(500, .08); };
    const h = e => {
      const sl = e.target.closest(".slot"); if (!sl || sl.classList.contains("filled")) return;
      if (!sel) { toast("Сначала выбери украшение внизу"); return; }
      if (DEC[sel][1] === sl.dataset.slot) {
        sl.classList.add("filled"); sl.querySelector(".ph").innerHTML = `<g transform="scale(1.5)">${IC[sel]}</g>`; sl.querySelector(".sl").style.display = "none";
        tray.querySelector(`[data-d="${sel}"]`).disabled = true; tray.querySelector(`[data-d="${sel}"]`).classList.remove("sel");
        face(B, "happy"); say1(B, DEC[sel][2]); ding(); sel = null; placed++;
        if (placed === 6) { $("#world").removeEventListener("click", h); setTimeout(() => { hideTray(); resolve(err); }, 1200); }
      } else {
        err++; buzz(); shake(sl); face(B, "worried");
        say1(B, pick([`Хм, «${DEC[sel][0]}» на ${SLOTN[sl.dataset.slot]}? Давай подумаем ещё.`, "Не совсем сюда... Попробуй другое место!", "Ой, так не получится. Где это будет смотреться лучше?"]));
      }
    };
    $("#world").addEventListener("click", h);
  });
}

/* ---------- задание 2: печенье Патрика ---------- */
const ING = { flour: "Мука", egg: "Яйцо", sugar: "Сахар", flake: "Снежинка", cherry: "Вишня", shell: "Ракушка", jelly: "Желе" };
const BOWLC = { flour: "#f4efe4", egg: "#ffd93b", sugar: "#fff", flake: "#8fd8ff", cherry: "#c0392b" };
function task2() {
  return new Promise(resolve => {
    const recipe = shuffle(["flour", "egg", "sugar", "flake", "cherry"]).slice(0, 4); let step = 0, err = 0;
    const bowl = $("#bowlfill"); bowl.innerHTML = "";
    const tray = setTray("Рецепт Патрика: " + recipe.map((k, i) => `${i + 1}) ${ING[k]}`).join(" → "), `<div class="row">${shuffle(Object.keys(ING)).map(k => `<button class="tb" data-k="${k}" aria-label="${ING[k]}">${icon(k)}<small>${ING[k]}</small></button>`).join("")}</div><div class="pr" id="pr">Положено: 0/4</div>`);
    tray.onclick = e => {
      const b = e.target.closest("[data-k]"); if (!b) return; const k = b.dataset.k;
      if (k === recipe[step]) {
        bowl.insertAdjacentHTML("beforeend", `<circle cx="${-60 + step * 40}" cy="${10 + (step % 2) * 14}" r="19" fill="${BOWLC[k]}" stroke="#0003" stroke-width="3"/>`); step++; tone(500 + step * 120, .15, "triangle");
        $("#pr").textContent = `Положено: ${step}/4`; face(P, "happy"); say1(P, pick(["О, это то, что нужно!", "Отлично! Я почти умею готовить!", "Ммм, пахнет... чем-то!"]));
        if (step === 4) { hideTray(); ding(); setTimeout(() => resolve(err), 900); }
      } else {
        err++; buzz(); step = 0; bowl.innerHTML = ""; $("#pr").textContent = "Положено: 0/4"; shake($("#tray")); face(P, "sad");
        say1(P, k === "shell" ? "Это не ингредиент, это моя коллекция!" : k === "jelly" ? "Желе в печенье? Смело. Но нет." : recipe.includes(k) ? "Ой, рецепт же сказал по порядку! Придётся начать заново..." : "Хм... такого в рецепте нет. Печенье обиделось и убежало.");
      }
    };
  });
}

/* ---------- задание 3: мелодия Сквидварда ---------- */
const NOTES = { do: ["До", 523, "#ff4d6d", 420], re: ["Ре", 587, "#ff9a3c", 405], mi: ["Ми", 659, "#ffd93b", 390], sol: ["Соль", 784, "#3ddc84", 360], la: ["Ля", 880, "#3b9cff", 345] };
const MEL = ["mi", "sol", "la", "sol", "mi", "do"];
const FEST = [["mi", .25], ["mi", .25], ["sol", .5], ["la", .25], ["sol", .25], ["mi", .5], ["re", .25], ["re", .25], ["mi", .25], ["sol", .25], ["la", .5], ["sol", .25], ["mi", .25], ["do", .8]];
function playSeq(seq, gap = 480, on) { seq.forEach((k, i) => setTimeout(() => { tone(NOTES[k][1], .4, "triangle", .16); on?.(k, i); }, i * gap)); return seq.length * gap; }
const head = (k, i, c = "#222") => `<ellipse cx="${630 + i * 65}" cy="${NOTES[k][3]}" rx="13" ry="10" fill="${c}"/><path d="M${642 + i * 65} ${NOTES[k][3]}V${NOTES[k][3] - 45}" stroke="${c}" stroke-width="3"/>`;
function task3() {
  return new Promise(resolve => {
    let seq = [], busy = false; const staff = $("#staff"); staff.innerHTML = "";
    const tray = setTray("Нотки перепутались! Послушай мелодию и сыграй её по порядку (6 нот)", `<div class="row"><button class="act" id="hear">▶ Послушать</button>${Object.entries(NOTES).map(([k, v]) => `<button class="tb note" data-n="${k}" style="background:${v[2]}">${v[0]}</button>`).join("")}</div><div class="pr" id="pr">Нот: 0/6</div>`);
    const hear = () => { busy = true; staff.innerHTML = ""; const ms = playSeq(MEL, 520, (k, i) => staff.insertAdjacentHTML("beforeend", head(k, i, "#c8322f"))); setTimeout(() => { busy = false; staff.innerHTML = seq.map((k, i) => head(k, i)).join(""); }, ms + 200); };
    tray.onclick = e => {
      if (e.target.closest("#hear")) { if (!busy) hear(); return; }
      const b = e.target.closest("[data-n]"); if (!b || busy) return; const k = b.dataset.n; tone(NOTES[k][1], .4, "triangle", .16);
      if (k === MEL[seq.length]) {
        staff.insertAdjacentHTML("beforeend", head(k, seq.length)); seq.push(k); $("#pr").textContent = `Нот: ${seq.length}/6`;
        if (seq.length === 6) {
          busy = true; face(S, "happy"); const ms = playSeq(MEL.concat(FEST.map(f => f[0])), 330); hideTray(); setTimeout(resolve, 1000);
          return;
        }
      } else { buzz(); shake($("#tray")); face(S, "worried"); say1(S, pick(["Фальшь! Моё ухо страдает.", "Нет-нет-нет. Слушай внимательнее.", "Это не по нотам. Это по настроению. Нельзя."])); seq = []; staff.innerHTML = ""; $("#pr").textContent = "Нот: 0/6"; }
    };
  });
}

/* ---------- задание 4: гирлянда ---------- */
function task4() {
  return new Promise(async resolve => {
    const bulbs = [...document.querySelectorAll(".bulb")], tray = setTray("Повтори порядок огоньков", `<div class="pr" id="pr"></div>`);
    const flash = async k => { bulbs[k].classList.add("on"); tone(330 + k * 110, .3, "triangle", .15); await wait(420); bulbs[k].classList.remove("on"); await wait(160); };
    let round = 3, input = [], seq = [], accept = false;
    const start = async keep => {
      input = []; accept = false; if (!keep) seq = Array.from({ length: round }, () => Math.floor(Math.random() * 4));
      $("#pr").textContent = `Раунд ${round - 2} из 3. Смотри внимательно...`; await wait(900);
      for (const k of seq) await flash(k);
      $("#pr").textContent = "Теперь твоя очередь!"; accept = true;
    };
    const h = async e => {
      const bu = e.target.closest(".bulb"); if (!bu || !accept) return; const k = +bu.dataset.b;
      bu.classList.add("on"); setTimeout(() => bu.classList.remove("on"), 250); tone(330 + k * 110, .3, "triangle", .15);
      if (k !== seq[input.length]) { accept = false; buzz(); shake($("#tray")); face(B, "worried"); say1(B, pick(["Почти! Смотри внимательнее.", "Ой, огоньки запутались. Давай ещё раз!"])); await wait(1400); start(true); return; }
      input.push(k);
      if (input.length === seq.length) {
        accept = false; ding();
        if (round === 5) { $("#world").removeEventListener("click", h); hideTray(); resolve(); } else { round++; face(B, "happy"); say1(B, "Верно! Следующий раунд сложнее!"); await wait(1300); start(false); }
      }
    };
    $("#world").addEventListener("click", h); start(false);
  });
}
function lightCity() {
  document.body.classList.add("lit"); const g = $("#fxs"); let h = "";
  for (let i = 0; i < 40; i++) h += `<circle class="snowf" cx="${Math.random() * 1600}" cy="${-20 - Math.random() * 100}" r="${2 + Math.random() * 4}" fill="#fff" style="animation-duration:${6 + Math.random() * 7}s;animation-delay:-${Math.random() * 10}s"/>`;
  g.innerHTML = h;
}

/* ---------- сюжет ---------- */
const STAGES = {
  async intro() {
    cam(0); moveB(460); await wait(1800);
    await say(B, "happy", "МАТЯ! ТЫ ПРИШЛА!");
    await say(B, "wow", "Я даже не верю своим глазам! Добро пожаловать в Бикини Боттом!");
    await say(B, "sad", "Прости, что встречаем тебя не совсем празднично... Жители потеряли праздничное настроение, а подготовка к Новому году остановилась.");
    await say(B, "worried", "Матя, поможешь нам вернуть городу новогоднюю атмосферу?");
    const c = await ask(["Конечно, я помогу!", "С чего начнём?"]);
    await say(B, "happy", c === 0 ? "Ура! Я знал, что на тебя можно рассчитывать!" : "С самого важного — с моего дома. Он до сих пор не украшен!");
    await say(B, "happy", "Идём в мой ананас!");
  },
  async t1() {
    cam(1); moveB(460); moveP(1900); moveS(1900); await wait(2000);
    await say(B, "worried", "Вот мой дом. Ёлка есть, а украшений нет. Они лежат в коробке, но я забыл, что куда вешать.");
    const err = await task1();
    document.querySelector(".room").style.opacity = .5; ding(); await wait(800);
    await say(B, "wow", err < 3 ? "ВАУ! Мой дом стал по-настоящему праздничным! Матя, ты мастер!" : "Получилось! Пусть не с первого раза, зато как красиво!");
  },
  async t2() {
    cam(2); moveB(460); moveP(1140); await wait(2200);
    await say(P, "happy", "Губка Боб! Матя! Мне срочно нужна помощь!");
    await say(P, "worried", "Я хотел испечь праздничное печенье... но забыл рецепт. А потом забыл, что забыл.");
    await say(B, "happy", "Не волнуйся, Патрик! Рецепт записан на карточке. Главное — класть всё по порядку.");
    await say(P, "wow", "А если я положу не по порядку, получится суп?");
    await say(B, "worried", "Хуже. Получится суп с печеньем.");
    const err = await task2();
    await say(P, "happy", err ? "Ура! Мы справились, хоть и не сразу! Матя, ты лучшая!" : "Идеально! Печенье пахнет праздником и немного носками. Матя, ты лучшая!");
    await say(B, "happy", "А теперь к Сквидварду. Он, кажется, готовит музыку.");
  },
  async t3() {
    cam(3); moveB(460); moveP(1900); moveS(1140); await wait(2200);
    await say(S, "worried", "Что вам нужно? Я занят.");
    await say(B, "happy", "Сквидвард, это Матя! Она помогает вернуть в город Новый год!");
    await say(S, "sad", "Очень приятно. Я готовлю новогоднюю мелодию, но ноты перепутались. Кто-то уронил листы и «помог» их собрать.");
    const c = await ask(["Давайте я помогу!", "А почему вы такой грустный?"]);
    await say(S, c === 0 ? "worried" : "sad", c === 0 ? "Хм. Ладно. Только без самодеятельности." : "Я не грустный. Я сосредоточенный. Это совсем другое.");
    await say(S, "worried", "Нажми «Послушать» — это правильная мелодия. Затем сыграй её нотами по порядку.");
    await task3();
    face(S, "happy"); await wait(6800);
    await say(S, "happy", "Неплохо... Для любителя. Не вздумайте это повторять.");
    await say(B, "wow", "Он сказал «неплохо»! Это почти аплодисменты!");
  },
  async t4() {
    cam(0); moveB(460); moveS(1900); moveP(1140); await wait(2200);
    await say(B, "happy", "Остался главный символ праздника — гирлянда на Конч-стрит!");
    await say(P, "worried", "Она не горит. Я смотрел. Долго. Почти моргнул.");
    await say(B, "worried", "Огоньки загораются в определённом порядке. Запомни последовательность и повтори её.");
    await task4();
    lightCity(); ding(); await wait(2000);
    await say(B, "wow", "ОНО ГОРИТ! Смотри, как всё засияло!");
  },
  async final() {
    cam(0); moveB(460); moveP(1140); moveS(800); lightCity(); await wait(1800);
    collect("day1"); $("#stk").hidden = false; ding();
    await new Promise(r => $("#bTake").onclick = () => { $("#stk").hidden = true; r(); });
    await say(B, "happy", "Матя, спасибо тебе! Город снова светится, и я слышу музыку!");
    await say(P, "happy", "Это лучший день! Особенно из-за печенья!");
    await say(S, "happy", "Неплохо получилось. Хотя я бы сыграл иначе.");
    await say(B, "worried", "Подождите... Всё красиво, но праздник вернулся не полностью. Я не чувствую настоящего Нового года.");
    await say(P, "wow", "Может, он просто задержался в пробке?");
    await say(B, "sad", "Не знаю, Патрик. Мне кажется, у города всё ещё чего-то не хватает...");
  }
};
function showEnd() { showWorld(); $("#end").hidden = false; ding(); }

/* ---------- запуск ---------- */
async function play() {
  try {
    audio();
    if (st.stage === "end") { lightCity(); return showEnd(); }
    if (st.stage === "new") { await portal(); st.stage = "intro"; save(); } else showWorld();
    const from = ORDER.indexOf(st.stage);
    if (from >= 5) lightCity();
    for (let k = from; k < ORDER.length; k++) {
      st.stage = ORDER[k]; save();
      await STAGES[ORDER[k]]();
    }
    st.stage = "end"; save(); showEnd();
  } catch (e) { console.error(e); toast("Что-то пошло не так. Обнови страницу — прогресс сохранён."); }
}
function restart() { st.stage = "new"; save(); location.reload(); }
function init() {
  SCENES.forEach((f, i) => { document.querySelectorAll(".panel svg")[i].innerHTML = f(i); });
  fit(); addEventListener("resize", fit);
  const ap = () => document.body.classList.toggle("no-anim", !st.anim); ap();
  $("#oAnim").checked = st.anim; $("#oSnd").checked = st.snd;
  $("#oAnim").onchange = e => { st.anim = e.target.checked; ap(); save(); };
  $("#oSnd").onchange = e => { st.snd = e.target.checked; audio(); save(); };
  const res = ORDER.includes(st.stage) && st.stage !== "intro";
  $("#bStart").textContent = st.stage === "end" ? "Показать финал" : res ? "Продолжить" : "Начать";
  $("#bNew").hidden = st.stage === "new";
  $("#bStart").onclick = () => { $("#menu").hidden = true; play(); };
  $("#bNew").onclick = restart; $("#bAgain").onclick = restart; $("#bMenu").onclick = () => { location.href = "../index.html"; };
  $("#bNext").onclick = () => { location.href = "../chapter3/index.html"; };
}
init();
