"use strict";
const $ = s => document.querySelector(s);
const KEY = "matya-ch7", STK = "matya-stickers";
const B = "Губка Боб", P = "Патрик", M = "Матя";
const ORDER = ["portal", "cityIntro", "mg1", "mg2", "mg3", "twist", "ending"];

let st = { stage: "new", anim: true, snd: true };
try { st = { ...st, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { /* нет сохранения */ }
if (!ORDER.includes(st.stage) && !["new", "end"].includes(st.stage)) st.stage = "portal";

const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* ok */ } };
const wait = ms => new Promise(r => setTimeout(r, document.body.classList.contains("no-anim") ? Math.min(ms, 240) : ms));

function toast(t) {
  const e = $("#toast");
  e.textContent = t;
  e.classList.add("show");
  clearTimeout(toast.t);
  toast.t = setTimeout(() => e.classList.remove("show"), 2600);
}

function collect(id) {
  let a = [];
  try { a = JSON.parse(localStorage.getItem(STK)) || []; } catch { /* пусто */ }
  if (!a.includes(id)) {
    a.push(id);
    try { localStorage.setItem(STK, JSON.stringify(a)); } catch { /* ok */ }
  }
}

/* ---------- Звуковой движок (Web Audio API) ---------- */
let ac;
function audio() {
  if (!st.snd) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === "suspended") ac.resume();
  } catch { ac = null; }
}
function tone(f, dur = .15, type = "sine", vol = .09) {
  if (!ac || !st.snd) return;
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.value = f; g.gain.value = vol;
  g.gain.exponentialRampToValueAtTime(.0001, ac.currentTime + dur);
  o.connect(g).connect(ac.destination);
  o.start(); o.stop(ac.currentTime + dur);
}
const ding = () => { tone(880, .45); setTimeout(() => tone(1320, .55), 110); };
const chime = () => { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, .35, "triangle", .08), i * 90)); };
const buzz = () => tone(120, .32, "sawtooth", .07);
const popSnd = () => tone(520, .09, "sine", .08);
const portalSnd = () => { tone(260, .85, "sine", .08); setTimeout(() => tone(520, 1.05, "triangle", .07), 180); };

/* ---------- Камера и персонажи ---------- */
function fit() {
  const por = innerHeight > innerWidth;
  document.querySelectorAll(".panel svg,#cast").forEach(s => {
    s.setAttribute("viewBox", por ? "300 0 1000 900" : "0 0 1600 900");
    s.setAttribute("preserveAspectRatio", por ? "xMidYMax meet" : "xMidYMid slice");
  });
}
const cam = i => { $("#world").style.transform = `translateX(${-i * 50}%)`; };
const setHud = txt => { $("#hud").hidden = false; $("#hudTask").textContent = txt; };
const bubble = (html, ms = 3200) => {
  const b = $("#bub");
  b.innerHTML = html; b.hidden = false;
  clearTimeout(bubble.t);
  bubble.t = setTimeout(() => b.hidden = true, ms);
};
const say1 = (who, t, ms = 3200) => bubble(`<b>${who}:</b> ${t}`, ms);
const pos = (id, x, sc = 1) => { $(id).style.transform = `translate(${x}px,840px) scale(${sc})`; };
const moveM = (x, sc = 1) => pos("#matG", x, sc);
const moveB = (x, sc = 1) => pos("#bobG", x, sc);
const moveP = (x, sc = 1) => pos("#patG", x, sc);

function shake(el) {
  el.classList.remove("shake");
  void el.offsetWidth;
  el.classList.add("shake");
}

/* ---------- Мимика персонажей ---------- */
const BM = {
  happy: "M-42 -240Q0 -190 42 -240Q0 -222 -42 -240Z",
  worried: "M-36 -220Q0 -250 36 -220Q0 -230 -36 -220Z",
  sad: "M-36 -214Q0 -252 36 -214Q0 -230 -36 -214Z",
  wow: "M-20 -246Q0 -190 20 -246Q0 -256 -20 -246Z"
};
const PM = {
  happy: "M-30 -250Q0 -215 30 -250Q0 -238 -30 -250Z",
  worried: "M-26 -238Q0 -256 26 -238Q0 -246 -26 -238Z",
  wow: "M-14 -252Q0 -222 14 -252Q0 -258 -14 -252Z"
};
const BR = { happy: 0, worried: 7, sad: 9, wow: -7 };

