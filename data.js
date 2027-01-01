// =========================================================
// THE NIGHT SURVIVES — STAGE 2 MASTER GAME DATA (GDD)
// =========================================================
window.TNS_DATA = {
  TILE: 24,
  MAP_W: 112,
  MAP_H: 76,
  DAY_SECONDS: 240,
  DAY_RATIO: 0.62,

  DIFFICULTIES: {
    mudah: { id: 'mudah', name: 'Mudah', refund: 1.0, monsterMult: 0.75, hungerMult: 0.75, permadeath: false, desc: 'Refund 100%, monster ringan, warga pingsan (tidak gugur).' },
    normal: { id: 'normal', name: 'Normal', refund: 0.8, monsterMult: 1.0, hungerMult: 1.0, permadeath: false, desc: 'Refund 80%, tantangan seimbang ala The Bonfire 2.' },
    berat: { id: 'berat', name: 'Berat', refund: 0.6, monsterMult: 1.3, hungerMult: 1.2, permadeath: false, desc: 'Refund 60%, monster ganas & cepat lapar.' },
    mimpi_buruk: { id: 'mimpi_buruk', name: 'Mimpi Buruk', refund: 0.4, monsterMult: 1.65, hungerMult: 1.35, permadeath: true, desc: 'Refund 40%, monster brutal, warga HP 0 gugur permanen!' }
  },

  RESOURCES: {
    wood: { name: 'Kayu', ico: '🪵' },
    plank: { name: 'Papan', ico: '🪜' },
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
    leather_raw: { name: 'Kulit Mentah', ico: '🦌' },
    leather: { name: 'Kulit Samak', ico: '🎒' },
    wool: { name: 'Wol', ico: '🧶' },
    cloth: { name: 'Kain', ico: '🧵' },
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
      name: 'Api Ungun', ico: '🔥', era: 1, maxLv: 10, maxCount: 1, workers: 2,
      req: [], baseCost: { wood: 8 }, terrain: ['land', 'beach'],
      desc: 'Pusat desa & pos Penjaga jalan kaki. Naikkan level untuk menambah slot penjaga & radius cahaya.'
    },
    tent: {
      name: 'Tenda Kecil', ico: '⛺', era: 1, maxLv: 3, maxCount: 1, workers: 0,
      req: ['bonfire'], baseCost: { wood: 10 }, terrain: ['land', 'beach'],
      desc: 'Basecamp awal: penyimpanan sementara, tidur sementara (4 warga), & makan sementara.'
    },
    woodcutter: {
      name: 'Pos Penebang', ico: '🪓', era: 1, maxLv: 5, maxCount: 4, workers: 2,
      req: ['tent'], baseCost: { wood: 12 }, terrain: ['land'],
      desc: 'Menghasilkan Kayu Gelondongan & menambah kapasitas simpan kayu.'
    },
    hunter: {
      name: 'Pos Berburu', ico: '🏹', era: 1, maxLv: 5, maxCount: 4, workers: 2,
      req: ['woodcutter'], baseCost: { wood: 14 }, terrain: ['land'],
      desc: 'Memburu hewan siang & memanen bangkai hewan/monster (Daging, Kulit, Tulang).'
    },
    cookhouse: {
      name: 'Tempat Makan', ico: '🍲', era: 1, maxLv: 5, maxCount: 3, workers: 2,
      req: ['hunter'], baseCost: { wood: 16 }, terrain: ['land'],
      desc: 'Koki mengolah Daging/Ikan/Tepung/Gandum jadi Makanan Matang. Warga makan di sini.'
    },
    hut: {
      name: 'Pondok Hunian', ico: '🏠', era: 2, maxLv: 5, maxCount: 12, workers: 0,
      req: ['cookhouse'], baseCost: { wood: 16 }, terrain: ['land'],
      desc: 'Kapasitas warga (+2/lv) & pulih HP/Energi lebih cepat. Lv 4-5 butuh Batu Bata.'
    },
    warehouse: {
      name: 'Gudang', ico: '📦', era: 2, maxLv: 10, maxCount: 6, workers: 0,
      req: ['cookhouse'], baseCost: { wood: 18 }, terrain: ['land'],
      desc: 'Memperbesar kapasitas Tas desa (+150/lv).'
    },
    fishing_dock: {
      name: 'Dermaga Pemancing', ico: '🎣', era: 2, maxLv: 5, maxCount: 4, workers: 2,
      req: ['cookhouse'], baseCost: { wood: 14 }, terrain: ['water_edge'],
      desc: 'Dibangun di tepi pantai/sungai/danau untuk menangkap Ikan Mentah.'
    },
    sawmill: {
      name: 'Penggergajian', ico: '🪚', era: 2, maxLv: 5, maxCount: 3, workers: 2,
      req: ['woodcutter'], baseCost: { wood: 20 }, terrain: ['land'],
      desc: 'Mengolah Kayu → Papan Kayu (membuka Era Infrastruktur & Bengkel).'
    },
    road: {
      name: 'Jalan', ico: '🛣️', era: 2, maxLv: 5, maxCount: 9999, workers: 0,
      req: ['sawmill'], baseCost: { wood: 2 }, terrain: ['land', 'beach'],
      desc: 'Tanpa batas jumlah! Mempercepat jalan kaki warga (+15% s/d +85%).'
    },
    mine: {
      name: 'Tambang Bukit', ico: '⛏️', era: 3, maxLv: 5, maxCount: 6, workers: 2,
      req: ['sawmill'], baseCost: { wood: 16, plank: 6 }, terrain: ['mine'],
      desc: 'Gali Batu & Tanah Liat. Lv 3+ buka Bijih Besi, Lv 5 buka Serpihan Meteor.'
    },
    brick_kiln: {
      name: 'Tungku Bata', ico: '🧱', era: 3, maxLv: 5, maxCount: 3, workers: 2,
      req: ['mine'], baseCost: { wood: 16, stone: 12 }, terrain: ['land'],
      desc: 'Membakar Tanah Liat + Kayu → Batu Bata (syarat bangunan abad pertengahan).'
    },
    workshop: {
      name: 'Bengkel Kerja', ico: '⚒️', era: 3, maxLv: 5, maxCount: 2, workers: 2,
      req: ['sawmill', 'mine'], baseCost: { plank: 10, stone: 12 }, terrain: ['land'],
      desc: 'Membuka crafting Alat Kerja (Palu, Kapak, Joran, Arit, Gerobak) & Senjata Awal.'
    },
    farm: {
      name: 'Pertanian', ico: '🌾', era: 3, maxLv: 5, maxCount: 6, workers: 2,
      req: ['warehouse', 'mine'], baseCost: { wood: 14, stone: 6 }, terrain: ['land'],
      desc: 'Menanam Gandum mutasi yang tumbuh cepat. +25% hasil dekat Sumur Desa.'
    },
    ranch: {
      name: 'Peternakan', ico: '🐑', era: 3, maxLv: 5, maxCount: 4, workers: 2,
      req: ['farm', 'hunter'], baseCost: { wood: 18, plank: 8 }, terrain: ['land'],
      desc: 'Beternak domba/sapi: menghasilkan Daging, Kulit Mentah, Wol, & Tulang.'
    },
    well: {
      name: 'Sumur Desa', ico: '⛲', era: 3, maxLv: 3, maxCount: 4, workers: 0,
      req: ['mine'], baseCost: { stone: 16, plank: 4 }, terrain: ['land'],
      desc: 'Aura air bersih: Pertanian & Peternakan di sekitarnya produksi +25%.'
    },
    tannery: {
      name: 'Penyamakan Kulit', ico: '🎒', era: 3, maxLv: 3, maxCount: 2, workers: 2,
      req: ['hunter', 'warehouse'], baseCost: { wood: 14, plank: 6 }, terrain: ['land'],
      desc: 'Mengolah Kulit Mentah → Kulit Samak (bahan armor & tas).'
    },
    wall: {
      name: 'Pagar / Tembok', ico: '🛡️', era: 3, maxLv: 10, maxCount: 150, workers: 0,
      req: ['mine'], baseCost: { wood: 6, stone: 4 }, terrain: ['land', 'beach'],
      desc: 'Menahan monster malam. Lv 5+ pakai Batu Bata jadi benteng kokoh.'
    },
    watchtower: {
      name: 'Menara Jaga', ico: '🗼', era: 3, maxLv: 5, maxCount: 10, workers: 2,
      req: ['sawmill', 'mine'], baseCost: { plank: 10, stone: 10 }, terrain: ['land', 'beach'],
      desc: 'Penjaga menyerang monster dari atas menara dengan aman.'
    },
    windmill: {
      name: 'Kincir Angin', ico: '🌬️', era: 4, maxLv: 5, maxCount: 2, workers: 2,
      req: ['farm', 'brick_kiln'], baseCost: { plank: 14, brick: 8 }, terrain: ['land'],
      desc: 'Menggiling Gandum → Tepung (dimasak jadi Roti di Tempat Makan).'
    },
    weaver: {
      name: 'Rumah Tenun', ico: '🧵', era: 4, maxLv: 5, maxCount: 2, workers: 2,
      req: ['ranch', 'workshop'], baseCost: { plank: 12, stone: 8 }, terrain: ['land'],
      desc: 'Mengolah Wol → Kain (untuk baju, layar Pelabuhan, & perban Klinik).'
    },
    smelter: {
      name: 'Tungku Besi', ico: '🏭', era: 4, maxLv: 5, maxCount: 3, workers: 2,
      req: ['mine', 'brick_kiln'], baseCost: { stone: 20, brick: 10 }, terrain: ['land'],
      desc: 'Bijih Besi + Kayu → Batangan Besi; Lv 4+ menghasilkan Baja.'
    },
    blacksmith: {
      name: 'Pandai Besi', ico: '⚔️', era: 4, maxLv: 5, maxCount: 2, workers: 2,
      req: ['smelter', 'workshop'], baseCost: { brick: 12, iron: 6 }, terrain: ['land'],
      desc: 'Menempa Alat, Senjata & Zirah Abad Pertengahan (Besi, Baja, Meteor).'
    },
    apothecary: {
      name: 'Rumah Herbal', ico: '🧪', era: 4, maxLv: 5, maxCount: 3, workers: 2,
      req: ['warehouse', 'farm'], baseCost: { plank: 10, stone: 8 }, terrain: ['land'],
      desc: 'Herbal → Obat Herbal; Lv 3+ Tanaman Racun → Botol Racun.'
    },
    infirmary: {
      name: 'Klinik Tabib', ico: '🏥', era: 4, maxLv: 5, maxCount: 2, workers: 2,
      req: ['apothecary', 'weaver'], baseCost: { plank: 12, brick: 10, cloth: 4 }, terrain: ['land'],
      desc: 'Merawat warga terluka/keracunan pakai Obat Herbal + Kain (pulih 3x lebih cepat).'
    },
    barracks: {
      name: 'Barak Latihan', ico: '🏰', era: 4, maxLv: 5, maxCount: 2, workers: 2,
      req: ['blacksmith', 'watchtower'], baseCost: { brick: 16, iron: 8 }, terrain: ['land'],
      desc: 'Melatih prajurit elit (menambah XP & stat STR/AGI warga lebih cepat).'
    },
    trade_port: {
      name: 'Pelabuhan Dagang', ico: '⛵', era: 4, maxLv: 5, maxCount: 1, workers: 1,
      req: ['sawmill', 'weaver'], baseCost: { plank: 20, stone: 12, cloth: 6 }, terrain: ['beach'],
      desc: 'Barter & jual material jadi Koin (unlimited) + beli Dekorasi End-Game.'
    },
    decor_statue: {
      name: 'Patung Survivor', ico: '🗿', era: 4, maxLv: 1, maxCount: 15, workers: 0,
      req: ['trade_port'], baseCost: {}, coinCost: 150, isDecor: true, terrain: ['land', 'beach'],
      desc: 'Dekorasi simbol keberhasilan desa (End-Game).'
    },
    decor_lantern: {
      name: 'Lentera Emas', ico: '🏮', era: 4, maxLv: 1, maxCount: 30, workers: 0,
      req: ['trade_port'], baseCost: {}, coinCost: 80, isDecor: true, terrain: ['land', 'beach'],
      desc: 'Dekorasi bercahaya hangat di malam hari.'
    },
    bridge_river: {
      name: 'Jembatan Sungai', ico: '🌉', era: 2, maxLv: 3, maxCount: 2, workers: 0,
      req: ['sawmill'], baseCost: { wood: 20, plank: 10 }, terrain: ['water'],
      desc: 'Bangun di lokasi sungai pilihanmu (maks 2) untuk membuka Area Seberang Sungai!'
    },
    bridge_cliff: {
      name: 'Jalur Tebing Zigzag', ico: '⛰️', era: 3, maxLv: 3, maxCount: 2, workers: 0,
      req: ['brick_kiln'], baseCost: { plank: 16, stone: 16, brick: 10 }, terrain: ['cliff', 'ocean'],
      desc: 'Jalan menanjak berkelok (zigzag) di dinding tebing (maks 2) untuk membuka Dataran Tinggi Utara!'
    }
  },

  // Multi-tile footprints (w x h in 24px tiles)
  FOOTPRINTS: {
    road: [1, 1], wall: [1, 1], decor_lantern: [1, 1], decor_statue: [2, 2],
    bonfire: [2, 2], tent: [2, 2], well: [2, 2], watchtower: [2, 2],
    bridge_river: [3, 2], bridge_cliff: [2, 3],
    hut: [3, 3], warehouse: [3, 3], woodcutter: [3, 3], hunter: [3, 3],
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

  MALE_NAMES: ['Bima', 'Raka', 'Damar', 'Tegar', 'Bayu', 'Galih', 'Arga', 'Wira', 'Satria', 'Nanda'],
  FEMALE_NAMES: ['Sari', 'Laras', 'Kira', 'Nadia', 'Tari', 'Dewi', 'Rani', 'Ayu', 'Sinta', 'Citra']
};
