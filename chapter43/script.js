"use strict";
const $ = (s) => document.querySelector(s),
  c = $("canvas").getContext("2d"),
  menu = $("main"),
  hero = new Image();
hero.src = "matya.svg";
const names = [
  "Первый шаг",
  "Небесная дорога",
  "Механизм загадок",
  "Опасная зона",
  "Затерянный остров",
  "Последний портал",
];
const routes = [
  "...g..g...|..g..g...|...g...",
  "==m==^m=..|m==m^==m=|==^mm==^m=|m^===mm^=",
  "..b..b.D.|.b.b.b.D.|..bb.b.b.D.|.b..bbb.D.",
  "^.!^^.!^. |!^!m^.!^^|^^m!!^m^.|!m^^!^!m^|^!^m^!!^",
  "..r..m..K..|.m...r...K.|..r.m..r.K.|m..r..m..",
  "g=m^g!m==|b.mbg.b.D.|!^mK..g^m|bb.!bmg.D.|^m!g=m^!m|K.m^!g^m=",
];
let data = { level: 0, open: 0, volume: 0.4, muted: false, levels: [] };
try {
  Object.assign(data, JSON.parse(localStorage.getItem("ch43_progress")));
} catch {}
function save() {
  try {
    localStorage.setItem("ch43_progress", JSON.stringify(data));
  } catch {}
}
let audio,
  bus,
  beat = 0,
  step = 0;