function face(who, ex) {
  if (who === B) {
    $("#bPath").setAttribute("d", BM[ex] || BM.happy);
    [...$("#bBrows").children].forEach((p, k) => {
      p.style.transformBox = "fill-box";
      p.style.transformOrigin = "center";
      p.style.transform = `rotate(${(k ? -1 : 1) * (BR[ex] || 0)}deg)`;
    });
  }
  if (who === P) $("#pPath").setAttribute("d", PM[ex] || PM.happy);
}

/* ---------- Диалоги ---------- */
function say(who, ex, text) {
  return new Promise(resolve => {
    const d = $("#dlg"), t = $("#txt");
    $("#bub").hidden = true;
    d.hidden = false;
    d.className = who === M ? "matya" : who === P ? "pat" : "";
    $("#who").textContent = who;
    $("#nx").style.visibility = "hidden";
    t.textContent = "";
    if (who !== M) face(who, ex);
    const mouth = who === B ? $("#bMouth") : who === P ? $("#pMouth") : null;
    $("#matG").style.opacity = who === M ? 1 : .68;
    $("#bobG").style.opacity = who === B ? 1 : .68;
    $("#patG").style.opacity = who === P ? 1 : .68;
    if (mouth) mouth.classList.add("talk");
    let i = 0;
    const tick = () => {
      if (i < text.length) {
        t.textContent += text[i++];
        tone(who === P ? 220 : who === M ? 380 : 340, .04, "triangle", .028);
        setTimeout(tick, 25 + Math.random() * 14);
      } else {
        if (mouth) mouth.classList.remove("talk");
        $("#nx").style.visibility = "visible";
        d.onclick = () => {
          d.onclick = null;
          d.hidden = true;
          $("#matG").style.opacity = 1;
          $("#bobG").style.opacity = 1;
          $("#patG").style.opacity = 1;
          resolve();
        };
      }
    };
    tick();
  });
}

function setTray(title, html) {
  const t = $("#tray");
  t.innerHTML = `<div class="tt">${title}</div>${html}<div class="pr" id="pr"></div>`;
  t.hidden = false;
  return t;
}
function hideTray() { $("#tray").hidden = true; }

/* ---------- СЦЕНА 1: Карточка и портал ---------- */
function scenePortal() {
  let h = `<rect x="-1600" y="-900" width="4800" height="2400" fill="url(#portalRoomBg)"/>`;
  h += `<g id="cityPortal" transform="translate(800,340)">
    <circle r="240" fill="url(#goldCardPortal)" class="pulseGlow"/>
    <circle r="155" fill="#121c38" stroke="#ffd166" stroke-width="14"/>
    <circle r="130" fill="none" stroke="#9b87ff" stroke-width="5" stroke-dasharray="16 10" class="spinSlow"/>
    <circle id="ch7PortalCore" r="115" fill="url(#goldCardPortal)" opacity=".25" style="transition:opacity 1s"/>
    <g fill="#fff6b3">
      <circle class="floatSlow" cx="-175" cy="-65" r="5"/>
      <circle class="floatSlow2" cx="180" cy="-45" r="6" fill="#ffd166"/>
      <circle class="floatSlow" cx="-155" cy="95" r="4.5" fill="#9b87ff"/>
      <circle class="floatSlow2" cx="165" cy="88" r="5"/>
    </g>
  </g>`;

  // Золотая карточка в центре портала
  h += `<g id="startGoldCard" class="floatSlow" transform="translate(800,345)" style="cursor:pointer">
    <rect x="-150" y="-76" width="300" height="152" rx="16" fill="#f5c242" stroke="#fff3b0" stroke-width="5"/>
    <text x="0" y="-34" text-anchor="middle" fill="#4a2c00" font-size="15" font-weight="900" font-family="Nunito">ЗОЛОТАЯ КАРТОЧКА</text>
    <text x="0" y="-2" text-anchor="middle" fill="#2b1700" font-size="16" font-weight="900" font-family="Nunito">СЛЕДУЮЩАЯ ОСТАНОВКА —</text>
    <text x="0" y="24" text-anchor="middle" fill="#2b1700" font-size="17" font-weight="900" font-family="Nunito">ГОРОД ЗАБЫТЫХ ВЕЩЕЙ</text>
    <text x="0" y="56" text-anchor="middle" fill="#6e4400" font-size="13" font-weight="800" font-family="Nunito">Нажми на карточку, чтобы открыть портал</text>
  </g>`;

  h += `<path d="M-1600 780Q0 755 400 780T1000 790T1600 780T3200 790V1500H-1600Z" fill="#14182b"/>`;
  return h;
}

