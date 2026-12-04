import { PLANET_DEFS, SITE_NAMES, SHIP } from './config.js';
import { randRange, pick, randInt } from './random.js';

export function createPlanets(random, world) {
  const planets = [];
  const margin = 220;
  const minDist = 300;
  const centerX = world.width / 2;
  const centerY = world.height / 2;

  for (let i = 0; i < PLANET_DEFS.length; i++) {
    const def = PLANET_DEFS[i];
    const radius = randRange(random, 42, 74);
    let x = 0;
    let y = 0;
    for (let tries = 0; tries < 400; tries++) {
      const angle = randRange(random, 0, Math.PI * 2);
      // Place first few near spawn so opening view has a planet.
      const maxR = i === 0 ? 340 : (i < 4 ? 560 : (i < 8 ? 980 : 1450));
      const minR = i === 0 ? 230 : (i < 4 ? 220 : 340);
      const dist = randRange(random, minR, maxR);
      x = centerX + Math.cos(angle) * dist;
      y = centerY + Math.sin(angle) * dist * 0.72;
      x = Math.max(margin, Math.min(world.width - margin, x));
      y = Math.max(margin, Math.min(world.height - margin, y));
      let ok = Math.hypot(x - centerX, y - centerY) > 170;
      for (const p of planets) {
        if (Math.hypot(x - p.x, y - p.y) < minDist) { ok = false; break; }
      }
      if (ok) break;
    }

    const crystalCount = randInt(random, 5, 9);
    planets.push({
      id: i,
      name: def.name,
      type: def.type,
      note: def.note,
      colors: def.colors,
      ringColor: def.ring,
      x, y, radius,
      hasRing: random() > 0.3,
      ringTilt: randRange(random, 0.22, 0.58),
      ringWidth: randRange(random, 1.8, 2.8),
      moons: makeMoons(random, radius),
      discovered: false,
      scanned: false,
      docked: false,
      mineralYield: randInt(random, 18, 36),
      pulse: random() * Math.PI * 2,
      crystals: makeCrystals(random, x, y, radius, crystalCount),
    });
  }

  const sites = [];
  const siteCount = 12;
  for (let i = 0; i < siteCount; i++) {
    let x = 0;
    let y = 0;
    for (let tries = 0; tries < 400; tries++) {
      const angle = randRange(random, 0, Math.PI * 2);
      const dist = randRange(random, i < 2 ? 260 : 340, i < 4 ? 900 : 1500);
      x = centerX + Math.cos(angle) * dist;
      y = centerY + Math.sin(angle) * dist * 0.75;
      x = Math.max(160, Math.min(world.width - 160, x));
      y = Math.max(160, Math.min(world.height - 160, y));
      const dCenter = Math.hypot(x - centerX, y - centerY);
      if (dCenter < 180) continue;
      let ok = true;
      for (const p of planets) {
        if (Math.hypot(x - p.x, y - p.y) < p.radius + 100) { ok = false; break; }
      }
      for (const s of sites) {
        if (Math.hypot(x - s.x, y - s.y) < 180) { ok = false; break; }
      }
      if (ok) break;
    }
    sites.push({
      id: i,
      name: SITE_NAMES[i % SITE_NAMES.length],
      x, y,
      discovered: false,
      looted: false,
      reward: randInt(random, 4, 9),
      kind: pick(random, ['relic cache', 'signal beacon', 'wreckage field', 'survey node']),
      note: pick(random, [
        'Recovered star charts from a dormant beacon.',
        'Salvage logs revealed a hidden mineral seam.',
        'A humming monolith yielded rare lumen shards.',
        'Ancient relay still broadcasting a route marker.',
      ]),
      bob: random() * Math.PI * 2,
    });
  }

  // Bonus dense shard clusters in open space for a lively opening.
  const clusters = [];
  for (let i = 0; i < 18; i++) {
    let x = 0, y = 0;
    for (let tries = 0; tries < 200; tries++) {
      const angle = randRange(random, 0, Math.PI * 2);
      const dist = randRange(random, 180, 1500);
      x = centerX + Math.cos(angle) * dist;
      y = centerY + Math.sin(angle) * dist * 0.75;
      let ok = true;
      for (const p of planets) if (Math.hypot(x - p.x, y - p.y) < p.radius + 80) { ok = false; break; }
      if (ok) break;
    }
    const count = randInt(random, 3, 5);
    for (let j = 0; j < count; j++) {
      const a = randRange(random, 0, Math.PI * 2);
      const d = randRange(random, 8, 46);
      const cx = x + Math.cos(a) * d;
      const cy = y + Math.sin(a) * d;
      clusters.push({ x: cx, y: cy, baseX: cx, baseY: cy, phase: random() * Math.PI * 2, collected: false, value: 1, bonus: true });
    }
  }

  return { planets, sites, clusters };
}

