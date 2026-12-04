import { SHIP, WORLD } from './config.js';

export function createShip(x, y) {
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    radius: SHIP.radius,
    fuel: SHIP.fuelMax,
    boosting: false,
    trail: [],
  };
}

export function updateShip(ship, input, dt) {
  let ax = input.moveX();
  let ay = input.moveY();
  if (ax !== 0 || ay !== 0) {
    const len = Math.hypot(ax, ay);
    ax /= len;
    ay /= len;
  }

  const wantsBoost = input.boost() && ship.fuel > 0.5 && (ax !== 0 || ay !== 0);
  ship.boosting = wantsBoost;
  const accel = wantsBoost ? SHIP.boostAccel : SHIP.accel;
  const maxSpeed = wantsBoost ? SHIP.boostMaxSpeed : SHIP.maxSpeed;

  if (ax !== 0 || ay !== 0) {
    ship.vx += ax * accel * dt;
    ship.vy += ay * accel * dt;
    ship.angle = approachAngle(ship.angle, Math.atan2(ay, ax), 10 * dt);
  } else {
    const m = input.mouseWorld;
    if (m && m.active) {
      const dx = m.x - ship.x;
      const dy = m.y - ship.y;
      if (dx * dx + dy * dy > 100) {
        ship.angle = approachAngle(ship.angle, Math.atan2(dy, dx), 4 * dt);
      }
    }
  }

  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > maxSpeed) {
    const s = maxSpeed / speed;
    ship.vx *= s;
    ship.vy *= s;
  }

  const friction = (ax === 0 && ay === 0) ? SHIP.brakeFriction : SHIP.friction;
  const drag = Math.pow(friction, dt * 60);
  ship.vx *= drag;
  ship.vy *= drag;
  if (Math.abs(ship.vx) < 0.01) ship.vx = 0;
  if (Math.abs(ship.vy) < 0.01) ship.vy = 0;

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  const pad = ship.radius + 10;
  if (ship.x < pad) { ship.x = pad; ship.vx *= -0.4; }
  if (ship.y < pad) { ship.y = pad; ship.vy *= -0.4; }
  if (ship.x > WORLD.width - pad) { ship.x = WORLD.width - pad; ship.vx *= -0.4; }
  if (ship.y > WORLD.height - pad) { ship.y = WORLD.height - pad; ship.vy *= -0.4; }

  if (wantsBoost) {
    ship.fuel = Math.max(0, ship.fuel - SHIP.boostDrain * dt);
  } else {
    ship.fuel = Math.min(SHIP.fuelMax, ship.fuel + SHIP.fuelRecover * dt);
  }

  const speedNow = Math.hypot(ship.vx, ship.vy);
  if (speedNow > 20) {
    ship.trail.push({ x: ship.x, y: ship.y, a: Math.min(1, speedNow / maxSpeed), age: 0 });
    if (ship.trail.length > 28) ship.trail.shift();
  }
  for (const t of ship.trail) t.age += dt;
  while (ship.trail.length > 0 && ship.trail[0].age > 0.5) ship.trail.shift();
}

function approachAngle(current, target, maxDelta) {
  let diff = normalizeAngle(target - current);
  if (diff > maxDelta) diff = maxDelta;
  if (diff < -maxDelta) diff = -maxDelta;
  return current + diff;
}

function normalizeAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function drawShip(ctx, ship) {
  for (let i = 0; i < ship.trail.length; i++) {
    const t = ship.trail[i];
    const p = i / ship.trail.length;
    const alpha = p * 0.25 * t.a * (1 - t.age / 0.6);
    if (alpha <= 0) continue;
    ctx.fillStyle = `rgba(120, 210, 255, ${alpha})`;
    ctx.beginPath();
    ctx.arc(t.x, t.y, 2.5 + p * 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);

  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 34);
  glow.addColorStop(0, 'rgba(120, 220, 255, 0.35)');
  glow.addColorStop(1, 'rgba(120, 220, 255, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, Math.PI * 2);
  ctx.fill();

  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > 15) {
    const flicker = 0.8 + Math.random() * 0.4;
    const len = (ship.boosting ? 28 : 16) * flicker * Math.min(1, speed / 200 + 0.3);
    const w = ship.boosting ? 7 : 5;
    const grad = ctx.createLinearGradient(-14, 0, -14 - len, 0);
    grad.addColorStop(0, 'rgba(255, 220, 150, 0.95)');
    grad.addColorStop(0.4, 'rgba(255, 150, 80, 0.75)');
    grad.addColorStop(1, 'rgba(255, 100, 50, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-12, -w);
    ctx.quadraticCurveTo(-14 - len, 0, -12, w);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = '#4a6f96';
  ctx.beginPath();
  ctx.moveTo(-6, -12); ctx.lineTo(-14, -20); ctx.lineTo(-2, -6); ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-6, 12); ctx.lineTo(-14, 20); ctx.lineTo(-2, 6); ctx.closePath(); ctx.fill();

  const bodyGrad = ctx.createLinearGradient(-14, -10, 18, 10);
  bodyGrad.addColorStop(0, '#7f96b2');
  bodyGrad.addColorStop(0.5, '#eaf6ff');
  bodyGrad.addColorStop(1, '#9fb6cf');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-10, -10);
  ctx.lineTo(-14, -5);
  ctx.lineTo(-14, 5);
  ctx.lineTo(-10, 10);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(180, 230, 255, 0.75)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  const cockpit = ctx.createRadialGradient(3, -2, 1, 4, 0, 7);
  cockpit.addColorStop(0, '#d8fbff');
  cockpit.addColorStop(1, '#2f86c8');
  ctx.fillStyle = cockpit;
  ctx.beginPath();
  ctx.ellipse(4, 0, 6, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(200, 245, 255, 0.7)';
  ctx.lineWidth = 0.8;
  ctx.stroke();

  ctx.restore();
}
