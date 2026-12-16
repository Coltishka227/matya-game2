"use strict";
const $ = s => document.querySelector(s);
const KEY = "matya-ch1";
const wait = ms => new Promise(r => setTimeout(r, document.body.classList.contains("no-anim") ? Math.min(ms, 600) : ms));

/* ---------- сохранение ---------- */
let st = { stage: "new", line: 0, target: 0.3 + Math.random() * 0.4, anim: true, snd: true };
try { st = { ...st, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { /* нет сохранения */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* ok */ } };
function toast(t) { const e = $("#toast"); e.textContent = t; e.classList.add("show"); setTimeout(() => e.classList.remove("show"), 2600); }

/* ---------- звук ---------- */
let ac, noiseGain, filt;
function audioInit() {
  if (ac || !st.snd) return;
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    const buf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = ac.createBufferSource(); src.buffer = buf; src.loop = true;
    filt = ac.createBiquadFilter(); filt.type = "bandpass"; filt.frequency.value = 2000;
    noiseGain = ac.createGain(); noiseGain.gain.value = 0;
    src.connect(filt).connect(noiseGain).connect(ac.destination); src.start();
  } catch { ac = null; }
}
function setNoiseSound(v) {
  if (!ac || !st.snd) return;
  noiseGain.gain.setTargetAtTime(v * 0.12, ac.currentTime, 0.05);
  filt.frequency.setTargetAtTime(600 + v * 3500, ac.currentTime, 0.05);
}
function tone(f, dur = .15, type = "sine", vol = .12) {
  if (!ac || !st.snd) return;
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.value = f; g.gain.value = vol;
  g.gain.exponentialRampToValueAtTime(.0001, ac.currentTime + dur);
  o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + dur);
}
const ding = () => { tone(880, .5); setTimeout(() => tone(1320, .6), 120); };

/* ---------- экран телевизора ---------- */
const cv = $("#noise"), cx = cv.getContext("2d"), img = cx.createImageData(230, 170);
let level = 0, levelTarget = 0, tvOn = false;
function drawNoise(t) {
  level += (levelTarget - level) * 0.12;
  if (tvOn) {
    const a = Math.round(level * 255), d = img.data;
    for (let i = 0; i < d.length; i += 4) { const v = Math.random() * 255; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = a; }
    cx.putImageData(img, 0, 0);
    cx.fillStyle = `rgba(255,255,255,${0.15 * level})`; cx.fillRect(0, (t / 12) % 170, 230, 8);
    $("#bob").style.opacity = Math.max(0, 1 - level * 1.1) * (bobVisible ? 1 : 0);
  } else cx.clearRect(0, 0, 230, 170);
  requestAnimationFrame(drawNoise);
}
let bobVisible = false;
function setLevel(v) { levelTarget = v; setNoiseSound(v); }
function tvPower() {
  tvOn = true; level = levelTarget = 1; $("#tvglow").setAttribute("opacity", 1);
  audioInit(); setNoiseSound(1); tone(120, .4, "square", .08);
}

/* ---------- титры и камера ---------- */
async function caption(text, ms) {
  const c = $("#cap"); c.textContent = text; c.classList.add("on"); await wait(ms); c.classList.remove("on"); await wait(1200);
}
async function intro() {
  await wait(1500);
  await caption("31 декабря. Вечер перед Новым годом...", 3200);
  $("#world").classList.add("look"); await wait(2200 + 3000);
  $("#world").classList.remove("look"); await wait(2400);
}

