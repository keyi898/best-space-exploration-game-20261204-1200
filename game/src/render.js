// render.js — draws the Reach: nebulae, planets, wrecks, the ship and its wake.
// One job: turn world + ship state into a frame a player can read at a glance.

export function drawWorld(ctx, view, world, ship, time) {
  const { camX, camY, w, h } = view;
  ctx.fillStyle = "#050914";
  ctx.fillRect(0, 0, w, h);
  // Nebulae (soft coloured clouds so space reads as places, not emptiness).
  for (const n of world.nebulae) {
    const sx = n.x - camX, sy = n.y - camY;
    if (sx < -n.r || sy < -n.r || sx > w + n.r || sy > h + n.r) continue;
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, n.r);
    g.addColorStop(0, "hsla(" + n.hue + ",70%,55%," + n.a + ")");
    g.addColorStop(1, "hsla(" + n.hue + ",70%,55%,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(sx, sy, n.r, 0, Math.PI * 2); ctx.fill();
  }
  // Stars with a gentle twinkle.
  for (const s of world.stars) {
    const sx = s.x - camX, sy = s.y - camY;
    if (sx < -4 || sy < -4 || sx > w + 4 || sy > h + 4) continue;
    const tw = 0.65 + 0.35 * Math.sin(time * 2 + s.tw);
    ctx.globalAlpha = tw;
    ctx.fillStyle = s.warm ? "#ffe9c4" : "#dfe9ff";
    ctx.beginPath(); ctx.arc(sx, sy, s.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  drawHome(ctx, world.home, camX, camY, time);
  for (const site of world.sites) drawSite(ctx, site, camX, camY, time);
  // Scan pulse ring.
  if (ship.scanPulse > 0) {
    const sx = ship.x - camX, sy = ship.y - camY;
    const r = (1 - ship.scanPulse) * 420;
    ctx.strokeStyle = "rgba(110,220,255," + (ship.scanPulse * 0.7) + ")";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.stroke();
  }
  drawShipTrail(ctx, ship, camX, camY);
  drawShip(ctx, ship, camX, camY, time);
  drawOffscreenMarkers(ctx, view, world, ship);
}

// Edge arrows pointing at scanned, unlogged sites just off-frame, so the
// captain always sees where the next discovery waits.
function drawOffscreenMarkers(ctx, view, world, ship) {
  const { camX, camY, w, h } = view;
  ctx.save();
  ctx.font = "bold 10px system-ui, sans-serif"; ctx.textAlign = "center";
  for (const s of world.sites) {
    if (s.found || !s.scanned) continue;
    const x = s.x - camX, y = s.y - camY;
    if (x >= -20 && x <= w + 20 && y >= -20 && y <= h + 20) continue;
    const cx = w / 2, cy = h / 2;
    const ang = Math.atan2(y - cy, x - cx);
    const ex = cx + Math.cos(ang) * (w / 2 - 34);
    const ey = cy + Math.sin(ang) * (h / 2 - 30);
    ctx.fillStyle = "#ffd166";
    ctx.beginPath(); ctx.arc(ex, ey, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#1a1405";
    ctx.fillText("+" + s.data, ex, ey + 3);
  }
  ctx.restore();
}

function drawHome(ctx, home, camX, camY, time) {
  const x = home.x - camX, y = home.y - camY;
  ctx.save();
  ctx.strokeStyle = "#7ee2a8"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, 34, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = "rgba(126,226,168,0.4)";
  ctx.beginPath(); ctx.arc(x, y, 48 + Math.sin(time * 2) * 3, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = "#7ee2a8";
  ctx.fillRect(x - 3, y - 3, 6, 6);
  ctx.font = "11px system-ui, sans-serif"; ctx.textAlign = "center";
  ctx.fillText("MERIDIAN ANCHORAGE (HOME)", x, y - 56);
  ctx.restore();
}

function drawSite(ctx, site, camX, camY, time) {
  const x = site.x - camX, y = site.y - camY;
  const found = site.found;
  ctx.save();
  if (site.kind === "planet") {
    const g = ctx.createRadialGradient(x - site.radius * 0.35, y - site.radius * 0.35, site.radius * 0.1, x, y, site.radius);
    g.addColorStop(0, "hsl(" + site.hue + ",65%,68%)");
    g.addColorStop(0.6, "hsl(" + site.hue + ",60%,42%)");
    g.addColorStop(1, "hsl(" + site.hue + ",55%,22%)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, site.radius, 0, Math.PI * 2); ctx.fill();
    // Surface bands so each planet reads as a place.
    ctx.globalAlpha = 0.22; ctx.fillStyle = "#ffffff";
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.ellipse(x, y + i * site.radius * 0.38, site.radius * 0.92, site.radius * 0.13, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (site.ring) {
      ctx.strokeStyle = "hsla(" + site.hue + ",50%,75%,0.55)"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.ellipse(x, y, site.radius * 1.55, site.radius * 0.42, -0.35, 0, Math.PI * 2); ctx.stroke();
    }
    for (let m = 0; m < site.moons; m++) {
      const a = time * 0.25 + m * 2.2;
      const mx = x + Math.cos(a) * (site.radius + 26), my = y + Math.sin(a) * (site.radius + 26) * 0.6;
      ctx.fillStyle = "#cfd6e4"; ctx.beginPath(); ctx.arc(mx, my, 5, 0, Math.PI * 2); ctx.fill();
    }
  } else if (site.kind === "hazard") {
    ctx.fillStyle = "rgba(255,90,60,0.14)";
    ctx.beginPath(); ctx.arc(x, y, site.radius, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(255,120,80,0.5)"; ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.arc(x, y, site.radius, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  } else if (site.kind === "anomaly") {
    ctx.strokeStyle = "#c792ff"; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.arc(x, y, 10 + i * 9 + Math.sin(time * 3 + i) * 2, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = "#e6ccff"; ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
  } else {
    const colors = { cache: "#ffd166", derelict: "#9fb4cc", ruin: "#6fe3c1", beacon: "#6fd3ff" };
    ctx.fillStyle = colors[site.kind] || "#ffffff";
    ctx.strokeStyle = colors[site.kind] || "#ffffff"; ctx.lineWidth = 2;
    if (site.kind === "cache") { ctx.fillRect(x - 9, y - 9, 18, 18); ctx.strokeRect(x - 14, y - 14, 28, 28); }
    else if (site.kind === "derelict") { ctx.save(); ctx.translate(x, y); ctx.rotate(0.6); ctx.fillRect(-18, -6, 36, 12); ctx.fillRect(-6, -12, 12, 24); ctx.restore(); }
    else if (site.kind === "ruin") { ctx.beginPath(); ctx.moveTo(x, y - 16); ctx.lineTo(x + 14, y + 12); ctx.lineTo(x - 14, y + 12); ctx.closePath(); ctx.fill(); }
    else { ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(x, y, 15 + Math.sin(time * 3) * 2, 0, Math.PI * 2); ctx.stroke(); }
  }
  // Label + value tag: worth reaching, readable at a glance.
  ctx.font = "bold 12px system-ui, sans-serif"; ctx.textAlign = "center";
  ctx.fillStyle = found ? "#8fa3bf" : "#f2f6ff";
  const tag = found ? site.name + "  [LOGGED]" : site.name + "  +" + site.data + " DATA";
  ctx.fillText(tag, x, y - site.radius - 14);
  if (!found && site.scanned) {
    ctx.font = "10px system-ui, sans-serif"; ctx.fillStyle = "#9fd8ff";
    ctx.fillText("SCANNED — fly close + press F to log", x, y + site.radius + 18);
  }
  ctx.restore();
}

function drawShipTrail(ctx, ship, camX, camY) {
  if (ship.trail.length < 2) return;
  ctx.save();
  ctx.strokeStyle = "rgba(120,200,255,0.35)"; ctx.lineWidth = 2;
  ctx.beginPath();
  ship.trail.forEach((p, i) => {
    const x = p.x - camX, y = p.y - camY;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  });
  ctx.stroke();
  ctx.restore();
}

function drawShip(ctx, ship, camX, camY, time) {
  const x = ship.x - camX, y = ship.y - camY;
  ctx.save();
  ctx.translate(x, y); ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const flick = 14 + Math.sin(time * 40) * 4;
    const g = ctx.createLinearGradient(-14, 0, -14 - flick, 0);
    g.addColorStop(0, "rgba(255,200,90,0.95)"); g.addColorStop(1, "rgba(255,90,40,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(-13, -5); ctx.lineTo(-13 - flick, 0); ctx.lineTo(-13, 5); ctx.closePath(); ctx.fill();
  }
  // Recognizable survey-ship silhouette: dart hull, twin pods, sensor spine.
  ctx.fillStyle = "#e8eef7";
  ctx.beginPath(); ctx.moveTo(20, 0); ctx.lineTo(-12, -10); ctx.lineTo(-6, 0); ctx.lineTo(-12, 10); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#5aa2ff";
  ctx.fillRect(-10, -14, 12, 5); ctx.fillRect(-10, 9, 12, 5);
  ctx.fillStyle = "#ffb84d";
  ctx.beginPath(); ctx.arc(6, 0, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // Nameplate so the ship is unmistakable in screenshots.
  ctx.save();
  ctx.font = "bold 11px system-ui, sans-serif"; ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  ctx.fillText("SV MERIDIAN", x, y - 26);
  ctx.restore();
}

export function drawMinimap(canvas, world, ship) {
  const ctx = canvas.getContext("2d");
  const w = canvas.width, h = canvas.height;
  ctx.fillStyle = "#0a1224"; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#2a3d63"; ctx.strokeRect(0.5, 0.5, w - 1, h - 1);
  const sx = (v) => (v / world.w) * w, sy = (v) => (v / world.h) * h;
  ctx.fillStyle = "#7ee2a8";
  ctx.fillRect(sx(world.home.x) - 3, sy(world.home.y) - 3, 6, 6);
  for (const s of world.sites) {
    ctx.fillStyle = s.found ? "#5b6b85" : (s.scanned ? "#ffd166" : "#c792ff");
    ctx.beginPath(); ctx.arc(sx(s.x), sy(s.y), s.found ? 2.4 : 3.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(sx(ship.x), sy(ship.y), 4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#5aa2ff";
  ctx.beginPath(); ctx.arc(sx(ship.x), sy(ship.y), 7, 0, Math.PI * 2); ctx.stroke();
}
