"use strict";
const $ = s => document.querySelector(s);
const KEY = "matya-ch3", STK = "matya-stickers";
const B = "Губка Боб", P = "Патрик", M = "Матя", S = "Сквидвард";
const ORDER = ["intro", "t1", "t2", "t3", "t4", "show"];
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

/* ---------- иконки главы 3 ---------- */
const IC = {
  mic: '<rect x="-9" y="-28" width="18" height="30" rx="9" fill="#333"/><rect x="-9" y="-20" width="18" height="6" fill="#999"/><path d="M-16 -4Q-16 14 0 14Q16 14 16 -4" stroke="#555" stroke-width="4" fill="none"/><path d="M0 14V30M-12 30H12" stroke="#555" stroke-width="5" stroke-linecap="round"/>',
  light: '<path d="M-18 -22H18L26 8H-26Z" fill="#555"/><ellipse cy="8" rx="26" ry="8" fill="#ffe14d"/><path d="M0 -22V-32M-14 -30H14" stroke="#555" stroke-width="5"/><rect x="-6" y="8" width="12" height="20" fill="#777"/>',
  banner: '<rect x="-30" y="-18" width="60" height="30" rx="5" fill="#e5484d"/><path d="M-22 -4H22" stroke="#ffd93b" stroke-width="5"/><path d="M-26 -18V-28M26 -18V-28" stroke="#555" stroke-width="3"/>',
  tree: '<polygon points="0,-30 -16,-8 16,-8" fill="#2e9b56"/><polygon points="0,-18 -22,8 22,8" fill="#26904f"/><polygon points="0,-4 -28,26 28,26" fill="#1f7a43"/><rect x="-5" y="26" width="10" height="8" fill="#6b4019"/><circle cy="-30" r="5" fill="#ffd93b"/>',
  patty: '<ellipse cy="-8" rx="26" ry="12" fill="#e0a050"/><rect x="-26" y="-4" width="52" height="8" fill="#6b3a1a"/><rect x="-26" y="4" width="52" height="5" fill="#7ac143"/><ellipse cy="14" rx="26" ry="9" fill="#e0a050"/>',
  net: '<circle cy="-8" r="18" fill="none" stroke="#c4568a" stroke-width="5"/><path d="M-18 -8H18M0 -26V10M0 10V32" stroke="#c4568a" stroke-width="3"/>',
  pan: '<circle cy="-6" r="20" fill="#444"/><circle cy="-6" r="14" fill="#666"/><rect x="18" y="-9" width="22" height="7" rx="3" fill="#333"/>'
};
const AIC = {
  clap: '<path d="M-6 22L-18 -6Q-20 -18 -11 -15L-5 -2L-2 -26Q1 -32 5 -26L7 -4L13 -23Q17 -27 19 -20L15 7Q11 22 -6 22Z" fill="#ffd93b" stroke="#a87b00" stroke-width="3"/>',
  up: '<g stroke="#ffd93b" stroke-width="8" stroke-linecap="round" fill="none"><path d="M-14 30V2M14 30V2M-14 2Q-30 -10 -28 -28M14 2Q30 -10 28 -28"/></g><circle cx="-28" cy="-30" r="6" fill="#ffd93b"/><circle cx="28" cy="-30" r="6" fill="#ffd93b"/>',
  jump: '<g stroke="#8fd8ff" stroke-width="8" stroke-linecap="round" fill="none"><path d="M0 24V-24M-14 -10L0 -26L14 -10"/></g><path d="M-22 30H22" stroke="#ffd93b" stroke-width="7" stroke-linecap="round"/>',
  bow: '<g stroke="#ff9ec7" stroke-width="8" stroke-linecap="round" fill="none"><path d="M-24 -20Q-24 20 14 20M4 8L16 20L4 32"/></g>'
};
const icon = (k, s = 64, S = IC) => `<svg viewBox="-36 -36 72 72" width="${s}" height="${s}">${S[k]}</svg>`;