/* ---------- СЦЕНА 2: Город забытых вещей ---------- */
function sceneLostCity() {
  let h = `<rect x="-1600" y="-900" width="4800" height="2400" fill="url(#lostCityBg)"/>`;

  // Мягкое освещение и свет после восстановления улицы
  h += `<g id="streetLitLayer" opacity=".28">
    <circle cx="420" cy="240" r="360" fill="url(#cityLampGlow)"/>
    <circle cx="820" cy="220" r="420" fill="url(#cyanGlow)"/>
    <circle cx="1220" cy="250" r="360" fill="url(#cityLampGlow)"/>
  </g>`;

  // Парящие часы и фотографии в воздухе
  h += `<g class="floatSlow" transform="translate(260,175)">
    <circle r="38" fill="#fff3d1" stroke="#d4a373" stroke-width="6"/>
    <line x1="0" y1="0" x2="0" y2="-20" stroke="#222" stroke-width="4" stroke-linecap="round"/>
    <line x1="0" y1="0" x2="15" y2="6" stroke="#c8322f" stroke-width="3" stroke-linecap="round"/>
  </g>`;
  h += `<g class="floatSlow2" transform="translate(640,145) rotate(-7)">
    <rect x="-36" y="-26" width="72" height="52" rx="4" fill="#fff8e6" stroke="#ffd166" stroke-width="3"/>
    <rect x="-28" y="-18" width="56" height="32" fill="#4aa3e0"/>
    <circle cx="12" cy="-4" r="7" fill="#ffd93b"/>
  </g>`;
  h += `<g class="floatSlow" transform="translate(1140,165) rotate(6)">
    <rect x="-32" y="-24" width="64" height="48" rx="4" fill="#fff8e6" stroke="#9b87ff" stroke-width="3"/>
    <rect x="-24" y="-16" width="48" height="28" fill="#52d194"/>
  </g>`;
  h += `<g class="floatSlow2" transform="translate(1390,210)">
    <circle r="28" fill="#e9ecef" stroke="#7ce8ff" stroke-width="5"/>
    <line x1="0" y1="0" x2="-11" y2="-12" stroke="#222" stroke-width="3.5" stroke-linecap="round"/>
  </g>`;

  // Необычные дома, витрины и светящиеся вывески
  h += `<g>
    <rect x="140" y="310" width="270" height="410" rx="14" fill="#25335e" stroke="#4d649e" stroke-width="4"/>
    <rect x="172" y="340" width="206" height="42" rx="10" fill="#182242" stroke="#ffd166" stroke-width="3"/>
    <text x="275" y="367" text-anchor="middle" fill="#fff3b0" font-size="16" font-weight="900" font-family="Nunito">БЮРО НАХОДОК</text>
    <rect x="185" y="425" width="75" height="65" rx="8" fill="#9beeff" opacity=".28"/>
    <rect x="285" y="425" width="75" height="65" rx="8" fill="#ffd166" opacity=".28"/>
  </g>`;

  // Центральная башня и сцена
  h += `<g>
    <rect x="650" y="250" width="300" height="470" rx="16" fill="#2c3c6e" stroke="#647ec2" stroke-width="4"/>
    <polygon points="635,250 800,155 965,250" fill="#3a4e8c" stroke="#ffd166" stroke-width="4"/>
    <rect x="685" y="285" width="230" height="42" rx="10" fill="#182242" stroke="#7ce8ff" stroke-width="3"/>
    <text x="800" y="312" text-anchor="middle" fill="#aef6ff" font-size="16" font-weight="900" font-family="Nunito">ГОРОД ВЕЩЕЙ</text>
    <!-- Сцена внизу у башни -->
    <rect x="675" y="610" width="250" height="110" rx="10" fill="#4a3222" stroke="#8c5e3c" stroke-width="3"/>
  </g>`;

  // Правый дом
  h += `<g>
    <rect x="1190" y="330" width="270" height="390" rx="14" fill="#25335e" stroke="#4d649e" stroke-width="4"/>
    <rect x="1222" y="360" width="206" height="42" rx="10" fill="#182242" stroke="#ff8fab" stroke-width="3"/>
    <text x="1325" y="387" text-anchor="middle" fill="#ffd6e0" font-size="16" font-weight="900" font-family="Nunito">АРХИВ ПАМЯТИ</text>
    <rect x="1235" y="440" width="175" height="70" rx="8" fill="#9b87ff" opacity=".25"/>
  </g>`;

  // Забытые игрушки, книги, музыкальные инструменты и коробки на улице
  h += `<g transform="translate(460,695)">
    <rect x="-24" y="-22" width="48" height="32" rx="6" fill="#ff6b6b"/>
    <rect x="64" y="-18" width="42" height="28" rx="4" fill="#4ecdc4"/>
    <rect x="122" y="-26" width="52" height="36" rx="6" fill="#ffd166"/>
    <circle cx="545" cy="-14" r="18" fill="#ff8fab"/>
    <rect x="580" y="-28" width="46" height="34" rx="5" fill="#9b87ff"/>
  </g>`;

  // Элементы, которые загораются/появляются при восстановлении улицы (Мини-игра №3)
  h += `<g id="restoredStreetProps" opacity="0" style="transition:opacity .9s">
    <path d="M140 325Q480 390 800 325T1460 325" fill="none" stroke="#ffd166" stroke-width="6" stroke-dasharray="14 10"/>
    <circle cx="800" cy="212" r="24" fill="#fff3b0" stroke="#d4a373" stroke-width="4"/>
    <rect x="755" y="582" width="90" height="28" rx="6" fill="#ffd166"/>
  </g>`;

  // Частицы в воздухе
  h += `<g fill="#fff6b3" opacity=".75">
    <circle class="floatSlow" cx="340" cy="260" r="4"/>
    <circle class="floatSlow2" cx="560" cy="310" r="3.5" fill="#7ce8ff"/>
    <circle class="floatSlow" cx="1030" cy="275" r="4"/>
    <circle class="floatSlow2" cx="1280" cy="290" r="3.5" fill="#ffd166"/>
  </g>`;

  h += `<path d="M-1600 765Q0 740 400 765T1000 775T1600 765T3200 775V1500H-1600Z" fill="#18203b"/>`;
  return h;
}

