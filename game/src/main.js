import { VIEW, WORLD, STEP } from './config.js';
import { createRandom } from './random.js';
import { createInput } from './input.js';
import { createStarfield, drawStarfield } from './starfield.js';
import { createWorld } from './world.js';
import { createHud, updateHud, setMessage, drawHud } from './hud.js';
import { drawShip } from './ship.js';
import { drawPlanet, drawCrystals, drawSites } from './planets.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const input = createInput(canvas);
const hud = createHud();
hud.scanCooldown = 0;

let seed = ((Math.random() * 0xffffffff) >>> 0);
let world = createWorld(seed);
let starfield = createStarfield(createRandom(seed ^ 0x9e3779b9));
let mode = 'title';
let titleTime = 0;

function resize() {
  const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
  canvas.width = Math.floor(VIEW.width * dpr);
  canvas.height = Math.floor(VIEW.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

window.addEventListener('resize', resize);
resize();

function resetGame() {
  const nextSeed = ((Math.random() * 0xffffffff) >>> 0);
  transition = { phase: 'out', t: 0, duration: 0.35, nextSeed };
}

function syncStatus() {
  const s = world.state;
  statusEl.textContent = `Sector ${s.sectorName}. Minerals ${s.resources}. Planets ${s.discoveredCount} of ${s.planets.length}. Docked ${s.dockedCount} of ${s.planets.length}. Beacons ${s.sitesFound} of ${s.sites.length}. Shards ${s.crystalsCollected} of ${s.crystalsTotal}.`;
}

function updateMouseWorld() {
  const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
  const viewX = input.mouse.x / dpr;
  const viewY = input.mouse.y / dpr;
  input.mouseWorld = {
    x: world.state.camera.x + viewX,
    y: world.state.camera.y + viewY,
    active: input.mouse.active,
    down: input.mouse.down,
    viewX,
    viewY,
  };
}

let scanCooldown = 0;
let scanPulse = null;
let transition = null;

function nearbyDockablePlanet(state) {
  let best = null;
  let bestDist = Infinity;
  for (const p of state.planets) {
    const dist = Math.hypot(p.x - state.ship.x, p.y - state.ship.y) - p.radius;
    if (dist < 70 && dist < bestDist) { best = p; bestDist = dist; }
  }
  return best;
}

function triggerScanOrDock() {
  if (scanCooldown > 0) return;
  const s = world.state;
  const dockTarget = nearbyDockablePlanet(s);
  if (dockTarget) {
    scanCooldown = 0.8;
    hud.scanCooldown = scanCooldown;
    const gained = world.dockAtPlanet(dockTarget);
    if (gained) setMessage(hud, `Docked at ${dockTarget.name}: +${dockTarget.mineralYield} minerals`, 2.2);
    else setMessage(hud, `${dockTarget.name} outpost already mined`, 1.6);
    syncStatus();
    return;
  }

  scanCooldown = 1.5;
  hud.scanCooldown = scanCooldown;
  scanPulse = { x: s.ship.x, y: s.ship.y, age: 0, life: 1.0, r: 280 };
  s.pingEffects.push({ x: s.ship.x, y: s.ship.y, age: 0, life: 1.0, color: '#7dd3ff', ring: true, maxR: 280 });

  let found = 0;
  for (const p of s.planets) {
    if (p.discovered) continue;
    const dist = Math.hypot(p.x - s.ship.x, p.y - s.ship.y);
    if (dist < 280 + p.radius) {
      p.discovered = true;
      s.discoveredCount++;
      s.score += 100;
      s.log.push({ text: `Scan charted ${p.name} — ${p.type}.`, color: '#9ff0c8', time: 0 });
      s.log.push({ text: p.note, color: '#cfe6ff', time: 0 });
      s.pingEffects.push({ x: p.x, y: p.y, r: p.radius, age: 0, life: 1.3, color: p.colors[0] });
      found++;
    }
  }

  if (found === 0) {
    const target = nearestUndiscovered(s);
    if (target) {
      const dir = directionName(Math.atan2(target.y - s.ship.y, target.x - s.ship.x));
      s.log.push({ text: `Long-range echo: signal ${dir}. Adjust course.`, color: '#9fd8ff', time: 0 });
      setMessage(hud, `Signal detected ${dir}`, 1.4);
    } else {
      s.log.push({ text: 'Scan complete: all planets charted.', color: '#9ff0c8', time: 0 });
      setMessage(hud, 'All planets charted', 1.4);
    }
  } else {
    setMessage(hud, found === 1 ? 'New planet charted!' : `${found} planets charted!`, 1.8);
  }

  if (s.log.length > 40) s.log.splice(0, s.log.length - 40);
  syncStatus();
}

function nearestUndiscovered(state) {
  let nearest = null;
  let best = Infinity;
  for (const p of state.planets) {
    if (p.discovered) continue;
    const d = Math.hypot(p.x - state.ship.x, p.y - state.ship.y);
    if (d < best) { best = d; nearest = p; }
  }
  return nearest;
}

function directionName(angle) {
  const dirs = ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'];
  const idx = Math.round(((angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) / (Math.PI / 4)) % 8;
  return dirs[idx];
}

let last = performance.now();
let acc = 0;

function frame(now) {
  requestAnimationFrame(frame);
  const dtFrame = Math.min(0.05, (now - last) / 1000);
  last = now;
  acc += dtFrame;
  titleTime += dtFrame;

  if (input.takeRestart()) {
    resetGame();
  }
  if (mode === 'title') {
    if (input.takeScan()) {
      mode = 'play';
      hud.message = '';
      hud.messageTime = 0;
      setMessage(hud, `Welcome to ${world.state.sectorName}. Chart the unknown.`, 2.8);
      syncStatus();
    }
  } else {
    if (input.takeScan() && !transition) triggerScanOrDock();
  }
  updateMouseWorld();

  while (acc >= STEP) {
    if (mode === 'play' && !transition) world.step(STEP, input);
    else world.state.time += STEP * 0.35;
    updateHud(hud, STEP);
    if (scanCooldown > 0) { scanCooldown -= STEP; hud.scanCooldown = Math.max(0, scanCooldown); }
    if (scanPulse) {
      scanPulse.age += STEP;
      if (scanPulse.age >= scanPulse.life) scanPulse = null;
    }
    if (mode === 'title') {
      const st = world.state;
      st.camera.x = Math.max(0, Math.min(WORLD.width - VIEW.width, st.camera.x + Math.cos(st.time * 0.12) * 0.25));
      st.camera.y = Math.max(0, Math.min(WORLD.height - VIEW.height, st.camera.y + Math.sin(st.time * 0.1) * 0.18));
    }
    if (transition) {
      transition.t += STEP;
      if (transition.phase === 'out' && transition.t >= transition.duration) {
        seed = transition.nextSeed;
        world = createWorld(seed);
        starfield = createStarfield(createRandom(seed ^ 0x9e3779b9));
        hud.message = '';
        hud.messageTime = 0;
        hud.scanCooldown = 0;
        scanCooldown = 0;
        scanPulse = null;
        mode = 'play';
        transition.phase = 'in';
        transition.t = 0;
        setMessage(hud, `New sector charted: ${world.state.sectorName}.`, 2.6);
        syncStatus();
      } else if (transition.phase === 'in' && transition.t >= transition.duration) {
        transition = null;
      }
    }
    acc -= STEP;
  }

  render();
}

function render() {
  const s = world.state;
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);

  drawStarfield(ctx, starfield, s.camera, s.time);

  ctx.save();
  ctx.translate(-s.camera.x, -s.camera.y);

  drawWorldBounds(ctx);
  drawOrbitHints(ctx, s);
  for (const p of s.planets) drawPlanet(ctx, p, s.time);
  drawCrystals(ctx, s.planets, s.clusters, s.time);
  drawSites(ctx, s.sites, s.time);
  drawDockPrompt(ctx, s);
  drawScanPulse(ctx);
  drawPingEffects(ctx, s);
  drawDockingRings(ctx, s);
  drawShip(ctx, s.ship);
  drawCursor(ctx);
  drawFloatTexts(ctx, s);

  ctx.restore();

  drawVignette(ctx);
  drawHud(ctx, s, hud);
  drawScanStatus(ctx);
  drawTransition(ctx);

  if (mode === 'title') drawTitleScreen(ctx, s);
}

function drawWorldBounds(ctx) {
  ctx.save();
  // subtle sector grid
  const grid = 240;
  ctx.strokeStyle = 'rgba(120, 170, 255, 0.045)';
  ctx.lineWidth = 1;
  const startX = Math.floor(world.state.camera.x / grid) * grid;
  const startY = Math.floor(world.state.camera.y / grid) * grid;
  const endX = world.state.camera.x + VIEW.width + grid;
  const endY = world.state.camera.y + VIEW.height + grid;
  ctx.beginPath();
  for (let x = startX; x <= endX; x += grid) { ctx.moveTo(x, startY); ctx.lineTo(x, endY); }
  for (let y = startY; y <= endY; y += grid) { ctx.moveTo(startX, y); ctx.lineTo(endX, y); }
  ctx.stroke();

  ctx.strokeStyle = 'rgba(120, 170, 255, 0.10)';
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 0, WORLD.width, WORLD.height);
  const m = 30;
  ctx.strokeStyle = 'rgba(140, 200, 255, 0.22)';
  ctx.lineWidth = 2;
  const corners = [[0,0,1,1],[WORLD.width,0,-1,1],[0,WORLD.height,1,-1],[WORLD.width,WORLD.height,-1,-1]];
  for (const [x,y,sx,sy] of corners) {
    ctx.beginPath();
    ctx.moveTo(x, y + sy*m); ctx.lineTo(x, y); ctx.lineTo(x + sx*m, y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawOrbitHints(ctx, s) {
  if (mode !== 'play') return;
  const nearest = nearestUndiscovered(s);
  if (!nearest) return;
  const d = Math.hypot(nearest.x - s.ship.x, nearest.y - s.ship.y);
  if (d > 950) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(125, 211, 255, 0.10)';
  ctx.lineWidth = 1;
  ctx.setLineDash([6, 10]);
  ctx.beginPath();
  ctx.moveTo(s.ship.x, s.ship.y);
  ctx.lineTo(nearest.x, nearest.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

function drawScanPulse(ctx) {
  if (!scanPulse) return;
  const t = scanPulse.age / scanPulse.life;
  const r = 20 + (scanPulse.r - 20) * t;
  ctx.save();
  ctx.strokeStyle = `rgba(125, 211, 255, ${0.55 * (1 - t)})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(scanPulse.x, scanPulse.y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = `rgba(180, 240, 255, ${0.2 * (1 - t)})`;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(scanPulse.x, scanPulse.y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawPingEffects(ctx, s) {
  for (const e of s.pingEffects) {
    const t = e.age / e.life;
    if (e.ring) {
      const r = 18 + ((e.maxR || 120) - 18) * t;
      ctx.strokeStyle = hexToRgba(e.color, 0.35 * (1 - t));
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(e.x, e.y, r, 0, Math.PI * 2);
      ctx.stroke();
    } else if (e.dock) {
      // handled in drawDockingRings
    } else {
      const r = e.r + 10 + t * 60;
      ctx.strokeStyle = hexToRgba(e.color, 0.6 * (1 - t));
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(e.x, e.y, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = hexToRgba(e.color, 0.08 * (1 - t));
      ctx.fill();
    }
  }
}

function drawDockingRings(ctx, s) {
  for (const e of s.pingEffects) {
    if (!e.dock) continue;
    const t = Math.max(0, Math.min(1, e.age / e.life));
    const r = e.r + 34;
    ctx.save();
    ctx.strokeStyle = `rgba(255, 220, 120, ${0.15 + (1 - t) * 0.35})`;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(e.x, e.y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * t);
    ctx.stroke();
    ctx.strokeStyle = `rgba(160, 255, 225, ${0.12 * (1 - t)})`;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(e.x, e.y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawFloatTexts(ctx, s) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 16px system-ui, -apple-system, "Segoe UI", sans-serif';
  for (const f of s.floatTexts) {
    const t = f.age / f.life;
    const a = 1 - t;
    ctx.globalAlpha = Math.max(0, a);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillText(f.text, f.x + 1, f.y - t * 36 + 1);
    ctx.fillStyle = f.color || '#ffd36a';
    ctx.fillText(f.text, f.x, f.y - t * 36);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawVignette(ctx) {
  const g = ctx.createRadialGradient(VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.2, VIEW.width / 2, VIEW.height / 2, VIEW.width * 0.62);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(0,0,0,0.45)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // nebula tint edges
  const top = ctx.createLinearGradient(0, 0, 0, 140);
  top.addColorStop(0, 'rgba(40, 70, 140, 0.12)');
  top.addColorStop(1, 'rgba(40, 70, 140, 0)');
  ctx.fillStyle = top;
  ctx.fillRect(0, 0, VIEW.width, 140);
}

function drawTransition(ctx) {
  if (!transition) return;
  const t = transition.t / transition.duration;
  let alpha = 0;
  if (transition.phase === 'out') alpha = Math.min(1, t);
  else alpha = Math.max(0, 1 - t);
  ctx.save();
  ctx.fillStyle = `rgba(2, 6, 16, ${alpha * 0.85})`;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  if (alpha > 0.05) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 28px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillStyle = `rgba(180, 225, 255, ${alpha})`;
    ctx.fillText('Jumping to a new sector...', VIEW.width / 2, VIEW.height / 2);
  }
  ctx.restore();
}

function drawDockPrompt(ctx, s) {
  if (mode !== 'play') return;
  const p = nearbyDockablePlanet(s);
  if (!p || p.docked) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 220, 120, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([5, 6]);
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.radius + 28, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(255, 226, 150, 0.9)';
  ctx.font = '12px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillText('DOCK [E]', p.x, p.y - p.radius - 28);
  ctx.restore();
}

function drawCursor(ctx) {
  const m = input.mouseWorld;
  if (!m || !m.active) return;
  const x = m.x;
  const y = m.y;
  ctx.save();
  ctx.strokeStyle = 'rgba(160, 220, 255, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 15, y); ctx.lineTo(x - 6, y);
  ctx.moveTo(x + 6, y); ctx.lineTo(x + 15, y);
  ctx.moveTo(x, y - 15); ctx.lineTo(x, y - 6);
  ctx.moveTo(x, y + 6); ctx.lineTo(x, y + 15);
  ctx.stroke();
  ctx.restore();
}

function drawScanStatus(ctx) {
  if (mode !== 'play') return;
  const s = world.state;
  const near = nearbyDockablePlanet(s);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.font = '12px system-ui, -apple-system, "Segoe UI", sans-serif';
  if (near) {
    ctx.fillStyle = near.docked ? 'rgba(255, 220, 150, 0.78)' : 'rgba(255, 226, 140, 0.92)';
    ctx.fillText(near.docked ? `Docked at ${near.name} (outpost mined) — fly onward` : `Docking range: ${near.name} — press E / Click / Space to mine +${near.mineralYield} minerals`, VIEW.width / 2, VIEW.height - 28);
  } else if (scanCooldown > 0) {
    ctx.fillStyle = 'rgba(150, 200, 240, 0.55)';
    ctx.fillText(`Scanner recharging ${scanCooldown.toFixed(1)}s`, VIEW.width / 2, VIEW.height - 28);
  } else {
    ctx.fillStyle = 'rgba(160, 240, 220, 0.7)';
    ctx.fillText('Scanner ready [E / Click / Space]  •  Dock near a planet to mine minerals', VIEW.width / 2, VIEW.height - 28);
  }
  ctx.restore();
}

function drawTitleScreen(ctx, s) {
  ctx.save();
  ctx.fillStyle = 'rgba(3, 6, 14, 0.42)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  const cx = VIEW.width / 2;
  const cy = VIEW.height / 2 - 30;
  const glow = ctx.createRadialGradient(cx, cy - 40, 20, cx, cy - 40, 340);
  glow.addColorStop(0, 'rgba(90, 170, 255, 0.18)');
  glow.addColorStop(1, 'rgba(90, 170, 255, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 72px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.fillStyle = 'rgba(120, 210, 255, 0.18)';
  ctx.fillText('STELLAR DRIFT', cx, cy - 34);
  ctx.fillStyle = '#eef8ff';
  ctx.fillText('STELLAR DRIFT', cx, cy - 38);

  ctx.font = '20px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.fillStyle = '#9fd8ff';
  ctx.fillText('Chart the Lumen Rift. Mine what you find.', cx, cy + 18);

  ctx.font = '15px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.fillStyle = '#c7d9ef';
  ctx.fillText('WASD / Arrows to fly   •   Shift to boost   •   Mouse to steer', cx, cy + 72);
  ctx.fillText('E / Click / Space to scan, or dock at a planet to mine minerals', cx, cy + 96);
  ctx.fillText('Discover planets, collect shards, recover beacons, fill your expedition log', cx, cy + 120);

  const pulse = 0.65 + 0.35 * Math.sin(titleTime * 2.4);
  ctx.globalAlpha = pulse;
  ctx.font = 'bold 18px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.fillStyle = '#ffd36a';
  ctx.fillText('Press E / Click / Space to launch', cx, cy + 176);
  ctx.globalAlpha = 1;

  ctx.font = '12px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.fillStyle = 'rgba(170, 200, 230, 0.7)';
  ctx.fillText(`Sector preview: ${s.sectorName}   •   ${s.planets.length} planets   •   ${s.sites.length} beacons`, cx, cy + 214);
  ctx.restore();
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

setMessage(hud, 'Press E / Click / Space to launch', 999);
syncStatus();
requestAnimationFrame(frame);
