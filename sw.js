// =========================================================
// THE NIGHT SURVIVES — Offline-First Service Worker (v2.7.0)
// =========================================================
const CACHE_NAME = 'tns-cache-v2.7.0';
const CORE_FILES = [
  './',
  './index.html',
  './style.css?v=2.7.0',
  './data.js?v=2.7.0',
  './audio.js?v=2.7.0',
  './renderer.js?v=2.7.0',
  './game.js?v=2.7.0',
  './manifest.json',
  './title-bg.jpg',
  './assets/favicon.svg',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/tex_grass.jpg',
  './assets/spr_tree_pine.webp',
  './assets/spr_tree_oak.webp',
  './assets/spr_tree_birch.webp',
  './assets/spr_rock_moss.webp',
  './assets/spr_mountain_ridge.webp',
  './assets/spr_north_backdrop.webp',
  './assets/spr_cliff_tile.webp',
  './assets/spr_bld_bonfire.webp',
  './assets/spr_bld_tent.webp',
  './assets/spr_bld_woodcutter.webp',
  './assets/spr_bld_hunter.webp',
  './assets/spr_bld_cookhouse.webp',
  './assets/spr_bld_hut.webp',
  './assets/spr_bld_watchtower.webp',
  './assets/spr_bld_warehouse.webp',
  './assets/spr_bld_well.webp',
  './assets/spr_bld_fishing_dock.webp',
  './assets/spr_bld_sawmill.webp',
  './assets/spr_bld_mine.webp',
  './assets/spr_bld_brick_kiln.webp',
  './assets/spr_bld_workshop.webp',
  './assets/spr_bld_blacksmith.webp',
  './assets/spr_bld_windmill.webp',
  './assets/spr_bld_trade_port.webp',
  './assets/spr_ani_chicken.webp',
  './assets/spr_ani_rabbit.webp',
  './assets/spr_ani_sheep.webp',
  './assets/spr_ani_deer.webp',
  './assets/spr_ani_buffalo.webp',
  './assets/intro_1_meteor.jpg',
  './assets/intro_2_mutation.jpg',
  './assets/intro_3_night_curse.jpg',
  './assets/intro_4_escape.jpg',
  './assets/intro_5_shore.jpg',
  './assets/ending_1_titan_fall.jpg',
  './assets/ending_2_true_dawn.jpg',
  './assets/ending_3_new_chapter.jpg'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_FILES)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: false }).then((cached) => {
      if (cached) return cached;
      return fetch(e.request).then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(e.request, clone));
        }
        return res;
      }).catch(() => caches.match('./index.html'));
    })
  );
});