/* ---------- сцены главы 3 ---------- */
const COL5 = ["#ff4d6d", "#ffd93b", "#3b9cff", "#3ddc84", "#b36bff"], BX5 = [560, 680, 800, 920, 1040];
const bY = x => { const t = (x - 520) / 560; return 120 + 360 * t * (1 - t) + 24; };
const fish = (x, y, c, s = 1, hat = "#e5484d") => `<g class="fish" transform="translate(${x} ${y}) scale(${s})"><g class="bounce"><path d="M-40 0L-72 -24V24Z" fill="${c}"/><ellipse rx="46" ry="30" fill="${c}"/><path d="M-6 -30Q6 -48 20 -30Z" fill="${c}"/><circle cx="22" cy="-8" r="10" fill="#fff"/><circle cx="25" cy="-8" r="4.5" fill="#111"/><path d="M10 10Q24 20 36 8" stroke="#222" stroke-width="3" fill="none"/><polygon points="4,-28 -10,-54 18,-54" fill="${hat}"/><circle cx="4" cy="-56" r="5" fill="#fff"/></g></g>`;
const FC = ["#f08fb0", "#8d7cd6", "#ffb347", "#6fd0a0", "#ff7d6b", "#5cc8ff"];
const slot3 = (id, kind, x, y, sc = 2) => `<g class="slot" data-slot="${id}" data-kind="${kind}" data-sc="${sc}" transform="translate(${x} ${y})"><circle r="46" fill="rgba(255,255,255,.14)" stroke="#fff" stroke-width="4" stroke-dasharray="10 8" class="sl"/><g class="ph"></g></g>`;
const SCENES = [
  i => base(i) + house(160, 770, 1, "#f08fb0") + house(1450, 765, 1, "#ff7d6b") + ground(i) +
    `<g fill="#e8d6a8" opacity=".7">${[0, 1, 2, 3, 4, 5, 6].map(k => `<ellipse cx="${300 + k * 170}" cy="${830 + (k % 2) * 20}" rx="70" ry="14"/>`).join("")}</g>` + sprinkles +
    `<rect x="566" y="270" width="10" height="292" fill="#7a4b17"/><rect x="1026" y="270" width="10" height="292" fill="#7a4b17"/><rect x="640" y="330" width="320" height="150" rx="10" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="14 10" opacity=".6"/>` +
    `<rect x="560" y="560" width="480" height="76" rx="12" fill="#8a5a34" stroke="#5a3512" stroke-width="6"/><rect x="560" y="560" width="480" height="14" fill="#c98a4a"/><rect x="720" y="636" width="160" height="44" fill="#7a4b17"/>` +
    `<g class="beams"><polygon class="beam" points="570,290 630,560 880,560" fill="#fff6a8" opacity=".3"/><polygon class="beam" points="1030,290 720,560 970,560" fill="#ffb3de" opacity=".3"/><circle class="glow" cx="570" cy="290" r="130" fill="url(#lg)"/><circle class="glow" cx="1030" cy="290" r="130" fill="url(#lg)"/></g>` +
    slot3("lightL", "light", 570, 270, 1.7) + slot3("lightR", "light", 1030, 270, 1.7) + slot3("banner", "banner", 800, 400, 2.6) + slot3("mic", "mic", 800, 500, 2) + slot3("tree", "tree", 1130, 520, 2.2) +
    `<path d="M520 120Q800 300 1080 120" stroke="#1d3a2a" stroke-width="9" fill="none"/><rect x="510" y="100" width="14" height="150" fill="#7a4b17"/><rect x="1076" y="100" width="14" height="150" fill="#7a4b17"/>` +
    BX5.map((x, k) => `<g class="bulb" data-b="${k}"><circle class="glow" cx="${x}" cy="${bY(x)}" r="100" fill="url(#lg)"/><circle class="bb" cx="${x}" cy="${bY(x)}" r="28" fill="${COL5[k]}" stroke="#fff" stroke-width="5"/></g>`).join("") +
    fish(170, 840, FC[0], 1.1) + fish(330, 860, FC[3], .9) + fish(1330, 850, FC[1], 1) + fish(1480, 860, FC[4], 1.1) + `<g id="fxs"></g>`,
  i => `<rect x="-1600" y="-900" width="4800" height="2400" fill="#6a1b2a"/><g stroke="#4f1220" stroke-width="30" opacity=".6">${Array.from({ length: 30 }, (_, k) => `<path d="M${-800 + k * 130} -900V1500"/>`).join("")}</g><path d="M0 0Q200 300 150 700H0Z M1600 0Q1400 300 1450 700H1600Z" fill="#8c2a3c"/>` +
    `<rect x="-1600" y="700" width="4800" height="800" fill="#a56a35"/><g stroke="#7e4e24" stroke-width="3"><path d="M-1600 770H3200M-1600 840H3200M300 700V900M800 700V900M1300 700V900"/></g>` +
    `<ellipse cx="800" cy="720" rx="320" ry="40" fill="#fff6a8" opacity=".35"/><polygon points="660,0 940,0 1050,720 550,720" fill="#fff6a8" opacity=".15"/>` +
    `<g transform="translate(800 220)"><rect x="-150" y="-40" width="300" height="80" rx="12" fill="#222" stroke="#ffd93b" stroke-width="6"/><text y="12" text-anchor="middle" font-family="Nunito" font-weight="900" font-size="34" fill="#ffd93b">РЕПЕТИЦИЯ</text></g>` +
    `<g class="bounce">${[0, 1, 2, 3, 4].map(k => `<circle cx="${560 + k * 120}" cy="130" r="9" class="tw d${k % 3}" fill="${COL5[k]}"/>`).join("")}</g>`,
  i => base(i) + house(300, 770, .8, "#8d7cd6") + ground(i) + sprinkles + kelp(1500) + coral(200, "#ff7d9c") +
    `<g transform="translate(800 790)"><path d="M-170 0V-190Q-170 -420 0 -430Q170 -420 170 -190V0Z" fill="#6c7f9e"/><rect x="-120" y="-250" width="90" height="16" rx="8" fill="#334"/><rect x="30" y="-250" width="90" height="16" rx="8" fill="#334"/><path d="M-22 -240Q-40 -150 0 -130Q40 -150 22 -240Z" fill="#5e7190"/><path d="M-60 0V-80Q0 -120 60 -80V0Z" fill="#33415c"/></g>` +
    `<rect x="580" y="320" width="440" height="110" rx="14" fill="#fffbe8" stroke="#6b4019" stroke-width="6"/><g stroke="#333" stroke-width="2.5">${[340, 355, 370, 385, 400].map(y => `<path d="M600 ${y}H1000"/>`).join("")}</g><g id="staff"></g>`,
  i => `<rect x="-1600" y="-900" width="4800" height="2400" fill="url(#w)"/><rect x="-1600" y="-900" width="4800" height="2400" fill="#07203f" opacity=".35"/>` +
    `<g transform="translate(800 560) scale(.8)"><rect x="-260" y="40" width="520" height="60" rx="10" fill="#8a5a34"/><rect x="-262" y="-170" width="10" height="210" fill="#7a4b17"/><rect x="252" y="-170" width="10" height="210" fill="#7a4b17"/><rect x="-190" y="-120" width="380" height="140" rx="10" fill="#e5484d" opacity=".85"/><text y="-40" text-anchor="middle" font-family="Nunito" font-weight="900" font-size="46" fill="#ffd93b">С НОВЫМ ГОДОМ!</text><polygon points="-250,-170 -180,40 -60,40" fill="#fff6a8" opacity=".35"/><polygon points="250,-170 180,40 60,40" fill="#ffb3de" opacity=".35"/></g>` +
    `<path d="M300 120Q800 300 1300 120" stroke="#1d3a2a" stroke-width="7" fill="none"/>${[0, 1, 2, 3, 4, 5, 6].map(k => `<circle class="tw d${k % 3}" cx="${400 + k * 130}" cy="${150 + 80 * Math.sin((k / 6) * 3.14)}" r="12" fill="${COL5[k % 5]}"/>`).join("")}` +
    `<g class="show-only">${[0, 1, 2, 3, 4, 5, 6, 7].map(k => fish(120 + k * 190, 800 + (k % 3) * 26, ["#13486f", "#1b5b86", "#103a5a"][k % 3], 1.5 + (k % 2) * .3, FC[k % 6])).join("")}</g><g id="fxs3"></g>`
];
const showWorld = () => { $("#world").style.visibility = "visible"; $("#cast").style.visibility = "visible"; };