const SCENES = [scenePortal, sceneLostCity];
const showWorld = () => {
  $("#world").style.visibility = "visible";
  $("#cast").style.visibility = "visible";
};

/* ---------- Универсальный перетаскиватель (мышь + палец) ---------- */
function attachPointerDrag(el, payload, onDrop) {
  let ghost = null;
  let active = false;

  el.addEventListener("pointerdown", e => {
    if (e.button !== undefined && e.button !== 0 && e.pointerType === "mouse") return;
    active = true;
    el.setPointerCapture(e.pointerId);

    ghost = document.createElement("div");
    ghost.textContent = payload.label;
    ghost.style.cssText =
      "position:fixed;z-index:40;pointer-events:none;padding:8px 13px;border-radius:12px;" +
      "background:#334880;border:2px solid #ffd966;color:#fff;font-weight:900;font-size:.9rem;" +
      `left:${e.clientX}px;top:${e.clientY}px;transform:translate(-50%,-50%);box-shadow:0 8px 20px rgba(0,0,0,.45);`;
    document.body.appendChild(ghost);
  });

  el.addEventListener("pointermove", e => {
    if (!active || !ghost) return;
    ghost.style.left = `${e.clientX}px`;
    ghost.style.top = `${e.clientY}px`;
  });

  el.addEventListener("pointerup", e => {
    if (!active) return;
    active = false;
    if (ghost) {
      ghost.remove();
      ghost = null;
    }
    const under = document.elementFromPoint(e.clientX, e.clientY);
    if (under) onDrop(under, payload);
  });
}