function makeMoons(random, planetRadius) {
  const count = random() > 0.45 ? (random() > 0.7 ? 2 : 1) : 0;
  const moons = [];
  for (let i = 0; i < count; i++) {
    moons.push({
      dist: planetRadius + randRange(random, 26, 52),
      r: randRange(random, 4, 8),
      speed: randRange(random, 0.2, 0.6) * (random() < 0.5 ? -1 : 1),
      phase: random() * Math.PI * 2,
      color: i % 2 === 0 ? '#cfd8e6' : '#b9c8da',
    });
  }
  return moons;
}

function makeCrystals(random, px, py, radius, count) {
  const crystals = [];
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + randRange(random, -0.25, 0.25);
    const dist = radius + randRange(random, 34, 72);
    const x = px + Math.cos(angle) * dist;
    const y = py + Math.sin(angle) * dist;
    crystals.push({
      x, y, baseX: x, baseY: y,
      phase: random() * Math.PI * 2,
      collected: false,
      value: 1,
    });
  }
  return crystals;
}

export function updatePlanets(planets, ship, dt, time, onDiscover, onCollect) {
  for (const p of planets) {
    p.pulse += dt;
    for (const c of p.crystals) {
      if (c.collected) continue;
      c.x = c.baseX + Math.cos(time * 1.2 + c.phase) * 2.5;
      c.y = c.baseY + Math.sin(time * 1.6 + c.phase) * 2.5;
      const dx = ship.x - c.x;
      const dy = ship.y - c.y;
      const rr = SHIP.radius + 11;
      if (dx * dx + dy * dy < rr * rr) {
        c.collected = true;
        onCollect(p, c);
      }
    }

    if (!p.discovered) {
      const dx = ship.x - p.x;
      const dy = ship.y - p.y;
      const reach = p.radius + SHIP.scanRadius;
      if (dx * dx + dy * dy < reach * reach) {
        p.discovered = true;
        onDiscover(p);
      }
    }
  }
}

export function updateClusters(clusters, ship, time, onCollect) {
  for (const c of clusters) {
    if (c.collected) continue;
    c.x = c.baseX + Math.cos(time * 1.1 + c.phase) * 2.0;
    c.y = c.baseY + Math.sin(time * 1.4 + c.phase) * 2.0;
    const dx = ship.x - c.x;
    const dy = ship.y - c.y;
    const rr = SHIP.radius + 11;
    if (dx * dx + dy * dy < rr * rr) {
      c.collected = true;
      onCollect(c);
    }
  }
}

export function updateSites(sites, ship, time, onDiscoverSite) {
  for (const s of sites) {
    s.bob += 0.016;
    if (s.discovered) continue;
    const dx = ship.x - s.x;
    const dy = ship.y - s.y;
    if (dx * dx + dy * dy < (140 * 140)) {
      s.discovered = true;
      s.looted = true;
      onDiscoverSite(s);
    }
  }
}