/* ---------- помощники ---------- */
function fillSlot(sl, kind) { sl.classList.add("filled"); sl.querySelector(".ph").innerHTML = `<g transform="scale(${sl.dataset.sc})">${IC[kind]}</g>`; sl.querySelector(".sl").style.display = "none"; }
const ACTS = [["clap", "Хлопок"], ["up", "Руки вверх"], ["jump", "Прыжок"], ["bow", "Поклон"]];
async function act(k) { const g = document.querySelector("#patG > g"), c = "a-" + ACTS[k][0]; g.classList.remove(c); void g.getBoundingClientRect(); g.classList.add(c); tone([440, 520, 330, 260][k], .25, "triangle", .12); await wait(520); g.classList.remove(c); }
const NOTES = { do: ["До", 523, "#ff4d6d", 420], re: ["Ре", 587, "#ff9a3c", 405], mi: ["Ми", 659, "#ffd93b", 390], sol: ["Соль", 784, "#3ddc84", 360], la: ["Ля", 880, "#3b9cff", 345] };
const MEL = ["do", "mi", "sol", "la", "sol", "re"];
const FEST = ["do", "mi", "sol", "la", "sol", "mi", "re", "do", "mi", "sol", "la", "la", "sol", "re", "mi", "do"];
let music = [];
function playSeq(seq, gap = 480, on) { seq.forEach((k, i) => music.push(setTimeout(() => { tone(NOTES[k][1], .4, "triangle", .16); on?.(k, i); }, i * gap))); return seq.length * gap; }
const stopMusic = () => { music.forEach(clearTimeout); music = []; };
const head = (k, i, c = "#222") => `<ellipse cx="${630 + i * 65}" cy="${NOTES[k][3]}" rx="13" ry="10" fill="${c}"/><path d="M${642 + i * 65} ${NOTES[k][3]}V${NOTES[k][3] - 45}" stroke="${c}" stroke-width="3"/>`;
const noteCard = (k, i) => { const y = [44, 41, 38, 0, 32, 29][["do", "re", "mi", "fa", "sol", "la"].indexOf(k)]; return `<button class="tb note" data-n="${k}" data-i="${i}"><svg viewBox="0 0 60 56" width="62" height="56"><rect width="60" height="56" rx="8" fill="#fffbe8"/><g stroke="#333" stroke-width="1.5">${[14, 20, 26, 32, 38].map(v => `<path d="M4 ${v}H56"/>`).join("")}</g><ellipse cx="30" cy="${y}" rx="7" ry="5.5" fill="${NOTES[k][2]}" stroke="#222" stroke-width="2"/><path d="M36 ${y}V${y - 22}" stroke="#222" stroke-width="2"/></svg><small>${NOTES[k][0]}</small></button>`; };

