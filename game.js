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

  function buildWaves() {
    return [
      {
        label: "Духи леса",
        spawns: [
          [8000, "spirit", 2],
          [16000, "spirit", 0],
          [22000, "spirit", 4],
          [30000, "spirit", 1],
          [36000, "spirit", 3],
        ],
      },
      {
        label: "Ракшасы",
        spawns: [
          [4000, "spirit", "random"],
          [9000, "rakshasa", 1],
          [14000, "spirit", 3],
          [18000, "rakshasa", 4],
          [24000, "spirit", 0],
          [28000, "rakshasa", 2],
          [34000, "asura", 2],
        ],
      },
      {
        label: "Быстрые асуры",
        spawns: [
          [3000, "asura", 0],
          [6000, "asura", 4],
          [10000, "rakshasa", 2],
          [14000, "spirit", 1],
          [16000, "asura", 3],
          [20000, "armored", 2],
          [25000, "rakshasa", 0],
          [28000, "asura", 1],
          [32000, "rakshasa", 4],
        ],
      },
      {
        label: "Воины Ланки",
        spawns: [
          [2000, "rakshasa", "random"],
          [5000, "armored", 1],
          [8000, "asura", 3],
          [11000, "rakshasa", 0],
          [14000, "armored", 4],
          [17000, "spirit", 2],
          [20000, "asura", 2],
          [23000, "armored", 2],
          [27000, "rakshasa", 1],
          [30000, "rakshasa", 3],
        ],
      },
      {
        label: "Кумбхакарна просыпается",
        spawns: [
          [3000, "rakshasa", 0],
          [5000, "rakshasa", 4],
          [8000, "kumbha", 2],
          [12000, "asura", 1],
          [14000, "asura", 3],
          [18000, "armored", 0],
          [20000, "armored", 4],
          [24000, "rakshasa", 2],
          [28000, "spirit", "random"],
          [30000, "spirit", "random"],
        ],
      },
      {
        label: "Стрелы Индраджита",
        spawns: [
          [2000, "indrajit", 1],
          [5000, "asura", 0],
          [7000, "asura", 2],
          [9000, "asura", 4],
          [12000, "armored", 3],
          [15000, "indrajit", 3],
          [18000, "rakshasa", 2],
          [21000, "asura", 1],
          [24000, "kumbha", 0],
          [27000, "armored", 4],
          [30000, "indrajit", 2],
        ],
      },
      {
        label: "Осада Айодьи",
        spawns: [
          [1500, "asura", 0],
          [2500, "asura", 1],
          [3500, "asura", 2],
          [4500, "asura", 3],
          [5500, "asura", 4],
          [9000, "armored", 1],
          [10000, "armored", 3],
          [13000, "indrajit", 0],
          [14000, "indrajit", 4],
          [17000, "kumbha", 2],
          [20000, "rakshasa", "random"],
          [22000, "rakshasa", "random"],
          [24000, "rakshasa", "random"],
          [27000, "armored", 2],
          [30000, "asura", 0],
          [31000, "asura", 4],
        ],
      },
      {
        label: "Равана!",
        spawns: [
          [2000, "armored", 0],
          [3000, "armored", 4],
          [5000, "indrajit", 1],
          [6000, "indrajit", 3],
          [8000, "asura", 2],
          [10000, "kumbha", 1],
          [11000, "kumbha", 3],
          [14000, "ravana", 2],
          [17000, "rakshasa", 0],
          [18000, "rakshasa", 4],
          [20000, "asura", 1],
          [21000, "asura", 3],
          [24000, "armored", 2],
          [27000, "indrajit", 0],
          [28000, "indrajit", 4],
          [32000, "asura", "random"],
          [33000, "asura", "random"],
          [34000, "asura", "random"],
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
    waveIndex: 0,
    waves: buildWaves(),
    waveStart: 0,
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
  };

  const els = {
    app: document.getElementById("app"),
    title: document.getElementById("title-screen"),
    bank: document.getElementById("seed-bank"),
    field: document.getElementById("battlefield"),
    karatalCount: document.getElementById("karatal-count"),
    waveNum: document.getElementById("wave-num"),
    waveTotal: document.getElementById("wave-total"),
    progress: document.getElementById("progress-fill"),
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

  function updateUI() {
    els.karatalCount.textContent = Math.floor(state.karatals);
    els.waveNum.textContent = Math.min(state.waveIndex + 1, state.waves.length);
    els.waveTotal.textContent = state.waves.length;
    const p = state.totalEnemiesPlanned
      ? (state.enemiesKilled / state.totalEnemiesPlanned) * 100
      : 0;
    els.progress.style.width = `${Math.min(100, p)}%`;

    document.querySelectorAll(".seed").forEach((el) => {
      const h = HEROES[el.dataset.id];
      const cooling = performance.now() < (el._cooldownUntil || 0);
      el.classList.toggle("disabled", state.karatals < h.cost || cooling || state.paused);
      el.classList.toggle("cooling", cooling);
      el.classList.toggle("selected", state.selected === h.id && !state.shovelMode);
    });
  }

  function buildBank() {
    els.bank.innerHTML = "";
    Object.values(HEROES).forEach((h) => {
      const el = document.createElement("div");
      el.className = "seed";
      el.dataset.id = h.id;
      el.title = h.desc || h.name;
      el.innerHTML = `
        ${spriteTag(h.sprite)}
        <span class="seed-name">${h.name}</span>
        <span class="seed-cost">◎ ${h.cost}</span>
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
    if (!state.running || state.paused) return;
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
    const k = { el, amount };
    const collect = () => {
      if (!state.karatalsOnField.includes(k) || state.paused) return;
      state.karatals += amount;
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

  function startWave(index) {
    state.waveIndex = index;
    state.waveStart = performance.now();
    state.spawned = new Set();
    state.betweenWaves = false;
    showMsg(state.waves[index].label, 2200);
    updateUI();
  }

  function countTotalEnemies() {
    return state.waves.reduce((n, w) => n + w.spawns.length, 0);
  }

  function tick(ts) {
    if (!state.running) return;
    requestAnimationFrame(tick);

    if (state.paused) {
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

    if (!state.betweenWaves && !state.won && !state.lost) {
      const wave = state.waves[state.waveIndex];
      if (wave) {
        const elapsed = ts - state.waveStart;
        wave.spawns.forEach((spawn, i) => {
          if (!state.spawned.has(i) && elapsed >= spawn[0]) {
            state.spawned.add(i);
            spawnEnemy(spawn[1], spawn[2]);
          }
        });

        if (state.spawned.size >= wave.spawns.length && state.enemies.length === 0) {
          if (state.waveIndex >= state.waves.length - 1) {
            victory();
            return;
          }
          state.betweenWaves = true;
          showMsg(`Волна ${state.waveIndex + 1} отражена!`, 1500);
          const next = state.waveIndex + 1;
          setTimeout(() => {
            if (state.running && !state.lost && !state.won) startWave(next);
          }, 2500);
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
          playAnim(hero, "flame", 500);
          setTimeout(() => {
            if (hero.dead) return;
            state.enemies.forEach((e) => {
              if (!e.dead && e.row === hero.row && Math.abs(e.x - hero.x) < CELL_W() * 1.5) {
                hurt(e, hero.damage, { ignoreArmor: true });
              }
            });
            hero.el.style.transition = "opacity 0.4s, transform 0.4s";
            hero.el.style.opacity = "0";
            hero.el.style.transform = "scale(1.6)";
            setTimeout(() => removeHero(hero), 400);
          }, 280);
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
    if (!state.running || state.paused || state.lost || state.won) return;
    state.paused = true;
    state.pauseStarted = performance.now();
    els.pauseMenu?.classList.remove("hidden");
    els.app.classList.add("app-paused");
    updateUI();
  }

  function resumeGame() {
    if (!state.paused) return;
    const pausedFor = performance.now() - (state.pauseStarted || performance.now());
    state.waveStart += pausedFor;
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
    els.field.querySelectorAll(".fx-breath, .fx-stomp, .fx-freeze, .fx-crush").forEach((n) => n.remove());
  }

  function goToMenu() {
    state.running = false;
    state.paused = false;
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
    });
    els.app.classList.add("hidden");
    els.app.classList.remove("app-paused");
    els.title.classList.remove("hidden");
    els.overlay.classList.add("hidden");
    els.pauseMenu?.classList.add("hidden");
    els.message.classList.add("hidden");
  }

  function defeat() {
    state.running = false;
    state.paused = false;
    state.lost = true;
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
    state.won = true;
    els.app.classList.remove("app-paused");
    els.pauseMenu?.classList.add("hidden");
    els.overlayTitle.textContent = "Победа дхармы!";
    els.overlayText.textContent =
      "Равана повержен! Герои Рамаяны отстояли Айодью. Караталы звенят в честь победы.";
    els.overlay.classList.remove("hidden");
    showMsg("ॐ Победа!", 3000);
  }

  function resetGame() {
    clearMatch();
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
      lost: false,
      won: false,
      enemiesSpawned: 0,
      enemiesKilled: 0,
      naturalKaratalTimer: 0,
      lastTs: 0,
      waves: buildWaves(),
      totalEnemiesPlanned: 0,
    });
    state.totalEnemiesPlanned = countTotalEnemies();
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

  function startGame() {
    els.title.classList.add("hidden");
    els.codex?.classList.add("hidden");
    els.app.classList.remove("hidden");
    els.overlay.classList.add("hidden");
    els.pauseMenu?.classList.add("hidden");
    resizeField();
    buildBank();
    resetGame();
    state.running = true;
    startWave(0);
    requestAnimationFrame((ts) => {
      state.lastTs = ts;
      tick(ts);
    });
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
      stats.push(`Здоровье: ${entry.hp}`);
      if (entry.damage) stats.push(`Урон: ${entry.damage}`);
      if (entry.produce) stats.push(`Даёт +${entry.produceAmount} караталов`);
      if (entry.slow) stats.push("Замедляет врагов");
      if (entry.pierce) stats.push(`Пробивает: ${entry.pierce}`);
      if (entry.wall) stats.push("Роль: живая стена");
      if (entry.fireOnce) stats.push("Одноразовый взрыв по ряду");
      if (entry.doubleShot) stats.push("Двойной выстрел");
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

  // Init
  els.shovel.innerHTML = spriteTag("shovel");
  populateTitle();
  els.waveTotal.textContent = state.waves.length;

  document.getElementById("start-btn")?.addEventListener("click", (e) => {
    e.preventDefault();
    startGame();
  });
  document.getElementById("restart-btn")?.addEventListener("click", (e) => {
    e.preventDefault();
    startGame();
  });
  els.overlayMenuBtn?.addEventListener("click", goToMenu);
  els.pauseBtn?.addEventListener("click", pauseGame);
  els.menuBtn?.addEventListener("click", pauseGame);
  els.resumeBtn?.addEventListener("click", resumeGame);
  els.pauseMenuBtn?.addEventListener("click", goToMenu);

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

  els.shovel.addEventListener("click", () => {
    if (!state.running || state.paused) return;
    state.shovelMode = !state.shovelMode;
    state.selected = null;
    els.shovel.classList.toggle("active", state.shovelMode);
    updateUI();
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (!els.codex?.classList.contains("hidden")) {
        closeCodex();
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
      els.shovel.classList.remove("active");
      updateUI();
      return;
    }

    if ((e.key === "p" || e.key === "P") && state.running && !state.lost && !state.won) {
      if (state.paused) resumeGame();
      else pauseGame();
      return;
    }

    if (!state.running || state.paused) return;
    const keys = ["1", "2", "3", "4", "5", "6", "7"];
    const ids = Object.keys(HEROES);
    const idx = keys.indexOf(e.key);
    if (idx >= 0 && ids[idx]) {
      state.shovelMode = false;
      els.shovel.classList.remove("active");
      state.selected = state.selected === ids[idx] ? null : ids[idx];
      updateUI();
    }
  });

  window.addEventListener("resize", () => {
    if (!els.app.classList.contains("hidden")) {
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