/* ---------- МИНИ-ИГРА №1: «Бюро потерянных вещей» ---------- */
function miniGame1() {
  return new Promise(resolve => {
    setHud("Мини-игра 1/3: Бюро потерянных вещей");
    const items = [
      { id: "photo", label: "Фотография", cat: "memories", color: "#ffd166" },
      { id: "vinyl", label: "Музыкальная пластинка", cat: "music", color: "#4ecdc4" },
      { id: "toy", label: "Игрушка", cat: "toys", color: "#ff8fab" },
      { id: "book", label: "Книга", cat: "memories", color: "#9b87ff" },
      { id: "decor", label: "Украшение", cat: "misc", color: "#ff9f1c" },
      { id: "clock", label: "Часы", cat: "misc", color: "#7ce8ff" }
    ];
    const cats = [
      { id: "memories", title: "Воспоминания" },
      { id: "music", title: "Музыка" },
      { id: "toys", title: "Игрушки" },
      { id: "misc", title: "Разное" }
    ];

    let selectedId = null;
    let sorted = 0;
    const placedByCat = { memories: [], music: [], toys: [], misc: [] };

    const render = () => {
      const chipsHtml = items.map(it => {
        const isDone = Object.values(placedByCat).some(arr => arr.includes(it.label));
        const isSel = selectedId === it.id;
        return `<button type="button" class="item-chip ${isDone ? "done" : ""} ${isSel ? "sel" : ""}" data-id="${it.id}">
          <span class="chip-dot" style="background:${it.color}"></span>
          <span>${it.label}</span>
        </button>`;
      }).join("");

      const catsHtml = cats.map(c => {
        const tags = placedByCat[c.id].map(lbl => `<span class="placed-tag">${lbl}</span>`).join("");
        return `<button type="button" class="cat-btn" data-cat="${c.id}">
          <span>${c.title}</span>
          <span class="cat-placed">${tags}</span>
        </button>`;
      }).join("");

      setTray(
        "Рассортируй вещи по категориям: перетащи или выбери предмет и нажми категорию",
        `<div class="bureau-wrap">
          <div class="bureau-pool" id="mg1Pool">${chipsHtml}</div>
          <div class="cats-grid" id="mg1Cats">${catsHtml}</div>
        </div>`
      );
      $("#pr").textContent = `Рассортировано: ${sorted}/${items.length}`;

      $("#mg1Pool").querySelectorAll(".item-chip:not(.done)").forEach(chip => {
        const obj = items.find(x => x.id === chip.dataset.id);
        chip.onclick = () => {
          popSnd();
          selectedId = selectedId === obj.id ? null : obj.id;
          render();
        };
        attachPointerDrag(chip, obj, (underEl, payload) => {
          const catBtn = underEl.closest("[data-cat]");
          if (catBtn) tryPlace(payload, catBtn.dataset.cat, catBtn);
        });
      });

      $("#mg1Cats").querySelectorAll("[data-cat]").forEach(catBtn => {
        catBtn.onclick = () => {
          if (!selectedId) {
            toast("Сначала выбери предмет на столе!");
            return;
          }
          const obj = items.find(x => x.id === selectedId);
          if (obj) tryPlace(obj, catBtn.dataset.cat, catBtn);
        };
      });
    };

    const tryPlace = (obj, catId, catBtn) => {
      const already = Object.values(placedByCat).some(arr => arr.includes(obj.label));
      if (already) return;
      if (obj.cat === catId) {
        placedByCat[catId].push(obj.label);
        sorted++;
        selectedId = null;
        ding();
        render();
        $("#pr").textContent = `«${obj.label}» отправляется в «${cats.find(c => c.id === catId).title}»! (${sorted}/${items.length})`;
        if (sorted === items.length) {
          const glow = document.querySelector("#streetLitLayer");
          if (glow) glow.setAttribute("opacity", ".62");
          chime();
          setTimeout(() => { hideTray(); resolve(); }, 1100);
        }
      } else {
        buzz();
        shake(catBtn);
        $("#pr").textContent = `«${obj.label}» не совсем подходит для этой категории — попробуй другую!`;
      }
    };

    render();
  });
}