/* универсальная игра «повтори последовательность» */
function simon(o) {
  return new Promise(res => {
    let r = 0, seq = [], inp = [], acc = false;
    const start = async keep => {
      inp = []; acc = false; if (!keep) seq = Array.from({ length: o.lens[r] }, () => Math.floor(Math.random() * o.n));
      $("#pr").textContent = `Раунд ${r + 1} из ${o.lens.length}. Смотри внимательно...`; await wait(900);
      for (const k of seq) { await o.flash(k); await wait(160); }
      $("#pr").textContent = "Твоя очередь!"; acc = true;
    };
    const h = async e => {
      const el = e.target.closest(o.sel); if (!el || !acc) return; const k = +el.dataset[o.attr]; o.press(k);
      if (k !== seq[inp.length]) { acc = false; buzz(); o.wrong(); await wait(1700); start(true); return; }
      inp.push(k);
      if (inp.length === seq.length) {
        acc = false; ding(); r++;
        if (r === o.lens.length) { o.root.removeEventListener("click", h); await wait(700); res(); } else { o.next(r); await wait(1400); start(false); }
      }
    };
    o.root.addEventListener("click", h); start(false);
  });
}

/* ---------- задание 1: подготовка сцены ---------- */
const T1 = { mic: ["Микрофон", "mic"], light: ["Прожектор", "light"], banner: ["Баннер", "banner"], tree: ["Ёлка", "tree"], patty: ["Крабсбургер", null, P, "А это точно не для меня? Это же закуска!"], net: ["Сачок", null, B, "Сачок для медуз? Сегодня мы не охотимся!"], pan: ["Сковородка", null, B, "Сковородка? Нет, крабсбургеры мы на сцене не жарим."] };
function task1() {
  return new Promise(resolve => {
    let sel = null, filled = 0;
    const tray = setTray("Выбери предмет внизу и нажми на место на площади", `<div class="row">${shuffle(Object.keys(T1)).map(k => `<button class="tb" data-d="${k}" aria-label="${T1[k][0]}">${icon(k)}<small>${T1[k][0]}</small></button>`).join("")}</div>`);
    say1(B, "Сцене нужен микрофон, два прожектора, баннер и ёлка. Выбирай внимательно!");
    tray.onclick = e => { const b = e.target.closest("[data-d]"); if (!b || b.disabled) return; sel = b.dataset.d; tray.querySelectorAll(".tb").forEach(x => x.classList.toggle("sel", x === b)); tone(500, .08); };
    const h = e => {
      const sl = e.target.closest(".slot"); if (!sl || sl.classList.contains("filled")) return;
      if (!sel) { toast("Сначала выбери предмет внизу"); return; }
      const it = T1[sel];
      if (!it[1]) { buzz(); shake(sl); face(it[2], "worried"); say1(it[2], it[3]); return; }
      if (it[1] !== sl.dataset.kind) { buzz(); shake(sl); face(B, "worried"); say1(B, `«${it[0]}» сюда не подойдёт. Подумай, где ему самое место!`); return; }
      fillSlot(sl, it[1]); filled++; ding(); face(B, "happy"); say1(B, pick(["Отлично, это то, что нужно!", "Сцена оживает!", "Вот так выглядит настоящее шоу!"]));
      const left = document.querySelectorAll(`.slot[data-kind="${it[1]}"]:not(.filled)`).length;
      if (!left) { const b = tray.querySelector(`[data-d="${sel}"]`); b.disabled = true; b.classList.remove("sel"); sel = null; }
      if (filled === 5) { $("#world").removeEventListener("click", h); setTimeout(() => { hideTray(); resolve(); }, 1000); }
    };
    $("#world").addEventListener("click", h);
  });
}