function sound() {
  if (!window.AudioContext) return;
  audio ??= new AudioContext();
  audio.resume();
  bus?.disconnect();
  bus = audio.createGain();
  bus.connect(audio.destination);
  volume();
  beat = 0;
}
function volume() {
  if (bus) bus.gain.value = data.muted ? 0 : data.volume;
  save();
}
function note(f, d = 0.16, delay = 0, a = 0.17) {
  if (!bus) return;
  let o = audio.createOscillator(),
    g = audio.createGain(),
    t = audio.currentTime + delay;
  o.frequency.value = f;
  o.connect(g);
  g.connect(bus);
  g.gain.setValueAtTime(a, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.start(t);
  o.stop(t + d);
}
let n,
  state,
  tiles,
  end,
  p,
  time = 0,
  mode = "menu",
  keys = {},
  jump = 0,
  use = false,
  tip = "",
  ttl = 0,
  required;
function tell(s) {
  tip = s;
  ttl = 2.6;
}
function build(i) {
  n = i;
  state = data.levels[i] ??= {
    cp: 0,
    taken: [],
    blocks: {},
    doors: [],
    done: false,
  };
  tiles = [];
  let x = 0,
    y = 0,
    z = 0,
    group = [],
    gate = 0;
  function add(type, x, y, z, w = 130, h = 106) {
    let a = { type, x, y, z, w, h, id: tiles.length, base: z };
    tiles.push(a);
    return a;
  }
  add("start", 0, 0, 0, 240, 180);
  for (const [j, k] of [...(routes[i].replaceAll(" ", "") + "P")].entries()) {
    x += k === "=" ? 119 : k === "m" ? 180 : i === 0 ? 177 : 190;
    y =
      i === 0
        ? Math.round(Math.sin(j * 0.7) * 46)
        : Math.round(Math.sin(j * [0, 0.42, 0.63, 0.34, 0.81, 0.55][i]) * 65);
    z = i === 0 ? 0 : Math.round(Math.sin(j * 0.72) * 56);
    let a = add(
      k,
      x,
      y,
      z,
      k === "=" ? 132 : "|DP".includes(k) ? 190 : 130,
      k === "=" ? 54 : 114,
    );
    if (k === "b") group.push(a.id);
    if (k === "D") {
      a.group = group;
      group = [];
      a.target = [5, 10, 27, 18, 9, 7][gate++];
      a.target %= 2 ** a.group.length;
      if (!a.target) a.target = 3;
    }
    if (k === "K" || k === "r" || j === 5) {
      let dir = z > 0 ? -1 : 1;
      a.branch = dir;
      let len = k === "K" ? 5 : k === "r" ? 3 : 2;
      for (let l = 1; l <= len; l++)
        add(
          l === len ? (k === "K" ? "key" : "secret") : "step",
          x + Math.sin(l * 1.7) * 55,
          y + 18 * l,
          z + dir * l * 145,
          126,
          110,
        );
    }
    if (k === "P") end = a;
  }
  required = tiles.filter((a) => ["g", "key"].includes(a.type));
  spawn();
}
function spawn() {
  let a = tiles[state.cp];
  p = { x: a.x, z: a.z, y: a.y, v: 0, floor: a, grace: 0.1, face: 1 };
  jump = 0;
  use = false;
}
function count(t) {
  return tiles.filter((a) => a.type === t && state.taken.includes(a.id)).length;
}
function ready() {
  return (
    required.every((a) => state.taken.includes(a.id)) &&
    tiles.every((a) => a.type !== "D" || state.doors.includes(a.id))
  );
}
function show(title, body, buttons) {
  keys = {};
  menu.hidden = false;
  menu.innerHTML = `<section>ГЛАВА 43 / 60<h1>${title}</h1>${body}${buttons.map(([s, f]) => `<button ${f ? "" : "disabled"}>${s}</button>`).join("")}</section>`;
  menu
    .querySelectorAll("button")
    .forEach((b, i) => (b.onclick = buttons[i][1]));
}
function home() {
  mode = "menu";
  bus?.disconnect();
  show(
    "Игра начинается",
    '<img src="matya.svg" alt="Матя"><br>Путь к зимнему порталу',
    [
      [`Продолжить · ${names[data.level]}`, () => start(data.level)],
      ...names.map((s, i) => [
        `${i + 1}. ${s} ${data.levels[i]?.done ? "✓" : ""}`,
        i <= data.open ? () => start(i) : null,
      ]),
    ],
  );
  menu.firstChild.insertAdjacentHTML(
    "beforeend",
    '<p><a href="../index.html">Главное меню</a></p>',
  );
}
const talks = [
['Куда делся снег под ногами? Я же только что стояла на земле!', 'Ты шагнула внутрь игры. Найди пять кристаллов, и дорога снова вспыхнет.', 'А если я сорвусь?', 'Флаги запомнят твой путь. Нажми пробел — я направлю прыжок.'],
['Эти мосты плывут прямо по небу!', 'Они слушают ветер. Прыгай, я помогу поймать платформу.', 'Тогда до следующей тучки наперегонки!'],
['Почему дверь молчит?', 'Она ждёт пароль. На каждом блоке нажимай E, если цифра не совпадает с кодом слева направо.', 'А у двери нажму E ещё раз. Как на звонок!'],
['Красный лёд? Он же горячий!', 'Это искры сбившихся часов. В режиме помощи пробел перенесёт тебя через опасные участки.', 'Значит, ещё успею до полуночи!'],
['Я вижу три замка. Где же ключи?', 'На боковых тропах. Прыжок с помощью сам свернёт за ключом и вернёт тебя на дорогу.', 'А в остальных тропках поищу тайники.'],
['Я узнаю этот звон. Это наши новогодние часы!', 'Им не хватает семи кристаллов и двух ключей. И помни про коды на дверях.', 'Сейчас я верну вам последнюю минуту!']
];
let flight, road, assisted=true;
const speech=document.createElement('article'),lock=document.createElement('nav');document.body.append(speech,lock);speech.hidden=lock.hidden=true;
let line,letters,timer,activeDoor;
function dialogue(){mode='talk';flight=null;keys={};jump=0;use=false;road=tiles.filter(a=>!['step','key','secret'].includes(a.type));menu.hidden=true;document.body.classList.add('ch43-speaking');speech.hidden=false;line=-1;letters=Infinity;sound();draw();advance()}
function advance(){clearInterval(timer);let text=talks[n][line];if(text&&letters<text.length){letters=text.length;speech.querySelector('p').textContent=text;return}
text=talks[n][++line];if(!text){speech.innerHTML='<button>Играть с помощью</button><button>Свободное управление</button>';speech.onclick=null;speech.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{assisted=!i;speech.hidden=true;document.body.classList.remove('ch43-speaking');resume()});return}
letters=0;speech.onclick=advance;speech.innerHTML=`<strong>${line%2?'ПОРТАЛ':'МАТЯ'}　·　${line+1} / ${talks[n].length}</strong><p></p><small>Пробел или касание　›</small>`;const out=speech.querySelector('p');timer=setInterval(()=>{out.textContent=text.slice(0,++letters);if(letters%2&&text[letters-1]!==' ')note((line%2?315:610)+letters%5*24,.075,0,.065);if(letters>=text.length)clearInterval(timer)},32)}
function panel(a){if(activeDoor===a)return;activeDoor=a;lock.hidden=!a;if(!a)return;lock.innerHTML=`<strong>ПОВТОРИ КОД　${code(a)}</strong><div></div><button>Открыть · E</button>`;let row=lock.querySelector('div');function refresh(){[...row.children].forEach((b,i)=>{b.textContent=bits(a)[i];b.dataset.ok=bits(a)[i]===code(a)[i]?'yes':'no'})}a.group.forEach((id,i)=>{let b=document.createElement('button');b.setAttribute('aria-label','Разряд '+(i+1));b.onclick=()=>{state.blocks[id]=1-(state.blocks[id]||0);save();note(400+i*80);refresh();b.blur()};row.append(b)});refresh();lock.lastChild.onclick=()=>{use=true;lock.lastChild.blur()}}
function aim(){let a=p.floor,i=road.indexOf(a),back=keys.KeyA||keys.ArrowLeft;
if(i<0){let root=road.findLast(t=>t.id<a.id),last=tiles.slice(root.id+1).find(t=>t.type!=='step');return tiles[a.id+(state.taken.includes(last.id)||back?-1:1)]}
if(a.type==='D'&&!state.doors.includes(a.id)&&!back){tell('E — проверить код двери');return}
if(a.branch&&!back){let last=tiles.slice(a.id+1).find(t=>t.type!=='step');if(!state.taken.includes(last.id)&&(last.type==='key'||keys.KeyW||keys.KeyS||keys.ArrowUp||keys.ArrowDown))return tiles[a.id+1]}
let dir=back?-1:1;do{i+=dir}while(['^','!'].includes(road[i]?.type));return road[i]}
function resume() {
  mode = "play";
  menu.hidden = true;
  sound();
}
function start(i) {
  data.level = i;
  build(i);
  save();
  dialogue();
  tell(
    [
      "Собери 5 кристаллов • Прыгай с края",
      "Держись середины мостов • Жди платформу",
      "E меняет 0 и 1 • Повтори код двери",
      "Красный пол обжигает • Следи за ритмом",
      "Ищи ключи на боковых тропах",
      "Ключи, кристаллы и замки • Вперёд!",
    ][i],
  );
}
function pause() {
  if (mode === "pause") return resume();
  if (mode !== "play") return;
  mode = "pause";
  bus?.disconnect();
  show(
    "Пауза",
    '<p>WASD / стрелки — движение<br>Пробел — прыжок • Shift — бег<br>E — механизм • Esc — пауза</p><label>Громкость <input type="range" max="100" value="' +
      data.volume * 100 +
      '"></label>',
    [
      ["Продолжить", resume],
      [
        data.muted ? "Включить звук" : "Выключить звук",
        () => {
          data.muted = !data.muted;
          save();
          mode = "play";
          pause();
        },
      ],
      [
        "Начать уровень заново",
        () => {
          state.cp = 0;
          state.blocks = {};
          state.doors = [];
          state.taken = [];
          start(n);
        },
      ],
      ["Меню главы", home],
    ],
  );
  $("input").oninput = (e) => {
    data.volume = e.target.value / 100;
    volume();
  };
}
function next() {
  try {
    if (parent !== window && typeof parent.loadChapter === "function")
      return parent.loadChapter(44);
  } catch {}
  location.href = "../chapter44/index.html";
}
function finish() {
  mode = "result";
  state.done = true;
  state.cp = 0;
  data.open = Math.max(data.open, Math.min(5, n + 1));
  data.level = Math.min(5, n + 1);
  data.completed = data.levels.filter((a) => a?.done).length === 6;
  save();
  sound();
  [392, 494, 587, 784, 988].forEach((f, i) => note(f, 0.65, i * 0.15));
  if (n === 5)
    try {
      parent.onChapterCompleted?.(43, JSON.parse(JSON.stringify(data)));
    } catch {}
  show(
    n === 5 ? "Портал открыт!" : "Уровень пройден",
    `<p>${names[n]}<br>Кристаллы: ${count("g")} · Ключи: ${count("key")} · Тайники: ${count("secret")}</p>`,
    [
      [
        n === 5 ? "К главе 44 (если установлена)" : "Следующий уровень",
        n === 5 ? next : () => start(n + 1),
      ],
      ["Меню главы", home],
    ],
  );
}
function input(k, on) {
  if (on && k === "Escape") return pause();
  if (mode !== "play") return;
  if (on && !keys[k]) {
    if (k === "Space") jump = 0.16;
    if (k === "KeyE") use = true;
  }
  keys[k] = on;
}
onkeydown = (e) => {
  if(mode==='talk' && ['Space','Enter'].includes(e.code)){e.preventDefault();if(!e.repeat){if(speech.onclick)advance();else speech.querySelector('button').click()}return}
  if(mode==='play'&&activeDoor&&!e.repeat&&/^Digit[1-4]$/.test(e.code))lock.querySelectorAll('div button')[Number(e.key)-1]?.click();
  if(mode==='play'&&e.code==='Space')e.preventDefault();
  if (!e.repeat) input(e.code, true);
};
onkeyup = (e) => input(e.code, false);
onblur = () => {
  if (mode === "play") pause();
};
$("#pauseBtn").textContent='Пауза';
$("#pauseBtn").onclick = pause;
for (let b of document.querySelectorAll("[data-k]")) {
  b.onpointerdown = (e) => {
    b.setPointerCapture(e.pointerId);
    input(b.dataset.k, true);
  };
  b.onlostpointercapture = () => input(b.dataset.k, false);
}
const sin = Math.sin,
  abs = Math.abs,
  hot = (a) => sin(time * 2.5 + a.id) > 0.18,
  code = (a) => a.target.toString(2).padStart(a.group.length, "0"),
  bits = (a) => a.group.map((id) => state.blocks[id] || 0).join("");