/* ---------- МИНИ-ИГРА №2: «Верни владельцу» ---------- */
function miniGame2() {
  return new Promise(resolve => {
    setHud("Мини-игра 2/3: Верни владельцу");
    const tasks = [
      {
        id: "photo",
        item: "Фотография",
        ownerId: "holiday",
        ownerName: "Житель в шарфе",
        badge: "ШФ",
        color: "#ffd166",
        desc: "Потерял воспоминание о празднике",
        hint: "Подсказка: ищи того, кто утратил память о торжестве и празднике."
      },
      {
        id: "vinyl",
        item: "Музыкальная пластинка",
        ownerId: "musician",
        ownerName: "Житель с нотами",
        badge: "НТ",
        color: "#4ecdc4",
        desc: "Забыл свою любимую мелодию",
        hint: "Подсказка: пластинка нужна тому, кто любит музыку и мелодии."
      },
      {
        id: "toy",
        item: "Игрушка",
        ownerId: "kid",
        ownerName: "Малыш в колпачке",
        badge: "МК",
        color: "#ff8fab",
        desc: "Давно искал любимую игрушку",
        hint: "Подсказка: посмотри на самого юного жителя в колпачке."
      },
      {
        id: "decor",
        item: "Новогоднее украшение",
        ownerId: "prep",
        ownerName: "Житель с фонариком",
        badge: "ФН",
        color: "#9b87ff",
        desc: "Забыл о подготовке к празднику",
        hint: "Подсказка: украшение поможет вспомнить о подготовке к празднику."
      }
    ];

    let selectedTaskId = null;
    let returned = 0;
    const returnedIds = new Set();

    const render = () => {
      const itemsHtml = tasks.map(t => {
        const done = returnedIds.has(t.id);
        const sel = selectedTaskId === t.id;
        return `<button type="button" class="item-chip ${done ? "done" : ""} ${sel ? "sel" : ""}" data-task="${t.id}">
          <span class="chip-dot" style="background:${t.color}"></span>
          <span>${t.item}</span>
        </button>`;
      }).join("");

      const ownersHtml = tasks.map(t => {
        const done = returnedIds.has(t.ownerId);
        return `<button type="button" class="owner-btn ${done ? "done" : ""}" data-owner="${t.ownerId}">
          <span class="owner-badge" style="background:${t.color}">${t.badge}</span>
          <span>
            <span class="owner-title">${t.ownerName}</span>
            <span class="owner-desc">${t.desc}</span>
            ${done ? `<span class="owner-got">Возвращено: ${t.item} ✦</span>` : ""}
          </span>
        </button>`;
      }).join("");

      setTray(
        "Сопоставь забытые вещи с их владельцами по описаниям и внешнему виду",
        `<div class="match-wrap">
          <div class="match-items" id="mg2Items">${itemsHtml}</div>
          <div class="owners-row" id="mg2Owners">${ownersHtml}</div>
        </div>`
      );
      $("#pr").textContent = `Возвращено вещей: ${returned}/${tasks.length}`;

      $("#mg2Items").querySelectorAll(".item-chip:not(.done)").forEach(btn => {
        btn.onclick = () => {
          popSnd();
          selectedTaskId = selectedTaskId === btn.dataset.task ? null : btn.dataset.task;
          render();
        };
      });

      $("#mg2Owners").querySelectorAll("[data-owner]").forEach(card => {
        card.onclick = () => {
          if (!selectedTaskId) {
            toast("Сначала выбери предмет сверху!");
            return;
          }
          const task = tasks.find(x => x.id === selectedTaskId);
          if (!task) return;
          if (task.ownerId === card.dataset.owner) {
            returnedIds.add(task.id);
            returned++;
            selectedTaskId = null;
            ding();
            render();
            $("#pr").textContent = `«${task.item}» вернулась к владельцу! (${returned}/${tasks.length})`;
            if (returned === tasks.length) {
              chime();
              setTimeout(() => { hideTray(); resolve(); }, 1100);
            }
          } else {
            buzz();
            shake(card);
            $("#pr").textContent = task.hint;
          }
        };
      });
    };

    render();
  });
}