/* ---------- задание 2: репетиция с Патриком ---------- */
const PWRONG = ["Это... не то, что я хотел сделать. Я хотел поклониться, но вышел из строя!", "Я перепутал! В голове у меня сейчас морской ёж.", "Ведущие не ошибаются! Это был такой художественный приём."];
function task2() {
  const tray = setTray("Повтори за Патриком", `<div class="row">${ACTS.map((a, i) => `<button class="tb" data-a="${i}" aria-label="${a[1]}">${icon(a[0], 60, AIC)}<small>${a[1]}</small></button>`).join("")}</div><div class="pr" id="pr"></div>`);
  return simon({
    lens: [3, 4, 5], n: 4, root: tray, sel: "[data-a]", attr: "a", flash: act, press: k => act(k),
    wrong: () => { face(P, "sad"); say1(P, pick(PWRONG)); },
    next: r => { face(P, "happy"); say1(P, r === 1 ? "Я уже почти профессионал!" : "Ещё сложнее? Я готов! Наверное!"); }
  }).then(hideTray);
}

/* ---------- задание 3: ноты Сквидварда ---------- */
function task3() {
  return new Promise(resolve => {
    let seq = [], busy = false; const staff = $("#staff"); staff.innerHTML = "";
    const tray = setTray("Нотные листы перепутались! Сыграй мелодию в правильном порядке", `<div class="row"><button class="act" id="hear">▶ Послушать</button>${shuffle(MEL).map(noteCard).join("")}</div><div class="pr" id="pr">Нот: 0/6</div>`);
    const reset = () => { seq = []; staff.innerHTML = ""; tray.querySelectorAll(".note").forEach(b => b.disabled = false); $("#pr").textContent = "Нот: 0/6"; };
    tray.onclick = e => {
      if (e.target.closest("#hear")) { if (busy) return; busy = true; staff.innerHTML = ""; const ms = playSeq(MEL, 520, (k, i) => staff.insertAdjacentHTML("beforeend", head(k, i, "#c8322f"))); setTimeout(() => { busy = false; staff.innerHTML = seq.map((k, i) => head(k, i)).join(""); }, ms + 200); return; }
      const b = e.target.closest(".note"); if (!b || b.disabled || busy) return; const k = b.dataset.n; tone(NOTES[k][1], .4, "triangle", .16);
      if (k === MEL[seq.length]) {
        b.disabled = true; staff.insertAdjacentHTML("beforeend", head(k, seq.length)); seq.push(k); $("#pr").textContent = `Нот: ${seq.length}/6`;
        if (seq.length === 6) { busy = true; face(S, "happy"); playSeq(MEL.concat(FEST), 300); hideTray(); setTimeout(resolve, 1500); }
      } else { buzz(); shake(tray); face(S, "worried"); say1(S, pick(["Фальшь! Моё ухо страдает.", "Нет-нет-нет. Это не по порядку.", "Хм. Если так играть, зрители разбегутся."])); reset(); }
    };
  });
}