/* ---------- настройка частоты ---------- */
function tune() {
  return new Promise(resolve => {
    const hud = $("#hud"), track = $("#track"), knob = $("#knob"), bars = [...document.querySelectorAll(".meter i")];
    hud.hidden = false;
    let pos = Math.random() < .5 ? 0.08 : 0.92, hold = 0, done = false;
    const upd = () => {
      knob.style.left = pos * 100 + "%";
      $("#freq").textContent = (80 + pos * 40).toFixed(1) + " МГц";
      const d = Math.abs(pos - st.target), lv = Math.min(1, Math.max(.0, (d - .015) / .2));
      setLevel(Math.max(.03, lv));
      const on = Math.round((1 - lv) * bars.length);
      bars.forEach((b, i) => b.classList.toggle("on", i < on));
      return d;
    };
    const setFrom = e => { const r = track.getBoundingClientRect(); pos = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); upd(); };
    track.onpointerdown = e => { track.setPointerCapture(e.pointerId); setFrom(e); track.onpointermove = setFrom; };
    track.onpointerup = () => { track.onpointermove = null; };
    const key = e => { if (e.key === "ArrowLeft") pos = Math.max(0, pos - .005); if (e.key === "ArrowRight") pos = Math.min(1, pos + .005); upd(); };
    document.addEventListener("keydown", key);
    bobVisible = true; upd();
    const loop = setInterval(() => {
      if (done) return;
      hold = upd() < .02 ? hold + 100 : 0;
      if (hold >= 900) {
        done = true; clearInterval(loop); document.removeEventListener("keydown", key);
        track.onpointerdown = null; hud.hidden = true; setLevel(0); ding(); resolve();
      }
    }, 100);
  });
}

/* ---------- ответ Мати ---------- */
function choose() {
  return new Promise(resolve => {
    const box = $("#choices"); box.hidden = false;
    box.onclick = e => {
      if (!e.target.closest("[data-c]")) return;
      box.hidden = true; box.onclick = null; tone(660, .15); setLevel(.7); resolve();
    };
  });
}

/* ---------- диалоги ---------- */
const MOUTH = {
  happy: "M-50 -222Q0 -165 50 -222Q0 -203 -50 -222Z", worried: "M-40 -200Q0 -232 40 -200Q0 -212 -40 -200Z",
  sad: "M-40 -192Q0 -230 40 -192Q0 -208 -40 -192Z", wow: "M-22 -226Q0 -170 22 -226Q0 -236 -22 -226Z"
};
const BROWS = { happy: 0, worried: 6, sad: 8, wow: -6 };
const LINES = [
  ["Губка Боб", "happy", "МАТЯ! Наконец-то! Я так долго пытался связаться с тобой!"],
  ["Матя", "", "Губка Боб?! Ты... в моём телевизоре?"],
  ["Губка Боб", "worried", "У нас в Бикини Боттом случилась ужасная неприятность!"],
  ["Губка Боб", "sad", "Новый год... он просто исчез!"],
  ["Губка Боб", "sad", "Праздничные огни погасли, и никто не помнит, что скоро праздник. Даже Патрик спросил, что такое ёлка!"],
  ["Матя", "", "Но как такое могло случиться?"],
  ["Губка Боб", "worried", "Не знаю! Сначала погасли огни на Конч-стрит, а потом всё будто выцвело. Ты наша последняя надежда!"],
  ["Губка Боб", "wow", "Матя, пожалуйста... нам нужна твоя помощь!", "cut"]
];
function setFace(ex) {
  $("#mpath").setAttribute("d", MOUTH[ex] || MOUTH.happy);
  const b = $("#brows").children; b[0].style.transform = `rotate(${BROWS[ex] || 0}deg)`; b[1].style.transform = `rotate(${-(BROWS[ex] || 0)}deg)`;
  [...b].forEach(p => { p.style.transformBox = "fill-box"; p.style.transformOrigin = "center"; });
}
let typing = null;
function showLine(i) {
  return new Promise(resolve => {
    const [who, ex, text, flag] = LINES[i], d = $("#dlg"), t = $("#txt"), bob = $("#bob");
    d.hidden = false; d.classList.toggle("matya", who === "Матя"); $("#who").textContent = who;
    $("#nx").style.visibility = "hidden"; t.textContent = "";
    bob.classList.toggle("talk", who !== "Матя" && st.anim);
    if (who !== "Матя") setFace(ex);
    if (flag === "cut") setLevel(.45);
    let n = 0, fullDone = false;
    const finish = () => { clearInterval(typing); t.textContent = text; fullDone = true; bob.classList.remove("talk"); $("#nx").style.visibility = "visible"; };
    typing = setInterval(() => { n++; t.textContent = text.slice(0, n); if (n % 3 === 0) tone(who === "Матя" ? 520 : 360, .05, "triangle", .05); if (n >= text.length) finish(); }, st.anim ? 32 : 0);
    d.onclick = () => { if (!fullDone) finish(); else { d.onclick = null; resolve(); } };
  });
}
async function talk() {
  bobVisible = true; setLevel(0);
  document.addEventListener("keydown", e => { if ((e.key === " " || e.key === "Enter") && !$("#dlg").hidden) { e.preventDefault(); $("#dlg").click(); } });
  for (; st.line < LINES.length; st.line++) { save(); await showLine(st.line); }
  $("#dlg").hidden = true;
}