/* ---------- МИНИ-ИГРА №3: «Восстанови улицу» ---------- */
function miniGame3() {
  return new Promise(resolve => {
    setHud("Мини-игра 3/3: Восстанови улицу");
    const parts = [
      { id: "clock", label: "Часы на башню", spot: "tower", spotText: "Башня", doneText: "Часы на башне" },
      { id: "garland", label: "Праздничная гирлянда", spot: "garland", spotText: "Фасад домов", doneText: "Гирлянда сияет" },
      { id: "instrument", label: "Музыкальный инструмент", spot: "stage", spotText: "Сцена", doneText: "Инструмент на сцене" },
      { id: "photos", label: "Фотографии", spot: "stand", spotText: "Стенд памяти", doneText: "Фото на стенде" },
      { id: "ornaments", label: "Новогодние украшения", spot: "ornaments", spotText: "Праздничная зона", doneText: "Украшения на месте" }
    ];

    let selectedId = null;
    let placed = 0;
    const placedMap = {};

    const render = () => {
      const chipsHtml = parts.map(p => {
        const done = Boolean(placedMap[p.id]);
        const sel = selectedId === p.id;
        return `<button type="button" class="item-chip ${done ? "done" : ""} ${sel ? "sel" : ""}" data-part="${p.id}">
          <span>${p.label}</span>
        </button>`;
      }).join("");

      const spotsHtml = parts.map(p => {
        const done = Boolean(placedMap[p.id]);
        return `<button type="button" class="spot-btn ${done ? "done" : ""}" data-spot="${p.spot}">
          <span class="spot-hint">${p.spotText}</span>
          <span class="spot-val">${done ? p.doneText : "Место для установки"}</span>
        </button>`;
      }).join("");

      setTray(
        "Верни элементы на центральную улицу: перетащи или выбери предмет и нажми место",
        `<div class="street-mg-wrap">
          <div class="match-items" id="mg3Tray">${chipsHtml}</div>
          <div class="spots-grid" id="mg3Spots">${spotsHtml}</div>
        </div>`
      );
      $("#pr").textContent = `Восстановлено элементов: ${placed}/${parts.length}`;

      $("#mg3Tray").querySelectorAll(".item-chip:not(.done)").forEach(chip => {
        const p = parts.find(x => x.id === chip.dataset.part);
        chip.onclick = () => {
          popSnd();
          selectedId = selectedId === p.id ? null : p.id;
          render();
        };
        attachPointerDrag(chip, p, (underEl, payload) => {
          const spotBtn = underEl.closest("[data-spot]");
          if (spotBtn) tryPlace(payload, spotBtn.dataset.spot, spotBtn);
        });
      });

      $("#mg3Spots").querySelectorAll("[data-spot]").forEach(spotBtn => {
        spotBtn.onclick = () => {
          if (!selectedId) {
            toast("Сначала выбери предмет сверху!");
            return;
          }
          const p = parts.find(x => x.id === selectedId);
          if (p) tryPlace(p, spotBtn.dataset.spot, spotBtn);
        };
      });
    };

    const tryPlace = (part, spotId, spotBtn) => {
      if (placedMap[part.id]) return;
      if (part.spot === spotId) {
        placedMap[part.id] = true;
        placed++;
        selectedId = null;
        ding();
        render();
        $("#pr").textContent = `${part.doneText}! (${placed}/${parts.length})`;
        if (placed === parts.length) {
          const lit = document.querySelector("#streetLitLayer");
          const props = document.querySelector("#restoredStreetProps");
          if (lit) lit.setAttribute("opacity", "1");
          if (props) props.setAttribute("opacity", "1");
          chime();
          setTimeout(() => { hideTray(); resolve(); }, 1150);
        }
      } else {
        buzz();
        shake(spotBtn);
        $("#pr").textContent = "Этому предмету больше подойдёт другое место на улице!";
      }
    };

    render();
  });
}

/* ---------- Главный сюжетный поворот: «Чужое воспоминание» ---------- */
function playTwist() {
  return new Promise(async resolve => {
    setHud("Сюжетный поворот: Чужое воспоминание");
    const modal = $("#twistModal");
    const linesEl = $("#twistLines");
    const contBtn = $("#bTwistContinue");

    $("#twistRelicSvg").innerHTML = `<svg viewBox="-50 -50 100 100">
      <circle r="34" fill="#9b87ff" stroke="#fff3b0" stroke-width="4"/>
      <polygon points="0,-20 18,12 -18,12" fill="#ffe699"/>
      <circle r="6" fill="#2c2338"/>
    </svg>`;

    linesEl.innerHTML = "";
    contBtn.hidden = true;
    modal.classList.add("dimmed");
    modal.hidden = false;
    buzz();

    await wait(600);
    linesEl.innerHTML += `<div class="twist-line">ТЫ ТОЖЕ НАЧИНАЕШЬ ЗАБЫВАТЬ</div>`;
    tone(180, .35, "sawtooth", .07);

    await wait(1300);
    linesEl.innerHTML += `<div class="twist-line">СКОРО ТЫ НЕ ВСПОМНИШЬ, ЗАЧЕМ ПРИШЛА</div>`;
    tone(140, .4, "sawtooth", .07);

    await wait(900);
    contBtn.hidden = false;
    contBtn.onclick = async () => {
      modal.hidden = true;
      modal.classList.remove("dimmed");
      await say(B, "worried", "Матя?.. Что это значит?");
      await say(P, "wow", "Подождите… А мы вообще зачем сюда пришли?");
      await say(B, "happy", "Патрик, мы пришли вернуть Новый год!");
      await say(P, "happy", "ТОЧНО! Я ВСПОМНИЛ!");
      await say(B, "worried", "Похоже, кто-то скрытный стирает воспоминания не только о празднике, но и о нас самих…");
      resolve();
    };
  });
}