/* ---------- задание 4: гирлянда на площади ---------- */
function task4() {
  const bulbs = [...document.querySelectorAll(".bulb")];
  setTray("Повтори порядок огоньков", `<div class="pr" id="pr"></div>`);
  const flash = async k => { bulbs[k].classList.add("on"); tone(330 + k * 90, .3, "triangle", .15); await wait(420); bulbs[k].classList.remove("on"); };
  return simon({
    lens: [3, 4, 5, 6], n: 5, root: $("#world"), sel: ".bulb", attr: "b", flash,
    press: k => { bulbs[k].classList.add("on"); setTimeout(() => bulbs[k].classList.remove("on"), 250); tone(330 + k * 90, .3, "triangle", .15); },
    wrong: () => { face(B, "worried"); say1(B, pick(["Почти! Смотри внимательнее.", "Ой, огоньки запутались. Давай ещё раз!"])); },
    next: () => { face(B, "happy"); say1(B, "Верно! Теперь последовательность длиннее!"); }
  }).then(hideTray);
}

/* ---------- эффекты ---------- */
function confetti() {
  for (const id of ["#fxs", "#fxs3"]) {
    let h = ""; for (let i = 0; i < 50; i++) h += `<rect class="snowf" x="${Math.random() * 1600}" y="${-30 - Math.random() * 200}" width="9" height="15" fill="${pick(COL5)}" style="animation-duration:${4 + Math.random() * 4}s;animation-delay:-${Math.random() * 6}s"/>`;
    $(id).innerHTML = h;
  }
}
function restoreStage() { document.querySelectorAll(".slot").forEach(sl => fillSlot(sl, sl.dataset.kind)); document.body.classList.add("stage"); }
const hasSnow = () => true;