export function drawPlanet(ctx, p, time) {
  if (!p.discovered) {
    ctx.strokeStyle = 'rgba(140, 190, 255, 0.10)';
    ctx.lineWidth = 1;
    ctx.setLineDash([6, 10]);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius + SHIP.scanRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  const glowR = p.radius * (p.discovered ? 2.1 : 1.6);
  const glow = ctx.createRadialGradient(p.x, p.y, p.radius * 0.2, p.x, p.y, glowR);
  glow.addColorStop(0, hexToRgba(p.colors[0], p.discovered ? 0.30 : 0.12));
  glow.addColorStop(1, hexToRgba(p.colors[0], 0));
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(p.x, p.y, glowR, 0, Math.PI * 2);
  ctx.fill();

  // atmosphere halo
  const atmo = ctx.createRadialGradient(p.x, p.y, p.radius * 0.85, p.x, p.y, p.radius * 1.25);
  atmo.addColorStop(0, hexToRgba(p.colors[0], 0));
  atmo.addColorStop(0.6, hexToRgba(p.colors[0], p.discovered ? 0.22 : 0.10));
  atmo.addColorStop(1, hexToRgba('#cfe9ff', 0));
  ctx.fillStyle = atmo;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.radius * 1.25, 0, Math.PI * 2);
  ctx.fill();

  const grad = ctx.createRadialGradient(p.x - p.radius * 0.35, p.y - p.radius * 0.35, p.radius * 0.2, p.x, p.y, p.radius);
  grad.addColorStop(0, p.colors[0]);
  grad.addColorStop(0.55, p.colors[1]);
  grad.addColorStop(1, p.colors[2]);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
  ctx.clip();
  ctx.globalAlpha = p.discovered ? 0.25 : 0.15;
  for (let i = -2; i <= 3; i++) {
    const yy = p.y + i * p.radius * 0.28;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.25)';
    ctx.lineWidth = p.radius * 0.18;
    ctx.beginPath();
    ctx.ellipse(p.x, yy, p.radius * 1.1, p.radius * 0.28, -0.2, 0, Math.PI * 2);
    ctx.stroke();
  }
  // shadow
  ctx.globalAlpha = 0.28;
  const shade = ctx.createRadialGradient(p.x + p.radius * 0.35, p.y + p.radius * 0.1, p.radius * 0.2, p.x, p.y, p.radius * 1.05);
  shade.addColorStop(0, 'rgba(0,0,0,0)');
  shade.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = shade;
  ctx.fillRect(p.x - p.radius, p.y - p.radius, p.radius * 2, p.radius * 2);

  ctx.globalAlpha = 0.2;
  const hl = ctx.createRadialGradient(p.x - p.radius * 0.4, p.y - p.radius * 0.45, 1, p.x - p.radius * 0.2, p.y - p.radius * 0.2, p.radius * 0.9);
  hl.addColorStop(0, '#ffffff');
  hl.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = hl;
  ctx.fillRect(p.x - p.radius, p.y - p.radius, p.radius * 2, p.radius * 2);
  ctx.restore();

  ctx.strokeStyle = p.discovered ? 'rgba(220, 245, 255, 0.45)' : 'rgba(180, 210, 255, 0.2)';
  ctx.lineWidth = p.discovered ? 2 : 1;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
  ctx.stroke();

  if (p.hasRing) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(1, p.ringTilt);
    ctx.strokeStyle = hexToRgba(p.ringColor, p.discovered ? 0.8 : 0.35);
    ctx.lineWidth = 6 * p.ringWidth;
    ctx.beginPath();
    ctx.arc(0, 0, p.radius * 1.55, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = hexToRgba('#ffffff', p.discovered ? 0.28 : 0.1);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, p.radius * 1.72, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = hexToRgba(p.ringColor, p.discovered ? 0.25 : 0.1);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, p.radius * 1.38, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  for (const m of p.moons) {
    const a = m.phase + time * m.speed;
    const mx = p.x + Math.cos(a) * m.dist;
    const my = p.y + Math.sin(a) * m.dist * 0.55;
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.arc(mx + 2, my + 2, m.r, 0, Math.PI * 2);
    ctx.fill();
    const mg = ctx.createRadialGradient(mx - m.r * 0.4, my - m.r * 0.4, 0.5, mx, my, m.r);
    mg.addColorStop(0, '#f2f6ff');
    mg.addColorStop(1, m.color);
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.arc(mx, my, m.r, 0, Math.PI * 2);
    ctx.fill();
  }

  if (p.discovered) {
    ctx.font = '14px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillStyle = 'rgba(234, 242, 255, 0.92)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(p.name, p.x, p.y - p.radius - 16);
    ctx.font = '11px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillStyle = 'rgba(160, 200, 235, 0.9)';
    const label = p.docked ? `${p.type} • mined` : `${p.type} • dock to mine`;
    ctx.fillText(label, p.x, p.y - p.radius - 3);
  } else {
    ctx.font = 'bold 18px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillStyle = 'rgba(180, 210, 255, 0.28)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', p.x, p.y);
  }
}

