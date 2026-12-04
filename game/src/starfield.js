import { WORLD, VIEW } from './config.js';
import { randRange, pick } from './random.js';

export function createStarfield(random) {
  const stars = [];
  for (let i = 0; i < 280; i++) {
    const seed = random();
    stars.push({
      x: random() * WORLD.width,
      y: random() * WORLD.height,
      r: randRange(random, 0.4, 2.3),
      a: randRange(random, 0.25, 0.95),
      seed,
      tw: 0.45 + seed * 1.9,
      phase: seed * Math.PI * 2,
      parallax: randRange(random, 0.18, 0.85),
      hue: random() < 0.12 ? pick(random, ['#ffd7a8', '#a8d8ff', '#d4b8ff', '#b8ffd8', '#ffb8c8']) : null,
    });
  }

  const dust = [];
  for (let i = 0; i < 90; i++) {
    dust.push({
      x: random() * WORLD.width,
      y: random() * WORLD.height,
      r: randRange(random, 1.2, 3.0),
      a: randRange(random, 0.04, 0.12),
      parallax: randRange(random, 0.1, 0.35),
    });
  }

  const nebulaColors = [
    ['rgba(92, 45, 165, 0.20)', 'rgba(40, 10, 90, 0)'],
    ['rgba(25, 120, 180, 0.16)', 'rgba(10, 30, 80, 0)'],
    ['rgba(190, 70, 120, 0.14)', 'rgba(60, 10, 40, 0)'],
    ['rgba(40, 170, 150, 0.11)', 'rgba(10, 50, 50, 0)'],
    ['rgba(255, 140, 80, 0.08)', 'rgba(80, 30, 10, 0)'],
  ];
  const nebulas = [];
  for (let i = 0; i < 8; i++) {
    const c = nebulaColors[i % nebulaColors.length];
    nebulas.push({
      x: randRange(random, 0, WORLD.width),
      y: randRange(random, 0, WORLD.height),
      r: randRange(random, 320, 820),
      inner: c[0],
      outer: c[1],
      parallax: randRange(random, 0.04, 0.18),
      sx: randRange(random, 0.7, 1.5),
      sy: randRange(random, 0.45, 1.1),
    });
  }

  return { stars, dust, nebulas };
}

export function drawStarfield(ctx, field, camera, time) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  g.addColorStop(0, '#050713');
  g.addColorStop(0.45, '#0a1430');
  g.addColorStop(1, '#04060d');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // distant glow bloom
  const bloom = ctx.createRadialGradient(VIEW.width * 0.72, VIEW.height * 0.28, 20, VIEW.width * 0.72, VIEW.height * 0.28, 420);
  bloom.addColorStop(0, 'rgba(80, 130, 255, 0.10)');
  bloom.addColorStop(1, 'rgba(80, 130, 255, 0)');
  ctx.fillStyle = bloom;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  for (const n of field.nebulas) {
    const p = parallaxPos(n.x, n.y, camera, n.parallax);
    drawNebula(ctx, p.x, p.y, n);
  }

  for (const d of field.dust) {
    const p = parallaxPos(d.x, d.y, camera, d.parallax);
    if (!onScreen(p.x, p.y, 20)) continue;
    ctx.fillStyle = `rgba(180, 210, 255, ${d.a})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, d.r, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const s of field.stars) {
    const p = parallaxPos(s.x, s.y, camera, s.parallax);
    if (!onScreen(p.x, p.y, 10)) continue;
    const twinkle = 0.74 + 0.26 * Math.sin(time * s.tw + s.phase);
    const a = s.a * twinkle;
    ctx.globalAlpha = a;
    ctx.fillStyle = s.hue || '#eef6ff';
    ctx.beginPath();
    ctx.arc(p.x, p.y, s.r, 0, Math.PI * 2);
    ctx.fill();

    if (s.r > 1.7) {
      ctx.strokeStyle = s.hue || '#eef6ff';
      ctx.lineWidth = 0.5;
      ctx.globalAlpha = a * 0.35 * (0.85 + 0.15 * twinkle);
      ctx.beginPath();
      ctx.moveTo(p.x - s.r * 2.2, p.y);
      ctx.lineTo(p.x + s.r * 2.2, p.y);
      ctx.moveTo(p.x, p.y - s.r * 2.2);
      ctx.lineTo(p.x, p.y + s.r * 2.2);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
}

function drawNebula(ctx, x, y, n) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(n.sx, n.sy);
  const grad = ctx.createRadialGradient(0, 0, n.r * 0.05, 0, 0, n.r);
  grad.addColorStop(0, n.inner);
  grad.addColorStop(1, n.outer);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, n.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function parallaxPos(worldX, worldY, camera, parallax) {
  const cx = camera.x + VIEW.width / 2;
  const cy = camera.y + VIEW.height / 2;
  const ox = (worldX - cx) * parallax;
  const oy = (worldY - cy) * parallax;
  return {
    x: VIEW.width / 2 + ox - (camera.x * (parallax - 0.15)),
    y: VIEW.height / 2 + oy - (camera.y * (parallax - 0.15)),
  };
}

function onScreen(x, y, margin) {
  return x >= -margin && x <= VIEW.width + margin && y >= -margin && y <= VIEW.height + margin;
}