/* ---------- сюжет ---------- */
const STAGES = {
  async intro() {
    cam(0); moveB(460); moveP(1140); moveS(1900); await wait(1800);
    await say(B, "happy", "Матя! У меня появилась великолепная идея! Мы устроим такое представление, что весь Бикини Боттом его запомнит!");
    await say(P, "happy", "А там будут закуски?");
    await say(B, "worried", "Патрик, мы ещё даже сцену не подготовили!");
    await say(B, "sad", "Украшения и гирлянды есть, а праздника в сердцах до сих пор нет. Может, настоящий концерт его вернёт?");
    const c = await ask(["Отличная идея!", "А мы успеем подготовиться?"]);
    await say(B, "happy", c === 0 ? "Ура! Тогда за дело!" : "Успеем, если будем работать вместе. Начнём со сцены!");
  },
  async t1() {
    cam(0); moveB(460); moveP(1900); await wait(1500);
    await say(B, "worried", "Вот площадь. Подиум есть, а остального нет. Предметы лежат внизу.");
    await task1(); document.body.classList.add("stage"); ding(); await wait(1200);
    await say(B, "wow", "Смотри, как засияла сцена! Теперь здесь можно выступать!");
  },
  async t2() {
    cam(1); moveB(460); moveP(800); await wait(2400);
    await say(P, "happy", "Я решил: ведущим буду Я! Потому что у меня есть голос!");
    await say(B, "worried", "Патрик, а ты знаешь, что делает ведущий?");
    await say(P, "wow", "Стоит. Говорит. Потом ест.");
    await say(B, "happy", "Ладно, давай порепетируем. Матя, помоги мне показать ему движения!");
    await task2();
    await say(P, "happy", "Я профессиональный ведущий! Можно сразу на сцену? И закуски?");
    await say(B, "happy", "Патрик, ты невероятен! Закуски — после шоу.");
  },
  async t3() {
    cam(2); moveB(460); moveP(1900); moveS(1140); await wait(2400);
    await say(S, "worried", "А, это вы. Я согласился сыграть, но мелодия не готова.");
    await say(B, "happy", "Сквидвард, это Матя! Она поможет собрать ноты!");
    const c = await ask(["Давайте соберём вместе!", "А вы точно успеете?"]);
    await say(S, c === 0 ? "worried" : "sad", c === 0 ? "Хм. Только слушай внимательно. Я не повторяю дважды." : "Я всегда успеваю. Просто не люблю торопиться.");
    await say(S, "worried", "Нажми «Послушать» и разложи ноты по порядку.");
    await task3(); face(S, "happy"); await wait(6500);
    await say(S, "happy", "Неплохо. Для первой репетиции.");
  },
  async t4() {
    cam(0); moveB(460); moveP(1140); moveS(1900); await wait(2200);
    await say(B, "happy", "Остался главный момент — иллюминация над площадью!");
    await say(P, "worried", "Она потухла. Я долго смотрел. Почти моргнул.");
    await say(B, "worried", "Запомни, как загораются лампочки, и повтори. Последовательность будет расти!");
    await task4(); document.body.classList.add("all"); ding(); await wait(2000);
    await say(B, "wow", "Площадь сияет! Всё готово к представлению!");
  },
  async show() {
    document.body.classList.add("show", "stage", "all"); confetti(); moveB(800); moveP(540); moveS(1060); cam(0); await wait(2500);
    music.push(setTimeout(() => playSeq(MEL.concat(FEST), 330), 0));
    await say(P, "happy", "Дамы и господа, рыбы и... другие рыбы! Добро пожаловать на лучшее представление в мире!");
    await say(B, "happy", "Матя, смотри! Весь город пришёл!");
    $("#cast").style.opacity = 0; cam(3); await wait(4200);
    $("#cast").style.opacity = 1; cam(0); await wait(2200);
    await say(S, "happy", "Хм... А ведь получается неплохо. Не говорите никому.");
    await say(B, "wow", "Это лучший вечер за долгое время!");
    stopMusic(); tone(90, .8, "sawtooth", .12);
    const bo = $("#blackout"); document.body.classList.add("dark"); bo.classList.add("fl"); await wait(1800); bo.classList.remove("fl"); bo.classList.add("on");
    await wait(900); const g = $("#glitch");
    g.textContent = "ПРАЗДНИК НЕ ДОЛЖЕН БЫЛ НАЧАТЬСЯ"; g.classList.add("on"); buzz(); await wait(3000);
    g.textContent = "ВЫ НАРУШИЛИ ПОСЛЕДОВАТЕЛЬНОСТЬ"; tone(70, .8, "square", .1); await wait(3000);
    g.classList.remove("on"); await wait(1500);
    $("#sym").classList.add("on"); tone(900, .4, "sine", .06); await wait(2200);
    await say(B, "sad", "Матя… Кажется, кто-то действительно не хочет, чтобы Новый год наступил…");
  }
};
const LASTSTAGE = "show";
function showEnd() { showWorld(); $("#end").hidden = false; $("#end").classList.add("black"); ding(); }

/* ---------- запуск ---------- */
async function play() {
  try {
    audio(); showWorld(); document.body.classList.add("lit");
    if (st.stage === "end") { return showEnd(); }
    if (st.stage === "new") st.stage = "intro";
    const from = ORDER.indexOf(st.stage);
    if (from >= 2) restoreStage();
    if (from >= 5) document.body.classList.add("all");
    for (let k = from; k < ORDER.length; k++) { st.stage = ORDER[k]; save(); await STAGES[ORDER[k]](); }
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
  $("#bNext").onclick = () => { location.href = "../chapter4/index.html"; };
}
init();
