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
          // Warm coastal sand with soft dunes & subtle shading
          ctx.fillStyle = n > 0.66 ? '#ceb486' : (n < 0.26 ? '#b99d6e' : '#c5aa7d');
          ctx.fillRect(px, py, TILE + 0.8, TILE + 0.8);
          if (n > 0.74) {
            ctx.fillStyle = 'rgba(232, 214, 178, 0.28)';
            ctx.beginPath(); ctx.ellipse(px + 12, py + 9, 13, 5, -0.1, 0, Math.PI * 2); ctx.fill();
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
          const leftBank = !isWaterTile(x - 1, y);
          const rightBank = !isWaterTile(x + 1, y);
          const isEdge = leftBank || rightBank || !isWaterTile(x, y - 1) || !isWaterTile(x, y + 1);
          // Deeper teal center, brighter turquoise shallows near banks
          ctx.fillStyle = isEdge ? '#468796' : '#316d7e';
          ctx.fillRect(px, py, TILE + 0.8, TILE + 0.8);
          // Flowing river current streaks
          const flowY = ((nowSec * 18 + y * 9 + x * 5) % TILE);
          ctx.fillStyle = 'rgba(220, 245, 250, 0.24)';
          ctx.beginPath(); ctx.roundRect(px + 8 + (n - 0.5) * 8, py + flowY * 0.65, 2.4, 9, 2); ctx.fill();
          // Organic mossy riverbank lip & smooth stones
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
          // Layered mountain foothills (kaki gunung) with sunlit ridge, shadow face & soft mist
          const isFoot = state.map.grid[y + 1]?.[x] !== 'mountain';
          ctx.fillStyle = '#42494f';
          ctx.fillRect(px, py, TILE + 0.8, TILE + 0.8);
          if ((x + y) % 2 === 0 || n > 0.55) {
            const pk = 5 + Math.floor(n * 6);
            // Shadowed right slope
            ctx.fillStyle = '#4e565e';
            ctx.beginPath();
            ctx.moveTo(px + TILE / 2, py - pk);
            ctx.lineTo(px + TILE + 7, py + TILE + 2);
            ctx.lineTo(px + TILE / 2 - 2, py + TILE + 2);
            ctx.closePath(); ctx.fill();
            // Sunlit left slope
            ctx.fillStyle = '#6e7780';
            ctx.beginPath();
            ctx.moveTo(px + TILE / 2, py - pk);
            ctx.lineTo(px - 6, py + TILE + 2);
            ctx.lineTo(px + TILE / 2 - 1, py + TILE + 2);
            ctx.closePath(); ctx.fill();
            // Pale granite / snow dusting near high peaks (y <= 3)
            if (y <= 3) {
              ctx.fillStyle = 'rgba(218, 224, 230, 0.55)';
              ctx.beginPath();
              ctx.moveTo(px + TILE / 2, py - pk);
              ctx.lineTo(px + TILE / 2 - 5, py + 2);
              ctx.lineTo(px + TILE / 2 + 4, py + 1);
              ctx.closePath(); ctx.fill();
            }
          }
          if (isFoot) {
            // Soft earthy foothill moss & scree mist transition
            ctx.fillStyle = 'rgba(148, 162, 152, 0.22)';
            ctx.fillRect(px, py + TILE - 7, TILE + 0.8, 7);
            ctx.fillStyle = 'rgba(84, 102, 58, 0.45)';
            ctx.beginPath(); ctx.ellipse(px + TILE / 2, py + TILE - 1, TILE * 0.72, 4.5, 0, 0, Math.PI * 2); ctx.fill();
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

        if (locked) {
          ctx.fillStyle = 'rgba(14, 20, 30, 0.46)';
          ctx.fillRect(px, py, TILE + 0.8, TILE + 0.8);
        }
      }
    }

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
      drawList.push({ sortY: wy, fn: () => drawBuilding25D(ctx, b, wx, (b.y + bh / 2) * TILE * Y_SCALE, bw * TILE, bh * TILE, nowSec, D, qParticles) });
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

    // Daytime Animals
    (state.animals || []).forEach(a => {
      if (!inView(a.x, a.y)) return;
      drawList.push({
        sortY: a.y,
        fn: () => {
          const sy = a.y * Y_SCALE;
          const hop = Math.abs(Math.sin(nowSec * 4 + a.id)) * 2;
          ctx.fillStyle = 'rgba(18, 22, 16, 0.28)';
          ctx.beginPath(); ctx.ellipse(a.x, sy + 5, 8, 3.2, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = a.kind === 'deer' ? '#9a6434' : '#dedcd6';
          ctx.beginPath(); ctx.ellipse(a.x, sy - hop, a.kind === 'deer' ? 9 : 5.5, a.kind === 'deer' ? 5.5 : 3.5, 0, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(a.x + (a.kind === 'deer' ? 7 : 4.5), sy - 3.5 - hop, a.kind === 'deer' ? 4.5 : 3, 0, Math.PI * 2); ctx.fill();
        }
      });
    });

    // Villagers
    const isCheering = (state.cheerTimer || 0) > 0;
    state.villagers.forEach(v => {
      if (v.dead || v.sheltered || !inView(v.x, v.y)) return;
      drawList.push({ sortY: v.y, fn: () => drawChibiVillager(ctx, v, v.x, v.y * Y_SCALE, nowSec, D, isCheering) });
    });

    // Monsters & Bosses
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
          ctx.fillStyle = m.hitFlash > 0 ? '#ffffff' : m.col;
          ctx.beginPath(); ctx.arc(m.x, sy + pulse - m.r * 0.15, m.r, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = m.enraged ? '#ef4444' : (m.isBoss ? '#fde047' : '#d8b4fe');
          ctx.lineWidth = m.isBoss ? 3 : 1.5; ctx.stroke();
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

    ctx.restore();

    // ===== LAYER 3: SMOOTH DAY / DUSK / NIGHT / DAWN LIGHTING + FIRELIGHT =====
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
    if (nightAlpha > 0.01) {
      ctx.save();
      ctx.fillStyle = `rgba(${tint}, ${nightAlpha.toFixed(3)})`;
      ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      const showLights = !window.TNS_QUALITY || window.TNS_QUALITY.shadows !== false;
      if (showLights) {
        state.buildings.forEach(b => {
          if (!b.built) return;
          if (b.type === 'bonfire' || b.type === 'watchtower' || b.type === 'decor_lantern' || b.type === 'tent') {
            const [bw, bh] = getSize(b.type, D);
            const sx = ((b.x + bw / 2) * TILE - cam.x) * zX + W / 2;
            const sy = ((b.y + bh / 2) * TILE - cam.y) * zY + H / 2;
            const flicker = Math.sin(nowSec * 9 + b.id) * 6;
            const baseR = b.type === 'bonfire' ? (150 + b.lv * 26) : (b.type === 'tent' ? 80 : 105);
            const rad = Math.max(10, (baseR + flicker) * zX);
            if (sx + rad < 0 || sx - rad > W || sy + rad < 0 || sy - rad > H) return;
            const g = ctx.createRadialGradient(sx, sy, 4, sx, sy, rad);
            g.addColorStop(0, 'rgba(251, 146, 60, 0.54)');
            g.addColorStop(0.6, 'rgba(234, 88, 12, 0.17)');
            g.addColorStop(1, 'rgba(234, 88, 12, 0)');
            ctx.fillStyle = g;
            ctx.beginPath(); ctx.arc(sx, sy, rad, 0, Math.PI * 2); ctx.fill();
          }
        });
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
      ctx.fillStyle = 'rgba(20, 24, 18, 0.30)';
      ctx.beginPath(); ctx.ellipse(cx + 2, sy + 4, 13, 5.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#5e6569';
      ctx.beginPath(); ctx.ellipse(cx, sy - 1, 11.5, 8.5, -0.08, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#8b9398';
      ctx.beginPath(); ctx.ellipse(cx - 3, sy - 4, 6.5, 4.2, -0.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(94, 122, 66, 0.78)';
      ctx.beginPath(); ctx.ellipse(cx + 4, sy + 1, 4.8, 2.8, 0.2, 0, Math.PI * 2); ctx.fill();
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

  function drawBuilding25D(ctx, b, cx, cy, bw, bh, nowSec, D, qParticles) {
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
      ctx.fillStyle = matPct < 1 ? '#38bdf8' : '#22c55e';
      ctx.fillRect(bx + 4, by - 9, (bw - 8) * (matPct < 1 ? matPct : b.buildProg), 5);
      ctx.restore();
      return;
    }

    // Ground shadow
    ctx.fillStyle = 'rgba(18, 22, 14, 0.32)';
    ctx.beginPath(); ctx.ellipse(cx + 3, cy + hVisual * 0.32, bw * 0.46, hVisual * 0.30, 0, 0, Math.PI * 2); ctx.fill();

    if (b.type === 'bonfire') {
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
    } else if (b.type === 'wall') {
      ctx.fillStyle = b.lv >= 5 ? '#7c848c' : (b.lv >= 3 ? '#8c613a' : '#6e4c2e');
      ctx.beginPath(); ctx.roundRect(bx + 1, cy - 14, bw - 2, 22, 3); ctx.fill();
      ctx.strokeStyle = '#3b2e22'; ctx.lineWidth = 1.2; ctx.stroke();
    } else if (b.type === 'windmill') {
      ctx.fillStyle = '#cfc7b8';
      ctx.beginPath(); ctx.moveTo(cx - 16, cy + 12); ctx.lineTo(cx - 9, cy - 28); ctx.lineTo(cx + 9, cy - 28); ctx.lineTo(cx + 16, cy + 12); ctx.closePath(); ctx.fill();
      ctx.save(); ctx.translate(cx, cy - 20); ctx.rotate(nowSec * 1.4);
      ctx.strokeStyle = '#f5e9cf'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(-24, 0); ctx.lineTo(24, 0); ctx.moveTo(0, -24); ctx.lineTo(0, 24); ctx.stroke();
      ctx.restore();
    } else {
      // Richer timber-and-thatch / stone medieval structure (no flat box!)
      const wallCol = b.lv >= 4 ? '#a7acb0' : (b.lv >= 2 ? '#8f653e' : '#78583a');
      const roofCol = b.lv >= 4 ? '#8f3a2e' : (b.lv >= 2 ? '#78512f' : '#a1864d');
      const wHalf = bw * 0.42, hWall = 20;
      ctx.fillStyle = wallCol;
      ctx.beginPath(); ctx.roundRect(cx - wHalf, cy - hWall + 8, wHalf * 2, hWall, 3); ctx.fill();
      // Door
      ctx.fillStyle = '#3e2918'; ctx.fillRect(cx - 5, cy - 2, 10, 10);
      // Warm glowing window
      ctx.fillStyle = '#f5c76b'; ctx.fillRect(cx + wHalf * 0.35, cy - 5, 6, 5);
      // Pitched thatch/tile roof
      ctx.fillStyle = roofCol;
      ctx.beginPath();
      ctx.moveTo(cx, cy - hWall - 14);
      ctx.lineTo(cx - wHalf - 6, cy - hWall + 10);
      ctx.lineTo(cx + wHalf + 6, cy - hWall + 10);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(30,22,14,0.45)'; ctx.lineWidth = 1.2; ctx.stroke();
      // Chimney smoke for cookhouse / smelter / brick_kiln
      if (qParticles >= 0.4 && (b.type === 'cookhouse' || b.type === 'smelter' || b.type === 'brick_kiln')) {
        for (let i = 0; i < 2; i++) {
          const t = (nowSec * 0.45 + i * 0.5 + b.id) % 1;
          ctx.fillStyle = `rgba(226, 232, 240, ${(1 - t) * 0.35})`;
          ctx.beginPath(); ctx.arc(cx + wHalf * 0.45 + Math.sin(nowSec + i) * 5, cy - hWall - 16 - t * 24, 4 + t * 6, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.font = `${Math.min(20, Math.max(13, bw * 0.25))}px sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(D.BUILDINGS[b.type].ico, cx, cy - hWall + 1);
    }

    if (b.type !== 'wall') {
      ctx.fillStyle = 'rgba(15,23,42,0.85)';
      ctx.beginPath(); ctx.roundRect(bx + bw - 20, by - 14, 19, 13, 4); ctx.fill();
      ctx.fillStyle = '#fde047'; ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('L' + b.lv, bx + bw - 10.5, by - 5);
    }
    if (b.upgrading) {
      ctx.fillStyle = '#0f172a'; ctx.fillRect(bx + 4, by - 16, bw - 8, 5);
      ctx.fillStyle = '#f59e0b'; ctx.fillRect(bx + 4, by - 16, (bw - 8) * Math.min(1, b.upgradeProg || 0), 5);
    }
  }

  function drawChibiVillager(ctx, v, vx, vy, nowSec, D, isCheering = false) {
    const working = v.state === 'work' || v.state === 'build' || v.state === 'haul' || v.state === 'fight';
    const cheerHop = isCheering ? -Math.abs(Math.sin(nowSec * 9 + v.id)) * 7 : 0;
    const bob = (working ? Math.sin(nowSec * 12 + v.id) * 2 : 0) + cheerHop;
    ctx.fillStyle = 'rgba(18, 22, 14, 0.30)';
    ctx.beginPath(); ctx.ellipse(vx, vy + 4, 7, 2.8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = v.gender === 'M' ? '#3b6a91' : '#9c524f';
    ctx.beginPath(); ctx.roundRect(vx - 5.5, vy - 7 + bob, 11, 10, 3.5); ctx.fill();
    ctx.fillStyle = '#ecc99c';
    ctx.beginPath(); ctx.arc(vx, vy - 12 + bob, 5.8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = v.gender === 'M' ? '#2c241d' : '#634025';
    ctx.beginPath(); ctx.arc(vx, vy - 13.5 + bob, 5.8, Math.PI, Math.PI * 2); ctx.fill();
    if (isCheering) {
      ctx.font = '12px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('🎉', vx, vy - 24 + bob);
    }
    if (v.equip.main && D.ITEMS[v.equip.main]) {
      const swing = (v.state === 'fight' || v.state === 'build') ? Math.sin(nowSec * 18 + v.id) * 0.5 : (isCheering ? -0.9 : 0);
      ctx.save(); ctx.translate(vx + 9, vy - 7 + bob - (isCheering ? 5 : 0)); ctx.rotate(swing);
      ctx.font = '11px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(D.ITEMS[v.equip.main].ico, 0, 0); ctx.restore();
    }
    if (v.carrying && D.RESOURCES[v.carrying.key]) {
      ctx.font = '12px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(D.RESOURCES[v.carrying.key].ico, vx, vy - 22 + bob);
    } else if (!isCheering && v.statPts > 0) {
      const floatY = Math.sin(nowSec * 5) * 2;
      ctx.fillStyle = '#22c55e';
      ctx.beginPath(); ctx.moveTo(vx, vy - 31 + floatY); ctx.lineTo(vx - 9, vy - 21 + floatY); ctx.lineTo(vx + 9, vy - 21 + floatY); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#052e16'; ctx.font = 'bold 6.5px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('EXP', vx, vy - 23 + floatY);
    }
    ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 8.5px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(v.name, vx, vy + 12);
  }

  return { draw, Y_SCALE };
})();