/* ---------- финал ---------- */
async function finale() {
  $("#bob").classList.add("glitch"); setLevel(.5); await wait(1000);
  const s = $("#strange"); s.setAttribute("opacity", .9); setLevel(.5); tone(90, .6, "sawtooth", .08); await wait(1100);
  s.setAttribute("opacity", 0); bobVisible = false; setLevel(1); await wait(900);
  const m = $("#msg"); m.textContent = "СИГНАЛ ПОТЕРЯН"; m.classList.add("lost", "on"); levelTarget = .6; tone(70, 1.2, "square", .08); await wait(3200);
  setLevel(0); tvOn = false; $("#tvglow").setAttribute("opacity", 0); st.stage = "end"; save();
  showEnd();
}
function showEnd() { $("#end").hidden = false; ding(); }

/* ---------- запуск ---------- */
function snowInit() {
  const g = $("#snow"); let h = "";
  for (let i = 0; i < 70; i++) h += `<circle class="snowf" cx="${450 + Math.random() * 700}" cy="${-20 - Math.random() * 100}" r="${1.5 + Math.random() * 3}" fill="#fff" style="animation-duration:${6 + Math.random() * 7}s;animation-delay:-${Math.random() * 10}s"/>`;
  g.innerHTML = h;
}
async function play() {
  try {
    audioInit();
    if (st.stage === "end") return showEnd();
    if (st.stage === "new") { st.stage = "intro"; save(); await intro(); st.stage = "tune"; save(); }
    if (st.stage === "intro") { await intro(); st.stage = "tune"; save(); }
    tvPower();
    if (st.stage === "tune") {
      const m = $("#msg"); m.classList.add("on"); await wait(3200);
      await choose(); m.classList.remove("on"); await wait(600);
      await tune(); st.stage = "talk"; st.line = 0; save();
    }
    if (st.stage === "talk") { await talk(); await finale(); }
  } catch (e) { console.error(e); toast("Что-то пошло не так. Обнови страницу — прогресс сохранён."); }
}
function applyOpts() { document.body.classList.toggle("no-anim", !st.anim); }
function init() {
  snowInit(); requestAnimationFrame(drawNoise); applyOpts();
  $("#oAnim").checked = st.anim; $("#oSnd").checked = st.snd;
  $("#oAnim").onchange = e => { st.anim = e.target.checked; applyOpts(); save(); };
  $("#oSnd").onchange = e => { st.snd = e.target.checked; if (!st.snd) setNoiseSound(0); else audioInit(); save(); };
  const resumable = st.stage === "tune" || st.stage === "talk" || st.stage === "intro";
  $("#bStart").textContent = st.stage === "end" ? "Показать финал" : resumable ? "Продолжить" : "Начать";
  $("#bNew").hidden = st.stage === "new";
  $("#bStart").onclick = () => { $("#menu").hidden = true; play(); };
  $("#bNew").onclick = restart; $("#bAgain").onclick = restart;
  $("#bNext").onclick = () => { location.href = "../chapter2/index.html"; };
}
function restart() {
  st.stage = "new"; st.line = 0; st.target = 0.3 + Math.random() * 0.4; save(); location.reload();
}
init();