/* ---------- Финал главы 7 и золотая карточка ---------- */
function playEnding() {
  return new Promise(async resolve => {
    setHud("Финал главы 7");
    await say(B, "worried", "Матя, кажется, мы нашли ещё один след. Но мне совсем не нравится, куда он нас ведёт…");
    await say(P, "happy", "А там хотя бы будет еда?");
    await say(B, "sad", "ПАТРИК!");

    const ov = $("#finalCardOverlay");
    const btn = $("#bFinishChapter7");
    ov.hidden = false;
    ding();

    btn.onclick = () => {
      ov.hidden = true;
      collect("forgotten_city_card");
      resolve();
    };
  });
}

/* ---------- Этапы прохождения Главы 7 ---------- */
const STAGES = {
  async portal() {
    setHud("Сцена 1: Следующая остановка");
    cam(0);
    moveM(340); moveB(560); moveP(1160);
    await wait(500);

    await new Promise(done => {
      const card = document.querySelector("#startGoldCard");
      const core = document.querySelector("#ch7PortalCore");
      const activate = () => {
        card.removeEventListener("click", activate);
        if (core) core.setAttribute("opacity", "1");
        portalSnd();
        done();
      };
      card.addEventListener("click", activate);
    });

    $("#world").classList.add("zoom-in");
    await wait(500);
    $("#portalFlash").classList.add("on");
    await wait(700);
    $("#blackout").classList.add("on");
    await wait(650);

    $("#world").classList.remove("zoom-in");
    cam(1);
    moveM(360, 1); moveB(580, 1); moveP(1140, 1);
    await wait(400);

    $("#portalFlash").classList.remove("on");
    $("#blackout").classList.remove("on");
    await wait(550);
  },

  async cityIntro() {
    setHud("Сцена 2: Город забытых вещей");
    cam(1);
    moveM(360); moveB(580); moveP(1140);
    await wait(450);
    await say(B, "wow", "Невероятно! Здесь хранится всё, что когда-либо теряли!");
    await say(P, "happy", "А если я потерял печенье, оно тоже здесь?");
    await say(B, "worried", "Патрик, ты только о еде и думаешь!");
    await say(B, "happy", "Смотри, Матя: одни вещи выглядят совсем новыми, а другие будто забыты уже очень давно. Поможешь навести здесь порядок?");
  },

  async mg1() {
    cam(1);
    moveM(340); moveB(560); moveP(1160);
    await miniGame1();
    await say(P, "happy", "Я нашёл кое-что!");
    await say(B, "happy", "Это музыкальная пластинка, Патрик.");
    await say(P, "wow", "А я думал, это большая печенька.");
  },

  async mg2() {
    cam(1);
    moveM(340); moveB(560); moveP(1160);
    await miniGame2();
    await say(B, "happy", "Я вспомнил! Мы ведь готовились к Новому году!");
    await say(B, "worried", "Хотя… почему я снова начинаю забывать?");
  },

  async mg3() {
    cam(1);
    moveM(340); moveB(560); moveP(1160);
    await miniGame3();
    await say(B, "happy", "Улица ожила! Снова загорелись огни и вывески!");
  },

  async twist() {
    cam(1);
    moveM(340); moveB(560); moveP(1160);
    await playTwist();
  },

  async ending() {
    cam(1);
    moveM(340); moveB(560); moveP(1160);
    await playEnding();
  }
};

function showEnd() {
  showWorld();
  $("#hud").hidden = true;
  $("#end").hidden = false;
  chime();
}

async function play() {
  try {
    audio();
    showWorld();
    if (st.stage === "end") return showEnd();
    if (st.stage === "new") st.stage = "portal";
    let from = ORDER.indexOf(st.stage);
    if (from < 0) { st.stage = "portal"; from = 0; }

    cam(from >= 1 ? 1 : 0);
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

  const res = ORDER.includes(st.stage) && st.stage !== "portal";
  $("#bStart").textContent = st.stage === "end" ? "Показать финал" : res ? "Продолжить" : "Начать";
  $("#bNew").hidden = st.stage === "new";
  $("#bStart").onclick = () => { $("#menu").hidden = true; play(); };
  $("#bNew").onclick = restart;
  $("#bAgain").onclick = restart;
  $("#bMenu").onclick = () => { location.href = "../index.html"; };
  $("#bNext").onclick = () => { location.href = "../chapter8/index.html"; };
}

init();