function tick(dt) {
  time += dt;
  ttl -= dt;
  beat -= dt;
  if (beat <= 0) {
    beat = 0.36;
    let f = [
      392, 494, 587, 740, 659, 494, 440, 330, 392, 587, 784, 740, 587, 494, 370,
      294,
    ][step++ % 16];
    note(f, 0.68, 0, 0.055);
    if (step % 4 === 1) note(f / 4, 1.2, 0, 0.07);
  }
  for (let a of tiles)
    if (a.type === "m") {
      let z = a.base + sin(time * 1.65 + a.id) * 80;
      if (p.floor === a) p.z += z - a.z;
      a.z = z;
    }
  let dx =
      +(keys.KeyD || keys.ArrowRight || false) -
      +(keys.KeyA || keys.ArrowLeft || false),
    dz =
      +(keys.KeyS || keys.ArrowDown || false) -
      +(keys.KeyW || keys.ArrowUp || false),
    speed =
      ((keys.ShiftLeft || keys.ShiftRight ? 365 : 251) * dt) /
      Math.max(1, Math.hypot(dx, dz));
  if (dx) p.face = dx;
  p.walk = dx || dz;
  if(assisted && p.floor && jump>0){jump=0;const target=aim();if(target){flight={target,x:p.x,z:p.z,y:p.y,t:0};p.floor=null;note(520)}}
  if(flight){const f=flight,a=f.target,t=Math.min(1,f.t+=dt/.68);p.x=f.x+(a.x-f.x)*t;p.z=f.z+(a.z-f.z)*t;p.y=f.y+(a.y-f.y)*t+400*t*(1-t);if(t<1)return;flight=null;p.y=a.y;p.v=-180;p.floor=a}
  else if(!assisted){p.x+=dx*speed;p.z+=dz*speed}
  else if(p.floor){p.x=p.floor.x;p.z=p.floor.z}
  for (let a of tiles)
    if (a.type === "D" && !state.doors.includes(a.id))
      p.x = Math.min(p.x, a.x + 30);
  if (p.floor) p.grace = 0.1;
  else p.grace -= dt;
  if (jump > 0 && p.grace > 0) {
    p.v = 520;
    p.floor = null;
    p.grace = 0;
    jump = 0;
    note(330);
    note(520, 0.14, 0.06);
  }
  jump -= dt;
  let old = p.y;
  p.v -= 1110 * dt;
  p.y += p.v * dt;
  p.floor = null;
  for (let a of tiles) {
    if (
      abs(p.x - a.x) > a.w / 2 + 3 ||
      abs(p.z - a.z) > a.h / 2 + 3 ||
      old < a.y - 0.01 ||
      p.y > a.y
    )
      continue;
    if (p.v < -160) note(105, 0.1);
    p.floor = a;
    p.v = 0;
    p.y = a.y;
    let k = a.type;
    if (
      (k === "!" && hot(a)) ||
      (k === "^" && abs(p.x - a.x - 32 * sin(time * 3)) < 19)
    ) {
      note(90, 0.35);
      spawn();
      return;
    }
    if (k === "|" && state.cp !== a.id) {
      state.cp = a.id;
      save();
      note(660);
      note(880, 0.4, 0.12);
      tell("Флаг сохранён");
    }
    if (["secret", "key", "g"].includes(k) && !state.taken.includes(a.id)) {
      state.taken.push(a.id);
      note(988);
      note(1318, 0.3, 0.09);
      save();
      tell(
        k === "secret"
          ? "Тайник найден!"
          : k === "key"
            ? "Ключ найден!"
            : "Кристалл +1",
      );
    }
    if (k === "b" && use) {
      state.blocks[a.id] = 1 - (state.blocks[a.id] || 0);
      note(440);
      save();
    }
    if (k === "D" && use) {
      if (bits(a) === code(a)) {
        state.doors.push(a.id);
        save();
        note(740, 0.5);
      } else tell("Нужен код " + code(a) + " • сейчас " + bits(a));
    }
    if (k === "P" && use) {
      if (ready()) return finish();
      let missing = required.find((b) => !state.taken.includes(b.id));
      tell(
        missing
          ? "Вернись к отметке " + Math.round((missing.x / end.x) * 100) + "%"
          : "Открой двери",
      );
    }
  }
  use = false;
  if (p.y < -350) {
    spawn();
    tell("Ещё попытка!");
  }
}
function rect(x, y, w, h, color) {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
}
function label(s, x, y, color = "#fff") {
  c.fillStyle = color;
  c.font = "bold 19px system-ui";
  c.textAlign = "center";
  c.fillText(s, x, y);
}
function poly(points, color) {
  c.fillStyle = color;
  c.beginPath();
  for (let [x, y] of points) c.lineTo(x, y);
  c.closePath();
  c.fill();
}
function draw() {
  let sky = c.createLinearGradient(0, 0, 0, 540),
    accent = ["#87ebff", "#ffe29d", "#ffbb66", "#ff7876", "#69efba", "#c8abff"][
      n
    ];
  sky.addColorStop(
    0,
    ["#102456", "#17519a", "#402845", "#451834", "#083958", "#171447"][n],
  );
  sky.addColorStop(1, accent);
  c.fillStyle = sky;
  c.fillRect(0, 0, 960, 540);
  for (let i = 0; i < 110; i++)
    rect(
      (i * 163 + 9600 - p.x * 0.09) % 960,
      (i * 73 + time * 13) % 540,
      2,
      2,
      "#ffffffaa",
    );
  for (let i = 0; i < 16; i++) {
    let x = i * 88 - ((p.x * 0.23) % 88) - 100,
      y = 210 + 75 * sin(i * 13);
    if (n === 1 || n === 5) {
      c.beginPath();
      c.ellipse(x, y, 85, n === 1 ? 19 : 82, 0, 0, 7);
      c.strokeStyle = "#ffffff44";
      c.lineWidth = 5;
      c.stroke();
    } else if (n === 2) {
      rect(x, y, 63, 460, "#17194366");
      for (let j = 0; j < 9; j++)
        rect(x + 10, y + 20 + j * 33, 41, 6, "#ffc16666");
    } else {
      poly(
        [
          [x - 140, 550],
          [x, y],
          [x + 140, 550],
        ],
        "#10204e55",
      );
      if (n === 0)
        poly(
          [
            [x - 30, y + 66],
            [x, y],
            [x + 30, y + 66],
          ],
          "#ffffff77",
        );
      if (n === 4)
        for (let j = 0; j < 4; j++)
          poly(
            [
              [x - 55, y + 100 + j * 40],
              [x, y + j * 40],
              [x + 55, y + 100 + j * 40],
            ],
            "#124354",
          );
    }
  }
  let camY = p.floor ? p.y : Math.max(-70, Math.min(90, p.y * 0.44));
  let X = (a) => 360 + a.x - p.x + (a.z - p.z) * 0.18,
    Y = (a) => 315 + (a.z - p.z) * 0.58 - a.y + camY;
  for (let a of tiles
    .filter((a) => abs(a.x - p.x) < 810)
    .sort((a, b) => a.z - b.z)) {
    let x = X(a),
      y = Y(a),
      w = a.w / 2,
      h = a.h * 0.29,
      d = a.h * 0.09,
      k = a.type;
    if (y < -100 || y > 700) continue;
    let shape = [
      [x - w - d, y - h],
      [x + w - d, y - h],
      [x + w + d, y + h],
      [x - w + d, y + h],
    ];
    poly(
      shape.map(([u, v]) => [u, v + 24]),
      "#142040",
    );
    rect(x - w + d, y + h, w * 2, 24, "#20305b");
    poly(
      shape,
      k === "!" && hot(a) ? "#ff3854" : k === "m" ? "#3fd9ce" : accent,
    );
    poly(
      shape.map(([u, v]) => [x + (u - x) * 0.94, y + (v - y) * 0.87]),
      "#223465",
    );
    c.lineWidth=2;c.strokeStyle='#ffffff66';c.stroke();
    rect(x-w+d,y+h,2*w,3,accent);for(let j=-1;j<=1;j+=2)rect(x+d+j*(w-14)-4,y+h+9,8,6,accent);
    if (a.branch) label(a.branch < 0 ? "↑" : "↓", x - 43, y + 6, accent);
    if (k === "^")
      for (let j = -1; j <= 1; j++) {
        let u = x + 32 * sin(time * 3) + j * 5,
          v = y + j * 18;
        poly(
          [
            [u - 14, v],
            [u, v - 34],
            [u + 14, v],
          ],
          "#ff5366",
        );
      }
    if (k === "!") label(hot(a) ? "× × ×" : "· · ·", x, y + 6);
    if (k === "m") label("↕", x, y + 6);
    if (k === "|") {
      rect(x + 39, y - 95, 4, 95, "white");
      poly(
        [
          [x + 42, y - 95],
          [x + 80, y - 83],
          [x + 42, y - 70],
        ],
        state.cp === a.id ? "#80ffbf" : "#ff688e",
      );
    }
    if (!state.taken.includes(a.id)) {
      let v = y - 40 + 6 * sin(time * 3);
      if (k === "g") {
        poly(
          [
            [x, v - 24],
            [x + 16, v],
            [x, v + 22],
            [x - 16, v],
          ],
          "#70ffff",
        );
        poly(
          [
            [x, v - 24],
            [x, v + 22],
            [x - 16, v],
          ],
          "white",
        );
      }
      if (k === "key") {
        c.strokeStyle = "#ffe079";
        c.beginPath();
        c.arc(x - 14, v, 10, 0, 7);
        c.stroke();
        rect(x - 5, v - 3, 30, 6, "#ffe079");
        rect(x + 18, v, 6, 12, "#ffe079");
      }
      if (k === "secret") {
        rect(x - 48, y - 110, 96, 110, "#111932");
        rect(x - 27, y - 46, 54, 35, "#ffa840");
        label("★", x, y - 21);
      }
    }
    if (k === "b") {
      rect(x - 25, y - 49, 50, 49, state.blocks[a.id] ? "#008777" : "#15172b");
      label(state.blocks[a.id] ? "1" : "0", x, y - 17);
    }
    if (k === "D" && !state.doors.includes(a.id)) {
      rect(x + 43, y - 157, 22, 170, "#ff6078");
      label(code(a), x, y - 165);
    }
    if (k === "P") {
      c.strokeStyle = ready() ? "#72ffea" : "#bbb";
      c.lineWidth = 9;
      c.beginPath();
      c.ellipse(x, y - 65, 46 + sin(time * 4) * 4, 70, 0, 0, 7);
      c.stroke();
    }
  }
  let h = 105 + (p.walk && p.floor ? 5 * sin(time * 19) : 2 * sin(time * 3));
  c.save();
  c.translate(360, Y(p) + 4);
  c.scale(p.face, 1);
  c.rotate(p.walk && p.floor ? 0.08 * sin(time * 10) : 0);
  if (hero.naturalWidth) c.drawImage(hero, -43, -h, 86, h);
  c.restore();
  let floor = p.floor?.type,
    door = tiles.find((a) => a.type === "D" && !state.doors.includes(a.id));
  $("#stats").textContent =
    `${n + 1}/6 · ${names[n]}  ${Math.max(0, Math.min(100, Math.round((p.x / end.x) * 100)))}%  ◆ ${count("g")}/${tiles.filter((a) => a.type === "g").length}  ★ ${count("secret")}  ⚑ ${state.cp ? "✓" : "—"} ${n >= 4 ? "Ключи " + count("key") + "/" + tiles.filter((a) => a.type === "key").length : ""}`;
  panel(mode==='play'&&door&&p.floor===door?door:null);
  $("aside").textContent =
    ttl > 0
      ? tip
      : floor === "P"
        ? "E · Открыть портал"
        : door
          ? "Код " + code(door) + " • " + bits(door) + " • E — блок / дверь"
          : p.floor?.branch
            ? "Боковая тропа • W / S"
            : abs(p.z) > 120
              ? "Назад к дороге: " + (p.z > 0 ? "W ↑" : "S ↓")
              : assisted?'Пробел — вперёд • ← + пробел — назад • ↑ + пробел — тайник':'WASD / стрелки • Пробел — прыжок • Shift — бег • Esc';
}
let last = 0;
function frame(t) {
  let dt = Math.min(0.065, (t - last) / 1000);
  last = t;
  if (mode === "play") {
    while (dt > 0 && mode === "play") {
      tick(Math.min(dt, 0.009));
      dt -= 0.009;
    }
    draw();
  }
  requestAnimationFrame(frame);
}
build(data.level);
hero.onload = draw;
draw();
home();
requestAnimationFrame(frame);
