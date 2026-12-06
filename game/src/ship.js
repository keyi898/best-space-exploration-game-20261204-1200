// ship.js — the survey ship Meridian: thrust, drift and the fuel/time budget.
// One job: move the ship with Newtonian drift so every route is a decision,
// and account for what flying costs.

export function createShip(home) {
  return {
    x: home.x, y: home.y, vx: 0, vy: 0, angle: 0,
    fuel: 100, hull: 100, data: 0, samples: 0,
    thrusting: false, braking: false, scanCooldown: 0, scanPulse: 0,
    docked: null, trail: [],
  };
}

export function stepShip(ship, input, dt) {
  const TURN = 2.6;
  const THRUST = 150;
  const MAXV = 340;
  if (input.turn !== 0) ship.angle += input.turn * TURN * dt;
  if (input.aimAngle !== null && input.aimAngle !== undefined) {
    let diff = input.aimAngle - ship.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    ship.angle += Math.max(-TURN * dt, Math.min(TURN * dt, diff));
  }
  ship.thrusting = false;
  ship.braking = false;
  if (input.thrust && ship.fuel > 0) {
    ship.vx += Math.cos(ship.angle) * THRUST * dt;
    ship.vy += Math.sin(ship.angle) * THRUST * dt;
    ship.fuel = Math.max(0, ship.fuel - dt * 2.0);
    ship.thrusting = true;
  }
  if (input.brake && ship.fuel > 0) {
    const damp = Math.max(0, 1 - 2.4 * dt);
    ship.vx *= damp; ship.vy *= damp;
    ship.fuel = Math.max(0, ship.fuel - dt * 1.2);
    ship.braking = true;
  }
  // Gentle drag so the ship settles instead of drifting forever.
  const drag = Math.max(0, 1 - 0.22 * dt);
  ship.vx *= drag; ship.vy *= drag;
  const sp = Math.hypot(ship.vx, ship.vy);
  if (sp > MAXV) { ship.vx = ship.vx / sp * MAXV; ship.vy = ship.vy / sp * MAXV; }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.scanCooldown = Math.max(0, ship.scanCooldown - dt);
  ship.scanPulse = Math.max(0, ship.scanPulse - dt * 1.6);
  ship.trail.push({ x: ship.x, y: ship.y, t: 0 });
  if (ship.trail.length > 90) ship.trail.shift();
  for (const p of ship.trail) p.t += dt;
  return ship;
}

export function shipSpeed(ship) {
  return Math.hypot(ship.vx, ship.vy);
}

export function fuelCostToReach(ship, tx, ty) {
  const d = Math.hypot(tx - ship.x, ty - ship.y);
  return Math.round(d / 55);
}