export function drawCrystals(ctx, planets, clusters, time) {
  for (const p of planets) {
    for (const c of p.crystals) {
      if (c.collected) continue;
      drawCrystal(ctx, c, time, false);
    }
  }
  for (const c of clusters) {
    if (c.collected) continue;
    drawCrystal(ctx, c, time, true);
  }
}

function drawCrystal(ctx, c, time, bonus) {
  const bob = Math.sin(time * 2.2 + c.phase) * 2;
  const x = c.x;
  const y = c.y + bob;
  ctx.fillStyle = bonus ? 'rgba(255, 220, 120, 0.16)' : 'rgba(120, 255, 225, 0.18)';
  ctx.beginPath();
  ctx.arc(x, y, bonus ? 10 : 11, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.PI / 4 + time * 0.6 + c.phase * 0.1);
  const grad = ctx.createLinearGradient(-6, -6, 6, 6);
  if (bonus) {
    grad.addColorStop(0, '#fff8d8');
    grad.addColorStop(0.5, '#ffd978');
    grad.addColorStop(1, '#d89a2e');
  } else {
    grad.addColorStop(0, '#eafffb');
    grad.addColorStop(0.5, '#8fffe6');
    grad.addColorStop(1, '#2fd6b8');
  }
  ctx.fillStyle = grad;
  const s = bonus ? 4.5 : 5;
  ctx.fillRect(-s, -s, s * 2, s * 2);
  ctx.strokeStyle = bonus ? 'rgba(255, 246, 210, 0.9)' : 'rgba(220, 255, 248, 0.9)';
  ctx.lineWidth = 1;
  ctx.strokeRect(-s, -s, s * 2, s * 2);
  ctx.restore();
}

export function drawSites(ctx, sites, time) {
  for (const s of sites) {
    const bob = Math.sin(time * 1.8 + s.bob) * 4;
    const y = s.y + bob;
    if (s.discovered) {
      ctx.strokeStyle = 'rgba(160, 220, 255, 0.18)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(s.x, y, 16, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(150, 200, 235, 0.2)';
      ctx.beginPath();
      ctx.arc(s.x, y, 3, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }

    // glow
    const g = ctx.createRadialGradient(s.x, y, 2, s.x, y, 34);
    g.addColorStop(0, 'rgba(255, 220, 120, 0.25)');
    g.addColorStop(1, 'rgba(255, 220, 120, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(s.x, y, 34, 0, Math.PI * 2);
    ctx.fill();

    // beacon body
    ctx.save();
    ctx.translate(s.x, y);
    ctx.fillStyle = '#c7d6ea';
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(9, 10);
    ctx.lineTo(-9, 10);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(235, 245, 255, 0.8)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#ffd86a';
    ctx.beginPath();
    ctx.arc(0, -4, 3.5, 0, Math.PI * 2);
    ctx.fill();
    // signal waves
    ctx.strokeStyle = `rgba(255, 220, 120, ${0.25 + (Math.sin(time * 3 + s.bob) * 0.1 + 0.1)})`;
    ctx.beginPath();
    ctx.arc(0, -4, 11 + (Math.sin(time * 2 + s.bob) + 1) * 3, -Math.PI * 0.8, -Math.PI * 0.2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -4, 18 + (Math.sin(time * 2 + s.bob) + 1) * 3, -Math.PI * 0.75, -Math.PI * 0.25);
    ctx.stroke();
    ctx.restore();

    ctx.font = '11px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillStyle = 'rgba(255, 230, 170, 0.8)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('signal', s.x, y + 14);
  }
}

function hexToRgba(hex, a) {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map(ch => ch + ch).join('') : h;
  const n = parseInt(full, 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}
