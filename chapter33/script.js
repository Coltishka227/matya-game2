"use strict";

(() => {
  const KEY = "matya-ch33";
  const TILE = 36;
  const GRAVITY = 1350;
  const MOVE_SPEED = 205;
  const RUN_MULT = 1.55;
  const JUMP_VEL = -540;

  const $ = (s) => document.querySelector(s);
  const cv = $("#cv");
  const ctx = cv.getContext("2d");

  const ui = {
    menu: $("#menu"),
    bStart: $("#bStart"),
    bNew: $("#bNew"),
    bMenuBack: $("#bMenuBack"),
    oAnim: $("#oAnim"),
    gameWrap: $("#gameWrap"),
    epLabel: $("#epLabel"),
    goal: $("#goal"),
    hotbar: $("#hotbar"),
    hintBar: $("#hintBar"),
    overlay: $("#overlay"),
    modalBody: $("#modalBody"),
    bCloseModal: $("#bCloseModal"),
    btnPause: $("#btnPause"),
    toast: $("#toast"),
    touch: $("#touch"),
    joyBase: $("#joyBase"),
    joyKnob: $("#joyKnob"),
    tJump: $("#tJump"),
    tMine: $("#tMine"),
    tPlace: $("#tPlace"),
    tUse: $("#tUse"),
    tInv: $("#tInv")
  };

  /* ---------- Предметы и рецепты ---------- */
  const ITEMS = {
    wood: { name: "Древесина", icon: "🪵", placeable: "wood" },
    plank: { name: "Доски", icon: "🟫", placeable: "plank" },
    stick: { name: "Палочки", icon: "🪄" },
    bench: { name: "Верстак", icon: "🧰", placeable: "bench" },
    wood_pick: { name: "Деревянная кирка", icon: "⛏️", tool: 1 },
    stone: { name: "Камень", icon: "🪨", placeable: "stone" },
    stone_pick: { name: "Каменная кирка", icon: "⚒️", tool: 2 },
    ore: { name: "Железная руда", icon: "⛓️" },
    gear: { name: "Деталь механизма", icon: "⚙️" },
    redstone: { name: "Редстоун", icon: "🔴", placeable: "redstone" },
    energy_cell: { name: "Энергоячейка", icon: "🔋" },
    sapling: { name: "Саженец", icon: "🌱", placeable: "leaves" },
    souvenir: { name: "Звёздный куб", icon: "🌟" }
  };

  const RECIPES = [
    { out: "plank", count: 4, req: { wood: 1 }, label: "4 Доски (1 Древесина)" },
    { out: "stick", count: 4, req: { plank: 2 }, label: "4 Палочки (2 Доски)" },
    { out: "bench", count: 1, req: { plank: 4 }, label: "Верстак (4 Доски)" },
    { out: "wood_pick", count: 1, req: { plank: 3, stick: 2 }, label: "Деревянная кирка (3 Доски, 2 Палочки)" },
    { out: "stone_pick", count: 1, req: { stone: 3, stick: 2 }, label: "Каменная кирка (3 Камня, 2 Палочки)" },
    { out: "energy_cell", count: 1, req: { redstone: 2, gear: 1 }, label: "Энергоячейка (2 Редстоуна, 1 Деталь)" }
  ];

  /* ---------- Типы блоков ---------- */
  const SOLID = new Set([
    "grass", "dirt", "stone", "wood", "leaves", "plank", "bench",
    "ore", "glitch", "door_closed", "core_off", "core_on", "portal", "lamp_off", "lamp_on"
  ]);

  /* ---------- Состояние и сохранения ---------- */
  const defaultState = () => ({
    ep: 1,
    anim: true,
    sel: 0,
    inv: {
      wood: 0, plank: 0, stick: 0, bench: 0, wood_pick: 0,
      stone: 0, stone_pick: 0, ore: 0, gear: 0, redstone: 0,
      energy_cell: 0, sapling: 0, souvenir: 0
    },
    hotbar: ["wood_pick", "stone_pick", "plank", "stone", "bench", "redstone", "sapling", "wood", "energy_cell"],
    epData: {}
  });

  let st = defaultState();
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved && typeof saved === "object") {
      st = { ...defaultState(), ...saved, inv: { ...defaultState().inv, ...(saved.inv || {}) } };
    }
  } catch { /* приватный режим */ }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* */ }
  }

  /* ---------- Эпизоды ---------- */
  const EPISODES = {
    1: { name: "Новая жизнь", goal: "Добудь дерево, открой инвентарь (E), скрафти кирку и дойди до окраины деревни справа." },
    2: { name: "Деревня без жителей", goal: "Осмотри деревню и найди 4 улики (сундук, дверь, книгу в библиотеке, следы у горы)." },
    3: { name: "Тайны под землёй", goal: "Спустись в шахту, добудь руду, открой рычагом комнату и изучи повреждённый портал." },
    4: { name: "Искажённый мир", goal: "Почини берег у реки (ПКМ) и убери глич-блок на горе (ЛКМ), затем войди в портал." },
    5: { name: "Сердце измерения", goal: "Почини питание, включи оба рычага редстоуна, активируй пьедестал (ПКМ) и запусти Ядро." },
    6: { name: "Последний блок", goal: "Осмотри восстановленную деревню, забери памятный сувенир и подойди к загадочному проходу." }
  };

  /* ---------- Мир и физика ---------- */
  let mapW = 54, mapH = 18;
  let grid = [];
  let interactables = [];
  let entities = [];
  let skyTime = 0;
  let camX = 0, camY = 0;
  let running = false;
  let paused = false;
  let lastT = 0;
  let toastTimer = 0;

  const player = {
    x: 120, y: 300, vx: 0, vy: 0,
    w: 24, h: 50,
    onGround: false, wasGround: false,
    dir: 1,
    anim: "idle",
    animTimer: 0,
    mood: "",
    moodTimer: 0
  };

  function toast(text) {
    ui.toast.textContent = text;
    ui.toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => ui.toast.classList.remove("show"), 2600);
  }

  function setMood(mood, sec = 1.4) {
    player.mood = mood;
    player.moodTimer = sec;
  }

  function setBlock(gx, gy, type) {
    if (gx < 0 || gy < 0 || gx >= mapW || gy >= mapH) return;
    grid[gy][gx] = type;
  }

  function getBlock(gx, gy) {
    if (gx < 0 || gy < 0 || gx >= mapW || gy >= mapH) return "stone";
    return grid[gy][gx];
  }

  function fillRect(x1, y1, x2, y2, type) {
    for (let y = y1; y <= y2; y++) {
      for (let x = x1; x <= x2; x++) setBlock(x, y, type);
    }
  }

  function addTree(gx, groundY) {
    setBlock(gx, groundY - 1, "wood");
    setBlock(gx, groundY - 2, "wood");
    setBlock(gx, groundY - 3, "wood");
    fillRect(gx - 1, groundY - 5, gx + 1, groundY - 4, "leaves");
    setBlock(gx, groundY - 6, "leaves");
  }

  /* ---------- Генерация 6 локаций ---------- */
  function buildEpisode(ep) {
    grid = Array.from({ length: mapH }, () => Array(mapW).fill("air"));
    interactables = [];
    entities = [];
    st.epData = st.epData || {};

    if (ep === 1) {
      mapW = 52;
      fillRect(0, 12, mapW - 1, 13, "dirt");
      fillRect(0, 14, mapW - 1, mapH - 1, "stone");
      for (let x = 0; x < mapW; x++) setBlock(x, 11, "grass");
      // Холм и деревья
      fillRect(28, 10, 34, 10, "grass");
      addTree(9, 11);
      addTree(16, 11);
      addTree(24, 11);
      addTree(38, 11);
      addTree(44, 11);
      // Кубические животные
      entities.push({ type: "pig", x: 13 * TILE, y: 11 * TILE, vx: 28, minX: 11 * TILE, maxX: 18 * TILE });
      entities.push({ type: "sheep", x: 31 * TILE, y: 10 * TILE, vx: -22, minX: 28 * TILE, maxX: 34 * TILE });
      // Знак перехода к деревне
      interactables.push({
        id: "ep1_exit", x: 48, y: 10, type: "sign", label: "Дорога в деревню",
        onUse: () => {
          if (st.inv.wood_pick < 1 && st.inv.stone_pick < 1) {
            setMood("surprise");
            toast("Сначала добудь дерево, нажми E и скрафти деревянную кирку!");
            return;
          }
          advanceEpisode(2, "Матя замечает впереди деревню, но вокруг ни души...");
        }
      });
      player.x = 3 * TILE;
      player.y = 9 * TILE;
    } else if (ep === 2) {
      mapW = 58;
      fillRect(0, 12, mapW - 1, 13, "dirt");
      fillRect(0, 14, mapW - 1, mapH - 1, "stone");
      for (let x = 0; x < mapW; x++) setBlock(x, 11, "grass");
      // Дома деревни (пол, стены, крыша)
      fillRect(8, 7, 14, 10, "plank"); fillRect(9, 8, 13, 10, "air");
      fillRect(20, 6, 27, 10, "plank"); fillRect(21, 7, 26, 10, "air"); // Библиотека
      fillRect(33, 7, 39, 10, "stone"); fillRect(34, 8, 38, 10, "air"); // Кузница
      // Колодец
      setBlock(17, 11, "water"); setBlock(18, 11, "water");

      const clues = st.epData.clues || [];
      const collectClue = (cid, msg) => {
        if (!clues.includes(cid)) {
          clues.push(cid);
          st.epData.clues = clues;
          save();
          setMood("surprise");
          toast(`${msg} (${clues.length}/4)`);
        } else {
          toast("Эта улика уже изучена.");
        }
      };

      interactables.push(
        { id: "c1", x: 11, y: 10, type: "chest", label: "Открытый сундук", onUse: () => collectClue("c1", "Сундук пуст, вещи разбросаны в спешке") },
        { id: "c2", x: 14, y: 10, type: "door", label: "Повреждённая дверь", onUse: () => collectClue("c2", "Дверь выбита изнутри") },
        {
          id: "c3", x: 24, y: 10, type: "book", label: "Книга в библиотеке",
          onUse: () => {
            collectClue("c3", "На странице символ неизвестного сигнала!");
            showModal("<h2>Дневник библиотекаря</h2><p>«Блоки начали исчезать на окраинах. Мы уходим к старой шахте искать источник сигнала...»</p><div class='term-box'>СИГНАЛ ОБНАРУЖЕН\nНАПРАВЛЕНИЕ: ПОД ЗЕМЛЮ</div>");
          }
        },
        { id: "c4", x: 46, y: 10, type: "tracks", label: "Следы у пещеры", onUse: () => collectClue("c4", "Свежие следы ведут прямо в пещеру") },
        {
          id: "ep2_exit", x: 52, y: 10, type: "portal", label: "Вход в пещеру",
          onUse: () => {
            if ((st.epData.clues || []).length < 4) {
              toast(`Собери все 4 улики в деревне (${(st.epData.clues || []).length}/4)`);
              return;
            }
            advanceEpisode(3, "Матя спускается в тёмные тоннели под горой...");
          }
        }
      );
      player.x = 3 * TILE;
      player.y = 9 * TILE;
    } else if (ep === 3) {
      mapW = 60;
      fillRect(0, 0, mapW - 1, 2, "stone");
      fillRect(0, 13, mapW - 1, mapH - 1, "stone");
      // Пещерные залы и шахта
      fillRect(2, 4, 56, 12, "air");
      fillRect(14, 9, 22, 9, "plank"); // Мостик шахты
      for (let x = 14; x <= 22; x++) interactables.push({ id: "rail" + x, x, y: 8, type: "rail", label: "Рельсы" });
      setBlock(25, 13, "lava"); setBlock(26, 13, "lava");
      setBlock(10, 12, "ore"); setBlock(11, 12, "ore"); setBlock(29, 12, "ore");
      // Закрытая комната с дверью
      fillRect(38, 5, 38, 12, "stone");
      setBlock(38, 11, "door_closed"); setBlock(38, 12, "door_closed");

      interactables.push(
        {
          id: "cart1", x: 18, y: 8, type: "minecart", label: "Вагонетка",
          onUse: () => {
            if (!st.epData.gotGear) {
              st.epData.gotGear = true;
              st.inv.gear += 2;
              st.inv.redstone += 3;
              save();
              setMood("happy");
              toast("В вагонетке найдены: 2 Детали механизма и 3 Редстоуна!");
            } else toast("Вагонетка уже осмотрена.");
          }
        },
        {
          id: "lever1", x: 34, y: 12, type: "lever", label: "Рычаг шахты",
          onUse: () => {
            setBlock(38, 11, "air"); setBlock(38, 12, "air");
            st.epData.doorOpen = true;
            save();
            setMood("happy");
            toast("Механическая дверь в глубину шахты открыта!");
          }
        },
        {
          id: "portal_broken", x: 48, y: 11, type: "portal", label: "Повреждённый портал",
          onUse: () => {
            setMood("scared");
            showModal(
              "<h2>Неизвестный механизм</h2><p>Эта конструкция не принадлежит обычному миру Minecraft.</p>" +
              "<div class='term-box'>WORLD DATA: CORRUPTED\nDIMENSIONAL SIGNAL: ACTIVE\nSOURCE: UNKNOWN</div>" +
              "<button class='act' style='margin-top:12px;width:100%' id='goEp4'>Вернуться на поверхность</button>"
            );
            $("#goEp4").onclick = () => {
              closeModal();
              advanceEpisode(4, "На поверхности мир начал искажаться!");
            };
          }
        }
      );
      player.x = 4 * TILE;
      player.y = 11 * TILE;
    } else if (ep === 4) {
      mapW = 58;
      fillRect(0, 12, mapW - 1, 13, "dirt");
      fillRect(0, 14, mapW - 1, mapH - 1, "stone");
      for (let x = 0; x < mapW; x++) setBlock(x, 11, "grass");
      // Участок 1: Лес (пустоты)
      setBlock(10, 10, "wood"); setBlock(10, 9, "wood");
      // Участок 2: Река (сломанный берег)
      setBlock(24, 11, "water"); setBlock(25, 11, "water"); setBlock(26, 11, "air");
      // Участок 3: Гора с гличем
      fillRect(38, 8, 43, 10, "stone");
      setBlock(41, 7, "glitch");

      // Даём саженцы/блоки если не хватает
      if (st.inv.sapling < 3) st.inv.sapling = 3;
      if (st.inv.stone < 4) st.inv.stone = 4;

      interactables.push(
        {
          id: "river_fix", x: 26, y: 10, type: "sign", label: "Починить берег реки",
          onUse: () => {
            setBlock(26, 11, "grass");
            setMood("happy");
            toast("Берег реки восстановлен!");
          }
        },
        {
          id: "fix_check", x: 51, y: 10, type: "portal", label: "Вход в подземный комплекс",
          onUse: () => {
            const glitchLeft = getBlock(41, 7) === "glitch";
            const riverFixed = getBlock(26, 11) !== "air";
            if (glitchLeft || !riverFixed) {
              setMood("surprise");
              toast("Почини берег у таблички (ПКМ) и сломай глич-блок на горе (ЛКМ)!");
              return;
            }
            advanceEpisode(5, "Территория стабилизирована! Открыт путь к Сердцу измерения.");
          }
        }
      );
      player.x = 3 * TILE;
      player.y = 9 * TILE;
    } else if (ep === 5) {
      mapW = 56;
      fillRect(0, 0, mapW - 1, 2, "stone");
      fillRect(0, 13, mapW - 1, mapH - 1, "stone");
      fillRect(2, 3, mapW - 3, 12, "air");
      // Платформы и редстоун-лампа
      setBlock(18, 9, "lamp_off");
      setBlock(32, 12, "stone");
      setBlock(44, 11, "core_off");

      st.epData.power = st.epData.power || false;
      st.epData.levA = st.epData.levA || false;
      st.epData.levB = st.epData.levB || false;

      interactables.push(
        {
          id: "power_box", x: 10, y: 12, type: "chest", label: "Щиток питания",
          onUse: () => {
            if (st.epData.power) return toast("Питание уже восстановлено.");
            if (st.inv.energy_cell < 1 && st.inv.redstone < 1) {
              toast("Нужен Редстоун или Энергоячейка (можно скрафтить в E).");
              return;
            }
            st.epData.power = true;
            save();
            setMood("happy");
            toast("Испытание 1 пройдено: питание комплекса восстановлено!");
          }
        },
        {
          id: "levA", x: 16, y: 12, type: "lever", label: "Рычаг редстоуна A",
          onUse: () => {
            st.epData.levA = !st.epData.levA;
            if (st.epData.levA && st.epData.levB) setBlock(18, 9, "lamp_on");
            save();
            toast(`Рычаг A: ${st.epData.levA ? "ВКЛ" : "ВЫКЛ"}`);
          }
        },
        {
          id: "levB", x: 20, y: 12, type: "lever", label: "Рычаг редстоуна B",
          onUse: () => {
            st.epData.levB = !st.epData.levB;
            if (st.epData.levA && st.epData.levB) {
              setBlock(18, 9, "lamp_on");
              setMood("happy");
              toast("Испытание 2 пройдено: редстоун-цепь замкнута!");
            } else toast(`Рычаг B: ${st.epData.levB ? "ВКЛ" : "ВЫКЛ"}`);
            save();
          }
        },
        {
          id: "pedestal", x: 32, y: 11, type: "sign", label: "Активировать пьедестал",
          onUse: () => {
            setBlock(32, 11, "stone");
            setMood("happy");
            toast("Камень установлен на пьедестал!");
          }
        },
        {
          id: "core_btn", x: 44, y: 12, type: "core", label: "Центральное Ядро",
          onUse: () => {
            const hasPedestal = getBlock(32, 11) !== "air" || getBlock(33, 12) !== "air";
            if (!st.epData.power || !st.epData.levA || !st.epData.levB || !hasPedestal) {
              setMood("surprise");
              toast("Выполни все испытания: питание, оба рычага (A и B) и поставь блок на пьедестал!");
              return;
            }
            setBlock(44, 11, "core_on");
            setMood("happy", 3);
            showModal(
              "<h2>Ядро измерения запущено!</h2>" +
              "<div class='term-box'>DIMENSIONAL CORE: ACTIVATED\nWORLD DATA: RESTORED\nUNKNOWN SIGNAL: DETECTED\nNETWORK CONNECTION: ACTIVE</div>" +
              "<button class='act' style='margin-top:12px;width:100%' id='goEp6'>Вернуться на поверхность</button>"
            );
            $("#goEp6").onclick = () => {
              closeModal();
              advanceEpisode(6, "Искажения исчезают. Мир Minecraft спасён!");
            };
          }
        }
      );
      player.x = 4 * TILE;
      player.y = 11 * TILE;
    } else if (ep === 6) {
      mapW = 50;
      fillRect(0, 12, mapW - 1, 13, "dirt");
      fillRect(0, 14, mapW - 1, mapH - 1, "stone");
      for (let x = 0; x < mapW; x++) setBlock(x, 11, "grass");
      fillRect(10, 7, 16, 10, "plank"); fillRect(11, 8, 15, 10, "air");
      addTree(6, 11);
      addTree(24, 11);
      addTree(33, 11);
      entities.push({ type: "villager", x: 13 * TILE, y: 11 * TILE, vx: 18, minX: 10 * TILE, maxX: 20 * TILE });
      entities.push({ type: "pig", x: 28 * TILE, y: 11 * TILE, vx: -20, minX: 25 * TILE, maxX: 32 * TILE });

      interactables.push(
        {
          id: "souvenir", x: 18, y: 10, type: "chest", label: "Памятный сундук",
          onUse: () => {
            if (!st.epData.souvenir) {
              st.epData.souvenir = true;
              st.inv.souvenir = 1;
              save();
              setMood("happy");
              toast("Получен памятный предмет: Звёздный куб!");
            } else toast("Звёздный куб уже у тебя.");
          }
        },
        {
          id: "final_portal", x: 44, y: 10, type: "portal", label: "Неизвестный проход на горизонте",
          onUse: () => showFinalScreen()
        }
      );
      player.x = 3 * TILE;
      player.y = 9 * TILE;
    }

    updateHUD();
  }

  function advanceEpisode(nextEp, msg) {
    st.ep = nextEp;
    st.epData = {};
    save();
    buildEpisode(nextEp);
    toast(msg);
  }

  function updateHUD() {
    const info = EPISODES[st.ep] || EPISODES[1];
    ui.epLabel.textContent = `Эпизод ${st.ep}/6`;
    ui.goal.textContent = info.goal;
    renderHotbar();
  }

  function renderHotbar() {
    ui.hotbar.innerHTML = st.hotbar.map((id, i) => {
      const item = ITEMS[id];
      const cnt = st.inv[id] || 0;
      const active = st.sel === i ? "active" : "";
      return `<button type="button" class="hb-slot ${active}" data-slot="${i}" title="${item.name}">
        <span class="hb-num">${i + 1}</span>
        <span>${cnt > 0 ? item.icon : ""}</span>
        ${cnt > 0 ? `<span class="hb-cnt">${cnt}</span>` : ""}
      </button>`;
    }).join("");
  }

  /* ---------- Модальные окна: Инвентарь, Пауза, Финал ---------- */
  function showModal(html) {
    paused = true;
    ui.modalBody.innerHTML = html;
    ui.overlay.hidden = false;
  }

  function closeModal() {
    ui.overlay.hidden = true;
    paused = false;
  }

  function openInventory() {
    const invHtml = Object.entries(ITEMS).map(([id, it]) => {
      const cnt = st.inv[id] || 0;
      if (cnt <= 0) return "";
      return `<div class="inv-item" data-pick="${id}"><b>${it.icon}</b>${it.name}<br>×${cnt}</div>`;
    }).join("") || "<p>Инвентарь пока пуст. Добудь дерево!</p>";

    const craftHtml = RECIPES.map((r, idx) => {
      const can = Object.entries(r.req).every(([k, v]) => (st.inv[k] || 0) >= v);
      return `<button type="button" class="craft-btn" data-craft="${idx}" ${can ? "" : "disabled"}>${ITEMS[r.out].icon} ${r.label}</button>`;
    }).join("");

    showModal(`<h2>Инвентарь и Крафт</h2><div class="inv-grid">${invHtml}</div><h3>Верстак</h3><div class="craft-list">${craftHtml}</div>`);

    ui.modalBody.querySelectorAll("[data-craft]").forEach((btn) => {
      btn.onclick = () => {
        const r = RECIPES[Number(btn.dataset.craft)];
        for (const [k, v] of Object.entries(r.req)) st.inv[k] -= v;
        st.inv[r.out] = (st.inv[r.out] || 0) + r.count;
        save();
        renderHotbar();
        setMood("happy", 1);
        toast(`Создано: ${ITEMS[r.out].name} ×${r.count}`);
        openInventory();
      };
    });
  }

  function openPause() {
    showModal(
      `<h2>Пауза</h2><p>Эпизод ${st.ep} из 6: ${EPISODES[st.ep].name}</p>` +
      `<button class="act" id="pResume" style="width:100%;margin-bottom:8px">Продолжить</button>` +
      `<button class="act ghost" id="pMenu" style="width:100%">В главное меню</button>`
    );
    $("#pResume").onclick = closeModal;
    $("#pMenu").onclick = () => { location.href = "../index.html"; };
  }

  function showFinalScreen() {
    showModal(
      `<div class="term-box">WORLD STATUS: RESTORED\n\nPLAYER: MATYA\n\nVILLAGE: SAFE\nDIMENSIONAL CORE: STABLE\n\nUNKNOWN SIGNAL: DETECTED\nNEXT DESTINATION: UNKNOWN\n\nDIMENSIONAL NETWORK: ACTIVE\n\nCHAPTER 33 COMPLETED\n\nTHE ADVENTURE CONTINUES...</div>` +
      `<button class="act" id="fNext" style="width:100%;margin-top:12px">Перейти к главе 34</button>` +
      `<button class="act ghost" id="fMenu" style="width:100%;margin-top:8px">В главное меню</button>`
    );
    $("#fNext").onclick = () => { location.href = "../chapter34/index.html"; };
    $("#fMenu").onclick = () => { location.href = "../index.html"; };
  }

  /* ---------- Добыча, установка и взаимодействие ---------- */
  function targetTile() {
    const gx = Math.floor((player.x + player.dir * 32) / TILE);
    const gy = Math.floor((player.y - 18) / TILE);
    return { gx, gy };
  }

  function mineAction() {
    if (paused) return;
    player.anim = "mine";
    player.animTimer = 0.28;
    const { gx, gy } = targetTile();
    // Проверяем блок перед собой или под ногами
    const candidates = [[gx, gy], [gx, gy + 1], [Math.floor(player.x / TILE), gy + 2]];
    for (const [tx, ty] of candidates) {
      const b = getBlock(tx, ty);
      if (b !== "air" && b !== "water" && b !== "lava" && b !== "core_off" && b !== "core_on") {
        setBlock(tx, ty, "air");
        if (b === "wood") st.inv.wood++;
        else if (b === "stone" || b === "dirt" || b === "grass") st.inv.stone++;
        else if (b === "ore") { st.inv.ore++; st.inv.stone++; }
        else if (b === "plank") st.inv.plank++;
        else if (b === "glitch") { st.inv.redstone++; toast("Глич-блок устранён!"); }
        save();
        renderHotbar();
        return;
      }
    }
    toast("Подойди ближе к блоку для добычи.");
  }

  function placeAction() {
    if (paused) return;
    const itemId = st.hotbar[st.sel];
    const item = ITEMS[itemId];
    if (!item || !item.placeable || (st.inv[itemId] || 0) <= 0) {
      toast("Выбери в хотбаре (1–9) блок, который можно поставить.");
      return;
    }
    const { gx, gy } = targetTile();
    if (getBlock(gx, gy) === "air") {
      setBlock(gx, gy, item.placeable);
      st.inv[itemId]--;
      player.anim = "build";
      player.animTimer = 0.25;
      save();
      renderHotbar();
    } else {
      toast("Здесь уже занято.");
    }
  }

  function useAction() {
    if (paused) return;
    const px = player.x / TILE, py = player.y / TILE;
    const near = interactables.find((o) => Math.hypot(o.x + 0.5 - px, o.y + 0.5 - py) < 2.2);
    if (near && near.onUse) {
      player.anim = "interact";
      player.animTimer = 0.25;
      near.onUse();
    } else {
      toast("Рядом нет объектов для взаимодействия.");
    }
  }

  /* ---------- Отрисовка мира и канонической Мати ---------- */
  function drawBlock(gx, gy, type) {
    const x = gx * TILE - camX;
    const y = gy * TILE - camY;
    if (x < -TILE || y < -TILE || x > cv.width + TILE || y > cv.height + TILE) return;

    if (type === "grass") {
      ctx.fillStyle = "#6b4423"; ctx.fillRect(x, y, TILE, TILE);
      ctx.fillStyle = "#52a845"; ctx.fillRect(x, y, TILE, 10);
    } else if (type === "dirt") {
      ctx.fillStyle = "#6b4423"; ctx.fillRect(x, y, TILE, TILE);
    } else if (type === "stone") {
      ctx.fillStyle = "#7a7f85"; ctx.fillRect(x, y, TILE, TILE);
      ctx.fillStyle = "#62676d"; ctx.fillRect(x + 6, y + 8, 10, 6); ctx.fillRect(x + 20, y + 22, 10, 6);
    } else if (type === "wood") {
      ctx.fillStyle = "#6b4019"; ctx.fillRect(x, y, TILE, TILE);
      ctx.fillStyle = "#4d2c10"; ctx.fillRect(x + 8, y, 5, TILE); ctx.fillRect(x + 22, y, 5, TILE);
    } else if (type === "leaves") {
      ctx.fillStyle = "#2f8c43"; ctx.fillRect(x, y, TILE, TILE);
      ctx.fillStyle = "#43ad58"; ctx.fillRect(x + 4, y + 4, 10, 10);
    } else if (type === "plank") {
      ctx.fillStyle = "#b8844c"; ctx.fillRect(x, y, TILE, TILE);
      ctx.strokeStyle = "#7a5229"; ctx.strokeRect(x + 0.5, y + 0.5, TILE - 1, TILE - 1);
    } else if (type === "ore") {
      ctx.fillStyle = "#7a7f85"; ctx.fillRect(x, y, TILE, TILE);
      ctx.fillStyle = "#d99b66"; ctx.fillRect(x + 6, y + 6, 8, 8); ctx.fillRect(x + 20, y + 18, 9, 9);
    } else if (type === "water") {
      ctx.fillStyle = "rgba(56,148,224,0.82)"; ctx.fillRect(x, y, TILE, TILE);
    } else if (type === "lava") {
      ctx.fillStyle = "#e85d22"; ctx.fillRect(x, y, TILE, TILE);
      ctx.fillStyle = "#ffb833"; ctx.fillRect(x + 5, y + 6, 12, 8);
    } else if (type === "glitch") {
      ctx.fillStyle = "#2b123f"; ctx.fillRect(x, y, TILE, TILE);
      ctx.fillStyle = "#ff2e93"; ctx.fillRect(x + 4, y + 4, 12, 6);
      ctx.fillStyle = "#00f0ff"; ctx.fillRect(x + 18, y + 20, 12, 6);
    } else if (type === "door_closed") {
      ctx.fillStyle = "#5c3918"; ctx.fillRect(x + 6, y, TILE - 12, TILE);
    } else if (type === "lamp_off" || type === "lamp_on") {
      ctx.fillStyle = type === "lamp_on" ? "#ffe66d" : "#4a3e28";
      ctx.fillRect(x, y, TILE, TILE);
    } else if (type === "core_off" || type === "core_on") {
      ctx.fillStyle = type === "core_on" ? "#55f7ff" : "#3a4559";
      ctx.fillRect(x, y, TILE, TILE);
    } else if (type === "redstone") {
      ctx.fillStyle = "#d92638"; ctx.fillRect(x + 12, y + 12, 12, 12);
    } else if (type === "bench") {
      ctx.fillStyle = "#9c6b3b"; ctx.fillRect(x, y, TILE, TILE);
      ctx.fillStyle = "#593818"; ctx.fillRect(x + 4, y + 4, TILE - 8, 8);
    }
    ctx.strokeStyle = "rgba(0,0,0,0.22)";
    ctx.strokeRect(x, y, TILE, TILE);
  }

  function drawMatya() {
    const sx = Math.round(player.x - camX);
    const sy = Math.round(player.y - camY);
    const t = performance.now() / 1000;
    const walkSwing = (player.anim === "walk" || player.anim === "run") ? Math.sin(t * (player.anim === "run" ? 16 : 10)) * 5 : 0;
    const bob = player.anim === "idle" ? Math.sin(t * 3) * 1.2 : 0;

    ctx.save();
    ctx.translate(sx, sy + bob);
    if (player.dir < 0) ctx.scale(-1, 1);

    // Ноги (тёмно-фиолетовые)
    ctx.fillStyle = "#3b2d4c";
    ctx.fillRect(-9 + walkSwing * 0.6, -16, 8, 16);
    ctx.fillRect(1 - walkSwing * 0.6, -16, 8, 16);

    // Тело (розовый свитер Мати со звёздочкой)
    ctx.fillStyle = "#ff4d9a";
    ctx.fillRect(-11, -34, 22, 18);
    ctx.fillStyle = "#ffd54f";
    ctx.fillRect(-3, -28, 6, 6);

    // Рука + инструмент при добыче/стройке
    const armAngle = (player.anim === "mine" || player.anim === "build") ? -0.8 : walkSwing * 0.06;
    ctx.save();
    ctx.translate(9, -32);
    ctx.rotate(armAngle);
    ctx.fillStyle = "#f5d0b0";
    ctx.fillRect(0, 0, 6, 14);
    ctx.restore();

    // Голова и канонические карамельные волосы
    ctx.fillStyle = "#c9a66b";
    ctx.fillRect(-13, -54, 26, 20);
    ctx.fillStyle = "#f5d0b0";
    ctx.fillRect(-10, -49, 20, 15);

    // Глаза и эмоции
    ctx.fillStyle = "#fff";
    const eyeH = player.mood === "scared" ? 6 : 4;
    ctx.fillRect(-7, -45, 5, eyeH);
    ctx.fillRect(3, -45, 5, eyeH);
    ctx.fillStyle = "#5d4037";
    ctx.fillRect(-5, -44, 3, 3);
    ctx.fillRect(5, -44, 3, 3);

    // Новогодняя шапочка с золотым помпоном
    ctx.fillStyle = "#e53935";
    ctx.fillRect(-11, -60, 22, 7);
    ctx.fillStyle = "#fff";
    ctx.fillRect(-12, -55, 24, 4);
    ctx.fillStyle = "#ffd54f";
    ctx.fillRect(-3, -64, 6, 5);

    ctx.restore();
  }

  /* ---------- Игровой цикл ---------- */
  function collide(nx, ny) {
    const left = Math.floor((nx - player.w / 2) / TILE);
    const right = Math.floor((nx + player.w / 2 - 0.1) / TILE);
    const top = Math.floor((ny - player.h) / TILE);
    const bottom = Math.floor((ny - 0.1) / TILE);
    for (let gy = top; gy <= bottom; gy++) {
      for (let gx = left; gx <= right; gx++) {
        if (SOLID.has(getBlock(gx, gy))) return true;
      }
    }
    return false;
  }

  function update(dt) {
    if (paused) return;
    skyTime += dt * 0.04;

    if (player.moodTimer > 0) {
      player.moodTimer -= dt;
      if (player.moodTimer <= 0) player.mood = "";
    }
    if (player.animTimer > 0) player.animTimer -= dt;

    let move = (keys.d || keys.ArrowRight ? 1 : 0) - (keys.a || keys.ArrowLeft ? 1 : 0);
    if (Math.abs(joyX) > 0.2) move = joyX > 0 ? 1 : -1;

    const isRun = !!(keys.Shift || keys.ShiftLeft);
    if (move !== 0) player.dir = move;
    player.vx = move * MOVE_SPEED * (isRun ? RUN_MULT : 1);

    if ((keys[" "] || keys.Space || keys.w || keys.ArrowUp) && player.onGround) {
      player.vy = JUMP_VEL;
      player.onGround = false;
    }

    player.vy = Math.min(800, player.vy + GRAVITY * dt);

    // Движение по X
    const nx = player.x + player.vx * dt;
    if (!collide(nx, player.y)) player.x = Math.max(TILE, Math.min((mapW - 1) * TILE, nx));

    // Движение по Y
    const ny = player.y + player.vy * dt;
    player.wasGround = player.onGround;
    if (!collide(player.x, ny)) {
      player.y = ny;
      player.onGround = false;
    } else {
      if (player.vy > 0) {
        player.y = Math.floor(ny / TILE) * TILE;
        player.onGround = true;
      }
      player.vy = 0;
    }

    // Состояние анимации
    if (player.animTimer <= 0) {
      if (!player.onGround) player.anim = player.vy < 0 ? "jump" : "fall";
      else if (!player.wasGround && player.onGround) { player.anim = "landing"; player.animTimer = 0.14; }
      else if (Math.abs(player.vx) > 10) player.anim = isRun ? "run" : "walk";
      else player.anim = "idle";
    }

    // Животные / жители
    for (const e of entities) {
      e.x += e.vx * dt;
      if (e.x < e.minX || e.x > e.maxX) e.vx *= -1;
    }

    // Подсказка взаимодействия
    const px = player.x / TILE, py = player.y / TILE;
    const near = interactables.find((o) => Math.hypot(o.x + 0.5 - px, o.y + 0.5 - py) < 2.2);
    if (near && near.label) {
      ui.hintBar.textContent = `${near.label} — нажми ПКМ или E`;
      ui.hintBar.hidden = false;
    } else {
      ui.hintBar.hidden = true;
    }

    camX = Math.max(0, Math.min(mapW * TILE - cv.width, player.x - cv.width * 0.45));
    camY = Math.max(0, Math.min(mapH * TILE - cv.height, player.y - cv.height * 0.6));
  }

  function render() {
    const isCave = st.ep === 3 || st.ep === 5;
    ctx.fillStyle = isCave ? "#151a24" : "#7cc7e8";
    ctx.fillRect(0, 0, cv.width, cv.height);

    // Облака и искажения на небе
    if (!isCave) {
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      for (let i = 0; i < 6; i++) {
        const cx = ((i * 260 - camX * 0.2 + skyTime * 180) % (cv.width + 200)) - 100;
        ctx.fillRect(cx, 55 + (i % 3) * 32, 86, 22);
      }
    }

    for (let gy = 0; gy < mapH; gy++) {
      for (let gx = 0; gx < mapW; gx++) {
        const b = grid[gy][gx];
        if (b !== "air") drawBlock(gx, gy, b);
      }
    }

    // Интерактивные объекты
    for (const o of interactables) {
      const x = o.x * TILE - camX;
      const y = o.y * TILE - camY;
      if (o.type === "chest") { ctx.fillStyle = "#9c6127"; ctx.fillRect(x + 4, y + 10, 28, 26); }
      else if (o.type === "lever") { ctx.fillStyle = "#555"; ctx.fillRect(x + 12, y + 24, 12, 12); ctx.fillStyle = "#ccc"; ctx.fillRect(x + 16, y + 8, 4, 18); }
      else if (o.type === "portal") { ctx.fillStyle = "#7b2cbf"; ctx.fillRect(x + 2, y - 16, 32, 52); ctx.fillStyle = "#c77dff"; ctx.fillRect(x + 8, y - 10, 20, 40); }
      else if (o.type === "book") { ctx.fillStyle = "#d63031"; ctx.fillRect(x + 8, y + 16, 20, 16); }
      else if (o.type === "sign") { ctx.fillStyle = "#8a5a2b"; ctx.fillRect(x + 15, y + 16, 6, 20); ctx.fillStyle = "#c9975b"; ctx.fillRect(x + 3, y + 6, 30, 14); }
      else if (o.type === "minecart") { ctx.fillStyle = "#6c757d"; ctx.fillRect(x + 4, y + 14, 28, 18); }
      else if (o.type === "rail") { ctx.fillStyle = "#adb5bd"; ctx.fillRect(x, y + 32, TILE, 4); }
      else if (o.type === "tracks") { ctx.fillStyle = "#3a2c1e"; ctx.fillRect(x + 8, y + 30, 8, 5); ctx.fillRect(x + 20, y + 30, 8, 5); }
    }

    // Животные и жители
    for (const e of entities) {
      const ex = e.x - camX, ey = e.y - camY;
      ctx.fillStyle = e.type === "pig" ? "#f497a9" : e.type === "sheep" ? "#f8f9fa" : "#8d5524";
      ctx.fillRect(ex - 12, ey - 22, 24, 18);
      ctx.fillStyle = "#222";
      ctx.fillRect(ex - 10, ey - 4, 5, 4); ctx.fillRect(ex + 5, ey - 4, 5, 4);
    }

    drawMatya();
  }

  function loop(t) {
    const dt = Math.min(0.033, (t - lastT) / 1000 || 0);
    lastT = t;
    if (running) {
      update(dt);
      render();
    }
    requestAnimationFrame(loop);
  }

  /* ---------- Ввод ---------- */
  const keys = {};
  let joyX = 0;

  addEventListener("keydown", (e) => {
    keys[e.key] = true;
    keys[e.code] = true;
    if (e.key.length === 1) keys[e.key.toLowerCase()] = true;
    if (!running) return;
    if (e.key === "Escape") {
      if (!ui.overlay.hidden) closeModal();
      else openPause();
    } else if (e.key.toLowerCase() === "e" || e.key.toLowerCase() === "у") {
      if (!ui.overlay.hidden) closeModal();
      else openInventory();
    } else if (e.key >= "1" && e.key <= "9") {
      st.sel = Number(e.key) - 1;
      renderHotbar();
    }
  });

  addEventListener("keyup", (e) => {
    keys[e.key] = false;
    keys[e.code] = false;
    if (e.key.length === 1) keys[e.key.toLowerCase()] = false;
  });

  cv.addEventListener("click", () => mineAction());
  cv.addEventListener("contextmenu", (e) => {
    e.preventDefault();
    const px = player.x / TILE, py = player.y / TILE;
    const near = interactables.find((o) => Math.hypot(o.x + 0.5 - px, o.y + 0.5 - py) < 2.2);
    if (near && near.onUse) useAction();
    else placeAction();
  });

  ui.hotbar.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-slot]");
    if (btn) { st.sel = Number(btn.dataset.slot); renderHotbar(); }
  });

  // Сенсорный джойстик
  let joyActive = false;
  ui.joyBase.addEventListener("pointerdown", () => { joyActive = true; });
  addEventListener("pointermove", (e) => {
    if (!joyActive) return;
    const r = ui.joyBase.getBoundingClientRect();
    const dx = Math.max(-34, Math.min(34, e.clientX - (r.left + r.width / 2)));
    joyX = dx / 34;
    ui.joyKnob.style.transform = `translateX(${dx}px)`;
  });
  addEventListener("pointerup", () => {
    joyActive = false;
    joyX = 0;
    ui.joyKnob.style.transform = "";
  });

  ui.tJump.addEventListener("pointerdown", () => { keys.Space = true; });
  ui.tJump.addEventListener("pointerup", () => { keys.Space = false; });
  ui.tMine.onclick = mineAction;
  ui.tPlace.onclick = placeAction;
  ui.tUse.onclick = useAction;
  ui.tInv.onclick = openInventory;

  /* ---------- Меню и запуск ---------- */
  function resize() {
    cv.width = innerWidth;
    cv.height = innerHeight;
  }
  addEventListener("resize", resize);
  resize();

  if (st.ep > 1 || st.inv.wood > 0) {
    ui.bStart.textContent = "Продолжить";
    ui.bNew.hidden = false;
  }
  ui.oAnim.checked = st.anim;
  document.body.classList.toggle("no-anim", !st.anim);

  ui.oAnim.onchange = () => {
    st.anim = ui.oAnim.checked;
    document.body.classList.toggle("no-anim", !st.anim);
    save();
  };

  function startGame(reset) {
    if (reset) { st = defaultState(); save(); }
    ui.menu.hidden = true;
    ui.gameWrap.hidden = false;
    if ("ontouchstart" in window || navigator.maxTouchPoints > 0) ui.touch.hidden = false;
    buildEpisode(st.ep);
    running = true;
  }

  ui.bStart.onclick = () => startGame(false);
  ui.bNew.onclick = () => startGame(true);
  ui.bMenuBack.onclick = () => { location.href = "../index.html"; };
  ui.btnPause.onclick = openPause;
  ui.bCloseModal.onclick = closeModal;

  requestAnimationFrame(loop);
})();
