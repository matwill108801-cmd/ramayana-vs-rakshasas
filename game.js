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
  const NEWS_SEEN_KEY = "ramayana_news_seen";
  const GAME_VERSION = "1.6";
  // Newest first. Keep entries short and player-facing (not git commit messages).
  const NEWS = [
    {
      version: "1.6",
      title: "Песочница и сохранения",
      items: [
        "Песочница: свободная расстановка героев и врагов. Лопата убирает и тех и других.",
        "Сохранение: код прогресса для переноса на другое устройство. Подделать код нельзя.",
        "Меню «Что нового» в главном экране.",
      ],
    },
    {
      version: "1.5",
      title: "Экономика и баланс",
      items: [
        "Каждый уровень кампании начинается с 100 караталов.",
        "Во время подготовки небесные караталы не падают.",
        "Бонус между волнами зависит от оставшихся храмов: чем их меньше, тем больше помощь (от +25 до +100).",
        "Первый уровень — только злые духи. Ракшасы со 2 уровня, асуры с 3, броня с 4.",
      ],
    },
    {
      version: "1.4",
      title: "Уровни и бой",
      items: [
        "Выбор уровня и открытие героев по мере прохождения.",
        "10 секунд подготовки перед первой волной.",
        "Индраджит: град стрел бьёт по 3 героям. Равана призывает воинов через 45 с, клонов не больше трёх.",
      ],
    },
  ];
  const MAX_TEAM = 5;
  const PREP_MS = 10000;
  const ENEMY_POINTS = {
    spirit: 1,
    rakshasa: 1,
    armored: 3,
    asura: 2,
    kumbha: 5,
    indrajit: 5,
    ravana: 7,
  };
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

  function normalizeProgress(data) {
    const maxCleared = Number(data?.maxCleared);
    return {
      maxCleared: Number.isFinite(maxCleared)
        ? Math.max(-1, Math.min(10, Math.floor(maxCleared)))
        : -1,
    };
  }

  function loadProgress() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) return normalizeProgress(JSON.parse(raw));
    } catch (_) {}
    return { maxCleared: -1 };
  }

  function saveProgress(progress) {
    const next = normalizeProgress(progress);
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(next));
    } catch (_) {}
    state.progress = next;
    return next;
  }

  function progressLabel(maxCleared = loadProgress().maxCleared) {
    if (maxCleared < 0) return "Новая игра";
    if (maxCleared === 0) return "Обучение пройдено";
    if (maxCleared >= 10) return "Кампания пройдена";
    return `Пройдено до ур. ${maxCleared}`;
  }

  function progressChecksum(payload) {
    const salt = "rama-vs-rakshasas-v1";
    const text = salt + payload;
    let hash = 2166136261;
    for (let i = 0; i < text.length; i++) {
      hash ^= text.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return (hash >>> 0).toString(36);
  }

  function encodeProgress(progress = loadProgress()) {
    const payload = JSON.stringify(normalizeProgress(progress));
    const b64 = btoa(unescape(encodeURIComponent(payload)));
    return `RAMA1.${b64}.${progressChecksum(payload)}`;
  }

  function decodeProgress(code) {
    const raw = String(code || "").trim();
    if (!raw) throw new Error("Пустой код");

    // Signed codes: RAMA1.<base64>.<checksum>
    if (raw.startsWith("RAMA1.")) {
      const parts = raw.split(".");
      if (parts.length !== 3) throw new Error("Битый код");
      const json = decodeURIComponent(escape(atob(parts[1])));
      if (progressChecksum(json) !== parts[2]) throw new Error("Подделка");
      return normalizeProgress(JSON.parse(json));
    }

    // Reject unsigned / hand-edited codes so free unlock is not trivial.
    throw new Error("Нужен код из игры");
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
    const current = loadProgress();
    if (levelId > current.maxCleared) {
      saveProgress({ maxCleared: levelId });
    } else {
      state.progress = current;
    }
    refreshSandboxButton();
    if (els.saveBtnSub) els.saveBtnSub.textContent = progressLabel(loadProgress().maxCleared);
  }

  function isCampaignComplete(maxCleared = loadProgress().maxCleared) {
    return maxCleared >= 10;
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

  function randInt(min, max) {
    return min + Math.floor(Math.random() * (max - min + 1));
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
      rockCd: 10000,
      role: "Топот и камень",
      desc: "Топает рядом и каждые 10 с толкает или швыряет камень (600 HP)",
      lore: "Гигантский брат Раваны. Топот сотрясает соседние ряды. У каждой его вариации есть камень: одни толкают валун вперёд, другие швыряют его в тыл обороны.",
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
      ability2: "arrowHail",
      ability2Cd: 13000,
      hailDamage: 65,
      role: "Змей-стрела",
      desc: "Сковывает героя на ряду; «Град стрел» бьёт случайных героев на всех рядах",
      lore: "Сын Раваны, победитель Индры. Змеиные чары сковывают героя, а град стрел обрушивается на всю оборону: заморозка и тяжёлый урон сразу на нескольких рядах.",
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
      armyDelay: 45000,
      rageHpRatio: 0.3,
      role: "Владыка Ланки",
      desc: "Огонь, призыв воинов через 40 с и песчаные клоны при ярости",
      lore: "Десятиглавый владыка Ланки. Дышит пламенем, если его не сразить за 40 секунд — зовёт Воинов Раваны на каждый ряд, а при 30% здоровья творит песчаных клонов и становится ещё грознее.",
    },
    sandClone: {
      id: "sandClone",
      name: "Песчаный клон",
      sprite: "sandClone",
      hp: 320,
      speed: 0.014,
      damage: 22,
      eatRate: 550,
      ability: "fireBreath",
      abilityCd: 5000,
      breathRange: 4.2,
      breathDamage: 12,
      burnDamage: 4,
      burnTicks: 3,
      isSand: true,
      summon: true,
      role: "Клон ярости",
      desc: "Слабое огнедышащее дыхание (−50%). При смерти рассыпается в песок",
      lore: "Песчаный двойник Раваны, рождённый в ярости. Дышит огнём слабее оригинала и при гибели осыпается прахом.",
    },
    boulder: {
      id: "boulder",
      name: "Камень Кумбхакарны",
      sprite: "boulder",
      hp: 600,
      speed: 0.028,
      damage: 90,
      eatRate: 350,
      ability: null,
      isBoulder: true,
      summon: true,
      role: "Валун",
      desc: "Толкаемый камень с 600 HP — крушит героев на пути",
      lore: "Огромный валун, который Кумбхакарна катит перед собой. Разбей его стрелами, иначе он сметёт строй.",
    },
  };

  function enemyPoolForLevel(levelId, waveIndex) {
    // Unlock by campaign theme: spirits → rakshasas → asuras → armor → bosses.
    const pool = ["spirit"];
    if (levelId >= 2) pool.push("rakshasa");
    if (levelId >= 3) pool.push("asura");
    if (levelId >= 4) pool.push("armored");
    const allowHeavy = levelId >= 5 && (waveIndex === 0 || waveIndex === 1);
    if (allowHeavy && levelId >= 5) pool.push("kumbha");
    if (allowHeavy && levelId >= 6) pool.push("indrajit");
    return pool;
  }

  function buildPointWave(levelId, waveIndex, budgetMin, budgetMax, forceBoss = false) {
    const budget = randInt(budgetMin, budgetMax);
    const spawns = [];
    let points = 0;
    let t = 3200 + Math.random() * 1100;
    let heavyEscorted = false;
    let heavyCount = 0;
    const heavyCap = levelId <= 4 ? 0 : levelId <= 7 ? 1 : 2;
    const pool = enemyPoolForLevel(levelId, waveIndex);

    if (forceBoss) {
      spawns.push([Math.floor(t), "ravana", 2]);
      points += ENEMY_POINTS.ravana;
      t += 1700;
    }

    while (points < budget) {
      const remaining = budget - points;
      const candidates = pool.filter((type) => {
        const p = ENEMY_POINTS[type];
        const isHeavy = type === "kumbha" || type === "indrajit";
        if (isHeavy && heavyCount >= heavyCap) return false;
        if (waveIndex === 0 && isHeavy) {
          // Reserve 2 cheap escorts if heavy enters wave 1
          return !heavyEscorted && p + 2 <= remaining;
        }
        return p <= remaining;
      });
      if (!candidates.length) break;

      const type = candidates[randInt(0, candidates.length - 1)];
      const p = ENEMY_POINTS[type];

      if (waveIndex === 0 && (type === "kumbha" || type === "indrajit") && !heavyEscorted) {
        spawns.push([Math.floor(t), type, "random"]);
        spawns.push([Math.floor(t + 900), Math.random() < 0.5 ? "spirit" : "rakshasa", "random"]);
        spawns.push([Math.floor(t + 1800), Math.random() < 0.5 ? "spirit" : "rakshasa", "random"]);
        points += p + 2;
        heavyEscorted = true;
        heavyCount++;
        t += 2200 + Math.random() * 1000;
        continue;
      }

      spawns.push([Math.floor(t), type, "random"]);
      points += p;
      if (type === "kumbha" || type === "indrajit") heavyCount++;
      t += 1500 + Math.random() * 1600;
    }

    return spawns;
  }

  const SANDBOX_ENEMIES = [
    "spirit",
    "rakshasa",
    "asura",
    "armored",
    "kumbha",
    "indrajit",
    "ravana",
    "sandClone",
    "boulder",
  ];

  // Each campaign level gets its own place and field colours (theme id → CSS).
  const LOCATIONS = [
    { theme: "gate", place: "Лес у ворот Айодьи" },
    { theme: "jungle", place: "Джунгли Ланки" },
    { theme: "dune", place: "Пустошь Дандаки" },
    { theme: "stone", place: "Каменная дорога" },
    { theme: "gorge", place: "Ущелье Кумбхакарны" },
    { theme: "swamp", place: "Туманное болото" },
    { theme: "fire", place: "Стены Ланки в огне" },
    { theme: "night", place: "Ночной лес" },
    { theme: "throne", place: "Чертог Раваны" },
    { theme: "lava", place: "Пылающая Ланка" },
  ];

  function buildLevels(mode = "campaign") {
    if (mode === "sandbox") {
      return [
        {
          id: 99,
          name: "Песочница",
          sandbox: true,
          theme: "sandbox",
          place: "Песочница",
          preSpawns: [],
          waves: [{ label: "Песочница", spawns: [] }],
        },
      ];
    }

    const levels = [
      {
        id: 0,
        tutorial: true,
        name: "Обучение",
        theme: "gate",
        place: LOCATIONS[0].place,
        preSpawns: [],
        waves: [
          {
            label: "Волна 1",
            spawns: [
              [14000, "spirit", 2],
              [22000, "spirit", 2],
              [30000, "spirit", 1],
            ],
          },
          {
            label: "Волна 2",
            spawns: [
              [7000, "spirit", 0],
              [11000, "spirit", 4],
              [16000, "rakshasa", 2],
            ],
          },
        ],
      },
    ];

    const levelNames = [
      "Духи у ворот",
      "Ракшасы Ланки",
      "Быстрые асуры",
      "Воины в броне",
      "Пробуждение великана",
      "Чары Индраджита",
      "Осада стен",
      "Тьма сгущается",
      "Перед троном",
      "Равана",
    ];

    for (let id = 1; id <= 10; id++) {
      const preSpawns = [];
      const preCount = id <= 3 ? 3 : id <= 7 ? 4 : 5;
      // Pre-wave follows the same unlock curve as main waves.
      for (let i = 0; i < preCount; i++) {
        let type = "spirit";
        const roll = Math.random();
        if (id >= 4 && roll < (id <= 7 ? 0.28 : 0.4)) type = "armored";
        else if (id >= 3 && roll < 0.35) type = "asura";
        else if (id >= 2 && roll < 0.45) type = "rakshasa";
        preSpawns.push([2400 + i * 1550, type, "random"]);
      }
      const w1Min = id <= 3 ? 5 : id <= 7 ? 6 : 7;
      const w1Max = id <= 3 ? 8 : id <= 7 ? 9 : 10;
      const w2Min = id <= 3 ? 8 : id <= 7 ? 10 : 12;
      const w2Max = id <= 3 ? 14 : id <= 7 ? 17 : 20;
      const w1 = buildPointWave(id, 0, w1Min, w1Max, false);
      const w2 = buildPointWave(id, 1, w2Min, w2Max, id === 10);

      const loc = LOCATIONS[id - 1];
      levels.push({
        id,
        name: levelNames[id - 1],
        theme: loc.theme,
        place: loc.place,
        preSpawns,
        waves: [
          { label: "Волна 1", spawns: w1 },
          { label: "Волна 2", spawns: w2 },
        ],
      });
    }

    return levels;
  }

  const state = {
    running: false,
    paused: false,
    karatals: 50,
    selected: null,
    selectedEnemy: null,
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
    sandboxMode: false,
    preWaveSpawns: [],
    preWaveStarted: false,
    preWaveStartAt: 0,
    preWaveSpawned: new Set(),
    waveBannerShown: false,
  };

  const els = {
    app: document.getElementById("app"),
    title: document.getElementById("title-screen"),
    bank: document.getElementById("seed-bank"),
    field: document.getElementById("battlefield"),
    karatalCount: document.getElementById("karatal-count"),
    waveLabel: document.getElementById("wave-label"),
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
    heroPickWarning: document.getElementById("hero-pick-warning"),
    heroSlotMax: document.getElementById("hero-slot-max"),
    overlayLevelsBtn: document.getElementById("overlay-levels-btn"),
    overlayArt: document.getElementById("overlay-art"),
    ending: document.getElementById("ending"),
    endingScene: document.getElementById("ending-scene"),
    endingCaption: document.getElementById("ending-caption"),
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
    sandboxBtn: document.getElementById("sandbox-btn"),
    saveBtn: document.getElementById("save-btn"),
    saveBtnSub: document.getElementById("save-btn-sub"),
    saveScreen: document.getElementById("save-screen"),
    saveBack: document.getElementById("save-back"),
    saveStatus: document.getElementById("save-status"),
    saveCode: document.getElementById("save-code"),
    saveExportBtn: document.getElementById("save-export-btn"),
    saveImportBtn: document.getElementById("save-import-btn"),
    saveFeedback: document.getElementById("save-feedback"),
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
      els.levelLabel.textContent = "";
    }
    if (state.sandboxMode) {
      if (els.waveLabel) els.waveLabel.textContent = "Песочница";
      els.waveNum.textContent = "∞";
      els.waveTotal.textContent = "∞";
      els.progress.style.width = "0%";
    } else {
      if (els.waveLabel) els.waveLabel.textContent = "Волна";
      els.waveNum.textContent = Math.min(state.waveInLevel + 1, wavesInLevel);
      els.waveTotal.textContent = wavesInLevel;
      const p = state.totalEnemiesPlanned
        ? (state.enemiesKilled / state.totalEnemiesPlanned) * 100
        : 0;
      els.progress.style.width = `${Math.min(100, p)}%`;
    }

    document.querySelectorAll(".seed").forEach((el) => {
      const kind = el.dataset.kind || "hero";
      const id = el.dataset.id;
      const now = performance.now();
      const until = el._cooldownUntil || 0;
      const cooling = !state.sandboxMode && now < until;

      if (kind === "enemy") {
        const locked = state.dialogueOpen || state.paused;
        el.classList.toggle("disabled", locked);
        el.classList.toggle("cooling", false);
        el.classList.toggle(
          "selected",
          state.selectedEnemy === id && !state.shovelMode
        );
        el.style.setProperty("--cd", "0%");
        const cdLabel = el.querySelector(".seed-cd-label");
        if (cdLabel) cdLabel.textContent = "";
        return;
      }

      const h = HEROES[id];
      if (!h) return;
      const locked = state.sandboxMode
        ? state.dialogueOpen || state.paused
        : state.dialogueOpen || state.paused || state.karatals < h.cost || cooling;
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
    const pre = lvl.preSpawns?.length || 0;
    return pre + lvl.waves.reduce((wSum, w) => wSum + w.spawns.length, 0);
  }

  function clearSeedSelection() {
    state.selected = null;
    state.selectedEnemy = null;
    state.shovelMode = false;
    els.shovel?.classList.remove("active");
  }

  function addBankSeed({ kind, id, name, sprite, costLabel, title }) {
    const el = document.createElement("div");
    el.className = "seed" + (kind === "enemy" ? " seed-enemy" : "");
    el.dataset.kind = kind;
    el.dataset.id = id;
    el.title = title || name;
    el.innerHTML = `
      ${spriteTag(sprite)}
      <span class="seed-name">${name}</span>
      <span class="seed-cost">${costLabel}</span>
      <span class="seed-cd-label"></span>
    `;
    el.addEventListener("click", () => {
      if (!state.running || state.paused) return;
      state.shovelMode = false;
      els.shovel.classList.remove("active");
      if (kind === "enemy") {
        state.selected = null;
        state.selectedEnemy = state.selectedEnemy === id ? null : id;
      } else {
        state.selectedEnemy = null;
        state.selected = state.selected === id ? null : id;
      }
      updateUI();
    });
    els.bank.appendChild(el);
  }

  function buildBank() {
    els.bank.innerHTML = "";
    els.bank.classList.toggle("sandbox-bank", !!state.sandboxMode);

    if (state.sandboxMode) {
      Object.values(HEROES).forEach((h) => {
        addBankSeed({
          kind: "hero",
          id: h.id,
          name: h.name,
          sprite: h.sprite,
          costLabel: "герой",
          title: `${h.desc || h.name} · бесплатно в песочнице`,
        });
      });
      SANDBOX_ENEMIES.forEach((id) => {
        const e = ENEMIES[id];
        if (!e) return;
        addBankSeed({
          kind: "enemy",
          id: e.id,
          name: e.name,
          sprite: e.sprite,
          costLabel: "враг",
          title: `${e.desc || e.name} · клик по клетке`,
        });
      });
      return;
    }

    const team =
      state.selectedTeam?.length > 0
        ? state.selectedTeam
        : ["rishi", "hanuman"];
    team.forEach((id) => {
      const h = HEROES[id];
      if (!h) return;
      addBankSeed({
        kind: "hero",
        id: h.id,
        name: h.name,
        sprite: h.sprite,
        costLabel: `◎ ${h.cost}`,
        title: `${h.desc || h.name} · КД ${formatCooldown(h.cooldown)}`,
      });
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

  function findEnemyNearCell(row, col) {
    const pos = cellCenter(row, col);
    const reach = CELL_W() * 0.55;
    return state.enemies
      .filter((e) => !e.dead && e.row === row && Math.abs(e.x - pos.x) < reach)
      .sort((a, b) => Math.abs(a.x - pos.x) - Math.abs(b.x - pos.x))[0];
  }

  function removeEnemy(enemy) {
    if (!enemy || enemy.dead) return;
    enemy.dead = true;
    enemy.el?.remove();
    state.enemies = state.enemies.filter((e) => e !== enemy);
  }

  function onCellClick(row, col) {
    if (!state.running || state.paused || state.dialogueOpen) return;
    const slot = cells[row][col];

    if (state.shovelMode) {
      if (slot.hero) {
        removeHero(slot.hero);
        state.shovelMode = false;
        els.shovel.classList.remove("active");
        updateUI();
        return;
      }
      const nearEnemy = findEnemyNearCell(row, col);
      if (nearEnemy) {
        removeEnemy(nearEnemy);
        state.shovelMode = false;
        els.shovel.classList.remove("active");
        updateUI();
      }
      return;
    }

    if (state.selectedEnemy) {
      const pos = cellCenter(row, col);
      spawnEnemy(state.selectedEnemy, row, { x: pos.x, y: pos.y });
      // Keep enemy packet selected so you can spam-place like a real sandbox.
      updateUI();
      return;
    }

    if (!state.selected || slot.hero) return;
    const def = HEROES[state.selected];
    if (!state.sandboxMode && state.karatals < def.cost) return;
    const seedEl = [...document.querySelectorAll(".seed")].find(
      (e) => e.dataset.kind !== "enemy" && e.dataset.id === def.id
    );
    if (!state.sandboxMode && seedEl && performance.now() < (seedEl._cooldownUntil || 0)) {
      return;
    }

    if (!state.sandboxMode) {
      state.karatals -= def.cost;
      if (seedEl) seedEl._cooldownUntil = performance.now() + def.cooldown;
      state.selected = null;
    }
    placeHero(def, row, col);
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

  function spawnEnemy(type, row, opts = {}) {
    const def = ENEMIES[type];
    if (!def) return null;
    const r = row === "random" ? Math.floor(Math.random() * ROWS) : row;
    const w = CELL_W();
    const h = CELL_H();
    const el = document.createElement("div");
    el.className = "unit enemy";
    if (def.isBoulder) el.classList.add("boulder-unit");
    if (def.isSand) el.classList.add("sand-clone");
    const spriteId = opts.sprite || def.sprite;
    el.innerHTML = `${spriteTag(spriteId)}<div class="hp-bar"><div class="hp-fill"></div></div>`;
    const x =
      opts.x !== undefined ? opts.x : GUTTER() + COLS * w + 24;
    const y = opts.y !== undefined ? opts.y : r * h + h / 2;
    el.style.left = `${x - w / 2 + 3}px`;
    el.style.top = `${y - h / 2 + 3}px`;
    els.field.appendChild(el);

    const now = performance.now();
    const enemy = {
      ...def,
      sprite: spriteId,
      row: r,
      x,
      y,
      maxHp: opts.hp || def.hp,
      hp: opts.hp || def.hp,
      el,
      eating: null,
      lastEat: 0,
      slowUntil: 0,
      slowFactor: 1,
      abilityReady: now + 2000 + Math.random() * 1500,
      ability2Ready: now + 4500 + Math.random() * 2000,
      rockReady: now + 3500 + Math.random() * 1500,
      rockMode: def.id === "kumbha" ? (Math.random() < 0.5 ? "push" : "throw") : null,
      etherealUntil: 0,
      enraged: false,
      raged: false,
      armySummoned: false,
      spawnedAt: now,
      dashing: false,
      dashUntil: 0,
      dead: false,
      summon: !!def.summon || !!opts.summon,
    };
    state.enemies.push(enemy);
    if (!enemy.summon) state.enemiesSpawned++;
    return enemy;
  }

  function spawnBoulder(row, x, y) {
    return spawnEnemy("boulder", row, { x, y, summon: true });
  }

  function throwBoulderAtHeroes(kumbha) {
    const rear = state.heroes
      .filter((h) => !h.dead)
      .sort((a, b) => a.col - b.col);
    if (!rear.length) return;
    const target = rear[Math.floor(Math.random() * Math.min(3, rear.length))];
    const rock = document.createElement("div");
    rock.className = "unit enemy boulder-unit";
    rock.style.position = "absolute";
    rock.style.left = `${kumbha.x - CELL_W() / 2}px`;
    rock.style.top = `${kumbha.y - CELL_H() / 2}px`;
    rock.style.zIndex = "18";
    rock.innerHTML = spriteTag("boulder");
    rock.style.transition = "left 0.55s ease-in, top 0.55s ease-in, transform 0.55s";
    els.field.appendChild(rock);
    requestAnimationFrame(() => {
      rock.style.left = `${target.x - CELL_W() / 2}px`;
      rock.style.top = `${target.y - CELL_H() / 2}px`;
      rock.style.transform = "rotate(-400deg) scale(1.1)";
    });
    setTimeout(() => {
      rock.remove();
      if (target.dead || state.lost || state.won) return;
      hurt(target, 85);
      spawnFx("fx-stomp", target.x - 20, target.y - 20);
      // splash nearby rear heroes
      state.heroes.forEach((h) => {
        if (h.dead || h === target) return;
        if (Math.abs(h.col - target.col) <= 1 && Math.abs(h.row - target.row) <= 1) {
          hurt(h, 30);
        }
      });
    }, 560);
  }

  function freezeHero(hero, ms) {
    if (!hero || hero.dead) return;
    const until = performance.now() + (ms || 1800);
    hero.frozenUntil = Math.max(hero.frozenUntil || 0, until);
    const fx = document.createElement("div");
    fx.className = "fx-freeze";
    hero.el.appendChild(fx);
    setTimeout(() => fx.remove(), 1200);
  }

  function castArrowHail(e) {
    const living = state.heroes.filter((h) => !h.dead);
    if (!living.length) return false;
    e.el.classList.add("casting");
    setTimeout(() => e.el?.classList.remove("casting"), 500);
    showMsg("Индраджита: Град стрел!", 1600);

    // Keep visual 5 arrows, but only 3 real targets for fair counterplay.
    const picks = [...living].sort(() => Math.random() - 0.5).slice(0, Math.min(3, living.length));
    picks.forEach((h, i) => {
      setTimeout(() => {
        if (h.dead) return;
        const arrow = document.createElement("div");
        arrow.className = "fx-arrow-hail";
        arrow.style.left = `${h.x - 6}px`;
        arrow.style.top = `${h.y - 30}px`;
        els.field.appendChild(arrow);
        setTimeout(() => arrow.remove(), 900);
        freezeHero(h, e.freezeMs || 1800);
        hurt(h, e.hailDamage || 100);
      }, i * 90);
    });
    return true;
  }

  function ravanaSummonArmy(e) {
    e.armySummoned = true;
    showMsg("Равана призывает Воинов Раваны!", 2200);
    for (let row = 0; row < ROWS; row++) {
      spawnEnemy("armored", row, {
        x: GUTTER() + COLS * CELL_W() + 40 + row * 8,
        summon: true,
      });
    }
  }

  function ravanaEnterRage(e) {
    if (e.raged || e.dead) return;
    e.raged = true;
    e.enraged = true;
    e.speed *= 1.15;
    showMsg("Равана в ярости! Песчаные клоны!", 2200);

    const img = e.el.querySelector("img");
    const rageSrc = S()["ravanaRage"];
    if (img && rageSrc) {
      img.src = rageSrc;
      e.sprite = "ravanaRage";
    }
    e.el.classList.add("casting");
    setTimeout(() => e.el?.classList.remove("casting"), 600);

    const row = e.row;
    let spawned = 0;
    // Clones appear on Ravana's row cells (skip the first two near the house)
    for (let c = 2; c < COLS; c++) {
      const cell = cells[row]?.[c];
      if (!cell || cell.hero) continue;
      if (spawned >= 3) break;
      const pos = cellCenter(row, c);
      spawnEnemy("sandClone", row, {
        x: pos.x,
        y: pos.y,
        summon: true,
      });
      spawned++;
    }
    // If the row is packed, still summon clones from the right on that row
    if (spawned < 2) {
      for (let i = 0; i < 2; i++) {
        spawnEnemy("sandClone", row, {
          x: Math.max(e.x, GUTTER() + CELL_W() * 4) + CELL_W() * (0.6 + i * 0.75),
          summon: true,
        });
      }
    }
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
      if (unit.eatRate !== undefined || unit.isBoulder) {
        unit.dead = true;
        if (unit.isSand) {
          unit.el.classList.add("sand-dissolve");
          spawnFx("fx-sand-puff", unit.x - 20, unit.y - 20);
          const el = unit.el;
          setTimeout(() => el.remove(), 700);
        } else {
          unit.el.remove();
        }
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
    // Ravana timed / rage passives
    if (e.id === "ravana" && !e.dead) {
      if (!e.armySummoned && ts - (e.spawnedAt || ts) >= (e.armyDelay || 40000)) {
        ravanaSummonArmy(e);
      }
      if (!e.raged && e.hp / e.maxHp <= (e.rageHpRatio || 0.3)) {
        ravanaEnterRage(e);
      }
    }

    // Kumbhakarna rock (every 10s) — variant chosen at spawn
    if (e.id === "kumbha" && e.rockMode && ts >= (e.rockReady || 0)) {
      const activeBoulderInRow = state.enemies.some(
        (x) => !x.dead && x.isBoulder && x.row === e.row
      );
      if (activeBoulderInRow && e.rockMode === "push") {
        e.rockReady = ts + 2500;
      } else {
      e.el.classList.add("casting");
      setTimeout(() => e.el?.classList.remove("casting"), 400);
      if (e.rockMode === "push") {
        showMsg("Кумбхакарна толкает камень!", 1400);
        spawnBoulder(e.row, e.x - CELL_W() * 0.85, e.y);
      } else {
        showMsg("Кумбхакарна швыряет камень!", 1400);
        throwBoulderAtHeroes(e);
      }
      e.rockReady = ts + (e.rockCd || 10000);
      }
    }

    // Secondary ability (Indrajit hail)
    if (e.ability2 && ts >= (e.ability2Ready || 0)) {
      if (e.ability2 === "arrowHail") {
        castArrowHail(e);
        e.ability2Ready = ts + (e.ability2Cd || 9000);
      }
    }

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
        freezeHero(target, e.freezeMs || 1800);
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
    state.preWaveStarted = false;
    state.preWaveStartAt = 0;
    state.preWaveSpawned = new Set();
    state.waveBannerShown = !withPrep;
    state.spawned = new Set();
    state.betweenWaves = false;
    const wave = currentWave();
    if (!wave) return;
    if (withPrep) {
      els.message.textContent = `Подготовка: ${PREP_MS / 1000}`;
      els.message.classList.remove("hidden");
      clearTimeout(showMsg._t);
    } else {
      showMsg(wave.label, 2200);
    }
    updateUI();
  }

  function updatePrepBanner(ts) {
    if (!state.prepUntil) return;
    if (ts >= state.prepUntil) {
      state.prepUntil = 0;
      if (state.waveInLevel === 0 && state.preWaveSpawns.length) {
        state.preWaveStarted = true;
        state.preWaveStartAt = ts;
        showMsg("Враги на подходе...", 1800);
        return;
      }
      const wave = currentWave();
      if (!wave) return;
      showMsg(wave.label, 2200);
      return;
    }
    const sec = Math.max(1, Math.ceil((state.prepUntil - ts) / 1000));
    els.message.textContent = `Подготовка: ${sec}`;
    els.message.classList.remove("hidden");
    clearTimeout(showMsg._t);
  }

  function applyLocation(lvl) {
    const theme = lvl?.theme || "gate";
    if (els.field) els.field.dataset.theme = theme;
    const placeEl = document.getElementById("place-label");
    if (placeEl) placeEl.textContent = lvl?.place || "";
  }

  function countStandingTemples() {
    return state.mowers.filter((m) => m && !m.used).length;
  }

  // Fewer temples left → bigger recovery payout. Clean clear stays modest.
  function betweenWaveKaratalBonus() {
    const left = countStandingTemples();
    const lost = Math.max(0, ROWS - left);
    return 25 + lost * 15; // 5 left:25 … 0 left:100
  }

  function advanceAfterWaveClear() {
    const lvl = currentLevel();
    if (!lvl) {
      victory();
      return;
    }

    if (state.waveInLevel < lvl.waves.length - 1) {
      state.betweenWaves = true;
      const bonus = betweenWaveKaratalBonus();
      state.karatals += bonus;
      updateUI();
      const templesLeft = countStandingTemples();
      showMsg(
        `Волна ${state.waveInLevel + 1} отражена! +${bonus} ◎ (храмов: ${templesLeft})`,
        1800
      );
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
    els.overlay.classList.remove("overlay-defeat");
    els.overlay.classList.add("overlay-victory");
    setOverlayArt(["rama", "hanuman", "sugriva"]);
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

    // No sky karatals during prep — opening wallet should stay predictable.
    if (!state.prepUntil) {
      state.naturalKaratalTimer += dt;
      if (state.naturalKaratalTimer > 6500) {
        state.naturalKaratalTimer = 0;
        spawnKaratal(
          GUTTER() + 40 + Math.random() * (COLS * CELL_W() - 80),
          20 + Math.random() * (ROWS * CELL_H() - 40),
          25
        );
      }
    }

    updatePrepBanner(ts);

    // Sandbox is free placement — no scripted waves or win-by-clear.
    if (!state.sandboxMode && !state.betweenWaves && !state.won && !state.lost) {
      if (state.waveInLevel === 0 && state.preWaveStarted && !state.waveBannerShown) {
        const elapsedIntro = ts - state.preWaveStartAt;
        state.preWaveSpawns.forEach((spawn, i) => {
          if (!state.preWaveSpawned.has(i) && elapsedIntro >= spawn[0]) {
            state.preWaveSpawned.add(i);
            spawnEnemy(spawn[1], spawn[2]);
          }
        });
        if (
          state.preWaveSpawned.size >= state.preWaveSpawns.length &&
          state.enemies.length === 0
        ) {
          state.waveBannerShown = true;
          state.waveStart = ts + 300;
          const wave = currentWave();
          if (wave) showMsg(wave.label, 2200);
        }
      }

      const wave = currentWave();
      if (wave && state.waveBannerShown) {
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

      if (!e.isBoulder) useEnemyAbility(e, ts);

      const heroInFront = cells[e.row]
        ?.map((c) => c.hero)
        .filter(Boolean)
        .find((h) => !h.dead && Math.abs(h.x - e.x) < CELL_W() * 0.55 && h.x < e.x);

      if (heroInFront && !(e.dashing && ts < e.dashUntil)) {
        e.eating = heroInFront;
        e.el.classList.add("eating");
        if (ts - e.lastEat >= (e.eatRate || 500)) {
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
        if (e.isBoulder) {
          // Boulder smashes the house edge — remove it, don't auto-lose
          e.dead = true;
          e.el.remove();
          state.enemies = state.enemies.filter((x) => x !== e);
          continue;
        }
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
    if (state.preWaveStartAt && !state.waveBannerShown) state.preWaveStartAt += pausedFor;
    state.enemies.forEach((e) => {
      e.abilityReady = (e.abilityReady || 0) + pausedFor;
      if (e.ability2Ready) e.ability2Ready += pausedFor;
      if (e.rockReady) e.rockReady += pausedFor;
      if (e.spawnedAt) e.spawnedAt += pausedFor;
      if (e.slowUntil) e.slowUntil += pausedFor;
      if (e.etherealUntil) e.etherealUntil += pausedFor;
      if (e.dashUntil) e.dashUntil += pausedFor;
    });
    state.heroes.forEach((h) => {
      if (h.frozenUntil) h.frozenUntil += pausedFor;
      if (h.windupUntil) h.windupUntil += pausedFor;
    });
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
      .querySelectorAll(
        ".fx-breath, .fx-stomp, .fx-freeze, .fx-crush, .fx-sita-fire, .fx-arrow-hail, .fx-sand-puff"
      )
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
    els.saveScreen?.classList.add("hidden");
    els.title.classList.remove("hidden");
    els.overlay.classList.add("hidden");
    els.pauseMenu?.classList.add("hidden");
    els.message.classList.add("hidden");
    els.ending?.classList.add("hidden");
    refreshSaveUi();
  }

  function setOverlayArt(ids) {
    if (!els.overlayArt) return;
    els.overlayArt.innerHTML = ids.map((id) => spriteTag(id)).join("");
  }

  function defeat() {
    state.running = false;
    state.paused = false;
    state.dialogueOpen = false;
    state.lost = true;
    hideDialogue();
    els.app.classList.remove("app-paused");
    els.pauseMenu?.classList.add("hidden");
    els.ending?.classList.add("hidden");
    els.overlay.classList.remove("overlay-victory");
    els.overlay.classList.add("overlay-defeat");
    setOverlayArt(["spirit", "ravana", "rakshasa", "kumbha"]);
    els.overlayTitle.textContent = "Айодья пала…";
    els.overlayText.textContent =
      "Ракшасы прорвали оборону. Храмы горят, караталы умолкли. Равана торжествует — но дхарма ждёт новой попытки.";
    els.overlay.classList.remove("hidden");
  }

  function showVictoryOverlay() {
    els.overlay.classList.remove("overlay-defeat");
    els.overlay.classList.add("overlay-victory");
    setOverlayArt(["rama", "sita", "hanuman", "lakshmana", "sugriva"]);
    els.overlayTitle.textContent = "Победа дхармы!";
    els.overlayText.textContent =
      "Равана повержен! Герои Рамаяны отстояли Айодью и вернулись домой. Караталы звенят в честь победы.";
    els.overlay.classList.remove("hidden");
    showMsg("ॐ Победа!", 3000);
  }

  function playEndingCutscene(done) {
    const root = els.ending;
    const scene = els.endingScene;
    const caption = els.endingCaption;
    if (!root || !scene || !caption) {
      done();
      return;
    }

    root.classList.remove("hidden");
    scene.className = "ending-scene";
    scene.innerHTML = "";
    caption.textContent = "Последний удар дхармы…";

    const heroes = ["rama", "hanuman", "sita", "lakshmana", "sugriva", "jambavan"];
    heroes.forEach((id, i) => {
      const img = document.createElement("img");
      img.className = "ending-actor";
      img.src = S()[id] || "";
      img.style.left = `${18 + i * 48}px`;
      scene.appendChild(img);
    });

    const ravana = document.createElement("img");
    ravana.className = "ending-actor ravana";
    ravana.src = S()["ravanaRage"] || S()["ravana"] || "";
    ravana.style.left = "78%";
    scene.appendChild(ravana);

    const temple = document.createElement("img");
    temple.className = "ending-actor temple-goal";
    temple.src = S()["temple"] || "";
    scene.appendChild(temple);

    setTimeout(() => {
      ravana.classList.add("fallen");
      caption.textContent = "Равана пал! Герои победили!";
    }, 1600);

    setTimeout(() => {
      scene.classList.add("ayodhya");
      caption.textContent = "Возвращение в Айодью…";
      scene.querySelectorAll(".ending-actor:not(.ravana):not(.temple-goal)").forEach((el, i) => {
        el.style.left = `${42 + i * 36}%`;
      });
      ravana.style.opacity = "0";
    }, 3400);

    setTimeout(() => {
      caption.textContent = "Дома снова звенят караталы.";
    }, 5200);

    setTimeout(() => {
      root.classList.add("hidden");
      done();
    }, 7000);
  }

  function victory() {
    state.running = false;
    state.paused = false;
    state.dialogueOpen = false;
    state.won = true;
    hideDialogue();
    els.app.classList.remove("app-paused");
    els.pauseMenu?.classList.add("hidden");
    const isFinale =
      state.levelIndex >= state.levels.length - 1 ||
      currentLevel()?.id === 10;
    if (isFinale) {
      playEndingCutscene(showVictoryOverlay);
    } else {
      showVictoryOverlay();
    }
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
      selectedEnemy: null,
      shovelMode: false,
      paused: false,
      dialogueOpen: false,
      lost: false,
      won: false,
      enemiesSpawned: 0,
      enemiesKilled: 0,
      naturalKaratalTimer: 0,
      lastTs: 0,
      levels: buildLevels(state.sandboxMode ? "sandbox" : "campaign"),
      levelIndex,
      waveInLevel: 0,
      prepUntil: 0,
      tutorial: false,
      tutorialStep: 0,
      totalEnemiesPlanned: 0,
      _waitHero: null,
      _afterHeroDialogue: null,
      betweenWaves: false,
      preWaveSpawns: [],
      preWaveStarted: false,
      preWaveStartAt: 0,
      preWaveSpawned: new Set(),
      waveBannerShown: false,
    });
    const lvl = currentLevel();
    state.tutorial = !!lvl?.tutorial;
    applyLocation(lvl);
    // Same opening economy every level; later pressure is handled by waves, not start cash.
    state.karatals = state.sandboxMode ? 9999 : 100;
    state.preWaveSpawns = lvl?.preSpawns ? [...lvl.preSpawns] : [];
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
    state.sandboxMode = false;
    state.levels = buildLevels();
    els.title.classList.add("hidden");
    els.codex?.classList.add("hidden");
    els.app.classList.add("hidden");
    els.overlay.classList.add("hidden");
    els.pauseMenu?.classList.add("hidden");
    els.heroSelect?.classList.add("hidden");
    els.message?.classList.add("hidden");
    els.ending?.classList.add("hidden");
    refreshSandboxButton();
    renderLevelSelect();
    els.levelSelect?.classList.remove("hidden");
  }

  function openSandboxFromTitle() {
    if (!isCampaignComplete(loadProgress().maxCleared)) {
      alert("Песочница откроется после прохождения кампании.");
      return;
    }
    state.sandboxMode = true;
    state.pendingLevelIndex = 0;
    state.levels = buildLevels("sandbox");
    state.selectedTeam = Object.keys(HEROES);
    state.selected = null;
    state.selectedEnemy = null;
    els.title.classList.add("hidden");
    els.codex?.classList.add("hidden");
    els.levelSelect?.classList.add("hidden");
    els.heroSelect?.classList.add("hidden");
    beginMatch();
  }

  function startSandboxSession() {
    state.waveBannerShown = true;
    state.prepUntil = 0;
    state.betweenWaves = false;
    state.preWaveSpawns = [];
    state.preWaveStarted = false;
    state.waveStart = performance.now();
    state.karatals = 9999;
    state.selected = null;
    state.selectedEnemy = null;
    showMsg("Песочница: ставь героев и врагов на клетки. Лопата убирает и тех и других.", 3200);
    updateUI();
  }

  function refreshSandboxButton() {
    if (!els.sandboxBtn) return;
    const unlocked = isCampaignComplete(loadProgress().maxCleared);
    els.sandboxBtn.classList.toggle("dim", !unlocked);
    els.sandboxBtn.title = unlocked
      ? "Свободная расстановка героев и врагов"
      : "Доступно после прохождения кампании";
  }

  function hasUnseenNews() {
    try {
      return localStorage.getItem(NEWS_SEEN_KEY) !== GAME_VERSION;
    } catch (_) {
      return false;
    }
  }

  function refreshNewsDot() {
    const dot = document.getElementById("news-dot");
    if (dot) dot.classList.toggle("hidden", !hasUnseenNews());
  }

  function renderNews() {
    const list = document.getElementById("news-list");
    if (!list) return;
    list.innerHTML = NEWS.map((entry) => {
      const tag = entry.version === GAME_VERSION ? `<span class="news-tag">текущая</span>` : "";
      const items = entry.items.map((text) => `<li>${text}</li>`).join("");
      return `
        <section class="news-entry">
          <h3>v${entry.version} · ${entry.title} ${tag}</h3>
          <ul>${items}</ul>
        </section>`;
    }).join("");
  }

  function openNews() {
    renderNews();
    document.getElementById("news-screen")?.classList.remove("hidden");
    try {
      localStorage.setItem(NEWS_SEEN_KEY, GAME_VERSION);
    } catch (_) {}
    refreshNewsDot();
  }

  function closeNews() {
    document.getElementById("news-screen")?.classList.add("hidden");
  }

  function setSaveFeedback(text, ok = false) {
    if (!els.saveFeedback) return;
    els.saveFeedback.textContent = text || "";
    els.saveFeedback.classList.toggle("ok", !!ok && !!text);
  }

  function refreshSaveUi() {
    refreshNewsDot();
    const progress = loadProgress();
    state.progress = progress;
    if (els.saveBtnSub) els.saveBtnSub.textContent = progressLabel(progress.maxCleared);
    if (els.saveStatus) {
      els.saveStatus.textContent = `Сейчас: ${progressLabel(progress.maxCleared)}. Автосохранение в этом браузере включено.`;
    }
    if (els.saveCode && !els.saveCode.value.trim()) {
      els.saveCode.value = encodeProgress(progress);
    }
    refreshSandboxButton();
  }

  function openSaveScreen() {
    els.title.classList.add("hidden");
    els.codex?.classList.add("hidden");
    els.levelSelect?.classList.add("hidden");
    els.heroSelect?.classList.add("hidden");
    setSaveFeedback("");
    refreshSaveUi();
    if (els.saveCode) els.saveCode.value = encodeProgress(loadProgress());
    els.saveScreen?.classList.remove("hidden");
  }

  function closeSaveScreen() {
    els.saveScreen?.classList.add("hidden");
    els.title.classList.remove("hidden");
    refreshSaveUi();
  }

  async function exportProgressCode() {
    const code = encodeProgress(loadProgress());
    if (els.saveCode) els.saveCode.value = code;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(code);
        setSaveFeedback("Код скопирован. Сохрани его в заметках.", true);
      } else {
        els.saveCode?.select();
        setSaveFeedback("Код готов — скопируй его вручную (Ctrl+C).", true);
      }
    } catch (_) {
      els.saveCode?.select();
      setSaveFeedback("Код готов — скопируй его вручную (Ctrl+C).", true);
    }
  }

  function importProgressCode() {
    try {
      const next = decodeProgress(els.saveCode?.value || "");
      saveProgress(next);
      if (els.saveCode) els.saveCode.value = encodeProgress(next);
      refreshSaveUi();
      setSaveFeedback(`Прогресс загружен: ${progressLabel(next.maxCleared)}.`, true);
    } catch (_) {
      setSaveFeedback("Код неверный или поддельный. Нужен код, который выдала сама игра.");
    }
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
    state.sandboxMode = false;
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
    if (state.selectedTeam.length > MAX_TEAM) {
      state.selectedTeam = state.selectedTeam.slice(0, MAX_TEAM);
    }
    if (state.selectedTeam.length === 0) {
      state.selectedTeam = unlocked.slice(0, Math.min(2, MAX_TEAM));
    }
    if (els.heroPickWarning) els.heroPickWarning.textContent = "";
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
          if (state.selectedTeam.length >= MAX_TEAM) {
            if (els.heroPickWarning) {
              els.heroPickWarning.textContent = "Можно взять только 5 героев.";
              clearTimeout(renderHeroSelect._warnT);
              renderHeroSelect._warnT = setTimeout(() => {
                if (els.heroPickWarning) els.heroPickWarning.textContent = "";
              }, 1800);
            }
            return;
          }
          state.selectedTeam.push(h.id);
          if (els.heroPickWarning) els.heroPickWarning.textContent = "";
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
    resetGame(state.pendingLevelIndex);
    buildBank();
    state.running = true;
    requestAnimationFrame((ts) => {
      state.lastTs = ts;
      tick(ts);
    });
    if (state.tutorial) showDialogue(0);
    else if (state.sandboxMode) startSandboxSession();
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
      state.codexTab === "heroes"
        ? Object.values(HEROES)
        : Object.values(ENEMIES).filter((e) => !e.isBoulder);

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
      if (entry.damage) stats.push(`Урон в ближнем бою: ${entry.damage}`);
      stats.push(`Способность: ${entry.role}`);
      if (entry.id === "kumbha") {
        stats.push("Камень (раз в 10 с): толчок валуна (600 HP) или бросок в тыл — 50/50");
      }
      if (entry.id === "indrajit") {
        stats.push("Град стрел: 5 стрел, сковывание и 100 урона по случайным героям");
      }
      if (entry.id === "ravana") {
        stats.push("Через 40 с без смерти: Воины Раваны на каждый ряд");
        stats.push("При 30% HP: ярость, смена облика и песчаные клоны на его ряду");
      }
      if (entry.isSand) {
        stats.push("При смерти рассыпается в песок");
        stats.push("Огненное дыхание ослаблено на 50%");
      }
      if (entry.isBoulder) stats.push("Валун: 600 HP, крушит героев на пути");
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
    els.sandboxBtn?.addEventListener("click", (e) => {
      e.preventDefault();
      openSandboxFromTitle();
    });
    els.saveBtn?.addEventListener("click", (e) => {
      e.preventDefault();
      openSaveScreen();
    });
    document.getElementById("news-btn")?.addEventListener("click", (e) => {
      e.preventDefault();
      openNews();
    });
    document.getElementById("news-back")?.addEventListener("click", closeNews);
    document.getElementById("news-screen")?.addEventListener("click", (e) => {
      if (e.target.id === "news-screen") closeNews();
    });
    els.saveBack?.addEventListener("click", closeSaveScreen);
    els.saveExportBtn?.addEventListener("click", (e) => {
      e.preventDefault();
      exportProgressCode();
    });
    els.saveImportBtn?.addEventListener("click", (e) => {
      e.preventDefault();
      importProgressCode();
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
      refreshSaveUi();
    });
    els.heroBack?.addEventListener("click", () => {
      els.heroSelect?.classList.add("hidden");
      if (state.sandboxMode) {
        state.sandboxMode = false;
        els.title.classList.remove("hidden");
        refreshSaveUi();
      } else {
        openLevelSelect();
      }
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
      state.selectedEnemy = null;
      els.shovel.classList.toggle("active", state.shovelMode);
      updateUI();
    });
    refreshSandboxButton();
    refreshSaveUi();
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
      const newsScreen = document.getElementById("news-screen");
      if (newsScreen && !newsScreen.classList.contains("hidden")) {
        closeNews();
        return;
      }
      if (els.saveScreen && !els.saveScreen.classList.contains("hidden")) {
        closeSaveScreen();
        return;
      }
      if (els.heroSelect && !els.heroSelect.classList.contains("hidden")) {
        els.heroSelect.classList.add("hidden");
        if (state.sandboxMode) {
          state.sandboxMode = false;
          els.title.classList.remove("hidden");
          refreshSaveUi();
        } else {
          openLevelSelect();
        }
        return;
      }
      if (els.levelSelect && !els.levelSelect.classList.contains("hidden")) {
        els.levelSelect.classList.add("hidden");
        els.title.classList.remove("hidden");
        refreshSaveUi();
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
