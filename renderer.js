// =========================================================
// THE NIGHT SURVIVES — 2.5D OBLIQUE HAND-PAINTED RENDERER
// Painted grass pattern, 3 transparent tree sprites, Y-depth sorting!
// =========================================================
window.TNS_RENDER = (() => {
  const Y_SCALE = 0.72; // 2.5D Oblique vertical ground compression

  // Preload lightweight painted assets (total ~52 KB!)
  const ASSETS = {};
  let grassPattern = null;
  function loadAsset(key, src) {
    if (typeof Image === 'undefined') return;
    const im = new Image();
    im.src = src;
    im.onload = () => { ASSETS[key] = im; if (key === 'grass') grassPattern = null; };
  }
  loadAsset('grass', 'assets/tex_grass.jpg');
  loadAsset('tree0', 'assets/spr_tree_pine.webp');
  loadAsset('tree1', 'assets/spr_tree_oak.webp');
  loadAsset('tree2', 'assets/spr_tree_birch.webp');
  loadAsset('rock', 'assets/spr_rock_moss.webp');
  loadAsset('mountain', 'assets/spr_mountain_ridge.webp');
  loadAsset('northBackdrop', 'assets/spr_north_backdrop.webp');
  loadAsset('cliffTile', 'assets/spr_cliff_tile.webp');
  loadAsset('bonfire', 'assets/spr_bld_bonfire.webp');
  loadAsset('tent', 'assets/spr_bld_tent.webp');
  loadAsset('woodcutter', 'assets/spr_bld_woodcutter.webp');
  loadAsset('hunter', 'assets/spr_bld_hunter.webp');
  loadAsset('cookhouse', 'assets/spr_bld_cookhouse.webp');
  loadAsset('hut', 'assets/spr_bld_hut.webp');
  loadAsset('watchtower', 'assets/spr_bld_watchtower.webp');
  loadAsset('warehouse', 'assets/spr_bld_warehouse.webp');
  loadAsset('well', 'assets/spr_bld_well.webp');
  loadAsset('fishing_dock', 'assets/spr_bld_fishing_dock.webp');
  // Wave 2B hand-painted 2.5D building sprites
  loadAsset('sawmill', 'assets/spr_bld_sawmill.webp');
  loadAsset('mine', 'assets/spr_bld_mine.webp');
  loadAsset('brick_kiln', 'assets/spr_bld_brick_kiln.webp');
  loadAsset('workshop', 'assets/spr_bld_workshop.webp');
  loadAsset('blacksmith', 'assets/spr_bld_blacksmith.webp');
  loadAsset('windmill', 'assets/spr_bld_windmill.webp');
  loadAsset('trade_port', 'assets/spr_bld_trade_port.webp');
  // 5 hand-painted wild animal sprites
  loadAsset('ani_chicken', 'assets/spr_ani_chicken.webp');
  loadAsset('ani_rabbit', 'assets/spr_ani_rabbit.webp');
  loadAsset('ani_sheep', 'assets/spr_ani_sheep.webp');
  loadAsset('ani_deer', 'assets/spr_ani_deer.webp');
  loadAsset('ani_buffalo', 'assets/spr_ani_buffalo.webp');

  function getSize(type, D) {
    return (D.FOOTPRINTS && D.FOOTPRINTS[type]) || [2, 2];
  }

  function hash(x, y) {
    const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return s - Math.floor(s);
  }

  function draw(ctx, state, cam, ghost, nowSec) {
    const D = window.TNS_DATA;
    const TILE = D.TILE;
    const W = window.innerWidth, H = window.innerHeight;
    ctx.clearRect(0, 0, W, H);
    if (!state) return;

    const qParticles = (window.TNS_QUALITY && typeof window.TNS_QUALITY.particles === 'number') ? window.TNS_QUALITY.particles : 0.75;
    const zX = cam.zoom;
    const zY = cam.zoom * Y_SCALE;

    const minX = Math.max(0, Math.floor((cam.x - W / (2 * zX)) / TILE) - 2);
    const maxX = Math.min(D.MAP_W - 1, Math.ceil((cam.x + W / (2 * zX)) / TILE) + 2);
    const minY = Math.max(0, Math.floor((cam.y - H / (2 * zY)) / TILE) - 2);
    const maxY = Math.min(D.MAP_H - 1, Math.ceil((cam.y + H / (2 * zY)) / TILE) + 3);

    const isWaterTile = (tx, ty) => {
      const g = state.map.grid[ty]?.[tx];
      return g === 'water' || g === 'ocean';
    };

    if (!grassPattern && ASSETS.grass && ctx.createPattern) {
      try { grassPattern = ctx.createPattern(ASSETS.grass, 'repeat'); } catch {}
    }

    // ===== LAYER 1: 2.5D SQUASHED GROUND PLANE =====
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.scale(zX, zY);
    ctx.translate(-cam.x, -cam.y);

    // Base seamless hand-painted grass fill covering visible area
    if (grassPattern) {
      ctx.fillStyle = grassPattern;
      ctx.fillRect(minX * TILE, minY * TILE, (maxX - minX + 1) * TILE, (maxY - minY + 1) * TILE);
    } else {
      ctx.fillStyle = '#6c7c46';
      ctx.fillRect(minX * TILE, minY * TILE, (maxX - minX + 1) * TILE, (maxY - minY + 1) * TILE);
    }

    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const t = state.map.grid[y][x];
        const px = x * TILE, py = y * TILE;
        const zone = state.map.zoneGrid[y][x];
        const locked = zone && !state.unlockedZones[zone];
        const n = hash(x, y);

        if (t === 'ocean') {
          // Depth gradient based on distance south from shoreline
          const distFromShore = !isWaterTile(x, y - 1) ? 0 : (!isWaterTile(x, y - 2) ? 1 : (!isWaterTile(x, y - 3) ? 2 : 3));
          const oceanCols = ['#367988', '#2c6878', '#245767', '#1d4958'];
          ctx.fillStyle = oceanCols[distFromShore];
          ctx.fillRect(px, py, TILE + 0.8, TILE + 0.8);
          // Subtle painterly caustic patches
          if (n > 0.62) {
            ctx.fillStyle = 'rgba(130, 198, 212, 0.12)';
            ctx.beginPath(); ctx.ellipse(px + 12, py + 12, 11, 5.5, 0.15, 0, Math.PI * 2); ctx.fill();
          }
          // Animated rolling shoreline foam & tide breathing
          if (!isWaterTile(x, y - 1)) {
            const tide = Math.sin(nowSec * 1.9 + x * 0.55) * 2.5;
            ctx.fillStyle = 'rgba(220, 245, 250, 0.30)';
            ctx.beginPath(); ctx.ellipse(px + TILE / 2, py + 7 + tide, TILE * 0.82, 7, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = 'rgba(242, 250, 252, 0.62)';
            ctx.beginPath(); ctx.ellipse(px + TILE / 2, py + 3 + tide * 0.6, TILE * 0.72, 4.2, 0, 0, Math.PI * 2); ctx.fill();
          } else if (distFromShore === 1 && (x % 2 === 0)) {
            const crest = Math.sin(nowSec * 1.6 + x * 0.7) * 2;
            ctx.fillStyle = 'rgba(218, 242, 248, 0.22)';
            ctx.beginPath(); ctx.roundRect(px - 2, py + 8 + crest, TILE + 4, 2.2, 2); ctx.fill();
          }
          // Open-water rolling ripples & subtle sunlight glint
          if ((x + y) % 5 === 0) {
            const wave = Math.sin(nowSec * 1.8 + x * 0.5 + y * 0.4) * 3.5;
            ctx.fillStyle = 'rgba(220, 242, 248, 0.20)';
            ctx.beginPath(); ctx.roundRect(px + 2 + wave, py + 10, 15, 2.3, 2); ctx.fill();
          }
          if (n > 0.90 && distFromShore >= 1) {
            const spark = 0.2 + Math.abs(Math.sin(nowSec * 2.5 + x * 1.7 + y)) * 0.4;
            ctx.fillStyle = `rgba(255, 250, 224, ${spark.toFixed(2)})`;
            ctx.beginPath(); ctx.arc(px + 12, py + 12, 1.5, 0, Math.PI * 2); ctx.fill();
          }
        } else if (t === 'beach') {
          // Smooth warm coastal sand with gentle horizontal dune bands (no blocky squares)
          const dune = Math.sin(x * 0.28 + y * 0.45) * 0.5 + 0.5;
          ctx.fillStyle = dune > 0.62 ? '#cdb284' : '#c3a779';
          ctx.fillRect(px, py, TILE + 0.8, TILE + 0.8);
          if (n > 0.58) {
            ctx.fillStyle = 'rgba(232, 214, 178, 0.22)';
            ctx.beginPath(); ctx.ellipse(px + TILE * 0.5, py + 11, TILE * 0.72, 5.5, -0.06, 0, Math.PI * 2); ctx.fill();
          }
          // Animated wet-sand darkening near ocean edge
          if (isWaterTile(x, y + 1)) {
            const wet = 6 + Math.sin(nowSec * 1.9 + x * 0.55) * 2.2;
            ctx.fillStyle = 'rgba(116, 92, 58, 0.42)';
            ctx.fillRect(px, py + TILE - wet, TILE + 0.8, wet + 1);
            ctx.fillStyle = 'rgba(235, 248, 252, 0.32)';
            ctx.beginPath(); ctx.ellipse(px + TILE / 2, py + TILE - wet + 1, TILE * 0.68, 2.5, 0, 0, Math.PI * 2); ctx.fill();
          }
          // Organic grass-to-sand transition along top edge of beach
          if (state.map.grid[y - 1]?.[x] === 'land') {
            ctx.fillStyle = '#6c7d46';
            ctx.beginPath(); ctx.ellipse(px + TILE / 2, py + 1, TILE * 0.82, 7, 0, 0, Math.PI * 2); ctx.fill();
            if (n > 0.5) {
              ctx.fillStyle = '#566836';
              ctx.beginPath(); ctx.ellipse(px + 6 + n * 10, py + 4, 5, 3, 0.2, 0, Math.PI * 2); ctx.fill();
            }
          }
          // Small coastal pebbles & shells
          if (n > 0.84) {
            ctx.fillStyle = 'rgba(92, 78, 58, 0.45)';
            ctx.beginPath(); ctx.ellipse(px + 7 + n * 8, py + 13, 2.6, 1.8, 0.3, 0, Math.PI * 2); ctx.fill();
          } else if (n < 0.06) {
            ctx.fillStyle = 'rgba(240, 232, 214, 0.65)';
            ctx.beginPath(); ctx.arc(px + 14, py + 11, 1.7, 0, Math.PI * 2); ctx.fill();
          }
        } else if (t === 'water') {
          const isLake = x < 52 && y >= 30 && y <= 62;
          const leftBank = !isWaterTile(x - 1, y);
          const rightBank = !isWaterTile(x + 1, y);
          const topBank = !isWaterTile(x, y - 1);
          const botBank = !isWaterTile(x, y + 1);
          const isEdge = leftBank || rightBank || topBank || botBank;

          if (isLake) {
            // Calm, STILL mirror-like lake water (NO flowing current!)
            ctx.fillStyle = isEdge ? '#448e91' : '#2e7178';
            ctx.fillRect(px, py, TILE + 0.8, TILE + 0.8);
            // Soft calm sky reflection highlight
            if (!isEdge && n > 0.45) {
              const breathe = 0.08 + Math.sin(nowSec * 0.9 + x * 0.8 + y * 0.6) * 0.04;
              ctx.fillStyle = `rgba(218, 244, 246, ${breathe.toFixed(3)})`;
              ctx.beginPath(); ctx.ellipse(px + TILE * 0.5, py + TILE * 0.48, 12, 4.5, -0.05, 0, Math.PI * 2); ctx.fill();
            }
            // Occasional slow stationary concentric ripple ring
            if (n > 0.84) {
              const rp = (nowSec * 0.35 + x * 0.41 + y * 0.27) % 1;
              ctx.strokeStyle = `rgba(220, 246, 248, ${((1 - rp) * 0.24).toFixed(2)})`;
              ctx.lineWidth = 1;
              ctx.beginPath(); ctx.ellipse(px + 14, py + 15, 3 + rp * 11, (3 + rp * 11) * 0.62, 0, 0, Math.PI * 2); ctx.stroke();
            }
            // Floating green notched lily pads near quiet lake shore
            if (isEdge && n > 0.58) {
              const lx = px + (leftBank ? 18 : rightBank ? 12 : 16);
              const ly = py + (topBank ? 18 : botBank ? 12 : 16);
              const sway = Math.sin(nowSec * 0.8 + x + y) * 0.6;
              ctx.fillStyle = '#4e7d43';
              ctx.beginPath();
              ctx.arc(lx + sway, ly, 4.2, 0.25, Math.PI * 1.9);
              ctx.lineTo(lx + sway, ly);
              ctx.closePath(); ctx.fill();
              if (n > 0.86) {
                // Tiny pale lotus blossom dot
                ctx.fillStyle = '#f9a8d4';
                ctx.beginPath(); ctx.arc(lx + sway + 1, ly - 1, 1.5, 0, Math.PI * 2); ctx.fill();
              }
            }
            // Smooth grassy/mossy lake shoreline lip
            if (leftBank) {
              ctx.fillStyle = '#526538';
              ctx.beginPath(); ctx.ellipse(px + 1, py + TILE / 2, 5, TILE * 0.68, 0, 0, Math.PI * 2); ctx.fill();
            }
            if (rightBank) {
              ctx.fillStyle = '#526538';
              ctx.beginPath(); ctx.ellipse(px + TILE - 1, py + TILE / 2, 5, TILE * 0.68, 0, 0, Math.PI * 2); ctx.fill();
            }
            if (topBank) {
              ctx.fillStyle = '#5a6e3e';
              ctx.beginPath(); ctx.ellipse(px + TILE / 2, py + 1, TILE * 0.68, 4.5, 0, 0, Math.PI * 2); ctx.fill();
            }
            if (botBank) {
              ctx.fillStyle = '#4c5f34';
              ctx.beginPath(); ctx.ellipse(px + TILE / 2, py + TILE - 1, TILE * 0.68, 4.5, 0, 0, Math.PI * 2); ctx.fill();
            }
          } else {
            // Flowing eastern river with current streaks, mossy banks & stones
            ctx.fillStyle = isEdge ? '#468796' : '#316d7e';
            ctx.fillRect(px, py, TILE + 0.8, TILE + 0.8);
            const flowY = ((nowSec * 18 + y * 9 + x * 5) % TILE);
            ctx.fillStyle = 'rgba(220, 245, 250, 0.24)';
            ctx.beginPath(); ctx.roundRect(px + 8 + (n - 0.5) * 8, py + flowY * 0.65, 2.4, 9, 2); ctx.fill();
            if (leftBank) {
              ctx.fillStyle = '#526238';
              ctx.beginPath(); ctx.ellipse(px + 1, py + TILE / 2, 6, TILE * 0.72, 0, 0, Math.PI * 2); ctx.fill();
              ctx.fillStyle = 'rgba(228, 246, 250, 0.34)';
              ctx.beginPath(); ctx.arc(px + 6, py + 12 + Math.sin(nowSec * 3 + y) * 1.5, 2.8, 0, Math.PI * 2); ctx.fill();
              if (n > 0.62) {
                ctx.fillStyle = '#757c80';
                ctx.beginPath(); ctx.ellipse(px + 4, py + 10, 4.2, 3, 0.2, 0, Math.PI * 2); ctx.fill();
              }
            }
            if (rightBank) {
              ctx.fillStyle = '#526238';
              ctx.beginPath(); ctx.ellipse(px + TILE - 1, py + TILE / 2, 6, TILE * 0.72, 0, 0, Math.PI * 2); ctx.fill();
              ctx.fillStyle = 'rgba(228, 246, 250, 0.34)';
              ctx.beginPath(); ctx.arc(px + TILE - 6, py + 12 + Math.cos(nowSec * 3 + y) * 1.5, 2.8, 0, Math.PI * 2); ctx.fill();
              if (n < 0.36) {
                ctx.fillStyle = '#757c80';
                ctx.beginPath(); ctx.ellipse(px + TILE - 4, py + 14, 4, 2.8, -0.2, 0, Math.PI * 2); ctx.fill();
              }
            }
            // Waterfall mist where river drops out of the northern cliff!
            if (state.map.grid[y - 1]?.[x] === 'cliff' || y === 20 || y === 21) {
              const mist = 0.35 + Math.sin(nowSec * 6 + x) * 0.14;
              ctx.fillStyle = `rgba(235, 250, 255, ${mist.toFixed(2)})`;
              ctx.fillRect(px + 1, py + flowY * 0.5, TILE - 2, 7);
              ctx.beginPath(); ctx.ellipse(px + TILE / 2, py + TILE - 4, TILE * 0.6, 5.5, 0, 0, Math.PI * 2); ctx.fill();
            }
          }
        } else if (t === 'cliff') {
          // Layered stratified cliff face with moss overhang & base shadow
          const isTop = state.map.grid[y - 1]?.[x] !== 'cliff';
          const isBot = state.map.grid[y + 1]?.[x] !== 'cliff';
          ctx.fillStyle = '#4c5358';
          ctx.fillRect(px, py, TILE + 0.8, TILE + 0.8);
          // Warm rock strata bands
          ctx.fillStyle = n > 0.5 ? '#5b6166' : '#434a4f';
          ctx.fillRect(px, py + 5, TILE + 0.8, 7);
          ctx.fillStyle = '#363c40';
          ctx.fillRect(px, py + 13, TILE + 0.8, 6);
          // Vertical rock cracks
          if (n > 0.45) {
            ctx.fillStyle = 'rgba(26, 30, 34, 0.58)';
            ctx.fillRect(px + 4 + n * 12, py + 2, 2, TILE - 4);
          }
          if (isTop) {
            // Sunlit lip + moss overhang
            ctx.fillStyle = '#7b8389';
            ctx.fillRect(px, py, TILE + 0.8, 4.5);
            ctx.fillStyle = 'rgba(84, 108, 56, 0.72)';
            ctx.beginPath(); ctx.ellipse(px + TILE / 2, py + 2, TILE * 0.62, 4.2, 0, 0, Math.PI * 2); ctx.fill();
          }
          if (isBot) {
            // Shadowed foot of cliff + scree pebbles
            ctx.fillStyle = 'rgba(20, 24, 28, 0.48)';
            ctx.fillRect(px, py + TILE - 6, TILE + 0.8, 6);
            if (n > 0.55) {
              ctx.fillStyle = '#6c7378';
              ctx.beginPath(); ctx.ellipse(px + 9, py + TILE - 2, 4.5, 2.8, 0.1, 0, Math.PI * 2); ctx.fill();
            }
          }
        } else if (t === 'mountain') {
          // Soft cohesive alpine foothill base (large connected 2.5D mountain massifs are drawn on Layer 2!)
          const isFoot = state.map.grid[y + 1]?.[x] !== 'mountain';
          const depthCols = ['#3c464f', '#424c54', '#495358', '#525b52', '#5b654d', '#636e4c', '#697549'];
          ctx.fillStyle = depthCols[Math.min(depthCols.length - 1, Math.max(0, y))];
          ctx.fillRect(px, py, TILE + 0.8, TILE + 0.8);
          if (isFoot) {
            const g = ctx.createLinearGradient(px, py, px, py + TILE);
            g.addColorStop(0, 'rgba(91, 102, 74, 0.72)');
            g.addColorStop(0.65, 'rgba(108, 124, 70, 0.25)');
            g.addColorStop(1, 'rgba(108, 124, 70, 0)');
            ctx.fillStyle = g;
            ctx.fillRect(px, py, TILE + 0.8, TILE + 0.8);
          }
        } else if (t === 'forest') {
          // Deep mossy forest floor tint blended over painted grass!
          ctx.fillStyle = 'rgba(34, 52, 26, 0.42)';
          ctx.fillRect(px, py, TILE + 0.8, TILE + 0.8);
        } else if (t === 'mine') {
          ctx.fillStyle = 'rgba(84, 88, 92, 0.38)';
          ctx.fillRect(px, py, TILE + 0.8, TILE + 0.8);
          ctx.fillStyle = '#5c6266';
          ctx.beginPath(); ctx.ellipse(px + 12, py + 14, 11, 7.5, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#8b9296';
          ctx.beginPath(); ctx.ellipse(px + 9, py + 11, 6, 4, -0.2, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#d98a36';
          ctx.fillRect(px + 11, py + 11, 4, 3.5);
        }
      }
    }

    // Seamless locked-zone overlay (row-merged spans, zero grid seams!)
    ctx.fillStyle = 'rgba(14, 20, 30, 0.34)';
    ctx.beginPath();
    for (let y = minY; y <= maxY; y++) {
      let runX = -1;
      for (let x = minX; x <= maxX + 1; x++) {
        const z = x <= maxX ? state.map.zoneGrid[y][x] : null;
        const isLock = z && !state.unlockedZones[z];
        if (isLock && runX < 0) runX = x;
        else if (!isLock && runX >= 0) {
          ctx.rect(runX * TILE, y * TILE, (x - runX) * TILE, TILE + 0.02);
          runX = -1;
        }
      }
    }
    ctx.fill();

    // Roads (flat on ground plane)
    state.buildings.filter(b => b.type === 'road').forEach(b => {
      if (b.x < minX - 1 || b.x > maxX + 1 || b.y < minY - 1 || b.y > maxY + 1) return;
      const bx = b.x * TILE, by = b.y * TILE;
      const cols = ['#9c7a4c', '#827c73', '#a67b4d', '#9ba3ab', '#d8dee4'];
      ctx.fillStyle = b.built ? cols[Math.min(4, b.lv - 1)] : 'rgba(56,189,248,0.32)';
      ctx.beginPath(); ctx.roundRect(bx + 1, by + 1, TILE - 2, TILE - 2, 4); ctx.fill();
    });

    // Bridges (flat on water/cliff plane)
    state.buildings.filter(b => b.type === 'bridge_river' || b.type === 'bridge_cliff').forEach(b => {
      const [bw, bh] = getSize(b.type, D);
      if (b.x + bw < minX - 1 || b.x > maxX + 1 || b.y + bh < minY - 1 || b.y > maxY + 1) return;
      drawBuilding(ctx, b, nowSec, D, true);
    });

    // Synergy aura rings (flat on ground plane)
    if (qParticles >= 0.4) {
      state.buildings.forEach(b => {
        if (!b.built) return;
        const [bw, bh] = getSize(b.type, D);
        if (b.x + bw < minX - 1 || b.x > maxX + 1 || b.y + bh < minY - 1 || b.y > maxY + 1) return;
        const cx = (b.x + bw / 2) * TILE, cy = (b.y + bh / 2) * TILE;
        if (b.type === 'well') {
          ctx.save();
          ctx.strokeStyle = `rgba(56, 189, 248, ${0.28 + Math.sin(nowSec * 2 + b.id) * 0.08})`;
          ctx.lineWidth = 1.6; ctx.setLineDash([5, 5]);
          ctx.beginPath(); ctx.arc(cx, cy, TILE * 5, 0, Math.PI * 2); ctx.stroke();
          ctx.restore();
        } else if (b.type === 'workshop' || b.type === 'blacksmith') {
          if (state.buildings.some(w => w.built && w.type === 'warehouse' && Math.hypot(w.x - b.x, w.y - b.y) <= 6)) {
            ctx.strokeStyle = 'rgba(251, 191, 36, 0.34)'; ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.arc(cx, cy, Math.max(bw, bh) * TILE * 0.65, 0, Math.PI * 2); ctx.stroke();
          }
        } else if (b.type === 'cookhouse') {
          if (state.buildings.some(h => h.built && h.type === 'hut' && Math.hypot(h.x - b.x, h.y - b.y) <= 6)) {
            ctx.strokeStyle = 'rgba(74, 222, 128, 0.34)'; ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.arc(cx, cy, Math.max(bw, bh) * TILE * 0.65, 0, Math.PI * 2); ctx.stroke();
          }
        }
      });
    }

    // Placement grid & ghost (on ground plane so footprints match taps 100%)
    if (ghost) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)'; ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = minX; x <= maxX + 1; x++) { ctx.moveTo(x * TILE, minY * TILE); ctx.lineTo(x * TILE, (maxY + 1) * TILE); }
      for (let y = minY; y <= maxY + 1; y++) { ctx.moveTo(minX * TILE, y * TILE); ctx.lineTo((maxX + 1) * TILE, y * TILE); }
      ctx.stroke();
      const [gw, gh] = getSize(ghost.type, D);
      const gx = ghost.tx * TILE, gy = ghost.ty * TILE, bw = gw * TILE, bh = gh * TILE;
      ctx.fillStyle = ghost.valid ? 'rgba(34, 197, 94, 0.36)' : 'rgba(239, 68, 68, 0.44)';
      ctx.strokeStyle = ghost.valid ? '#4ade80' : '#f87171'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.roundRect(gx + 1, gy + 1, bw - 2, bh - 2, 6); ctx.fill(); ctx.stroke();
      ctx.restore();
    }

    ctx.restore();

    // ===== LAYER 2: 2.5D UPRIGHT Y-SORTED WORLD OBJECTS =====
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.scale(zX, zX); // Upright aspect ratio! Ground Y is projected via * Y_SCALE
    ctx.translate(-cam.x, -cam.y * Y_SCALE);

    const pad = TILE * 4;
    const vLeft = cam.x - W / (2 * zX) - pad;
    const vRight = cam.x + W / (2 * zX) + pad;
    const vTop = cam.y - H / (2 * zY) - pad;
    const vBottom = cam.y + H / (2 * zY) + pad;
    const inView = (x, y) => x >= vLeft && x <= vRight && y >= vTop && y <= vBottom;

    // Northern elevated 55° bird's-eye diorama edge (forest canopies & stepped mossy rock ledges, NO flat side-view peaks!)
    const nbSpr = ASSETS.northBackdrop;
    if (vTop < TILE * 11) {
      const stripBotY = 7.95 * TILE * Y_SCALE;
      const tileW = 24 * TILE; // ~768px per segment
      if (nbSpr) {
        const tileH = tileW * (nbSpr.height / Math.max(1, nbSpr.width));
        // Soft deep forest mist band filling above the top of the backdrop so no blank gap appears when zooming far out
        ctx.fillStyle = '#26342a';
        ctx.fillRect(Math.max(-TILE * 10, vLeft - TILE * 4), stripBotY - tileH - TILE * 8, (vRight - vLeft) + TILE * 14, TILE * 8.4);

        const startIdx = Math.max(-1, Math.floor((vLeft - tileW) / tileW));
        const endIdx = Math.min(Math.ceil((D.MAP_W * TILE) / tileW) + 1, Math.ceil((vRight + tileW) / tileW));
        for (let i = startIdx; i <= endIdx; i++) {
          const sx = i * tileW;
          ctx.save();
          // Alternate gentle horizontal flip for organic continuous variety without visible repetition
          if (Math.abs(i) % 2 === 1) {
            ctx.translate(sx + tileW, stripBotY - tileH + 14);
            ctx.scale(-1, 1);
            ctx.drawImage(nbSpr, 0, 0, tileW + 2, tileH);
          } else {
            ctx.drawImage(nbSpr, sx, stripBotY - tileH + 14, tileW + 2, tileH);
          }
          ctx.restore();
        }
      } else {
        // Soft fallback forest strip before sprite finishes loading
        ctx.fillStyle = '#2f402d';
        ctx.fillRect(Math.max(0, vLeft), stripBotY - 120, Math.min(D.MAP_W * TILE, vRight) - Math.max(0, vLeft), 120);
      }
    }

    // Tall elevated 50° 3/4 hand-painted cliff escarpment (clearly towers above the forest trees!)
    if (vTop < TILE * 23 && vBottom > TILE * 15) {
      const cliffTopY = 16.5 * TILE * Y_SCALE;
      const cliffBotY = 21.4 * TILE * Y_SCALE;
      const cliffH = cliffBotY - cliffTopY; // ~113px visual height
      const startTx = Math.max(0, Math.floor(vLeft / TILE) - 1);
      const endTx = Math.min(D.MAP_W - 1, Math.ceil(vRight / TILE) + 1);
      const cliffBridges = state.buildings.filter(b => b.type === 'bridge_cliff' && b.built);

      const cSpr = ASSETS.cliffTile;
      if (cSpr) {
        const segW = Math.round(cliffH * (cSpr.width / Math.max(1, cSpr.height)));
        const startS = Math.max(0, Math.floor((vLeft - segW) / segW));
        const endS = Math.min(Math.ceil((D.MAP_W * TILE) / segW), Math.ceil((vRight + segW) / segW));
        for (let s = startS; s <= endS; s++) {
          const sx = s * segW;
          ctx.save();
          if (s % 2 === 1) {
            ctx.translate(sx + segW, cliffTopY - 8);
            ctx.scale(-1, 1);
            ctx.drawImage(cSpr, 0, 0, segW + 2, cliffH + 14);
          } else {
            ctx.drawImage(cSpr, sx, cliffTopY - 8, segW + 2, cliffH + 14);
          }
          ctx.restore();
        }
      } else {
        // Fallback stratified cliff before sprite finishes loading
        const faceG = ctx.createLinearGradient(0, cliffTopY, 0, cliffBotY);
        faceG.addColorStop(0, '#72797c');
        faceG.addColorStop(0.5, '#4f565b');
        faceG.addColorStop(1, '#31373b');
        ctx.fillStyle = faceG;
        ctx.fillRect(startTx * TILE, cliffTopY, (endTx - startTx + 1) * TILE, cliffH);
      }

      // Overlay live waterfall plunge cascade & carved wooden/stone rampway bridges
      for (let tx = startTx; tx <= endTx; tx++) {
        const px = tx * TILE;
        const n = hash(tx, 19);
        const isRiver = state.map.grid[21]?.[tx] === 'water' || state.map.grid[20]?.[tx] === 'water';
        const onBridge = cliffBridges.some(b => {
          const [bw] = getSize(b.type, D);
          return tx >= b.x && tx < b.x + bw;
        });

        if (isRiver) {
          const wfG = ctx.createLinearGradient(px, cliffTopY + 12, px, cliffBotY + 8);
          wfG.addColorStop(0, '#7ed0e2');
          wfG.addColorStop(0.55, '#4c9fb3');
          wfG.addColorStop(1, '#316d7e');
          ctx.fillStyle = wfG;
          ctx.fillRect(px, cliffTopY + 10, TILE + 0.8, cliffH - 2);
          for (let s = 0; s < 3; s++) {
            const fy = ((nowSec * 92 + s * 34 + tx * 11) % (cliffH - 8));
            ctx.fillStyle = 'rgba(235, 250, 255, 0.62)';
            ctx.fillRect(px + 4 + s * 9 + (n - 0.5) * 3, cliffTopY + 10 + fy, 3.2, 18);
          }
          const mist = 0.44 + Math.sin(nowSec * 5 + tx) * 0.14;
          ctx.fillStyle = `rgba(235, 250, 255, ${mist.toFixed(2)})`;
          ctx.beginPath(); ctx.ellipse(px + TILE / 2, cliffBotY + 4, TILE * 0.85, 13, 0, 0, Math.PI * 2); ctx.fill();
        } else if (onBridge) {
          ctx.fillStyle = '#8b633c';
          ctx.fillRect(px + 2, cliffTopY + 8, TILE - 4, cliffH - 4);
          ctx.strokeStyle = '#472f18'; ctx.lineWidth = 1.6;
          for (let ry = cliffTopY + 14; ry < cliffBotY; ry += 9) {
            ctx.beginPath(); ctx.moveTo(px + 3, ry); ctx.lineTo(px + TILE - 3, ry); ctx.stroke();
          }
          ctx.fillStyle = '#5c3c20';
          ctx.fillRect(px + 1, cliffTopY + 6, 3, cliffH);
          ctx.fillRect(px + TILE - 4, cliffTopY + 6, 3, cliffH);
        }
      }
      // Natural earthen path leading out of each built cliff bridge into the cleared forest corridor
      cliffBridges.forEach(b => {
        if (b.y > 24) return;
        const [bw] = getSize(b.type, D);
        const mx = (b.x + bw / 2) * TILE;
        ctx.save();
        const trailG = ctx.createLinearGradient(0, cliffBotY, 0, cliffBotY + 4.8 * TILE * Y_SCALE);
        trailG.addColorStop(0, 'rgba(146, 120, 82, 0.78)');
        trailG.addColorStop(0.6, 'rgba(134, 112, 74, 0.45)');
        trailG.addColorStop(1, 'rgba(120, 102, 66, 0)');
        ctx.fillStyle = trailG;
        ctx.beginPath();
        ctx.moveTo(mx - bw * TILE * 0.42, cliffBotY - 2);
        ctx.quadraticCurveTo(mx - bw * TILE * 0.56, cliffBotY + 2.4 * TILE * Y_SCALE, mx - bw * TILE * 0.36, cliffBotY + 4.8 * TILE * Y_SCALE);
        ctx.lineTo(mx + bw * TILE * 0.36, cliffBotY + 4.8 * TILE * Y_SCALE);
        ctx.quadraticCurveTo(mx + bw * TILE * 0.56, cliffBotY + 2.4 * TILE * Y_SCALE, mx + bw * TILE * 0.42, cliffBotY - 2);
        ctx.closePath(); ctx.fill();
        ctx.restore();
      });
    }

    const drawList = [];

    // Forest props (3 transparent painted tree sprites, mossy boulders, herbs, poison)
    state.map.props.forEach(p => {
      const wx = (p.x + 0.5) * TILE, wy = (p.y + 0.5) * TILE;
      if (!inView(wx, wy)) return;
      drawList.push({ sortY: wy, fn: () => drawProp25D(ctx, p, wx, wy * Y_SCALE, nowSec, qParticles) });
    });

    // Buildings (except flat roads & bridges already on Layer 1)
    state.buildings.forEach(b => {
      if (b.type === 'road' || b.type === 'bridge_river' || b.type === 'bridge_cliff') return;
      const [bw, bh] = getSize(b.type, D);
      const wx = (b.x + bw / 2) * TILE, wy = (b.y + bh * 0.85) * TILE;
      if (!inView(wx, wy)) return;
      drawList.push({ sortY: wy, fn: () => drawBuilding25D(ctx, b, wx, (b.y + bh / 2) * TILE * Y_SCALE, bw * TILE, bh * TILE, nowSec, D, qParticles, state) });
    });

    // Rally Flag
    if (state.rallyPoint && inView(state.rallyPoint.x, state.rallyPoint.y)) {
      const rx = state.rallyPoint.x, ry = state.rallyPoint.y;
      drawList.push({
        sortY: ry,
        fn: () => {
          const sy = ry * Y_SCALE;
          const wave = Math.sin(nowSec * 6) * 2.5;
          ctx.save();
          ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.ellipse(rx, sy, 15 + Math.sin(nowSec * 4) * 2, 10, 0, 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = '#e2e8f0'; ctx.fillRect(rx - 1.5, sy - 28, 3, 29);
          ctx.fillStyle = '#ef4444';
          ctx.beginPath(); ctx.moveTo(rx + 1, sy - 28); ctx.lineTo(rx + 18, sy - 22 + wave); ctx.lineTo(rx + 1, sy - 15); ctx.closePath(); ctx.fill();
          ctx.restore();
        }
      });
    }

    // Carcasses
    (state.carcasses || []).forEach(c => {
      if (!inView(c.x, c.y)) return;
      drawList.push({
        sortY: c.y,
        fn: () => {
          const sy = c.y * Y_SCALE;
          ctx.fillStyle = 'rgba(127, 29, 29, 0.42)';
          ctx.beginPath(); ctx.ellipse(c.x, sy + 3, 12, 5, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = c.col || '#7f1d1d';
          ctx.beginPath(); ctx.ellipse(c.x, sy, 9, 5, 0.2, 0, Math.PI * 2); ctx.fill();
          ctx.font = '11px sans-serif'; ctx.textAlign = 'center';
          ctx.fillText('🥩', c.x, sy - 7);
        }
      });
    });

    // Daytime Animals (5 distinct species: chicken, rabbit, sheep, deer, buffalo!)
    (state.animals || []).forEach(a => {
      if (!inView(a.x, a.y)) return;
      drawList.push({
        sortY: a.y,
        fn: () => {
          const sy = a.y * Y_SCALE;
          const isGrazing = (a.grazeTimer || 0) > 0;
          const hop = isGrazing ? 0 : Math.abs(Math.sin(nowSec * (a.kind === 'rabbit' || a.kind === 'chicken' ? 5.5 : 3.4) + a.id)) * (a.kind === 'rabbit' ? 2.5 : 1.4);
          const grazeBob = isGrazing ? Math.sin(nowSec * 3.5 + a.id) * 1.4 + 2.2 : 0;
          const shW = a.kind === 'buffalo' ? 13 : (a.kind === 'deer' ? 10 : (a.kind === 'sheep' ? 8.5 : 5.5));
          ctx.fillStyle = 'rgba(18, 22, 16, 0.28)';
          ctx.beginPath(); ctx.ellipse(a.x, sy + 5, shW, 3.2, 0, 0, Math.PI * 2); ctx.fill();

          ctx.save();
          ctx.translate(a.x, sy);
          if (a.facing && a.facing < 0) ctx.scale(-1, 1);

          const aSpr = ASSETS['ani_' + a.kind];
          if (aSpr) {
            const targetH = a.kind === 'buffalo' ? 30 : (a.kind === 'deer' ? 31 : (a.kind === 'sheep' ? 23 : (a.kind === 'rabbit' ? 16 : 15)));
            const dw = targetH * (aSpr.width / Math.max(1, aSpr.height));
            if (isGrazing) ctx.rotate(0.14);
            ctx.drawImage(aSpr, -dw / 2, -targetH + 5 - hop + grazeBob * 0.4, dw, targetH);
          } else if (a.kind === 'buffalo') {
            // Heavy dark horned buffalo
            ctx.fillStyle = '#2d2624';
            ctx.fillRect(-9, 0 - hop * 0.25, 3, 6); ctx.fillRect(5, 0 - hop * 0.25, 3, 6);
            ctx.fillStyle = '#3d3330';
            ctx.beginPath(); ctx.ellipse(0, -4 - hop, 12.5, 7.2, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#2b2320';
            ctx.beginPath(); ctx.ellipse(8, -7 - hop, 6.2, 5.4, 0, 0, Math.PI * 2); ctx.fill(); // hump/shoulder
            ctx.beginPath(); ctx.ellipse(12, -5 - hop + grazeBob, 5.2, 4.2, 0.2, 0, Math.PI * 2); ctx.fill(); // head
            // Curved wide horns
            ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(11, -8 - hop + grazeBob); ctx.quadraticCurveTo(8, -14 - hop + grazeBob, 14, -14 - hop + grazeBob);
            ctx.moveTo(14, -8 - hop + grazeBob); ctx.quadraticCurveTo(18, -13 - hop + grazeBob, 15, -14 - hop + grazeBob);
            ctx.stroke();
          } else if (a.kind === 'deer') {
            ctx.fillStyle = '#6e4522';
            ctx.fillRect(-6, 1 - hop * 0.3, 2, 5); ctx.fillRect(3, 1 - hop * 0.3, 2, 5);
            ctx.fillStyle = '#9e6b3b';
            ctx.beginPath(); ctx.ellipse(0, -2 - hop, 9, 5, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#e6d5bc';
            ctx.beginPath(); ctx.arc(-8, -2 - hop, 2.2, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#8b5a2e';
            ctx.fillRect(5, -9 - hop + grazeBob * 0.6, 4, 8);
            ctx.fillStyle = '#a87444';
            ctx.beginPath(); ctx.ellipse(9, -10 - hop + grazeBob, 4.8, 3.4, 0.15, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#5c3c20'; ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(8, -13 - hop + grazeBob); ctx.lineTo(5, -19 - hop + grazeBob);
            ctx.moveTo(6, -16 - hop + grazeBob); ctx.lineTo(9, -18 - hop + grazeBob);
            ctx.moveTo(10, -13 - hop + grazeBob); ctx.lineTo(13, -18 - hop + grazeBob);
            ctx.stroke();
          } else if (a.kind === 'sheep') {
            // Fluffy wool sheep with dark face
            ctx.fillStyle = '#38322c';
            ctx.fillRect(-5, 1 - hop * 0.3, 2, 4.5); ctx.fillRect(3, 1 - hop * 0.3, 2, 4.5);
            ctx.fillStyle = '#e8e4da';
            ctx.beginPath(); ctx.ellipse(0, -3 - hop, 8.2, 5.8, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#f3efe6';
            ctx.beginPath(); ctx.arc(-3, -5 - hop, 3.8, 0, Math.PI * 2); ctx.arc(2.5, -5.2 - hop, 3.6, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#3b3530';
            ctx.beginPath(); ctx.ellipse(8, -4.5 - hop + grazeBob, 3.6, 2.8, 0.2, 0, Math.PI * 2); ctx.fill();
          } else if (a.kind === 'chicken') {
            // Little speckled farm chicken with red comb & yellow beak
            ctx.strokeStyle = '#d97706'; ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.moveTo(-1.5, 1); ctx.lineTo(-1.5, 4); ctx.moveTo(2, 1); ctx.lineTo(2, 4); ctx.stroke();
            ctx.fillStyle = '#efe8d8';
            ctx.beginPath(); ctx.ellipse(0, -1.5 - hop, 4.5, 3.4, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#f5f0e6';
            ctx.beginPath(); ctx.arc(3.5, -4.2 - hop + grazeBob * 0.7, 2.4, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#dc2626';
            ctx.beginPath(); ctx.arc(3.4, -6.8 - hop + grazeBob * 0.7, 1.3, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#f59e0b';
            ctx.beginPath(); ctx.moveTo(5.6, -4.2 - hop + grazeBob * 0.7); ctx.lineTo(8, -3.5 - hop + grazeBob * 0.7); ctx.lineTo(5.6, -3 - hop + grazeBob * 0.7); ctx.closePath(); ctx.fill();
          } else {
            // Rabbit with fluffy tail & long ears
            ctx.fillStyle = '#e8e4dc';
            ctx.beginPath(); ctx.ellipse(0, -1 - hop, 5.5, 3.8, 0, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(-5.2, -1.5 - hop, 2, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(4.5, -4 - hop + grazeBob * 0.6, 3.2, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#d4cfc5';
            ctx.beginPath(); ctx.ellipse(3.5, -8.5 - hop + grazeBob * 0.6, 1.3, 3.5, -0.2, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.ellipse(5.8, -8.2 - hop + grazeBob * 0.6, 1.3, 3.5, 0.15, 0, Math.PI * 2); ctx.fill();
          }
          ctx.restore();

          // Small HP bar only when damaged
          if (a.maxHp && a.hp < a.maxHp) {
            ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(a.x - 10, sy - 20, 20, 3);
            ctx.fillStyle = '#ef4444'; ctx.fillRect(a.x - 10, sy - 20, 20 * Math.max(0, a.hp / a.maxHp), 3);
          }
        }
      });
    });

    // Villagers
    const isCheering = (state.cheerTimer || 0) > 0;
    state.villagers.forEach(v => {
      if (v.dead || v.sheltered || !inView(v.x, v.y)) return;
      drawList.push({ sortY: v.y, fn: () => drawChibiVillager(ctx, v, v.x, v.y * Y_SCALE, nowSec, D, isCheering) });
    });

    // Waiting Recruit Survivor NPC near Bonfire (with tappable golden ? badge!)
    if (state.pendingRecruit && typeof state.pendingRecruit.x === 'number' && inView(state.pendingRecruit.x, state.pendingRecruit.y)) {
      const r = state.pendingRecruit;
      const fakeV = {
        id: 9000 + ((r.name.charCodeAt(0) || 1) % 37),
        name: r.name,
        gender: r.gender,
        state: r.arrived ? 'idle' : 'walk',
        facingX: r.facingX || 1,
        facingY: r.facingY || 1,
        equip: {},
        carrying: null,
        statPts: 0
      };
      drawList.push({
        sortY: r.y,
        fn: () => {
          const sy = r.y * Y_SCALE;
          drawChibiVillager(ctx, fakeV, r.x, sy, nowSec, D, false);
          const bob = Math.sin(nowSec * 5.2) * 2.5;
          // Pulsing amber halo ring on ground
          ctx.save();
          ctx.strokeStyle = `rgba(251, 191, 36, ${(0.35 + Math.sin(nowSec * 4) * 0.2).toFixed(2)})`;
          ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.ellipse(r.x, sy + 4.5, 9.5, 3.8, 0, 0, Math.PI * 2); ctx.stroke();
          // Golden ? speech badge above head
          ctx.fillStyle = '#f59e0b';
          ctx.beginPath(); ctx.arc(r.x, sy - 30 + bob, 7.2, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#fef3c7'; ctx.lineWidth = 1.3; ctx.stroke();
          ctx.fillStyle = '#0f172a'; ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('?', r.x, sy - 29.6 + bob);
          ctx.restore();
        }
      });
    }

    // Monsters & Bosses (Distinct silhouettes: ears/wings/legs/tusks/horns!)
    state.monsters.forEach(m => {
      if (!inView(m.x, m.y)) return;
      drawList.push({
        sortY: m.y,
        fn: () => {
          const sy = m.y * Y_SCALE;
          const pulse = Math.sin(nowSec * 7 + m.id) * 0.8;
          if (m.enraged) {
            ctx.save();
            ctx.strokeStyle = `rgba(239, 68, 68, ${0.5 + Math.sin(nowSec * 12) * 0.3})`; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.arc(m.x, sy, m.r + 7 + Math.sin(nowSec * 10) * 2, 0, Math.PI * 2); ctx.stroke();
            ctx.restore();
          }
          if (m.skillPulse > 0) {
            const k = 1 - m.skillPulse;
            ctx.save();
            ctx.strokeStyle = m.bossDay === 60 ? `rgba(168, 85, 247, ${m.skillPulse})` : `rgba(251, 146, 60, ${m.skillPulse})`;
            ctx.lineWidth = 3;
            ctx.beginPath(); ctx.ellipse(m.x, sy, m.r + k * 78, (m.r + k * 78) * Y_SCALE, 0, 0, Math.PI * 2); ctx.stroke();
            ctx.restore();
          }
          ctx.fillStyle = 'rgba(0,0,0,0.34)';
          ctx.beginPath(); ctx.ellipse(m.x, sy + m.r * 0.65, m.r * 0.9, m.r * 0.36, 0, 0, Math.PI * 2); ctx.fill();

          const bodyCol = m.hitFlash > 0 ? '#ffffff' : m.col;
          if (m.flying) {
            // Flapping bat wings
            const flap = Math.sin(nowSec * 16 + m.id) * 7;
            ctx.fillStyle = bodyCol;
            ctx.beginPath();
            ctx.moveTo(m.x, sy - 4);
            ctx.quadraticCurveTo(m.x - m.r * 1.4, sy - 14 + flap, m.x - m.r * 1.8, sy + 2 + flap);
            ctx.lineTo(m.x - 4, sy + 2);
            ctx.moveTo(m.x, sy - 4);
            ctx.quadraticCurveTo(m.x + m.r * 1.4, sy - 14 + flap, m.x + m.r * 1.8, sy + 2 + flap);
            ctx.lineTo(m.x + 4, sy + 2);
            ctx.fill();
          } else if (m.poison && !m.isBoss) {
            // Spider legs
            ctx.strokeStyle = '#3b0764'; ctx.lineWidth = 2;
            for (let side of [-1, 1]) {
              for (let l = -1; l <= 1; l++) {
                const wiggle = Math.sin(nowSec * 14 + l + m.id) * 2;
                ctx.beginPath();
                ctx.moveTo(m.x + side * 4, sy + l * 3);
                ctx.lineTo(m.x + side * (m.r + 7), sy + l * 6 + wiggle);
                ctx.stroke();
              }
            }
          } else {
            // Pointed wolf/boar/bear ears
            ctx.fillStyle = bodyCol;
            ctx.beginPath();
            ctx.moveTo(m.x - m.r * 0.72, sy - m.r * 0.45);
            ctx.lineTo(m.x - m.r * 0.42, sy - m.r * 1.25);
            ctx.lineTo(m.x - m.r * 0.1, sy - m.r * 0.72);
            ctx.moveTo(m.x + m.r * 0.72, sy - m.r * 0.45);
            ctx.lineTo(m.x + m.r * 0.42, sy - m.r * 1.25);
            ctx.lineTo(m.x + m.r * 0.1, sy - m.r * 0.72);
            ctx.fill();
          }

          if (m.isBoss) {
            // Dramatic pulsing boss warning aura ring
            const ar = m.r * (1.85 + Math.sin(nowSec * 4.5) * 0.16);
            ctx.strokeStyle = m.enraged ? 'rgba(239, 68, 68, 0.72)' : 'rgba(250, 204, 21, 0.58)';
            ctx.lineWidth = 2.4;
            ctx.beginPath(); ctx.ellipse(m.x, sy + 5, ar, ar * 0.58, 0, 0, Math.PI * 2); ctx.stroke();
          } else if (m.poison) {
            // Subtle toxic purple aura beneath poisoned monsters
            ctx.fillStyle = `rgba(168, 85, 247, ${(0.18 + Math.sin(nowSec * 4 + m.id) * 0.06).toFixed(2)})`;
            ctx.beginPath(); ctx.ellipse(m.x, sy + 4, m.r * 1.4, m.r * 0.72, 0, 0, Math.PI * 2); ctx.fill();
          }

          ctx.fillStyle = bodyCol;
          ctx.beginPath(); ctx.arc(m.x, sy + pulse - m.r * 0.15, m.r, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = m.enraged ? '#ef4444' : (m.isBoss ? '#fde047' : '#d8b4fe');
          ctx.lineWidth = m.isBoss ? 3 : 1.5; ctx.stroke();

          if (m.isBoss) {
            // Crowned horns for bosses
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.moveTo(m.x - m.r * 0.55, sy - m.r * 0.75);
            ctx.quadraticCurveTo(m.x - m.r * 0.95, sy - m.r * 1.45, m.x - m.r * 0.35, sy - m.r * 1.35);
            ctx.moveTo(m.x + m.r * 0.55, sy - m.r * 0.75);
            ctx.quadraticCurveTo(m.x + m.r * 0.95, sy - m.r * 1.45, m.x + m.r * 0.35, sy - m.r * 1.35);
            ctx.stroke();
          }

          ctx.fillStyle = m.isBoss ? '#fef08a' : '#f0abfc';
          ctx.beginPath(); ctx.arc(m.x - m.r * 0.32, sy - 3 + pulse, m.isBoss ? 3.5 : 2.2, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(m.x + m.r * 0.32, sy - 3 + pulse, m.isBoss ? 3.5 : 2.2, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#000'; ctx.fillRect(m.x - 15, sy - m.r - 12, 30, 4);
          ctx.fillStyle = m.enraged ? '#fb923c' : '#ef4444'; ctx.fillRect(m.x - 15, sy - m.r - 12, 30 * Math.max(0, m.hp / m.maxHp), 4);
        }
      });
    });

    // True 2.5D Painter's Algorithm Sort (back -> front)
    drawList.sort((a, b) => a.sortY - b.sortY);
    for (let i = 0; i < drawList.length; i++) drawList[i].fn();

    // Projectiles
    state.projectiles.forEach(p => {
      if (!inView(p.x, p.y)) return;
      ctx.fillStyle = p.col;
      ctx.beginPath(); ctx.arc(p.x, p.y * Y_SCALE - 6, 4, 0, Math.PI * 2); ctx.fill();
    });

    // Floating Damage / Reward Texts
    if (state.floatingTexts && state.floatingTexts.length) {
      ctx.save();
      ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center';
      state.floatingTexts.forEach(ft => {
        if (!inView(ft.x, ft.y)) return;
        const fy = ft.y * Y_SCALE - 10;
        ctx.globalAlpha = Math.max(0, Math.min(1, ft.life / ft.maxLife));
        ctx.fillStyle = '#0f172a'; ctx.fillText(ft.text, ft.x + 1, fy + 1);
        ctx.fillStyle = ft.col || '#fde047'; ctx.fillText(ft.text, ft.x, fy);
      });
      ctx.restore();
    }

    // ===== WORLD-SPACE ATMOSPHERE (anchored to map coordinates, never follows camera!) =====
    const tFrac = state.timeInDay / D.DAY_SECONDS;
    const duskStart = D.DAY_RATIO - 0.14;
    let nightAlpha = 0, tint = '7, 10, 26';
    if (tFrac < 0.08) {
      const k = 1 - tFrac / 0.08; nightAlpha = 0.42 * k; tint = '45, 24, 18';
    } else if (tFrac >= duskStart && tFrac < D.DAY_RATIO) {
      const k = (tFrac - duskStart) / 0.14; nightAlpha = 0.68 * k * k; tint = k < 0.5 ? '90, 42, 18' : '22, 16, 40';
    } else if (tFrac >= D.DAY_RATIO) {
      nightAlpha = tFrac > 0.92 ? 0.68 - ((tFrac - 0.92) / 0.08) * 0.26 : 0.68; tint = '7, 10, 26';
    }

    // Organic feathered morning mist hugging the forest edge, eastern river & western lake (NO ovals!)
    if (tFrac < 0.11 && qParticles >= 0.4) {
      const mAlpha = (1 - tFrac / 0.11) * 0.18;
      ctx.save();
      const mistAnchors = [
        { x: 22 * TILE, y: 45 * TILE, r: 9.5 * TILE },  // Calm western lake
        { x: 74 * TILE, y: 31 * TILE, r: 10.5 * TILE }, // Eastern river valley
        { x: 73 * TILE, y: 50 * TILE, r: 8.5 * TILE },  // Lower river bend
        { x: 34 * TILE, y: 27 * TILE, r: 12 * TILE },   // Forest canopy left
        { x: 58 * TILE, y: 26 * TILE, r: 11 * TILE },   // Forest canopy right
        { x: 95 * TILE, y: 28 * TILE, r: 11 * TILE }    // East forest
      ];
      mistAnchors.forEach((m, i) => {
        const driftX = m.x + Math.sin(nowSec * 0.14 + i * 1.9) * 32;
        const driftY = m.y + Math.cos(nowSec * 0.11 + i * 1.4) * 14;
        if (!inView(driftX, driftY)) return;
        const sy = driftY * Y_SCALE;
        const g = ctx.createRadialGradient(driftX, sy, m.r * 0.06, driftX, sy, m.r);
        g.addColorStop(0, `rgba(226, 240, 238, ${mAlpha.toFixed(3)})`);
        g.addColorStop(0.5, `rgba(218, 235, 232, ${(mAlpha * 0.42).toFixed(3)})`);
        g.addColorStop(1, 'rgba(218, 235, 232, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(driftX, sy, m.r, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }

    // Golden night fireflies anchored to forest, lake, and meadow coordinates
    if (nightAlpha > 0.25 && qParticles >= 0.4) {
      const ffCount = qParticles >= 0.9 ? 46 : 24;
      ctx.save();
      for (let i = 0; i < ffCount; i++) {
        const h1 = hash(i * 3.17, 11.3);
        const h2 = hash(i * 5.71, 29.7);
        const baseX = (6 + h1 * (D.MAP_W - 12)) * TILE;
        const baseY = (21 + h2 * 39) * TILE;
        const fx = baseX + Math.sin(nowSec * 0.55 + i * 2.1) * 18;
        const fy = baseY + Math.cos(nowSec * 0.48 + i * 1.7) * 10;
        if (!inView(fx, fy)) continue;
        const pulse = Math.max(0, Math.sin(nowSec * 2.2 + i * 1.93));
        if (pulse > 0.22) {
          const sy = fy * Y_SCALE - 6;
          ctx.fillStyle = `rgba(253, 240, 138, ${(pulse * 0.28).toFixed(2)})`;
          ctx.beginPath(); ctx.arc(fx, sy, 4.8, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = `rgba(255, 250, 190, ${(pulse * 0.85).toFixed(2)})`;
          ctx.beginPath(); ctx.arc(fx, sy, 1.7, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.restore();
    }

    ctx.restore();

    // ===== LAYER 3: SMOOTH DAY / DUSK / NIGHT / DAWN LIGHTING + FIRELIGHT =====
    if (nightAlpha > 0.01) {
      ctx.save();
      ctx.fillStyle = `rgba(${tint}, ${nightAlpha.toFixed(3)})`;
      ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      const showLights = !window.TNS_QUALITY || window.TNS_QUALITY.shadows !== false;
      if (showLights) {
        state.buildings.forEach(b => {
          if (!b.built) return;
          if (b.type === 'bonfire' || b.type === 'watchtower' || b.type === 'decor_lantern' || b.type === 'tent' || b.type === 'cookhouse' || b.type === 'hut') {
            const [bw, bh] = getSize(b.type, D);
            const sx = ((b.x + bw / 2) * TILE - cam.x) * zX + W / 2;
            const sy = ((b.y + bh / 2) * TILE - cam.y) * zY + H / 2;
            const flicker = Math.sin(nowSec * 9 + b.id) * 6;
            const baseR = b.type === 'bonfire' ? (155 + b.lv * 26) : (b.type === 'watchtower' || b.type === 'decor_lantern' ? 105 : 76);
            const rad = Math.max(10, (baseR + flicker) * zX);
            if (sx + rad < 0 || sx - rad > W || sy + rad < 0 || sy - rad > H) return;
            const g = ctx.createRadialGradient(sx, sy, 4, sx, sy, rad);
            g.addColorStop(0, b.type === 'bonfire' ? 'rgba(251, 146, 60, 0.54)' : 'rgba(251, 191, 90, 0.34)');
            g.addColorStop(0.6, 'rgba(234, 88, 12, 0.14)');
            g.addColorStop(1, 'rgba(234, 88, 12, 0)');
            ctx.fillStyle = g;
            ctx.beginPath(); ctx.arc(sx, sy, rad, 0, Math.PI * 2); ctx.fill();
          }
        });
      }
      ctx.restore();
    }

    // ===== WEATHER OVERLAY: RAIN & THUNDERSTORM =====
    const weather = state.weather || 'clear';
    if (weather === 'rain' || weather === 'storm') {
      ctx.save();
      ctx.fillStyle = weather === 'storm' ? 'rgba(20, 32, 48, 0.24)' : 'rgba(30, 44, 62, 0.14)';
      ctx.fillRect(0, 0, W, H);
      if (qParticles >= 0.3) {
        const drops = weather === 'storm' ? (qParticles >= 0.9 ? 110 : 58) : (qParticles >= 0.9 ? 65 : 34);
        const speed = weather === 'storm' ? 680 : 500;
        const slant = weather === 'storm' ? -22 : -10;
        ctx.strokeStyle = weather === 'storm' ? 'rgba(200, 224, 245, 0.38)' : 'rgba(210, 232, 248, 0.28)';
        ctx.lineWidth = weather === 'storm' ? 1.4 : 1.0;
        ctx.beginPath();
        for (let i = 0; i < drops; i++) {
          const rx = ((i * 97 + nowSec * (slant * 2.2) + hash(i, 3) * W) % W + W) % W;
          const ry = ((i * 73 + nowSec * speed + hash(i, 7) * H) % H + H) % H;
          ctx.moveTo(rx, ry);
          ctx.lineTo(rx + slant * 0.42, ry + (weather === 'storm' ? 18 : 13));
        }
        ctx.stroke();
      }
      if (weather === 'storm' && state.lightningFlash > 0) {
        ctx.fillStyle = `rgba(235, 245, 255, ${(state.lightningFlash * 0.42).toFixed(2)})`;
        ctx.fillRect(0, 0, W, H);
      }
      ctx.restore();
    }
  }

  function drawProp25D(ctx, p, cx, sy, nowSec, qParticles) {
    if (p.kind === 'tree') {
      const variant = p.variant ?? Math.abs(Math.round(p.x * 3 + p.y * 5)) % 3;
      const spr = ASSETS['tree' + variant] || ASSETS.tree0;
      const sc = 0.88 + (hash(Math.round(p.x), Math.round(p.y)) * 0.34);
      const sway = qParticles >= 0.5 ? Math.sin(nowSec * 1.4 + p.x * 0.7 + p.y * 0.3) * 0.025 : 0;

      // Ground shadow (soft oblique ellipse)
      ctx.fillStyle = 'rgba(18, 26, 14, 0.32)';
      ctx.beginPath(); ctx.ellipse(cx + 5, sy + 2, 16 * sc, 6.5 * sc, 0.08, 0, Math.PI * 2); ctx.fill();

      if (spr) {
        const targetH = (variant === 1 ? 58 : 66) * sc;
        const targetW = targetH * (spr.width / Math.max(1, spr.height));
        ctx.save();
        ctx.translate(cx, sy + 4);
        if (sway) ctx.rotate(sway);
        ctx.drawImage(spr, -targetW / 2, -targetH + 4, targetW, targetH);
        ctx.restore();
      } else {
        // Fallback pine before sprite loads
        ctx.fillStyle = '#5c3c24'; ctx.fillRect(cx - 2.5, sy - 10, 5, 12);
        ctx.fillStyle = '#2d4d2c';
        ctx.beginPath(); ctx.moveTo(cx, sy - 38); ctx.lineTo(cx - 14, sy - 6); ctx.lineTo(cx + 14, sy - 6); ctx.closePath(); ctx.fill();
      }
    } else if (p.kind === 'rock') {
      const rSpr = ASSETS.rock;
      const sc = 0.88 + (hash(Math.round(p.x * 2), Math.round(p.y * 3)) * 0.28);
      ctx.fillStyle = 'rgba(20, 24, 18, 0.30)';
      ctx.beginPath(); ctx.ellipse(cx + 2, sy + 4, 16 * sc, 6.5 * sc, 0, 0, Math.PI * 2); ctx.fill();
      if (rSpr) {
        const rw = 36 * sc;
        const rh = rw * (rSpr.height / Math.max(1, rSpr.width));
        ctx.drawImage(rSpr, cx - rw / 2, sy - rh + 7, rw, rh);
      } else {
        ctx.fillStyle = '#5e6569';
        ctx.beginPath(); ctx.ellipse(cx, sy - 1, 11.5, 8.5, -0.08, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#8b9398';
        ctx.beginPath(); ctx.ellipse(cx - 3, sy - 4, 6.5, 4.2, -0.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(94, 122, 66, 0.78)';
        ctx.beginPath(); ctx.ellipse(cx + 4, sy + 1, 4.8, 2.8, 0.2, 0, Math.PI * 2); ctx.fill();
      }
    } else if (p.kind === 'herb') {
      ctx.fillStyle = 'rgba(92, 196, 118, 0.28)';
      ctx.beginPath(); ctx.arc(cx, sy - 2, 9 + Math.sin(nowSec * 3) * 1.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3ea65b'; ctx.beginPath(); ctx.arc(cx, sy - 2, 4.8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#a3e6b2'; ctx.beginPath(); ctx.arc(cx - 1.5, sy - 3.5, 2, 0, Math.PI * 2); ctx.fill();
    } else if (p.kind === 'poison') {
      ctx.fillStyle = 'rgba(155, 89, 208, 0.30)';
      ctx.beginPath(); ctx.arc(cx, sy - 2, 9 + Math.cos(nowSec * 3) * 1.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#8f47c4'; ctx.beginPath(); ctx.arc(cx, sy - 2, 4.8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#deb7f5'; ctx.beginPath(); ctx.arc(cx - 1.2, sy - 3.4, 1.8, 0, Math.PI * 2); ctx.fill();
    }
    if (p.clearing) {
      ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(cx, sy, 15, 10, 0, 0, Math.PI * 2); ctx.stroke();
    }
  }

  function drawBuilding(ctx, b, nowSec, D) {
    const TILE = D.TILE;
    const [gw, gh] = getSize(b.type, D);
    const bx = b.x * TILE, by = b.y * TILE, bw = gw * TILE, bh = gh * TILE;
    if (!b.built) {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.22)'; ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.roundRect(bx + 2, by + 2, bw - 4, bh - 4, 6); ctx.fill(); ctx.stroke(); ctx.setLineDash([]);
      return;
    }
    if (b.type === 'bridge_river') {
      ctx.fillStyle = b.lv >= 2 ? '#8f969e' : '#855a36';
      ctx.beginPath(); ctx.roundRect(bx + 1, by + 1, bw - 2, bh - 2, 4); ctx.fill();
      ctx.strokeStyle = '#d6c39c'; ctx.lineWidth = 1.8; ctx.stroke();
      ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = 1.5;
      for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(bx + (bw / 4) * i, by + 2); ctx.lineTo(bx + (bw / 4) * i, by + bh - 2); ctx.stroke(); }
    } else if (b.type === 'bridge_cliff') {
      ctx.fillStyle = '#475056'; ctx.beginPath(); ctx.roundRect(bx + 1, by + 1, bw - 2, bh - 2, 5); ctx.fill();
      ctx.strokeStyle = b.lv >= 2 ? '#cbd5e1' : '#c9bda8'; ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(bx + bw * 0.25, by + bh - 6); ctx.lineTo(bx + bw * 0.78, by + bh * 0.66);
      ctx.lineTo(bx + bw * 0.22, by + bh * 0.34); ctx.lineTo(bx + bw * 0.75, by + 6);
      ctx.stroke();
    }
  }

  function drawBuilding25D(ctx, b, cx, cy, bw, bh, nowSec, D, qParticles, state) {
    const hVisual = bh * Y_SCALE;
    const bx = cx - bw / 2, by = cy - hVisual / 2;

    if (!b.built) {
      ctx.save();
      ctx.fillStyle = 'rgba(56, 189, 248, 0.20)'; ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2; ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.roundRect(bx + 2, by + 2, bw - 4, hVisual - 4, 8); ctx.fill(); ctx.stroke(); ctx.setLineDash([]);
      ctx.globalAlpha = 0.75; ctx.font = `${Math.min(26, Math.max(15, bw * 0.34))}px sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(D.BUILDINGS[b.type].ico, cx, cy);
      ctx.globalAlpha = 1;
      let totNeed = 0, totDel = 0;
      if (b.needed) for (const [k, v] of Object.entries(b.needed)) { totNeed += v; totDel += Math.min(v, (b.delivered && b.delivered[k]) || 0); }
      const matPct = totNeed > 0 ? totDel / totNeed : 1;
      ctx.fillStyle = '#0f172a'; ctx.fillRect(bx + 4, by - 9, bw - 8, 5);
      ctx.fillStyle = b.paused ? '#64748b' : (matPct < 1 ? '#38bdf8' : '#22c55e');
      ctx.fillRect(bx + 4, by - 9, (bw - 8) * (matPct < 1 ? matPct : b.buildProg), 5);
      if (b.paused) {
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(cx - 3.5, by - 19, 2.5, 7);
        ctx.fillRect(cx + 1.0, by - 19, 2.5, 7);
      }
      ctx.restore();
      return;
    }

    // Visual Level Progression — Foundation Pad (subtle, natural, never ugly!)
    const skipPad = b.type === 'road' || b.type === 'wall' || b.type === 'bridge_river' || b.type === 'bridge_cliff' || b.type === 'fishing_dock' || b.type === 'trade_port' || b.type === 'decor_lantern' || b.type === 'decor_statue' || b.type === 'bonfire' || b.type === 'mine';
    if (!skipPad && b.lv >= 2) {
      ctx.save();
      if (b.lv >= 4) {
        // Lv 4+: dressed stone courtyard terrace with subtle corner bollards
        ctx.fillStyle = 'rgba(124, 128, 122, 0.56)';
        ctx.strokeStyle = 'rgba(72, 74, 70, 0.55)';
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.roundRect(bx + 2, by + 4, bw - 4, hVisual - 4, 6); ctx.fill(); ctx.stroke();
        // Faint stone flagstone seams
        ctx.strokeStyle = 'rgba(54, 56, 52, 0.25)'; ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(cx - bw * 0.16, by + 5); ctx.lineTo(cx - bw * 0.16, by + hVisual - 1);
        ctx.moveTo(cx + bw * 0.16, by + 5); ctx.lineTo(cx + bw * 0.16, by + hVisual - 1);
        ctx.moveTo(bx + 3, cy + 2); ctx.lineTo(bx + bw - 3, cy + 2);
        ctx.stroke();
      } else {
        // Lv 2-3: packed cobblestone-earth rim
        ctx.fillStyle = 'rgba(116, 102, 82, 0.42)';
        ctx.strokeStyle = 'rgba(84, 72, 54, 0.38)';
        ctx.lineWidth = 1.0;
        ctx.beginPath(); ctx.ellipse(cx, cy + hVisual * 0.22, bw * 0.47, hVisual * 0.32, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      ctx.restore();
    }

    // Ground shadow
    ctx.fillStyle = 'rgba(18, 22, 14, 0.30)';
    ctx.beginPath(); ctx.ellipse(cx + 3, cy + hVisual * 0.30, bw * 0.48, hVisual * 0.30, 0, 0, Math.PI * 2); ctx.fill();

    // Hand-painted 3/4 elevated 2.5D sprites (Wave 1 + Wave 2B) with anti-overlap scales & live VFX!
    const bSpr = ASSETS[b.type];
    if (bSpr) {
      const cfg = {
        bonfire:      { wMul: 0.94, yOff: 0.24 },
        tent:         { wMul: 0.98, yOff: 0.36 },
        woodcutter:   { wMul: 1.00, yOff: 0.35 },
        hunter:       { wMul: 0.98, yOff: 0.36 },
        cookhouse:    { wMul: 0.98, yOff: 0.38 },
        hut:          { wMul: 0.96, yOff: 0.38 },
        watchtower:   { wMul: 0.88, yOff: 0.42 },
        warehouse:    { wMul: 1.00, yOff: 0.38 },
        well:         { wMul: 0.92, yOff: 0.38 },
        fishing_dock: { wMul: 1.08, yOff: 0.42 },
        // Wave 2B
        sawmill:      { wMul: 1.02, yOff: 0.38 },
        mine:         { wMul: 1.02, yOff: 0.38 },
        brick_kiln:   { wMul: 0.96, yOff: 0.40 },
        workshop:     { wMul: 1.00, yOff: 0.38 },
        blacksmith:   { wMul: 1.00, yOff: 0.38 },
        windmill:     { wMul: 0.92, yOff: 0.44 },
        trade_port:   { wMul: 1.08, yOff: 0.42 }
      }[b.type] || { wMul: 0.98, yOff: 0.38 };
      const lvScale = (b.type === 'hut' || b.type === 'tent' || b.type === 'warehouse') && b.lv >= 2 ? 1.03 : 1.0;
      const dw = bw * cfg.wMul * lvScale;
      const dh = dw * (bSpr.height / Math.max(1, bSpr.width));
      const drawX = cx - dw / 2;
      const drawY = cy + hVisual * cfg.yOff - dh;
      if (b.type === 'fishing_dock') {
        // Gentle water ripple around the moored rowboat
        const rp = (nowSec * 0.55 + b.id) % 1;
        ctx.strokeStyle = `rgba(220, 246, 250, ${((1 - rp) * 0.30).toFixed(2)})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.ellipse(drawX + dw * 0.62, drawY + dh * 0.72, 13 + rp * 11, 5.5 + rp * 4.5, -0.25, 0, Math.PI * 2); ctx.stroke();
      } else if (b.type === 'trade_port') {
        // Gentle water ripple around the moored merchant sailboat
        const rp = (nowSec * 0.48 + b.id) % 1;
        ctx.strokeStyle = `rgba(220, 246, 250, ${((1 - rp) * 0.32).toFixed(2)})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.ellipse(drawX + dw * 0.25, drawY + dh * 0.76, 14 + rp * 12, 6 + rp * 5, 0.22, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.drawImage(bSpr, drawX, drawY, dw, dh);

      // Live animated overlays matched to exact painted sprite anatomy
      if (b.type === 'bonfire') {
        const fx = drawX + dw * 0.50;
        const fy = drawY + dh * 0.50;
        const fl = Math.sin(nowSec * 12) * 3.0;
        const glow = ctx.createRadialGradient(fx, fy - 4, 2, fx, fy - 4, dw * 0.36);
        glow.addColorStop(0, 'rgba(251, 146, 60, 0.42)');
        glow.addColorStop(1, 'rgba(251, 146, 60, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath(); ctx.arc(fx, fy - 4, dw * 0.36, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ea580c';
        ctx.beginPath();
        ctx.moveTo(fx - 10, fy + 3);
        ctx.quadraticCurveTo(fx - 6, fy - 14 - fl, fx, fy - 24 - fl);
        ctx.quadraticCurveTo(fx + 7, fy - 13 + fl * 0.4, fx + 10, fy + 3);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.moveTo(fx - 5.5, fy + 2);
        ctx.quadraticCurveTo(fx, fy - 14 - fl * 0.8, fx + 5.5, fy + 2);
        ctx.closePath(); ctx.fill();
        if (qParticles >= 0.4) {
          const nEmbers = qParticles >= 0.9 ? 6 : 3;
          for (let i = 0; i < nEmbers; i++) {
            const t = (nowSec * 0.85 + i * 0.33 + b.id) % 1;
            ctx.fillStyle = `rgba(253, 224, 71, ${(1 - t) * 0.92})`;
            ctx.beginPath(); ctx.arc(fx + Math.sin(nowSec * 3.4 + i * 2.1) * (6 + t * 8), fy - 10 - t * 32, 1.9 * (1 - t * 0.4), 0, Math.PI * 2); ctx.fill();
          }
        }
      } else if (b.type === 'cookhouse' && qParticles >= 0.4) {
        const chX = drawX + dw * 0.66;
        const chY = drawY + dh * 0.14;
        for (let i = 0; i < 3; i++) {
          const t = (nowSec * 0.42 + i * 0.33 + b.id) % 1;
          ctx.fillStyle = `rgba(226, 232, 240, ${(1 - t) * 0.38})`;
          ctx.beginPath(); ctx.arc(chX + Math.sin(nowSec * 1.1 + i) * 6, chY - t * 28, 3.2 + t * 6, 0, Math.PI * 2); ctx.fill();
        }
      } else if (b.type === 'watchtower') {
        const tx = drawX + dw * 0.72, ty = drawY + dh * 0.46;
        const fl = Math.sin(nowSec * 11 + b.id) * 0.8;
        ctx.fillStyle = 'rgba(251, 146, 60, 0.35)';
        ctx.beginPath(); ctx.arc(tx, ty, 7 + fl, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.beginPath(); ctx.arc(tx, ty, 2.8 + fl * 0.4, 0, Math.PI * 2); ctx.fill();
      } else if (b.type === 'windmill') {
        // Rotating 4-blade wooden sails mounted cleanly on the painted iron hub (0.34, 0.39)
        const hx = drawX + dw * 0.34;
        const hy = drawY + dh * 0.39;
        const bladeLen = dw * 0.56;
        ctx.save();
        ctx.translate(hx, hy);
        ctx.scale(0.84, 1.0); // subtle 2.5D angle match to tower wall
        ctx.rotate(nowSec * 1.15 + b.id * 0.7);
        for (let i = 0; i < 4; i++) {
          ctx.save();
          ctx.rotate((i * Math.PI) / 2);
          // Wooden main spar
          ctx.fillStyle = '#5c3c24';
          ctx.fillRect(-1.5, -bladeLen, 3, bladeLen);
          // Cream canvas sail sheet with timber cross-ribs
          ctx.fillStyle = '#efe3c6';
          ctx.strokeStyle = '#78512f';
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.rect(1.5, -bladeLen + 2, bladeLen * 0.24, bladeLen * 0.74);
          ctx.fill();
          ctx.stroke();
          for (let r = 1; r <= 3; r++) {
            const ry = -bladeLen + 2 + (bladeLen * 0.74) * (r / 4);
            ctx.beginPath();
            ctx.moveTo(1.5, ry);
            ctx.lineTo(1.5 + bladeLen * 0.24, ry);
            ctx.stroke();
          }
          ctx.restore();
        }
        // Dark iron center hub cap
        ctx.fillStyle = '#334155';
        ctx.beginPath(); ctx.arc(0, 0, 3.6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#94a3b8';
        ctx.beginPath(); ctx.arc(-0.9, -0.9, 1.2, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      } else if (b.type === 'brick_kiln') {
        // Warm pulsing oven mouth glow + top chimney smoke
        const fx = drawX + dw * 0.31, fy = drawY + dh * 0.72;
        const fl = Math.sin(nowSec * 9.5 + b.id) * 0.08;
        const glow = ctx.createRadialGradient(fx, fy, 2, fx, fy, dw * 0.22);
        glow.addColorStop(0, `rgba(251, 146, 60, ${(0.40 + fl).toFixed(2)})`);
        glow.addColorStop(1, 'rgba(251, 146, 60, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath(); ctx.arc(fx, fy, dw * 0.22, 0, Math.PI * 2); ctx.fill();
        if (qParticles >= 0.4) {
          const chX = drawX + dw * 0.50, chY = drawY + dh * 0.08;
          for (let i = 0; i < 3; i++) {
            const t = (nowSec * 0.46 + i * 0.33 + b.id) % 1;
            ctx.fillStyle = `rgba(214, 211, 209, ${(1 - t) * 0.42})`;
            ctx.beginPath(); ctx.arc(chX + Math.sin(nowSec * 1.2 + i) * 5, chY - t * 26, 3.0 + t * 5.8, 0, Math.PI * 2); ctx.fill();
          }
        }
      } else if (b.type === 'blacksmith') {
        // Warm forge hearth glow + rising chimney smoke
        const fx = drawX + dw * 0.60, fy = drawY + dh * 0.56;
        const fl = Math.sin(nowSec * 11 + b.id) * 0.09;
        const glow = ctx.createRadialGradient(fx, fy, 2, fx, fy, dw * 0.21);
        glow.addColorStop(0, `rgba(251, 146, 60, ${(0.44 + fl).toFixed(2)})`);
        glow.addColorStop(1, 'rgba(251, 146, 60, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath(); ctx.arc(fx, fy, dw * 0.21, 0, Math.PI * 2); ctx.fill();
        if (qParticles >= 0.4) {
          const chX = drawX + dw * 0.64, chY = drawY + dh * 0.09;
          for (let i = 0; i < 3; i++) {
            const t = (nowSec * 0.5 + i * 0.33 + b.id) % 1;
            ctx.fillStyle = `rgba(203, 213, 225, ${(1 - t) * 0.38})`;
            ctx.beginPath(); ctx.arc(chX + Math.sin(nowSec * 1.3 + i) * 5, chY - t * 25, 2.8 + t * 5.5, 0, Math.PI * 2); ctx.fill();
          }
        }
      } else if (b.type === 'workshop' && qParticles >= 0.4) {
        const chX = drawX + dw * 0.87, chY = drawY + dh * 0.28;
        for (let i = 0; i < 2; i++) {
          const t = (nowSec * 0.4 + i * 0.5 + b.id) % 1;
          ctx.fillStyle = `rgba(226, 232, 240, ${(1 - t) * 0.30})`;
          ctx.beginPath(); ctx.arc(chX + Math.sin(nowSec + i) * 4, chY - t * 20, 2.4 + t * 4.5, 0, Math.PI * 2); ctx.fill();
        }
      } else if (b.type === 'sawmill' && qParticles >= 0.4) {
        const chX = drawX + dw * 0.16, chY = drawY + dh * 0.27;
        for (let i = 0; i < 2; i++) {
          const t = (nowSec * 0.38 + i * 0.5 + b.id) % 1;
          ctx.fillStyle = `rgba(226, 232, 240, ${(1 - t) * 0.28})`;
          ctx.beginPath(); ctx.arc(chX + Math.sin(nowSec + i) * 4, chY - t * 18, 2.2 + t * 4.2, 0, Math.PI * 2); ctx.fill();
        }
      } else if (b.type === 'mine') {
        const lx = drawX + dw * 0.71, ly = drawY + dh * 0.42;
        const fl = Math.sin(nowSec * 8.5 + b.id) * 0.7;
        ctx.fillStyle = 'rgba(251, 191, 36, 0.30)';
        ctx.beginPath(); ctx.arc(lx, ly, 6.5 + fl, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath(); ctx.arc(lx, ly, 2.0, 0, Math.PI * 2); ctx.fill();
      }
    } else if (b.type === 'bonfire') {
      // Cozy stone-ring campfire with crossed logs & animated flame
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        ctx.fillStyle = i % 2 === 0 ? '#7b8287' : '#646b70';
        ctx.beginPath(); ctx.ellipse(cx + Math.cos(ang) * 16, cy + Math.sin(ang) * 9.5, 5.5, 4, 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#5c381f'; ctx.save(); ctx.translate(cx, cy); ctx.rotate(0.4); ctx.fillRect(-11, -2, 22, 4.5); ctx.restore();
      ctx.fillStyle = '#4a2b16'; ctx.save(); ctx.translate(cx, cy); ctx.rotate(-0.4); ctx.fillRect(-11, -2, 22, 4.5); ctx.restore();
      const fl = Math.sin(nowSec * 12) * 3.5;
      ctx.fillStyle = '#ea580c';
      ctx.beginPath(); ctx.moveTo(cx - 10, cy + 2); ctx.quadraticCurveTo(cx, cy - 22 - fl, cx + 10, cy + 2); ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.beginPath(); ctx.moveTo(cx - 5, cy + 2); ctx.quadraticCurveTo(cx, cy - 13 - fl, cx + 5, cy + 2); ctx.fill();
      if (qParticles >= 0.4) {
        const nEmbers = qParticles >= 0.9 ? 5 : 3;
        for (let i = 0; i < nEmbers; i++) {
          const t = (nowSec * 0.9 + i * 0.37 + b.id) % 1;
          ctx.fillStyle = `rgba(253, 224, 71, ${(1 - t) * 0.9})`;
          ctx.beginPath(); ctx.arc(cx + Math.sin(nowSec * 3.5 + i * 2.1) * (8 + t * 8), cy - 8 - t * 34, 2.1 * (1 - t * 0.4), 0, Math.PI * 2); ctx.fill();
        }
      }
    } else if (b.type === 'tent') {
      // Patched canvas A-frame survivor tent (matching style sample!)
      ctx.fillStyle = b.lv >= 2 ? '#e2d9c5' : '#cfc2a6';
      ctx.beginPath(); ctx.moveTo(cx - 4, cy - 24); ctx.lineTo(cx - 26, cy + 8); ctx.lineTo(cx + 22, cy + 8); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#b4a688';
      ctx.beginPath(); ctx.moveTo(cx - 4, cy - 24); ctx.lineTo(cx + 22, cy + 8); ctx.lineTo(cx + 26, cy + 2); ctx.lineTo(cx + 6, cy - 20); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#3d332a';
      ctx.beginPath(); ctx.moveTo(cx - 4, cy - 8); ctx.lineTo(cx - 12, cy + 8); ctx.lineTo(cx + 4, cy + 8); ctx.closePath(); ctx.fill();
      // Patch detail
      ctx.fillStyle = '#dfd4bc'; ctx.fillRect(cx - 12, cy - 11, 6, 5);
    } else if (b.type === 'woodcutter') {
      // Timber lean-to shelter + stacked chopped logs + chopping stump with axe
      ctx.fillStyle = '#5c3c24'; ctx.fillRect(cx - 24, cy - 16, 4, 24); ctx.fillRect(cx + 16, cy - 16, 4, 24);
      ctx.fillStyle = '#7c5634';
      ctx.beginPath(); ctx.moveTo(cx - 28, cy - 18); ctx.lineTo(cx + 24, cy - 14); ctx.lineTo(cx + 22, cy - 4); ctx.lineTo(cx - 26, cy - 8); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#3f2918'; ctx.lineWidth = 1.2; ctx.stroke();
      for (let row = 0; row < 2; row++) {
        for (let i = 0; i < 4 - row; i++) {
          ctx.fillStyle = i % 2 === 0 ? '#9c6c42' : '#855832';
          ctx.beginPath(); ctx.ellipse(cx - 18 + i * 7 + row * 3.5, cy + 8 - row * 5.5, 4, 3.2, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#d4b082';
          ctx.beginPath(); ctx.arc(cx - 18 + i * 7 + row * 3.5, cy + 8 - row * 5.5, 1.8, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.fillStyle = '#6e492c'; ctx.fillRect(cx + 9, cy + 3, 9, 8);
      ctx.fillStyle = '#c8a376'; ctx.beginPath(); ctx.ellipse(cx + 13.5, cy + 3, 4.5, 2.2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx + 14, cy + 2); ctx.lineTo(cx + 19, cy - 6); ctx.stroke();
    } else if (b.type === 'hunter') {
      // Wooden drying rack with hides + hanging game + bow stand
      ctx.fillStyle = '#5c3c24'; ctx.fillRect(cx - 20, cy - 18, 4, 28); ctx.fillRect(cx + 16, cy - 18, 4, 28);
      ctx.fillStyle = '#6e4a2b'; ctx.fillRect(cx - 22, cy - 18, 44, 4);
      // Stretched pelts
      ctx.fillStyle = '#8f623d';
      ctx.beginPath(); ctx.moveTo(cx - 13, cy - 14); ctx.lineTo(cx - 4, cy - 14); ctx.lineTo(cx - 6, cy + 2); ctx.lineTo(cx - 12, cy + 1); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#a87d52';
      ctx.beginPath(); ctx.moveTo(cx + 2, cy - 14); ctx.lineTo(cx + 12, cy - 14); ctx.lineTo(cx + 10, cy + 4); ctx.lineTo(cx + 3, cy + 3); ctx.closePath(); ctx.fill();
      // Small camp stool & basket
      ctx.fillStyle = '#735032'; ctx.beginPath(); ctx.ellipse(cx - 14, cy + 10, 5, 3, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#b48a54'; ctx.beginPath(); ctx.arc(cx + 14, cy + 9, 4.5, 0, Math.PI * 2); ctx.fill();
    } else if (b.type === 'cookhouse') {
      // Stone-and-timber cottage with warm thatch roof + chimney smoke
      ctx.fillStyle = '#7a7e80'; ctx.beginPath(); ctx.roundRect(cx - 24, cy - 12, 48, 22, 3); ctx.fill();
      ctx.fillStyle = '#47301e'; ctx.fillRect(cx - 6, cy - 2, 12, 12);
      ctx.fillStyle = '#facc15'; ctx.fillRect(cx + 11, cy - 6, 7, 6);
      // Chimney
      ctx.fillStyle = '#686e72'; ctx.fillRect(cx + 10, cy - 34, 9, 18);
      // Thatch roof
      ctx.fillStyle = '#b59656';
      ctx.beginPath(); ctx.moveTo(cx, cy - 32); ctx.lineTo(cx - 30, cy - 8); ctx.lineTo(cx + 30, cy - 8); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#6b5328'; ctx.lineWidth = 1.4; ctx.stroke();
      if (qParticles >= 0.4) {
        for (let i = 0; i < 3; i++) {
          const t = (nowSec * 0.45 + i * 0.33 + b.id) % 1;
          ctx.fillStyle = `rgba(226, 232, 240, ${(1 - t) * 0.36})`;
          ctx.beginPath(); ctx.arc(cx + 14.5 + Math.sin(nowSec + i) * 5, cy - 36 - t * 24, 3.5 + t * 5.5, 0, Math.PI * 2); ctx.fill();
        }
      }
    } else if (b.type === 'hut') {
      // Evolves: thatch hut (Lv1) -> timber cottage (Lv2-3) -> stone medieval house (Lv4-5)
      const wallCol = b.lv >= 4 ? '#9ea4a8' : (b.lv >= 2 ? '#8f653e' : '#7a5c3c');
      const roofCol = b.lv >= 4 ? '#8c372d' : (b.lv >= 2 ? '#784e2c' : '#a68b52');
      ctx.fillStyle = wallCol; ctx.beginPath(); ctx.roundRect(cx - 22, cy - 12, 44, 22, 3); ctx.fill();
      ctx.fillStyle = '#3b2616'; ctx.fillRect(cx - 5, cy - 2, 10, 12);
      ctx.fillStyle = '#f5c76b'; ctx.fillRect(cx + 10, cy - 6, 6, 5); ctx.fillRect(cx - 16, cy - 6, 6, 5);
      ctx.fillStyle = roofCol;
      ctx.beginPath(); ctx.moveTo(cx, cy - 30); ctx.lineTo(cx - 28, cy - 8); ctx.lineTo(cx + 28, cy - 8); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(30,22,14,0.45)'; ctx.lineWidth = 1.2; ctx.stroke();
    } else if (b.type === 'warehouse') {
      ctx.fillStyle = b.lv >= 4 ? '#8b9196' : '#7c5838'; ctx.beginPath(); ctx.roundRect(cx - 26, cy - 16, 52, 26, 3); ctx.fill();
      ctx.fillStyle = '#47301e'; ctx.fillRect(cx - 10, cy - 4, 20, 14);
      ctx.fillStyle = '#5c4028';
      ctx.beginPath(); ctx.moveTo(cx - 30, cy - 14); ctx.lineTo(cx, cy - 32); ctx.lineTo(cx + 30, cy - 14); ctx.closePath(); ctx.fill();
      // Stacked crates
      ctx.fillStyle = '#b48a54'; ctx.fillRect(cx + 16, cy + 2, 9, 9); ctx.strokeStyle = '#5c3c20'; ctx.lineWidth = 1; ctx.strokeRect(cx + 16, cy + 2, 9, 9);
      ctx.fillStyle = '#a37945'; ctx.fillRect(cx - 24, cy + 3, 8, 8); ctx.strokeRect(cx - 24, cy + 3, 8, 8);
    } else if (b.type === 'fishing_dock') {
      ctx.fillStyle = '#7c5734'; ctx.fillRect(cx - 26, cy - 4, 52, 14);
      ctx.strokeStyle = '#47301e'; ctx.lineWidth = 1.2;
      for (let x = -20; x <= 20; x += 8) { ctx.beginPath(); ctx.moveTo(cx + x, cy - 4); ctx.lineTo(cx + x, cy + 10); ctx.stroke(); }
      ctx.fillStyle = '#5c3c24'; ctx.fillRect(cx - 22, cy - 16, 3.5, 28); ctx.fillRect(cx + 18, cy - 16, 3.5, 28);
      ctx.fillStyle = '#8b633c'; ctx.fillRect(cx - 24, cy - 16, 48, 3);
      // Drying fish
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = '#94a3b8';
        ctx.beginPath(); ctx.ellipse(cx - 10 + i * 10, cy - 7, 2.2, 5.5, 0, 0, Math.PI * 2); ctx.fill();
      }
    } else if (b.type === 'sawmill') {
      ctx.fillStyle = '#704d2f'; ctx.fillRect(cx - 24, cy - 14, 48, 22);
      ctx.fillStyle = '#a17a4e';
      ctx.beginPath(); ctx.moveTo(cx - 28, cy - 12); ctx.lineTo(cx, cy - 28); ctx.lineTo(cx + 28, cy - 12); ctx.closePath(); ctx.fill();
      // Spinning saw blade
      ctx.save(); ctx.translate(cx + 14, cy); ctx.rotate(nowSec * 3.5);
      ctx.fillStyle = '#cbd5e1'; ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-7, 0); ctx.lineTo(7, 0); ctx.moveTo(0, -7); ctx.lineTo(0, 7); ctx.stroke();
      ctx.restore();
      ctx.fillStyle = '#cfa773'; ctx.fillRect(cx - 20, cy + 2, 22, 4); ctx.fillRect(cx - 18, cy - 3, 20, 4);
    } else if (b.type === 'mine') {
      ctx.fillStyle = '#5c6266'; ctx.beginPath(); ctx.ellipse(cx, cy - 4, 28, 20, 0, Math.PI, Math.PI * 2); ctx.lineTo(cx + 28, cy + 10); ctx.lineTo(cx - 28, cy + 10); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#1f2428'; ctx.beginPath(); ctx.roundRect(cx - 12, cy - 12, 24, 22, [8, 8, 0, 0]); ctx.fill();
      ctx.strokeStyle = '#7c5534'; ctx.lineWidth = 3.5; ctx.strokeRect(cx - 13, cy - 12, 26, 22);
      ctx.fillStyle = '#d98a36'; ctx.beginPath(); ctx.arc(cx + 18, cy + 6, 4, 0, Math.PI * 2); ctx.fill();
    } else if (b.type === 'brick_kiln') {
      ctx.fillStyle = '#9e5638'; ctx.beginPath(); ctx.arc(cx, cy + 4, 20, Math.PI, Math.PI * 2); ctx.lineTo(cx + 20, cy + 10); ctx.lineTo(cx - 20, cy + 10); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#7c3f26'; ctx.fillRect(cx - 5, cy - 26, 10, 14);
      ctx.fillStyle = '#f97316'; ctx.beginPath(); ctx.roundRect(cx - 7, cy - 2, 14, 12, [6, 6, 0, 0]); ctx.fill();
      ctx.fillStyle = '#b45309'; ctx.fillRect(cx + 18, cy + 2, 10, 7);
    } else if (b.type === 'workshop' || b.type === 'blacksmith') {
      ctx.fillStyle = b.type === 'blacksmith' ? '#585d63' : '#7d5a3b';
      ctx.beginPath(); ctx.roundRect(cx - 24, cy - 12, 48, 22, 3); ctx.fill();
      ctx.fillStyle = b.type === 'blacksmith' ? '#3d4247' : '#8f693e';
      ctx.beginPath(); ctx.moveTo(cx - 28, cy - 10); ctx.lineTo(cx, cy - 28); ctx.lineTo(cx + 28, cy - 10); ctx.closePath(); ctx.fill();
      ctx.fillStyle = b.type === 'blacksmith' ? '#f97316' : '#f5c76b';
      ctx.fillRect(cx - 10, cy - 4, 10, 9);
      ctx.fillStyle = '#334155'; ctx.fillRect(cx + 8, cy + 2, 10, 6);
    } else if (b.type === 'farm') {
      ctx.fillStyle = '#6b4e2e'; ctx.beginPath(); ctx.roundRect(cx - bw * 0.44, cy - hVisual * 0.36, bw * 0.88, hVisual * 0.72, 4); ctx.fill();
      const sway = Math.sin(nowSec * 2 + b.id) * 1.5;
      for (let r = -1; r <= 1; r++) {
        ctx.fillStyle = '#c9a24b';
        ctx.fillRect(cx - bw * 0.36 + sway, cy + r * 9 - 2, bw * 0.72, 4.5);
      }
    } else if (b.type === 'ranch') {
      ctx.strokeStyle = '#7c5634'; ctx.lineWidth = 2.5;
      ctx.strokeRect(cx - bw * 0.42, cy - hVisual * 0.32, bw * 0.84, hVisual * 0.64);
      // Fluffy sheep inside paddock
      for (let i = -1; i <= 1; i += 2) {
        const sx = cx + i * 14 + Math.sin(nowSec + i) * 2;
        ctx.fillStyle = '#e8e4da'; ctx.beginPath(); ctx.ellipse(sx, cy, 7, 5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#3d3630'; ctx.beginPath(); ctx.arc(sx + 6, cy - 2, 2.8, 0, Math.PI * 2); ctx.fill();
      }
    } else if (b.type === 'well') {
      ctx.fillStyle = '#7c8287'; ctx.beginPath(); ctx.ellipse(cx, cy + 3, 14, 9, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#2d7a8f'; ctx.beginPath(); ctx.ellipse(cx, cy + 1, 9.5, 5.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#5c3c24'; ctx.fillRect(cx - 12, cy - 18, 3, 20); ctx.fillRect(cx + 9, cy - 18, 3, 20);
      ctx.fillStyle = '#855832'; ctx.beginPath(); ctx.moveTo(cx, cy - 26); ctx.lineTo(cx - 16, cy - 14); ctx.lineTo(cx + 16, cy - 14); ctx.closePath(); ctx.fill();
    } else if (b.type === 'watchtower') {
      // Elevated timber/stone watchtower with torch!
      ctx.fillStyle = b.lv >= 4 ? '#7c8287' : '#5c3c24';
      ctx.fillRect(cx - 13, cy - 22, 4.5, 32); ctx.fillRect(cx + 8.5, cy - 22, 4.5, 32);
      ctx.fillStyle = b.lv >= 4 ? '#949aa0' : '#855a36';
      ctx.fillRect(cx - 16, cy - 28, 32, 12);
      ctx.fillStyle = b.lv >= 4 ? '#8c372d' : '#78502e';
      ctx.beginPath(); ctx.moveTo(cx, cy - 46); ctx.lineTo(cx - 20, cy - 28); ctx.lineTo(cx + 20, cy - 28); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(cx + 14, cy - 20, 3.2 + Math.sin(nowSec * 12) * 0.8, 0, Math.PI * 2); ctx.fill();
    } else if (b.type === 'wall') {
      if (b.lv >= 8) {
        ctx.fillStyle = '#3e444c'; ctx.beginPath(); ctx.roundRect(bx + 1, cy - 16, bw - 2, 24, 2); ctx.fill();
        ctx.fillStyle = '#a855f7'; ctx.beginPath(); ctx.moveTo(cx - 4, cy - 16); ctx.lineTo(cx, cy - 22); ctx.lineTo(cx + 4, cy - 16); ctx.fill();
      } else if (b.lv >= 4) {
        ctx.fillStyle = '#7c848c'; ctx.beginPath(); ctx.roundRect(bx + 1, cy - 15, bw - 2, 23, 2); ctx.fill();
        ctx.fillStyle = '#9aa1a8'; ctx.fillRect(bx + 2, cy - 18, 6, 4); ctx.fillRect(bx + bw - 8, cy - 18, 6, 4);
      } else {
        // Sharpened wooden palisade logs
        for (let i = 0; i < 3; i++) {
          ctx.fillStyle = i % 2 === 0 ? '#78512f' : '#634124';
          ctx.beginPath(); ctx.moveTo(bx + 3 + i * 7, cy + 8); ctx.lineTo(bx + 3 + i * 7, cy - 12); ctx.lineTo(bx + 6.5 + i * 7, cy - 17); ctx.lineTo(bx + 10 + i * 7, cy - 12); ctx.lineTo(bx + 10 + i * 7, cy + 8); ctx.closePath(); ctx.fill();
        }
      }
    } else if (b.type === 'windmill') {
      ctx.fillStyle = '#cfc7b8';
      ctx.beginPath(); ctx.moveTo(cx - 16, cy + 12); ctx.lineTo(cx - 9, cy - 28); ctx.lineTo(cx + 9, cy - 28); ctx.lineTo(cx + 16, cy + 12); ctx.closePath(); ctx.fill();
      ctx.save(); ctx.translate(cx, cy - 20); ctx.rotate(nowSec * 1.4);
      ctx.strokeStyle = '#f5e9cf'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(-24, 0); ctx.lineTo(24, 0); ctx.moveTo(0, -24); ctx.lineTo(0, 24); ctx.stroke();
      ctx.restore();
    } else if (b.type === 'decor_lantern') {
      ctx.fillStyle = '#334155'; ctx.fillRect(cx - 1.5, cy - 22, 3, 28);
      ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(cx, cy - 22, 4.5, 0, Math.PI * 2); ctx.fill();
    } else if (b.type === 'decor_statue') {
      ctx.fillStyle = '#64748b'; ctx.fillRect(cx - 14, cy + 2, 28, 10);
      ctx.fillStyle = '#94a3b8'; ctx.fillRect(cx - 7, cy - 16, 14, 18);
      ctx.beginPath(); ctx.arc(cx, cy - 22, 6, 0, Math.PI * 2); ctx.fill();
    } else if (b.type === 'trade_port') {
      ctx.fillStyle = '#7c5734'; ctx.fillRect(cx - 32, cy - 2, 64, 14);
      ctx.fillStyle = '#8b633c'; ctx.fillRect(cx - 26, cy - 18, 30, 18);
      ctx.fillStyle = '#a68b52'; ctx.beginPath(); ctx.moveTo(cx - 11, cy - 30); ctx.lineTo(cx - 30, cy - 16); ctx.lineTo(cx + 8, cy - 16); ctx.closePath(); ctx.fill();
      // Moored sailboat bobbing
      const bob = Math.sin(nowSec * 2) * 2;
      ctx.fillStyle = '#5c3c24'; ctx.beginPath(); ctx.ellipse(cx + 24, cy + 8 + bob, 14, 5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f5f0e6'; ctx.beginPath(); ctx.moveTo(cx + 24, cy - 18 + bob); ctx.lineTo(cx + 35, cy + 2 + bob); ctx.lineTo(cx + 24, cy + 2 + bob); ctx.closePath(); ctx.fill();
    } else {
      // Polished timber/stone fallback for tannery, weaver, smelter, apothecary, infirmary, barracks
      const palettes = {
        tannery: ['#805a38', '#996d44', '#f5c76b'],
        weaver: ['#a89b8c', '#7c4d63', '#f5e9cf'],
        smelter: ['#5c6066', '#3d4147', '#f97316'],
        apothecary: ['#6e6150', '#3f6a4f', '#4ade80'],
        infirmary: ['#d4d0c8', '#9e3e35', '#ef4444'],
        barracks: ['#7c8287', '#7f1d1d', '#fde047']
      };
      const [wallCol, roofCol, accentCol] = palettes[b.type] || ['#826142', '#6b4d2e', '#f5c76b'];
      const wHalf = bw * 0.42, hWall = 20;
      ctx.fillStyle = wallCol; ctx.beginPath(); ctx.roundRect(cx - wHalf, cy - hWall + 8, wHalf * 2, hWall, 3); ctx.fill();
      ctx.fillStyle = '#3b2616'; ctx.fillRect(cx - 5, cy - 2, 10, 10);
      ctx.fillStyle = accentCol; ctx.fillRect(cx + wHalf * 0.35, cy - 5, 6, 5);
      ctx.fillStyle = roofCol;
      ctx.beginPath(); ctx.moveTo(cx, cy - hWall - 14); ctx.lineTo(cx - wHalf - 6, cy - hWall + 10); ctx.lineTo(cx + wHalf + 6, cy - hWall + 10); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(30,22,14,0.45)'; ctx.lineWidth = 1.2; ctx.stroke();
      if (b.type === 'infirmary') {
        ctx.fillStyle = '#dc2626'; ctx.fillRect(cx - 2, cy - hWall - 4, 4, 10); ctx.fillRect(cx - 5, cy - hWall - 1, 10, 4);
      }
      if (qParticles >= 0.4 && b.type === 'smelter') {
        for (let i = 0; i < 2; i++) {
          const t = (nowSec * 0.45 + i * 0.5 + b.id) % 1;
          ctx.fillStyle = `rgba(226, 232, 240, ${(1 - t) * 0.35})`;
          ctx.beginPath(); ctx.arc(cx + 12 + Math.sin(nowSec + i) * 5, cy - hWall - 18 - t * 22, 4 + t * 6, 0, Math.PI * 2); ctx.fill();
        }
      }
    }

    if (b.type !== 'wall' && b.type !== 'decor_lantern' && state && b.built && !b.upgrading) {
      const def = D.BUILDINGS[b.type];
      // Compact idle worker indicator (!) for production/guard buildings with 0 assigned villagers
      if (def && def.workers > 0 && state.namedAfterTutorial) {
        const hasWorker = (state.villagers || []).some(v => !v.dead && v.jobBuildingId === b.id);
        if (!hasWorker) {
          const bob = Math.sin(nowSec * 4.5 + b.id) * 1.1;
          ctx.fillStyle = 'rgba(245, 158, 11, 0.90)';
          ctx.beginPath(); ctx.arc(bx + 7, by - 6 + bob, 4.3, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#1e293b'; ctx.font = 'bold 6.5px sans-serif'; ctx.textAlign = 'center';
          ctx.fillText('!', bx + 7, by - 3.8 + bob);
        }
      }
      // Compact green-gold synergy star (★) when linked bonus building is nearby
      const near = (t, r = 6) => (state.buildings || []).some(o => o.built && o.type === t && Math.hypot(o.x - b.x, o.y - b.y) <= r);
      const synActive = ((b.type === 'farm' || b.type === 'ranch') && near('well', 6)) ||
                        (b.type === 'cookhouse' && near('hut', 6)) ||
                        ((b.type === 'workshop' || b.type === 'blacksmith') && near('warehouse', 6));
      if (synActive) {
        ctx.fillStyle = 'rgba(16, 185, 129, 0.85)';
        ctx.beginPath(); ctx.arc(bx + bw - 7, by - 6, 3.6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fef9c3'; ctx.font = 'bold 5.5px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('★', bx + bw - 7, by - 4.1);
      }
    }
    // Visual Level Progression — Banner Pennant & Brass Corner Lantern (subtle, distinct per tier!)
    if (!skipPad && b.built && b.lv >= 2) {
      const fx = bx + bw - 8;
      const fy = by + hVisual * 0.68;
      const wave = Math.sin(nowSec * 4.2 + b.id) * 1.4;
      // Timber/iron flagpole beside entrance corner
      ctx.strokeStyle = b.lv >= 4 ? '#cbd5e1' : '#5c3c24';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(fx, fy + 2); ctx.lineTo(fx, fy - 16); ctx.stroke();
      // Tiered pennant color: Lv 2-3 slate-blue, Lv 4-5 crimson + gold trim, Lv 6+ royal gold
      ctx.fillStyle = b.lv >= 6 ? '#f59e0b' : (b.lv >= 4 ? '#b91c1c' : '#3b82f6');
      ctx.beginPath();
      ctx.moveTo(fx, fy - 16);
      ctx.lineTo(fx + 8.5, fy - 13 + wave);
      ctx.lineTo(fx, fy - 9.5);
      ctx.closePath(); ctx.fill();
      if (b.lv >= 4) {
        ctx.strokeStyle = '#fde047'; ctx.lineWidth = 0.8; ctx.stroke();
        // Warm brass post lantern on left front corner
        const lx = bx + 7, ly = by + hVisual * 0.70;
        ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(lx, ly + 2); ctx.lineTo(lx, ly - 10); ctx.stroke();
        const glow = Math.sin(nowSec * 6 + b.id) * 0.6;
        ctx.fillStyle = 'rgba(251, 191, 36, 0.34)';
        ctx.beginPath(); ctx.arc(lx, ly - 11, 5.2 + glow, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath(); ctx.arc(lx, ly - 11, 1.9, 0, Math.PI * 2); ctx.fill();
      }
    }

    if (b.upgrading) {
      let totNeed = 0, totDel = 0;
      if (b.upNeeded) for (const [k, v] of Object.entries(b.upNeeded)) { totNeed += v; totDel += Math.min(v, (b.upDelivered && b.upDelivered[k]) || 0); }
      const matPct = totNeed > 0 ? totDel / totNeed : 1;
      ctx.fillStyle = '#0f172a'; ctx.fillRect(bx + 4, by - 16, bw - 8, 5);
      ctx.fillStyle = b.paused ? '#64748b' : (matPct < 1 ? '#38bdf8' : '#f59e0b');
      ctx.fillRect(bx + 4, by - 16, (bw - 8) * (matPct < 1 ? matPct : Math.min(1, b.upgradeProg || 0)), 5);
      if (b.paused) {
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(cx - 3.5, by - 26, 2.5, 7);
        ctx.fillRect(cx + 1.0, by - 26, 2.5, 7);
      }
    }
  }

  const HAIR_COLORS = ['#231b15', '#3b2618', '#5e3b22', '#7a4f2b', '#4d3629', '#1e2024', '#8c6239'];
  const TUNIC_M = ['#3d698c', '#4a6b4e', '#6f5c43', '#525f70', '#7a4c3d', '#3e6e68'];
  const TUNIC_F = ['#8f5848', '#6e527a', '#4f7364', '#9c6e46', '#7d4a57', '#4a6a87'];
  const PANTS_COLS = ['#3c342b', '#2e3844', '#4d4132', '#353c30', '#4a3d36'];
  const SKIN_TONES = ['#ecc99c', '#e3ba8b', '#d9a777', '#f0d2ac'];
  function vHash(id, salt) {
    const s = Math.sin((id + 1) * 127.1 + salt * 311.7) * 43758.5453;
    return s - Math.floor(s);
  }

  function drawMiniResIcon(ctx, key, x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.lineWidth = 0.8;
    switch (key) {
      case 'wood':
        ctx.fillStyle = '#8b5e34'; ctx.strokeStyle = '#472d16';
        ctx.beginPath(); ctx.roundRect(-5.5, -2.5, 11, 5, 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#d4a673'; ctx.beginPath(); ctx.ellipse(4.5, 0, 1.4, 2.4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore(); return true;
      case 'plank':
        ctx.fillStyle = '#c4955e'; ctx.strokeStyle = '#5c3c20';
        ctx.fillRect(-5.5, -3.5, 11, 3.2); ctx.strokeRect(-5.5, -3.5, 11, 3.2);
        ctx.fillStyle = '#a87846';
        ctx.fillRect(-4.5, -0.3, 11, 3.2); ctx.strokeRect(-4.5, -0.3, 11, 3.2);
        ctx.restore(); return true;
      case 'stone':
        ctx.fillStyle = '#94a3b8'; ctx.strokeStyle = '#475569';
        ctx.beginPath(); ctx.moveTo(-5, 2); ctx.lineTo(-4, -3); ctx.lineTo(1, -4.5); ctx.lineTo(5, -1); ctx.lineTo(4, 3.5); ctx.lineTo(-3, 4); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.restore(); return true;
      case 'clay':
        ctx.fillStyle = '#a1623f'; ctx.strokeStyle = '#5c341f';
        ctx.beginPath(); ctx.ellipse(0, 0.5, 5.2, 3.8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore(); return true;
      case 'brick':
        ctx.fillStyle = '#b4533c'; ctx.strokeStyle = '#5c261a';
        ctx.fillRect(-5.2, -3, 10.4, 5.8); ctx.strokeRect(-5.2, -3, 10.4, 5.8);
        ctx.fillStyle = '#d97757'; ctx.fillRect(-4.2, -2, 8.4, 1.8);
        ctx.restore(); return true;
      case 'iron_ore':
        ctx.fillStyle = '#64748b'; ctx.strokeStyle = '#334155';
        ctx.beginPath(); ctx.moveTo(-5, 2); ctx.lineTo(-3, -4); ctx.lineTo(3, -3.5); ctx.lineTo(5, 2.5); ctx.lineTo(-2, 4); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#d98a36'; ctx.beginPath(); ctx.arc(-1, -1, 1.5, 0, Math.PI * 2); ctx.arc(2, 1, 1.3, 0, Math.PI * 2); ctx.fill();
        ctx.restore(); return true;
      case 'iron':
        ctx.fillStyle = '#94a3b8'; ctx.strokeStyle = '#334155';
        ctx.beginPath(); ctx.moveTo(-4.5, -2.5); ctx.lineTo(4.5, -2.5); ctx.lineTo(5.5, 2.5); ctx.lineTo(-5.5, 2.5); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#e2e8f0'; ctx.fillRect(-3.5, -1.8, 7, 1.4);
        ctx.restore(); return true;
      case 'steel':
        ctx.fillStyle = '#475569'; ctx.strokeStyle = '#1e293b';
        ctx.beginPath(); ctx.moveTo(-4.5, -2.5); ctx.lineTo(4.5, -2.5); ctx.lineTo(5.5, 2.5); ctx.lineTo(-5.5, 2.5); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#93c5fd'; ctx.fillRect(-3.5, -1.8, 7, 1.5);
        ctx.restore(); return true;
      case 'meteor':
        ctx.fillStyle = '#3b0764'; ctx.strokeStyle = '#a855f7';
        ctx.beginPath(); ctx.moveTo(0, -4.8); ctx.lineTo(4.5, -1.2); ctx.lineTo(3, 4); ctx.lineTo(-3.5, 3.8); ctx.lineTo(-4.6, -1.4); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#f97316'; ctx.beginPath(); ctx.arc(0, 0, 1.6, 0, Math.PI * 2); ctx.fill();
        ctx.restore(); return true;
      case 'raw_meat':
        ctx.fillStyle = '#dc2626'; ctx.strokeStyle = '#7f1d1d';
        ctx.beginPath(); ctx.ellipse(0, 0, 5.2, 3.6, -0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fef2f2'; ctx.beginPath(); ctx.arc(2.8, -0.5, 1.3, 0, Math.PI * 2); ctx.fill();
        ctx.restore(); return true;
      case 'raw_fish':
        ctx.fillStyle = '#38bdf8'; ctx.strokeStyle = '#0369a1';
        ctx.beginPath(); ctx.ellipse(-0.5, 0, 4.4, 2.6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(3.5, 0); ctx.lineTo(6, -2.2); ctx.lineTo(6, 2.2); ctx.closePath(); ctx.fill();
        ctx.restore(); return true;
      case 'wheat':
        ctx.strokeStyle = '#ca8a04'; ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.moveTo(-2, 4.5); ctx.lineTo(1, -4.5); ctx.stroke();
        ctx.fillStyle = '#facc15';
        ctx.beginPath(); ctx.ellipse(-0.8, -1, 1.8, 1, -0.6, 0, Math.PI * 2); ctx.ellipse(1.5, -2.5, 1.8, 1, 0.5, 0, Math.PI * 2); ctx.fill();
        ctx.restore(); return true;
      case 'flour':
        ctx.fillStyle = '#f5f0e1'; ctx.strokeStyle = '#a89f8d';
        ctx.beginPath(); ctx.roundRect(-4.2, -2.5, 8.4, 6.8, 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#92400e'; ctx.fillRect(-3, -2.6, 6, 1.2);
        ctx.restore(); return true;
      case 'food':
        ctx.fillStyle = '#78350f'; ctx.strokeStyle = '#451a03';
        ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#f59e0b'; ctx.fillRect(-4.5, -1, 9, 1.6);
        ctx.restore(); return true;
      case 'leather_raw':
        ctx.fillStyle = '#b98b5b'; ctx.strokeStyle = '#5c3c20';
        ctx.beginPath(); ctx.moveTo(-4, -4); ctx.lineTo(4, -4); ctx.lineTo(5, 0); ctx.lineTo(3.5, 4); ctx.lineTo(-3.5, 4); ctx.lineTo(-5, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.restore(); return true;
      case 'leather':
        ctx.fillStyle = '#7c4524'; ctx.strokeStyle = '#3b1e0d';
        ctx.beginPath(); ctx.roundRect(-5, -3.2, 10, 6.4, 1.5); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#9a5830'; ctx.fillRect(-4, -2.2, 8, 2.2);
        ctx.restore(); return true;
      case 'wool':
        ctx.fillStyle = '#f5f2eb'; ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 0.7;
        ctx.beginPath(); ctx.arc(-2.5, 0.5, 3, 0, Math.PI * 2); ctx.arc(2.5, 0.5, 3, 0, Math.PI * 2); ctx.arc(0, -1.8, 3.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore(); return true;
      case 'cloth':
        ctx.fillStyle = '#64748b'; ctx.strokeStyle = '#334155';
        ctx.beginPath(); ctx.roundRect(-5, -3, 10, 6, 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#e2e8f0'; ctx.fillRect(-4.2, -1.2, 8.4, 2.4);
        ctx.restore(); return true;
      case 'bone':
        ctx.fillStyle = '#f8fafc'; ctx.strokeStyle = '#94a3b8';
        ctx.fillRect(-4, -1.3, 8, 2.6);
        ctx.beginPath(); ctx.arc(-4.2, -1.3, 1.6, 0, Math.PI * 2); ctx.arc(-4.2, 1.3, 1.6, 0, Math.PI * 2);
        ctx.arc(4.2, -1.3, 1.6, 0, Math.PI * 2); ctx.arc(4.2, 1.3, 1.6, 0, Math.PI * 2); ctx.fill();
        ctx.restore(); return true;
      case 'herb':
        ctx.fillStyle = '#22c55e'; ctx.strokeStyle = '#14532d';
        ctx.beginPath(); ctx.ellipse(-2.2, 0, 3.2, 1.8, -0.6, 0, Math.PI * 2); ctx.ellipse(2.2, 0, 3.2, 1.8, 0.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore(); return true;
      case 'poison_plant':
        ctx.fillStyle = '#9333ea'; ctx.strokeStyle = '#3b0764';
        ctx.beginPath(); ctx.arc(0, -1, 3.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#e879f9'; ctx.beginPath(); ctx.arc(-1.2, -2, 1.1, 0, Math.PI * 2); ctx.fill();
        ctx.restore(); return true;
      case 'medicine':
        ctx.fillStyle = '#4ade80'; ctx.strokeStyle = '#14532d';
        ctx.beginPath(); ctx.roundRect(-3.4, -1.6, 6.8, 5.5, 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#cbd5e1'; ctx.fillRect(-1.8, -4.2, 3.6, 2.8);
        ctx.restore(); return true;
      case 'poison_vial':
        ctx.fillStyle = '#a855f7'; ctx.strokeStyle = '#3b0764';
        ctx.beginPath(); ctx.roundRect(-3.4, -1.6, 6.8, 5.5, 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#d946ef'; ctx.fillRect(-1.8, -4.2, 3.6, 2.8);
        ctx.restore(); return true;
    }
    ctx.restore();
    return false;
  }

  function drawChibiVillager(ctx, v, vx, vy, nowSec, D, isCheering = false) {
    const moving = v.state === 'work' || v.state === 'build' || v.state === 'haul' || v.state === 'fight' || v.state === 'walk' || v.state === 'flee' || v.state === 'guard' || v.state === 'move';
    const working = v.state === 'work' || v.state === 'build' || v.state === 'haul' || v.state === 'fight';
    const cheerHop = isCheering ? -Math.abs(Math.sin(nowSec * 9 + v.id)) * 6.5 : 0;
    const stride = moving ? Math.sin(nowSec * 12 + v.id * 1.7) : 0;
    const bob = (working ? Math.abs(stride) * -1.4 : (moving ? Math.abs(stride) * -0.9 : 0)) + cheerHop;
    const dirX = v.facingX && v.facingX < 0 ? -1 : 1;
    const facingBack = !isCheering && v.state !== 'fight' && (v.facingY || 0) < -0.58;

    // Deterministic per-villager appearance (lightweight, zero save bloat)
    const hairCol = HAIR_COLORS[Math.floor(vHash(v.id, 1) * HAIR_COLORS.length)];
    const tunicPool = v.gender === 'M' ? TUNIC_M : TUNIC_F;
    const tunicCol = tunicPool[Math.floor(vHash(v.id, 2) * tunicPool.length)];
    const pantsCol = PANTS_COLS[Math.floor(vHash(v.id, 3) * PANTS_COLS.length)];
    const skinCol = SKIN_TONES[Math.floor(vHash(v.id, 4) * SKIN_TONES.length)];
    const hairStyle = Math.floor(vHash(v.id, 5) * 2); // 0 or 1

    // Soft ground shadow
    ctx.fillStyle = 'rgba(18, 22, 14, 0.30)';
    ctx.beginPath(); ctx.ellipse(vx, vy + 4.5, 5.8, 2.2, 0, 0, Math.PI * 2); ctx.fill();

    // Flip sprite locally for left/right movement direction (zero extra image memory!)
    ctx.save();
    ctx.translate(vx, vy);
    ctx.scale(dirX, 1);

    // Small leather backpack behind torso (when facing side/front)
    if (!facingBack) {
      ctx.fillStyle = '#6b4728';
      ctx.beginPath(); ctx.roundRect(-5.2, -10.2 + bob, 2.5, 6.2, 1); ctx.fill();
    }

    // Slim animated legs & boots
    const lOff = stride * 1.8;
    const rOff = -stride * 1.8;
    ctx.fillStyle = pantsCol;
    ctx.fillRect(-3.0, -2.0 + bob * 0.4 + lOff * 0.35, 2.3, 4.6);
    ctx.fillRect(0.7, -2.0 + bob * 0.4 + rOff * 0.35, 2.3, 4.6);
    ctx.fillStyle = '#2d2117';
    ctx.fillRect(-3.2, 2.2 + bob * 0.25 + lOff * 0.35, 2.7, 2.1);
    ctx.fillRect(0.6, 2.2 + bob * 0.25 + rOff * 0.35, 2.7, 2.1);

    // Back arm (raised when cheering)
    const armSwing = isCheering ? -6.0 : -stride * 2.1;
    ctx.strokeStyle = tunicCol;
    ctx.lineWidth = 2.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-3.6, -9.4 + bob);
    ctx.lineTo(-5.4, (isCheering ? -15.8 : -4.0 + armSwing * 0.65) + bob);
    ctx.stroke();
    ctx.fillStyle = skinCol;
    ctx.beginPath(); ctx.arc(-5.4, (isCheering ? -16.0 : -3.8 + armSwing * 0.65) + bob, 1.0, 0, Math.PI * 2); ctx.fill();

    // Female long hair behind head/shoulders
    if (v.gender === 'F' && !facingBack) {
      ctx.fillStyle = hairCol;
      if (hairStyle === 0) {
        ctx.beginPath(); ctx.roundRect(-4.3, -16.2 + bob, 8.6, 7.6, [3, 3, 2, 2]); ctx.fill();
      } else {
        const sway = Math.sin(nowSec * 6 + v.id) * 1.1;
        ctx.beginPath(); ctx.ellipse(-4.1 + sway * 0.4, -13.8 + bob, 1.8, 3.6, 0.35, 0, Math.PI * 2); ctx.fill();
      }
    }

    // Slim torso / tunic (7.6x9.2px)
    ctx.fillStyle = tunicCol;
    ctx.beginPath(); ctx.roundRect(-3.8, -10.6 + bob, 7.6, 9.2, 2.2); ctx.fill();
    if (!facingBack) {
      // Subtle collar V-neck
      ctx.fillStyle = skinCol;
      ctx.beginPath(); ctx.moveTo(-1.3, -10.6 + bob); ctx.lineTo(1.3, -10.6 + bob); ctx.lineTo(0, -8.6 + bob); ctx.closePath(); ctx.fill();
      // Leather belt + tiny brass buckle
      ctx.fillStyle = '#3f2a19';
      ctx.fillRect(-3.8, -3.8 + bob, 7.6, 1.5);
      ctx.fillStyle = '#d4a34a';
      ctx.fillRect(-0.8, -3.9 + bob, 1.6, 1.7);
    } else {
      // Back view: backpack clearly strapped on back!
      ctx.fillStyle = '#3f2a19';
      ctx.fillRect(-3.8, -3.8 + bob, 7.6, 1.5);
      ctx.fillStyle = '#6b4728';
      ctx.beginPath(); ctx.roundRect(-3.1, -9.8 + bob, 6.2, 6.4, 1.4); ctx.fill();
      ctx.fillStyle = '#8b5e34';
      ctx.fillRect(-3.1, -9.8 + bob, 6.2, 2.0);
    }

    // Front arm (swinging or raised in victory / fighting)
    const fHandY = isCheering ? -16.0 : (v.state === 'fight' || v.state === 'build' ? -6.8 + Math.sin(nowSec * 16 + v.id) * 2.2 : -4.0 - armSwing * 0.65);
    ctx.strokeStyle = tunicCol;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(3.6, -9.4 + bob);
    ctx.lineTo(5.4, fHandY + bob);
    ctx.stroke();
    ctx.fillStyle = skinCol;
    ctx.beginPath(); ctx.arc(5.4, fHandY + bob, 1.0, 0, Math.PI * 2); ctx.fill();

    // Slimmer head (r = 3.9)
    const hy = -14.8 + bob;
    if (facingBack) {
      // Full hair covering back of head when walking north!
      ctx.fillStyle = hairCol;
      ctx.beginPath(); ctx.arc(0, hy, 4.05, 0, Math.PI * 2); ctx.fill();
      if (v.gender === 'F') {
        if (hairStyle === 0) {
          ctx.beginPath(); ctx.roundRect(-4.1, hy - 0.2, 8.2, 5.4, [1, 1, 2.5, 2.5]); ctx.fill();
        } else {
          const sway = Math.sin(nowSec * 6 + v.id) * 1.0;
          ctx.beginPath(); ctx.ellipse(sway * 0.4, hy + 3.0, 1.7, 3.3, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#d4a34a'; ctx.beginPath(); ctx.arc(0, hy + 0.5, 1.0, 0, Math.PI * 2); ctx.fill();
        }
      }
    } else {
      ctx.fillStyle = skinCol;
      ctx.beginPath(); ctx.arc(0, hy, 3.9, 0, Math.PI * 2); ctx.fill();

      // Hair cap & bangs
      ctx.fillStyle = hairCol;
      ctx.beginPath(); ctx.arc(0, hy - 0.7, 4.0, Math.PI * 0.96, Math.PI * 2.04); ctx.fill();
      if (v.gender === 'M' && hairStyle === 1) {
        ctx.beginPath(); ctx.moveTo(-2.2, hy - 3.6); ctx.lineTo(-0.5, hy - 5.5); ctx.lineTo(1.4, hy - 3.8); ctx.closePath(); ctx.fill();
      } else {
        ctx.fillRect(-3.6, hy - 3.0, 3.2, 1.2);
        ctx.fillRect(1.0, hy - 2.8, 2.4, 1.0);
      }

      // Expressive face: NEUTRAL by default, ANGRY in combat, HAPPY only when cheering/eating!
      ctx.fillStyle = '#1f1610';
      if (isCheering) {
        ctx.strokeStyle = '#1f1610'; ctx.lineWidth = 0.75;
        ctx.beginPath(); ctx.arc(-1.4, hy + 0.1, 0.85, Math.PI, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(1.4, hy + 0.1, 0.85, Math.PI, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#7f1d1d';
        ctx.beginPath(); ctx.arc(0, hy + 1.4, 1.05, 0, Math.PI); ctx.fill();
      } else if (v.state === 'fight') {
        // Angry determined eyebrows + tense mouth!
        ctx.beginPath(); ctx.arc(-1.3, hy + 0.3, 0.68, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(1.3, hy + 0.3, 0.68, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#1f1610'; ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(-2.3, hy - 0.9); ctx.lineTo(-0.5, hy - 0.3);
        ctx.moveTo(2.3, hy - 0.9); ctx.lineTo(0.5, hy - 0.3);
        ctx.stroke();
        ctx.strokeStyle = '#5c2b1e'; ctx.lineWidth = 0.75;
        ctx.beginPath(); ctx.moveTo(-1.1, hy + 2.1); ctx.quadraticCurveTo(0, hy + 1.5, 1.1, hy + 2.1); ctx.stroke();
      } else if (v.state === 'eat') {
        // Soft happy smile when enjoying a meal
        ctx.beginPath(); ctx.arc(-1.35, hy + 0.15, 0.65, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(1.35, hy + 0.15, 0.65, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#6b3e26'; ctx.lineWidth = 0.7;
        ctx.beginPath(); ctx.arc(0, hy + 1.25, 1.0, 0.2, Math.PI - 0.2); ctx.stroke();
      } else {
        // Calm neutral flat expression during normal work/walk/idle
        ctx.beginPath(); ctx.arc(-1.35, hy + 0.15, 0.66, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(1.35, hy + 0.15, 0.66, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#6b3e26'; ctx.lineWidth = 0.68;
        ctx.beginPath(); ctx.moveTo(-1.0, hy + 1.85); ctx.lineTo(1.0, hy + 1.85); ctx.stroke();
      }
    }

    if (v.equip.main && D.ITEMS[v.equip.main]) {
      const swing = (v.state === 'fight' || v.state === 'build') ? Math.sin(nowSec * 18 + v.id) * 0.5 : (isCheering ? -0.9 : 0);
      ctx.save(); ctx.translate(7.2, (isCheering ? -15.5 : -6.8) + bob); ctx.rotate(swing);
      ctx.font = '10.5px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(D.ITEMS[v.equip.main].ico, 0, 0); ctx.restore();
    }
    ctx.restore(); // End facing flip before drawing text/badges!

    if (isCheering) {
      ctx.font = '11px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('🎉', vx, vy - 25 + bob);
    }
    if (v.carrying && D.RESOURCES[v.carrying.key]) {
      if (!drawMiniResIcon(ctx, v.carrying.key, vx, vy - 24 + bob)) {
        ctx.font = '11.5px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(D.RESOURCES[v.carrying.key].ico, vx, vy - 24 + bob);
      }
    } else if (!isCheering && v.statPts > 0) {
      const floatY = Math.sin(nowSec * 5) * 2;
      ctx.fillStyle = '#22c55e';
      ctx.beginPath(); ctx.moveTo(vx, vy - 33 + floatY); ctx.lineTo(vx - 8.5, vy - 23.5 + floatY); ctx.lineTo(vx + 8.5, vy - 23.5 + floatY); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#052e16'; ctx.font = 'bold 6px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('EXP', vx, vy - 25.5 + floatY);
    }
    ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 8.2px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(v.name, vx, vy + 12);
  }

  return { draw, Y_SCALE };
})();
