(() => {
  "use strict";

  const ROWS = 5;
  const COLS = 9;
  const S = () => window.RAMAYANA_SPRITES || {};

  const CELL_W = () =>
    parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--cell-w")) || 96;
  const CELL_H = () =>
    parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--cell-h")) || 96;
  const GUTTER = () =>
    parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--mower-gutter")) || 44;

  function spriteTag(id, cls = "pixel-sprite") {
    const src = S()[id];
    if (!src) return "";
    return `<img class="${cls}" src="${src}" alt="" draggable="false" />`;
  }

  const SAVE_KEY = "ramayana_progress_v1";
  const MAX_TEAM = 5;
  const PREP_MS = 10000;
  // Hero unlocks when maxCleared >= unlockAt (-1 = from the start)
  const HERO_UNLOCK = {
    rishi: -1,
    hanuman: -1,
    sugriva: 0,
    lakshmana: 1,
    rama: 2,
    sita: 3,
    jambavan: 5,
  };

  function loadProgress() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const data = JSON.parse(raw);
        return { maxCleared: Number.isFinite(data.maxCleared) ? data.maxCleared : -1 };
      }
    } catch (_) {}
    return { maxCleared: -1 };
  }

  function saveProgress(progress) {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(progress));
    } catch (_) {}
  }

  function isHeroUnlocked(id, maxCleared = loadProgress().maxCleared) {
    const need = HERO_UNLOCK[id];
    if (need === undefined) return true;
    return maxCleared >= need;
  }

  function isLevelUnlocked(levelId, maxCleared = loadProgress().maxCleared) {
    return levelId <= maxCleared + 1;
  }

  function markLevelCleared(levelId) {
    state.progress = loadProgress();
    if (levelId > state.progress.maxCleared) {
      state.progress.maxCleared = levelId;
      saveProgress(state.progress);
    }
  }

  function heroUnlockNote(id) {
    const need = HERO_UNLOCK[id];
    if (need === undefined || need < 0) return "Открыт с начала";
    if (need === 0) return "После обучения";
    return `После ур. ${need}`;
  }

  function formatCooldown(ms) {
    const s = ms / 1000;
    return Number.isInteger(s) ? `${s} с` : `${s.toFixed(1)} с`;
  }

  const HEROES = {
    rishi: {
      id: "rishi",
      name: "Риши",
      sprite: "rishi",
      cost: 50,
      hp: 80,
      cooldown: 7500,
      role: "Производитель караталов",
      desc: "Читает мантры, даёт караталы",
      lore: "Отшельник из лесов Дандаки. Звон его караталов пробуждает дхарму: каждый удар цимбал наполняет поле священной энергией. Без риши армия Рамы быстро иссякает.",
      produce: true,
      produceInterval: 9000,
      produceAmount: 25,
      anim: "glow",
    },
    hanuman: {
      id: "hanuman",
      name: "Хануман",
      sprite: "hanuman",
      cost: 100,
      hp: 120,
      cooldown: 7500,
      damage: 20,
      fireRate: 1400,
      windup: 380,
      projectile: "rock",
      anim: "lift",
      role: "Базовый стрелок",
      desc: "Поднимает камень — и швыряет по ряду",
      lore: "Преданный слуга Рамы, сын ветра Ваю. Поднимает валуны с земли и швыряет их в ракшасов. Быстр, лоялен и незаменим на первой линии обороны Айодьи.",
    },
    rama: {
      id: "rama",
      name: "Рама",
      sprite: "rama",
      cost: 200,
      hp: 140,
      cooldown: 7500,
      damage: 22,
      fireRate: 900,
      windup: 260,
      projectile: "arrow",
      doubleShot: true,
      anim: "draw",
      role: "Двойной лучник",
      desc: "Натягивает лук и выпускает две стрелы",
      lore: "Аватара Вишну и законный наследник Айодьи. Его лук Коданда не знает промаха: Рама успевает выпустить две стрелы почти разом, пронзая тьму Ланки.",
    },
    lakshmana: {
      id: "lakshmana",
      name: "Лакшмана",
      sprite: "lakshmana",
      cost: 150,
      hp: 300,
      cooldown: 20000,
      wall: true,
      anim: "brace",
      role: "Защитник-стена",
      desc: "Держит строй и принимает удары на себя",
      lore: "Младший брат Рамы, поклявшийся охранять его любой ценой. Стоит как стена: ракшасы тратят силы, грызя его щит, пока лучники готовят залп.",
    },
    sita: {
      id: "sita",
      name: "Сита",
      sprite: "sita",
      cost: 175,
      hp: 90,
      cooldown: 20000,
      damage: 1800,
      fireOnce: true,
      aoe: true,
      anim: "flame",
      role: "Взрыв Агни",
      desc: "Огонь Агни — уничтожает врагов на ряду",
      lore: "Дочь земли и супруга Рамы. В миг опасности призывает священный огонь Агни: вспышка испепеляет весь ряд, но Сита исчезает вместе с пламенем.",
    },
    sugriva: {
      id: "sugriva",
      name: "Сугрива",
      sprite: "sugriva",
      cost: 125,
      hp: 100,
      cooldown: 7500,
      damage: 15,
      fireRate: 1100,
      windup: 320,
      projectile: "coconut",
      slow: 0.55,
      slowDuration: 2500,
      anim: "toss",
      role: "Замедление",
      desc: "Кидает кокосы и замедляет врагов",
      lore: "Царь ванаров, союзник Рамы. Кокосы его армии не только ранят — липкая мякоть сковывает шаг ракшасов, давая лучникам время.",
    },
    jambavan: {
      id: "jambavan",
      name: "Джамбаван",
      sprite: "jambavan",
      cost: 250,
      hp: 180,
      cooldown: 10000,
      damage: 45,
      fireRate: 1800,
      windup: 400,
      projectile: "bolt",
      pierce: 2,
      anim: "slam",
      role: "Тяжёлый удар",
      desc: "Мощный удар проходит сквозь двух врагов",
      lore: "Древний медведь-мудрец, видевший эпохи. Удар его силы пробивает сразу двух ракшасов — как будто сама гора обрушилась на Ланку.",
    },
  };

  const ENEMIES = {
    spirit: {
      id: "spirit",
      name: "Злой дух",
      sprite: "spirit",
      hp: 100,
      speed: 0.022,
      damage: 12,
      eatRate: 800,
      ability: "phase",
      abilityCd: 7000,
      role: "Фазирование",
      desc: "Кратко становится призраком — снаряды проходят сквозь него",
      lore: "Тень из чащоб. То проявляется, то тает: пока дух бесплотен, стрелы и камни не причиняют ему вреда. Бей, когда он снова обретёт плоть.",
    },
    rakshasa: {
      id: "rakshasa",
      name: "Ракшас",
      sprite: "rakshasa",
      hp: 200,
      speed: 0.018,
      damage: 18,
      eatRate: 700,
      ability: "enrage",
      role: "Ярость",
      desc: "При низком здоровье ускоряется",
      lore: "Обычный демон войска Раваны. Раненый, он впадает в ярость и несётся вперёд быстрее — добивай его, пока не прорвался к храмам.",
    },
    armored: {
      id: "armored",
      name: "Воин Раваны",
      sprite: "armored",
      hp: 420,
      speed: 0.014,
      damage: 20,
      eatRate: 650,
      ability: "armor",
      armor: 0.5,
      role: "Броня",
      desc: "Получает вдвое меньше урона, пока жив",
      lore: "Отборный страж Ланки в тяжёлых латах. Половина ударов соскальзывает с щита — нужны мощные атаки Джамбавана или огонь Ситы.",
    },
    asura: {
      id: "asura",
      name: "Асура",
      sprite: "asura",
      hp: 80,
      speed: 0.045,
      damage: 15,
      eatRate: 600,
      ability: "dash",
      abilityCd: 5000,
      role: "Рывок",
      desc: "Периодически делает быстрый рывок вперёд",
      lore: "Тощий и быстрый демон. Внезапно срывается с места рывком — линия, казавшаяся безопасной, в миг оказывается под угрозой.",
    },
    kumbha: {
      id: "kumbha",
      name: "Кумбхакарна",
      sprite: "kumbha",
      hp: 900,
      speed: 0.01,
      damage: 35,
      eatRate: 500,
      ability: "stomp",
      abilityCd: 6000,
      stompDamage: 40,
      role: "Топот",
      desc: "Топает — ранит героев рядом, даже в соседних рядах",
      lore: "Гигантский брат Раваны. Когда обрушивает стопу, земля дрожит: страдают герои и на соседних рядах. Держи дистанцию и копи урон.",
    },
    indrajit: {
      id: "indrajit",
      name: "Индраджита",
      sprite: "indrajit",
      hp: 550,
      speed: 0.017,
      damage: 25,
      eatRate: 600,
      ability: "freeze",
      abilityCd: 5500,
      freezeMs: 1800,
      role: "Змей-стрела",
      desc: "Замораживает ближайшего героя на ряду",
      lore: "Сын Раваны, победитель Индры. Его змеиные чары сковывают героя на месте — пока союзник заморожен, ряд беззащитен.",
    },
    ravana: {
      id: "ravana",
      name: "Равана",
      sprite: "ravana",
      hp: 2500,
      speed: 0.012,
      damage: 50,
      eatRate: 450,
      ability: "fireBreath",
      abilityCd: 4500,
      breathRange: 4.2,
      breathDamage: 28,
      burnDamage: 8,
      burnTicks: 4,
      role: "Огненное дыхание",
      desc: "Дышит огнём на расстоянии и поджигает героев",
      lore: "Десятиглавый владыка Ланки. Не ждёт укуса вплотную — извергает пламя вдоль ряда, сжигая защитников издалека. Главный кошмар Айодьи.",
    },
  };

  function buildLevel10BossArmy() {
    const spawns = [];
    let t = 2500;
    // Indrajit top, Ravana center, Kumbhakarna bottom
    spawns.push([t, "indrajit", 0]);
    spawns.push([t + 200, "ravana", 2]);
    spawns.push([t + 400, "kumbha", 4]);
    t = 10000;
    const types = ["spirit", "rakshasa", "armored", "asura", "kumbha", "indrajit", "ravana"];
    types.forEach((type) => {
      for (let row = 0; row < ROWS; row++) {
        spawns.push([t, type, row]);
        t += 350;
      }
      t += 1200;
    });
    return spawns;
  }

  function buildLevels() {
    return [
      {
        id: 0,
        tutorial: true,
        name: "Обучение",
        waves: [
          {
            label: "Урок Рамы",
            spawns: [
              [14000, "spirit", 2],
              [22000, "spirit", 2],
              [30000, "spirit", 1],
            ],
          },
        ],
      },
      {
        id: 1,
        name: "Духи у ворот",
        waves: [
          {
            label: "Волна 1",
            spawns: [
              [8000, "spirit", 2],
              [14000, "spirit", 0],
              [20000, "spirit", 4],
              [26000, "spirit", 1],
            ],
          },
          {
            label: "Волна 2",
            spawns: [
              [4000, "spirit", 3],
              [9000, "spirit", 1],
              [14000, "spirit", 2],
              [18000, "spirit", 0],
              [22000, "spirit", 4],
              [28000, "spirit", 2],
            ],
          },
        ],
      },
      {
        id: 2,
        name: "Ракшасы Ланки",
        waves: [
          {
            label: "Волна 1",
            spawns: [
              [5000, "spirit", 1],
              [10000, "rakshasa", 2],
              [15000, "spirit", 4],
              [20000, "rakshasa", 0],
              [26000, "rakshasa", 3],
            ],
          },
          {
            label: "Волна 2",
            spawns: [
              [4000, "rakshasa", 1],
              [8000, "spirit", 2],
              [12000, "rakshasa", 4],
              [16000, "rakshasa", 0],
              [20000, "spirit", 3],
              [24000, "rakshasa", 2],
              [30000, "asura", 2],
            ],
          },
        ],
      },
      {
        id: 3,
        name: "Быстрые асуры",
        waves: [
          {
            label: "Волна 1",
            spawns: [
              [4000, "asura", 0],
              [7000, "asura", 4],
              [11000, "rakshasa", 2],
              [16000, "asura", 1],
              [21000, "spirit", 3],
              [26000, "asura", 2],
            ],
          },
          {
            label: "Волна 2",
            spawns: [
              [3000, "asura", 1],
              [5500, "asura", 3],
              [9000, "rakshasa", 0],
              [12000, "asura", 4],
              [16000, "armored", 2],
              [21000, "asura", 2],
              [26000, "rakshasa", 1],
              [30000, "asura", 0],
            ],
          },
        ],
      },
      {
        id: 4,
        name: "Воины в броне",
        waves: [
          {
            label: "Волна 1",
            spawns: [
              [4000, "rakshasa", 2],
              [9000, "armored", 1],
              [14000, "asura", 3],
              [18000, "armored", 4],
              [23000, "rakshasa", 0],
              [28000, "armored", 2],
            ],
          },
          {
            label: "Волна 2",
            spawns: [
              [3000, "armored", 0],
              [7000, "asura", 1],
              [11000, "armored", 3],
              [15000, "rakshasa", 2],
              [19000, "armored", 4],
              [23000, "asura", 2],
              [27000, "armored", 1],
              [32000, "armored", 2],
            ],
          },
        ],
      },
      {
        id: 5,
        name: "Пробуждение великана",
        waves: [
          {
            label: "Волна 1",
            spawns: [
              [4000, "rakshasa", 0],
              [8000, "rakshasa", 4],
              [12000, "asura", 1],
              [16000, "armored", 3],
              [21000, "kumbha", 2],
              [28000, "spirit", "random"],
            ],
          },
          {
            label: "Волна 2",
            spawns: [
              [3000, "asura", 0],
              [6000, "asura", 4],
              [10000, "armored", 1],
              [14000, "kumbha", 3],
              [18000, "rakshasa", 2],
              [22000, "armored", 0],
              [26000, "kumbha", 2],
              [32000, "asura", 1],
            ],
          },
        ],
      },
      {
        id: 6,
        name: "Чары Индраджита",
        waves: [
          {
            label: "Волна 1",
            spawns: [
              [4000, "indrajit", 1],
              [8000, "asura", 0],
              [11000, "asura", 4],
              [15000, "armored", 2],
              [20000, "indrajit", 3],
              [26000, "rakshasa", 2],
            ],
          },
          {
            label: "Волна 2",
            spawns: [
              [3000, "asura", 2],
              [6000, "indrajit", 0],
              [10000, "armored", 4],
              [14000, "indrajit", 2],
              [18000, "kumbha", 1],
              [22000, "asura", 3],
              [26000, "indrajit", 4],
              [31000, "armored", 2],
            ],
          },
        ],
      },
      {
        id: 7,
        name: "Осада стен",
        waves: [
          {
            label: "Волна 1",
            spawns: [
              [2500, "asura", 0],
              [4000, "asura", 2],
              [5500, "asura", 4],
              [9000, "armored", 1],
              [12000, "armored", 3],
              [16000, "indrajit", 2],
              [21000, "rakshasa", "random"],
              [25000, "kumbha", 0],
            ],
          },
          {
            label: "Волна 2",
            spawns: [
              [2000, "asura", 1],
              [3500, "asura", 3],
              [7000, "armored", 0],
              [9000, "armored", 4],
              [13000, "indrajit", 1],
              [15000, "indrajit", 3],
              [19000, "kumbha", 2],
              [23000, "rakshasa", 2],
              [27000, "asura", 0],
              [29000, "asura", 4],
            ],
          },
        ],
      },
      {
        id: 8,
        name: "Тьма сгущается",
        waves: [
          {
            label: "Волна 1",
            spawns: [
              [3000, "armored", 2],
              [7000, "indrajit", 0],
              [10000, "indrajit", 4],
              [14000, "kumbha", 1],
              [18000, "asura", 3],
              [22000, "armored", 2],
              [27000, "kumbha", 3],
            ],
          },
          {
            label: "Волна 2",
            spawns: [
              [2500, "asura", "random"],
              [5000, "asura", "random"],
              [8000, "armored", 1],
              [11000, "armored", 3],
              [15000, "indrajit", 2],
              [19000, "kumbha", 0],
              [22000, "kumbha", 4],
              [26000, "indrajit", 1],
              [30000, "armored", 2],
              [34000, "asura", 2],
            ],
          },
        ],
      },
      {
        id: 9,
        name: "Перед троном",
        waves: [
          {
            label: "Волна 1",
            spawns: [
              [3000, "indrajit", 1],
              [6000, "indrajit", 3],
              [10000, "kumbha", 2],
              [14000, "armored", 0],
              [16000, "armored", 4],
              [20000, "asura", 1],
              [22000, "asura", 3],
              [27000, "kumbha", 1],
            ],
          },
          {
            label: "Волна 2",
            spawns: [
              [2000, "asura", 0],
              [3500, "asura", 2],
              [5000, "asura", 4],
              [9000, "armored", 1],
              [11000, "armored", 3],
              [15000, "indrajit", 0],
              [17000, "indrajit", 4],
              [21000, "kumbha", 2],
              [25000, "indrajit", 2],
              [29000, "armored", 2],
              [33000, "asura", "random"],
            ],
          },
        ],
      },
      {
        id: 10,
        name: "Равана",
        waves: [
          {
            label: "Волна 1 — авангард",
            spawns: [
              [3000, "armored", 0],
              [5000, "armored", 4],
              [8000, "indrajit", 1],
              [10000, "indrajit", 3],
              [13000, "kumbha", 2],
              [17000, "asura", 0],
              [19000, "asura", 2],
              [21000, "asura", 4],
              [25000, "armored", 1],
              [27000, "armored", 3],
            ],
          },
          {
            label: "Волна 2 — Равана и армия Ланки",
            spawns: buildLevel10BossArmy(),
          },
        ],
      },
    ];
  }

  const state = {
    running: false,
    paused: false,
    karatals: 50,
    selected: null,
    shovelMode: false,
    heroes: [],
    enemies: [],
    projectiles: [],
    karatalsOnField: [],
    mowers: [],
    burns: [],
    levels: buildLevels(),
    levelIndex: 0,
    waveInLevel: 0,
    waveStart: 0,
    prepUntil: 0,
    spawned: new Set(),
    betweenWaves: false,
    lastTs: 0,
    naturalKaratalTimer: 0,
    totalEnemiesPlanned: 0,
    enemiesSpawned: 0,
    enemiesKilled: 0,
    lost: false,
    won: false,
    codexTab: "heroes",
    tutorial: false,
    tutorialStep: 0,
    dialogueOpen: false,
    progress: loadProgress(),
    selectedTeam: ["rishi", "hanuman"],
    pendingLevelIndex: 0,
  };

  const els = {
    app: document.getElementById("app"),
    title: document.getElementById("title-screen"),
    bank: document.getElementById("seed-bank"),
    field: document.getElementById("battlefield"),
    karatalCount: document.getElementById("karatal-count"),
    waveNum: document.getElementById("wave-num"),
    waveTotal: document.getElementById("wave-total"),
    levelLabel: document.getElementById("level-label"),
    progress: document.getElementById("progress-fill"),
    dialogue: document.getElementById("dialogue"),
    dlgPortrait: document.getElementById("dlg-portrait"),
    dlgText: document.getElementById("dlg-text"),
    dlgNext: document.getElementById("dlg-next"),
    levelSelect: document.getElementById("level-select"),
    levelGrid: document.getElementById("level-grid"),
    levelBack: document.getElementById("level-back"),
    heroSelect: document.getElementById("hero-select"),
    heroPool: document.getElementById("hero-pool"),
    heroTeam: document.getElementById("hero-team"),
    heroStartBtn: document.getElementById("hero-start-btn"),
    heroBack: document.getElementById("hero-back"),
    heroPickedCount: document.getElementById("hero-picked-count"),
    heroSlotMax: document.getElementById("hero-slot-max"),
    overlayLevelsBtn: document.getElementById("overlay-levels-btn"),
    overlay: document.getElementById("overlay"),
    overlayTitle: document.getElementById("overlay-title"),
    overlayText: document.getElementById("overlay-text"),
    pauseMenu: document.getElementById("pause-menu"),
    pauseBtn: document.getElementById("pause-btn"),
    menuBtn: document.getElementById("menu-btn"),
    resumeBtn: document.getElementById("resume-btn"),
    pauseMenuBtn: document.getElementById("pause-menu-btn"),
    overlayMenuBtn: document.getElementById("overlay-menu-btn"),
    codex: document.getElementById("codex"),
    codexBtn: document.getElementById("codex-btn"),
    codexClose: document.getElementById("codex-close"),
    codexList: document.getElementById("codex-list"),
    codexPortrait: document.getElementById("codex-portrait"),
    codexName: document.getElementById("codex-name"),
    codexRole: document.getElementById("codex-role"),
    codexDesc: document.getElementById("codex-desc"),
    codexStats: document.getElementById("codex-stats"),
    message: document.getElementById("message"),
    shovel: document.getElementById("shovel"),
    titleHeroes: document.getElementById("title-heroes"),
    titleEnemies: document.getElementById("title-enemies"),
  };

  const cells = [];

  function resizeField() {
    const topH =
      parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--top-h")) || 92;
    const availW = window.innerWidth - 16;
    const availH = window.innerHeight - topH - 18;
    const gutterGuess = Math.max(36, Math.floor(availW * 0.04));
    const cellW = Math.max(48, Math.floor((availW - gutterGuess) / COLS));
    const cellH = Math.max(48, Math.floor(availH / ROWS));
    const gutter = Math.max(36, Math.round(cellW * 0.4));
    document.documentElement.style.setProperty("--cell-w", `${cellW}px`);
    document.documentElement.style.setProperty("--cell-h", `${cellH}px`);
    document.documentElement.style.setProperty("--cell", `${Math.min(cellW, cellH)}px`);
    document.documentElement.style.setProperty("--mower-gutter", `${gutter}px`);
  }

  function showMsg(text, ms = 1800) {
    els.message.textContent = text;
    els.message.classList.remove("hidden");
    clearTimeout(showMsg._t);
    showMsg._t = setTimeout(() => els.message.classList.add("hidden"), ms);
  }

  function currentLevel() {
    return state.levels[state.levelIndex];
  }

  function currentWave() {
    const lvl = currentLevel();
    return lvl?.waves?.[state.waveInLevel] || null;
  }

  function updateUI() {
    els.karatalCount.textContent = Math.floor(state.karatals);
    const lvl = currentLevel();
    const wavesInLevel = lvl?.waves?.length || 2;
    if (els.levelLabel) {
      els.levelLabel.textContent = lvl?.tutorial
        ? "Обучение"
        : `Ур. ${lvl?.id ?? state.levelIndex}`;
    }
    els.waveNum.textContent = Math.min(state.waveInLevel + 1, wavesInLevel);
    els.waveTotal.textContent = wavesInLevel;
    const p = state.totalEnemiesPlanned
      ? (state.enemiesKilled / state.totalEnemiesPlanned) * 100
      : 0;
    els.progress.style.width = `${Math.min(100, p)}%`;

    document.querySelectorAll(".seed").forEach((el) => {
      const h = HEROES[el.dataset.id];
      if (!h) return;
      const now = performance.now();
      const until = el._cooldownUntil || 0;
      const cooling = now < until;
      const locked =
        state.dialogueOpen || state.paused || state.karatals < h.cost || cooling;
      el.classList.toggle("disabled", locked);
      el.classList.toggle("cooling", cooling);
      el.classList.toggle("selected", state.selected === h.id && !state.shovelMode);

      let cdLabel = el.querySelector(".seed-cd-label");
      if (!cdLabel) {
        cdLabel = document.createElement("span");
        cdLabel.className = "seed-cd-label";
        el.appendChild(cdLabel);
      }
      if (cooling) {
        const left = until - now;
        const total = h.cooldown || 7500;
        const pct = Math.min(100, (left / total) * 100);
        el.style.setProperty("--cd", `${pct}%`);
        cdLabel.textContent = (left / 1000).toFixed(1);
      } else {
        el.style.setProperty("--cd", "0%");
        cdLabel.textContent = "";
      }
    });
  }

  function countLevelEnemies(lvl) {
    if (!lvl) return 0;
    return lvl.waves.reduce((wSum, w) => wSum + w.spawns.length, 0);
  }

  function buildBank() {
    els.bank.innerHTML = "";
    const team =
      state.selectedTeam?.length > 0
        ? state.selectedTeam
        : ["rishi", "hanuman"];
    team.forEach((id) => {
      const h = HEROES[id];
      if (!h) return;
      const el = document.createElement("div");
      el.className = "seed";
      el.dataset.id = h.id;
      el.title = `${h.desc || h.name} · КД ${formatCooldown(h.cooldown)}`;
      el.innerHTML = `
        ${spriteTag(h.sprite)}
        <span class="seed-name">${h.name}</span>
        <span class="seed-cost">◎ ${h.cost}</span>
        <span class="seed-cd-label"></span>
      `;
      el.addEventListener("click", () => {
        if (!state.running || state.paused) return;
        state.shovelMode = false;
        els.shovel.classList.remove("active");
        state.selected = state.selected === h.id ? null : h.id;
        updateUI();
      });
      els.bank.appendChild(el);
    });
  }

  function buildField() {
    els.field.innerHTML = "";
    cells.length = 0;
    for (let r = 0; r < ROWS; r++) {
      cells[r] = [];
      for (let c = 0; c < COLS; c++) {
        const cell = document.createElement("div");
        cell.className = "cell";
        cell.addEventListener("mouseenter", () => {
          if ((state.selected || state.shovelMode) && !state.paused) cell.classList.add("highlight");
        });
        cell.addEventListener("mouseleave", () => cell.classList.remove("highlight"));
        cell.addEventListener("click", () => onCellClick(r, c));
        els.field.appendChild(cell);
        cells[r][c] = { el: cell, hero: null };
      }
    }

    state.mowers = [];
    for (let r = 0; r < ROWS; r++) {
      const m = document.createElement("div");
      m.className = "lawn-mower";
      m.innerHTML = spriteTag("temple");
      m.style.top = `${r * CELL_H() + CELL_H() * 0.15}px`;
      els.field.appendChild(m);
      state.mowers.push({ el: m, row: r, used: false, firing: false, x: 2 });
    }
  }

  function crushEnemy(en) {
    if (en.dead) return;
    en.dead = true;
    en.el.classList.remove("eating", "casting", "breathing", "ethereal");
    const byType = {
      spirit: "crush-spin",
      asura: "crush-spin",
      indrajit: "crush-spin",
      kumbha: "crush-splat",
      ravana: "crush-splat",
      armored: "crush-flat",
      rakshasa: "crush-flat",
    };
    en.el.classList.add("crushed", byType[en.id] || "crush-flat");
    spawnFx("fx-crush", en.x - 14, en.y - 14);
    state.enemiesKilled++;
    state.enemies = state.enemies.filter((e) => e !== en);
    setTimeout(() => en.el?.remove(), 480);
  }

  function activateMower(row) {
    const mower = state.mowers[row];
    if (!mower || mower.used || mower.firing) return false;
    mower.used = true;
    mower.firing = true;
    mower.x = 4;
    mower.el.style.left = `${mower.x}px`;
    mower.el.classList.add("racing");
    return true;
  }

  function updateMowers(dt) {
    for (const m of state.mowers) {
      if (!m.firing) continue;
      m.x += 0.65 * (CELL_W() / 80) * dt;
      m.el.style.left = `${m.x}px`;

      for (const en of [...state.enemies]) {
        if (en.dead || en.row !== m.row) continue;
        if (en.x <= m.x + CELL_W() * 0.55) crushEnemy(en);
      }

      if (m.x > GUTTER() + COLS * CELL_W() + 50) {
        m.firing = false;
        m.el.classList.remove("racing");
        m.el.classList.add("done");
      }
    }
  }

  function cellCenter(row, col) {
    return {
      x: GUTTER() + col * CELL_W() + CELL_W() / 2,
      y: row * CELL_H() + CELL_H() / 2,
    };
  }

  function playAnim(unit, name, ms = 450) {
    if (!unit?.el || unit.dead) return;
    const cls = `anim-${name}`;
    unit.el.classList.remove(
      "anim-glow",
      "anim-lift",
      "anim-draw",
      "anim-brace",
      "anim-flame",
      "anim-toss",
      "anim-slam"
    );
    void unit.el.offsetWidth;
    unit.el.classList.add(cls);
    clearTimeout(unit._animT);
    unit._animT = setTimeout(() => unit.el?.classList.remove(cls), ms);
  }

  function onCellClick(row, col) {
    if (!state.running || state.paused || state.dialogueOpen) return;
    const slot = cells[row][col];

    if (state.shovelMode) {
      if (slot.hero) {
        removeHero(slot.hero);
        state.shovelMode = false;
        els.shovel.classList.remove("active");
      }
      return;
    }

    if (!state.selected || slot.hero) return;
    const def = HEROES[state.selected];
    if (state.karatals < def.cost) return;
    const seedEl = [...document.querySelectorAll(".seed")].find((e) => e.dataset.id === def.id);
    if (seedEl && performance.now() < (seedEl._cooldownUntil || 0)) return;

    state.karatals -= def.cost;
    placeHero(def, row, col);
    if (seedEl) seedEl._cooldownUntil = performance.now() + def.cooldown;
    state.selected = null;
    updateUI();
    checkTutorialHeroPlaced();
  }

  function placeHero(def, row, col) {
    const pos = cellCenter(row, col);
    const el = document.createElement("div");
    el.className = "unit hero" + (def.wall ? " anim-brace" : "");
    el.innerHTML = `${spriteTag(def.sprite)}<div class="hp-bar"><div class="hp-fill"></div></div>`;
    el.style.left = `${pos.x - CELL_W() / 2 + 3}px`;
    el.style.top = `${pos.y - CELL_H() / 2 + 3}px`;
    els.field.appendChild(el);

    const hero = {
      ...def,
      row,
      col,
      x: pos.x,
      y: pos.y,
      maxHp: def.hp,
      hp: def.hp,
      el,
      lastFire: 0,
      produceTimer: def.produce ? 2000 : 0,
      firedOnce: false,
      windupUntil: 0,
      frozenUntil: 0,
      burnUntil: 0,
      dead: false,
    };
    cells[row][col].hero = hero;
    cells[row][col].el.classList.add("occupied");
    state.heroes.push(hero);
  }

  function removeHero(hero) {
    hero.dead = true;
    hero.el.remove();
    if (cells[hero.row]?.[hero.col]?.hero === hero) {
      cells[hero.row][hero.col].hero = null;
      cells[hero.row][hero.col].el.classList.remove("occupied");
    }
    state.heroes = state.heroes.filter((h) => h !== hero);
    state.burns = state.burns.filter((b) => b.target !== hero);
  }

  function spawnEnemy(type, row) {
    const def = ENEMIES[type];
    if (!def) return;
    const r = row === "random" ? Math.floor(Math.random() * ROWS) : row;
    const w = CELL_W();
    const h = CELL_H();
    const el = document.createElement("div");
    el.className = "unit enemy";
    el.innerHTML = `${spriteTag(def.sprite)}<div class="hp-bar"><div class="hp-fill"></div></div>`;
    const x = GUTTER() + COLS * w + 24;
    const y = r * h + h / 2;
    el.style.left = `${x - w / 2 + 3}px`;
    el.style.top = `${y - h / 2 + 3}px`;
    els.field.appendChild(el);

    state.enemies.push({
      ...def,
      row: r,
      x,
      y,
      maxHp: def.hp,
      hp: def.hp,
      el,
      eating: null,
      lastEat: 0,
      slowUntil: 0,
      slowFactor: 1,
      abilityReady: performance.now() + 2000 + Math.random() * 1500,
      etherealUntil: 0,
      enraged: false,
      dashing: false,
      dashUntil: 0,
      dead: false,
    });
    state.enemiesSpawned++;
  }

  function spawnKaratal(x, y, amount = 25) {
    const el = document.createElement("div");
    el.className = "karatal";
    el.style.left = `${x - 29}px`;
    el.style.top = `${y - 29}px`;
    el.title = `+${amount} караталов`;
    els.field.appendChild(el);
    const markReady = () => {
      if (!el.classList.contains("collecting")) el.classList.add("ready");
    };
    el.addEventListener(
      "animationend",
      (e) => {
        if (e.animationName === "karatal-spawn") markReady();
      },
      { once: true }
    );
    setTimeout(markReady, 650);
    const k = { el, amount };
    const collect = () => {
      if (!state.karatalsOnField.includes(k)) return;
      if (state.paused && !(state.dialogueOpen && state.tutorialAllowKaratal)) return;
      state.karatals += amount;
      el.classList.remove("ready");
      el.classList.add("collecting");
      state.karatalsOnField = state.karatalsOnField.filter((o) => o !== k);
      setTimeout(() => el.remove(), 450);
      updateUI();
    };
    el.addEventListener("click", (e) => {
      e.stopPropagation();
      collect();
    });
    state.karatalsOnField.push(k);
    setTimeout(() => {
      if (state.karatalsOnField.includes(k)) {
        state.karatalsOnField = state.karatalsOnField.filter((o) => o !== k);
        el.remove();
      }
    }, 10000);
  }

  function fireProjectile(hero) {
    const el = document.createElement("div");
    el.className = "projectile";
    const src = S()[hero.projectile];
    if (src) el.innerHTML = `<img src="${src}" alt="" draggable="false" />`;
    el.style.left = `${hero.x + 12}px`;
    el.style.top = `${hero.y - 14}px`;
    els.field.appendChild(el);

    state.projectiles.push({
      el,
      x: hero.x + 12,
      y: hero.y,
      row: hero.row,
      speed: 0.32,
      damage: hero.damage,
      pierce: hero.pierce || 1,
      hit: new Set(),
      slow: hero.slow || 0,
      slowDuration: hero.slowDuration || 0,
      dead: false,
    });
  }

  function updateHpBar(unit) {
    const fill = unit.el?.querySelector(".hp-fill");
    if (!fill) return;
    const pct = Math.max(0, (unit.hp / unit.maxHp) * 100);
    fill.style.width = `${pct}%`;
    fill.classList.toggle("low", pct < 30);
  }

  function hurt(unit, dmg, opts = {}) {
    if (unit.dead) return;
    if (unit.etherealUntil && performance.now() < unit.etherealUntil && !opts.trueDamage) return;

    let final = dmg;
    if (unit.armor && !opts.ignoreArmor) final *= unit.armor;

    unit.hp -= final;
    unit.el?.classList.add("hurt");
    setTimeout(() => unit.el?.classList.remove("hurt"), 80);
    updateHpBar(unit);

    if (unit.ability === "enrage" && !unit.enraged && unit.hp > 0 && unit.hp / unit.maxHp < 0.45) {
      unit.enraged = true;
      unit.speed *= 1.55;
      unit.el?.classList.add("casting");
      setTimeout(() => unit.el?.classList.remove("casting"), 400);
    }

    if (unit.hp <= 0) {
      if (unit.eatRate !== undefined) {
        unit.dead = true;
        unit.el.remove();
        state.enemies = state.enemies.filter((e) => e !== unit);
        state.enemiesKilled++;
      } else {
        removeHero(unit);
      }
    }
  }

  function applyBurn(hero, enemy) {
    if (!hero || hero.dead) return;
    hero.el.classList.add("burn");
    state.burns = state.burns.filter((b) => b.target !== hero);
    state.burns.push({
      target: hero,
      damage: enemy.burnDamage || 6,
      ticksLeft: enemy.burnTicks || 3,
      nextTick: performance.now() + 700,
    });
  }

  function spawnFx(cls, x, y, w) {
    const fx = document.createElement("div");
    fx.className = cls;
    fx.style.left = `${x}px`;
    fx.style.top = `${y}px`;
    if (w) fx.style.width = `${w}px`;
    els.field.appendChild(fx);
    setTimeout(() => fx.remove(), 700);
  }

  function laneHasEnemy(row, fromX) {
    return state.enemies.some(
      (e) => !e.dead && e.row === row && e.x > fromX - 20 && !(e.etherealUntil > performance.now())
    );
  }

  function useEnemyAbility(e, ts) {
    if (!e.ability || ts < e.abilityReady) return;
    const cd = e.abilityCd || 6000;

    if (e.ability === "phase") {
      e.etherealUntil = ts + 1600;
      e.el.classList.add("ethereal");
      setTimeout(() => {
        e.el?.classList.remove("ethereal");
      }, 1600);
      e.abilityReady = ts + cd;
    } else if (e.ability === "dash" && !e.eating) {
      e.dashing = true;
      e.dashUntil = ts + 420;
      e.el.classList.add("casting");
      setTimeout(() => e.el?.classList.remove("casting"), 400);
      e.abilityReady = ts + cd;
    } else if (e.ability === "stomp") {
      e.el.classList.add("casting");
      setTimeout(() => e.el?.classList.remove("casting"), 400);
      spawnFx("fx-stomp", e.x - 20, e.y - 20);
      state.heroes.forEach((h) => {
        if (h.dead) return;
        const sameOrNear = Math.abs(h.row - e.row) <= 1;
        if (sameOrNear && Math.abs(h.x - e.x) < CELL_W() * 1.8) {
          hurt(h, e.stompDamage || 35);
        }
      });
      e.abilityReady = ts + cd;
    } else if (e.ability === "freeze") {
      const target = state.heroes
        .filter((h) => !h.dead && h.row === e.row && h.x < e.x)
        .sort((a, b) => b.x - a.x)[0];
      if (target) {
        e.el.classList.add("casting");
        setTimeout(() => e.el?.classList.remove("casting"), 400);
        target.frozenUntil = ts + (e.freezeMs || 1800);
        const fx = document.createElement("div");
        fx.className = "fx-freeze";
        target.el.appendChild(fx);
        setTimeout(() => fx.remove(), 1200);
        e.abilityReady = ts + cd;
      }
    } else if (e.ability === "fireBreath") {
      const range = CELL_W() * (e.breathRange || 4);
      const victims = state.heroes.filter(
        (h) => !h.dead && h.row === e.row && h.x < e.x && e.x - h.x < range
      );
      if (victims.length) {
        e.el.classList.add("breathing");
        setTimeout(() => e.el?.classList.remove("breathing"), 500);
        const breathW = Math.min(range, e.x - 40);
        spawnFx("fx-breath", e.x - breathW, e.y - 9, breathW);
        victims.forEach((h) => {
          hurt(h, e.breathDamage || 25);
          applyBurn(h, e);
        });
        e.abilityReady = ts + cd;
      }
    }
  }

  function startWave() {
    const now = performance.now();
    const withPrep = state.waveInLevel === 0;
    state.waveStart = now + (withPrep ? PREP_MS : 0);
    state.prepUntil = withPrep ? state.waveStart : 0;
    state.spawned = new Set();
    state.betweenWaves = false;
    const wave = currentWave();
    const lvl = currentLevel();
    if (!wave) return;
    if (withPrep) {
      els.message.textContent = `Подготовка: ${PREP_MS / 1000}`;
      els.message.classList.remove("hidden");
      clearTimeout(showMsg._t);
    } else {
      const title = lvl?.tutorial
        ? wave.label
        : `Уровень ${lvl.id}: ${wave.label}`;
      showMsg(title, 2200);
    }
    updateUI();
  }

  function updatePrepBanner(ts) {
    if (!state.prepUntil) return;
    if (ts >= state.prepUntil) {
      state.prepUntil = 0;
      const wave = currentWave();
      const lvl = currentLevel();
      if (!wave) return;
      const title = lvl?.tutorial
        ? wave.label
        : `Уровень ${lvl.id}: ${wave.label}`;
      showMsg(title, 2200);
      return;
    }
    const sec = Math.max(1, Math.ceil((state.prepUntil - ts) / 1000));
    els.message.textContent = `Подготовка: ${sec}`;
    els.message.classList.remove("hidden");
    clearTimeout(showMsg._t);
  }

  function advanceAfterWaveClear() {
    const lvl = currentLevel();
    if (!lvl) {
      victory();
      return;
    }

    if (state.waveInLevel < lvl.waves.length - 1) {
      state.betweenWaves = true;
      showMsg(`Волна ${state.waveInLevel + 1} отражена!`, 1500);
      setTimeout(() => {
        if (!state.running || state.lost || state.won) return;
        state.waveInLevel++;
        startWave();
      }, 2500);
      return;
    }

    // Level complete — unlock progress and return to level select flow
    markLevelCleared(lvl.id);
    const isLast = state.levelIndex >= state.levels.length - 1;
    const finished = lvl.tutorial
      ? "Обучение пройдено!"
      : `Уровень ${lvl.id} пройден!`;
    showMsg(finished, 1800);
    setTimeout(() => {
      if (state.lost) return;
      if (isLast) victory();
      else levelCleared(lvl);
    }, 2000);
  }

  function levelCleared(lvl) {
    state.running = false;
    state.paused = false;
    state.dialogueOpen = false;
    state.won = true;
    hideDialogue();
    els.app.classList.remove("app-paused");
    els.pauseMenu?.classList.add("hidden");
    const unlockedHeroes = Object.keys(HEROES).filter(
      (id) => HERO_UNLOCK[id] === lvl.id
    );
    const heroNote = unlockedHeroes.length
      ? ` Открыты герои: ${unlockedHeroes.map((id) => HEROES[id].name).join(", ")}.`
      : "";
    const nextId = lvl.id + 1;
    els.overlayTitle.textContent = lvl.tutorial
      ? "Обучение пройдено!"
      : `Уровень ${lvl.id} пройден!`;
    els.overlayText.textContent =
      `Айодья устояла.${heroNote} Открыт уровень ${nextId}.`;
    els.overlay.classList.remove("hidden");
  }

  function sitaLaneFire(hero) {
    const fire = document.createElement("div");
    fire.className = "fx-sita-fire";
    const left = hero.x;
    const width = Math.max(80, GUTTER() + COLS * CELL_W() - left + 20);
    fire.style.left = `${left}px`;
    fire.style.top = `${hero.y - CELL_H() * 0.35}px`;
    fire.style.width = `${width}px`;
    fire.style.height = `${CELL_H() * 0.7}px`;
    for (let i = 0; i < 14; i++) {
      const p = document.createElement("div");
      p.className = "fx-flame-particle";
      p.style.left = `${(i / 13) * 92 + 2}%`;
      p.style.animationDelay = `${i * 0.04}s`;
      fire.appendChild(p);
    }
    els.field.appendChild(fire);
    setTimeout(() => fire.remove(), 900);
  }

  /* ——— Tutorial dialogues (Rama) ——— */
  const TUTORIAL_LINES = [
    {
      text: "Добро пожаловать в Айодью, воин дхармы. Я — Рама. Сейчас научу тебя защищать город.",
    },
    {
      text: "Видишь золотые караталы? Кликай по ним — так копится энергия дхармы. Без неё героев не поставить.",
      spawnKaratal: true,
    },
    {
      text: "Слева — свиток героев. Сначала поставь Риши: он читает мантры и даёт новые караталы. Стоит 50.",
      needHero: "rishi",
    },
    {
      text: "Отлично. Теперь поставь Ханумана на ряд — он кидает камни во врагов. Нужно 100 караталов.",
      needHero: "hanuman",
    },
    {
      text: "Скоро появятся злые духи. Не дай им дойти до храмов слева — это последняя защита ряда.",
    },
    {
      text: "Готовься. После этого урока начнётся настоящая битва за Айодью. Дхарма с тобой!",
      startCombat: true,
    },
  ];

  function showDialogue(index) {
    state.tutorialStep = index;
    state.dialogueOpen = true;
    state.paused = true;
    const line = TUTORIAL_LINES[index];
    if (!line || !els.dialogue) return;
    els.dlgPortrait.innerHTML = spriteTag("rama");
    els.dlgText.textContent = line.text;
    els.dialogue.classList.remove("hidden");
    state.tutorialAllowKaratal = !!line.spawnKaratal;
    if (line.spawnKaratal) {
      spawnKaratal(GUTTER() + CELL_W() * 3, CELL_H() * 2, 25);
      spawnKaratal(GUTTER() + CELL_W() * 5, CELL_H() * 1.5, 25);
    }
    updateUI();
  }

  function hideDialogue() {
    state.dialogueOpen = false;
    els.dialogue?.classList.add("hidden");
  }

  function advanceTutorialDialogue() {
    const line = TUTORIAL_LINES[state.tutorialStep];
    if (!line) return;

    // Current line asks to place a hero: release player to do it
    if (line.needHero) {
      const has = state.heroes.some((h) => !h.dead && h.id === line.needHero);
      if (!has) {
        hideDialogue();
        state.paused = false;
        state.lastTs = performance.now();
        state._waitHero = line.needHero;
        state._afterHeroDialogue = state.tutorialStep + 1;
        showMsg(
          line.needHero === "rishi" ? "Поставь Риши на клетку" : "Поставь Ханумана на клетку",
          2000
        );
        updateUI();
        return;
      }
    }

    hideDialogue();
    const next = state.tutorialStep + 1;

    if (line.startCombat || next >= TUTORIAL_LINES.length) {
      state.paused = false;
      state.dialogueOpen = false;
      state.lastTs = performance.now();
      startWave();
      updateUI();
      return;
    }

    showDialogue(next);
  }

  function checkTutorialHeroPlaced() {
    if (!state._waitHero || state.dialogueOpen) return;
    const has = state.heroes.some((h) => !h.dead && h.id === state._waitHero);
    if (!has) return;
    state._waitHero = null;
    const next = state._afterHeroDialogue ?? state.tutorialStep + 1;
    state._afterHeroDialogue = null;
    setTimeout(() => {
      if (state.running && !state.lost && !state.won) showDialogue(next);
    }, 500);
  }

  function tick(ts) {
    if (!state.running) return;
    requestAnimationFrame(tick);

    if (state.paused || state.dialogueOpen) {
      state.lastTs = ts;
      return;
    }

    const dt = Math.min(50, ts - (state.lastTs || ts));
    state.lastTs = ts;

    // Burns
    for (const b of [...state.burns]) {
      if (!b.target || b.target.dead) {
        state.burns = state.burns.filter((x) => x !== b);
        continue;
      }
      if (ts >= b.nextTick) {
        hurt(b.target, b.damage, { trueDamage: true });
        b.ticksLeft--;
        b.nextTick = ts + 700;
        if (b.ticksLeft <= 0) {
          b.target.el?.classList.remove("burn");
          state.burns = state.burns.filter((x) => x !== b);
        }
      }
    }

    state.naturalKaratalTimer += dt;
    if (state.naturalKaratalTimer > 6500) {
      state.naturalKaratalTimer = 0;
      spawnKaratal(
        GUTTER() + 40 + Math.random() * (COLS * CELL_W() - 80),
        20 + Math.random() * (ROWS * CELL_H() - 40),
        25
      );
    }

    updatePrepBanner(ts);

    if (!state.betweenWaves && !state.won && !state.lost) {
      const wave = currentWave();
      if (wave) {
        const elapsed = ts - state.waveStart;
        if (elapsed >= 0) {
          wave.spawns.forEach((spawn, i) => {
            if (!state.spawned.has(i) && elapsed >= spawn[0]) {
              state.spawned.add(i);
              spawnEnemy(spawn[1], spawn[2]);
            }
          });

          if (
            state.spawned.size >= wave.spawns.length &&
            state.enemies.length === 0
          ) {
            advanceAfterWaveClear();
          }
        }
      }
    }

    // Heroes
    for (const hero of [...state.heroes]) {
      if (hero.dead) continue;
      if (hero.frozenUntil && ts < hero.frozenUntil) continue;

      if (hero.produce) {
        hero.produceTimer -= dt;
        if (hero.produceTimer <= 0) {
          hero.produceTimer = hero.produceInterval;
          playAnim(hero, "glow", 900);
          spawnKaratal(hero.x + (Math.random() * 20 - 10), hero.y - 10, hero.produceAmount);
        }
      }

      if (hero.windupUntil && ts >= hero.windupUntil) {
        hero.windupUntil = 0;
        fireProjectile(hero);
        if (hero.doubleShot) {
          hero._doubleAt = ts + 180;
        }
      }
      if (hero._doubleAt && ts >= hero._doubleAt) {
        hero._doubleAt = 0;
        if (!hero.dead) fireProjectile(hero);
      }

      if (hero.fireOnce && !hero.firedOnce) {
        const enemyNear = state.enemies.find(
          (e) =>
            !e.dead &&
            e.row === hero.row &&
            e.x - hero.x < CELL_W() * 1.2 &&
            e.x > hero.x - 10
        );
        if (enemyNear) {
          hero.firedOnce = true;
          playAnim(hero, "flame", 700);
          sitaLaneFire(hero);
          setTimeout(() => {
            if (hero.dead) return;
            // Burn the whole lane
            state.enemies.forEach((e) => {
              if (!e.dead && e.row === hero.row && e.x >= hero.x - 20) {
                hurt(e, hero.damage, { ignoreArmor: true, trueDamage: true });
              }
            });
            hero.el.style.transition = "opacity 0.4s, transform 0.4s";
            hero.el.style.opacity = "0";
            hero.el.style.transform = "scale(1.6)";
            setTimeout(() => removeHero(hero), 400);
          }, 320);
        }
      }

      if (hero.fireRate && !hero.wall && !hero.fireOnce && !hero.windupUntil) {
        if (laneHasEnemy(hero.row, hero.x) && ts - hero.lastFire >= hero.fireRate) {
          hero.lastFire = ts;
          if (hero.windup && hero.anim) {
            playAnim(hero, hero.anim, hero.windup + 40);
            hero.windupUntil = ts + hero.windup;
          } else {
            fireProjectile(hero);
          }
        }
      }
    }

    // Projectiles
    for (const p of [...state.projectiles]) {
      if (p.dead) continue;
      p.x += p.speed * (CELL_W() / 80) * dt;
      p.el.style.left = `${p.x}px`;

      for (const e of state.enemies) {
        if (e.dead || e.row !== p.row || p.hit.has(e)) continue;
        if (e.etherealUntil && ts < e.etherealUntil) continue;
        if (Math.abs(e.x - p.x) < CELL_W() * 0.35 && Math.abs(e.y - p.y) < CELL_H() * 0.4) {
          p.hit.add(e);
          hurt(e, p.damage);
          if (p.slow) {
            e.slowFactor = p.slow;
            e.slowUntil = ts + p.slowDuration;
          }
          p.pierce--;
          if (p.pierce <= 0) {
            p.dead = true;
            p.el.remove();
            break;
          }
        }
      }

      if (p.x > GUTTER() + COLS * CELL_W() + 40) {
        p.dead = true;
        p.el.remove();
      }
    }
    state.projectiles = state.projectiles.filter((p) => !p.dead);

    // Enemies
    for (const e of [...state.enemies]) {
      if (e.dead) continue;

      if (e.slowUntil && ts > e.slowUntil) e.slowFactor = 1;

      useEnemyAbility(e, ts);

      const heroInFront = cells[e.row]
        ?.map((c) => c.hero)
        .filter(Boolean)
        .find((h) => !h.dead && Math.abs(h.x - e.x) < CELL_W() * 0.55 && h.x < e.x);

      if (heroInFront && !(e.dashing && ts < e.dashUntil)) {
        e.eating = heroInFront;
        e.el.classList.add("eating");
        if (ts - e.lastEat >= e.eatRate) {
          e.lastEat = ts;
          hurt(heroInFront, e.damage);
        }
      } else {
        e.eating = null;
        e.el.classList.remove("eating");
        let spd = e.speed * (e.slowFactor || 1);
        if (e.dashing && ts < e.dashUntil) spd *= 3.2;
        if (e.dashing && ts >= e.dashUntil) e.dashing = false;
        const scale = CELL_W() / 80;
        e.x -= spd * scale * dt;
        e.el.style.left = `${e.x - CELL_W() / 2 + 3}px`;
      }

      if (e.x < GUTTER() + CELL_W() * 0.12) {
        const mower = state.mowers[e.row];
        if (mower && !mower.used && !mower.firing) {
          activateMower(e.row);
        } else if (!mower || (mower.used && !mower.firing)) {
          defeat();
          return;
        }
      }
    }

    updateMowers(dt);
    updateUI();
  }

  function pauseGame() {
    if (!state.running || state.paused || state.dialogueOpen || state.lost || state.won) return;
    state.paused = true;
    state.pauseStarted = performance.now();
    els.pauseMenu?.classList.remove("hidden");
    els.app.classList.add("app-paused");
    updateUI();
  }

  function resumeGame() {
    if (!state.paused || state.dialogueOpen) return;
    const pausedFor = performance.now() - (state.pauseStarted || performance.now());
    state.waveStart += pausedFor;
    if (state.prepUntil) state.prepUntil += pausedFor;
    state.paused = false;
    state.lastTs = performance.now();
    els.pauseMenu?.classList.add("hidden");
    els.app.classList.remove("app-paused");
    updateUI();
  }

  function clearMatch() {
    state.heroes.forEach((h) => h.el.remove());
    state.enemies.forEach((e) => e.el.remove());
    state.projectiles.forEach((p) => p.el.remove());
    state.karatalsOnField.forEach((k) => k.el.remove());
    state.mowers.forEach((m) => m.el.remove());
    els.field
      .querySelectorAll(".fx-breath, .fx-stomp, .fx-freeze, .fx-crush, .fx-sita-fire")
      .forEach((n) => n.remove());
  }

  function goToMenu() {
    state.running = false;
    state.paused = false;
    state.dialogueOpen = false;
    state.lost = false;
    state.won = false;
    clearMatch();
    Object.assign(state, {
      heroes: [],
      enemies: [],
      projectiles: [],
      karatalsOnField: [],
      mowers: [],
      burns: [],
      selected: null,
      shovelMode: false,
      _waitHero: null,
    });
    hideDialogue();
    els.app.classList.add("hidden");
    els.app.classList.remove("app-paused");
    els.levelSelect?.classList.add("hidden");
    els.heroSelect?.classList.add("hidden");
    els.title.classList.remove("hidden");
    els.overlay.classList.add("hidden");
    els.pauseMenu?.classList.add("hidden");
    els.message.classList.add("hidden");
  }

  function defeat() {
    state.running = false;
    state.paused = false;
    state.dialogueOpen = false;
    state.lost = true;
    hideDialogue();
    els.app.classList.remove("app-paused");
    els.pauseMenu?.classList.add("hidden");
    els.overlayTitle.textContent = "Айодья пала…";
    els.overlayText.textContent =
      "Ракшасы прорвали оборону. Равана торжествует — но дхарма ждёт новой попытки.";
    els.overlay.classList.remove("hidden");
  }

  function victory() {
    state.running = false;
    state.paused = false;
    state.dialogueOpen = false;
    state.won = true;
    hideDialogue();
    els.app.classList.remove("app-paused");
    els.pauseMenu?.classList.add("hidden");
    els.overlayTitle.textContent = "Победа дхармы!";
    els.overlayText.textContent =
      "Равана повержен! Герои Рамаяны отстояли Айодью. Караталы звенят в честь победы.";
    els.overlay.classList.remove("hidden");
    showMsg("ॐ Победа!", 3000);
  }

  function resetGame(levelIndex = state.pendingLevelIndex || 0) {
    clearMatch();
    hideDialogue();
    Object.assign(state, {
      heroes: [],
      enemies: [],
      projectiles: [],
      karatalsOnField: [],
      mowers: [],
      burns: [],
      karatals: 50,
      selected: null,
      shovelMode: false,
      paused: false,
      dialogueOpen: false,
      lost: false,
      won: false,
      enemiesSpawned: 0,
      enemiesKilled: 0,
      naturalKaratalTimer: 0,
      lastTs: 0,
      levels: buildLevels(),
      levelIndex,
      waveInLevel: 0,
      prepUntil: 0,
      tutorial: false,
      tutorialStep: 0,
      totalEnemiesPlanned: 0,
      _waitHero: null,
      _afterHeroDialogue: null,
      betweenWaves: false,
    });
    const lvl = currentLevel();
    state.tutorial = !!lvl?.tutorial;
    state.totalEnemiesPlanned = countLevelEnemies(lvl);
    document.querySelectorAll(".seed").forEach((el) => {
      el._cooldownUntil = 0;
    });
    els.shovel.classList.remove("active");
    els.app.classList.remove("app-paused");
    els.pauseMenu?.classList.add("hidden");
    resizeField();
    buildField();
    updateUI();
  }

  function openLevelSelect() {
    state.progress = loadProgress();
    state.levels = buildLevels();
    els.title.classList.add("hidden");
    els.codex?.classList.add("hidden");
    els.app.classList.add("hidden");
    els.overlay.classList.add("hidden");
    els.pauseMenu?.classList.add("hidden");
    els.heroSelect?.classList.add("hidden");
    els.message?.classList.add("hidden");
    renderLevelSelect();
    els.levelSelect?.classList.remove("hidden");
  }

  function renderLevelSelect() {
    const grid = els.levelGrid;
    if (!grid) return;
    const maxCleared = state.progress.maxCleared;
    grid.innerHTML = "";
    state.levels.forEach((lvl, index) => {
      const unlocked = isLevelUnlocked(lvl.id, maxCleared);
      const cleared = lvl.id <= maxCleared;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "level-card" + (cleared ? " cleared" : "");
      btn.disabled = !unlocked;
      btn.innerHTML = `
        <span class="lvl-num">${lvl.tutorial ? "Обучение" : `Уровень ${lvl.id}`}</span>
        <span class="lvl-name">${lvl.name}</span>
        ${
          !unlocked
            ? `<span class="lvl-lock">🔒 ${
                lvl.id <= 1 ? "Пройди обучение" : `Пройди ур. ${lvl.id - 1}`
              }</span>`
            : cleared
              ? `<span class="lvl-name">✓ Пройден</span>`
              : ""
        }
      `;
      if (unlocked) {
        btn.addEventListener("click", () => onPickLevel(index));
      }
      grid.appendChild(btn);
    });
  }

  function onPickLevel(index) {
    const lvl = state.levels[index];
    if (!lvl || !isLevelUnlocked(lvl.id, state.progress.maxCleared)) return;
    state.pendingLevelIndex = index;
    els.levelSelect?.classList.add("hidden");
    if (lvl.tutorial) {
      state.selectedTeam = ["rishi", "hanuman"];
      beginMatch();
      return;
    }
    openHeroSelect();
  }

  function openHeroSelect() {
    state.progress = loadProgress();
    const unlocked = Object.keys(HEROES).filter((id) =>
      isHeroUnlocked(id, state.progress.maxCleared)
    );
    state.selectedTeam = (state.selectedTeam || []).filter((id) =>
      unlocked.includes(id)
    );
    if (state.selectedTeam.length === 0) {
      state.selectedTeam = unlocked.slice(0, Math.min(2, MAX_TEAM));
    }
    if (els.heroSlotMax) els.heroSlotMax.textContent = String(MAX_TEAM);
    renderHeroSelect();
    els.heroSelect?.classList.remove("hidden");
  }

  function renderHeroSelect() {
    const pool = els.heroPool;
    const team = els.heroTeam;
    if (!pool || !team) return;
    const maxCleared = state.progress.maxCleared;
    pool.innerHTML = "";
    team.innerHTML = "";

    Object.values(HEROES).forEach((h) => {
      const unlocked = isHeroUnlocked(h.id, maxCleared);
      const inTeam = state.selectedTeam.includes(h.id);
      if (inTeam) return;
      const card = makePickCard(h, unlocked, false);
      if (unlocked) {
        card.addEventListener("click", () => {
          if (state.selectedTeam.length >= MAX_TEAM) return;
          state.selectedTeam.push(h.id);
          renderHeroSelect();
        });
      }
      pool.appendChild(card);
    });

    state.selectedTeam.forEach((id) => {
      const h = HEROES[id];
      if (!h) return;
      const card = makePickCard(h, true, true);
      card.addEventListener("click", () => {
        state.selectedTeam = state.selectedTeam.filter((x) => x !== id);
        renderHeroSelect();
      });
      team.appendChild(card);
    });

    if (els.heroPickedCount) {
      els.heroPickedCount.textContent = String(state.selectedTeam.length);
    }
    if (els.heroStartBtn) {
      els.heroStartBtn.disabled = state.selectedTeam.length === 0;
    }
  }

  function makePickCard(h, unlocked, selected) {
    const card = document.createElement("button");
    card.type = "button";
    card.className =
      "pick-card" +
      (selected ? " selected" : "") +
      (!unlocked ? " locked" : "");
    card.disabled = !unlocked;
    card.innerHTML = `
      ${spriteTag(h.sprite)}
      <span class="pick-name">${h.name}</span>
      <span class="pick-cost">◎ ${h.cost}</span>
      ${
        !unlocked
          ? `<span class="lock-note">${heroUnlockNote(h.id)}</span>`
          : ""
      }
    `;
    return card;
  }

  function beginMatch() {
    els.title.classList.add("hidden");
    els.codex?.classList.add("hidden");
    els.levelSelect?.classList.add("hidden");
    els.heroSelect?.classList.add("hidden");
    els.app.classList.remove("hidden");
    els.overlay.classList.add("hidden");
    els.pauseMenu?.classList.add("hidden");
    resizeField();
    buildBank();
    resetGame(state.pendingLevelIndex);
    state.running = true;
    requestAnimationFrame((ts) => {
      state.lastTs = ts;
      tick(ts);
    });
    if (state.tutorial) showDialogue(0);
    else startWave();
  }

  function startGame() {
    openLevelSelect();
  }

  /* ——— Codex / Список героев ——— */
  function openCodex() {
    els.codex?.classList.remove("hidden");
    renderCodexList();
  }

  function closeCodex() {
    els.codex?.classList.add("hidden");
  }

  function renderCodexList() {
    const list = els.codexList;
    if (!list) return;
    list.innerHTML = "";
    const entries =
      state.codexTab === "heroes" ? Object.values(HEROES) : Object.values(ENEMIES);

    entries.forEach((entry, i) => {
      const item = document.createElement("button");
      item.type = "button";
      item.className = "codex-item" + (i === 0 ? " active" : "");
      item.innerHTML = `
        ${spriteTag(entry.sprite)}
        <span>
          <span class="codex-item-name">${entry.name}</span>
          <span class="codex-item-sub">${entry.role || ""}</span>
        </span>
      `;
      item.addEventListener("click", () => {
        list.querySelectorAll(".codex-item").forEach((n) => n.classList.remove("active"));
        item.classList.add("active");
        showCodexDetail(entry, state.codexTab === "heroes");
      });
      list.appendChild(item);
    });

    if (entries[0]) showCodexDetail(entries[0], state.codexTab === "heroes");
  }

  function showCodexDetail(entry, isHero) {
    els.codexPortrait.innerHTML = spriteTag(entry.sprite);
    els.codexName.textContent = entry.name;
    els.codexRole.textContent = entry.role || "";
    els.codexDesc.textContent = entry.lore || entry.desc || "";
    const stats = [];
    if (isHero) {
      stats.push(`Стоимость: ${entry.cost} караталов`);
      stats.push(`Перезарядка карточки: ${formatCooldown(entry.cooldown)}`);
      stats.push(`Здоровье: ${entry.hp}`);
      stats.push(`Открытие: ${heroUnlockNote(entry.id)}`);
      if (entry.damage) stats.push(`Урон: ${entry.damage}`);
      if (entry.produce) {
        stats.push(
          `Даёт +${entry.produceAmount} караталов каждые ${formatCooldown(entry.produceInterval)}`
        );
      }
      if (entry.slow) stats.push("Замедляет врагов");
      if (entry.pierce) stats.push(`Пробивает: ${entry.pierce}`);
      if (entry.wall) stats.push("Роль: живая стена");
      if (entry.fireOnce) stats.push("Одноразовый взрыв по ряду");
      if (entry.doubleShot) stats.push("Двойной выстрел");
      if (!isHeroUnlocked(entry.id, loadProgress().maxCleared)) {
        stats.push("🔒 Ещё не открыт в кампании");
      }
    } else {
      stats.push(`Здоровье: ${entry.hp}`);
      stats.push(`Урон в ближнем бою: ${entry.damage}`);
      stats.push(`Способность: ${entry.role}`);
      stats.push(entry.desc);
    }
    els.codexStats.innerHTML = stats.map((s) => `<li>${s}</li>`).join("");
  }

  function populateTitle() {
    els.titleHeroes.innerHTML = ["rama", "hanuman", "sita", "lakshmana", "sugriva"]
      .map((id) => spriteTag(id))
      .join("");
    els.titleEnemies.innerHTML = ["spirit", "rakshasa", "armored", "asura", "kumbha", "ravana"]
      .map((id) => spriteTag(id))
      .join("");
  }

  function showBootError(msg) {
    const box = document.getElementById("boot-error");
    if (!box) return;
    box.textContent = msg;
    box.classList.remove("hidden");
  }

  // Init
  try {
    if (location.protocol === "file:") {
      showBootError(
        "Opera часто блокирует игру при открытии файла с диска. Открой ссылку: https://matwill108801-cmd.github.io/ramayana-vs-rakshasas/"
      );
    }

    if (els.shovel) els.shovel.innerHTML = spriteTag("shovel");
    populateTitle();
    if (els.waveTotal) els.waveTotal.textContent = "2";

    document.getElementById("start-btn")?.addEventListener("click", (e) => {
      e.preventDefault();
      openLevelSelect();
    });
    document.getElementById("restart-btn")?.addEventListener("click", (e) => {
      e.preventDefault();
      beginMatch();
    });
    els.overlayLevelsBtn?.addEventListener("click", (e) => {
      e.preventDefault();
      state.running = false;
      clearMatch();
      els.app.classList.add("hidden");
      els.overlay.classList.add("hidden");
      openLevelSelect();
    });
    els.overlayMenuBtn?.addEventListener("click", goToMenu);
    els.levelBack?.addEventListener("click", () => {
      els.levelSelect?.classList.add("hidden");
      els.title.classList.remove("hidden");
    });
    els.heroBack?.addEventListener("click", () => {
      els.heroSelect?.classList.add("hidden");
      openLevelSelect();
    });
    els.heroStartBtn?.addEventListener("click", (e) => {
      e.preventDefault();
      if (!state.selectedTeam.length) return;
      beginMatch();
    });
    els.pauseBtn?.addEventListener("click", pauseGame);
    els.menuBtn?.addEventListener("click", pauseGame);
    els.resumeBtn?.addEventListener("click", resumeGame);
    els.pauseMenuBtn?.addEventListener("click", goToMenu);
    els.dlgNext?.addEventListener("click", advanceTutorialDialogue);

    els.codexBtn?.addEventListener("click", openCodex);
    els.codexClose?.addEventListener("click", closeCodex);
    els.codex?.addEventListener("click", (e) => {
      if (e.target === els.codex) closeCodex();
    });
    document.querySelectorAll(".codex-tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        document.querySelectorAll(".codex-tab").forEach((t) => t.classList.remove("active"));
        tab.classList.add("active");
        state.codexTab = tab.dataset.tab;
        renderCodexList();
      });
    });

    els.shovel?.addEventListener("click", () => {
      if (!state.running || state.paused || state.dialogueOpen) return;
      state.shovelMode = !state.shovelMode;
      state.selected = null;
      els.shovel.classList.toggle("active", state.shovelMode);
      updateUI();
    });
  } catch (err) {
    console.error(err);
    showBootError("Ошибка запуска игры: " + (err && err.message ? err.message : String(err)));
  }

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (!els.codex?.classList.contains("hidden")) {
        closeCodex();
        return;
      }
      if (els.heroSelect && !els.heroSelect.classList.contains("hidden")) {
        els.heroSelect.classList.add("hidden");
        openLevelSelect();
        return;
      }
      if (els.levelSelect && !els.levelSelect.classList.contains("hidden")) {
        els.levelSelect.classList.add("hidden");
        els.title.classList.remove("hidden");
        return;
      }
      if (state.paused) {
        resumeGame();
        return;
      }
      if (state.running && !state.lost && !state.won) {
        pauseGame();
        return;
      }
      state.selected = null;
      state.shovelMode = false;
      els.shovel?.classList.remove("active");
      updateUI();
      return;
    }

    if ((e.key === "p" || e.key === "P") && state.running && !state.lost && !state.won) {
      if (state.paused) resumeGame();
      else pauseGame();
      return;
    }

    if (!state.running || state.paused || state.dialogueOpen) return;
    const keys = ["1", "2", "3", "4", "5"];
    const ids = state.selectedTeam?.length
      ? state.selectedTeam
      : Object.keys(HEROES);
    const idx = keys.indexOf(e.key);
    if (idx >= 0 && ids[idx]) {
      state.shovelMode = false;
      els.shovel?.classList.remove("active");
      state.selected = state.selected === ids[idx] ? null : ids[idx];
      updateUI();
    }
  });

  window.addEventListener("resize", () => {
    if (els.app && !els.app.classList.contains("hidden")) {
      resizeField();
      state.mowers.forEach((m) => {
        m.el.style.top = `${m.row * CELL_H() + CELL_H() * 0.15}px`;
      });
      state.heroes.forEach((h) => {
        const pos = cellCenter(h.row, h.col);
        h.x = pos.x;
        h.y = pos.y;
        h.el.style.left = `${pos.x - CELL_W() / 2 + 3}px`;
        h.el.style.top = `${pos.y - CELL_H() / 2 + 3}px`;
      });
      state.enemies.forEach((e) => {
        e.y = e.row * CELL_H() + CELL_H() / 2;
        e.el.style.left = `${e.x - CELL_W() / 2 + 3}px`;
        e.el.style.top = `${e.y - CELL_H() / 2 + 3}px`;
      });
    }
  });
})();
