// =========================================================
// THE NIGHT SURVIVES — STAGE 2 MASTER GAME DATA (GDD)
// =========================================================
window.TNS_DATA = {
  TILE: 24,
  MAP_W: 112,
  MAP_H: 76,
  DAY_SECONDS: 240,
  DAY_RATIO: 0.62,

  VERSION: 'v2.7',

  DIFFICULTIES: {
    mudah: { id: 'mudah', name: 'Mudah', refund: 0.9, monsterMult: 0.6, monsterDmgMult: 0.7, expMult: 1.0, coinMult: 1.0, bossSkillTier: 0, hungerMult: 0.75, permadeath: true, desc: 'Refund 90%, HP monster 60%, DMG 70%, skill bos terkunci. Warga bisa gugur.' },
    normal: { id: 'normal', name: 'Normal', refund: 0.75, monsterMult: 0.8, monsterDmgMult: 0.85, expMult: 1.0, coinMult: 1.0, bossSkillTier: 1, hungerMult: 1.0, permadeath: true, desc: 'Refund 75%, HP monster 80%, DMG 85%, skill bos standar. Warga bisa gugur.' },
    berat: { id: 'berat', name: 'Berat', refund: 0.5, monsterMult: 1.0, monsterDmgMult: 1.0, expMult: 1.15, coinMult: 1.15, bossSkillTier: 2, hungerMult: 1.15, permadeath: true, desc: 'Refund 50%, HP monster 100%, skill bos penuh, bonus Koin/EXP +15%.' },
    mimpi_buruk: { id: 'mimpi_buruk', name: 'Mimpi Buruk', refund: 0.25, monsterMult: 1.2, monsterDmgMult: 1.2, expMult: 1.35, coinMult: 1.35, bossSkillTier: 3, hungerMult: 1.3, permadeath: true, desc: 'Refund 25%, HP monster 120%, skill bos + Enrage, bonus Koin/EXP +35%.' }
  },

  RESOURCES: {
    wood: { name: 'Kayu', ico: '🪵' },
    plank: { name: 'Papan', ico: '🟫' },
    stone: { name: 'Batu', ico: '🪨' },
    clay: { name: 'Tanah Liat', ico: '🟤' },
    brick: { name: 'Batu Bata', ico: '🧱' },
    iron_ore: { name: 'Bijih Besi', ico: '⛏️' },
    iron: { name: 'Besi', ico: '🔩' },
    steel: { name: 'Baja', ico: '⚙️' },
    meteor: { name: 'Serpihan Meteor', ico: '☄️' },
    raw_meat: { name: 'Daging Mentah', ico: '🥩' },
    raw_fish: { name: 'Ikan Mentah', ico: '🐟' },
    wheat: { name: 'Gandum', ico: '🌾' },
    flour: { name: 'Tepung', ico: '🥟' },
    food: { name: 'Makanan Matang', ico: '🍲' },
    leather_raw: { name: 'Kulit Mentah', ico: '📜' },
    leather: { name: 'Kulit Samak', ico: '👜' },
    wool: { name: 'Wol', ico: '☁️' },
    cloth: { name: 'Kain', ico: '🧣' },
    bone: { name: 'Tulang', ico: '🦴' },
    herb: { name: 'Herbal Obat', ico: '🌿' },
    poison_plant: { name: 'Tanaman Racun', ico: '🟣' },
    medicine: { name: 'Obat Herbal', ico: '🧪' },
    poison_vial: { name: 'Botol Racun', ico: '☠️' }
  },

  // 28 Buildings with strict 1-by-1 & A+B=C prerequisites!
  // maxCount: Infinity for Road (Unlimited)
  BUILDINGS: {
    bonfire: {
      name: 'Api Ungun', ico: '🔥', era: 1, maxLv: 10, maxCount: 1, workers: 2, reqVillageLv: 1,
      req: [], baseCost: { wood: 8 }, terrain: ['land', 'beach'],
      desc: 'Pusat desa & pos Penjaga jalan kaki. Naikkan level untuk menambah slot penjaga & radius cahaya.'
    },
    tent: {
      name: 'Tenda Kecil', ico: '⛺', era: 1, maxLv: 3, maxCount: 1, workers: 0, reqVillageLv: 1,
      req: ['bonfire'], baseCost: { wood: 10 }, terrain: ['land', 'beach'],
      desc: 'Basecamp awal: penyimpanan sementara, tidur sementara, & makan sementara.'
    },
    woodcutter: {
      name: 'Pos Penebang', ico: '🪓', era: 1, maxLv: 5, maxCount: 4, workers: 2, reqVillageLv: 1,
      req: ['tent'], baseCost: { wood: 12 }, terrain: ['land'],
      desc: 'Menghasilkan Kayu Gelondongan & menambah kapasitas simpan kayu.'
    },
    hunter: {
      name: 'Pos Berburu', ico: '🏹', era: 1, maxLv: 5, maxCount: 4, workers: 2, reqVillageLv: 1,
      req: ['woodcutter'], baseCost: { wood: 14 }, terrain: ['land'],
      desc: 'Memburu hewan siang & memanen bangkai hewan/monster (Daging, Kulit, Tulang).'
    },
    cookhouse: {
      name: 'Tempat Makan', ico: '🍲', era: 1, maxLv: 5, maxCount: 3, workers: 2, reqVillageLv: 2,
      req: ['hunter'], baseCost: { wood: 22 }, terrain: ['land'],
      desc: 'Koki mengolah Daging/Ikan/Gandum/Tepung jadi Makanan Matang. Warga makan di sini.'
    },
    hut: {
      name: 'Pondok Hunian', ico: '🏠', era: 2, maxLv: 5, maxCount: 12, workers: 0, reqVillageLv: 2,
      req: ['cookhouse'], baseCost: { wood: 22 }, terrain: ['land'],
      desc: 'Tempat tinggal warga & pulih HP/Energi lebih cepat. Kapasitas naik tiap level (Lv 4-5 butuh Batu Bata).'
    },
    warehouse: {
      name: 'Gudang', ico: '📦', era: 2, maxLv: 10, maxCount: 6, workers: 0, reqVillageLv: 2,
      req: ['cookhouse'], baseCost: { wood: 24 }, terrain: ['land'],
      desc: 'Memperbesar kapasitas Tas desa (+150/lv).'
    },
    fishing_dock: {
      name: 'Dermaga Pemancing', ico: '🎣', era: 2, maxLv: 5, maxCount: 4, workers: 2, reqVillageLv: 2,
      req: ['cookhouse'], baseCost: { wood: 20 }, terrain: ['water_edge'],
      desc: 'Dibangun di tepi pantai/sungai/danau untuk menangkap Ikan Mentah.'
    },
    sawmill: {
      name: 'Penggergajian', ico: '🪚', era: 2, maxLv: 5, maxCount: 3, workers: 2, reqVillageLv: 3,
      req: ['woodcutter'], baseCost: { wood: 26 }, terrain: ['land'],
      desc: 'Mengolah Kayu → Papan Kayu (membuka Era Infrastruktur & Bengkel).'
    },
    road: {
      name: 'Jalan', ico: '🛣️', era: 2, maxLv: 5, maxCount: 9999, workers: 0, reqVillageLv: 3,
      req: ['sawmill'], baseCost: { wood: 3 }, terrain: ['land', 'beach'],
      desc: 'Tanpa batas jumlah! Mempercepat jalan kaki warga (+15% s/d +85%).'
    },
    mine: {
      name: 'Tambang Bukit', ico: '⛏️', era: 3, maxLv: 5, maxCount: 6, workers: 2, reqVillageLv: 3,
      req: ['sawmill'], baseCost: { wood: 22, plank: 8 }, terrain: ['mine'],
      desc: 'Gali Batu & Tanah Liat. Lv 3+ buka Bijih Besi, Lv 5 buka Serpihan Meteor.'
    },
    brick_kiln: {
      name: 'Tungku Bata', ico: '🧱', era: 3, maxLv: 5, maxCount: 3, workers: 2, reqVillageLv: 4,
      req: ['mine'], baseCost: { wood: 22, stone: 16 }, terrain: ['land'],
      desc: 'Membakar Tanah Liat + Kayu → Batu Bata (syarat bangunan abad pertengahan).'
    },
    workshop: {
      name: 'Bengkel Kerja', ico: '⚒️', era: 3, maxLv: 5, maxCount: 2, workers: 2, reqVillageLv: 4,
      req: ['sawmill', 'mine'], baseCost: { plank: 14, stone: 16 }, terrain: ['land'],
      desc: 'Membuka crafting Alat Kerja (Palu, Kapak, Joran, Arit, Gerobak) & Senjata Awal.'
    },
    farm: {
      name: 'Pertanian', ico: '🌾', era: 3, maxLv: 5, maxCount: 6, workers: 2, reqVillageLv: 4,
      req: ['warehouse', 'mine'], baseCost: { wood: 18, stone: 8 }, terrain: ['land'],
      desc: 'Menanam Gandum mutasi yang tumbuh cepat. +25% hasil dekat Sumur Desa.'
    },
    ranch: {
      name: 'Peternakan', ico: '🐑', era: 3, maxLv: 5, maxCount: 4, workers: 2, reqVillageLv: 6,
      req: ['farm', 'hunter'], baseCost: { wood: 24, plank: 10 }, terrain: ['land'],
      desc: 'Beternak domba/kerbau: menghasilkan Daging, Kulit Mentah, Wol, & Tulang.'
    },
    well: {
      name: 'Sumur Desa', ico: '⛲', era: 3, maxLv: 3, maxCount: 4, workers: 0, reqVillageLv: 4,
      req: ['mine'], baseCost: { stone: 20, plank: 6 }, terrain: ['land'],
      desc: 'Aura air bersih: Pertanian & Peternakan di sekitarnya produksi +25%.'
    },
    tannery: {
      name: 'Penyamakan Kulit', ico: '🎒', era: 3, maxLv: 3, maxCount: 2, workers: 2, reqVillageLv: 6,
      req: ['hunter', 'warehouse'], baseCost: { wood: 18, plank: 8 }, terrain: ['land'],
      desc: 'Mengolah Kulit Mentah → Kulit Samak (bahan armor & tas).'
    },
    wall: {
      name: 'Pagar / Tembok', ico: '🛡️', era: 3, maxLv: 10, maxCount: 150, workers: 0, reqVillageLv: 5,
      req: ['mine'], baseCost: { wood: 8, stone: 6 }, terrain: ['land', 'beach'],
      desc: 'Menahan monster malam. Lv 4+ pakai Batu Bata jadi benteng kokoh.'
    },
    watchtower: {
      name: 'Menara Jaga', ico: '🗼', era: 3, maxLv: 5, maxCount: 10, workers: 2, reqVillageLv: 5,
      req: ['sawmill', 'mine'], baseCost: { plank: 14, stone: 14 }, terrain: ['land', 'beach'],
      desc: 'Penjaga menyerang monster dari atas menara dengan aman.'
    },
    windmill: {
      name: 'Kincir Angin', ico: '🌬️', era: 4, maxLv: 5, maxCount: 2, workers: 2, reqVillageLv: 7,
      req: ['farm', 'brick_kiln'], baseCost: { plank: 18, brick: 10 }, terrain: ['land'],
      desc: 'Menggiling Gandum → Tepung (dimasak jadi Roti di Tempat Makan).'
    },
    weaver: {
      name: 'Rumah Tenun', ico: '🧵', era: 4, maxLv: 5, maxCount: 2, workers: 2, reqVillageLv: 7,
      req: ['ranch', 'workshop'], baseCost: { plank: 16, stone: 10 }, terrain: ['land'],
      desc: 'Mengolah Wol → Kain (untuk baju, layar Pelabuhan, & perban Klinik).'
    },
    smelter: {
      name: 'Tungku Besi', ico: '🏭', era: 4, maxLv: 5, maxCount: 3, workers: 2, reqVillageLv: 9,
      req: ['mine', 'brick_kiln'], baseCost: { stone: 26, brick: 14 }, terrain: ['land'],
      desc: 'Bijih Besi + Kayu → Batangan Besi; Lv 4+ menghasilkan Baja.'
    },
    blacksmith: {
      name: 'Pandai Besi', ico: '⚔️', era: 4, maxLv: 5, maxCount: 2, workers: 2, reqVillageLv: 9,
      req: ['smelter', 'workshop'], baseCost: { brick: 16, iron: 8 }, terrain: ['land'],
      desc: 'Menempa Alat, Senjata & Zirah Abad Pertengahan (Besi, Baja, Meteor).'
    },
    apothecary: {
      name: 'Rumah Herbal', ico: '🧪', era: 4, maxLv: 5, maxCount: 3, workers: 2, reqVillageLv: 10,
      req: ['warehouse', 'farm'], baseCost: { plank: 14, stone: 10 }, terrain: ['land'],
      desc: 'Herbal → Obat Herbal; Lv 3+ Tanaman Racun → Botol Racun.'
    },
    infirmary: {
      name: 'Klinik Tabib', ico: '🏥', era: 4, maxLv: 5, maxCount: 2, workers: 2, reqVillageLv: 10,
      req: ['apothecary', 'weaver'], baseCost: { plank: 16, brick: 14, cloth: 6 }, terrain: ['land'],
      desc: 'Merawat warga terluka/keracunan pakai Obat Herbal + Kain (pulih 3x lebih cepat).'
    },
    barracks: {
      name: 'Barak Latihan', ico: '🏰', era: 4, maxLv: 5, maxCount: 2, workers: 2, reqVillageLv: 11,
      req: ['blacksmith', 'watchtower'], baseCost: { brick: 22, iron: 10 }, terrain: ['land'],
      desc: 'Melatih prajurit elit (menambah XP & stat STR/AGI warga lebih cepat).'
    },
    trade_port: {
      name: 'Pelabuhan Dagang', ico: '⛵', era: 4, maxLv: 5, maxCount: 1, workers: 1, reqVillageLv: 12,
      req: ['sawmill', 'weaver'], baseCost: { plank: 26, stone: 16, cloth: 8 }, terrain: ['beach'],
      desc: 'Barter & jual material jadi Koin (unlimited) + beli Dekorasi End-Game.'
    },
    decor_statue: {
      name: 'Patung Survivor', ico: '🗿', era: 4, maxLv: 1, maxCount: 15, workers: 0, reqVillageLv: 12,
      req: ['trade_port'], baseCost: {}, coinCost: 150, isDecor: true, terrain: ['land', 'beach'],
      desc: 'Dekorasi simbol keberhasilan desa (End-Game).'
    },
    decor_lantern: {
      name: 'Lentera Emas', ico: '🏮', era: 4, maxLv: 1, maxCount: 30, workers: 0, reqVillageLv: 12,
      req: ['trade_port'], baseCost: {}, coinCost: 80, isDecor: true, terrain: ['land', 'beach'],
      desc: 'Dekorasi bercahaya hangat di malam hari.'
    },
    bridge_river: {
      name: 'Jembatan Sungai', ico: '🌉', era: 2, maxLv: 3, maxCount: 2, workers: 0, reqVillageLv: 3,
      req: ['sawmill'], baseCost: { wood: 20, plank: 10 }, terrain: ['water'],
      desc: 'Bangun di lokasi sungai pilihanmu (maks 2) untuk membuka Area Seberang Sungai!'
    },
    bridge_cliff: {
      name: 'Jalur Tebing Zigzag', ico: '⛰️', era: 3, maxLv: 3, maxCount: 2, workers: 0, reqVillageLv: 8,
      req: ['brick_kiln'], baseCost: { plank: 16, stone: 16, brick: 10 }, terrain: ['cliff', 'ocean'],
      desc: 'Jalan menanjak berkelok (zigzag) di dinding tebing (maks 2) untuk membuka Dataran Tinggi Utara!'
    }
  },

  // Multi-tile footprints (w x h in 24px tiles)
  FOOTPRINTS: {
    road: [1, 1], wall: [1, 1], decor_lantern: [1, 1], decor_statue: [2, 2],
    bonfire: [2, 2], well: [2, 2], watchtower: [2, 2],
    bridge_river: [3, 2], bridge_cliff: [2, 3],
    tent: [3, 3], hut: [3, 3], warehouse: [3, 3], woodcutter: [3, 3], hunter: [3, 3],
    cookhouse: [3, 3], fishing_dock: [3, 2], sawmill: [3, 3], mine: [3, 3],
    brick_kiln: [3, 3], workshop: [3, 3], tannery: [3, 3], windmill: [3, 3],
    weaver: [3, 3], smelter: [3, 3], blacksmith: [3, 3], apothecary: [3, 3],
    infirmary: [3, 3], farm: [4, 3], ranch: [4, 3], barracks: [4, 3], trade_port: [4, 3]
  },

  // 3 Locked Map Zones unlocked by building bridges/stairs!
  ZONES: {
    river_east: {
      id: 'river_east', name: 'Jembatan Seberang Sungai', ico: '🌉',
      cost: { wood: 25, plank: 12 },
      desc: 'Membuka area Seberang Sungai (lahan subur & tambang Tanah Liat melimpah).'
    },
    north_cliff: {
      id: 'north_cliff', name: 'Jembatan Jurang Utara', ico: '⛰️',
      cost: { plank: 20, stone: 20, brick: 12 },
      desc: 'Membuka Dataran Tinggi Utara (Tambang Besi & Serpihan Meteor).'
    },
    south_peninsula: {
      id: 'south_peninsula', name: 'Jembatan Semenanjung Kuno', ico: '🏝️',
      cost: { brick: 25, iron: 12, plank: 15 },
      desc: 'Membuka Semenanjung Kuno di ujung pantai (area ekspansi & dekorasi End-Game).'
    }
  },

  ITEMS: {
    // Tier 1 Tools (Workshop)
    hammer_1: { name: 'Palu Kayu', slot: 'main', kind: 'tool', job: 'builder', tier: 1, bonus: 0.30, reqBld: 'workshop', cost: { wood: 6, stone: 2 }, ico: '🔨' },
    axe_1: { name: 'Kapak Batu', slot: 'main', kind: 'tool', job: 'woodcutter', tier: 1, bonus: 0.30, reqBld: 'workshop', cost: { wood: 4, stone: 4 }, ico: '🪓' },
    pick_1: { name: 'Beliung Batu', slot: 'main', kind: 'tool', job: 'mine', tier: 1, bonus: 0.30, reqBld: 'workshop', cost: { wood: 4, stone: 6 }, ico: '⛏️' },
    sickle_1: { name: 'Arit Kayu', slot: 'main', kind: 'tool', job: 'farm', tier: 1, bonus: 0.30, reqBld: 'workshop', cost: { wood: 6 }, ico: '🔪' },
    rod_1: { name: 'Joran Bambu', slot: 'main', kind: 'tool', job: 'fishing_dock', tier: 1, bonus: 0.30, reqBld: 'workshop', cost: { wood: 6 }, ico: '🎣' },
    // Tier 2 Tools (Blacksmith)
    hammer_2: { name: 'Palu Besi', slot: 'main', kind: 'tool', job: 'builder', tier: 2, bonus: 0.60, reqBld: 'blacksmith', cost: { plank: 4, iron: 3 }, ico: '🔨' },
    axe_2: { name: 'Kapak Besi', slot: 'main', kind: 'tool', job: 'woodcutter', tier: 2, bonus: 0.60, reqBld: 'blacksmith', cost: { plank: 4, iron: 3 }, ico: '🪓' },
    pick_2: { name: 'Beliung Besi', slot: 'main', kind: 'tool', job: 'mine', tier: 2, bonus: 0.60, reqBld: 'blacksmith', cost: { plank: 4, iron: 4 }, ico: '⛏️' },
    // Weapons Tier 1-4
    spear_1: { name: 'Tombak Kayu', slot: 'main', kind: 'weapon', tier: 1, dmg: 12, range: 46, reqBld: 'workshop', cost: { wood: 8, bone: 2 }, ico: '🔱' },
    bow_1: { name: 'Busur Pendek', slot: 'main', kind: 'weapon', tier: 1, dmg: 10, range: 135, reqBld: 'workshop', cost: { wood: 8, leather_raw: 2 }, ico: '🏹' },
    sword_2: { name: 'Pedang Besi', slot: 'main', kind: 'weapon', tier: 2, dmg: 24, range: 42, reqBld: 'blacksmith', cost: { plank: 3, iron: 4 }, ico: '⚔️' },
    spear_2: { name: 'Tombak Besi', slot: 'main', kind: 'weapon', tier: 2, dmg: 26, range: 54, reqBld: 'blacksmith', cost: { plank: 4, iron: 4 }, ico: '🗡️' },
    bow_2: { name: 'Busur Panjang', slot: 'main', kind: 'weapon', tier: 2, dmg: 22, range: 165, reqBld: 'blacksmith', cost: { plank: 6, iron: 2 }, ico: '🏹' },
    steel_sword: { name: 'Pedang Baja', slot: 'main', kind: 'weapon', tier: 3, dmg: 36, range: 44, reqBld: 'blacksmith', cost: { steel: 5, leather: 3 }, ico: '🗡️' },
    poison_bow: { name: 'Panah Racun Mutasi', slot: 'main', kind: 'weapon', tier: 3, dmg: 32, range: 175, poison: true, reqBld: 'blacksmith', cost: { steel: 4, poison_vial: 2 }, ico: '🏹' },
    meteor_spear: { name: 'Tombak Meteor Racun', slot: 'main', kind: 'weapon', tier: 4, dmg: 52, range: 62, poison: true, reqBld: 'blacksmith', cost: { steel: 6, meteor: 3, poison_vial: 2 }, ico: '⚡' },
    // Armor
    armor_1: { name: 'Jaket Kulit', slot: 'armor', tier: 1, hp: 45, reqBld: 'workshop', cost: { leather: 4 }, ico: '🧥' },
    armor_2: { name: 'Zirah Rantai', slot: 'armor', tier: 2, hp: 110, reqBld: 'blacksmith', cost: { iron: 5, leather: 3 }, ico: '🛡️' },
    armor_3: { name: 'Zirah Ksatria Baja', slot: 'armor', tier: 3, hp: 200, reqBld: 'blacksmith', cost: { steel: 6, cloth: 3 }, ico: '🛡️' },
    armor_4: { name: 'Zirah Meteor', slot: 'armor', tier: 4, hp: 320, reqBld: 'blacksmith', cost: { steel: 6, meteor: 4, cloth: 4 }, ico: '✨' },
    // Utility
    bag_1: { name: 'Tas Kain', slot: 'util', tier: 1, carry: 1.3, reqBld: 'workshop', cost: { leather: 2, wood: 2 }, ico: '🎒' },
    cart_1: { name: 'Gerobak Kayu', slot: 'util', tier: 2, carry: 1.8, reqBld: 'workshop', cost: { plank: 8, wood: 6 }, ico: '🛒' },
    cart_2: { name: 'Gerobak Besi', slot: 'util', tier: 3, carry: 2.5, reqBld: 'blacksmith', cost: { plank: 8, iron: 4 }, ico: '🛒' },
    lantern_1: { name: 'Lentera Saku', slot: 'util', tier: 2, speed: 0.15, reqBld: 'blacksmith', cost: { iron: 2, herb: 2 }, ico: '🔦' }
  },

  MONSTERS: [
    { id: 'wolf', name: 'Serigala Mutan', minDay: 1, hp: 50, dmg: 8, spd: 66, col: '#7c3aed', r: 12, drops: { raw_meat: 2, leather_raw: 2 } },
    { id: 'boar', name: 'Babi Hutan Agresif', minDay: 3, hp: 90, dmg: 12, spd: 48, col: '#a21caf', r: 14, drops: { raw_meat: 4, bone: 2 } },
    { id: 'spider', name: 'Laba-laba Hutan', minDay: 6, hp: 42, dmg: 10, spd: 74, col: '#581c87', r: 11, poison: true, drops: { poison_plant: 1, leather_raw: 1 } },
    { id: 'bat', name: 'Kelelawar Spore', minDay: 12, hp: 55, dmg: 11, spd: 82, col: '#6d28d9', r: 10, flying: true, drops: { raw_meat: 2, herb: 1 } },
    { id: 'bear', name: 'Beruang Mutan', minDay: 18, hp: 220, dmg: 20, spd: 42, col: '#4c1d95', r: 17, drops: { raw_meat: 6, leather_raw: 4, bone: 3 } },
    { id: 'stalker', name: 'Stalker Bayangan', minDay: 35, hp: 130, dmg: 24, spd: 78, col: '#312e81', r: 13, drops: { leather_raw: 3, meteor: 1 } }
  ],

  BOSSES: {
    20: { name: 'Alpha Serigala Merah', hp: 550, dmg: 22, spd: 64, col: '#dc2626', r: 21, coins: 100, drops: { raw_meat: 6, leather_raw: 8 } },
    40: { name: 'Raja Babi Berduri', hp: 1100, dmg: 32, spd: 46, col: '#b91c1c', r: 23, coins: 200, drops: { raw_meat: 8, bone: 10 } },
    60: { name: 'Ratu Laba-laba Racun', hp: 1650, dmg: 36, spd: 56, col: '#9333ea', r: 24, poison: true, coins: 350, drops: { poison_vial: 5, meteor: 3 } },
    80: { name: 'Golem Beruang Meteor', hp: 2400, dmg: 48, spd: 40, col: '#ea580c', r: 26, coins: 500, drops: { meteor: 6, stone: 20 } },
    100: { name: 'APEX METEOR TITAN (LAST BOSS)', hp: 4000, dmg: 65, spd: 44, col: '#ef4444', r: 30, coins: 1500, isLast: true, drops: { meteor: 12, raw_meat: 15 } }
  },

  MALE_NAMES: [
    'Bima', 'Raka', 'Damar', 'Tegar', 'Bayu', 'Galih', 'Arga', 'Wira', 'Satria', 'Nanda',
    'Bagas', 'Dimas', 'Fajar', 'Guntur', 'Hendra', 'Ilham', 'Jaka', 'Kurnia', 'Langit', 'Mahendra',
    'Naufal', 'Oka', 'Pandu', 'Rendra', 'Surya', 'Taufik', 'Umar', 'Vino', 'Wahyu', 'Yuda',
    'Zaki', 'Adit', 'Candra', 'Danu', 'Eko'
  ],
  FEMALE_NAMES: [
    'Sari', 'Laras', 'Kira', 'Nadia', 'Tari', 'Dewi', 'Rani', 'Ayu', 'Sinta', 'Citra',
    'Anggi', 'Bunga', 'Dina', 'Eka', 'Fitri', 'Gita', 'Hana', 'Indah', 'Jelita', 'Kartika',
    'Lestari', 'Maya', 'Nisa', 'Olivia', 'Putri', 'Qori', 'Rika', 'Sekar', 'Tiara', 'Ulfa',
    'Vina', 'Wulan', 'Yanti', 'Zahra', 'Melati'
  ],

  // Village Level EXP thresholds (Lv 1 -> Lv 15)
  VILLAGE_LEVEL_EXP: [0, 60, 140, 260, 420, 620, 880, 1200, 1600, 2100, 2700, 3400, 4200, 5200, 6500],

  // Progressive building slot limits by Village Level (tight early game: 1 first, expands gradually!)
  getBuildingLimit(type, villageLv = 1, endGame = false) {
    const def = this.BUILDINGS[type];
    if (!def) return 0;
    const baseMax = def.maxCount || 1;
    if (type === 'road') return 9999;
    if (baseMax <= 1) return 1;
    const lvIdx = Math.min(14, Math.max(0, Math.floor(villageLv) - 1));
    if (type === 'wall') {
      if (endGame) return 220;
      const wallCaps = [20, 30, 40, 55, 70, 85, 100, 115, 130, 140, 150, 160, 170, 185, 200];
      return wallCaps[lvIdx];
    }
    if (def.isDecor) return villageLv >= 12 || endGame ? baseMax : Math.max(1, Math.ceil(baseMax * 0.4));
    const TABLES = {
      hut:          [1, 1, 2, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 12],
      warehouse:    [1, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 6, 6],
      woodcutter:   [1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4],
      hunter:       [1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4],
      cookhouse:    [1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3],
      fishing_dock: [1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4, 4, 4, 4],
      sawmill:      [1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3],
      mine:         [1, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 6, 6],
      brick_kiln:   [1, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3],
      farm:         [1, 1, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 6],
      ranch:        [1, 1, 1, 1, 1, 1, 2, 2, 3, 3, 4, 4, 4, 4, 4],
      well:         [1, 1, 1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4, 4],
      watchtower:   [1, 1, 1, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 10],
      smelter:      [1, 1, 1, 1, 1, 1, 1, 1, 2, 2, 3, 3, 3, 3, 3],
      apothecary:   [1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 2, 3, 3, 3, 3],
      workshop:     [1, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2],
      tannery:      [1, 1, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 2],
      windmill:     [1, 1, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 2],
      weaver:       [1, 1, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 2],
      blacksmith:   [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2],
      infirmary:    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2],
      barracks:     [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2],
      bridge_river: [1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2],
      bridge_cliff: [1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2]
    };
    if (TABLES[type]) return Math.min(baseMax, TABLES[type][lvIdx]);
    const ratio = Math.min(1, (lvIdx) / 14);
    return Math.min(baseMax, Math.max(1, Math.floor(1 + (baseMax - 1) * ratio)));
  },

  QUALITY_PRESETS: {
    low: { id: 'low', label: 'Rendah', dprCap: 1, particles: 0.4, shadows: false, decor: false, targetFps: 30 },
    medium: { id: 'medium', label: 'Sedang', dprCap: 1.5, particles: 0.75, shadows: true, decor: true, targetFps: 60 },
    high: { id: 'high', label: 'Tinggi', dprCap: 2, particles: 1.0, shadows: true, decor: true, targetFps: 60 }
  },

  LANGUAGES: {
    id: { label: 'Indonesia', code: 'id' },
    en: { label: 'English', code: 'en' },
    es: { label: 'Español', code: 'es' },
    pt: { label: 'Português', code: 'pt' }
  },

  I18N: {
    id: {
      play: 'Mulai', options: 'Opsi', back: 'KEMBALI', slots: 'TEMPAT', mode: 'PILIH MODE',
      lang: 'BAHASA', quality: 'GRAFIK', sound: 'SUARA', music: 'MUSIK', sfx: 'SFX', skip: 'Skip', next: 'Ketuk untuk lanjut',
      w_clear: 'Cerah', w_rain: 'Hujan', w_storm: 'Badai', export_save: '📥 Ekspor Save (.json)', import_save: '📤 Impor Save (.json)',
      bag: 'Tas', build: 'Bangun', villagers: 'Warga', craft: 'Craft', trade: 'Dagang',
      alert_btn: '⚔️ Siaga', day: 'Hari',
      q_low: 'Rendah', q_med: 'Sedang', q_high: 'Tinggi',
      diff_mudah: 'MUDAH', diff_normal: 'NORMAL', diff_berat: 'BERAT', diff_mimpi_buruk: 'MIMPI BURUK',
      camp_title: 'Kamp Ini Bertahan!',
      camp_prompt: 'Berikan nama untuk kamp mu',
      camp_sub: 'Perkuat desa dan bertahan dari serangan monster.',
      camp_placeholder: 'Masukkan Nama Kamp',
      camp_start: 'Mulai'
    },
    en: {
      play: 'Play', options: 'Options', back: 'BACK', slots: 'SLOTS', mode: 'SELECT MODE',
      lang: 'LANGUAGE', quality: 'GRAPHICS', sound: 'SOUND', music: 'MUSIC', sfx: 'SFX', skip: 'Skip', next: 'Tap to continue',
      w_clear: 'Clear', w_rain: 'Rain', w_storm: 'Storm', export_save: '📥 Export Save (.json)', import_save: '📤 Import Save (.json)',
      bag: 'Bag', build: 'Build', villagers: 'Villagers', craft: 'Craft', trade: 'Trade',
      alert_btn: '⚔️ Alert', day: 'Day',
      q_low: 'Low', q_med: 'Medium', q_high: 'High',
      diff_mudah: 'EASY', diff_normal: 'NORMAL', diff_berat: 'HARD', diff_mimpi_buruk: 'NIGHTMARE',
      camp_title: 'The Camp Survived!',
      camp_prompt: 'Give a name for your camp',
      camp_sub: 'Strengthen your village and survive the monster attacks.',
      camp_placeholder: 'Enter Camp Name',
      camp_start: 'Start'
    },
    es: {
      play: 'Jugar', options: 'Opciones', back: 'VOLVER', slots: 'RANURAS', mode: 'MODO',
      lang: 'IDIOMA', quality: 'GRÁFICOS', sound: 'SONIDO', music: 'MÚSICA', sfx: 'SFX', skip: 'Skip', next: 'Toca para continuar',
      w_clear: 'Despejado', w_rain: 'Lluvia', w_storm: 'Tormenta', export_save: '📥 Exportar (.json)', import_save: '📤 Importar (.json)',
      bag: 'Bolsa', build: 'Construir', villagers: 'Aldeanos', craft: 'Forjar', trade: 'Comercio',
      alert_btn: '⚔️ Alerta', day: 'Día',
      q_low: 'Baja', q_med: 'Media', q_high: 'Alta',
      diff_mudah: 'FÁCIL', diff_normal: 'NORMAL', diff_berat: 'DIFÍCIL', diff_mimpi_buruk: 'PESADILLA',
      camp_title: '¡El campamento sobrevivió!',
      camp_prompt: 'Dale un nombre a tu campamento',
      camp_sub: 'Fortalece tu aldea y sobrevive a los monstruos.',
      camp_placeholder: 'Nombre del campamento',
      camp_start: 'Iniciar'
    },
    pt: {
      play: 'Jogar', options: 'Opções', back: 'VOLTAR', slots: 'SLOTS', mode: 'MODO',
      lang: 'IDIOMA', quality: 'GRÁFICOS', sound: 'SOM', music: 'MÚSICA', sfx: 'SFX', skip: 'Skip', next: 'Toque para continuar',
      w_clear: 'Limpo', w_rain: 'Chuva', w_storm: 'Tempestade', export_save: '📥 Exportar (.json)', import_save: '📤 Importar (.json)',
      bag: 'Bolsa', build: 'Construir', villagers: 'Aldeões', craft: 'Criar', trade: 'Comércio',
      alert_btn: '⚔️ Alerta', day: 'Dia',
      q_low: 'Baixa', q_med: 'Média', q_high: 'Alta',
      diff_mudah: 'FÁCIL', diff_normal: 'NORMAL', diff_berat: 'DIFÍCIL', diff_mimpi_buruk: 'PESADELO',
      camp_title: 'O acampamento sobreviveu!',
      camp_prompt: 'Dê um nome ao seu acampamento',
      camp_sub: 'Fortaleça sua vila e sobreviva aos monstros.',
      camp_placeholder: 'Nome do acampamento',
      camp_start: 'Começar'
    }
  },

  INTRO_SLIDES: {
    id: [
      { title: 'Langit yang Retak', icon: '☄️', img: 'assets/intro_1_meteor.jpg', bg: 'linear-gradient(160deg,#1a0a1e,#3b0f2a,#0f172a)', text: 'Semuanya bermula pada satu malam. Sebuah meteor jatuh dari langit, melepaskan kabut virus asing ke seluruh daratan.' },
      { title: 'Dunia yang Bermutasi', icon: '🌿', img: 'assets/intro_2_mutation.jpg', bg: 'linear-gradient(160deg,#0c2419,#1b3a24,#0f172a)', text: 'Tumbuhan tumbuh jauh lebih cepat dari seharusnya. Sebagian berubah menjadi racun mematikan, sebagian lainnya justru menjadi obat berharga.' },
      { title: 'Kutukan Malam & Kekebalan', icon: '🌑', img: 'assets/intro_3_night_curse.jpg', bg: 'linear-gradient(160deg,#1e1b4b,#311042,#09090b)', text: 'Anehnya, virus itu tertidur saat terkena matahari — namun aktif dan mengamuk setiap malam. Tubuh manusia kebal dari infeksi langsung, tetapi tetap tak berdaya menghadapi gigitan buas hewan mutan dan racunnya.' },
      { title: 'Pelarian Terakhir', icon: '🏃', img: 'assets/intro_4_escape.jpg', bg: 'linear-gradient(160deg,#2c1610,#451a03,#0f172a)', text: 'Satu per satu desa runtuh. Di antara reruntuhan, empat penyintas berlari menembus fajar mencari tempat yang masih bisa dipertahankan.' },
      { title: 'Ujung Daratan', icon: '🔥', img: 'assets/intro_5_shore.jpg', bg: 'linear-gradient(160deg,#172554,#0c4a6e,#431407)', text: 'Mereka tiba di ujung daratan yang dikelilingi pantai, sungai, danau, hutan, dan bukit — penghalang alami agar monster tak datang dari segala arah. Api unggun pertama pun dinyalakan. Malam akan segera kembali. Di sinilah mereka mencoba bertahan.' }
    ],
    en: [
      { title: 'The Cracked Sky', icon: '☄️', img: 'assets/intro_1_meteor.jpg', bg: 'linear-gradient(160deg,#1a0a1e,#3b0f2a,#0f172a)', text: 'It all began on a single night. A meteor fell from the sky, releasing a strange viral mist across the land.' },
      { title: 'A Mutated World', icon: '🌿', img: 'assets/intro_2_mutation.jpg', bg: 'linear-gradient(160deg,#0c2419,#1b3a24,#0f172a)', text: 'Plants grew far faster than they should. Some turned into deadly poison, while others became precious medicine.' },
      { title: 'Curse of the Night', icon: '🌑', img: 'assets/intro_3_night_curse.jpg', bg: 'linear-gradient(160deg,#1e1b4b,#311042,#09090b)', text: 'Strangely, the virus sleeps beneath the sun — yet awakens in fury every night. Humans are immune to direct infection, but vulnerable to savage bites and venom.' },
      { title: 'The Last Escape', icon: '🏃', img: 'assets/intro_4_escape.jpg', bg: 'linear-gradient(160deg,#2c1610,#451a03,#0f172a)', text: 'One by one, villages fell. Through the ruins, four survivors ran toward the dawn in search of a place worth defending.' },
      { title: 'Edge of the Land', icon: '🔥', img: 'assets/intro_5_shore.jpg', bg: 'linear-gradient(160deg,#172554,#0c4a6e,#431407)', text: 'They reached the edge of the land surrounded by sea, rivers, lakes, forests, and hills — natural barriers against the horde. The first bonfire was lit. Night is coming back. Here, they try to survive.' }
    ],
    es: [
      { title: 'El Cielo Roto', icon: '☄️', img: 'assets/intro_1_meteor.jpg', bg: 'linear-gradient(160deg,#1a0a1e,#3b0f2a,#0f172a)', text: 'Todo comenzó una noche. Un meteorito cayó del cielo y liberó una extraña niebla viral sobre la tierra.' },
      { title: 'Un Mundo Mutado', icon: '🌿', img: 'assets/intro_2_mutation.jpg', bg: 'linear-gradient(160deg,#0c2419,#1b3a24,#0f172a)', text: 'Las plantas crecieron mucho más rápido de lo normal. Algunas se volvieron venenosas y otras en valiosa medicina.' },
      { title: 'Maldición Nocturna', icon: '🌑', img: 'assets/intro_3_night_curse.jpg', bg: 'linear-gradient(160deg,#1e1b4b,#311042,#09090b)', text: 'El virus duerme bajo el sol, pero despierta furioso cada noche. Los humanos son inmunes a la infección directa, pero vulnerables a las mordeduras y al veneno.' },
      { title: 'El Último Escape', icon: '🏃', img: 'assets/intro_4_escape.jpg', bg: 'linear-gradient(160deg,#2c1610,#451a03,#0f172a)', text: 'Una tras otra, las aldeas cayeron. Entre las ruinas, cuatro sobrevivientes corrieron hacia el alba buscando un refugio seguro.' },
      { title: 'El Fin de la Tierra', icon: '🔥', img: 'assets/intro_5_shore.jpg', bg: 'linear-gradient(160deg,#172554,#0c4a6e,#431407)', text: 'Llegaron a una costa rodeada de mar, ríos, bosques y colinas: barreras naturales contra los monstruos. Encendieron la primera hoguera. Aquí intentan sobrevivir.' }
    ],
    pt: [
      { title: 'O Céu Rachado', icon: '☄️', img: 'assets/intro_1_meteor.jpg', bg: 'linear-gradient(160deg,#1a0a1e,#3b0f2a,#0f172a)', text: 'Tudo começou em uma noite. Um meteoro caiu do céu, espalhando uma estranha névoa viral pela terra.' },
      { title: 'Um Mundo Mutado', icon: '🌿', img: 'assets/intro_2_mutation.jpg', bg: 'linear-gradient(160deg,#0c2419,#1b3a24,#0f172a)', text: 'As plantas cresceram muito rápido. Algumas viraram veneno mortal, enquanto outras se tornaram remédios preciosos.' },
      { title: 'Maldição da Noite', icon: '🌑', img: 'assets/intro_3_night_curse.jpg', bg: 'linear-gradient(160deg,#1e1b4b,#311042,#09090b)', text: 'O vírus dorme sob o sol, mas desperta furioso toda noite. Humanos são imunes à infecção direta, porém vulneráveis a mordidas e veneno.' },
      { title: 'A Última Fuga', icon: '🏃', img: 'assets/intro_4_escape.jpg', bg: 'linear-gradient(160deg,#2c1610,#451a03,#0f172a)', text: 'Uma a uma, as vilas caíram. Pelas ruínas, quatro sobreviventes correram rumo ao amanhecer em busca de abrigo.' },
      { title: 'Beira da Terra', icon: '🔥', img: 'assets/intro_5_shore.jpg', bg: 'linear-gradient(160deg,#172554,#0c4a6e,#431407)', text: 'Chegaram a uma costa cercada por mar, rios, florestas e montanhas — barreiras naturais contra monstros. A primeira fogueira foi acesa. Aqui eles tentam sobreviver.' }
    ]
  },

  ENDING_SLIDES: {
    id: [
      { title: 'Runtuhnya Sang Titan', icon: '💥', img: 'assets/ending_1_titan_fall.jpg', bg: 'linear-gradient(160deg,#450a0a,#7c2d12,#0f172a)', text: 'Dengan suara gemuruh yang mengguncang daratan, Apex Meteor Titan akhirnya tumbang. Kabut gelap yang selama ini menyelimuti kamp perlahan terurai oleh cahaya Api Ungun.' },
      { title: 'Fajar yang Sebenarnya', icon: '🌅', img: 'assets/ending_2_true_dawn.jpg', bg: 'linear-gradient(160deg,#7c2d12,#b45309,#1e3a8a)', text: 'Untuk pertama kalinya dalam seratus malam, matahari terbit tanpa rasa takut. Apa yang dulu hanyalah empat penyintas di tepi pantai, kini telah menjadi benteng kehidupan.' },
      { title: 'Babak Baru (End-Game)', icon: '🏰', img: 'assets/ending_3_new_chapter.jpg', bg: 'linear-gradient(160deg,#1e3a8a,#312e81,#0f172a)', text: 'Namun dunia di luar sana masih luas, dan sisa-sisa meteor belum sepenuhnya padam. Kini saatnya menata ulang kamp impianmu dan membuktikan seberapa lama desa ini mampu berdiri.' }
    ],
    en: [
      { title: 'Fall of the Titan', icon: '💥', img: 'assets/ending_1_titan_fall.jpg', bg: 'linear-gradient(160deg,#450a0a,#7c2d12,#0f172a)', text: 'With a roar that shook the earth, the Apex Meteor Titan finally fell. The dark mist slowly faded under the Bonfire light.' },
      { title: 'The True Dawn', icon: '🌅', img: 'assets/ending_2_true_dawn.jpg', bg: 'linear-gradient(160deg,#7c2d12,#b45309,#1e3a8a)', text: 'For the first time in a hundred nights, the sun rose without fear. Four survivors on a quiet shore had built a fortress of life.' },
      { title: 'A New Chapter (End-Game)', icon: '🏰', img: 'assets/ending_3_new_chapter.jpg', bg: 'linear-gradient(160deg,#1e3a8a,#312e81,#0f172a)', text: 'The world beyond remains vast. Now reshape your camp and prove how long your village can endure.' }
    ],
    es: [
      { title: 'La Caída del Titán', icon: '💥', img: 'assets/ending_1_titan_fall.jpg', bg: 'linear-gradient(160deg,#450a0a,#7c2d12,#0f172a)', text: 'Con un rugido estremecedor, el Apex Meteor Titan cayó. La niebla oscura se disipó bajo la luz de la hoguera.' },
      { title: 'El Verdadero Alba', icon: '🌅', img: 'assets/ending_2_true_dawn.jpg', bg: 'linear-gradient(160deg,#7c2d12,#b45309,#1e3a8a)', text: 'Por primera vez en cien noches, el sol salió sin miedo. Cuatro sobrevivientes levantaron una fortaleza de vida.' },
      { title: 'Nuevo Capítulo (End-Game)', icon: '🏰', img: 'assets/ending_3_new_chapter.jpg', bg: 'linear-gradient(160deg,#1e3a8a,#312e81,#0f172a)', text: 'El mundo exterior sigue siendo inmenso. Rediseña tu aldea y demuestra cuánto tiempo puede resistir.' }
    ],
    pt: [
      { title: 'A Queda do Titã', icon: '💥', img: 'assets/ending_1_titan_fall.jpg', bg: 'linear-gradient(160deg,#450a0a,#7c2d12,#0f172a)', text: 'Com um rugido que sacudiu a terra, o Apex Meteor Titan caiu. A névoa escura recuou diante da fogueira.' },
      { title: 'O Verdadeiro Amanhecer', icon: '🌅', img: 'assets/ending_2_true_dawn.jpg', bg: 'linear-gradient(160deg,#7c2d12,#b45309,#1e3a8a)', text: 'Pela primeira vez em cem noites, o sol nasceu sem medo. Quatro sobreviventes ergueram uma fortaleza de vida.' },
      { title: 'Novo Capítulo (End-Game)', icon: '🏰', img: 'assets/ending_3_new_chapter.jpg', bg: 'linear-gradient(160deg,#1e3a8a,#312e81,#0f172a)', text: 'O mundo lá fora ainda é vasto. Remodele sua vila e prove por quanto tempo ela consegue resistir.' }
    ]
  }
};
