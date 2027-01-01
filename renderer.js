// =========================================================
// THE NIGHT SURVIVES — CLEAN 2D CHIBI & ATMOSPHERIC RENDERER
// =========================================================
window.TNS_RENDER = (() => {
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

    // Visible tile bounds for fast 60fps on mobile
    const minX = Math.max(0, Math.floor((cam.x - W / (2 * cam.zoom)) / TILE) - 1);
    const maxX = Math.min(D.MAP_W - 1, Math.ceil((cam.x + W / (2 * cam.zoom)) / TILE) + 1);
    const minY = Math.max(0, Math.floor((cam.y - H / (2 * cam.zoom)) / TILE) - 1);
    const maxY = Math.min(D.MAP_H - 1, Math.ceil((cam.y + H / (2 * cam.zoom)) / TILE) + 1);

    // 1. TERRAIN TILES (Organic clean illustration style)
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const t = state.map.grid[y][x];
        const px = x * TILE, py = y * TILE;
        const zone = state.map.zoneGrid[y][x];
        const locked = zone && !state.unlockedZones[zone];

        if (t === 'ocean') {
          ctx.fillStyle = '#0284c7';
          ctx.fillRect(px, py, TILE + 0.7, TILE + 0.7);
          const wave = Math.sin(nowSec * 2 + x * 0.7 + y) * 3;
          ctx.fillStyle = 'rgba(224,242,254,0.22)';
          ctx.beginPath();
          ctx.roundRect(px + 6 + wave, py + 18, 26, 4, 2);
          ctx.fill();
        } else if (t === 'beach') {
          ctx.fillStyle = (x + y) % 2 === 0 ? '#fde68a' : '#fcd34d';
          ctx.fillRect(px, py, TILE + 0.7, TILE + 0.7);
        } else if (t === 'water') {
          ctx.fillStyle = '#0ea5e9';
          ctx.fillRect(px, py, TILE + 0.7, TILE + 0.7);
          ctx.fillStyle = 'rgba(186,230,253,0.3)';
          ctx.fillRect(px + 8, py + 22 + Math.sin(nowSec * 3 + y) * 2, 22, 3);
        } else if (t === 'cliff') {
          ctx.fillStyle = '#334155';
          ctx.fillRect(px, py, TILE + 0.7, TILE + 0.7);
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(px, py + TILE - 12, TILE, 12);
        } else if (t === 'mountain') {
          ctx.fillStyle = '#475569';
          ctx.fillRect(px, py, TILE + 0.7, TILE + 0.7);
          ctx.fillStyle = '#64748b';
          ctx.beginPath();
          ctx.moveTo(px + 4, py + TILE);
          ctx.lineTo(px + TILE / 2, py + 6);
          ctx.lineTo(px + TILE - 4, py + TILE);
          ctx.fill();
          ctx.fillStyle = '#e2e8f0';
          ctx.beginPath();
          ctx.moveTo(px + TILE / 2 - 7, py + 18);
          ctx.lineTo(px + TILE / 2, py + 6);
          ctx.lineTo(px + TILE / 2 + 7, py + 18);
          ctx.fill();
        } else if (t === 'forest') {
          ctx.fillStyle = (x + y) % 2 === 0 ? '#166534' : '#15803d';
          ctx.fillRect(px, py, TILE + 0.7, TILE + 0.7);
        } else if (t === 'mine') {
          ctx.fillStyle = '#65a30d';
          ctx.fillRect(px, py, TILE + 0.7, TILE + 0.7);
          // Rock mound + ore glint
          ctx.fillStyle = '#64748b';
          ctx.beginPath(); ctx.ellipse(px + 24, py + 28, 18, 13, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#94a3b8';
          ctx.beginPath(); ctx.ellipse(px + 20, py + 22, 11, 8, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#d97706';
          ctx.fillRect(px + 22, py + 22, 6, 5);
        } else {
          // Land
          ctx.fillStyle = (x + y) % 2 === 0 ? '#65a30d' : '#5c940d';
          ctx.fillRect(px, py, TILE + 0.7, TILE + 0.7);
          if ((x * 7 + y * 13) % 11 === 0) {
            ctx.fillStyle = '#4d7c0f';
            ctx.fillRect(px + 12, py + 14, 3, 6);
            ctx.fillRect(px + 16, py + 16, 3, 4);
          }
        }

        // Locked zone mist overlay
        if (locked) {
          ctx.fillStyle = 'rgba(15, 23, 42, 0.52)';
          ctx.fillRect(px, py, TILE + 0.7, TILE + 0.7);
        }
      }
    }

    // 2. BRIDGE / ZONE UNLOCK MARKERS
    state.map.bridges.forEach(br => {
      const px = br.x * TILE, py = br.y * TILE;
      const unlocked = state.unlockedZones[br.zoneId];
      if (unlocked) {
        ctx.fillStyle = '#92400e';
        ctx.fillRect(px + 2, py + 4, TILE - 4, TILE - 8);
        ctx.strokeStyle = '#fde68a'; ctx.lineWidth = 2;
        ctx.strokeRect(px + 2, py + 4, TILE - 4, TILE - 8);
      } else {
        ctx.fillStyle = 'rgba(245, 158, 11, 0.85)';
        ctx.beginPath(); ctx.roundRect(px + 4, py + 8, TILE - 8, TILE - 16, 8); ctx.fill();
        ctx.font = '18px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(D.ZONES[br.zoneId].ico, px + TILE / 2, py + TILE / 2);
      }
    });

    // 3. FOREST PROPS (Lush illustrated trees, glowing herbs & poison bushes)
    state.map.props.forEach(p => {
      if (p.x < minX || p.x > maxX || p.y < minY || p.y > maxY) return;
      const cx = (p.x + 0.5) * TILE, cy = (p.y + 0.5) * TILE;
      if (p.kind === 'tree') {
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        ctx.beginPath(); ctx.ellipse(cx, cy + 14, 15, 6, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#78350f';
        ctx.fillRect(cx - 4, cy + 2, 8, 13);
        ctx.fillStyle = '#14532d';
        ctx.beginPath(); ctx.arc(cx, cy - 3, 15, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#16a34a';
        ctx.beginPath(); ctx.arc(cx - 4, cy - 7, 10, 0, Math.PI * 2); ctx.fill();
      } else if (p.kind === 'herb') {
        ctx.fillStyle = 'rgba(74, 222, 128, 0.35)';
        ctx.beginPath(); ctx.arc(cx, cy, 12 + Math.sin(nowSec * 3) * 2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#22c55e';
        ctx.beginPath(); ctx.arc(cx, cy, 6, 0, Math.PI * 2); ctx.fill();
      } else if (p.kind === 'poison') {
        ctx.fillStyle = 'rgba(168, 85, 247, 0.35)';
        ctx.beginPath(); ctx.arc(cx, cy, 12 + Math.cos(nowSec * 3) * 2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#a855f7';
        ctx.beginPath(); ctx.arc(cx, cy, 6, 0, Math.PI * 2); ctx.fill();
      }
    });

    // 4. ROADS FIRST (under buildings & characters)
    state.buildings.filter(b => b.type === 'road').forEach(b => {
      const bx = b.x * TILE, by = b.y * TILE;
      const cols = ['#a16207', '#78716c', '#b45309', '#94a3b8', '#e2e8f0'];
      ctx.fillStyle = cols[Math.min(4, b.lv - 1)];
      ctx.beginPath(); ctx.roundRect(bx + 3, by + 3, TILE - 6, TILE - 6, 6); ctx.fill();
    });

    // 5. CARCASSES (Dead animals/monsters lying on ground until harvested by Hunter!)
    (state.carcasses || []).forEach(c => {
      ctx.fillStyle = 'rgba(127, 29, 29, 0.45)';
      ctx.beginPath(); ctx.ellipse(c.x, c.y + 4, 13, 6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = c.col || '#7f1d1d';
      ctx.beginPath(); ctx.ellipse(c.x, c.y, 10, 6, 0.2, 0, Math.PI * 2); ctx.fill();
      ctx.font = '11px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('🥩', c.x, c.y - 8);
    });

    // 6. ILLUSTRATED 2D BUILDINGS (Level-evolving architecture!)
    state.buildings.filter(b => b.type !== 'road').forEach(b => {
      drawBuilding(ctx, b, nowSec, D);
    });

    // 7. DAYTIME WILD ANIMALS (Rabbits & Deer)
    (state.animals || []).forEach(a => {
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ctx.beginPath(); ctx.ellipse(a.x, a.y + 6, 9, 4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = a.kind === 'deer' ? '#b45309' : '#e2e8f0';
      ctx.beginPath(); ctx.ellipse(a.x, a.y, a.kind === 'deer' ? 10 : 6, a.kind === 'deer' ? 6 : 4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(a.x + (a.kind === 'deer' ? 8 : 5), a.y - 4, a.kind === 'deer' ? 5 : 3.5, 0, Math.PI * 2); ctx.fill();
    });

    // 8. CHIBI VILLAGERS (Clean illustrated characters!)
    state.villagers.forEach(v => {
      if (v.dead) return;
      drawChibiVillager(ctx, v, nowSec, D);
    });

    // 9. NIGHT MONSTERS & BOSSES (Menacing glowing eyes!)
    state.monsters.forEach(m => {
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath(); ctx.ellipse(m.x, m.y + m.r * 0.7, m.r * 0.9, m.r * 0.4, 0, 0, Math.PI * 2); ctx.fill();
      // Body
      ctx.fillStyle = m.col;
      ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = m.isBoss ? '#fde047' : '#d8b4fe';
      ctx.lineWidth = m.isBoss ? 3 : 1.5; ctx.stroke();
      // Glowing eerie eyes
      ctx.fillStyle = m.isBoss ? '#fef08a' : '#f0abfc';
      ctx.beginPath(); ctx.arc(m.x - m.r * 0.32, m.y - 2, m.isBoss ? 3.5 : 2.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(m.x + m.r * 0.32, m.y - 2, m.isBoss ? 3.5 : 2.2, 0, Math.PI * 2); ctx.fill();
      // HP bar
      ctx.fillStyle = '#000'; ctx.fillRect(m.x - 16, m.y - m.r - 9, 32, 4);
      ctx.fillStyle = '#ef4444'; ctx.fillRect(m.x - 16, m.y - m.r - 9, 32 * Math.max(0, m.hp / m.maxHp), 4);
    });

    // 10. PROJECTILES
    state.projectiles.forEach(p => {
      ctx.fillStyle = p.col;
      ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, Math.PI * 2); ctx.fill();
    });

    // 11. GHOST PLACEMENT PREVIEW (Green = Valid, Red = Invalid)
    if (ghost) {
      const gx = ghost.tx * TILE, gy = ghost.ty * TILE;
      ctx.fillStyle = ghost.valid ? 'rgba(34, 197, 94, 0.38)' : 'rgba(239, 68, 68, 0.45)';
      ctx.strokeStyle = ghost.valid ? '#4ade80' : '#f87171';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(gx + 2, gy + 2, TILE - 4, TILE - 4, 8); ctx.fill(); ctx.stroke();
      ctx.font = '22px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(D.BUILDINGS[ghost.type].ico, gx + TILE / 2, gy + TILE / 2);
    }

    ctx.restore();

    // 12. ATMOSPHERIC NIGHT HORROR OVERLAY + WARM FIRELIGHT
    const isNight = state.timeInDay >= D.DAY_SECONDS * D.DAY_RATIO;
    const dusk = state.timeInDay >= D.DAY_SECONDS * (D.DAY_RATIO - 0.08);
    const nightAlpha = isNight ? 0.68 : (dusk ? 0.28 : 0);
    if (nightAlpha > 0) {
      ctx.save();
      ctx.fillStyle = `rgba(7, 10, 26, ${nightAlpha})`;
      ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      state.buildings.forEach(b => {
        if (!b.built) return;
        if (b.type === 'bonfire' || b.type === 'watchtower' || b.type === 'decor_lantern' || b.type === 'tent') {
          const sx = ((b.x + 0.5) * TILE - cam.x) * cam.zoom + W / 2;
          const sy = ((b.y + 0.5) * TILE - cam.y) * cam.zoom + H / 2;
          const flicker = Math.sin(nowSec * 9 + b.id) * 6;
          const baseR = b.type === 'bonfire' ? (135 + b.lv * 26) : (b.type === 'tent' ? 75 : 95);
          const rad = Math.max(10, (baseR + flicker) * cam.zoom);
          const g = ctx.createRadialGradient(sx, sy, 4, sx, sy, rad);
          g.addColorStop(0, 'rgba(251, 146, 60, 0.52)');
          g.addColorStop(0.6, 'rgba(234, 88, 12, 0.16)');
          g.addColorStop(1, 'rgba(234, 88, 12, 0)');
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(sx, sy, rad, 0, Math.PI * 2); ctx.fill();
        }
      });
      ctx.restore();
    }
  }

  function drawBuilding(ctx, b, nowSec, D) {
    const TILE = D.TILE;
    const bx = b.x * TILE, by = b.y * TILE;
    const cx = bx + TILE / 2, cy = by + TILE / 2;

    // BLUEPRINT MODE (Unbuilt: translucent + dashed outline!)
    if (!b.built) {
      ctx.save();
      ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.roundRect(bx + 4, by + 4, TILE - 8, TILE - 8, 8);
      ctx.fill(); ctx.stroke();
      ctx.setLineDash([]);

      // Semi-transparent silhouette icon
      ctx.globalAlpha = 0.65;
      ctx.font = '20px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(D.BUILDINGS[b.type].ico, cx, cy);
      ctx.globalAlpha = 1;

      // Material delivery progress bar (blue) + construction progress bar (green)
      let totNeed = 0, totDel = 0;
      if (b.needed) {
        for (const [k, v] of Object.entries(b.needed)) {
          totNeed += v;
          totDel += Math.min(v, (b.delivered && b.delivered[k]) || 0);
        }
      }
      const matPct = totNeed > 0 ? totDel / totNeed : 1;
      ctx.fillStyle = '#0f172a'; ctx.fillRect(bx + 4, by - 7, TILE - 8, 5);
      ctx.fillStyle = matPct < 1 ? '#38bdf8' : '#22c55e';
      ctx.fillRect(bx + 4, by - 7, (TILE - 8) * (matPct < 1 ? matPct : b.buildProg), 5);
      ctx.restore();
      return;
    }

    // Ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.24)';
    ctx.beginPath(); ctx.ellipse(cx, by + TILE - 5, 20, 7, 0, 0, Math.PI * 2); ctx.fill();

    if (b.type === 'bonfire') {
      if (b.lv >= 2) {
        ctx.fillStyle = '#94a3b8';
        ctx.beginPath(); ctx.arc(cx, cy + 4, 16, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#78350f';
      ctx.fillRect(cx - 11, cy + 2, 22, 6);
      const fl = Math.sin(nowSec * 12) * 3;
      ctx.fillStyle = '#f97316';
      ctx.beginPath(); ctx.moveTo(cx - 10, cy + 4); ctx.quadraticCurveTo(cx, cy - 18 - fl, cx + 10, cy + 4); ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath(); ctx.moveTo(cx - 5, cy + 4); ctx.quadraticCurveTo(cx, cy - 10 - fl, cx + 5, cy + 4); ctx.fill();
    } else if (b.type === 'tent') {
      ctx.fillStyle = b.lv >= 2 ? '#e2e8f0' : '#d6d3d1';
      ctx.beginPath(); ctx.moveTo(cx, by + 6); ctx.lineTo(bx + 6, by + TILE - 7); ctx.lineTo(bx + TILE - 6, by + TILE - 7); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#475569';
      ctx.beginPath(); ctx.moveTo(cx, by + 20); ctx.lineTo(cx - 6, by + TILE - 7); ctx.lineTo(cx + 6, by + TILE - 7); ctx.closePath(); ctx.fill();
    } else if (b.type === 'windmill') {
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath(); ctx.moveTo(cx - 10, by + TILE - 6); ctx.lineTo(cx - 6, by + 12); ctx.lineTo(cx + 6, by + 12); ctx.lineTo(cx + 10, by + TILE - 6); ctx.closePath(); ctx.fill();
      ctx.save(); ctx.translate(cx, by + 16); ctx.rotate(nowSec * 1.4);
      ctx.strokeStyle = '#fef3c7'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(16, 0); ctx.moveTo(0, -16); ctx.lineTo(0, 16); ctx.stroke();
      ctx.restore();
    } else if (b.type === 'wall') {
      ctx.fillStyle = b.lv >= 5 ? '#94a3b8' : (b.lv >= 3 ? '#b45309' : '#78350f');
      ctx.beginPath(); ctx.roundRect(bx + 3, by + 10, TILE - 6, TILE - 16, 4); ctx.fill();
      ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 1.5; ctx.stroke();
    } else {
      const wallCol = b.lv >= 4 ? '#cbd5e1' : (b.lv >= 2 ? '#d97706' : '#a16207');
      const roofCol = b.lv >= 4 ? '#dc2626' : (b.lv >= 2 ? '#92400e' : '#65a30d');
      ctx.fillStyle = wallCol;
      ctx.beginPath(); ctx.roundRect(bx + 8, by + 20, TILE - 16, TILE - 25, 4); ctx.fill();
      ctx.fillStyle = roofCol;
      ctx.beginPath();
      ctx.moveTo(cx, by + 5);
      ctx.lineTo(bx + 4, by + 22);
      ctx.lineTo(bx + TILE - 4, by + 22);
      ctx.closePath(); ctx.fill();
      ctx.font = '15px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(D.BUILDINGS[b.type].ico, cx, cy + 7);
    }

    // Level pill
    ctx.fillStyle = 'rgba(15,23,42,0.88)';
    ctx.beginPath(); ctx.roundRect(bx + TILE - 20, by + 1, 19, 13, 4); ctx.fill();
    ctx.fillStyle = '#fbbf24'; ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('L' + b.lv, bx + TILE - 10.5, by + 9);
  }

  function drawChibiVillager(ctx, v, nowSec, D) {
    const bob = (v.state === 'work' || v.state === 'build' || v.state === 'haul' || v.state === 'fight') ? Math.sin(nowSec * 12 + v.id) * 2 : 0;
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.ellipse(v.x, v.y + 10, 7, 3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = v.gender === 'M' ? '#2563eb' : '#db2777';
    ctx.beginPath(); ctx.roundRect(v.x - 6, v.y - 1 + bob, 12, 10, 4); ctx.fill();
    ctx.fillStyle = '#fde68a';
    ctx.beginPath(); ctx.arc(v.x, v.y - 6 + bob, 6.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = v.gender === 'M' ? '#1e293b' : '#78350f';
    ctx.beginPath(); ctx.arc(v.x, v.y - 8 + bob, 6.5, Math.PI, Math.PI * 2); ctx.fill();
    if (v.equip.main && D.ITEMS[v.equip.main]) {
      ctx.font = '12px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(D.ITEMS[v.equip.main].ico, v.x + 10, v.y - 2 + bob);
    }
    // Show carried resource icon when hauling to blueprint!
    if (v.carrying && D.RESOURCES[v.carrying.key]) {
      ctx.font = '13px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(D.RESOURCES[v.carrying.key].ico, v.x, v.y - 17 + bob);
    }
    ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(v.name, v.x, v.y + 18);
  }

  return { draw };
})();
