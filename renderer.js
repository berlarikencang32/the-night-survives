// =========================================================
// THE NIGHT SURVIVES — SEAMLESS 2D CHIBI & MULTI-TILE RENDERER
// =========================================================
window.TNS_RENDER = (() => {
  function getSize(type, D) {
    return (D.FOOTPRINTS && D.FOOTPRINTS[type]) || [2, 2];
  }

  function draw(ctx, state, cam, ghost, nowSec) {
    const D = window.TNS_DATA;
    const TILE = D.TILE;
    const W = window.innerWidth, H = window.innerHeight;
    ctx.clearRect(0, 0, W, H);
    if (!state) return;

    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.scale(cam.zoom, cam.zoom);
    ctx.translate(-cam.x, -cam.y);

    const minX = Math.max(0, Math.floor((cam.x - W / (2 * cam.zoom)) / TILE) - 1);
    const maxX = Math.min(D.MAP_W - 1, Math.ceil((cam.x + W / (2 * cam.zoom)) / TILE) + 1);
    const minY = Math.max(0, Math.floor((cam.y - H / (2 * cam.zoom)) / TILE) - 1);
    const maxY = Math.min(D.MAP_H - 1, Math.ceil((cam.y + H / (2 * cam.zoom)) / TILE) + 1);

    // Deterministic subtle noise helper (0..1)
    const hash = (x, y) => {
      const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
      return s - Math.floor(s);
    };
    const isWaterTile = (tx, ty) => {
      const g = state.map.grid[ty]?.[tx];
      return g === 'water' || g === 'ocean';
    };

    // 1. PAINTERLY EARTHY TERRAIN (Sage-olive grass, warm coastal sand, calm teal water, organic shoreline foam!)
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const t = state.map.grid[y][x];
        const px = x * TILE, py = y * TILE;
        const zone = state.map.zoneGrid[y][x];
        const locked = zone && !state.unlockedZones[zone];
        const n = hash(x, y);

        if (t === 'ocean') {
          ctx.fillStyle = n > 0.65 ? '#285a6a' : (n < 0.25 ? '#2e6577' : '#2b5f70');
          ctx.fillRect(px, py, TILE + 0.8, TILE + 0.8);
          if ((x + y) % 5 === 0) {
            const wave = Math.sin(nowSec * 1.8 + x * 0.5 + y * 0.4) * 3;
            ctx.fillStyle = 'rgba(218, 240, 245, 0.18)';
            ctx.beginPath(); ctx.roundRect(px + 2 + wave, py + 10, 15, 2.4, 2); ctx.fill();
          }
          // Soft shoreline foam where ocean meets land/beach
          if (!isWaterTile(x, y - 1)) {
            ctx.fillStyle = 'rgba(235, 245, 248, 0.42)';
            ctx.beginPath(); ctx.ellipse(px + TILE / 2, py + 3 + Math.sin(nowSec * 2.2 + x) * 1.5, TILE * 0.65, 4.5, 0, 0, Math.PI * 2); ctx.fill();
          }
        } else if (t === 'beach') {
          ctx.fillStyle = n > 0.6 ? '#cbb082' : (n < 0.28 ? '#bda172' : '#c4a87a');
          ctx.fillRect(px, py, TILE + 0.8, TILE + 0.8);
          // Soft wet-sand edge touching ocean/water
          if (isWaterTile(x, y + 1)) {
            ctx.fillStyle = 'rgba(138, 114, 78, 0.35)';
            ctx.fillRect(px, py + TILE - 6, TILE + 0.8, 6);
          }
          // Soft grass transition along top edge of beach
          if (state.map.grid[y - 1]?.[x] === 'land') {
            ctx.fillStyle = '#73824c';
            ctx.beginPath(); ctx.ellipse(px + TILE / 2, py + 2, TILE * 0.72, 5.5, 0, 0, Math.PI * 2); ctx.fill();
          }
          if (n > 0.88) {
            ctx.fillStyle = 'rgba(92, 78, 56, 0.35)';
            ctx.beginPath(); ctx.ellipse(px + 8 + n * 6, py + 12, 2.5, 1.8, 0.3, 0, Math.PI * 2); ctx.fill();
          }
        } else if (t === 'water') {
          ctx.fillStyle = n > 0.6 ? '#3a7686' : (n < 0.25 ? '#428191' : '#3d7b8c');
          ctx.fillRect(px, py, TILE + 0.8, TILE + 0.8);
          // Soft mossy riverbank edges where river touches land
          if (!isWaterTile(x - 1, y)) {
            ctx.fillStyle = 'rgba(72, 82, 52, 0.55)';
            ctx.fillRect(px, py, 4, TILE + 0.8);
          }
          if (!isWaterTile(x + 1, y)) {
            ctx.fillStyle = 'rgba(72, 82, 52, 0.55)';
            ctx.fillRect(px + TILE - 4, py, 4, TILE + 0.8);
          }
          if ((x + y) % 4 === 0) {
            ctx.fillStyle = 'rgba(224, 245, 250, 0.28)';
            ctx.beginPath(); ctx.roundRect(px + 4, py + 10 + Math.sin(nowSec * 2.8 + y) * 2, 14, 2.2, 2); ctx.fill();
          }
          if (!isWaterTile(x - 1, y) && (y % 2 === 0)) {
            ctx.fillStyle = 'rgba(235, 248, 250, 0.38)';
            ctx.beginPath(); ctx.arc(px + 4, py + 12, 3, 0, Math.PI * 2); ctx.fill();
          }
        } else if (t === 'cliff') {
          ctx.fillStyle = '#4e565c';
          ctx.fillRect(px, py, TILE + 0.8, TILE + 0.8);
          ctx.fillStyle = '#687178';
          ctx.fillRect(px, py, TILE + 0.8, 5);
          ctx.fillStyle = '#31373b';
          ctx.fillRect(px, py + TILE - 7, TILE + 0.8, 7);
          if (n > 0.55) {
            ctx.fillStyle = '#3d4449';
            ctx.fillRect(px + 4, py + 6, 3, TILE - 12);
          }
        } else if (t === 'mountain') {
          ctx.fillStyle = '#4a5056';
          ctx.fillRect(px, py, TILE + 0.8, TILE + 0.8);
          if ((x + y) % 2 === 0) {
            ctx.fillStyle = '#5f676e';
            ctx.beginPath();
            ctx.moveTo(px - 5, py + TILE + 2);
            ctx.lineTo(px + TILE / 2, py - 5);
            ctx.lineTo(px + TILE + 5, py + TILE + 2);
            ctx.fill();
            ctx.fillStyle = '#7e878e';
            ctx.beginPath();
            ctx.moveTo(px + TILE / 2, py - 5);
            ctx.lineTo(px + TILE + 1, py + TILE * 0.45);
            ctx.lineTo(px + TILE * 0.48, py + TILE * 0.32);
            ctx.fill();
          }
        } else if (t === 'forest') {
          ctx.fillStyle = n > 0.55 ? '#465934' : '#3f512f';
          ctx.fillRect(px, py, TILE + 0.8, TILE + 0.8);
          if (n > 0.82) {
            ctx.fillStyle = '#576d3f';
            ctx.beginPath(); ctx.ellipse(px + 12, py + 12, 5, 3, 0.2, 0, Math.PI * 2); ctx.fill();
          }
        } else if (t === 'mine') {
          ctx.fillStyle = '#6d7b47';
          ctx.fillRect(px, py, TILE + 0.8, TILE + 0.8);
          ctx.fillStyle = '#5b6166';
          ctx.beginPath(); ctx.ellipse(px + 12, py + 14, 11, 7.5, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#8b9296';
          ctx.beginPath(); ctx.ellipse(px + 9, py + 11, 6, 4, -0.2, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#d98a36';
          ctx.fillRect(px + 11, py + 11, 4, 3.5);
        } else {
          // Muted natural sage-olive grass matching style_sample_tns!
          ctx.fillStyle = n > 0.68 ? '#75854d' : (n < 0.24 ? '#637340' : '#6c7c46');
          ctx.fillRect(px, py, TILE + 0.8, TILE + 0.8);
          if (n > 0.84) {
            // Soft grass tuft
            ctx.fillStyle = '#526134';
            ctx.fillRect(px + 7, py + 11, 1.8, 4.5);
            ctx.fillRect(px + 10, py + 12, 1.8, 3.5);
          } else if (n < 0.05) {
            // Tiny wildflower speckle
            ctx.fillStyle = '#e7d9a9';
            ctx.beginPath(); ctx.arc(px + 11, py + 10, 1.5, 0, Math.PI * 2); ctx.fill();
          } else if (n > 0.48 && n < 0.51) {
            // Tiny warm dirt/pebble patch
            ctx.fillStyle = 'rgba(138, 118, 86, 0.28)';
            ctx.beginPath(); ctx.ellipse(px + 12, py + 13, 6, 3.5, 0.2, 0, Math.PI * 2); ctx.fill();
          }
        }

        if (locked) {
          ctx.fillStyle = 'rgba(15, 22, 32, 0.48)';
          ctx.fillRect(px, py, TILE + 0.8, TILE + 0.8);
        }
      }
    }

    // 1B. GRID LINES ONLY WHEN PLACING / RELOCATING A BUILDING!
    if (ghost) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = minX; x <= maxX + 1; x++) {
        ctx.moveTo(x * TILE, minY * TILE);
        ctx.lineTo(x * TILE, (maxY + 1) * TILE);
      }
      for (let y = minY; y <= maxY + 1; y++) {
        ctx.moveTo(minX * TILE, y * TILE);
        ctx.lineTo((maxX + 1) * TILE, y * TILE);
      }
      ctx.stroke();
      ctx.restore();
    }

    // 2. (Bridges are now freely placed by the player as buildings!)

    const qParticles = (window.TNS_QUALITY && typeof window.TNS_QUALITY.particles === 'number') ? window.TNS_QUALITY.particles : 0.75;

    // 3. FOREST PROPS — Layered Painted Pine Trees & Mossy Boulders!
    state.map.props.forEach(p => {
      if (p.x < minX - 1 || p.x > maxX + 1 || p.y < minY - 1 || p.y > maxY + 1) return;
      const cx = (p.x + 0.5) * TILE, cy = (p.y + 0.5) * TILE;
      if (p.kind === 'tree') {
        const sway = qParticles >= 0.5 ? Math.sin(nowSec * 1.5 + p.x * 0.7 + p.y * 0.4) * 1.6 : 0;
        const sc = 0.92 + ((p.x * 7 + p.y * 13) % 5) * 0.06;
        // Soft directional ground shadow
        ctx.fillStyle = 'rgba(18, 26, 14, 0.30)';
        ctx.beginPath(); ctx.ellipse(cx + 4, cy + 12, 13 * sc, 5 * sc, 0.1, 0, Math.PI * 2); ctx.fill();
        // Trunk
        ctx.fillStyle = '#5c3c24';
        ctx.fillRect(cx - 2.6 * sc, cy + 1, 5.2 * sc, 12 * sc);
        // 3 stacked pine foliage tiers (muted forest greens)
        ctx.fillStyle = '#264026';
        ctx.beginPath(); ctx.moveTo(cx + sway * 0.5, cy - 12 * sc); ctx.lineTo(cx - 13 * sc, cy + 6 * sc); ctx.lineTo(cx + 13 * sc, cy + 6 * sc); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#33532f';
        ctx.beginPath(); ctx.moveTo(cx + sway * 0.85, cy - 18 * sc); ctx.lineTo(cx - 10 * sc, cy - 1 * sc); ctx.lineTo(cx + 10 * sc, cy - 1 * sc); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#476a3b';
        ctx.beginPath(); ctx.moveTo(cx + sway * 1.15, cy - 23 * sc); ctx.lineTo(cx - 7 * sc, cy - 8 * sc); ctx.lineTo(cx + 7 * sc, cy - 8 * sc); ctx.closePath(); ctx.fill();
      } else if (p.kind === 'herb') {
        ctx.fillStyle = 'rgba(92, 196, 118, 0.30)';
        ctx.beginPath(); ctx.arc(cx, cy, 9 + Math.sin(nowSec * 3) * 1.4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#3ea65b';
        ctx.beginPath(); ctx.arc(cx, cy, 4.8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#9fe3ae';
        ctx.beginPath(); ctx.arc(cx - 1.5, cy - 1.5, 2, 0, Math.PI * 2); ctx.fill();
      } else if (p.kind === 'rock') {
        // Mossy granite boulder with directional shadow & highlight
        ctx.fillStyle = 'rgba(20, 24, 18, 0.28)';
        ctx.beginPath(); ctx.ellipse(cx + 2, cy + 7, 12, 5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#5e6569';
        ctx.beginPath(); ctx.ellipse(cx, cy + 1, 11, 7.5, -0.08, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#878f94';
        ctx.beginPath(); ctx.ellipse(cx - 2.8, cy - 2, 6, 4, -0.2, 0, Math.PI * 2); ctx.fill();
        // Touch of moss on the boulder
        ctx.fillStyle = 'rgba(94, 122, 66, 0.72)';
        ctx.beginPath(); ctx.ellipse(cx + 4, cy + 3, 4.5, 2.5, 0.2, 0, Math.PI * 2); ctx.fill();
      } else if (p.kind === 'poison') {
        ctx.fillStyle = 'rgba(155, 89, 208, 0.32)';
        ctx.beginPath(); ctx.arc(cx, cy, 9 + Math.cos(nowSec * 3) * 1.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#8f47c4';
        ctx.beginPath(); ctx.arc(cx, cy, 4.8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#deb7f5';
        ctx.beginPath(); ctx.arc(cx - 1.2, cy - 1.4, 1.8, 0, Math.PI * 2); ctx.fill();
      }
      if (p.clearing) {
        ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(cx, cy, 14, 0, Math.PI * 2); ctx.stroke();
      }
    });

    const pad = TILE * 3;
    const vLeft = cam.x - W / (2 * cam.zoom) - pad;
    const vRight = cam.x + W / (2 * cam.zoom) + pad;
    const vTop = cam.y - H / (2 * cam.zoom) - pad;
    const vBottom = cam.y + H / (2 * cam.zoom) + pad;
    const inView = (x, y) => x >= vLeft && x <= vRight && y >= vTop && y <= vBottom;

    // 4. ROADS
    state.buildings.filter(b => b.type === 'road').forEach(b => {
      if (b.x < minX - 1 || b.x > maxX + 1 || b.y < minY - 1 || b.y > maxY + 1) return;
      const bx = b.x * TILE, by = b.y * TILE;
      const cols = ['#a16207', '#78716c', '#b45309', '#94a3b8', '#e2e8f0'];
      ctx.fillStyle = b.built ? cols[Math.min(4, b.lv - 1)] : 'rgba(56,189,248,0.3)';
      ctx.fillRect(bx + 1, by + 1, TILE - 2, TILE - 2);
    });

    // 5. CARCASSES
    (state.carcasses || []).forEach(c => {
      if (!inView(c.x, c.y)) return;
      ctx.fillStyle = 'rgba(127, 29, 29, 0.45)';
      ctx.beginPath(); ctx.ellipse(c.x, c.y + 4, 12, 5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = c.col || '#7f1d1d';
      ctx.beginPath(); ctx.ellipse(c.x, c.y, 9, 5, 0.2, 0, Math.PI * 2); ctx.fill();
      ctx.font = '11px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('🥩', c.x, c.y - 7);
    });

    // 6. MULTI-TILE ILLUSTRATED BUILDINGS + SYNERGY AURAS + EMBER/SMOKE PARTICLES
    state.buildings.filter(b => b.type !== 'road').forEach(b => {
      const [bw, bh] = getSize(b.type, D);
      if (b.x + bw < minX - 1 || b.x > maxX + 1 || b.y + bh < minY - 1 || b.y > maxY + 1) return;
      if (b.built && qParticles >= 0.4) {
        const cx = (b.x + bw / 2) * TILE, cy = (b.y + bh / 2) * TILE;
        if (b.type === 'well') {
          ctx.save();
          ctx.strokeStyle = `rgba(56, 189, 248, ${0.22 + Math.sin(nowSec * 2 + b.id) * 0.08})`;
          ctx.lineWidth = 1.5; ctx.setLineDash([5, 5]);
          ctx.beginPath(); ctx.arc(cx, cy, TILE * 5, 0, Math.PI * 2); ctx.stroke();
          ctx.restore();
        } else if (b.type === 'workshop' || b.type === 'blacksmith') {
          const hasWh = state.buildings.some(w => w.built && w.type === 'warehouse' && Math.hypot(w.x - b.x, w.y - b.y) <= 6);
          if (hasWh) {
            ctx.save();
            ctx.strokeStyle = 'rgba(251, 191, 36, 0.28)';
            ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.arc(cx, cy, Math.max(bw, bh) * TILE * 0.62, 0, Math.PI * 2); ctx.stroke();
            ctx.restore();
          }
        } else if (b.type === 'cookhouse') {
          const hasHut = state.buildings.some(h => h.built && h.type === 'hut' && Math.hypot(h.x - b.x, h.y - b.y) <= 6);
          if (hasHut) {
            ctx.save();
            ctx.strokeStyle = 'rgba(74, 222, 128, 0.28)';
            ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.arc(cx, cy, Math.max(bw, bh) * TILE * 0.62, 0, Math.PI * 2); ctx.stroke();
            ctx.restore();
          }
        }
      }
      drawBuilding(ctx, b, nowSec, D);
      if (b.built && qParticles >= 0.4) {
        const cx = (b.x + bw / 2) * TILE, cy = (b.y + bh / 2) * TILE;
        if (b.type === 'bonfire') {
          const nEmbers = qParticles >= 0.9 ? 5 : 3;
          for (let i = 0; i < nEmbers; i++) {
            const t = (nowSec * 0.9 + i * 0.37 + b.id) % 1;
            const ex = cx + Math.sin(nowSec * 3.5 + i * 2.1) * (8 + t * 8);
            const ey = cy - 6 - t * 34;
            ctx.fillStyle = `rgba(253, 224, 71, ${(1 - t) * 0.85})`;
            ctx.beginPath(); ctx.arc(ex, ey, 2.2 * (1 - t * 0.5), 0, Math.PI * 2); ctx.fill();
          }
        } else if (b.type === 'cookhouse' || b.type === 'smelter' || b.type === 'brick_kiln') {
          for (let i = 0; i < 2; i++) {
            const t = (nowSec * 0.45 + i * 0.5 + b.id) % 1;
            ctx.fillStyle = `rgba(226, 232, 240, ${(1 - t) * 0.3})`;
            ctx.beginPath(); ctx.arc(cx + Math.sin(nowSec + i) * 5, b.y * TILE + 2 - t * 22, 4 + t * 6, 0, Math.PI * 2); ctx.fill();
          }
        }
      }
    });

    // 6B. RALLY FLAG
    if (state.rallyPoint && inView(state.rallyPoint.x, state.rallyPoint.y)) {
      const rx = state.rallyPoint.x, ry = state.rallyPoint.y;
      const wave = Math.sin(nowSec * 6) * 2.5;
      ctx.save();
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(rx, ry, 16 + Math.sin(nowSec * 4) * 2, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(rx - 1.5, ry - 26, 3, 28);
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.moveTo(rx + 1, ry - 26);
      ctx.lineTo(rx + 18, ry - 20 + wave);
      ctx.lineTo(rx + 1, ry - 13);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // 7. DAYTIME ANIMALS
    (state.animals || []).forEach(a => {
      if (!inView(a.x, a.y)) return;
      const hop = Math.abs(Math.sin(nowSec * 4 + a.id)) * 1.5;
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ctx.beginPath(); ctx.ellipse(a.x, a.y + 6, 8, 3.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = a.kind === 'deer' ? '#b45309' : '#e2e8f0';
      ctx.beginPath(); ctx.ellipse(a.x, a.y - hop, a.kind === 'deer' ? 9 : 5.5, a.kind === 'deer' ? 5.5 : 3.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(a.x + (a.kind === 'deer' ? 7 : 4.5), a.y - 3.5 - hop, a.kind === 'deer' ? 4.5 : 3, 0, Math.PI * 2); ctx.fill();
    });

    // 8. CHIBI VILLAGERS (Hide non-combatants sheltered inside Tent/Hut at night; cheer on victory!)
    const isCheering = (state.cheerTimer || 0) > 0;
    state.villagers.forEach(v => {
      if (v.dead || v.sheltered || !inView(v.x, v.y)) return;
      drawChibiVillager(ctx, v, nowSec, D, isCheering);
    });

    // 9. NIGHT MONSTERS & BOSSES (with white hit-flash, Enrage & skill pulse rings!)
    state.monsters.forEach(m => {
      if (!inView(m.x, m.y)) return;
      const pulse = Math.sin(nowSec * 7 + m.id) * 0.8;
      if (m.enraged) {
        ctx.save();
        ctx.strokeStyle = `rgba(239, 68, 68, ${0.5 + Math.sin(nowSec * 12) * 0.3})`;
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(m.x, m.y, m.r + 7 + Math.sin(nowSec * 10) * 2, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
      if (m.skillPulse > 0) {
        const k = 1 - m.skillPulse;
        ctx.save();
        ctx.strokeStyle = m.bossDay === 60 ? `rgba(168, 85, 247, ${m.skillPulse})` : `rgba(251, 146, 60, ${m.skillPulse})`;
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(m.x, m.y, m.r + k * 78, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath(); ctx.ellipse(m.x, m.y + m.r * 0.7, m.r * 0.9, m.r * 0.4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = m.hitFlash > 0 ? '#ffffff' : m.col;
      ctx.beginPath(); ctx.arc(m.x, m.y + pulse, m.r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = m.enraged ? '#ef4444' : (m.isBoss ? '#fde047' : '#d8b4fe');
      ctx.lineWidth = m.isBoss ? 3 : 1.5; ctx.stroke();
      ctx.fillStyle = m.isBoss ? '#fef08a' : '#f0abfc';
      ctx.beginPath(); ctx.arc(m.x - m.r * 0.32, m.y - 2 + pulse, m.isBoss ? 3.5 : 2.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(m.x + m.r * 0.32, m.y - 2 + pulse, m.isBoss ? 3.5 : 2.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#000'; ctx.fillRect(m.x - 15, m.y - m.r - 9, 30, 4);
      ctx.fillStyle = m.enraged ? '#fb923c' : '#ef4444'; ctx.fillRect(m.x - 15, m.y - m.r - 9, 30 * Math.max(0, m.hp / m.maxHp), 4);
    });

    // 10. PROJECTILES
    state.projectiles.forEach(p => {
      if (!inView(p.x, p.y)) return;
      ctx.fillStyle = p.col;
      ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, Math.PI * 2); ctx.fill();
    });

    // 10B. FLOATING DAMAGE / REWARD TEXTS
    if (state.floatingTexts && state.floatingTexts.length) {
      ctx.save();
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      state.floatingTexts.forEach(ft => {
        if (!inView(ft.x, ft.y)) return;
        ctx.globalAlpha = Math.max(0, Math.min(1, ft.life / ft.maxLife));
        ctx.fillStyle = '#0f172a';
        ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
        ctx.fillStyle = ft.col || '#fde047';
        ctx.fillText(ft.text, ft.x, ft.y);
      });
      ctx.restore();
    }

    // 11. MULTI-TILE GHOST PREVIEW
    if (ghost) {
      const [gw, gh] = getSize(ghost.type, D);
      const gx = ghost.tx * TILE, gy = ghost.ty * TILE;
      const bw = gw * TILE, bh = gh * TILE;
      ctx.fillStyle = ghost.valid ? 'rgba(34, 197, 94, 0.38)' : 'rgba(239, 68, 68, 0.45)';
      ctx.strokeStyle = ghost.valid ? '#4ade80' : '#f87171';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.roundRect(gx + 1, gy + 1, bw - 2, bh - 2, 6); ctx.fill(); ctx.stroke();
      ctx.font = `${Math.min(28, Math.max(16, bw * 0.38))}px sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(D.BUILDINGS[ghost.type].ico, gx + bw / 2, gy + bh / 2);
    }

    ctx.restore();

    // 12. SMOOTH DAY / DUSK / NIGHT / DAWN LIGHTING + FIRELIGHT
    const tFrac = state.timeInDay / D.DAY_SECONDS;
    const duskStart = D.DAY_RATIO - 0.14;
    let nightAlpha = 0, tint = '7, 10, 26';
    if (tFrac < 0.08) {
      // Dawn fade out (golden -> clear)
      const k = 1 - tFrac / 0.08;
      nightAlpha = 0.42 * k;
      tint = '45, 24, 18';
    } else if (tFrac >= duskStart && tFrac < D.DAY_RATIO) {
      // Smooth sunset/dusk transition
      const k = (tFrac - duskStart) / 0.14;
      nightAlpha = 0.68 * k * k;
      tint = k < 0.5 ? '90, 42, 18' : '22, 16, 40';
    } else if (tFrac >= D.DAY_RATIO) {
      // Full night easing slightly toward pre-dawn
      nightAlpha = tFrac > 0.92 ? 0.68 - ((tFrac - 0.92) / 0.08) * 0.26 : 0.68;
      tint = '7, 10, 26';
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
            const sx = ((b.x + bw / 2) * TILE - cam.x) * cam.zoom + W / 2;
            const sy = ((b.y + bh / 2) * TILE - cam.y) * cam.zoom + H / 2;
            const flicker = Math.sin(nowSec * 9 + b.id) * 6;
            const baseR = b.type === 'bonfire' ? (150 + b.lv * 26) : (b.type === 'tent' ? 80 : 105);
            const rad = Math.max(10, (baseR + flicker) * cam.zoom);
            if (sx + rad < 0 || sx - rad > W || sy + rad < 0 || sy - rad > H) return;
            const g = ctx.createRadialGradient(sx, sy, 4, sx, sy, rad);
            g.addColorStop(0, 'rgba(251, 146, 60, 0.52)');
            g.addColorStop(0.6, 'rgba(234, 88, 12, 0.16)');
            g.addColorStop(1, 'rgba(234, 88, 12, 0)');
            ctx.fillStyle = g;
            ctx.beginPath(); ctx.arc(sx, sy, rad, 0, Math.PI * 2); ctx.fill();
          }
        });
      }
      ctx.restore();
    }
  }

  function drawBuilding(ctx, b, nowSec, D) {
    const TILE = D.TILE;
    const [gw, gh] = getSize(b.type, D);
    const bx = b.x * TILE, by = b.y * TILE;
    const bw = gw * TILE, bh = gh * TILE;
    const cx = bx + bw / 2, cy = by + bh / 2;

    // BLUEPRINT MODE
    if (!b.built) {
      ctx.save();
      ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.roundRect(bx + 2, by + 2, bw - 4, bh - 4, 8); ctx.fill(); ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 0.65;
      ctx.font = `${Math.min(28, Math.max(16, bw * 0.35))}px sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(D.BUILDINGS[b.type].ico, cx, cy);
      ctx.globalAlpha = 1;
      let totNeed = 0, totDel = 0;
      if (b.needed) {
        for (const [k, v] of Object.entries(b.needed)) {
          totNeed += v; totDel += Math.min(v, (b.delivered && b.delivered[k]) || 0);
        }
      }
      const matPct = totNeed > 0 ? totDel / totNeed : 1;
      ctx.fillStyle = '#0f172a'; ctx.fillRect(bx + 4, by - 7, bw - 8, 5);
      ctx.fillStyle = matPct < 1 ? '#38bdf8' : '#22c55e';
      ctx.fillRect(bx + 4, by - 7, (bw - 8) * (matPct < 1 ? matPct : b.buildProg), 5);
      ctx.restore();
      return;
    }

    // Ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath(); ctx.ellipse(cx, by + bh - 4, bw * 0.44, bh * 0.16, 0, 0, Math.PI * 2); ctx.fill();

    if (b.type === 'bonfire') {
      if (b.lv >= 2) {
        ctx.fillStyle = '#94a3b8';
        ctx.beginPath(); ctx.arc(cx, cy + 4, bw * 0.35, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#78350f';
      ctx.fillRect(cx - 12, cy + 2, 24, 6);
      const fl = Math.sin(nowSec * 12) * 3.5;
      ctx.fillStyle = '#f97316';
      ctx.beginPath(); ctx.moveTo(cx - 11, cy + 4); ctx.quadraticCurveTo(cx, cy - 20 - fl, cx + 11, cy + 4); ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath(); ctx.moveTo(cx - 5, cy + 4); ctx.quadraticCurveTo(cx, cy - 11 - fl, cx + 5, cy + 4); ctx.fill();
    } else if (b.type === 'tent') {
      ctx.fillStyle = b.lv >= 2 ? '#e2e8f0' : '#d6d3d1';
      ctx.beginPath(); ctx.moveTo(cx, by + 4); ctx.lineTo(bx + 4, by + bh - 6); ctx.lineTo(bx + bw - 4, by + bh - 6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#475569';
      ctx.beginPath(); ctx.moveTo(cx, by + bh * 0.45); ctx.lineTo(cx - 7, by + bh - 6); ctx.lineTo(cx + 7, by + bh - 6); ctx.closePath(); ctx.fill();
    } else if (b.type === 'windmill') {
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath(); ctx.moveTo(cx - 14, by + bh - 6); ctx.lineTo(cx - 8, by + 16); ctx.lineTo(cx + 8, by + 16); ctx.lineTo(cx + 14, by + bh - 6); ctx.closePath(); ctx.fill();
      ctx.save(); ctx.translate(cx, by + 22); ctx.rotate(nowSec * 1.4);
      ctx.strokeStyle = '#fef3c7'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(-22, 0); ctx.lineTo(22, 0); ctx.moveTo(0, -22); ctx.lineTo(0, 22); ctx.stroke();
      ctx.restore();
    } else if (b.type === 'bridge_river') {
      ctx.fillStyle = b.lv >= 2 ? '#94a3b8' : '#92400e';
      ctx.beginPath(); ctx.roundRect(bx + 1, by + 1, bw - 2, bh - 2, 4); ctx.fill();
      ctx.strokeStyle = '#fde68a'; ctx.lineWidth = 2; ctx.stroke();
      ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = 1.5;
      for (let i = 1; i < 4; i++) {
        ctx.beginPath(); ctx.moveTo(bx + (bw / 4) * i, by + 2); ctx.lineTo(bx + (bw / 4) * i, by + bh - 2); ctx.stroke();
      }
    } else if (b.type === 'bridge_cliff') {
      // Illustrated Mountain Switchback (Zigzag Path) climbing the cliff!
      ctx.fillStyle = '#475569';
      ctx.beginPath(); ctx.roundRect(bx + 1, by + 1, bw - 2, bh - 2, 5); ctx.fill();
      ctx.strokeStyle = b.lv >= 2 ? '#cbd5e1' : '#d6d3d1';
      ctx.lineWidth = 11; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(bx + bw * 0.25, by + bh - 6);
      ctx.lineTo(bx + bw * 0.78, by + bh * 0.66);
      ctx.lineTo(bx + bw * 0.22, by + bh * 0.34);
      ctx.lineTo(bx + bw * 0.75, by + 6);
      ctx.stroke();
      ctx.strokeStyle = '#78350f'; ctx.lineWidth = 2;
      ctx.stroke();
    } else if (b.type === 'wall') {
      ctx.fillStyle = b.lv >= 5 ? '#94a3b8' : (b.lv >= 3 ? '#b45309' : '#78350f');
      ctx.beginPath(); ctx.roundRect(bx + 2, by + 4, bw - 4, bh - 8, 3); ctx.fill();
      ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 1.2; ctx.stroke();
    } else {
      const wallCol = b.lv >= 4 ? '#cbd5e1' : (b.lv >= 2 ? '#d97706' : '#a16207');
      const roofCol = b.lv >= 4 ? '#dc2626' : (b.lv >= 2 ? '#92400e' : '#65a30d');
      ctx.fillStyle = wallCol;
      ctx.beginPath(); ctx.roundRect(bx + 6, by + bh * 0.42, bw - 12, bh * 0.52, 5); ctx.fill();
      ctx.fillStyle = roofCol;
      ctx.beginPath();
      ctx.moveTo(cx, by + 4);
      ctx.lineTo(bx + 2, by + bh * 0.48);
      ctx.lineTo(bx + bw - 2, by + bh * 0.48);
      ctx.closePath(); ctx.fill();
      ctx.font = `${Math.min(24, Math.max(14, bw * 0.3))}px sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(D.BUILDINGS[b.type].ico, cx, cy + bh * 0.14);
    }

    if (b.type !== 'wall') {
      ctx.fillStyle = 'rgba(15,23,42,0.88)';
      ctx.beginPath(); ctx.roundRect(bx + bw - 20, by + 1, 19, 13, 4); ctx.fill();
      ctx.fillStyle = '#fbbf24'; ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('L' + b.lv, bx + bw - 10.5, by + 9);
    }
    if (b.upgrading) {
      ctx.fillStyle = '#0f172a'; ctx.fillRect(bx + 4, by - 7, bw - 8, 5);
      ctx.fillStyle = '#f59e0b'; ctx.fillRect(bx + 4, by - 7, (bw - 8) * Math.min(1, b.upgradeProg || 0), 5);
    }
  }

  function drawChibiVillager(ctx, v, nowSec, D, isCheering = false) {
    const working = v.state === 'work' || v.state === 'build' || v.state === 'haul' || v.state === 'fight';
    const cheerHop = isCheering ? -Math.abs(Math.sin(nowSec * 9 + v.id)) * 7 : 0;
    const bob = (working ? Math.sin(nowSec * 12 + v.id) * 2 : 0) + cheerHop;
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.ellipse(v.x, v.y + 10, 7, 3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = v.gender === 'M' ? '#2563eb' : '#db2777';
    ctx.beginPath(); ctx.roundRect(v.x - 6, v.y - 1 + bob, 12, 10, 4); ctx.fill();
    ctx.fillStyle = '#fde68a';
    ctx.beginPath(); ctx.arc(v.x, v.y - 6 + bob, 6.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = v.gender === 'M' ? '#1e293b' : '#78350f';
    ctx.beginPath(); ctx.arc(v.x, v.y - 8 + bob, 6.5, Math.PI, Math.PI * 2); ctx.fill();
    if (isCheering) {
      ctx.font = '12px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('🎉', v.x, v.y - 19 + bob);
    }
    if (v.equip.main && D.ITEMS[v.equip.main]) {
      const swing = (v.state === 'fight' || v.state === 'build') ? Math.sin(nowSec * 18 + v.id) * 0.5 : (isCheering ? -0.9 : 0);
      ctx.save();
      ctx.translate(v.x + 10, v.y - 2 + bob - (isCheering ? 6 : 0));
      ctx.rotate(swing);
      ctx.font = '12px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(D.ITEMS[v.equip.main].ico, 0, 0);
      ctx.restore();
    }
    if (v.carrying && D.RESOURCES[v.carrying.key]) {
      ctx.font = '13px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(D.RESOURCES[v.carrying.key].ico, v.x, v.y - 17 + bob);
    } else if (!isCheering && v.statPts > 0) {
      const floatY = Math.sin(nowSec * 5) * 2;
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.moveTo(v.x, v.y - 27 + floatY);
      ctx.lineTo(v.x - 10, v.y - 17 + floatY);
      ctx.lineTo(v.x + 10, v.y - 17 + floatY);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#052e16'; ctx.font = 'bold 7px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('EXP', v.x, v.y - 18.5 + floatY);
    }
    ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(v.name, v.x, v.y + 18);
  }

  return { draw };
})();
