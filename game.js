// =========================================================
// THE NIGHT SURVIVES — STAGE 2 CORE ENGINE & UI
// =========================================================
(() => {
  const D = window.TNS_DATA;
  const TILE = D.TILE, MAP_W = D.MAP_W, MAP_H = D.MAP_H;

  let state = null;
  let selectedDifficulty = 'normal';
  let ghost = null; // { type, tx, ty, valid, relocateId? }
  let isDraggingGhost = false;
  let lastRoadPos = null, lastRoadDir = [1, 0];
  let questMinimized = false;

  const cam = { x: MAP_W * TILE / 2, y: MAP_H * TILE * 0.65, zoom: 0.95, minZ: 0.42, maxZ: 2.0 };
  let isDragging = false, dragStart = { x: 0, y: 0 }, camStart = { x: 0, y: 0 }, movedDist = 0, pinchDist = 0;

  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  function resize() {
    const cap = (window.TNS_QUALITY && window.TNS_QUALITY.dprCap) || 2;
    const dpr = Math.min(window.devicePixelRatio || 1, cap);
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  // =========================================================
  // 1. SEMI-PROCEDURAL 56x38 MAP + 3 LOCKED ZONES
  // =========================================================
  function getSize(type) { return (D.FOOTPRINTS && D.FOOTPRINTS[type]) || [2, 2]; }
  function bCenter(b) {
    const [bw, bh] = getSize(b.type);
    return { x: (b.x + bw / 2) * TILE, y: (b.y + bh / 2) * TILE };
  }

  function generateMap() {
    const grid = [], zoneGrid = [];
    for (let y = 0; y < MAP_H; y++) {
      const row = [], zRow = [];
      for (let x = 0; x < MAP_W; x++) {
        let t = 'land', z = null;
        if (y <= 6) t = 'mountain';
        else if (y <= 18) { t = 'land'; z = 'north_cliff'; }
        else if (y <= 20) t = 'cliff';
        else if (y <= 30) t = 'forest';
        else if (y <= 60) t = 'land';
        else if (y <= 66) t = 'beach';
        else t = 'ocean';

        if (x >= 88 && x <= 106 && y >= 62 && y <= 70) {
          t = (y >= 69 || x >= 105) ? 'beach' : 'land';
          z = 'south_peninsula';
        }
        if (x >= 86 && x <= 87 && y >= 62 && y <= 70) t = 'ocean';

        row.push(t); zRow.push(z);
      }
      grid.push(row); zoneGrid.push(zRow);
    }

    // Randomized River separating East Bank (Zone A)
    let rx = 72 + Math.floor(Math.random() * 8);
    for (let y = 20; y <= 68; y++) {
      for (let w = 0; w < 3; w++) if (grid[y][rx + w]) grid[y][rx + w] = 'water';
      for (let x = rx + 3; x < MAP_W; x++) {
        if (y >= 21 && y <= 60 && !zoneGrid[y][x]) zoneGrid[y][x] = 'river_east';
      }
      if (Math.random() < 0.22) rx = Math.max(66, Math.min(82, rx + (Math.random() < 0.5 ? -1 : 1)));
    }

    // Randomized Lake on West side
    const lx = 14 + Math.floor(Math.random() * 14);
    const ly = 40 + Math.floor(Math.random() * 12);
    for (let dy = -3; dy <= 3; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        if (Math.abs(dx) + Math.abs(dy) <= 5 && grid[ly + dy]?.[lx + dx] === 'land') grid[ly + dy][lx + dx] = 'water';
      }
    }

    const bridges = [
      { zoneId: 'river_east', x: rx, y: 44 },
      { zoneId: 'north_cliff', x: 48, y: 19 },
      { zoneId: 'south_peninsula', x: 86, y: 64 }
    ];

    // Randomized Mine Clusters (3x3 mine patches)
    const placeMine = (x1, x2, y1, y2) => {
      for (let tries = 0; tries < 80; tries++) {
        const mx = x1 + Math.floor(Math.random() * (x2 - x1));
        const my = y1 + Math.floor(Math.random() * (y2 - y1));
        if (grid[my]?.[mx] === 'land' || grid[my]?.[mx] === 'forest') {
          for (let dy = 0; dy < 3; dy++) for (let dx = 0; dx < 3; dx++) {
            if (grid[my + dy]?.[mx + dx]) grid[my + dy][mx + dx] = 'mine';
          }
          return;
        }
      }
    };
    placeMine(12, 58, 30, 44);
    placeMine(24, 62, 34, 48);
    placeMine(84, 102, 30, 52);
    placeMine(20, 76, 9, 15);
    placeMine(20, 76, 9, 15);

    const props = [];
    let pid = 1;
    // Dense, lush multi-species forest (pine / oak / birch) — cannot build here!
    for (let y = 21; y <= 31; y++) {
      for (let x = 3; x < MAP_W - 3; x++) {
        if (grid[y][x] !== 'forest') continue;
        const r = Math.random();
        if (r < 0.62) {
          const vr = Math.random();
          const variant = vr < 0.52 ? 0 : (vr < 0.80 ? 1 : 2); // 0=pine, 1=oak, 2=birch
          const jx = (Math.random() - 0.5) * 0.48;
          const jy = (Math.random() - 0.5) * 0.42;
          props.push({ id: pid++, x: x + jx, y: y + jy, kind: 'tree', variant, amt: 100 });
        } else if (r < 0.69) {
          props.push({ id: pid++, x, y, kind: 'herb', amt: 100 });
        } else if (r < 0.75) {
          props.push({ id: pid++, x, y, kind: 'poison', amt: 100 });
        }
      }
    }
    // Scattered multi-species Trees & Mossy Rocks across open land so the wide map feels alive!
    for (let y = 32; y <= 59; y += 3) {
      for (let x = 5; x < MAP_W - 5; x += 3) {
        if (grid[y][x] !== 'land') continue;
        if (Math.hypot(x - 44, y - 58) < 7) continue; // Keep starting shore clear
        const r = Math.random();
        if (r < 0.16) {
          const vr = Math.random();
          const variant = vr < 0.45 ? 0 : (vr < 0.78 ? 1 : 2);
          props.push({ id: pid++, x, y, kind: 'tree', variant, amt: 100 });
        } else if (r < 0.23) {
          props.push({ id: pid++, x, y, kind: 'rock', amt: 100 });
        }
      }
    }
    return { grid, zoneGrid, bridges, props };
  }

  function createNewGame(diffId, slotNum) {
    const map = generateMap();
    const startX = 44, startY = 58;
    const inv = {};
    Object.keys(D.RESOURCES).forEach(k => inv[k] = 0);
    inv.wood = 0; inv.food = 0;

    const villagers = [
      makeVillager(1, 'Bima', 'M', startX - 2, startY, { str: 5, agi: 3, int: 2 }),
      makeVillager(2, 'Raka', 'M', startX + 2, startY, { str: 4, agi: 5, int: 2 }),
      makeVillager(3, 'Sari', 'F', startX - 2, startY + 2, { str: 2, agi: 4, int: 5 }),
      makeVillager(4, 'Laras', 'F', startX + 2, startY + 2, { str: 3, agi: 4, int: 4 })
    ];

    state = {
      slot: slotNum, difficulty: diffId, day: 1, timeInDay: 0, speed: 1,
      villageName: 'Kamp Penyintas', namedAfterTutorial: false,
      villageLv: 1, villageXp: 0,
      monstersKilled: 0, bossesKilled: 0,
      coins: 0, inv, eqStock: {}, map,
      unlockedZones: { river_east: false, north_cliff: false, south_peninsula: false },
      buildings: [],
      villagers, animals: [], carcasses: [], monsters: [], projectiles: [],
      pendingRecruit: null,
      nextId: 10, callToArms: false, bossDefeated100: false, nightSpawned: false,
      savedAt: new Date().toLocaleString('id-ID'), gameOver: false
    };
    spawnDayAnimals();

    cam.x = (startX + 1) * TILE;
    cam.y = (startY - 2) * TILE;
    cam.zoom = 1.0;

    saveToSlot(slotNum, true);
    startPlayUI();
    updateQuestBox();
    showToast('Hari 1 dimulai! Klik 🏗️ Bangun lalu taruh Blueprint Api Ungun — warga akan otomatis mencari kayu & membangunnya!');
  }

  function makeVillager(id, name, gender, tx, ty, stats) {
    return {
      id, name, gender,
      x: (tx + 0.5) * TILE, y: (ty + 0.5) * TILE,
      hp: 100, maxHp: 100, energy: 100, hunger: 100,
      lv: 1, xp: 0, statPts: 0, str: stats.str, agi: stats.agi, int: stats.int,
      jobBuildingId: null, homeBuildingId: null, equip: { main: null, armor: null, util: null },
      state: 'idle', forceDefend: false, poisoned: 0, carrying: null,
      targetX: (tx + 0.5) * TILE, targetY: (ty + 0.5) * TILE,
      workTimer: 0, atkCd: 0, dead: false
    };
  }

  // =========================================================
  // 2. SAVE / LOAD (5 SLOTS)
  // =========================================================
  function slotKey(n) { return `tns2_save_slot_${n}`; }
  function getSlotMeta(n) {
    try {
      const raw = localStorage.getItem(slotKey(n));
      if (!raw) return null;
      const d = JSON.parse(raw);
      return { day: d.day, difficulty: d.difficulty, villageName: d.villageName || 'Desa', pop: d.villagers.filter(v => !v.dead).length, savedAt: d.savedAt };
    } catch { return null; }
  }
  function saveToSlot(n, silent = false) {
    if (!state) return;
    state.slot = n;
    state.savedAt = new Date().toLocaleString('id-ID');
    try {
      localStorage.setItem(slotKey(n), JSON.stringify(state));
      if (!silent) showToast(`Tersimpan di Slot ${n} (Hari ${state.day})`);
    } catch { showToast('Gagal menyimpan.'); }
  }
  function loadFromSlot(n) {
    try {
      const raw = localStorage.getItem(slotKey(n));
      if (!raw) return;
      state = JSON.parse(raw);
      const bf = state.buildings.find(b => b.type === 'bonfire');
      if (bf) { cam.x = (bf.x + 0.5) * TILE; cam.y = (bf.y + 0.5) * TILE; }
      startPlayUI();
      updateQuestBox();
      showToast(`Memuat Slot ${n} — Hari ${state.day}`);
    } catch { showToast('Data save rusak.'); }
  }

  // =========================================================
  // 3. HELPERS (PREREQS, STORAGE, COSTS, TERRAIN)
  // =========================================================
  function hasBuilt(type) { return state.buildings.some(b => b.built && b.type === type); }
  function isBuildingUnlocked(type) {
    const def = D.BUILDINGS[type];
    if (!def) return false;
    const reqs = def.req || [];
    if (!reqs.every(r => hasBuilt(r))) return false;
    return (state.villageLv || 1) >= (def.reqVillageLv || 1);
  }
  function getStorageCap() {
    let cap = 35; // Bare hands
    state.buildings.forEach(b => {
      if (!b.built) return;
      if (b.type === 'tent') cap += 40 + b.lv * 25;
      if (b.type === 'woodcutter') cap += b.lv * 25;
      if (b.type === 'warehouse') cap += b.lv * 150;
    });
    return cap;
  }
  function getStorageUsed() { return Object.values(state.inv).reduce((a, b) => a + Math.floor(b), 0); }
  function addResource(k, amt) {
    if (amt <= 0) return;
    const space = Math.max(0, getStorageCap() - getStorageUsed());
    const add = Math.min(space, amt);
    if (add > 0) state.inv[k] = (state.inv[k] || 0) + add;
  }
  function getPopCap() {
    let cap = 3; // Base camp emergency space so Day 2 5th survivor fits with Tent Lv 1 (+2 = 5)
    state.buildings.forEach(b => {
      if (!b.built) return;
      if (b.type === 'tent') cap += 1 + b.lv;  // 2 / 3 / 4
      else if (b.type === 'hut') cap += b.lv * 2; // 2 / 4 / 6 / 8 / 10
    });
    return cap;
  }
  function getCostForLevel(type, targetLv) {
    const def = D.BUILDINGS[type];
    const mult = Math.pow(1.55, targetLv - 1);
    const out = {};
    for (const [k, v] of Object.entries(def.baseCost)) out[k] = Math.ceil(v * mult);
    if (targetLv >= 2 && !out.stone && type !== 'road' && type !== 'tent' && type !== 'woodcutter' && type !== 'hunter' && type !== 'fishing_dock' && type !== 'farm' && type !== 'bonfire' && type !== 'wall') {
      out.stone = Math.ceil(5 * (targetLv - 1));
    }
    if (targetLv >= 3 && !out.plank && type !== 'sawmill' && type !== 'road' && type !== 'tent') out.plank = Math.ceil(6 * (targetLv - 1));
    if (targetLv >= 4 && (type === 'hut' || type === 'wall' || type === 'watchtower' || type === 'warehouse' || type === 'barracks' || type === 'infirmary')) out.brick = Math.ceil(6 * (targetLv - 2));
    if (targetLv >= 5 && !out.iron && type !== 'road') out.iron = Math.ceil(4 * (targetLv - 3));
    if (targetLv >= 6 && (type === 'wall' || type === 'watchtower' || type === 'bonfire')) out.steel = Math.ceil(3 * (targetLv - 4));
    return out;
  }
  function canAfford(cost, coinCost = 0) {
    if (state.coins < coinCost) return false;
    for (const [k, v] of Object.entries(cost || {})) if ((state.inv[k] || 0) < v) return false;
    return true;
  }
  function payCost(cost, coinCost = 0) {
    state.coins -= coinCost;
    for (const [k, v] of Object.entries(cost || {})) state.inv[k] -= v;
  }
  function isNearWater(tx, ty) {
    return [[1,0],[-1,0],[0,1],[0,-1]].some(([dx, dy]) => {
      const t = state.map.grid[ty + dy]?.[tx + dx];
      return t === 'water' || t === 'ocean';
    });
  }
  function canPlaceBuilding(type, tx, ty, ignoreId = null) {
    const [gw, gh] = getSize(type);
    if (tx < 1 || ty < 1 || tx + gw >= MAP_W - 1 || ty + gh >= MAP_H - 1) return false;
    const def = D.BUILDINGS[type];
    let hasWaterEdge = false;
    for (let dy = 0; dy < gh; dy++) {
      for (let dx = 0; dx < gw; dx++) {
        const cx = tx + dx, cy = ty + dy;
        const zone = state.map.zoneGrid[cy][cx];
        if (zone && !state.unlockedZones[zone]) return false;
        const tile = state.map.grid[cy][cx];
        if (def.terrain.includes('water_edge')) {
          if (tile !== 'land' && tile !== 'beach') return false;
          if (isNearWater(cx, cy)) hasWaterEdge = true;
        } else if (!def.terrain.includes(tile)) {
          return false;
        }
        // Check overlap with any existing multi-tile building
        const overlap = state.buildings.some(b => {
          if (b.id === ignoreId) return false;
          const [bw, bh] = getSize(b.type);
          return cx >= b.x && cx < b.x + bw && cy >= b.y && cy < b.y + bh;
        });
        if (overlap) return false;
      }
    }
    if (def.terrain.includes('water_edge') && !hasWaterEdge) return false;
    return true;
  }
  function getRoadSpeedMult(x, y) {
    const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
    const rd = state.buildings.find(b => b.built && b.type === 'road' && b.x === tx && b.y === ty);
    return rd ? 1 + ([0, 0.15, 0.30, 0.45, 0.65, 0.85][rd.lv] || 0.85) : 1;
  }

  // Complete set of 23 crisp custom vector SVG material icons (zero emoji stickers!)
  const RES_SVG = {
    wood: '<svg width="16" height="16" viewBox="0 0 16 16" style="vertical-align:-3px;"><rect x="1.5" y="5" width="12.5" height="6" rx="2.5" fill="#8b5e34" stroke="#472d16" stroke-width="1"/><ellipse cx="12.8" cy="8" rx="1.9" ry="2.8" fill="#d4a673" stroke="#472d16" stroke-width="0.9"/><line x1="3.5" y1="6.8" x2="9.5" y2="6.8" stroke="#6f4724" stroke-width="0.8"/></svg>',
    plank: '<svg width="16" height="16" viewBox="0 0 16 16" style="vertical-align:-3px;"><rect x="1" y="3" width="13" height="4.5" rx="1" fill="#c4955e" stroke="#5c3c20" stroke-width="1"/><line x1="3" y1="5.2" x2="11" y2="5.2" stroke="#8b5e34" stroke-width="0.7"/><rect x="2" y="8.4" width="13" height="4.5" rx="1" fill="#a87846" stroke="#5c3c20" stroke-width="1"/><line x1="4" y1="10.6" x2="12" y2="10.6" stroke="#6f4724" stroke-width="0.7"/></svg>',
    stone: '<svg width="16" height="16" viewBox="0 0 16 16" style="vertical-align:-3px;"><path d="M2 10.5L3.5 4.5L9 2.5L14 6.5L12.5 12.5L5 13Z" fill="#94a3b8" stroke="#475569" stroke-width="1"/><path d="M4.5 5.5L8.5 4.2L11 6.8" fill="none" stroke="#cbd5e1" stroke-width="1"/></svg>',
    clay: '<svg width="16" height="16" viewBox="0 0 16 16" style="vertical-align:-3px;"><ellipse cx="8" cy="8.5" rx="6" ry="4.5" fill="#a1623f" stroke="#5c341f" stroke-width="1"/><path d="M4.5 7Q7.5 5.5 11 7" fill="none" stroke="#c8835b" stroke-width="1"/></svg>',
    brick: '<svg width="16" height="16" viewBox="0 0 16 16" style="vertical-align:-3px;"><rect x="1.5" y="4.5" width="13" height="7" rx="1" fill="#b4533c" stroke="#5c261a" stroke-width="1"/><line x1="2.5" y1="6.3" x2="13.5" y2="6.3" stroke="#d97757" stroke-width="1.2"/></svg>',
    iron_ore: '<svg width="16" height="16" viewBox="0 0 16 16" style="vertical-align:-3px;"><path d="M2 11L4 3.5L11 3L14 10L8.5 13.5Z" fill="#64748b" stroke="#334155" stroke-width="1"/><circle cx="6.2" cy="6.8" r="1.7" fill="#d98a36"/><circle cx="10" cy="9.2" r="1.5" fill="#f59e0b"/></svg>',
    iron: '<svg width="16" height="16" viewBox="0 0 16 16" style="vertical-align:-3px;"><path d="M3 5L13 5L14.5 11.5L1.5 11.5Z" fill="#94a3b8" stroke="#334155" stroke-width="1"/><rect x="4" y="6.2" width="8" height="1.8" fill="#e2e8f0"/></svg>',
    steel: '<svg width="16" height="16" viewBox="0 0 16 16" style="vertical-align:-3px;"><path d="M3 5L13 5L14.5 11.5L1.5 11.5Z" fill="#475569" stroke="#1e293b" stroke-width="1"/><rect x="4" y="6.2" width="8" height="1.9" fill="#93c5fd"/></svg>',
    meteor: '<svg width="16" height="16" viewBox="0 0 16 16" style="vertical-align:-3px;"><path d="M8 1.5L13.5 5.5L11.5 13L4 12.8L2.5 5.5Z" fill="#3b0764" stroke="#a855f7" stroke-width="1"/><circle cx="8" cy="7.8" r="2.1" fill="#f97316"/><circle cx="8" cy="7.8" r="1" fill="#fde047"/></svg>',
    raw_meat: '<svg width="16" height="16" viewBox="0 0 16 16" style="vertical-align:-3px;"><ellipse cx="8" cy="8.2" rx="6.2" ry="4.4" transform="rotate(-12 8 8.2)" fill="#dc2626" stroke="#7f1d1d" stroke-width="1"/><circle cx="11.2" cy="7.2" r="1.5" fill="#fef2f2"/><path d="M4 8.5Q6.5 6.8 8.8 8.6" fill="none" stroke="#fca5a5" stroke-width="1"/></svg>',
    raw_fish: '<svg width="16" height="16" viewBox="0 0 16 16" style="vertical-align:-3px;"><path d="M1.5 8Q5.5 3.5 11 8Q5.5 12.5 1.5 8Z" fill="#38bdf8" stroke="#0369a1" stroke-width="1"/><path d="M10.8 8L14.5 4.8L14.5 11.2Z" fill="#0ea5e9" stroke="#0369a1" stroke-width="0.9"/><circle cx="4.5" cy="7.3" r="0.8" fill="#0f172a"/></svg>',
    wheat: '<svg width="16" height="16" viewBox="0 0 16 16" style="vertical-align:-3px;"><line x1="6" y1="14" x2="10" y2="2" stroke="#ca8a04" stroke-width="1.3"/><ellipse cx="6.5" cy="7.5" rx="2.1" ry="1.1" transform="rotate(-35 6.5 7.5)" fill="#facc15"/><ellipse cx="10.2" cy="5.8" rx="2.1" ry="1.1" transform="rotate(35 10.2 5.8)" fill="#facc15"/><ellipse cx="8" cy="4.2" rx="1.9" ry="1" transform="rotate(-35 8 4.2)" fill="#fde047"/></svg>',
    flour: '<svg width="16" height="16" viewBox="0 0 16 16" style="vertical-align:-3px;"><path d="M4.5 5L11.5 5L12.8 13.5L3.2 13.5Z" fill="#f5f0e1" stroke="#a89f8d" stroke-width="1"/><path d="M5.5 5L4.5 2.5L11.5 2.5L10.5 5Z" fill="#e7e0cc" stroke="#a89f8d" stroke-width="0.9"/><line x1="4.8" y1="5.2" x2="11.2" y2="5.2" stroke="#92400e" stroke-width="1.2"/></svg>',
    food: '<svg width="16" height="16" viewBox="0 0 16 16" style="vertical-align:-3px;"><path d="M2 7.5H14A6 6 0 0 1 2 7.5Z" fill="#78350f" stroke="#451a03" stroke-width="1"/><rect x="2.5" y="6.2" width="11" height="2" rx="1" fill="#f59e0b"/><path d="M5.5 4.2Q6 2.5 5.5 1.8M8 4.2Q8.5 2.5 8 1.8M10.5 4.2Q11 2.5 10.5 1.8" fill="none" stroke="#e2e8f0" stroke-width="0.9"/></svg>',
    leather_raw: '<svg width="16" height="16" viewBox="0 0 16 16" style="vertical-align:-3px;"><path d="M3 2L8 3.2L13 2L14 7.5L12.5 14L8 12.8L3.5 14L2 7.5Z" fill="#c29464" stroke="#5c3c20" stroke-width="1"/><path d="M5 6.5Q8 8 11 6.5" fill="none" stroke="#8a5e34" stroke-width="0.9"/></svg>',
    leather: '<svg width="16" height="16" viewBox="0 0 16 16" style="vertical-align:-3px;"><rect x="2" y="3.5" width="12" height="9" rx="2" fill="#7c4524" stroke="#3b1e0d" stroke-width="1"/><rect x="3.5" y="5" width="9" height="3.2" rx="1" fill="#9a5830"/></svg>',
    wool: '<svg width="16" height="16" viewBox="0 0 16 16" style="vertical-align:-3px;"><circle cx="5.2" cy="9.2" r="3.4" fill="#f5f2eb" stroke="#94a3b8" stroke-width="0.8"/><circle cx="10.8" cy="9.2" r="3.4" fill="#f5f2eb" stroke="#94a3b8" stroke-width="0.8"/><circle cx="8" cy="6.2" r="3.8" fill="#ffffff" stroke="#94a3b8" stroke-width="0.8"/></svg>',
    cloth: '<svg width="16" height="16" viewBox="0 0 16 16" style="vertical-align:-3px;"><rect x="2" y="4" width="12" height="8" rx="2" fill="#64748b" stroke="#334155" stroke-width="1"/><rect x="3" y="6.2" width="10" height="3.6" fill="#e2e8f0"/><line x1="6.5" y1="4" x2="6.5" y2="12" stroke="#475569" stroke-width="0.8"/></svg>',
    bone: '<svg width="16" height="16" viewBox="0 0 16 16" style="vertical-align:-3px;"><rect x="4" y="6.3" width="8" height="3.4" fill="#f8fafc" stroke="#94a3b8" stroke-width="0.6"/><circle cx="3.8" cy="6.2" r="1.9" fill="#f8fafc" stroke="#94a3b8" stroke-width="0.7"/><circle cx="3.8" cy="9.8" r="1.9" fill="#f8fafc" stroke="#94a3b8" stroke-width="0.7"/><circle cx="12.2" cy="6.2" r="1.9" fill="#f8fafc" stroke="#94a3b8" stroke-width="0.7"/><circle cx="12.2" cy="9.8" r="1.9" fill="#f8fafc" stroke="#94a3b8" stroke-width="0.7"/></svg>',
    herb: '<svg width="16" height="16" viewBox="0 0 16 16" style="vertical-align:-3px;"><path d="M8 13.5Q4 9.5 3 4Q8 4 8 8.5Z" fill="#22c55e" stroke="#14532d" stroke-width="0.9"/><path d="M8 13.5Q12 9.5 13 4Q8 4 8 8.5Z" fill="#16a34a" stroke="#14532d" stroke-width="0.9"/></svg>',
    poison_plant: '<svg width="16" height="16" viewBox="0 0 16 16" style="vertical-align:-3px;"><path d="M8 13.5V7" stroke="#581c87" stroke-width="1.3"/><circle cx="8" cy="6" r="4.3" fill="#9333ea" stroke="#3b0764" stroke-width="1"/><circle cx="6.5" cy="4.8" r="1.1" fill="#f0abfc"/><circle cx="9.6" cy="6.6" r="0.9" fill="#f0abfc"/></svg>',
    medicine: '<svg width="16" height="16" viewBox="0 0 16 16" style="vertical-align:-3px;"><rect x="6" y="2" width="4" height="3.2" rx="0.8" fill="#cbd5e1" stroke="#334155" stroke-width="0.8"/><path d="M5.5 5H10.5L12.5 13Q8 14.5 3.5 13Z" fill="#4ade80" stroke="#14532d" stroke-width="1"/><line x1="6.5" y1="9.2" x2="9.5" y2="9.2" stroke="#ffffff" stroke-width="1.2"/><line x1="8" y1="7.7" x2="8" y2="10.7" stroke="#ffffff" stroke-width="1.2"/></svg>',
    poison_vial: '<svg width="16" height="16" viewBox="0 0 16 16" style="vertical-align:-3px;"><rect x="6" y="2" width="4" height="3.2" rx="0.8" fill="#d8b4fe" stroke="#3b0764" stroke-width="0.8"/><path d="M5.5 5H10.5L12.5 13Q8 14.5 3.5 13Z" fill="#a855f7" stroke="#3b0764" stroke-width="1"/><circle cx="7.2" cy="9.5" r="1" fill="#f0abfc"/><circle cx="9.2" cy="11.2" r="0.7" fill="#f0abfc"/></svg>'
  };
  function resIco(k) { return RES_SVG[k] || (D.RESOURCES[k]?.ico || ''); }

  function gainVillageXp(amt) {
    if (!state) return;
    if ((state.villageLv || 1) >= 15) return;
    state.villageXp = (state.villageXp || 0) + amt;
    const vlv = state.villageLv || 1;
    const need = (D.VILLAGE_LEVEL_EXP && D.VILLAGE_LEVEL_EXP[Math.min(D.VILLAGE_LEVEL_EXP.length - 1, vlv)]) || (vlv * 100);
    if (state.villageXp >= need) {
      state.villageXp -= need;
      state.villageLv = vlv + 1;
      if (window.TNS_AUDIO) window.TNS_AUDIO.play('levelUp');
      showToast(`⭐ LEVEL DESA NAIK KE LV ${state.villageLv}! Kuota bangunan bertambah!`);
    }
  }
  function getEffectiveMaxCount(type) {
    return D.getBuildingLimit(type, state?.villageLv || 1, !!state?.bossDefeated100);
  }

  // =========================================================
  // 4. ADAPTIVE BALANCING & SILENT AI DIRECTOR
  // =========================================================
  function getVillageCombatPower() {
    let vcp = 0;
    state.villagers.filter(v => !v.dead).forEach(v => {
      const wep = v.equip.main && D.ITEMS[v.equip.main]?.kind === 'weapon' ? D.ITEMS[v.equip.main].dmg : 4;
      const arm = v.equip.armor && D.ITEMS[v.equip.armor] ? D.ITEMS[v.equip.armor].hp * 0.1 : 0;
      vcp += 10 + v.str * 1.5 + wep + arm;
    });
    state.buildings.filter(b => b.built && b.type === 'watchtower').forEach(b => { vcp += 20 + b.lv * 8; });
    return Math.max(30, vcp);
  }
  function isVillageStruggling() {
    const alive = state.villagers.filter(v => !v.dead).length;
    const expected = 55 + state.day * 8;
    return alive <= 3 || getVillageCombatPower() < expected * 0.72 || state.inv.food < 3;
  }

  function isNight() { return state.timeInDay >= D.DAY_SECONDS * D.DAY_RATIO; }

  function spawnDayAnimals() {
    const targetCount = isVillageStruggling() ? 9 : 6;
    const specs = [
      { kind: 'chicken', hp: 14, spd: 20, dmg: 0, drops: { raw_meat: 1 } },
      { kind: 'rabbit',  hp: 20, spd: 25, dmg: 0, drops: { raw_meat: 2, leather_raw: 1 } },
      { kind: 'sheep',   hp: 34, spd: 19, dmg: 2, drops: { raw_meat: 3, leather_raw: 2, wool: 2 } },
      { kind: 'deer',    hp: 45, spd: 22, dmg: 3, drops: { raw_meat: 4, leather_raw: 3, bone: 1 } },
      { kind: 'buffalo', hp: 85, spd: 17, dmg: 6, drops: { raw_meat: 8, leather_raw: 5, bone: 3 } }
    ];
    let guard = 0;
    while (state.animals.length < targetCount && guard < 40) {
      guard++;
      const tx = 10 + Math.floor(Math.random() * 54);
      const ty = 28 + Math.floor(Math.random() * 28);
      if (state.map.grid[ty]?.[tx] !== 'land') continue;
      // Gently prefer spawning away from buildings (still allowed if map is crowded)
      const nearBld = state.buildings.some(b => Math.hypot((b.x + 1) - tx, (b.y + 1) - ty) < 8);
      if (nearBld && guard < 26) continue;
      const r = Math.random();
      const sp = r < 0.22 ? specs[0] : (r < 0.44 ? specs[1] : (r < 0.66 ? specs[2] : (r < 0.88 ? specs[3] : specs[4])));
      state.animals.push({
        id: state.nextId++, kind: sp.kind,
        x: (tx + 0.5) * TILE, y: (ty + 0.5) * TILE,
        hp: sp.hp, maxHp: sp.hp, spd: sp.spd, dmg: sp.dmg,
        tx: (tx + 0.5) * TILE, ty: (ty + 0.5) * TILE,
        grazeTimer: 0, atkCd: 0, facing: Math.random() < 0.5 ? 1 : -1,
        drops: { ...sp.drops }
      });
    }
  }

  function update(dt) {
    if (!state || state.speed === 0 || state.tutorialPaused || state.gameOver) return;
    const simDt = dt * state.speed;
    const prevNight = isNight();
    state.timeInDay += simDt;

    if (state.timeInDay >= D.DAY_SECONDS) {
      state.timeInDay -= D.DAY_SECONDS;
      state.day += 1;
      state.nightSpawned = false;
      onNewDay();
    }
    if (!prevNight && isNight() && !state.nightSpawned) {
      state.nightSpawned = true;
      spawnNightWave();
      state.hadMonstersInWave = state.monsters.length > 0;
      if (window.TNS_AUDIO) {
        const isBossNight = !!D.BOSSES[state.day];
        window.TNS_AUDIO.setMode(isBossNight ? 'boss' : 'night');
        window.TNS_AUDIO.play(isBossNight ? 'boss' : 'nightStart');
      }
      updateQuestBox();
    }
    if (prevNight && !isNight() && window.TNS_AUDIO) {
      window.TNS_AUDIO.setMode('day');
    }
    if (!isNight() && state.monsters.length > 0) {
      // Regular monsters retreat/burn in sunlight; BOSSES stay until defeated!
      state.monsters.forEach(m => { if (!m.isBoss) m.hp -= 45 * simDt; });
      state.monsters = state.monsters.filter(m => m.hp > 0);
    }
    if (state.monsters.length > 0) {
      state.hadMonstersInWave = true;
    } else if (state.hadMonstersInWave) {
      state.hadMonstersInWave = false;
      state.cheerTimer = 3.2; // Villagers cheer & raise weapons after victory!
      if (window.TNS_AUDIO) window.TNS_AUDIO.play('cheer');
      if (state.callToArms) {
        state.callToArms = false;
        showToast('🛡️ Semua musuh dikalahkan! Mode Siaga otomatis nonaktif.');
      }
      if (state.rallyPoint) state.rallyPoint = null;
      updateHUD();
    }
    if (state.cheerTimer > 0) state.cheerTimer = Math.max(0, state.cheerTimer - simDt);

    // Thunderstorm lightning & distant thunder rumble
    if (state.lightningFlash > 0) state.lightningFlash = Math.max(0, state.lightningFlash - simDt * 2.8);
    if (state.weather === 'storm' && Math.random() < simDt * 0.08) {
      state.lightningFlash = 1;
      if (window.TNS_AUDIO) window.TNS_AUDIO.play('thunder');
    }

    // Tick monster hit flashes & floating combat/reward texts
    state.monsters.forEach(m => { if (m.hitFlash > 0) m.hitFlash = Math.max(0, m.hitFlash - simDt * 5); });
    if (state.floatingTexts && state.floatingTexts.length) {
      for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
        const ft = state.floatingTexts[i];
        ft.y -= 26 * simDt;
        ft.life -= simDt;
        if (ft.life <= 0) state.floatingTexts.splice(i, 1);
      }
    }

    // Building upgrades are now strictly worker-driven (haul upNeeded -> hammer upgradeProg)!
    // Safety migration for old saves that started upgrading before v2.5:
    state.buildings.forEach(b => {
      if (b.upgrading && !b.upNeeded) { b.upNeeded = {}; b.upDelivered = {}; }
    });

    // Tick Craft Queue (not instant!)
    if (state.craftQueue && state.craftQueue.length > 0) {
      const cur = state.craftQueue[0];
      cur.prog += simDt / cur.time;
      if (cur.prog >= 1) {
        state.eqStock[cur.itemKey] = (state.eqStock[cur.itemKey] || 0) + 1;
        if (window.TNS_AUDIO) window.TNS_AUDIO.play('coin');
        showToast(`⚒️ Selesai membuat ${D.ITEMS[cur.itemKey].name}!`);
        state.craftQueue.shift();
      }
    }

    updatePendingRecruit(simDt);
    updateAnimals(simDt);
    updateVillagers(simDt);
    updateMonsters(simDt);
    updateProjectiles(simDt);
    updateHUD();
    updateQuestBox();
  }

  function updatePendingRecruit(dt) {
    const r = state.pendingRecruit;
    if (!r) return;
    const bf = state.buildings.find(b => b.type === 'bonfire') || { x: 44, y: 58 };
    const targetX = (bf.x + 2.4) * TILE;
    const targetY = (bf.y + 1.8) * TILE;
    // Migrate old save pendingRecruit missing world coords
    if (typeof r.x !== 'number' || typeof r.y !== 'number') {
      r.x = targetX; r.y = targetY; r.arrived = true;
    }
    const d = dist(r.x, r.y, targetX, targetY);
    if (d > 6) {
      r.arrived = false;
      const spd = 34;
      const ang = Math.atan2(targetY - r.y, targetX - r.x);
      const dx = Math.cos(ang), dy = Math.sin(ang);
      r.x += dx * Math.min(d, spd * dt);
      r.y += dy * Math.min(d, spd * dt);
      if (Math.abs(dx) > 0.15) r.facingX = dx >= 0 ? 1 : -1;
      r.facingY = dy;
    } else if (!r.arrived) {
      r.arrived = true;
      r.facingX = -1; r.facingY = 0.5;
      if (!r.prompted) {
        r.prompted = true;
        showToast(`🏃 ${r.name} menunggu di dekat Api Unggun! Ketuk tanda ? untuk menerima/menolak.`);
        if (window.TNS_AUDIO) window.TNS_AUDIO.play('click');
      }
    }
  }

  function getBuildTime(type, lv = 1) {
    let base = 26;
    if (type === 'road') base = 3;
    else if (type === 'wall') base = 6;
    else if (type === 'bonfire' || type === 'tent') base = 18;
    else if (type === 'woodcutter' || type === 'hunter' || type === 'cookhouse' || type === 'hut' || type === 'warehouse' || type === 'fishing_dock' || type === 'well') base = 25;
    else if (type === 'sawmill' || type === 'mine' || type === 'brick_kiln' || type === 'farm' || type === 'workshop' || type === 'ranch' || type === 'tannery' || type === 'watchtower') base = 36;
    else if (type === 'bridge_river' || type === 'bridge_cliff') base = 42;
    else if (type === 'windmill' || type === 'weaver' || type === 'smelter' || type === 'blacksmith' || type === 'apothecary' || type === 'infirmary' || type === 'barracks' || type === 'trade_port') base = 48;
    return base * Math.pow(1.55, Math.max(0, lv - 1));
  }
  function getEnergyDrainPerSec(lv) {
    // Lv 1 = 16 game hours (160s), Lv 24 = 22 game hours (220s)
    const hours = 16 + (Math.min(24, lv) - 1) * (6 / 23);
    return 100 / (hours * 10);
  }

  function pickUniqueVillagerName(gender) {
    const pool = gender === 'M' ? D.MALE_NAMES : D.FEMALE_NAMES;
    const used = new Set((state.villagers || []).map(v => (v.name || '').trim().toLowerCase()));
    if (state.pendingRecruit && state.pendingRecruit.name) used.add(state.pendingRecruit.name.trim().toLowerCase());
    const avail = pool.filter(n => !used.has(n.toLowerCase()));
    if (avail.length > 0) return avail[Math.floor(Math.random() * avail.length)];
    // Fallback if all 35 names in gender pool are already used
    const base = pool[Math.floor(Math.random() * pool.length)];
    let idx = 2;
    while (used.has(`${base} ${idx}`.toLowerCase())) idx++;
    return `${base} ${idx}`;
  }

  function onNewDay() {
    state.map.props.forEach(p => { p.amt = Math.min(100, p.amt + 50); });
    // Natural Tree regrowth on empty land tiles (Rocks NEVER respawn!)
    for (let i = 0; i < 3; i++) {
      const tx = 6 + Math.floor(Math.random() * (MAP_W - 12));
      const ty = 32 + Math.floor(Math.random() * 26);
      if (state.map.grid[ty]?.[tx] !== 'land') continue;
      const occupied = state.buildings.some(b => {
        const [bw, bh] = getSize(b.type);
        return tx >= b.x - 1 && tx <= b.x + bw && ty >= b.y - 1 && ty <= b.y + bh;
      }) || state.map.props.some(p => Math.hypot(p.x - tx, p.y - ty) < 2);
      if (!occupied) state.map.props.push({ id: state.nextId++, x: tx, y: ty, kind: 'tree', amt: 100 });
    }
    spawnDayAnimals();

    // Wake up sheltered villagers
    state.villagers.forEach(v => { v.sheltered = false; });

    // Silent AI Director: Day 2 guaranteed recruit + boosted chance whenever villagers have died!
    const alive = state.villagers.filter(v => !v.dead).length;
    const deadCount = state.villagers.filter(v => v.dead).length;
    const recentDeath = state.lastDeathDay && (state.day - state.lastDeathDay) <= 3;
    const lostBoost = recentDeath ? 0.35 : (deadCount > 0 ? Math.min(0.28, deadCount * 0.12) : 0);
    const recruitChance = state.day === 2 ? 1.0 : Math.min(0.98, (isVillageStruggling() ? 0.90 : 0.60) + lostBoost);
    if (alive < getPopCap() && !state.pendingRecruit && Math.random() < recruitChance) {
      const gender = Math.random() < 0.5 ? 'M' : 'F';
      const name = pickUniqueVillagerName(gender);
      const bf = state.buildings.find(b => b.type === 'bonfire') || { x: 44, y: 58 };
      state.pendingRecruit = {
        name, gender,
        str: 2 + Math.floor(Math.random() * 5),
        agi: 2 + Math.floor(Math.random() * 5),
        int: 2 + Math.floor(Math.random() * 5),
        x: Math.max(4 * TILE, (bf.x - 8) * TILE),
        y: (bf.y + 4) * TILE,
        arrived: false,
        prompted: false,
        facingX: 1, facingY: 0
      };
      showToast(`🏃 Seorang penyintas (${name}) sedang berjalan menuju Api Unggun!`);
    }
    state.maxDayReached = Math.max(state.maxDayReached || 1, state.day);
    if (state.day <= 2) state.weather = 'clear';
    else {
      const r = Math.random();
      state.weather = r < 0.58 ? 'clear' : (r < 0.88 ? 'rain' : 'storm');
    }
    if (window.TNS_AUDIO && window.TNS_AUDIO.setWeather) window.TNS_AUDIO.setWeather(state.weather);
    const wIcon = state.weather === 'storm' ? '⛈️' : (state.weather === 'rain' ? '🌧️' : '☀️');
    const wLabel = tr('w_' + state.weather, state.weather === 'storm' ? 'Badai' : (state.weather === 'rain' ? 'Hujan' : 'Cerah'));
    saveToSlot(state.slot, true);
    showToast(`${wIcon} ${tr('day', 'Hari')} ${state.day} — ${wLabel} (Auto-Saved)`);

    // Camp naming modal now appears calmly on Day 2 morning instead of interrupting Day 1 night alert!
    if (state.day >= 2 && !state.namedAfterTutorial && !state.namingModalShown) {
      state.namingModalShown = true;
      state.tutorialPaused = true;
      syncSpeedButtonsUI();
      openNameVillageModal();
    }
  }

  function openRecruitModal() {
    const r = state.pendingRecruit;
    if (!r) return;
    const alive = state.villagers.filter(v => !v.dead).length;
    openModal('🏃 Penyintas Baru Datang!', `<div class="card">
      <div class="row"><strong>${r.gender === 'M' ? '👨' : '👩'} ${r.name}</strong><span class="tag">Menunggu di Api Unggun</span></div>
      <div class="small" style="margin:6px 0;">Stat: <strong>STR ${r.str}</strong> • <strong>AGI ${r.agi}</strong> • <strong>INT ${r.int}</strong></div>
      <div class="small" style="margin:6px 0;">Kondisi Desa: 👥 Populasi <strong>${alive}/${getPopCap()}</strong> • 🍲 Makanan Matang <strong>${Math.floor(state.inv.food)}</strong></div>
      <div class="small" style="margin:4px 0;opacity:0.75;">*Jika jendela tertutup, ketuk ${r.name} (tanda <strong>?</strong>) di dekat Api Unggun untuk membuka lagi.</div>
      <div class="row" style="margin-top:10px;">
        <button class="btn btn-success" ${alive < getPopCap() ? '' : 'disabled'} onclick="window._decideRecruit(true)">✅ Terima ke Desa</button>
        <button class="btn btn-danger" onclick="window._decideRecruit(false)">❌ Tolak</button>
      </div>
    </div>`);
  }
  let _pendingConfirmFn = null;
  function openConfirmModal(title, message, onYes, yesLabel = 'Ya, Lanjutkan', onCancel = null) {
    _pendingConfirmFn = onYes;
    window._execConfirmYes = () => {
      const fn = _pendingConfirmFn;
      _pendingConfirmFn = null;
      window._execConfirmCancel = null;
      closeModal();
      if (fn) fn();
    };
    window._execConfirmCancel = () => {
      _pendingConfirmFn = null;
      closeModal();
      if (onCancel) onCancel();
    };
    openModal(title, `<div class="card">
      <div class="small" style="line-height:1.5;margin-bottom:10px;">${message}</div>
      <div class="row" style="gap:8px;justify-content:flex-end;">
        <button class="btn btn-sec" onclick="window._execConfirmCancel()">Batal</button>
        <button class="btn btn-danger" onclick="window._execConfirmYes()">${yesLabel}</button>
      </div>
    </div>`);
  }
  window._confirmMainMenu = () => {
    openConfirmModal('⚠️ Kembali ke Menu Utama?', 'Pastikan progres desa sudah disimpan sebelum keluar. Lanjutkan kembali ke Menu Utama?', () => location.reload(), 'Ya, Keluar');
  };

  window._decideRecruit = (accept) => {
    const r = state.pendingRecruit;
    if (!accept && r) {
      openConfirmModal('⚠️ Tolak Penyintas?', `Yakin menolak <strong>${r.name}</strong>? Ia akan meninggalkan desa.`, () => {
        state.pendingRecruit = null;
        showToast(`${r.name} melanjutkan perjalanannya.`);
      }, 'Ya, Tolak', () => openRecruitModal());
      return;
    }
    if (accept && r && state.villagers.filter(v => !v.dead).length >= getPopCap()) {
      showToast('⚠️ Kapasitas hunian penuh! Bangun/upgrade Tenda atau Pondok dulu.');
      return;
    }
    state.pendingRecruit = null;
    closeModal();
    if (accept && r) {
      const spawnTx = typeof r.x === 'number' ? Math.floor(r.x / TILE) : ((state.buildings.find(b => b.type === 'bonfire')?.x) || 44);
      const spawnTy = typeof r.y === 'number' ? Math.floor(r.y / TILE) : (((state.buildings.find(b => b.type === 'bonfire')?.y) || 58) + 3);
      state.villagers.push(makeVillager(state.nextId++, r.name, r.gender, spawnTx, spawnTy, { str: r.str, agi: r.agi, int: r.int }));
      if (window.TNS_AUDIO) window.TNS_AUDIO.play('unlock');
      showToast(`🎉 ${r.name} resmi bergabung ke desa!`);
    }
  };

  function spawnNightWave() {
    const diff = D.DIFFICULTIES[state.difficulty];
    const d = state.day;

    // Gentle early game for Mudah (Day 1 safe!)
    if (state.difficulty === 'mudah' && d === 1) {
      showToast('🌙 Malam Hari 1 (Mode Mudah): Hutan masih tenang. Gunakan waktu untuk bersiap!');
      return;
    }

    // Adaptive Power Scaling vs Village Combat Power + Silent AI Director aid
    const vcp = getVillageCombatPower();
    const modeScale = { mudah: 0.55, normal: 0.82, berat: 1.02, mimpi_buruk: 1.18 }[state.difficulty] || 0.82;
    const gacha = isVillageStruggling() ? 0.78 : [0.80, 0.90, 1.0, 1.12, 1.24][Math.floor(Math.random() * 5)];
    const targetPower = vcp * modeScale * gacha;

    const pool = D.MONSTERS.filter(m => m.minDay <= d);
    const activeCap = 28;
    const remainingCap = Math.max(0, activeCap - state.monsters.length);
    const maxCount = Math.min(remainingCap, d <= 2 ? (state.difficulty === 'mudah' ? 1 : 2) : Math.min(24, Math.max(1, Math.round(targetPower / 32))));
    const hpDiff = diff.monsterMult || 1;
    const dmgDiff = diff.monsterDmgMult || diff.monsterMult || 1;
    const unlockedZones = state.unlockedZones || {};

    function pickSpawnPos() {
      // Only spawn in unlocked zones (starter zone always open)
      const choices = ['start'];
      if (unlockedZones.river_east) choices.push('river_east');
      if (unlockedZones.north_cliff) choices.push('north_cliff');
      const z = choices[Math.floor(Math.random() * choices.length)];
      if (z === 'river_east') return { x: (66 + Math.floor(Math.random() * 20)) * TILE, y: (24 + Math.floor(Math.random() * 14)) * TILE };
      if (z === 'north_cliff') return { x: (24 + Math.floor(Math.random() * 34)) * TILE, y: (6 + Math.floor(Math.random() * 8)) * TILE };
      return { x: (12 + Math.floor(Math.random() * 44)) * TILE, y: (22 + Math.floor(Math.random() * 6)) * TILE };
    }

    for (let i = 0; i < maxCount; i++) {
      const k = pool[Math.floor(Math.random() * pool.length)];
      const hpScale = Math.max(0.45, Math.min(2.4, (0.65 + d * 0.015) * hpDiff));
      const hp = Math.round(k.hp * hpScale);
      const pos = pickSpawnPos();
      state.monsters.push({
        id: state.nextId++, name: k.name, isBoss: false, flying: !!k.flying,
        x: pos.x, y: pos.y,
        hp, maxHp: hp, dmg: Math.round(k.dmg * Math.max(0.6, dmgDiff * (0.7 + d * 0.01))),
        spd: k.spd, col: k.col, r: k.r, poison: k.poison, drops: k.drops, atkCd: 0
      });
    }
    if (D.BOSSES[d]) {
      const b = D.BOSSES[d];
      const bhp = Math.round(b.hp * hpDiff);
      const bpos = pickSpawnPos();
      state.monsters.push({
        id: state.nextId++, name: b.name, isBoss: true, isLastBoss: !!b.isLast, flying: false,
        x: bpos.x, y: bpos.y, hp: bhp, maxHp: bhp,
        dmg: Math.round(b.dmg * dmgDiff), spd: b.spd, col: b.col, r: b.r,
        coins: Math.round((b.coins || 0) * (diff.coinMult || 1)),
        drops: b.drops, atkCd: 0, skillCd: 10, bossDay: d, skillPulse: 0,
        bossSkillTier: diff.bossSkillTier ?? 1, enraged: false
      });
      showToast(`⚠️ MALAM BOSS HARI ${d}: ${b.name} MUNCUL!`);
    } else if (maxCount > 0) {
      showToast(`🌙 Malam tiba! ${maxCount} hewan mutan muncul dari kegelapan hutan!`);
    }
  }

  function updateAnimals(dt) {
    if (isNight()) return;
    const hrsLeftToNight = Math.max(0, (D.DAY_SECONDS * D.DAY_RATIO - state.timeInDay) / D.DAY_SECONDS * 24);
    const fleeToForest = hrsLeftToNight <= 2.0;

    state.animals.forEach(a => {
      if (a.atkCd > 0) a.atkCd = Math.max(0, a.atkCd - dt);

      // 2 game-hours before nightfall: frightened animals flee to the northern forest to hide!
      if (fleeToForest) {
        a.grazeTimer = 0;
        const curTy = Math.floor(a.y / TILE);
        if (curTy > 28) {
          if (Math.floor(a.ty / TILE) > 29) {
            const ftx = Math.max(6, Math.min(62, Math.floor(a.x / TILE) + Math.floor((Math.random() - 0.5) * 8)));
            const fty = 22 + Math.floor(Math.random() * 6);
            a.tx = (ftx + 0.5) * TILE;
            a.ty = (fty + 0.5) * TILE;
          }
          a.facing = a.tx >= a.x ? 1 : -1;
          moveToward(a, a.tx, a.ty, dt, { spd: a.spd * 1.15 });
        }
        return;
      }

      // Periodic calm grazing pauses so hunters can reliably catch up
      if (a.grazeTimer > 0) {
        a.grazeTimer = Math.max(0, a.grazeTimer - dt);
        return;
      }

      const prevX = a.x;
      if (dist(a.x, a.y, a.tx, a.ty) < 14 || Math.random() < 0.008) {
        if (Math.random() < 0.55) {
          a.grazeTimer = 2.0 + Math.random() * 3.0;
          return;
        }
        // Pick a nearby walkable tile preferring spots away from buildings & villagers
        let bestX = a.tx, bestY = a.ty, bestScore = -9999;
        for (let tries = 0; tries < 10; tries++) {
          const ntx = Math.floor(a.x / TILE) + Math.floor((Math.random() - 0.5) * 12);
          const nty = Math.floor(a.y / TILE) + Math.floor((Math.random() - 0.5) * 10);
          if (!isTileWalkable(ntx, nty)) continue;
          const px = (ntx + 0.5) * TILE, py = (nty + 0.5) * TILE;
          let minBld = 999, minVil = 999;
          state.buildings.forEach(b => {
            const d = Math.hypot((b.x + 1) * TILE - px, (b.y + 1) * TILE - py);
            if (d < minBld) minBld = d;
          });
          state.villagers.forEach(v => {
            if (v.dead) return;
            const d = Math.hypot(v.x - px, v.y - py);
            if (d < minVil) minVil = d;
          });
          const score = Math.min(minBld, 280) * 0.7 + Math.min(minVil, 220) * 0.5 + Math.random() * 45;
          if (score > bestScore) { bestScore = score; bestX = px; bestY = py; }
        }
        a.tx = bestX; a.ty = bestY;
      } else {
        moveToward(a, a.tx, a.ty, dt, { spd: a.spd });
      }
      if (Math.abs(a.x - prevX) > 0.05) a.facing = a.x >= prevX ? 1 : -1;
    });
  }

  function updateVillagers(dt) {
    const diff = D.DIFFICULTIES[state.difficulty];
    const night = isNight();
    const bf = state.buildings.find(b => b.type === 'bonfire');
    const unbuilt = state.buildings.filter(b => !b.built);
    const diners = state.buildings.filter(b => b.built && (b.type === 'cookhouse' || b.type === 'tent'));
    const homes = state.buildings.filter(b => b.built && (b.type === 'hut' || b.type === 'tent'));
    const clinics = state.buildings.filter(b => b.built && b.type === 'infirmary');

    state.villagers.forEach(v => {
      if (v.dead) return;
      if (v.atkCd > 0) v.atkCd -= dt;
      if (v.poisoned > 0) { v.poisoned -= dt; v.hp = Math.max(1, v.hp - 3 * dt); }

      const arm = v.equip.armor ? D.ITEMS[v.equip.armor] : null;
      v.maxHp = 100 + (v.str * 5) + (arm ? arm.hp : 0);
      v.hunger = Math.max(0, v.hunger - 0.5 * diff.hungerMult * dt);
      if (v.hunger <= 0) v.hp = Math.max(1, v.hp - 1.4 * dt);

      const jobB = v.jobBuildingId ? state.buildings.find(b => b.id === v.jobBuildingId && b.built) : null;
      const isTowerGuard = jobB && jobB.type === 'watchtower';
      const isGroundGuard = jobB && jobB.type === 'bonfire';
      const isGuard = isTowerGuard || isGroundGuard;
      const mustDefend = isGuard || v.forceDefend || state.callToArms;

      // Clinic healing if poisoned or low HP
      if ((v.poisoned > 0 || v.hp < v.maxHp * 0.45) && clinics.length > 0 && !mustDefend) {
        const cl = nearestBuilding(v, clinics);
        const cc = bCenter(cl);
        if (dist(v.x, v.y, cc.x, cc.y) > 26) {
          v.sheltered = false;
          moveToward(v, cc.x, cc.y, dt);
        } else {
          v.sheltered = true;
          v.poisoned = 0;
          v.hp = Math.min(v.maxHp, v.hp + (16 + cl.lv * 6) * dt);
        }
        return;
      }

      // Auto-Rest when out of energy (goes to player-assigned Home and enters inside!)
      if (v.state === 'rest' && !mustDefend) {
        const myHome = v.homeBuildingId ? state.buildings.find(b => b.id === v.homeBuildingId && b.built) : null;
        const home = myHome || nearestBuilding(v, homes) || bf;
        const hc = home ? bCenter(home) : { x: 44 * TILE, y: 58 * TILE };
        if (home && dist(v.x, v.y, hc.x, hc.y) > 24) {
          v.sheltered = false;
          moveToward(v, hc.x, hc.y, dt);
        } else {
          if (home && (home.type === 'hut' || home.type === 'tent')) v.sheltered = true;
          const nearCook = home && home.type === 'hut' && state.buildings.some(ck => ck.built && ck.type === 'cookhouse' && dist(ck.x, ck.y, home.x, home.y) <= 6);
          const rec = (home && home.type === 'hut' ? (8 + home.lv * 5) : 6) * (nearCook ? 1.2 : 1.0);
          v.energy = Math.min(100, v.energy + rec * dt);
          v.hp = Math.min(v.maxHp, v.hp + rec * 0.6 * dt);
          if (v.energy >= 90 && !night) { v.state = 'idle'; v.sheltered = false; }
        }
        return;
      }
      v.sheltered = false;
      if (v.energy <= 8 && !mustDefend) { v.state = 'rest'; return; }

      // 4 game hours before night: non-combatants passively head home, guards ready up!
      const hrsLeftToNight = Math.max(0, (D.DAY_SECONDS * D.DAY_RATIO - state.timeInDay) / D.DAY_SECONDS * 24);
      const isPreNight = !night && hrsLeftToNight <= 4 && state.namedAfterTutorial;
      if (isPreNight && !mustDefend) { v.state = 'rest'; return; }

      // Rally Flag positioning when guards have no immediate monster in range (or during pre-night/callToArms)
      if ((night || isPreNight || state.callToArms) && mustDefend && !isTowerGuard && state.rallyPoint && state.monsters.length === 0) {
        v.state = 'guard';
        if (dist(v.x, v.y, state.rallyPoint.x, state.rallyPoint.y) > 28) {
          moveToward(v, state.rallyPoint.x, state.rallyPoint.y, dt);
        }
        return;
      }

      // Guards help collect reachable carcasses/loot when idle & no monsters & NO Rally Flag set!
      if (isGuard && !isTowerGuard && state.monsters.length === 0 && !state.rallyPoint) {
        const lootList = (state.carcasses || []).filter(c => {
          const cx = Math.floor(c.x / TILE), cy = Math.floor(c.y / TILE);
          const z = state.map.zoneGrid[cy]?.[cx];
          return !z || state.unlockedZones[z];
        });
        if (lootList.length > 0) {
          v.state = 'work';
          const c = nearestEntity(v, lootList);
          if (dist(v.x, v.y, c.x, c.y) > 22) moveToward(v, c.x, c.y, dt);
          else {
            Object.entries(c.drops || {}).forEach(([k, val]) => addResource(k, val));
            state.carcasses = state.carcasses.filter(x => x.id !== c.id);
            gainXp(v, 8);
          }
          return;
        }
      }

      // Combat at Night (Tower Guard stays on tower; Ground Guard fights on foot near Bonfire!)
      if (night && state.monsters.length > 0 && mustDefend) {
        v.state = 'fight';
        const wep = v.equip.main && D.ITEMS[v.equip.main]?.kind === 'weapon' ? D.ITEMS[v.equip.main] : null;
        const range = isTowerGuard ? Math.max(140, wep?.range || 125) : (wep?.range || 34);
        const dmg = (wep ? wep.dmg : 6) + v.str * 1.8;
        const target = nearestEntity(v, state.monsters);
        if (target) {
          const d = dist(v.x, v.y, target.x, target.y);
          if (isTowerGuard && jobB) {
            const tc = bCenter(jobB);
            if (dist(v.x, v.y, tc.x, tc.y) > 20) moveToward(v, tc.x, tc.y, dt);
          } else if (d > range) moveToward(v, target.x, target.y, dt);
          if (d <= range + 14 && v.atkCd <= 0) {
            v.atkCd = Math.max(0.45, 1.15 - v.agi * 0.04);
            v.energy = Math.max(0, v.energy - 1.2);
            if (range > 70) state.projectiles.push({ x: v.x, y: v.y, tx: target.x, ty: target.y, dmg, col: wep?.poison ? '#a855f7' : '#fbbf24' });
            else damageMonster(target, dmg, v);
          }
        }
        return;
      }
      if (night && !mustDefend) { v.state = 'rest'; return; }

      // Eat at Cookhouse / Tent
      if (v.hunger < 45 && (state.inv.food >= 1 || state.inv.raw_fish >= 1 || state.inv.raw_meat >= 1)) {
        v.state = 'eat';
        const diner = nearestBuilding(v, diners) || bf;
        if (diner && dist(v.x, v.y, (diner.x + 0.5) * TILE, (diner.y + 0.5) * TILE) > 26) {
          moveToward(v, (diner.x + 0.5) * TILE, (diner.y + 0.5) * TILE, dt);
        } else {
          if (state.inv.food >= 1) { state.inv.food -= 1; v.hunger = Math.min(100, v.hunger + 65); }
          else if (state.inv.raw_fish >= 1) { state.inv.raw_fish -= 1; v.hunger = Math.min(100, v.hunger + 28); }
          else if (state.inv.raw_meat >= 1) { state.inv.raw_meat -= 1; v.hunger = Math.min(100, v.hunger + 28); }
          v.state = 'idle';
        }
        return;
      }

      // Idle villagers OR workers whose assigned building is actively upgrading (paused buildings are skipped!)
      const activeUnbuilt = unbuilt.filter(b => !b.paused);
      const upgradingList = state.buildings.filter(b => b.built && b.upgrading && !b.paused);
      const buildJobs = activeUnbuilt.concat(upgradingList);
      const myUpgradingJob = jobB && jobB.upgrading && !jobB.paused ? jobB : null;
      const canHelpBuild = (!jobB && buildJobs.length > 0) || !!myUpgradingJob;
      if (canHelpBuild) {
        const prioJobs = buildJobs.filter(b => b.priorityBuild);
        const tb = myUpgradingJob || nearestBuilding(v, prioJobs.length ? prioJobs : buildJobs);
        const isUp = !!tb.upgrading && tb.built;
        const tc = bCenter(tb);
        const [tbw, tbh] = getSize(tb.type);
        const buildReach = Math.max(32, Math.max(tbw, tbh) * TILE * 0.65);
        const bx = tc.x, by = tc.y;
        const needed = isUp ? (tb.upNeeded || (tb.upNeeded = {})) : (tb.needed || {});
        const delivered = isUp ? (tb.upDelivered || (tb.upDelivered = {})) : (tb.delivered || (tb.delivered = {}));
        const missingKey = Object.keys(needed).find(k => (delivered[k] || 0) < needed[k]);

        // If carrying a resource -> deliver it to the Blueprint / Upgrading building!
        if (v.carrying) {
          v.state = 'haul';
          if (dist(v.x, v.y, bx, by) > buildReach) {
            moveToward(v, bx, by, dt, { goalBldId: tb.id });
          } else {
            const k = v.carrying.key;
            if (needed[k] && (delivered[k] || 0) < needed[k]) {
              delivered[k] = (delivered[k] || 0) + v.carrying.amt;
              tb.spent[k] = (tb.spent[k] || 0) + v.carrying.amt;
            } else {
              addResource(k, v.carrying.amt);
            }
            v.carrying = null;
          }
          return;
        }

        // If still needs materials -> haul from Storage or chop Wood!
        if (missingKey) {
          v.state = 'haul';
          if ((state.inv[missingKey] || 0) >= 1) {
            const stores = state.buildings.filter(b => b.built && (b.type === 'warehouse' || b.type === 'tent' || b.type === 'bonfire'));
            const store = nearestBuilding(v, stores);
            const sc = store ? bCenter(store) : { x: bx, y: by };
            const [sw, sh] = store ? getSize(store.type) : [1, 1];
            const storeReach = Math.max(32, Math.max(sw, sh) * TILE * 0.72);
            if (store && dist(v.x, v.y, sc.x, sc.y) > storeReach) {
              moveToward(v, sc.x, sc.y, dt, { goalBldId: store.id });
            } else {
              const take = Math.min(2, Math.floor(state.inv[missingKey]), needed[missingKey] - (delivered[missingKey] || 0));
              if (take >= 1) {
                state.inv[missingKey] -= take;
                v.carrying = { key: missingKey, amt: take };
              }
            }
            return;
          }
          if (missingKey === 'wood') {
            const trees = state.map.props.filter(p => p.kind === 'tree');
            let bestT = null, bestD = Infinity;
            trees.forEach(p => {
              const d = dist(v.x, v.y, (p.x + 0.5) * TILE, (p.y + 0.5) * TILE);
              if (d < bestD) { bestD = d; bestT = p; }
            });
            if (bestT) {
              const tx = (bestT.x + 0.5) * TILE, ty = (bestT.y + 0.5) * TILE;
              if (dist(v.x, v.y, tx, ty) > 28) {
                moveToward(v, tx, ty, dt);
              } else {
                v.workTimer += dt;
                v.energy = Math.max(0, v.energy - 1.5 * dt);
                if (v.workTimer >= 1.6) {
                  v.workTimer = 0;
                  v.carrying = { key: 'wood', amt: 2 };
                  gainXp(v, 3);
                }
              }
              return;
            }
          }
        } else {
          // All materials delivered -> Hammer & Construct / Upgrade!
          v.state = 'build';
          if (dist(v.x, v.y, bx, by) > buildReach + 4) moveToward(v, bx, by, dt, { goalBldId: tb.id });
          else {
            const toolB = v.equip.main && D.ITEMS[v.equip.main]?.job === 'builder' ? (1 + D.ITEMS[v.equip.main].bonus) : 0.75;
            v.energy = Math.max(0, v.energy - 2 * dt);
            gainXp(v, 3 * dt);
            if (isUp) {
              const upTime = Math.max(6, getBuildTime(tb.type, tb.lv + 1));
              tb.upgradeProg = (tb.upgradeProg || 0) + ((0.85 + v.str * 0.08) * toolB * dt) / upTime;
              if (tb.upgradeProg >= 1) {
                tb.upgrading = false; tb.upgradeProg = 0; tb.upNeeded = null; tb.upDelivered = null; tb.paused = false; tb.priorityBuild = false;
                tb.lv += 1; tb.maxHp = 120 + tb.lv * 45; tb.hp = tb.maxHp;
                gainVillageXp(10 * tb.lv);
                if (window.TNS_AUDIO) window.TNS_AUDIO.play('buildDone');
                showToast(`⬆️ ${D.BUILDINGS[tb.type].name} selesai di-upgrade ke Lv ${tb.lv}!`);
              }
            } else {
              // Fast 2-3s build strictly for the 4 initial tutorial buildings only!
              const isTutBuild = !state.tutorialBuildDone && ['bonfire', 'tent', 'woodcutter', 'hunter'].includes(tb.type);
              const bTime = isTutBuild ? 2.5 : Math.max(3, getBuildTime(tb.type, 1));
              tb.buildProg += ((0.85 + v.str * 0.08) * toolB * dt) / bTime;
              if (!tb.built && tb.buildProg >= 1) {
                tb.buildProg = 1; tb.built = true; tb.paused = false; tb.priorityBuild = false;
                const [bw, bh] = getSize(tb.type);
                if (tb.type !== 'road' && tb.type !== 'bridge_river' && tb.type !== 'bridge_cliff') {
                  state.villagers.forEach(vl => {
                    const vtx = Math.floor(vl.x / TILE), vty = Math.floor(vl.y / TILE);
                    if (vtx >= tb.x && vtx < tb.x + bw && vty >= tb.y && vty < tb.y + bh) {
                      const exitPts = [];
                      for (let ex = tb.x - 1; ex <= tb.x + bw; ex++) {
                        for (let ey = tb.y - 1; ey <= tb.y + bh; ey++) {
                          if (ex >= tb.x && ex < tb.x + bw && ey >= tb.y && ey < tb.y + bh) continue;
                          if (isTileWalkable(ex, ey)) exitPts.push({ x: (ex + 0.5) * TILE, y: (ey + 0.5) * TILE });
                        }
                      }
                      if (exitPts.length) {
                        exitPts.sort((a, b2) => dist(vl.x, vl.y, a.x, a.y) - dist(vl.x, vl.y, b2.x, b2.y));
                        vl.x = exitPts[0].x; vl.y = exitPts[0].y; vl._path = null;
                      }
                    }
                  });
                }
                if (tb.type === 'bridge_river') {
                  state.unlockedZones.river_east = true;
                  gainVillageXp(80);
                  if (window.TNS_AUDIO) window.TNS_AUDIO.play('unlock');
                  showToast('🌉 Jembatan Sungai selesai! Wilayah Seberang Sungai TERBUKA!');
                } else if (tb.type === 'bridge_cliff') {
                  gainVillageXp(80);
                  if (window.TNS_AUDIO) window.TNS_AUDIO.play('unlock');
                  if (tb.y <= 24) {
                    state.unlockedZones.north_cliff = true;
                    state.map.props = state.map.props.filter(p =>
                      !(p.x >= tb.x - 1 && p.x <= tb.x + bw && p.y >= 20 && p.y <= 25)
                    );
                    showToast('⛰️ Jalur Tebing selesai! Dataran Tinggi Utara & jalan hutan TERBUKA!');
                  } else {
                    state.unlockedZones.south_peninsula = true;
                    showToast('🏝️ Jembatan Selat selesai! Semenanjung Kuno TERBUKA!');
                  }
                } else {
                  gainVillageXp(tb.type === 'road' || tb.type === 'wall' ? 5 : 25);
                  if (window.TNS_AUDIO) window.TNS_AUDIO.play('buildDone');
                  showToast(`✅ ${D.BUILDINGS[tb.type].name} selesai dibangun!`);
                }
              }
            }
          }
          return;
        }
      }

      // Idle villagers clear Trees/Rocks marked with "Singkirkan"
      const clearTarget = !jobB ? state.map.props.find(p => p.clearing) : null;
      if (clearTarget) {
        v.state = 'work';
        const px = (clearTarget.x + 0.5) * TILE, py = (clearTarget.y + 0.5) * TILE;
        if (dist(v.x, v.y, px, py) > 26) {
          moveToward(v, px, py, dt);
        } else {
          v.workTimer += dt;
          v.energy = Math.max(0, v.energy - 1.5 * dt);
          if (v.workTimer >= 3.0) {
            v.workTimer = 0;
            addResource(clearTarget.kind === 'rock' ? 'stone' : 'wood', 4);
            state.map.props = state.map.props.filter(p => p !== clearTarget);
            gainXp(v, 5);
          }
        }
        return;
      }

      // Hunter AI: Harvest ALL reachable Carcasses FIRST, then hunt daytime animals! (Paused while upgrading!)
      if (jobB && !jobB.upgrading && jobB.type === 'hunter') {
        v.state = 'work';
        const reachableC = (state.carcasses || []).filter(c => {
          const cx = Math.floor(c.x / TILE), cy = Math.floor(c.y / TILE);
          const z = state.map.zoneGrid[cy]?.[cx];
          return !z || state.unlockedZones[z];
        });
        if (reachableC.length > 0) {
          const c = nearestEntity(v, reachableC);
          if (dist(v.x, v.y, c.x, c.y) > 22) moveToward(v, c.x, c.y, dt);
          else {
            Object.entries(c.drops || {}).forEach(([k, val]) => addResource(k, val));
            state.carcasses = state.carcasses.filter(x => x.id !== c.id);
            gainXp(v, 10);
          }
          return;
        }
        if (state.animals.length > 0) {
          const a = nearestEntity(v, state.animals);
          if (dist(v.x, v.y, a.x, a.y) > 32) moveToward(v, a.x, a.y, dt);
          else if (v.atkCd <= 0) {
            v.atkCd = 0.9;
            a.hp -= 16 + v.str * 2;
            if (a.hp <= 0) {
              state.carcasses.push({ id: state.nextId++, x: a.x, y: a.y, col: '#92400e', drops: a.drops });
              state.animals = state.animals.filter(x => x.id !== a.id);
            } else if (a.dmg > 0 && (a.atkCd || 0) <= 0) {
              // Sheep, deer & buffalo fight back lightly when hunted!
              a.atkCd = 1.3;
              v.hp = Math.max(1, v.hp - a.dmg);
              if (state.floatingTexts) state.floatingTexts.push({ x: v.x, y: v.y - 16, text: `-${a.dmg}`, col: '#fb923c', life: 0.7, maxLife: 0.7 });
            }
          }
          return;
        }
      }

      // Standard Job Work (stops immediately while building is upgrading!)
      if (jobB && !jobB.upgrading && !isGuard) {
        v.state = 'work';
        const bx = (jobB.x + 0.5) * TILE, by = (jobB.y + 0.5) * TILE;
        if (dist(v.x, v.y, bx, by) > 28) moveToward(v, bx, by, dt);
        else {
          v.workTimer += dt;
          v.energy = Math.max(0, v.energy - 1.5 * dt);
          const tool = v.equip.main && D.ITEMS[v.equip.main]?.job === jobB.type ? D.ITEMS[v.equip.main] : null;
          const bareMult = tool ? (1 + tool.bonus) : 0.7; // Bare hands slower until Workshop tools crafted!
          const cart = v.equip.util && D.ITEMS[v.equip.util]?.carry ? D.ITEMS[v.equip.util].carry : 1;
          const baseCycle = Math.max(2.0, (5.5 - jobB.lv * 0.4 - v.int * 0.1) / bareMult);
          const cycle = jobB.type === 'cookhouse' ? baseCycle * 1.35 : baseCycle;
          if (v.workTimer >= cycle) {
            v.workTimer = 0;
            produceFromBuilding(jobB, cart);
            gainXp(v, jobB.type === 'barracks' ? 18 : 8);
          }
        }
        return;
      }

      // Wander near camp
      v.state = 'idle';
      if (dist(v.x, v.y, v.targetX, v.targetY) < 12 || Math.random() < 0.01) {
        const cx = bf ? (bf.x + 0.5) * TILE : 22 * TILE;
        const cy = bf ? (bf.y + 0.5) * TILE : 29 * TILE;
        v.targetX = cx + (Math.random() - 0.5) * TILE * 5;
        v.targetY = cy + (Math.random() - 0.5) * TILE * 4;
      } else moveToward(v, v.targetX, v.targetY, dt * 0.55);
    });
  }

  function produceFromBuilding(b, carryMult) {
    if (!b || !b.built || b.upgrading) return;
    const nearWell = state.buildings.some(w => w.built && w.type === 'well' && dist(w.x, w.y, b.x, b.y) <= 5);
    const wellMult = (nearWell && (b.type === 'farm' || b.type === 'ranch')) ? 1.25 : 1;
    const amt = Math.max(1, Math.round((1 + b.lv * 0.55) * carryMult * wellMult));
    switch (b.type) {
      case 'woodcutter': addResource('wood', amt * 2); break;
      case 'sawmill': if (state.inv.wood >= 2) { state.inv.wood -= 2; addResource('plank', amt); } break;
      case 'mine':
        addResource('stone', amt * 2);
        addResource('clay', amt);
        if (b.lv >= 3) addResource('iron_ore', amt);
        if (b.lv >= 5 && Math.random() < 0.45) addResource('meteor', 1);
        break;
      case 'brick_kiln': if (state.inv.clay >= 2 && state.inv.wood >= 1) { state.inv.clay -= 2; state.inv.wood -= 1; addResource('brick', amt); } break;
      case 'smelter':
        if (state.inv.iron_ore >= 2 && state.inv.wood >= 1) {
          state.inv.iron_ore -= 2; state.inv.wood -= 1; addResource('iron', amt);
          if (b.lv >= 4 && state.inv.iron >= 2) { state.inv.iron -= 2; addResource('steel', 1); }
        }
        break;
      case 'fishing_dock': addResource('raw_fish', amt * 2); break;
      case 'farm': addResource('wheat', amt * 2); break;
      case 'ranch':
        addResource('raw_meat', amt); addResource('leather_raw', amt);
        addResource('wool', amt); addResource('bone', 1);
        break;
      case 'tannery': if (state.inv.leather_raw >= 2) { state.inv.leather_raw -= 2; addResource('leather', amt); } break;
      case 'windmill': if (state.inv.wheat >= 2) { state.inv.wheat -= 2; addResource('flour', amt); } break;
      case 'weaver': if (state.inv.wool >= 2) { state.inv.wool -= 2; addResource('cloth', amt); } break;
      case 'cookhouse':
        if (state.inv.flour >= 1) { state.inv.flour -= 1; addResource('food', 2 + (b.lv >= 4 ? 1 : 0)); }
        else if (state.inv.raw_meat >= 1) { state.inv.raw_meat -= 1; addResource('food', 1 + Math.floor((b.lv - 1) / 2)); }
        else if (state.inv.raw_fish >= 1) { state.inv.raw_fish -= 1; addResource('food', 1 + Math.floor((b.lv - 1) / 2)); }
        else if (state.inv.wheat >= 2) { state.inv.wheat -= 2; addResource('food', 1 + (b.lv >= 4 ? 1 : 0)); }
        break;
      case 'apothecary':
        addResource('herb', 1);
        if (state.inv.herb >= 2) { state.inv.herb -= 2; addResource('medicine', 1); }
        if (b.lv >= 3 && Math.random() < 0.5) addResource('poison_vial', 1);
        break;
      case 'trade_port': state.coins += 5 * b.lv; break;
    }
  }

  function gainXp(v, amt) {
    if (v.lv >= 24) return; // Max Level 24
    v.xp += amt;
    if (v.xp >= v.lv * 40) { v.xp -= v.lv * 40; v.lv += 1; v.statPts += 1; }
  }

  function spawnFloatText(x, y, text, col = '#fde047') {
    if (!state) return;
    if (!state.floatingTexts) state.floatingTexts = [];
    if (state.floatingTexts.length > 40) state.floatingTexts.shift();
    state.floatingTexts.push({ x, y, text, col, life: 0.95, maxLife: 0.95 });
  }

  function damageMonster(m, dmg, attacker) {
    // Day 80 Boss: Stone Meteor Armor reduces damage from bare hands / Tier 1 weapons (tier >= 1)
    let finalDmg = dmg;
    if (m.isBoss && m.bossDay === 80 && (m.bossSkillTier || 0) >= 1) {
      const wepTier = attacker?.equip?.main ? (D.ITEMS[attacker.equip.main]?.tier || 0) : 0;
      if (wepTier < 3) finalDmg = Math.max(2, dmg * (m.bossSkillTier >= 2 ? 0.55 : 0.72));
    }
    m.hp -= finalDmg;
    m.hitFlash = 1.0;
    if (window.TNS_AUDIO) window.TNS_AUDIO.play('hit');
    spawnFloatText(m.x + (Math.random() - 0.5) * 10, m.y - m.r - 6, `-${Math.round(finalDmg)}`, '#fca5a5');
    // Day 40 Boss: Thorns reflect on melee attackers (tier >= 1)
    if (m.isBoss && m.bossDay === 40 && (m.bossSkillTier || 0) >= 1 && attacker && !attacker.dead) {
      const dAtk = dist(m.x, m.y, attacker.x, attacker.y);
      if (dAtk <= 64) {
        const refl = Math.round(finalDmg * (m.bossSkillTier >= 2 ? 0.2 : 0.12));
        if (refl > 0) attacker.hp = Math.max(1, attacker.hp - refl);
      }
    }
    if (attacker) gainXp(attacker, 6);
    if (m.hp <= 0) {
      // Leave Carcass on the ground for Hunter to harvest!
      state.monstersKilled = (state.monstersKilled || 0) + 1;
      if (m.isBoss) state.bossesKilled = (state.bossesKilled || 0) + 1;
      gainVillageXp(m.isBoss ? 200 : 12);
      state.carcasses.push({ id: state.nextId++, x: m.x, y: m.y, col: m.col, drops: m.drops || { raw_meat: 2, leather_raw: 1 } });
      const rewardCoins = m.coins || 5;
      state.coins += rewardCoins;
      spawnFloatText(m.x, m.y - 18, `+🪙${rewardCoins}`, '#fde047');
      if (window.TNS_AUDIO) window.TNS_AUDIO.play(m.isBoss ? 'levelUp' : 'coin');
      if (m.isLastBoss && !state.bossDefeated100) {
        state.bossDefeated100 = true;
        showToast('🏆 LAST BOSS HARI 100 KALAH! Fitur Pindah Bangunan Langsung (End-Game) TERBUKA!');
        if (window.TNS_PLAY_ENDING) setTimeout(() => window.TNS_PLAY_ENDING(), 800);
      }
      state.monsters = state.monsters.filter(x => x.id !== m.id);
    }
  }

  function updateMonsters(dt) {
    const bf = state.buildings.find(b => b.type === 'bonfire');
    const bfC = bf ? bCenter(bf) : { x: 44 * TILE, y: 58 * TILE };
    const hasTitan = state.monsters.some(m => m.isLastBoss && (m.bossSkillTier || 0) >= 1);
    const lightR = (bf ? (150 + bf.lv * 26) : 120) * (hasTitan ? 0.72 : 1.0);

    state.monsters.forEach(m => {
      if (m.atkCd > 0) m.atkCd -= dt;
      if (m.skillPulse > 0) m.skillPulse = Math.max(0, m.skillPulse - dt * 1.4);

      // Nightmare Enrage (<35% HP, bossSkillTier >= 3)
      if (m.isBoss && (m.bossSkillTier || 0) >= 3 && !m.enraged && m.hp < m.maxHp * 0.35) {
        m.enraged = true;
        m.dmg = Math.round(m.dmg * 1.25);
        m.skillPulse = 1.0;
        spawnFloatText(m.x, m.y - m.r - 20, '🔥 ENRAGE!', '#ef4444');
        showToast(`🔥 ${m.name} mengamuk (ENRAGE)!`);
      }

      // Unique Boss Active Skills (tier 0 = locked on Mudah!)
      if (m.isBoss && (m.bossSkillTier || 0) >= 1) {
        m.skillCd = (m.skillCd ?? 10) - dt;
        if (m.skillCd <= 0) {
          m.skillCd = m.enraged ? 9 : 13;
          const tier = m.bossSkillTier;
          m.skillPulse = 1.0;
          if (m.bossDay === 20 && state.monsters.length < 28) {
            const count = tier >= 2 ? 3 : 1;
            const wolf = D.MONSTERS.find(x => x.id === 'wolf');
            if (wolf) {
              for (let i = 0; i < count; i++) {
                const hp = Math.round(wolf.hp * (tier >= 2 ? 1.0 : 0.75));
                state.monsters.push({
                  id: state.nextId++, name: wolf.name, isBoss: false, flying: false,
                  x: m.x + (Math.random() - 0.5) * 48, y: m.y + (Math.random() - 0.5) * 48,
                  hp, maxHp: hp, dmg: wolf.dmg, spd: wolf.spd, col: wolf.col, r: wolf.r, drops: wolf.drops, atkCd: 0
                });
              }
              spawnFloatText(m.x, m.y - m.r - 18, '🐺 HOWL!', '#fca5a5');
            }
          } else if (m.bossDay === 60) {
            // Area poison mist
            const mistR = tier >= 2 ? 120 : 85;
            state.villagers.forEach(v => {
              if (!v.dead && !v.sheltered && dist(m.x, m.y, v.x, v.y) <= mistR) {
                v.poisoned = Math.max(v.poisoned || 0, tier >= 2 ? 7 : 4);
                v.hp = Math.max(1, v.hp - (tier >= 2 ? 12 : 6));
              }
            });
            spawnFloatText(m.x, m.y - m.r - 18, '☠️ KABUT RACUN!', '#c084fc');
          } else if (m.bossDay === 100) {
            // Meteor Titan shockwave
            state.villagers.forEach(v => {
              if (!v.dead && !v.sheltered && dist(m.x, m.y, v.x, v.y) <= 135) {
                v.hp = Math.max(1, v.hp - (tier >= 2 ? 18 : 10));
              }
            });
            spawnFloatText(m.x, m.y - m.r - 20, '☄️ SHOCKWAVE!', '#fb923c');
          }
        }
      }

      const inLight = bf && dist(m.x, m.y, bfC.x, bfC.y) < lightR;
      const spd = m.spd * (inLight ? 0.8 : 1.0) * (m.enraged ? 1.25 : 1.0);

      // TARGET = HUMANS ONLY!
      // - Sheltered villagers inside Tent/Hut are safe.
      // - Watchtower archers can ONLY be targeted by flying monsters (e.g., Kelelawar Spore)!
      const validHumans = state.villagers.filter(v => {
        if (v.dead || v.sheltered) return false;
        const jb = v.jobBuildingId ? state.buildings.find(b => b.id === v.jobBuildingId && b.built) : null;
        const onTower = jb && jb.type === 'watchtower';
        if (onTower && !m.flying) return false; // Ground monsters CANNOT attack tower archers!
        return true;
      });

      const target = nearestEntity(m, validHumans);
      if (!target) {
        // No reachable human -> prowl near outskirts of camp until dawn!
        const ang = Math.atan2(bfC.y - m.y, bfC.x - m.x);
        if (dist(m.x, m.y, bfC.x, bfC.y) > lightR + 30) {
          m.x += Math.cos(ang) * spd * 0.5 * dt;
          m.y += Math.sin(ang) * spd * 0.5 * dt;
        }
        return;
      }

      // Check if a Wall blocks a ground monster's immediate path
      const blockingWall = !m.flying ? state.buildings.find(b => b.built && b.type === 'wall' && dist(m.x, m.y, (b.x + 0.5) * TILE, (b.y + 0.5) * TILE) < 26) : null;
      if (blockingWall) {
        if (m.atkCd <= 0) {
          m.atkCd = 1.25;
          const wallMult = (m.isBoss && m.bossDay === 40 && (m.bossSkillTier || 0) >= 1) ? 2.0 : 1.0;
          blockingWall.hp -= m.dmg * wallMult;
          if (blockingWall.hp <= 0) {
            state.buildings = state.buildings.filter(b => b.id !== blockingWall.id);
            showToast('💥 Pagar Pertahanan jebol diterobos monster!');
          }
        }
        return;
      }

      if (dist(m.x, m.y, target.x, target.y) > 22) {
        moveToward(m, target.x, target.y, dt, { spd, flying: !!m.flying, allowFallback: false });
      } else if (m.atkCd <= 0) {
        m.atkCd = 1.25;
        const hitDmg = m.dmg * (inLight ? 0.8 : 1.0);
        target.hp -= hitDmg;
        if (m.poison) target.poisoned = 5;
        if (target.hp <= 0) {
          if (D.DIFFICULTIES[state.difficulty].permadeath) {
            target.dead = true;
            state.lastDeathDay = state.day;
            showToast(`💀 ${target.name} gugur dalam pertempuran!`);
          } else {
            target.hp = 20; target.energy = 0; target.state = 'rest';
            target.sheltered = true; target.forceDefend = false;
            showToast(`🤕 ${target.name} pingsan & berlindung ke pondok!`);
          }
        }
      }
    });
  }

  function updateProjectiles(dt) {
    for (let i = state.projectiles.length - 1; i >= 0; i--) {
      const p = state.projectiles[i];
      const ang = Math.atan2(p.ty - p.y, p.tx - p.x);
      p.x += Math.cos(ang) * 290 * dt; p.y += Math.sin(ang) * 290 * dt;
      if (dist(p.x, p.y, p.tx, p.ty) < 16) {
        const hit = state.monsters.find(m => dist(m.x, m.y, p.tx, p.ty) < 28);
        if (hit) damageMonster(hit, p.dmg, null);
        state.projectiles.splice(i, 1);
      }
    }
  }

  // =========================================================
  // 4B. ROAD-WEIGHTED A* PATHFINDING (NO WATER/CLIFF/BUILDING CLIPPING)
  // =========================================================
  function isUnlockedBridge(tx, ty) {
    return state.buildings.some(b => {
      if (!b.built || (b.type !== 'bridge_river' && b.type !== 'bridge_cliff')) return false;
      const [bw, bh] = getSize(b.type);
      return tx >= b.x && tx < b.x + bw && ty >= b.y && ty < b.y + bh;
    });
  }

  function isTileWalkable(tx, ty, goalBldId = null, isFlying = false, ignoreBlds = false) {
    if (tx < 1 || ty < 1 || tx >= MAP_W - 1 || ty >= MAP_H - 1) return false;
    if (isFlying) return true;
    const zone = state.map.zoneGrid[ty][tx];
    if (zone && !state.unlockedZones[zone]) return false;

    const onBridge = isUnlockedBridge(tx, ty);
    if (!onBridge) {
      const t = state.map.grid[ty][tx];
      if (t === 'ocean' || t === 'water' || t === 'cliff' || t === 'mountain') return false;
    }

    if (ignoreBlds) return true;
    // Cannot walk through buildings (except Roads, Bridges, & the destination building itself)
    for (let i = 0; i < state.buildings.length; i++) {
      const b = state.buildings[i];
      if (!b.built || b.type === 'road' || b.type === 'bridge_river' || b.type === 'bridge_cliff' || b.id === goalBldId) continue;
      const [bw, bh] = getSize(b.type);
      if (tx >= b.x && tx < b.x + bw && ty >= b.y && ty < b.y + bh) return false;
    }
    return true;
  }

  function tileStepCost(tx, ty) {
    const rd = state.buildings.find(b => b.built && b.type === 'road' && b.x === tx && b.y === ty);
    if (!rd) return 1.0;
    const bonus = [0, 0.15, 0.30, 0.45, 0.65, 0.85][rd.lv] || 0.85;
    return 1.0 / (1 + bonus); // Lower cost on Roads -> AI prefers Roads!
  }

  function findPath(sx, sy, gx, gy, goalBldId = null, isFlying = false, ignoreBlds = false) {
    const stx = Math.floor(sx / TILE), sty = Math.floor(sy / TILE);
    const gtx = Math.floor(gx / TILE), gty = Math.floor(gy / TILE);
    if (stx === gtx && sty === gty) return { path: [{ x: gx, y: gy }], reached: true };

    const key = (x, y) => y * MAP_W + x;
    const open = [{ x: stx, y: sty, g: 0, f: Math.abs(gtx - stx) + Math.abs(gty - sty) }];
    const cameFrom = new Map();
    const gScore = new Map([[key(stx, sty), 0]]);
    const dirs = [[1,0],[-1,0],[0,1],[0,-1]];
    let steps = 0, bestNode = open[0], bestH = bestNode.f;
    let reached = false;

    while (open.length > 0 && steps < 680) {
      steps++;
      let bestIdx = 0;
      for (let i = 1; i < open.length; i++) if (open[i].f < open[bestIdx].f) bestIdx = i;
      const cur = open.splice(bestIdx, 1)[0];
      const hCur = Math.abs(gtx - cur.x) + Math.abs(gty - cur.y);
      if (hCur < bestH) { bestH = hCur; bestNode = cur; }

      if (cur.x === gtx && cur.y === gty) { bestNode = cur; reached = true; break; }

      for (const [dx, dy] of dirs) {
        const nx = cur.x + dx, ny = cur.y + dy;
        if (!(nx === gtx && ny === gty) && !isTileWalkable(nx, ny, goalBldId, isFlying, ignoreBlds)) continue;
        const nk = key(nx, ny);
        const ng = cur.g + tileStepCost(nx, ny);
        if (ng < (gScore.get(nk) ?? Infinity)) {
          gScore.set(nk, ng);
          cameFrom.set(nk, cur);
          const h = Math.abs(gtx - nx) + Math.abs(gty - ny);
          open.push({ x: nx, y: ny, g: ng, f: ng + h });
        }
      }
    }

    const path = [];
    let c = bestNode;
    while (c && !(c.x === stx && c.y === sty)) {
      path.push({ x: (c.x + 0.5) * TILE, y: (c.y + 0.5) * TILE });
      c = cameFrom.get(key(c.x, c.y));
    }
    path.reverse();
    return { path: path.length ? path : [{ x: gx, y: gy }], reached };
  }

  function moveToward(v, tx, ty, dt, opts = {}) {
    const isFlying = !!opts.flying;
    const allowFallback = opts.allowFallback !== false; // Villagers/animals yes, monsters NO (walls block monsters!)
    const gtx = Math.floor(tx / TILE), gty = Math.floor(ty / TILE);

    if (v._phaseTimer > 0) v._phaseTimer = Math.max(0, v._phaseTimer - dt);

    // Stuck watchdog for villagers/animals: if no real progress for >0.9s, allow stepping through blocking buildings
    if (allowFallback && !isFlying && dist(v.x, v.y, tx, ty) > 14) {
      if (v._lastX === undefined) { v._lastX = v.x; v._lastY = v.y; v._stuckT = 0; }
      if (dist(v.x, v.y, v._lastX, v._lastY) < 4) {
        v._stuckT = (v._stuckT || 0) + dt;
        if (v._stuckT > 0.9) {
          v._phaseTimer = 1.8;
          v._path = null;
          v._stuckT = 0;
        }
      } else {
        v._lastX = v.x; v._lastY = v.y; v._stuckT = 0;
      }
    }

    const useIgnoreBlds = allowFallback && !isFlying && v._phaseTimer > 0;
    if (!v._path || !v._path.length || v._pGoal !== `${gtx},${gty}` || (v._pAge = (v._pAge || 0) + dt) > 1.8) {
      let res = findPath(v.x, v.y, tx, ty, opts.goalBldId || null, isFlying, useIgnoreBlds);
      // If villager cannot route around buildings/walls at all, fall back to passing through buildings (never water/cliff!)
      if (!res.reached && allowFallback && !isFlying && !useIgnoreBlds) {
        const fb = findPath(v.x, v.y, tx, ty, opts.goalBldId || null, false, true);
        if (fb.reached || fb.path.length > 0) { res = fb; v._phaseTimer = 1.5; }
      }
      v._path = res.path;
      v._pGoal = `${gtx},${gty}`;
      v._pAge = 0;
    }
    const wp = v._path[0];
    if (!wp) return;
    const d = dist(v.x, v.y, wp.x, wp.y);
    const utilSpd = v.equip?.util && D.ITEMS[v.equip.util]?.speed ? D.ITEMS[v.equip.util].speed : 0;
    const baseSpd = opts.spd || (30 + (v.agi || 0) * 1.5);
    const spd = baseSpd * (isFlying ? 1 : getRoadSpeedMult(v.x, v.y)) * (1 + utilSpd);
    if (d <= spd * dt + 3) {
      v.x = wp.x; v.y = wp.y;
      v._path.shift();
    } else {
      const ang = Math.atan2(wp.y - v.y, wp.x - v.x);
      const dx = Math.cos(ang), dy = Math.sin(ang);
      if (Math.abs(dx) > 0.14) v.facingX = dx >= 0 ? 1 : -1;
      v.facingY = dy;
      const nx = v.x + dx * spd * dt;
      const ny = v.y + dy * spd * dt;
      const curTx = Math.floor(v.x / TILE), curTy = Math.floor(v.y / TILE);
      const nextTx = Math.floor(nx / TILE), nextTy = Math.floor(ny / TILE);
      const ignoreNow = allowFallback && !isFlying && v._phaseTimer > 0;
      const curBlocked = !isFlying && !isTileWalkable(curTx, curTy, opts.goalBldId || null, false, ignoreNow);
      if (isFlying || curBlocked || isTileWalkable(nextTx, nextTy, opts.goalBldId || null, false, ignoreNow)) {
        v.x = nx; v.y = ny;
      } else {
        v._path = null; // Re-path around obstacle
      }
    }
  }
  function dist(x1, y1, x2, y2) { return Math.hypot(x2 - x1, y2 - y1); }
  function nearestEntity(src, list) {
    let best = null, bestD = Infinity;
    list.forEach(e => { const d = dist(src.x, src.y, e.x, e.y); if (d < bestD) { bestD = d; best = e; } });
    return best;
  }
  function nearestBuilding(src, list) {
    let best = null, bestD = Infinity;
    list.forEach(b => { const d = dist(src.x, src.y, (b.x + 0.5) * TILE, (b.y + 0.5) * TILE); if (d < bestD) { bestD = d; best = b; } });
    return best;
  }

  // =========================================================
  // 5. INPUT: PAN, ZOOM, GHOST PREVIEW (✅/❌), CLICK BRIDGES
  // =========================================================
  const Y_SCALE = 0.72;
  function screenToWorld(sx, sy) {
    return {
      x: (sx - window.innerWidth / 2) / cam.zoom + cam.x,
      y: (sy - window.innerHeight / 2) / (cam.zoom * Y_SCALE) + cam.y
    };
  }
  // Unified multi-pointer pan & smooth midpoint-anchored pinch-zoom (fixes 2-finger camera jump bug!)
  const activePointers = new Map();
  let isPinching = false, wasPinching = false, lastPinch = null;
  function getPinchState() {
    const pts = Array.from(activePointers.values());
    const dx = pts[1].x - pts[0].x, dy = pts[1].y - pts[0].y;
    return {
      dist: Math.max(1, Math.hypot(dx, dy)),
      midX: (pts[0].x + pts[1].x) / 2,
      midY: (pts[0].y + pts[1].y) / 2
    };
  }
  function clampCam() {
    const maxW = MAP_W * TILE, maxH = MAP_H * TILE;
    cam.x = Math.max(0, Math.min(maxW, cam.x));
    cam.y = Math.max(-TILE * 6, Math.min(maxH, cam.y));
  }

  canvas.addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch') e.preventDefault();
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (activePointers.size === 1) {
      isDragging = true; isPinching = false; wasPinching = false; movedDist = 0; isDraggingGhost = false;
      dragStart = { x: e.clientX, y: e.clientY }; camStart = { x: cam.x, y: cam.y };
      if (ghost) {
        const w = screenToWorld(e.clientX, e.clientY);
        const [gw, gh] = getSize(ghost.type);
        if (w.x >= ghost.tx * TILE && w.x <= (ghost.tx + gw) * TILE && w.y >= ghost.ty * TILE && w.y <= (ghost.ty + gh) * TILE) {
          isDraggingGhost = true;
        }
      }
    } else if (activePointers.size >= 2) {
      isPinching = true; wasPinching = true; isDragging = false; isDraggingGhost = false; movedDist = 999;
      lastPinch = getPinchState();
    }
  });
  window.addEventListener('pointermove', e => {
    if (!activePointers.has(e.pointerId)) return;
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activePointers.size >= 2) {
      const p = getPinchState();
      if (lastPinch && lastPinch.dist > 1) {
        const worldBefore = screenToWorld(lastPinch.midX, lastPinch.midY);
        cam.zoom = Math.max(cam.minZ, Math.min(cam.maxZ, cam.zoom * (p.dist / lastPinch.dist)));
        cam.x = worldBefore.x - (p.midX - window.innerWidth / 2) / cam.zoom;
        cam.y = worldBefore.y - (p.midY - window.innerHeight / 2) / (cam.zoom * Y_SCALE);
        clampCam();
      }
      lastPinch = p;
      return;
    }

    if (!isDragging || isPinching) return;
    const dx = e.clientX - dragStart.x, dy = e.clientY - dragStart.y;
    movedDist = Math.hypot(dx, dy);
    if (isDraggingGhost && ghost) {
      const w = screenToWorld(e.clientX, e.clientY);
      const [gw, gh] = getSize(ghost.type);
      ghost.tx = Math.floor(w.x / TILE - gw / 2 + 0.5);
      ghost.ty = Math.floor(w.y / TILE - gh / 2 + 0.5);
      ghost.valid = canPlaceBuilding(ghost.type, ghost.tx, ghost.ty, ghost.relocateId);
      updatePlaceBar();
    } else {
      cam.x = camStart.x - dx / cam.zoom;
      cam.y = camStart.y - dy / (cam.zoom * Y_SCALE);
      clampCam();
    }
  });
  function onPointerFinish(e) {
    if (!activePointers.has(e.pointerId)) return;
    activePointers.delete(e.pointerId);

    // If one finger lifts after a 2-finger pinch, seamlessly re-anchor pan without jumping
    if (activePointers.size === 1) {
      const rem = activePointers.values().next().value;
      isPinching = false; lastPinch = null;
      isDragging = true; isDraggingGhost = false; movedDist = 999;
      dragStart = { x: rem.x, y: rem.y }; camStart = { x: cam.x, y: cam.y };
      return;
    }

    const finishedPinch = wasPinching;
    const finishedGhost = isDraggingGhost;
    isDragging = false; isPinching = false; wasPinching = false; isDraggingGhost = false; lastPinch = null;
    if (finishedGhost || finishedPinch) return;
    if (e.type === 'pointerup' && movedDist < 8 && state) {
      if (state.rallyMode) {
        const w = screenToWorld(e.clientX, e.clientY);
        state.rallyPoint = { x: w.x, y: w.y };
        state.rallyMode = false;
        if (!state.namedAfterTutorial && isNight()) state.tutorialRallyDone = true;
        showToast('🚩 Bendera Rally dipasang! Penjaga akan berkumpul di sana saat siaga.');
        updateHUD();
        updateQuestBox();
        return;
      }
      handleMapClick(e.clientX, e.clientY);
    }
  }
  window.addEventListener('pointerup', onPointerFinish);
  window.addEventListener('pointercancel', onPointerFinish);
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    const worldBefore = screenToWorld(e.clientX, e.clientY);
    cam.zoom = Math.max(cam.minZ, Math.min(cam.maxZ, cam.zoom * (e.deltaY < 0 ? 1.12 : 0.89)));
    cam.x = worldBefore.x - (e.clientX - window.innerWidth / 2) / cam.zoom;
    cam.y = worldBefore.y - (e.clientY - window.innerHeight / 2) / (cam.zoom * Y_SCALE);
    clampCam();
  }, { passive: false });

  function startGhost(type, relocateId = null) {
    const tx = Math.floor(cam.x / TILE), ty = Math.floor(cam.y / TILE);
    ghost = { type, tx, ty, relocateId, valid: canPlaceBuilding(type, tx, ty, relocateId) };
    updatePlaceBar();
  }
  function updatePlaceBar() {
    const bar = document.getElementById('placeBar');
    if (!ghost) { bar.style.display = 'none'; return; }
    bar.style.display = 'flex';
    document.getElementById('placeInfo').textContent = `${D.BUILDINGS[ghost.type].ico} ${D.BUILDINGS[ghost.type].name} — ${ghost.valid ? 'Lokasi Valid ✅' : 'Lokasi Tidak Cocok ❌'}`;
    document.getElementById('confirmPlaceBtn').disabled = !ghost.valid;
  }
  document.getElementById('confirmPlaceBtn').onclick = () => {
    if (!ghost || !ghost.valid) return;
    if (ghost.relocateId) {
      const b = state.buildings.find(x => x.id === ghost.relocateId);
      if (b) { b.x = ghost.tx; b.y = ghost.ty; showToast('Bangunan berhasil dipindahkan!'); }
      ghost = null; updatePlaceBar(); return;
    }
    const def = D.BUILDINGS[ghost.type];
    const cost = getCostForLevel(ghost.type, 1);
    const coinCost = def.coinCost || 0;
    if (coinCost > 0 && state.coins < coinCost) { showToast('Koin tidak cukup!'); return; }
    if (coinCost > 0) state.coins -= coinCost;
    const isInstant = def.isDecor;
    const placedType = ghost.type, placedX = ghost.tx, placedY = ghost.ty;
    state.buildings.push({
      id: state.nextId++, type: placedType, x: placedX, y: placedY, lv: 1,
      hp: 120, maxHp: 120,
      built: isInstant,
      buildProg: isInstant ? 1 : 0,
      needed: isInstant ? {} : { ...cost },
      delivered: {},
      spent: {}
    });
    if (window.TNS_AUDIO) window.TNS_AUDIO.play('place');
    showToast(`📐 Blueprint ${def.name} diletakkan!`);
    updateQuestBox();

    // Auto-Continue Road in the same direction!
    if (placedType === 'road') {
      if (lastRoadPos) {
        const ddx = placedX - lastRoadPos[0], ddy = placedY - lastRoadPos[1];
        if (Math.abs(ddx) + Math.abs(ddy) === 1) lastRoadDir = [ddx, ddy];
      }
      lastRoadPos = [placedX, placedY];
      const nx = placedX + lastRoadDir[0], ny = placedY + lastRoadDir[1];
      ghost = { type: 'road', tx: nx, ty: ny, relocateId: null, valid: canPlaceBuilding('road', nx, ny) };
      updatePlaceBar();
    } else {
      lastRoadPos = null;
      ghost = null; updatePlaceBar();
    }
  };
  document.getElementById('cancelPlaceBtn').onclick = () => { ghost = null; updatePlaceBar(); };

  function handleMapClick(sx, sy) {
    const w = screenToWorld(sx, sy);
    const tx = Math.floor(w.x / TILE), ty = Math.floor(w.y / TILE);

    // Move Ghost Preview!
    if (ghost) {
      ghost.tx = tx; ghost.ty = ty;
      ghost.valid = canPlaceBuilding(ghost.type, tx, ty, ghost.relocateId);
      updatePlaceBar();
      return;
    }

    // Hide floating Singkirkan button on any click
    const clearBtn = document.getElementById('clearPropBtn');
    clearBtn.style.display = 'none';
    window._selectedProp = null;

    // Click Waiting Recruit Survivor NPC near Bonfire (with golden ? badge!)
    if (state.pendingRecruit && typeof state.pendingRecruit.x === 'number' && dist(w.x, w.y, state.pendingRecruit.x, state.pendingRecruit.y) < 22) {
      openRecruitModal();
      return;
    }

    // Click Villager
    const clickedV = state.villagers.find(v => !v.dead && !v.sheltered && dist(w.x, w.y, v.x, v.y) < 18);
    if (clickedV) { openVillagerModal(clickedV.id); return; }

    // Click Multi-Tile Building
    const clickedB = state.buildings.find(b => {
      const [bw, bh] = getSize(b.type);
      return tx >= b.x && tx < b.x + bw && ty >= b.y && ty < b.y + bh;
    });
    if (clickedB) { openBuildingModal(clickedB.id); return; }

    // Click Tree or Rock -> show clean floating "Singkirkan" button!
    const clickedProp = state.map.props.find(p =>
      (p.kind === 'tree' || p.kind === 'rock') && !p.clearing &&
      dist(w.x, w.y, (p.x + 0.5) * TILE, (p.y + 0.5) * TILE) < 18
    );
    if (clickedProp) {
      window._selectedProp = clickedProp;
      clearBtn.style.left = `${Math.min(window.innerWidth - 110, Math.max(12, sx - 42))}px`;
      clearBtn.style.top = `${Math.max(54, sy - 42)}px`;
      clearBtn.style.display = 'block';
    }
  }
  document.getElementById('clearPropBtn').onclick = () => {
    const p = window._selectedProp;
    if (!p) return;
    document.getElementById('clearPropBtn').style.display = 'none';
    const label = p.kind === 'tree' ? 'pohon ini' : (p.kind === 'rock' ? 'batu ini' : 'tanaman ini');
    openConfirmModal('🪓 Singkirkan Objek?', `Yakin ingin menyingkirkan <strong>${label}</strong> dari peta?`, () => {
      p.clearing = true;
      window._selectedProp = null;
      showToast(`Warga akan menyingkirkan ${label}.`);
    }, 'Ya, Singkirkan', () => { window._selectedProp = null; });
  };

  // =========================================================
  // 6. TUTORIAL QUEST TRACKER & MODALS (Opsi C: Relaxed Day 1 Flow)
  // =========================================================
  function getTutorialReqBuild() {
    if (!state || state.namedAfterTutorial) return null;
    if (!hasBuilt('bonfire')) return 'bonfire';
    if (!hasBuilt('tent')) return 'tent';
    if (!hasBuilt('woodcutter')) return 'woodcutter';
    if (!hasBuilt('hunter')) return 'hunter';
    return null;
  }

  function syncSpeedButtonsUI() {
    if (!state) return;
    const effectivePaused = state.speed === 0 || !!state.tutorialPaused;
    document.querySelectorAll('.speed-btn[data-spd]').forEach(b => {
      const spd = parseInt(b.dataset.spd, 10);
      b.classList.toggle('active', effectivePaused ? spd === 0 : spd === state.speed);
    });
  }

  function updateQuestBox() {
    if (!state) return;
    const box = document.getElementById('questBox');
    if (state.namedAfterTutorial) {
      box.style.display = 'none';
      state.tutorialPaused = false;
      syncSpeedButtonsUI();
      return;
    }
    box.style.display = 'block';
    if (!questMinimized) {
      box.classList.add('expanded');
      const minBtn = document.getElementById('questMinBtn');
      if (minBtn) minBtn.textContent = '−';
    }

    const bf = state.buildings.find(b => b.built && b.type === 'bonfire');
    const bpBf = state.buildings.find(b => b.type === 'bonfire');
    const tent = state.buildings.find(b => b.built && b.type === 'tent');
    const bpTent = state.buildings.find(b => b.type === 'tent');
    const wc = state.buildings.find(b => b.built && b.type === 'woodcutter');
    const bpWc = state.buildings.find(b => b.type === 'woodcutter');
    const ht = state.buildings.find(b => b.built && b.type === 'hunter');
    const bpHt = state.buildings.find(b => b.type === 'hunter');
    const hasGuard = bf && state.villagers.some(v => !v.dead && v.jobBuildingId === bf.id);
    const night = isNight();

    let text = '', sub = '';
    if (!bf) {
      text = '1. Bangun Api Ungun (🔥)';
      sub = bpBf
        ? `Warga sedang mengangkut kayu (${bpBf.delivered?.wood || 0}/${bpBf.needed?.wood || 8})...`
        : '⏸ JEDA — Klik 🏗️ Bangun → pilih Api Ungun → letakkan di daratan.';
      state.tutorialPaused = !bpBf;
    } else if (!tent) {
      text = '2. Bangun Tenda Kecil (⛺)';
      sub = bpTent ? 'Warga sedang membangun Tenda Kecil...' : '⏸ JEDA — Klik 🏗️ Bangun → Tenda Kecil → letakkan di daratan.';
      state.tutorialPaused = !bpTent;
    } else if (!wc) {
      text = '3. Bangun Pos Penebang (🪓)';
      sub = bpWc ? 'Warga sedang membangun Pos Penebang...' : '⏸ JEDA — Klik 🏗️ Bangun → Pos Penebang untuk suplai kayu.';
      state.tutorialPaused = !bpWc;
    } else if (!ht) {
      text = '4. Bangun Pos Berburu (🏹)';
      sub = bpHt ? 'Warga sedang membangun Pos Berburu...' : '⏸ JEDA — Klik 🏗️ Bangun → Pos Berburu untuk daging & kulit.';
      state.tutorialPaused = !bpHt;
    } else if (!hasGuard) {
      text = '5. Tugaskan 1 Penjaga (⚔️)';
      sub = '⏸ JEDA — Ketuk Api Ungun di peta → tugaskan 1 warga sebagai Penjaga.';
      state.tutorialPaused = true;
    } else if (!night && !state.tutorialRallyDone) {
      text = '6. Menunggu Malam Tiba (🌇)';
      sub = 'Siapkan desa, menunggu malam tiba...';
      state.tutorialPaused = false;
    } else if (!state.tutorialRallyDone) {
      text = '7. Pasang Bendera Rally (🚩)';
      sub = '⏸ JEDA — Malam tiba! Ketuk Api Ungun → klik Bendera Rally → ketuk area di peta.';
      state.tutorialPaused = true;
    } else if (!state.tutorialAlertDone) {
      text = '8. Aktifkan Mode Siaga (⚔️)';
      sub = '⏸ JEDA — Siaga memaksa seluruh penduduk untuk bertahan dari serangan. Ketuk tombol Siaga di kanan atas!';
      state.tutorialPaused = true;
    } else {
      // Night alert tutorial completed on Day 1 -> let the night fight continue uninterrupted!
      // Camp naming modal opens calmly on Day 2 morning via onNewDay().
      box.style.display = 'none';
      state.tutorialBuildDone = true;
      state.tutorialPaused = false;
      syncSpeedButtonsUI();
      if (state.day >= 2 && !state.namedAfterTutorial && !state.namingModalShown) {
        state.namingModalShown = true;
        state.tutorialPaused = true;
        syncSpeedButtonsUI();
        openNameVillageModal();
      }
      return;
    }
    if (!state.tutorialBuildDone && hasBuilt('bonfire') && hasBuilt('tent') && hasBuilt('woodcutter') && hasBuilt('hunter')) {
      state.tutorialBuildDone = true;
    }
    document.getElementById('questText').textContent = text;
    document.getElementById('questSub').textContent = sub;
    syncSpeedButtonsUI();
  }

  function openNameVillageModal() {
    openModal(tr('camp_title', 'Kamp Ini Bertahan!'), `<div class="card">
      <div class="small" style="margin-bottom:8px;">${tr('camp_prompt', 'Berikan nama untuk kamp mu')}</div>
      <div class="row">
        <input type="text" id="villageNameInput" placeholder="${tr('camp_placeholder', 'Masukkan Nama Kamp')}" value="${state.villageName || ''}" maxlength="24" style="flex:1;background:#1e293b;border:1px solid #475569;color:#fff;padding:7px 10px;border-radius:8px;font-size:13px;" />
        <button class="btn btn-success" onclick="window._saveVillageName()">${tr('camp_start', 'Mulai')}</button>
      </div>
    </div>`);
  }
  window._saveVillageName = () => {
    const inp = document.getElementById('villageNameInput');
    if (inp && inp.value.trim()) state.villageName = inp.value.trim();
    else state.villageName = 'Kamp Penyintas';
    state.namedAfterTutorial = true;
    // Show goal popup after naming the camp!
    openModal(`🏡 ${state.villageName}`, `<div class="card" style="text-align:center;">
      <p style="margin:6px 0 12px;font-size:13px;line-height:1.5;">${tr('camp_sub', 'Perkuat desa dan bertahan dari serangan monster.')}</p>
      <button class="btn btn-success" onclick="window._finishCampIntro()">Siap!</button>
    </div>`);
  };
  window._finishCampIntro = () => {
    state.tutorialPaused = false;
    closeModal();
    syncSpeedButtonsUI();
    showToast(`🏡 Selamat memimpin ${state.villageName}!`);
  };

  function openProfileModal() {
    const alive = state.villagers.filter(v => !v.dead).length;
    const dead = state.villagers.filter(v => v.dead).length;
    const builtCount = state.buildings.filter(b => b.built).length;
    const zonesOpen = Object.values(state.unlockedZones || {}).filter(Boolean).length;
    const vcp = Math.round(getVillageCombatPower());
    openModal(`👤 Profil — ${state.villageName || 'Kamp Penyintas'}`, `
      <div class="card">
        <div class="small" style="margin-bottom:5px;">Nama Desa:</div>
        <div class="row">
          <input type="text" id="profNameInput" value="${state.villageName || 'Kamp Penyintas'}" maxlength="24" style="flex:1;background:#1e293b;border:1px solid #475569;color:#fff;padding:6px 9px;border-radius:8px;font-size:12px;" />
          <button class="btn" onclick="window._renameVillage()">Ganti</button>
        </div>
      </div>
      <div class="card grid-2">
        <div class="small">📅 Hari Bertahan: <strong style="color:#fff;">Hari ${state.day}</strong></div>
        <div class="small">🏆 Rekor Terbaik: <strong style="color:#fde047;">Hari ${Math.max(state.maxDayReached || 1, state.day)}</strong></div>
        <div class="small">🔥 Mode: <strong style="color:#fbbf24;">${D.DIFFICULTIES[state.difficulty].name}</strong></div>
        <div class="small">🌤️ Cuaca: <strong style="color:#93c5fd;">${state.weather === 'storm' ? '⛈️ ' + tr('w_storm', 'Badai') : (state.weather === 'rain' ? '🌧️ ' + tr('w_rain', 'Hujan') : '☀️ ' + tr('w_clear', 'Cerah'))}</strong></div>
        <div class="small">👥 Populasi: <strong style="color:#fff;">${alive}/${getPopCap()}</strong> (Gugur: ${dead})</div>
        <div class="small">🏗️ Bangunan Berdiri: <strong style="color:#fff;">${builtCount}</strong></div>
        <div class="small">🌉 Zona Terbuka: <strong style="color:#fff;">${zonesOpen}/3</strong></div>
        <div class="small">⚔️ Kekuatan Desa: <strong style="color:#38bdf8;">${vcp}</strong></div>
        <div class="small">🐺 Monster Kalah: <strong style="color:#fff;">${state.monstersKilled || 0}</strong></div>
        <div class="small">👑 Bos Kalah: <strong style="color:#f472b6;">${state.bossesKilled || 0}</strong></div>
        <div class="small">🪙 Koin: <strong style="color:#fde047;">${state.coins}</strong></div>
      </div>
      <div class="row" style="margin-top:4px;gap:6px;flex-wrap:wrap;">
        <button class="btn" style="flex:1;" onclick="window._openSettingsFromProfile()">⚙️ Pengaturan</button>
        <button class="btn btn-sec" style="flex:1;" onclick="window._openSaveFromProfile()">💾 Save & Load</button>
        <button class="btn btn-danger" onclick="window._confirmMainMenu()">Menu Utama</button>
      </div>
    `);
  }
  function openInGameSettingsModal() {
    const langLabel = (D.LANGUAGES && D.LANGUAGES[curLang]?.label) || curLang.toUpperCase();
    const qKey = curQuality === 'low' ? 'q_low' : (curQuality === 'high' ? 'q_high' : 'q_med');
    const qualLabel = tr(qKey, (D.QUALITY_PRESETS && D.QUALITY_PRESETS[curQuality]?.label) || curQuality);
    const sndOn = window.TNS_AUDIO ? window.TNS_AUDIO.isEnabled() : true;
    const mv = window.TNS_AUDIO && window.TNS_AUDIO.getMusicVol ? Math.round(window.TNS_AUDIO.getMusicVol() * 100) : 65;
    const sv = window.TNS_AUDIO && window.TNS_AUDIO.getSfxVol ? Math.round(window.TNS_AUDIO.getSfxVol() * 100) : 85;
    openModal(`⚙️ ${tr('options', 'Pengaturan')}`, `
      <div class="card row" style="justify-content:space-between;">
        <span>${tr('lang', 'BAHASA')}</span>
        <button class="btn btn-sec" onclick="window._igCycleLang()">${langLabel}</button>
      </div>
      <div class="card row" style="justify-content:space-between;">
        <span>${tr('quality', 'GRAFIK')}</span>
        <button class="btn btn-sec" onclick="window._igCycleQual()">${qualLabel}</button>
      </div>
      <div class="card row" style="justify-content:space-between;">
        <span>${tr('sound', 'SUARA')}</span>
        <button class="btn ${sndOn ? 'btn-success' : 'btn-danger'}" onclick="window._igToggleSnd()">${sndOn ? 'ON' : 'OFF'}</button>
      </div>
      <div class="card">
        <div class="row" style="justify-content:space-between;margin-bottom:4px;">
          <span class="small">${tr('music', 'MUSIK')}</span><strong id="igMusicPct" class="small">${mv}%</strong>
        </div>
        <input type="range" min="0" max="100" value="${mv}" style="width:100%;accent-color:#fbbf24;"
          oninput="window._igSetMusic(this.value)" />
      </div>
      <div class="card">
        <div class="row" style="justify-content:space-between;margin-bottom:4px;">
          <span class="small">${tr('sfx', 'SFX')}</span><strong id="igSfxPct" class="small">${sv}%</strong>
        </div>
        <input type="range" min="0" max="100" value="${sv}" style="width:100%;accent-color:#fbbf24;"
          oninput="window._igSetSfx(this.value)" onchange="if(window.TNS_AUDIO)window.TNS_AUDIO.play('click')" />
      </div>
      <button class="btn" style="width:100%;margin-top:4px;" onclick="window._backToProfile()">← Kembali ke Profil</button>
    `);
  }
  window._openSettingsFromProfile = openInGameSettingsModal;
  window._backToProfile = openProfileModal;
  window._igCycleLang = () => {
    const idx = LANG_ORDER.indexOf(curLang);
    curLang = LANG_ORDER[(idx + 1) % LANG_ORDER.length];
    localStorage.setItem('tns_lang', curLang);
    if (window.TNS_AUDIO) window.TNS_AUDIO.play('click');
    applySettingsUI(); openInGameSettingsModal();
  };
  window._igCycleQual = () => {
    const idx = QUALITY_ORDER.indexOf(curQuality);
    curQuality = QUALITY_ORDER[(idx + 1) % QUALITY_ORDER.length];
    localStorage.setItem('tns_quality', curQuality);
    window.TNS_QUALITY = (D.QUALITY_PRESETS && D.QUALITY_PRESETS[curQuality]) || { dprCap: 1.5, particles: 0.75, shadows: true, fpsCap: 0 };
    if (window.TNS_AUDIO) window.TNS_AUDIO.play('click');
    applySettingsUI(); if (typeof resize === 'function') resize(); openInGameSettingsModal();
  };
  window._igToggleSnd = () => {
    if (window.TNS_AUDIO) window.TNS_AUDIO.toggle();
    applySettingsUI(); openInGameSettingsModal();
  };
  window._igSetMusic = (val) => {
    const v = Math.max(0, Math.min(100, parseInt(val, 10) || 0));
    if (window.TNS_AUDIO && window.TNS_AUDIO.setMusicVol) window.TNS_AUDIO.setMusicVol(v / 100);
    const pct = document.getElementById('igMusicPct'); if (pct) pct.textContent = v + '%';
    const mainM = document.getElementById('optMusicVol'); if (mainM) mainM.value = String(v);
    const mainMP = document.getElementById('optMusicPct'); if (mainMP) mainMP.textContent = v + '%';
  };
  window._igSetSfx = (val) => {
    const v = Math.max(0, Math.min(100, parseInt(val, 10) || 0));
    if (window.TNS_AUDIO && window.TNS_AUDIO.setSfxVol) window.TNS_AUDIO.setSfxVol(v / 100);
    const pct = document.getElementById('igSfxPct'); if (pct) pct.textContent = v + '%';
    const mainS = document.getElementById('optSfxVol'); if (mainS) mainS.value = String(v);
    const mainSP = document.getElementById('optSfxPct'); if (mainSP) mainSP.textContent = v + '%';
  };
  window._renameVillage = () => {
    const inp = document.getElementById('profNameInput');
    if (inp && inp.value.trim()) { state.villageName = inp.value.trim(); showToast(`Nama desa diubah: ${state.villageName}`); openProfileModal(); }
  };
  window._openSaveFromProfile = () => openSaveModal();

  function startPlayUI() {
    document.getElementById('titleScreen').style.display = 'none';
    document.getElementById('hudTop').style.display = 'flex';
    document.getElementById('hudBottom').style.display = 'flex';
    document.getElementById('zoomControls').style.display = 'flex';
    updateHUD(); updateQuestBox();
  }

  function updateHUD() {
    if (!state) return;
    const dayIco = isNight() ? (state.weather === 'storm' ? '⛈️' : '🌙') : (state.weather === 'storm' ? '⛈️' : (state.weather === 'rain' ? '🌧️' : '☀️'));
    document.getElementById('dayBadge').textContent = `${dayIco} ${tr('day', 'Hari')} ${state.day}`;
    const hrs = Math.floor((state.timeInDay / D.DAY_SECONDS) * 24 + 6) % 24;
    const mins = Math.floor(((state.timeInDay / D.DAY_SECONDS) * 24 * 60) % 60);
    document.getElementById('clockBadge').textContent = `${String(hrs).padStart(2,'0')}:${String(mins).padStart(2,'0')}`;
    document.getElementById('popBadge').textContent = `👥 ${state.villagers.filter(v => !v.dead).length}`;
    document.getElementById('coinBadge').textContent = `🪙 ${state.coins}`;
    document.getElementById('callArmsBtn').classList.toggle('active', state.callToArms);
    const lowFoodWarn = (hasBuilt('hunter') || hasBuilt('cookhouse')) && state.inv.food < 4;
    document.getElementById('bagAlert').style.display = (lowFoodWarn || getStorageUsed() >= getStorageCap() * 0.95) ? 'block' : 'none';

    const vLvEl = document.getElementById('villageLvNum');
    const vRingEl = document.getElementById('villageLvRing') || document.getElementById('villageLvBtn');
    const vLv = state.villageLv || 1;
    if (vLvEl) vLvEl.textContent = vLv;
    const vNeed = (D.VILLAGE_LEVEL_EXP && D.VILLAGE_LEVEL_EXP[Math.min(D.VILLAGE_LEVEL_EXP.length - 1, vLv)]) || (vLv * 100);
    const vPct = Math.min(100, Math.round(((state.villageXp || 0) / Math.max(1, vNeed)) * 100));
    if (vRingEl) {
      vRingEl.style.setProperty('--xp', vPct + '%');
      vRingEl.style.setProperty('--exp-deg', Math.round((vPct / 100) * 360) + 'deg');
    }

    // Progressive Disclosure: Hide locked features until unlocked!
    document.getElementById('btnBag').style.display = (hasBuilt('tent') || hasBuilt('warehouse')) ? 'flex' : 'none';
    document.getElementById('btnCraft').style.display = (hasBuilt('workshop') || hasBuilt('blacksmith')) ? 'flex' : 'none';
    document.getElementById('btnTrade').style.display = hasBuilt('trade_port') ? 'flex' : 'none';
    document.getElementById('coinBadge').style.display = (state.coins > 0 || hasBuilt('trade_port')) ? 'flex' : 'none';
    const rallyQuickBtn = document.getElementById('rallyQuickBtn');
    if (rallyQuickBtn) {
      rallyQuickBtn.style.display = hasBuilt('bonfire') ? 'flex' : 'none';
      rallyQuickBtn.classList.toggle('active', !!state.rallyMode);
    }
  }

  function openModal(title, html) {
    document.getElementById('modalTitle').innerHTML = title;
    document.getElementById('modalBody').innerHTML = html;
    document.getElementById('modalBackdrop').classList.add('open');
  }
  function closeModal() { document.getElementById('modalBackdrop').classList.remove('open'); }
  const isNamingRequired = () => state && state.day >= 2 && state.namingModalShown && !state.namedAfterTutorial;
  document.getElementById('modalClose').onclick = () => { if (!isNamingRequired()) closeModal(); };
  document.getElementById('modalBackdrop').onclick = e => { if (e.target.id === 'modalBackdrop' && !isNamingRequired()) closeModal(); };

  // ZONE UNLOCK MODAL
  function openZoneModal(zid) {
    const z = D.ZONES[zid];
    const costStr = Object.entries(z.cost).map(([k, v]) => `${resIco(k)} ${v} ${D.RESOURCES[k].name}`).join(', ');
    const ok = canAfford(z.cost);
    openModal(`${z.ico} ${z.name}`, `<div class="card">
      <p class="small">${z.desc}</p>
      <div class="row" style="margin-top:10px;">
        <span class="small">Biaya: ${costStr}</span>
        <button class="btn" ${ok ? '' : 'disabled'} onclick="window._unlockZone('${zid}')">Bangun Jembatan</button>
      </div>
    </div>`);
  }
  window._unlockZone = (zid) => {
    const z = D.ZONES[zid];
    if (!canAfford(z.cost)) { if (window.TNS_AUDIO) window.TNS_AUDIO.play('error'); return; }
    payCost(z.cost);
    state.unlockedZones[zid] = true;
    if (window.TNS_AUDIO) window.TNS_AUDIO.play('unlock');
    closeModal();
    showToast(`🎉 ${z.name} selesai! Wilayah baru telah terbuka!`);
  };

  // BAG MODAL — ONLY show materials with qty > 0!
  function openBagModal() {
    const used = getStorageUsed(), cap = getStorageCap();
    let html = `<div class="card"><div class="row"><strong>Kapasitas Gudang</strong><span>${used} / ${cap}</span></div>
      <div class="bar-wrap" style="margin-top:5px;"><div class="bar-fill" style="width:${Math.min(100, used/cap*100)}%;background:${used>=cap?'#ef4444':'#22c55e'};"></div></div>
      <div class="small" style="margin-top:5px;">🪙 Koin: <strong>${state.coins}</strong> (Tanpa Batas)</div></div>`;
    let shown = 0;
    Object.entries(D.RESOURCES).forEach(([k, info]) => {
      const qty = Math.floor(state.inv[k] || 0);
      if (qty <= 0) return;
      shown++;
      html += `<div class="card row">
        <div><strong>${resIco(k)} ${info.name}</strong> <span class="tag">${qty}</span></div>
        <div class="row">
          <button class="btn btn-danger" onclick="window._askDiscard('${k}')">Buang</button>
        </div>
      </div>`;
    });
    if (shown === 0) {
      html += `<div class="card small" style="text-align:center;padding:16px;">Belum ada material di gudang.</div>`;
    }
    openModal('🎒 Tas & Penyimpanan Gudang', html);
  }
  window._askDiscard = (k) => {
    const qty = Math.floor(state.inv[k] || 0);
    if (qty <= 0) return;
    const info = D.RESOURCES[k];
    const defVal = Math.min(10, qty);
    openModal(`🗑️ Buang ${resIco(k)} ${info.name}`, `<div class="card">
      <div class="small" style="margin-bottom:8px;">Stok tersedia: <strong>${qty}</strong>. Pilih jumlah yang ingin dibuang:</div>
      <div class="row" style="gap:8px;align-items:center;justify-content:center;margin-bottom:10px;">
        <button class="btn btn-sec" onclick="window._stepDisc(-1,${qty})">−</button>
        <input type="number" id="discQtyInput" min="1" max="${qty}" value="${defVal}" style="width:76px;text-align:center;background:#1e293b;border:1px solid #475569;color:#fff;padding:6px;border-radius:8px;font-size:14px;" />
        <button class="btn btn-sec" onclick="window._stepDisc(1,${qty})">+</button>
        <button class="btn btn-sec" onclick="document.getElementById('discQtyInput').value=${qty}">Semua</button>
      </div>
      <div class="row" style="gap:8px;justify-content:flex-end;">
        <button class="btn btn-sec" onclick="window._reopenBag()">Batal</button>
        <button class="btn btn-danger" onclick="window._confirmDiscard('${k}')">Buang</button>
      </div>
    </div>`);
  };
  window._stepDisc = (delta, maxQ) => {
    const inp = document.getElementById('discQtyInput');
    if (!inp) return;
    inp.value = String(Math.max(1, Math.min(maxQ, (parseInt(inp.value, 10) || 1) + delta)));
  };
  window._reopenBag = openBagModal;
  window._confirmDiscard = (k) => {
    const maxQ = Math.floor(state.inv[k] || 0);
    const val = Math.max(1, Math.min(maxQ, parseInt(document.getElementById('discQtyInput')?.value, 10) || 0));
    const info = D.RESOURCES[k];
    if (val <= 0 || maxQ <= 0) return;
    openConfirmModal('⚠️ Konfirmasi Buang', `Yakin membuang <strong>${val} ${resIco(k)} ${info.name}</strong>? Barang yang dibuang tidak dapat dikembalikan.`, () => {
      state.inv[k] = Math.max(0, (state.inv[k] || 0) - val);
      showToast(`🗑️ Membuang ${val} ${info.name}.`);
      openBagModal();
    }, 'Ya, Buang', () => openBagModal());
  };

  // Helper: Clear material breakdown rows with custom SVG image + name + have/need or delivered/need!
  function renderMatRows(costMap, deliveredMap = null) {
    return Object.entries(costMap || {}).map(([k, need]) => {
      const info = D.RESOURCES[k] || { name: k };
      const have = deliveredMap ? Math.min(need, Math.floor(deliveredMap[k] || 0)) : Math.floor(state.inv[k] || 0);
      const ok = have >= need;
      const col = ok ? '#4ade80' : '#f87171';
      return `<div class="row" style="justify-content:space-between;padding:2px 0;font-size:11.5px;">
        <span>${resIco(k)} ${info.name}</span>
        <strong style="color:${col};">${have} / ${need}${!deliveredMap && !ok ? ` (kurang ${need - have})` : ''}</strong>
      </div>`;
    }).join('');
  }

  // Upgrade Benefits Preview (shows exact before -> after stats!)
  function getUpgradePreview(b) {
    const def = D.BUILDINGS[b.type];
    const nextLv = b.lv + 1;
    const lines = [`HP Bangunan: ${b.maxHp} → ${120 + nextLv * 45}`];
    if (b.type === 'tent') {
      lines.push(`Penyimpanan: +${40 + b.lv * 25} → +${40 + nextLv * 25}`);
      lines.push(`Hunian: ${1 + b.lv} → ${1 + nextLv} warga`);
    } else if (b.type === 'hut') {
      lines.push(`Hunian: ${b.lv * 2} → ${nextLv * 2} warga`);
      lines.push(`Pemulihan HP/Energi: +${8 + b.lv * 5}/dtk → +${8 + nextLv * 5}/dtk`);
    } else if (b.type === 'warehouse') {
      lines.push(`Penyimpanan: +${b.lv * 150} → +${nextLv * 150}`);
    } else if (b.type === 'woodcutter') {
      lines.push(`Penyimpanan: +${b.lv * 25} → +${nextLv * 25}`);
    } else if (b.type === 'road') {
      const spds = [0, 15, 30, 45, 65, 85];
      lines.push(`Kecepatan jalan: +${spds[b.lv] || 85}% → +${spds[nextLv] || 85}%`);
    } else if (b.type === 'bonfire') {
      lines.push(`Penjaga: ${1 + b.lv} → ${1 + nextLv}`);
      lines.push(`Radius cahaya malam bertambah`);
    } else if (b.type === 'wall') {
      lines.push(nextLv === 4 ? `Upgrade visual: Benteng Batu Bata` : (nextLv === 8 ? `Upgrade visual: Benteng Meteor` : `Ketahanan tembok meningkat`));
    } else if (b.type === 'cookhouse') {
      const mNow = 1 + Math.floor((b.lv - 1) / 2), mNxt = 1 + Math.floor((nextLv - 1) / 2);
      if (mNxt > mNow) lines.push(`Hasil Daging/Ikan: ${mNow} → ${mNxt} makanan`);
      if (nextLv === 4) lines.push(`Hasil Tepung: 2 → 3 • Gandum: 1 → 2`);
    } else if (b.type === 'mine') {
      if (nextLv === 3) lines.push(`Membuka galian: Bijih Besi`);
      if (nextLv === 5) lines.push(`Membuka galian: Serpihan Meteor`);
    } else if (b.type === 'smelter' && nextLv === 4) {
      lines.push(`Membuka leburan: Baja`);
    } else if (b.type === 'apothecary' && nextLv === 3) {
      lines.push(`Membuka racikan: Botol Racun`);
    } else if (b.type === 'trade_port') {
      lines.push(`Pendapatan koin: ${5 * b.lv} → ${5 * nextLv}/siklus`);
    } else if (b.type === 'infirmary') {
      lines.push(`Pemulihan pasien: +${16 + b.lv * 6}/dtk → +${16 + nextLv * 6}/dtk`);
    }
    if (def.workers > 0 && b.type !== 'bonfire') {
      const wNow = def.workers + Math.floor((b.lv - 1) / 2);
      const wNxt = def.workers + Math.floor((nextLv - 1) / 2);
      if (wNxt > wNow) lines.push(`Jumlah pekerja: ${wNow} → ${wNxt}`);
      lines.push(`Kecepatan & hasil produksi meningkat`);
    }
    return lines;
  }

  // BUILD MODAL (Only show unlocked buildings; locked to tutorial step during Steps 1-4!)
  function openBuildModal() {
    const reqTut = getTutorialReqBuild();
    let html = reqTut ? `<div class="small" style="color:#fbbf24;margin-bottom:8px;">📜 Ikuti Panduan Awal: bangun <strong>${D.BUILDINGS[reqTut].ico} ${D.BUILDINGS[reqTut].name}</strong> terlebih dahulu.</div>` : '';
    html += `<div class="grid-2">`;
    Object.entries(D.BUILDINGS).forEach(([type, def]) => {
      if (!isBuildingUnlocked(type)) return; // Hide locked buildings!
      const count = state.buildings.filter(b => b.type === type).length;
      const cost = getCostForLevel(type, 1);
      const costStr = def.coinCost ? `🪙 ${def.coinCost}` : Object.entries(cost).map(([k, v]) => `${resIco(k)}${v}`).join(' ');
      const effMax = getEffectiveMaxCount(type);
      const capStr = effMax >= 9999 ? '∞' : `${count}/${effMax}`;
      const tutAllowed = !reqTut || type === reqTut;
      const ok = tutAllowed && count < effMax && (!def.coinCost || state.coins >= def.coinCost);
      html += `<div class="card" style="${!tutAllowed ? 'opacity:0.45;' : (reqTut === type ? 'border-color:#fbbf24;' : '')}">
        <div class="row"><strong>${def.ico} ${def.name}</strong><span class="small">${capStr}</span></div>
        <div class="small" style="margin:4px 0 6px;">${def.desc}</div>
        <div class="row">
          <span class="small">${costStr}</span>
          <button class="btn" ${ok ? '' : 'disabled'} onclick="window._pickBuild('${type}')">${tutAllowed ? 'Pilih' : 'Terkunci'}</button>
        </div>
      </div>`;
    });
    html += `</div>`;
    openModal('🏗️ Bangun', html);
  }
  window._pickBuild = (type) => { closeModal(); startGhost(type); };

  // BUILDING INSPECT MODAL
  function openBuildingModal(bid) {
    const b = state.buildings.find(x => x.id === bid);
    if (!b) return;
    const def = D.BUILDINGS[b.type];
    const diff = D.DIFFICULTIES[state.difficulty];
    const nextCost = b.lv < def.maxLv ? getCostForLevel(b.type, b.lv + 1) : null;
    let statusBox = '';
    if (!b.built) {
      const needMap = b.needed || {};
      const delMap = b.delivered || {};
      const allDel = Object.keys(needMap).every(k => (delMap[k] || 0) >= needMap[k]);
      const pct = allDel ? Math.round((b.buildProg || 0) * 100) : 0;
      statusBox = `<div class="card" style="background:rgba(15,23,42,0.55);border-color:${b.paused ? 'rgba(148,163,184,0.45)' : 'rgba(56,189,248,0.45)'};margin-top:8px;">
        <div class="row"><strong style="font-size:12px;">${b.paused ? '⏸️ Dijeda' : (allDel ? `🔨 Membangun (${pct}%)` : '🚚 Mengantar Material')}</strong>
          <span style="display:flex;gap:5px;">
            <button class="btn btn-sec" onclick="window._togglePauseBld(${b.id})">${b.paused ? '▶️ Lanjut' : '⏸️ Jeda'}</button>
            <button class="btn btn-danger" onclick="window._cancelBuild(${b.id})">❌ Batalkan</button>
          </span></div>
        <div style="margin-top:6px;">${renderMatRows(needMap, delMap) || '<div class="small">Menunggu pekerja menyelesaikan konstruksi...</div>'}</div>
        <div class="bar-wrap" style="margin-top:6px;"><div class="bar-fill" style="width:${pct}%;background:${b.paused ? '#64748b' : '#22c55e'};"></div></div>
      </div>`;
    } else if (b.upgrading) {
      const upNeed = b.upNeeded || {};
      const upDel = b.upDelivered || {};
      const allDel = Object.keys(upNeed).every(k => (upDel[k] || 0) >= upNeed[k]);
      const pct = allDel ? Math.round((b.upgradeProg || 0) * 100) : 0;
      statusBox = `<div class="card" style="background:rgba(15,23,42,0.55);border-color:${b.paused ? 'rgba(148,163,184,0.45)' : 'rgba(245,158,11,0.45)'};margin-top:8px;">
        <div class="row"><strong style="font-size:12px;">${b.paused ? '⏸️ Upgrade Dijeda' : `🔨 Upgrade ke Lv ${b.lv + 1} (${allDel ? pct + '%' : 'Antar Material'})`}</strong>
          <span style="display:flex;gap:5px;">
            <button class="btn btn-sec" onclick="window._togglePauseBld(${b.id})">${b.paused ? '▶️ Lanjut' : '⏸️ Jeda'}</button>
            <button class="btn btn-danger" onclick="window._cancelUp(${b.id})">❌ Batalkan</button>
          </span></div>
        <div style="margin-top:6px;">${renderMatRows(upNeed, upDel) || '<div class="small">Menunggu pekerja menyelesaikan upgrade...</div>'}</div>
        <div class="bar-wrap" style="margin-top:6px;"><div class="bar-fill" style="width:${pct}%;background:${b.paused ? '#64748b' : '#f59e0b'};"></div></div>
        <div class="small" style="margin-top:4px;opacity:0.78;">*Produksi berhenti sementara — pekerja bangunan ini ikut membantu upgrade.</div>
      </div>`;
    } else if (nextCost && b.built) {
      const perks = getUpgradePreview(b);
      statusBox = `<div class="card" style="background:rgba(15,23,42,0.45);border-color:rgba(56,189,248,0.3);margin-top:8px;">
        <div class="small" style="color:#7dd3fc;font-weight:700;margin-bottom:3px;">⬆️ Keuntungan Lv ${b.lv} → Lv ${b.lv + 1}:</div>
        <div class="small" style="line-height:1.45;">${perks.map(p => `• ${p}`).join('<br>')}</div>
        <div class="small" style="color:#fde68a;font-weight:700;margin:7px 0 3px;">📦 Kebutuhan Material (Gudang / Butuh):</div>
        ${renderMatRows(nextCost)}
        <div class="small" style="margin-top:4px;opacity:0.72;">*Pekerja akan mengantar material & mengerjakan upgrade.</div>
      </div>`;
    }
    let html = `<div class="card">
      <div class="row"><strong>${def.ico} ${def.name} (Lv ${b.lv})</strong><span class="tag">HP ${Math.ceil(b.hp)}/${b.maxHp}</span></div>
      <p class="small" style="margin:5px 0;">${def.desc}</p>
      ${statusBox}
      <div class="row" style="margin-top:8px;">
        ${nextCost && b.built && !b.upgrading ? `<button class="btn" onclick="window._upBld(${b.id})">⬆️ Upgrade ke Lv ${b.lv + 1}</button>` : (!nextCost ? `<span class="tag">Level Maksimal</span>` : '')}
        ${(!b.built || b.upgrading) && !b.paused ? `<button class="btn btn-success" onclick="window._prioBuild(${b.id})">${b.priorityBuild ? '⭐ Prioritas Aktif' : '⭐ Prioritas Pekerja'}</button>` : ''}
        ${b.type === 'bonfire' && b.built ? `<button class="btn btn-sec" onclick="window._startRally()">🚩 Bendera Rally</button>` : ''}
        ${b.type === 'wall' && b.built && b.hp < b.maxHp ? `<button class="btn btn-success" onclick="window._prioRepairWalls()">🔧 Prioritas Perbaikan (Semua Dinding)</button>` : ''}
        ${state.bossDefeated100 ? `<button class="btn btn-sec" onclick="window._relocBld(${b.id})">Pindahkan</button>` : ''}
        ${b.built && b.type !== 'bonfire' ? `<button class="btn btn-danger" onclick="window._delBld(${b.id})">Hancurkan (Refund ${Math.round(diff.refund*100)}%)</button>` : ''}
      </div>
    </div>`;
    if (def.workers > 0 && b.built) {
      const maxW = b.type === 'bonfire' ? (1 + b.lv) : (def.workers + Math.floor((b.lv - 1) / 2));
      const roleTitle = b.type === 'bonfire' ? 'Penjaga Jalan Kaki' : 'Pekerja';
      const assigned = state.villagers.filter(v => !v.dead && v.jobBuildingId === b.id);
      const avail = state.villagers.filter(v => !v.dead && !v.jobBuildingId);
      html += `<div class="card"><strong>${roleTitle} (${assigned.length}/${maxW})</strong>`;
      assigned.forEach(v => {
        html += `<div class="row" style="margin-top:5px;"><span>${v.gender==='M'?'👨':'👩'} ${v.name} (Lv ${v.lv})</span>
          <button class="btn btn-sec" onclick="window._job(${v.id},null,${b.id})">Lepas</button></div>`;
      });
      if (assigned.length < maxW) {
        if (avail.length > 0) {
          html += `<div class="small" style="margin-top:7px;">Tugaskan Warga (Belum Ada Job):</div>`;
          avail.forEach(v => {
            html += `<div class="row" style="margin-top:4px;"><span class="small">${v.gender==='M'?'👨':'👩'} ${v.name} (STR:${v.str} AGI:${v.agi} INT:${v.int})</span>
              <button class="btn btn-success" onclick="window._job(${v.id},${b.id},${b.id})">Tugaskan</button></div>`;
          });
        } else {
          html += `<div class="small" style="margin-top:7px;opacity:0.7;">Semua warga sudah memiliki pekerjaan.</div>`;
        }
      }
      html += `</div>`;
    }

    // Manual Resident Assignment for Tent & Hut!
    if ((b.type === 'tent' || b.type === 'hut') && b.built) {
      const maxRes = b.type === 'tent' ? (1 + b.lv) : (b.lv * 2);
      const residents = state.villagers.filter(v => !v.dead && v.homeBuildingId === b.id);
      const others = state.villagers.filter(v => !v.dead && !v.homeBuildingId);
      html += `<div class="card"><strong>🏠 Penghuni (${residents.length}/${maxRes})</strong>`;
      residents.forEach(v => {
        html += `<div class="row" style="margin-top:5px;"><span>${v.gender==='M'?'👨':'👩'} ${v.name}</span>
          <button class="btn btn-sec" onclick="window._home(${v.id},null,${b.id})">Keluarkan</button></div>`;
      });
      if (residents.length < maxRes) {
        if (others.length > 0) {
          html += `<div class="small" style="margin-top:7px;">Pilih Penghuni (Belum Punya Rumah):</div>`;
          others.forEach(v => {
            html += `<div class="row" style="margin-top:4px;"><span class="small">${v.gender==='M'?'👨':'👩'} ${v.name}</span>
              <button class="btn btn-success" onclick="window._home(${v.id},${b.id},${b.id})">Tinggal di Sini</button></div>`;
          });
        } else {
          html += `<div class="small" style="margin-top:7px;opacity:0.7;">Semua warga sudah memiliki rumah.</div>`;
        }
      }
      html += `</div>`;
    }
    openModal(`${def.ico} ${def.name}`, html);
  }
  window._home = (vid, bid, reopen) => {
    const v = state.villagers.find(x => x.id === vid);
    if (v) v.homeBuildingId = bid;
    openBuildingModal(reopen);
  };
  window._togglePauseBld = (bid) => {
    const b = state.buildings.find(x => x.id === bid);
    if (!b || (b.built && !b.upgrading)) return;
    b.paused = !b.paused;
    if (window.TNS_AUDIO) window.TNS_AUDIO.play('click');
    showToast(b.paused ? `⏸️ ${D.BUILDINGS[b.type].name} dijeda.` : `▶️ ${D.BUILDINGS[b.type].name} dilanjutkan.`);
    openBuildingModal(bid);
  };
  window._cancelBuild = (bid) => {
    const b = state.buildings.find(x => x.id === bid);
    if (!b || b.built) return;
    const def = D.BUILDINGS[b.type];
    openConfirmModal('⚠️ Batalkan Pembangunan?', `Yakin membatalkan <strong>${def.ico} ${def.name}</strong>? Semua material yang sudah diantar akan dikembalikan 100% ke Gudang.`, () => {
      if (b.delivered) {
        for (const [k, v] of Object.entries(b.delivered)) { if (v > 0) addResource(k, v); }
      }
      state.buildings = state.buildings.filter(x => x.id !== bid);
      showToast(`Pembangunan ${def.name} dibatalkan (material dikembalikan).`);
    }, 'Ya, Batalkan', () => openBuildingModal(bid));
  };
  window._upBld = (bid) => {
    const b = state.buildings.find(x => x.id === bid);
    if (!b || !b.built || b.upgrading) return;
    const cost = getCostForLevel(b.type, b.lv + 1);
    b.upgrading = true;
    b.paused = false;
    b.upgradeProg = 0;
    b.upNeeded = { ...cost };
    b.upDelivered = {};
    if (window.TNS_AUDIO) window.TNS_AUDIO.play('upgrade');
    showToast(`🔨 Upgrade ${D.BUILDINGS[b.type].name} dijadwalkan! Pekerja akan mengantar material.`);
    openBuildingModal(bid);
  };
  window._cancelUp = (bid) => {
    const b = state.buildings.find(x => x.id === bid);
    if (!b || !b.upgrading) return;
    const def = D.BUILDINGS[b.type];
    openConfirmModal('⚠️ Batalkan Upgrade?', `Yakin membatalkan upgrade <strong>${def.ico} ${def.name}</strong>? Semua material yang sudah diantar akan dikembalikan 100% ke Gudang.`, () => {
      if (b.upDelivered) {
        for (const [k, v] of Object.entries(b.upDelivered)) {
          if (v > 0) {
            addResource(k, v);
            if (b.spent && b.spent[k]) b.spent[k] = Math.max(0, b.spent[k] - v);
          }
        }
      }
      b.upgrading = false; b.paused = false; b.upgradeProg = 0; b.upNeeded = null; b.upDelivered = null; b.priorityBuild = false;
      showToast(`Upgrade ${def.name} dibatalkan (material dikembalikan).`);
      openBuildingModal(bid);
    }, 'Ya, Batalkan', () => openBuildingModal(bid));
  };
  window._delBld = (bid) => {
    const b = state.buildings.find(x => x.id === bid);
    if (!b) return;
    const def = D.BUILDINGS[b.type];
    const r = D.DIFFICULTIES[state.difficulty].refund;
    openConfirmModal('⚠️ Hancurkan Bangunan?', `Yakin menghancurkan <strong>${def.ico} ${def.name} (Lv ${b.lv})</strong>? Material kembali sebesar <strong>${Math.round(r * 100)}%</strong>.`, () => {
      for (const [k, v] of Object.entries(b.spent || {})) addResource(k, Math.floor(v * r));
      state.villagers.forEach(v => { if (v.jobBuildingId === bid) v.jobBuildingId = null; if (v.homeBuildingId === bid) v.homeBuildingId = null; });
      state.buildings = state.buildings.filter(x => x.id !== bid);
      if (window.TNS_AUDIO) window.TNS_AUDIO.play('error');
      showToast(`Bangunan dihancurkan (${Math.round(r * 100)}% material kembali).`);
    }, 'Ya, Hancurkan', () => openBuildingModal(bid));
  };
  window._relocBld = (bid) => {
    const b = state.buildings.find(x => x.id === bid);
    closeModal(); if (b) startGhost(b.type, b.id);
  };
  window._job = (vid, bid, reopen) => {
    const v = state.villagers.find(x => x.id === vid);
    if (v) v.jobBuildingId = bid;
    updateQuestBox();
    openBuildingModal(reopen);
  };

  // VILLAGERS & CHARACTER SHEET (v2.4: 2-col grid, filter tabs, LV UP badge, Lepas Tugas)
  let villagerListFilter = 'all';
  window._vFilter = (f) => { villagerListFilter = f; openVillagersListModal(); };
  window._openVList = () => openVillagersListModal();
  window._unJob = (vid) => {
    const v = state.villagers.find(x => x.id === vid);
    if (v && v.jobBuildingId) {
      const jb = state.buildings.find(b => b.id === v.jobBuildingId);
      v.jobBuildingId = null;
      if (window.TNS_AUDIO) window.TNS_AUDIO.play('click');
      showToast(`🔨 ${v.name} dilepas dari ${jb ? D.BUILDINGS[jb.type].name : 'tugas'}.`);
      updateQuestBox();
    }
    openVillagerModal(vid);
  };

  function openVillagersListModal() {
    const alive = state.villagers.filter(v => !v.dead);
    const cntFree = alive.filter(v => !v.jobBuildingId).length;
    const cntWork = alive.filter(v => !!v.jobBuildingId).length;
    const cntLvUp = alive.filter(v => v.statPts > 0).length;
    const cntHome = alive.filter(v => !v.homeBuildingId).length;

    let list = alive.slice();
    if (villagerListFilter === 'free') list = list.filter(v => !v.jobBuildingId);
    else if (villagerListFilter === 'work') list = list.filter(v => !!v.jobBuildingId);
    else if (villagerListFilter === 'lvup') list = list.filter(v => v.statPts > 0);

    // Always auto-sort villagers with statPts > 0 to the top!
    // In 'home' tab, sort homeless villagers right after lvUp so players immediately spot who needs a bed.
    list.sort((a, b) => {
      if ((b.statPts > 0 ? 1 : 0) !== (a.statPts > 0 ? 1 : 0)) return (b.statPts > 0 ? 1 : 0) - (a.statPts > 0 ? 1 : 0);
      if (villagerListFilter === 'home' && (!!a.homeBuildingId !== !!b.homeBuildingId)) return a.homeBuildingId ? 1 : -1;
      return a.id - b.id;
    });

    const tabs = [
      ['all', `Semua (${alive.length})`],
      ['free', `Bebas (${cntFree})`],
      ['work', `Bekerja (${cntWork})`],
      ['lvup', `Lv Up▲ (${cntLvUp})`],
      ['home', `Rumah${cntHome > 0 ? ` (${cntHome}⚠️)` : ''}`]
    ];
    let html = `<div class="v-tabs">${tabs.map(([k, lbl]) =>
      `<button class="v-tab ${villagerListFilter === k ? 'active' : ''}" onclick="window._vFilter('${k}')">${lbl}</button>`
    ).join('')}</div>`;

    if (list.length === 0) {
      html += `<div class="card small" style="text-align:center;padding:16px;">Tidak ada penduduk di kategori ini.</div>`;
    } else {
      html += `<div class="villager-grid">`;
      list.forEach(v => {
        const jb = v.jobBuildingId ? state.buildings.find(b => b.id === v.jobBuildingId) : null;
        const hb = v.homeBuildingId ? state.buildings.find(b => b.id === v.homeBuildingId) : null;
        const subLine = villagerListFilter === 'home'
          ? (hb ? `🏠 ${D.BUILDINGS[hb.type].name}` : `<span style="color:#fbbf24;">⚠️ Belum punya rumah</span>`)
          : (jb ? `${D.BUILDINGS[jb.type].ico} ${D.BUILDINGS[jb.type].name}` : '🔨 Bebas');
        const lvBadge = v.statPts > 0 ? ` <span class="lv-up-badge">▲ +${v.statPts}</span>` : '';
        const borderStyle = v.statPts > 0 ? 'border-color:rgba(74,222,128,0.55);' : '';
        html += `<div class="card" style="cursor:pointer;padding:8px 9px;${borderStyle}" onclick="window._openV(${v.id})">
          <div class="row" style="gap:4px;flex-wrap:nowrap;">
            <strong style="font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${v.gender==='M'?'👨':'👩'} ${v.name}</strong>
            <span style="display:flex;gap:3px;align-items:center;flex-shrink:0;"><span class="tag">Lv ${v.lv}</span>${lvBadge}</span>
          </div>
          <div class="small" style="margin-top:3px;">${subLine} • ${hb ? '🏠' : '⚠️'}</div>
          <div class="small" style="margin-top:3px;font-size:10px;">❤️${Math.round(v.hp)} ⚡${Math.round(v.energy)} 🍖${Math.round(v.hunger)}</div>
        </div>`;
      });
      html += `</div>`;
    }
    openModal(`👥 Daftar Penduduk (${alive.length}/${getPopCap()})`, html);
  }
  window._openV = (vid) => openVillagerModal(vid);

  window._renameV = (vid) => {
    const v = state.villagers.find(x => x.id === vid);
    if (!v) return;
    const safeVal = String(v.name || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
    openModal(`✏️ Ubah Nama Warga`, `<div class="card">
      <div class="small" style="margin-bottom:8px;">Masukkan nama baru untuk <strong>${safeVal}</strong> (maks 18 karakter, tidak boleh sama dengan warga lain):</div>
      <div class="row" style="gap:8px;">
        <input type="text" id="renameVInput" value="${safeVal}" maxlength="18" style="flex:1;background:#1e293b;border:1px solid #475569;color:#fff;padding:7px 10px;border-radius:8px;font-size:13px;" />
        <button class="btn btn-success" onclick="window._saveVName(${v.id})">Simpan</button>
      </div>
      <div style="margin-top:8px;text-align:right;"><button class="btn btn-sec" onclick="window._openV(${v.id})">Batal</button></div>
    </div>`);
  };
  window._saveVName = (vid) => {
    const v = state.villagers.find(x => x.id === vid);
    if (!v) return;
    const inp = document.getElementById('renameVInput');
    const clean = (inp ? inp.value : '').trim().replace(/\s+/g, ' ').slice(0, 18);
    if (!clean) { showToast('⚠️ Nama tidak boleh kosong.'); return; }
    const dup = state.villagers.some(o => o.id !== vid && (o.name || '').trim().toLowerCase() === clean.toLowerCase());
    if (dup) { showToast(`⚠️ Nama "${clean}" sudah dipakai warga lain!`); return; }
    const oldName = v.name;
    v.name = clean;
    if (window.TNS_AUDIO) window.TNS_AUDIO.play('click');
    showToast(`✏️ ${oldName} sekarang bernama ${v.name}!`);
    openVillagerModal(vid);
  };

  function openVillagerModal(vid) {
    const v = state.villagers.find(x => x.id === vid);
    if (!v) return;
    const jb = v.jobBuildingId ? state.buildings.find(b => b.id === v.jobBuildingId) : null;
    const hb = v.homeBuildingId ? state.buildings.find(b => b.id === v.homeBuildingId) : null;
    let html = `<div class="row" style="margin-bottom:6px;">
      <button class="btn btn-sec" onclick="window._openVList()">← Daftar Penduduk</button>
      <button class="btn btn-sec" onclick="window._renameV(${v.id})">✏️ Ubah Nama</button>
    </div>
    <div class="card">
      <div class="row"><strong>${v.gender==='M'?'👨':'👩'} ${v.name} (Lv ${v.lv})</strong><span class="tag">Poin Stat: ${v.statPts}</span></div>
      <div class="small" style="margin:5px 0;">❤️ ${Math.round(v.hp)}/${v.maxHp} | ⚡ ${Math.round(v.energy)}% | 🍖 ${Math.round(v.hunger)}%</div>
      <div class="small" style="margin:3px 0;">Tugas: <strong>${jb ? D.BUILDINGS[jb.type].ico + ' ' + D.BUILDINGS[jb.type].name : '🔨 Pembangun Bebas'}</strong> • Rumah: <strong>${hb ? '🏠 ' + D.BUILDINGS[hb.type].name : '⚠️ Belum ada'}</strong></div>
      <div class="row" style="margin-top:7px;">
        <button class="btn btn-sec" ${v.statPts>0?'':'disabled'} onclick="window._stat(${v.id},'str')">STR ${v.str} (+)</button>
        <button class="btn btn-sec" ${v.statPts>0?'':'disabled'} onclick="window._stat(${v.id},'agi')">AGI ${v.agi} (+)</button>
        <button class="btn btn-sec" ${v.statPts>0?'':'disabled'} onclick="window._stat(${v.id},'int')">INT ${v.int} (+)</button>
      </div>
      <div class="row" style="margin-top:8px;">
        <button class="btn ${v.forceDefend?'btn-danger':'btn-sec'}" onclick="window._tDef(${v.id})">${v.forceDefend?'⚔️ Paksa Bertahan: AKTIF':'🛡️ Paksa Bertahan (Darurat)'}</button>
        ${jb ? `<button class="btn btn-sec" onclick="window._unJob(${v.id})">🔓 Lepas Tugas</button>` : ''}
      </div>
    </div>`;
    ['main', 'armor', 'util'].forEach(slot => {
      const lbl = slot === 'main' ? 'Alat / Senjata' : (slot === 'armor' ? 'Armor' : 'Utilitas');
      const cur = v.equip[slot] ? D.ITEMS[v.equip[slot]] : null;
      const avail = Object.entries(state.eqStock).filter(([ik, q]) => q > 0 && D.ITEMS[ik].slot === slot);
      html += `<div class="card"><div class="row"><strong>${lbl}:</strong> <span>${cur ? cur.ico + ' ' + cur.name : 'Kosong'}</span>
        ${cur ? `<button class="btn btn-sec" onclick="window._unEq(${v.id},'${slot}')">Lepas</button>` : ''}</div>
        <div class="row" style="margin-top:5px;">
          ${avail.length ? avail.map(([ik, q]) => `<button class="btn" onclick="window._eq(${v.id},'${slot}','${ik}')">${D.ITEMS[ik].ico} ${D.ITEMS[ik].name} (${q})</button>`).join('') : '<span class="small">Buat di Bengkel/Pandai Besi dulu.</span>'}
        </div></div>`;
    });
    openModal(`Kartu Warga — ${v.name}`, html);
  }
  window._stat = (vid, s) => { const v = state.villagers.find(x => x.id === vid); if (v && v.statPts > 0) { v[s]++; v.statPts--; openVillagerModal(vid); } };
  window._tDef = (vid) => { const v = state.villagers.find(x => x.id === vid); if (v) { v.forceDefend = !v.forceDefend; openVillagerModal(vid); } };
  window._eq = (vid, slot, ik) => {
    const v = state.villagers.find(x => x.id === vid);
    if (!v || !state.eqStock[ik]) return;
    if (v.equip[slot]) state.eqStock[v.equip[slot]] = (state.eqStock[v.equip[slot]] || 0) + 1;
    v.equip[slot] = ik; state.eqStock[ik] -= 1; openVillagerModal(vid);
  };
  window._unEq = (vid, slot) => {
    const v = state.villagers.find(x => x.id === vid);
    if (v && v.equip[slot]) { state.eqStock[v.equip[slot]] = (state.eqStock[v.equip[slot]] || 0) + 1; v.equip[slot] = null; openVillagerModal(vid); }
  };

  // CRAFT MODAL
  function openCraftModal() {
    let html = `<div class="grid-2">`;
    Object.entries(D.ITEMS).forEach(([ik, it]) => {
      const unlocked = hasBuilt(it.reqBld);
      const costStr = Object.entries(it.cost).map(([k, v]) => `${resIco(k)}${v}`).join(' ');
      const ok = unlocked && canAfford(it.cost);
      html += `<div class="card ${unlocked ? '' : 'locked'}">
        <div class="row"><strong>${it.ico} ${it.name}</strong><span class="tag">Stok: ${state.eqStock[ik]||0}</span></div>
        <div class="small" style="margin:3px 0 6px;">${unlocked ? costStr : '🔒 Butuh ' + D.BUILDINGS[it.reqBld].name}</div>
        <button class="btn" ${ok ? '' : 'disabled'} onclick="window._craft('${ik}')">Buat</button>
      </div>`;
    });
    html += `</div>`;
    openModal('⚒️ Craft Peralatan & Senjata', html);
  }
  window._craft = (ik) => {
    const it = D.ITEMS[ik];
    if (!canAfford(it.cost)) { if (window.TNS_AUDIO) window.TNS_AUDIO.play('error'); return; }
    payCost(it.cost);
    if (window.TNS_AUDIO) window.TNS_AUDIO.play('craft');
    if (!state.craftQueue) state.craftQueue = [];
    const hasCraftSynergy = state.buildings.some(b =>
      b.built && (b.type === 'workshop' || b.type === 'blacksmith') &&
      state.buildings.some(w => w.built && w.type === 'warehouse' && dist(b.x, b.y, w.x, w.y) <= 6)
    );
    const craftTime = Math.max(2, Math.round((5 + (it.tier || 1) * 3) * (hasCraftSynergy ? 0.8 : 1.0) * 10) / 10);
    state.craftQueue.push({ itemKey: ik, prog: 0, time: craftTime });
    showToast(`⚒️ Mulai menempa ${it.name} (${craftTime} dtk${hasCraftSynergy ? ' • Sinergi Gudang +20%' : ''})...`);
    openCraftModal();
  };

  // TRADE PORT MODAL
  function openTradeModal() {
    const hasPort = hasBuilt('trade_port');
    let html = hasPort ? `<div class="card"><strong>🪙 Koin Desa: ${state.coins}</strong> <span class="small">(Tanpa Batas)</span></div>`
      : `<div class="card" style="border-color:#ef4444;">⚠️ Bangun <strong>Pelabuhan Dagang</strong> di Pantai Selatan untuk barter & jual-beli Koin!</div>`;
    const offers = [
      { label: 'Jual 10 Kayu → 15 Koin', give: { wood: 10 }, getCoin: 15 },
      { label: 'Jual 10 Batu → 20 Koin', give: { stone: 10 }, getCoin: 20 },
      { label: 'Jual 5 Batu Bata → 35 Koin', give: { brick: 5 }, getCoin: 35 },
      { label: 'Beli 10 Makanan Matang (25 Koin)', coin: 25, getRes: { food: 10 } },
      { label: 'Beli 5 Besi (45 Koin)', coin: 45, getRes: { iron: 5 } },
      { label: 'Beli 1 Serpihan Meteor (90 Koin)', coin: 90, getRes: { meteor: 1 } }
    ];
    offers.forEach((o, i) => {
      const ok = hasPort && canAfford(o.give || {}, o.coin || 0);
      html += `<div class="card row"><span>${o.label}</span><button class="btn" ${ok?'':'disabled'} onclick="window._trade(${i})">Tukar</button></div>`;
    });
    window._tradeOffers = offers;
    openModal('⛵ Pelabuhan Dagang & Barter', html);
  }
  window._trade = (i) => {
    const o = window._tradeOffers[i];
    if (!canAfford(o.give || {}, o.coin || 0)) return;
    payCost(o.give || {}, o.coin || 0);
    if (o.getCoin) state.coins += o.getCoin;
    if (o.getRes) Object.entries(o.getRes).forEach(([k, v]) => addResource(k, v));
    showToast('Transaksi berhasil!'); openTradeModal();
  };

  // SAVE MODAL
  function openSaveModal() {
    let html = `<div class="small">Auto-Save berjalan otomatis setiap pagi. Manual Save kapan saja di 5 slot berikut:</div>`;
    for (let i = 1; i <= 5; i++) {
      const m = getSlotMeta(i);
      html += `<div class="slot-item">
        <div><strong>Slot ${i}</strong> ${m ? `<span class="tag">Hari ${m.day} • ${D.DIFFICULTIES[m.difficulty].name}</span>` : '<span class="small">Kosong</span>'}
          <div class="small">${m ? `👥 ${m.pop} warga • ${m.savedAt}` : 'Belum ada data'}</div></div>
        <div class="row">
          <button class="btn" onclick="window._mSave(${i})">Simpan</button>
          ${m ? `<button class="btn btn-sec" onclick="window._mLoad(${i})">Muat</button>` : ''}
        </div>
      </div>`;
    }
    html += `<div class="row" style="margin-top:8px;gap:8px;flex-wrap:wrap;">
      <button class="btn btn-success" onclick="window._exportSave()">${tr('export_save', '📥 Ekspor Save (.json)')}</button>
      <button class="btn btn-sec" onclick="window._importSave()">${tr('import_save', '📤 Impor Save (.json)')}</button>
      <button class="btn btn-danger" onclick="window._confirmMainMenu()">Menu Utama</button>
    </div>`;
    openModal('💾 Save & Load (5 Slot)', html);
  }
  window._mSave = (n) => { saveToSlot(n); openSaveModal(); };
  window._mLoad = (n) => { closeModal(); loadFromSlot(n); };
  window._exportSave = () => {
    if (!state) { showToast('Tidak ada data game aktif.'); return; }
    try {
      const payload = { version: '2.1.0', exportedAt: new Date().toISOString(), state };
      const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const safeName = (state.villageName || 'desa').replace(/[^a-z0-9_-]/gi, '_');
      a.href = url;
      a.download = `tns_${safeName}_day${state.day}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      if (window.TNS_AUDIO) window.TNS_AUDIO.play('coin');
      showToast('📥 File save berhasil diunduh!');
    } catch {
      if (window.TNS_AUDIO) window.TNS_AUDIO.play('error');
      showToast('Gagal mengekspor save.');
    }
  };
  window._importSave = () => {
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = '.json,application/json';
    inp.onchange = () => {
      const file = inp.files && inp.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result || ''));
          const imported = parsed && parsed.state ? parsed.state : parsed;
          if (!imported || !Array.isArray(imported.villagers) || !Array.isArray(imported.buildings) || !imported.map) {
            throw new Error('Invalid save format');
          }
          state = imported;
          const targetSlot = state.slot >= 1 && state.slot <= 5 ? state.slot : 1;
          state.slot = targetSlot;
          saveToSlot(targetSlot, true);
          const bf = state.buildings.find(b => b.type === 'bonfire');
          if (bf) { cam.x = (bf.x + 0.5) * TILE; cam.y = (bf.y + 0.5) * TILE; }
          closeModal();
          startPlayUI();
          updateQuestBox();
          if (window.TNS_AUDIO) window.TNS_AUDIO.play('unlock');
          showToast(`📤 Save diimpor ke Slot ${targetSlot} — Hari ${state.day}!`);
        } catch {
          if (window.TNS_AUDIO) window.TNS_AUDIO.play('error');
          showToast('File save tidak valid atau rusak.');
        }
      };
      reader.readAsText(file);
    };
    inp.click();
  };

  // =========================================================
  // 7. BUTTONS & TITLE SCREEN
  // =========================================================
  document.querySelectorAll('.speed-btn[data-spd]').forEach(btn => {
    btn.onclick = () => {
      const targetSpd = parseInt(btn.dataset.spd, 10);
      if (state && state.tutorialPaused && targetSpd > 0) {
        showToast('⏸ Ikuti perintah Panduan Awal terlebih dahulu untuk melanjutkan waktu!');
        syncSpeedButtonsUI();
        return;
      }
      state.speed = targetSpd;
      syncSpeedButtonsUI();
    };
  });
  window._prioBuild = (bid) => {
    const b = state.buildings.find(x => x.id === bid);
    if (!b) return;
    b.priorityBuild = !b.priorityBuild;
    showToast(b.priorityBuild ? `⭐ Prioritas pembuatan aktif: ${D.BUILDINGS[b.type].name}` : 'Prioritas pembuatan dinonaktifkan.');
    openBuildingModal(bid);
  };
  window._startRally = () => {
    closeModal();
    state.rallyMode = true;
    if (window.TNS_AUDIO) window.TNS_AUDIO.play('rally');
    showToast('🚩 Ketuk lokasi di peta untuk memasang Bendera Rally!');
    updateHUD();
    updateQuestBox();
  };
  window._prioRepairWalls = () => {
    let count = 0;
    state.buildings.forEach(w => {
      if (w.type === 'wall' && w.built && w.hp < w.maxHp) { w.priorityRepair = true; count++; }
    });
    showToast(count > 0 ? `🔧 Prioritas perbaikan aktif untuk ${count} dinding rusak!` : 'Semua dinding sudah utuh.');
    closeModal();
  };
  document.getElementById('callArmsBtn').onclick = () => {
    state.callToArms = !state.callToArms;
    if (window.TNS_AUDIO) window.TNS_AUDIO.play(state.callToArms ? 'alert' : 'click');
    if (!state.namedAfterTutorial && state.tutorialRallyDone && isNight()) {
      state.tutorialAlertDone = true;
    }
    showToast(state.callToArms ? '⚔️ SIAGA DARURAT AKTIF!' : '🛡️ Siaga darurat dimatikan.');
    updateHUD();
    updateQuestBox();
  };
  document.getElementById('questBox').onclick = () => {
    const qb = document.getElementById('questBox');
    qb.classList.toggle('expanded');
    questMinimized = !qb.classList.contains('expanded');
    document.getElementById('questMinBtn').textContent = qb.classList.contains('expanded') ? '−' : '+';
  };
  document.getElementById('profileBtn').onclick = openProfileModal;
  const vLvBtnEl = document.getElementById('villageLvRing') || document.getElementById('villageLvBtn');
  if (vLvBtnEl) vLvBtnEl.onclick = () => {
    if (!state) return;
    const vlv = state.villageLv || 1, vxp = state.villageXp || 0;
    const need = (D.VILLAGE_LEVEL_EXP && D.VILLAGE_LEVEL_EXP[Math.min(D.VILLAGE_LEVEL_EXP.length - 1, vlv)]) || (vlv * 100);
    openModal(`⭐ Level Desa — Lv ${vlv}/15`, `<div class="card">
      <div class="row"><strong>EXP Desa</strong><span>${vxp} / ${need}</span></div>
      <div class="bar-wrap" style="margin-top:6px;"><div class="bar-fill" style="width:${Math.min(100, vxp/Math.max(1, need)*100)}%;background:#22c55e;"></div></div>
      <div class="small" style="margin-top:8px;">Dapatkan EXP dari membangun bangunan, upgrade, membuka Jembatan, & mengalahkan monster. Naikkan Level Desa untuk memperbesar kuota maksimal bangunan!</div>
    </div>`);
  };
  document.getElementById('btnBag').onclick = openBagModal;
  document.getElementById('btnBuild').onclick = openBuildModal;
  document.getElementById('btnVillagers').onclick = openVillagersListModal;
  document.getElementById('btnCraft').onclick = openCraftModal;
  document.getElementById('btnTrade').onclick = openTradeModal;
  const rallyQEl = document.getElementById('rallyQuickBtn');
  if (rallyQEl) rallyQEl.onclick = () => {
    if (!state || !hasBuilt('bonfire')) return;
    if (state.rallyMode) {
      state.rallyMode = false;
      if (window.TNS_AUDIO) window.TNS_AUDIO.play('click');
      showToast('Mode Bendera Rally dibatalkan.');
      updateHUD();
      updateQuestBox();
    } else {
      window._startRally();
    }
  };
  document.getElementById('centerBtn').onclick = () => {
    const bf = state?.buildings.find(b => b.type === 'bonfire');
    cam.x = ((bf ? bf.x : 22) + 0.5) * TILE;
    cam.y = ((bf ? bf.y : 28) + 0.5) * TILE;
  };

  function showToast(msg) {
    const box = document.getElementById('toastBox');
    const el = document.createElement('div');
    el.className = 'toast'; el.textContent = msg;
    box.appendChild(el); setTimeout(() => el.remove(), 3400);
  }

  let pendingNewSlot = 1;
  function showTsView(id) {
    ['tsMain', 'tsSlotsPanel', 'tsDiffPanel', 'tsOptPanel'].forEach(v => {
      document.getElementById(v).style.display = v === id ? 'flex' : 'none';
    });
  }
  document.getElementById('tsPlayBtn').onclick = () => { renderTitleScreen(); showTsView('tsSlotsPanel'); };
  document.getElementById('tsOptBtn').onclick = () => showTsView('tsOptPanel');
  document.getElementById('tsSlotsBack').onclick = () => showTsView('tsMain');
  document.getElementById('tsDiffBack').onclick = () => showTsView('tsSlotsPanel');
  document.getElementById('tsOptBack').onclick = () => showTsView('tsMain');

  function renderTitleScreen() {
    let sh = '';
    for (let i = 1; i <= 5; i++) {
      const m = getSlotMeta(i);
      if (m) {
        sh += `<div class="bf-slot" onclick="window._tLoad(${i})">
          <strong>${m.villageName} — HARI ${m.day}</strong>
          <small>${D.DIFFICULTIES[m.difficulty].name} • ${m.savedAt}</small>
          <button class="bf-del" title="Hapus Save" onclick="event.stopPropagation();window._tDel(${i})"><span>✕</span></button>
        </div>`;
      } else {
        sh += `<div class="bf-slot" onclick="window._tPickNew(${i})">
          <strong>MULAI GAME BARU</strong>
        </div>`;
      }
    }
    document.getElementById('titleSlots').innerHTML = sh;

    document.getElementById('diffGrid').innerHTML = Object.values(D.DIFFICULTIES).map(d => `
      <div class="bf-slot" onclick="window._tStartDiff('${d.id}')">
        <strong>${tr('diff_' + d.id, d.name.toUpperCase())}</strong>
      </div>`).join('');
  }
  // ===== v1.3: Language (i18n) & Graphics Quality Settings =====
  const LANG_KEYS = Object.keys(D.LANGUAGES || { id: { label: 'Indonesia' }, en: { label: 'English' } });
  const QUAL_KEYS = Object.keys(D.QUALITY_PRESETS || { low: { label: 'Rendah' }, medium: { label: 'Sedang' }, high: { label: 'Tinggi' } });
  let curLang = localStorage.getItem('tns_lang') || 'id';
  if (!LANG_KEYS.includes(curLang)) curLang = 'id';
  let curQuality = localStorage.getItem('tns_quality') || 'medium';
  if (!QUAL_KEYS.includes(curQuality)) curQuality = 'medium';
  window.TNS_LANG = curLang;
  window.TNS_QUALITY = (D.QUALITY_PRESETS && D.QUALITY_PRESETS[curQuality]) || { id: 'medium', dprCap: 1.5, particles: 0.75, shadows: true, decor: true, targetFps: 60 };

  function tr(key, fallback) {
    const dict = (D.I18N && (D.I18N[curLang] || D.I18N.id)) || {};
    return dict[key] || fallback || key;
  }
  function applySettingsUI() {
    const optLang = document.getElementById('optLangBtn');
    const optQual = document.getElementById('optQualityBtn');
    const optSnd = document.getElementById('optSoundBtn');
    const langLabel = (D.LANGUAGES && D.LANGUAGES[curLang]?.label) || curLang.toUpperCase();
    const qKey = curQuality === 'low' ? 'q_low' : (curQuality === 'high' ? 'q_high' : 'q_med');
    const qualLabel = tr(qKey, (D.QUALITY_PRESETS && D.QUALITY_PRESETS[curQuality]?.label) || curQuality);
    if (optLang) optLang.innerHTML = `<span>${tr('lang', 'BAHASA')} : ${langLabel.toUpperCase()}</span>`;
    if (optQual) optQual.innerHTML = `<span>${tr('quality', 'GRAFIK')} : ${qualLabel.toUpperCase()}</span>`;
    if (optSnd && window.TNS_AUDIO) optSnd.innerHTML = `<span>${tr('sound', 'SUARA')} : ${window.TNS_AUDIO.isEnabled() ? 'ON' : 'OFF'}</span>`;
    const mVol = document.getElementById('optMusicVol');
    const mPct = document.getElementById('optMusicPct');
    const sVol = document.getElementById('optSfxVol');
    const sPct = document.getElementById('optSfxPct');
    if (window.TNS_AUDIO && mVol && mPct && typeof window.TNS_AUDIO.getMusicVol === 'function') {
      const mv = Math.round(window.TNS_AUDIO.getMusicVol() * 100);
      mVol.value = String(mv); mPct.textContent = mv + '%';
    }
    if (window.TNS_AUDIO && sVol && sPct && typeof window.TNS_AUDIO.getSfxVol === 'function') {
      const sv = Math.round(window.TNS_AUDIO.getSfxVol() * 100);
      sVol.value = String(sv); sPct.textContent = sv + '%';
    }
    const mLbl = document.getElementById('optMusicLabel');
    const sLbl = document.getElementById('optSfxLabel');
    if (mLbl) mLbl.textContent = tr('music', 'MUSIK');
    if (sLbl) sLbl.textContent = tr('sfx', 'SFX');
    const playBtn = document.getElementById('tsPlayBtn');
    const optBtn = document.getElementById('tsOptBtn');
    const skipBtn = document.getElementById('storySkipBtn');
    const hintEl = document.getElementById('storyHint');
    const optTitle = document.getElementById('optPanelTitle');
    if (playBtn) playBtn.textContent = tr('play', 'Mulai');
    if (optBtn) optBtn.textContent = tr('options', 'Opsi');
    if (optTitle) optTitle.textContent = tr('options', 'Opsi').toUpperCase();
    if (skipBtn) skipBtn.textContent = tr('skip', 'Skip');
    if (hintEl) hintEl.textContent = tr('next', 'Ketuk untuk lanjut');
    ['tsSlotsBack', 'tsDiffBack', 'tsOptBack'].forEach(id => {
      const b = document.getElementById(id);
      if (b) b.textContent = tr('back', 'KEMBALI');
    });
    const callArms = document.getElementById('callArmsBtn');
    if (callArms) callArms.textContent = tr('alert_btn', '⚔️ Siaga');
    [['btnBag', 'bag'], ['btnBuild', 'build'], ['btnVillagers', 'villagers'], ['btnCraft', 'craft'], ['btnTrade', 'trade']].forEach(([id, key]) => {
      const lbl = document.querySelector(`#${id} .lbl`);
      if (lbl) lbl.textContent = tr(key, lbl.textContent);
    });
    renderTitleScreen();
  }
  const optLangBtn = document.getElementById('optLangBtn');
  if (optLangBtn) optLangBtn.onclick = () => {
    curLang = LANG_KEYS[(LANG_KEYS.indexOf(curLang) + 1) % LANG_KEYS.length];
    localStorage.setItem('tns_lang', curLang);
    window.TNS_LANG = curLang;
    if (window.TNS_AUDIO) window.TNS_AUDIO.play('click');
    applySettingsUI();
  };
  const optQualBtn = document.getElementById('optQualityBtn');
  if (optQualBtn) optQualBtn.onclick = () => {
    curQuality = QUAL_KEYS[(QUAL_KEYS.indexOf(curQuality) + 1) % QUAL_KEYS.length];
    localStorage.setItem('tns_quality', curQuality);
    window.TNS_QUALITY = D.QUALITY_PRESETS[curQuality];
    if (window.TNS_AUDIO) window.TNS_AUDIO.play('click');
    applySettingsUI();
    if (typeof resize === 'function') resize();
  };
  const optSoundBtn = document.getElementById('optSoundBtn');
  if (optSoundBtn) optSoundBtn.onclick = () => {
    if (window.TNS_AUDIO) window.TNS_AUDIO.toggle();
    applySettingsUI();
  };
  const optMusicVolEl = document.getElementById('optMusicVol');
  if (optMusicVolEl) optMusicVolEl.oninput = (e) => {
    const v = Math.max(0, Math.min(100, parseInt(e.target.value, 10) || 0));
    if (window.TNS_AUDIO && window.TNS_AUDIO.setMusicVol) window.TNS_AUDIO.setMusicVol(v / 100);
    const pct = document.getElementById('optMusicPct');
    if (pct) pct.textContent = v + '%';
  };
  const optSfxVolEl = document.getElementById('optSfxVol');
  if (optSfxVolEl) optSfxVolEl.oninput = (e) => {
    const v = Math.max(0, Math.min(100, parseInt(e.target.value, 10) || 0));
    if (window.TNS_AUDIO && window.TNS_AUDIO.setSfxVol) window.TNS_AUDIO.setSfxVol(v / 100);
    const pct = document.getElementById('optSfxPct');
    if (pct) pct.textContent = v + '%';
  };
  if (optSfxVolEl) optSfxVolEl.onchange = () => {
    if (window.TNS_AUDIO) window.TNS_AUDIO.play('click');
  };
  applySettingsUI();

  // Preload all Intro & Ending artwork to prevent blue flash on Slide 1
  if (typeof Image !== 'undefined') {
    const preloadUrls = new Set();
    [D.INTRO_SLIDES, D.ENDING_SLIDES].forEach(bank => {
      if (!bank) return;
      Object.values(bank).forEach(arr => (arr || []).forEach(s => { if (s && s.img) preloadUrls.add(s.img); }));
    });
    preloadUrls.forEach(src => { const im = new Image(); im.src = src; });
  }

  // ===== v1.4: Full-Bleed Illustrated Story Cutscene Player (Intro 5 Slides / Ending 3 Slides) =====
  function playStoryOverlay(kind, onDone) {
    const bank = kind === 'ending' ? D.ENDING_SLIDES : D.INTRO_SLIDES;
    const slides = (bank && (bank[curLang] || bank.id)) || [];
    const overlay = document.getElementById('storyOverlay');
    const imgEl = document.getElementById('storyImg');
    const artEl = document.getElementById('storyArt');
    if (!overlay || !slides.length) { if (onDone) onDone(); return; }
    let idx = 0;
    const finish = () => {
      overlay.style.display = 'none';
      overlay.onclick = null;
      if (window.TNS_AUDIO) window.TNS_AUDIO.play('click');
      if (onDone) onDone();
    };
    const renderSlide = () => {
      const s = slides[idx];
      overlay.style.background = s.img ? '#0b0e14' : (s.bg || '#0f172a');
      if (imgEl && s.img) {
        imgEl.style.display = 'block';
        imgEl.style.animation = 'none';
        void imgEl.offsetWidth; // restart Ken Burns pan cleanly
        imgEl.src = s.img;
        imgEl.style.animation = '';
        if (artEl) artEl.style.display = 'none';
      } else {
        if (imgEl) imgEl.style.display = 'none';
        if (artEl) { artEl.style.display = 'block'; artEl.textContent = s.icon || '🔥'; }
      }
      document.getElementById('storyTitle').textContent = s.title || '';
      document.getElementById('storyText').textContent = s.text || '';
      document.getElementById('storyDots').innerHTML = slides.map((_, i) => `<span class="story-dot ${i === idx ? 'active' : ''}"></span>`).join('');
    };
    document.getElementById('storySkipBtn').onclick = (e) => { e.stopPropagation(); finish(); };
    overlay.onclick = () => {
      if (window.TNS_AUDIO) window.TNS_AUDIO.play('click');
      idx++;
      if (idx >= slides.length) finish();
      else renderSlide();
    };
    overlay.style.display = 'flex';
    renderSlide();
  }
  window.TNS_PLAY_ENDING = (cb) => playStoryOverlay('ending', cb);

  window._tPickNew = (n) => { pendingNewSlot = n; showTsView('tsDiffPanel'); };
  window._tStartDiff = (id) => {
    selectedDifficulty = id;
    document.getElementById('titleScreen').style.display = 'none';
    playStoryOverlay('intro', () => createNewGame(id, pendingNewSlot));
  };
  window._tLoad = (n) => loadFromSlot(n);
  window._tDel = (n) => {
    if (confirm(`Hapus data di Slot ${n}?`)) {
      localStorage.removeItem(slotKey(n));
      renderTitleScreen();
    }
  };
  renderTitleScreen();

  // Main Loop with Quality-aware FPS throttle
  let lastT = performance.now();
  function loop(now) {
    const minFrameMs = (window.TNS_QUALITY && window.TNS_QUALITY.targetFps === 30) ? 31 : 0;
    const elapsedMs = now - lastT;
    if (minFrameMs && elapsedMs < minFrameMs) {
      requestAnimationFrame(loop);
      return;
    }
    const dt = Math.min(0.1, elapsedMs / 1000);
    lastT = now;
    update(dt);
    window.TNS_RENDER.draw(ctx, state, cam, ghost, now / 1000);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
