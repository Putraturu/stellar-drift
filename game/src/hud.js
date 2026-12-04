import { VIEW, WORLD, PALETTE, FONT, SHIP } from './config.js';

export function createHud() {
  return { message: '', messageTime: 0, chartBannerShown: false, scanCooldown: 0 };
}

export function setMessage(hud, text, duration = 3.0) {
  hud.message = text;
  hud.messageTime = duration;
}

export function updateHud(hud, dt) {
  if (hud.messageTime > 0) {
    hud.messageTime -= dt;
    if (hud.messageTime <= 0) { hud.message = ''; hud.messageTime = 0; }
  }
}

export function drawHud(ctx, state, hud) {
  const { ship, planets, crystalsCollected, crystalsTotal, discoveredCount, log, resources, sites, sitesFound, sectorName } = state;

  if (planets.length > 0 && discoveredCount < planets.length) {
    hud.chartBannerShown = false;
  }
  if (!hud.chartBannerShown && planets.length > 0 && discoveredCount === planets.length) {
    hud.chartBannerShown = true;
    setMessage(hud, 'SECTOR CHARTED', 2.4);
  }

  drawPanel(ctx, 16, 16, 350, 116);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = PALETTE.accent;
  ctx.font = `bold 22px ${FONT}`;
  ctx.fillText('STELLAR DRIFT', 32, 30);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `12px ${FONT}`;
  ctx.fillText(`Sector ${sectorName}  •  Lumen Rift Expedition`, 32, 56);

  ctx.font = `bold 15px ${FONT}`;
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText(`✦ Minerals: ${resources}`, 32, 78);
  ctx.fillStyle = '#9dffea';
  ctx.fillText(`◆ Shards: ${crystalsCollected}/${crystalsTotal}`, 196, 78);
  ctx.fillStyle = PALETTE.good;
  ctx.font = `13px ${FONT}`;
  ctx.fillText(`◉ Planets: ${discoveredCount}/${planets.length}  ◎ Beacons: ${sitesFound}/${sites.length}  ⌂ Docked: ${state.dockedCount}/${planets.length}`, 32, 102);

  drawPanel(ctx, VIEW.width - 286, 16, 270, 108);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillText('Ship Systems', VIEW.width - 270, 30);

  ctx.font = `13px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('Boost Fuel', VIEW.width - 270, 54);
  const barX = VIEW.width - 270;
  const barY = 74;
  const barW = 238;
  const barH = 12;
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  roundRect(ctx, barX, barY, barW, barH, 6);
  ctx.fill();
  const fuelRatio = Math.max(0, Math.min(1, ship.fuel / SHIP.fuelMax));
  const fuelGrad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
  fuelGrad.addColorStop(0, '#4fd7ff');
  fuelGrad.addColorStop(1, '#8fffe6');
  ctx.fillStyle = fuelGrad;
  roundRect(ctx, barX, barY, barW * fuelRatio, barH, 6);
  ctx.fill();
  ctx.strokeStyle = 'rgba(160, 210, 255, 0.25)';
  ctx.lineWidth = 1;
  roundRect(ctx, barX, barY, barW, barH, 6);
  ctx.stroke();

  ctx.fillStyle = PALETTE.muted;
  ctx.font = `12px ${FONT}`;
  ctx.fillText(`Speed ${Math.round(Math.hypot(ship.vx, ship.vy))} u/s`, VIEW.width - 270, 94);
  ctx.textAlign = 'right';
  ctx.fillStyle = fuelRatio < 0.25 ? PALETTE.warn : PALETTE.muted;
  ctx.fillText(`${Math.round(fuelRatio * 100)}%`, VIEW.width - 32, 54);
  ctx.textAlign = 'left';
  const ready = !hud.scanCooldown || hud.scanCooldown <= 0;
  ctx.fillStyle = ready ? '#9ff0c8' : '#9bb3cc';
  ctx.fillText(ready ? 'Scan/Dock [E]' : `Recharging ${hud.scanCooldown.toFixed(1)}s`, VIEW.width - 175, 94);

  const logH = 170;
  drawPanel(ctx, 16, VIEW.height - logH - 16, 470, logH);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = PALETTE.accent;
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillText('Expedition Log', 32, VIEW.height - logH - 2);

  ctx.font = `13px ${FONT}`;
  const lines = log.slice(-6);
  let y = VIEW.height - logH + 24;
  for (let i = 0; i < lines.length; i++) {
    const entry = lines[i];
    const isLast = i === lines.length - 1;
    ctx.fillStyle = isLast ? (entry.color || '#e4efff') : withAlpha(entry.color || '#d4e4f8', 0.72);
    ctx.fillText(`• ${truncate(ctx, entry.text, 436)}`, 32, y);
    y += 22;
  }
  if (lines.length === 0) {
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('• Systems online. Awaiting discoveries...', 32, y);
  }

  drawMinimap(ctx, state, VIEW.width - 236, VIEW.height - 166, 220, 150);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.font = `13px ${FONT}`;
  ctx.fillStyle = 'rgba(200, 220, 245, 0.72)';
  ctx.fillText('WASD / Arrows: move   Shift: boost   Mouse: steer   E / Click / Space: scan or dock   R: new sector', VIEW.width / 2, VIEW.height - 10);

  if (hud.message) {
    const alpha = Math.min(1, hud.messageTime / 0.4);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `bold 24px ${FONT}`;
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillText(hud.message, VIEW.width / 2 + 1, 136 + 1);
    ctx.fillStyle = '#f3fbff';
    ctx.fillText(hud.message, VIEW.width / 2, 136);
    ctx.restore();
  }

  if (discoveredCount === planets.length && sitesFound === sites.length && state.dockedCount === planets.length && planets.length > 0) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.font = `bold 18px ${FONT}`;
    ctx.fillStyle = 'rgba(160, 255, 210, 0.95)';
    ctx.fillText('Sector fully charted and mined! Press R to jump to a new sector.', VIEW.width / 2, 146);
    ctx.restore();
  }
}

function drawMinimap(ctx, state, x, y, w, h) {
  const { ship, planets, sites, camera } = state;
  ctx.save();
  ctx.fillStyle = PALETTE.minimapBg;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.beginPath();
  roundRect(ctx, x, y, w, h, 10);
  ctx.clip();

  ctx.strokeStyle = 'rgba(120, 170, 230, 0.07)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 4; i++) {
    const gx = x + (w * i) / 4;
    const gy = y + (h * i) / 4;
    ctx.beginPath(); ctx.moveTo(gx, y); ctx.lineTo(gx, y + h); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x + w, gy); ctx.stroke();
  }

  const sx = w / WORLD.width;
  const sy = h / WORLD.height;

  for (const p of planets) {
    const px = x + p.x * sx;
    const py = y + p.y * sy;
    ctx.fillStyle = p.discovered ? p.colors[0] : 'rgba(150, 170, 200, 0.28)';
    ctx.beginPath();
    ctx.arc(px, py, p.discovered ? 4 : 2.5, 0, Math.PI * 2);
    ctx.fill();
    if (p.discovered) {
      ctx.strokeStyle = 'rgba(255,255,255,0.25)';
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }
  }

  for (const s of sites) {
    const px = x + s.x * sx;
    const py = y + s.y * sy;
    ctx.fillStyle = s.discovered ? 'rgba(255, 211, 106, 0.7)' : 'rgba(255, 211, 106, 0.22)';
    ctx.fillRect(px - 1.5, py - 1.5, 3, 3);
  }

  const shx = x + ship.x * sx;
  const shy = y + ship.y * sy;
  ctx.strokeStyle = 'rgba(125, 211, 255, 0.25)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(shx, shy, 7, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(shx, shy, 2.8, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#7dd3ff';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(shx, shy);
  ctx.lineTo(shx + Math.cos(ship.angle) * 8, shy + Math.sin(ship.angle) * 8);
  ctx.stroke();

  const vx = x + camera.x * sx;
  const vy = y + camera.y * sy;
  const vw = VIEW.width * sx;
  const vh = VIEW.height * sy;
  ctx.strokeStyle = 'rgba(125, 211, 255, 0.6)';
  ctx.lineWidth = 1;
  ctx.strokeRect(vx, vy, vw, vh);
  ctx.restore();

  ctx.fillStyle = PALETTE.muted;
  ctx.font = `11px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'bottom';
  ctx.fillText('SECTOR MAP', x + 10, y + h - 8);
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(160, 190, 220, 0.6)';
  ctx.fillText('dim: unknown  bright: charted', x + w - 10, y + h - 8);
}

function drawPanel(ctx, x, y, w, h) {
  ctx.save();
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1;
  ctx.stroke();
  const sheen = ctx.createLinearGradient(x, y, x, y + h);
  sheen.addColorStop(0, 'rgba(255,255,255,0.06)');
  sheen.addColorStop(0.4, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function withAlpha(color, a) {
  if (color.startsWith('rgba')) return color.replace(/rgba\(([^)]+),\s*[\d.]+\)/, (_m, inner) => `rgba(${inner}, ${a})`);
  if (color.startsWith('#')) {
    const h = color.replace('#', '');
    const full = h.length === 3 ? h.split('').map(ch => ch + ch).join('') : h;
    const n = parseInt(full, 16);
    const r = (n >> 16) & 255;
    const g = (n >> 8) & 255;
    const b = n & 255;
    return `rgba(${r}, ${g}, ${b}, ${a})`;
  }
  return color;
}

function truncate(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let t = text;
  while (t.length > 3 && ctx.measureText(t + '...').width > maxWidth) t = t.slice(0, -1);
  return t + '...';
}
