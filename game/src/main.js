// main.js — Vela Survey game loop: chart the Shattered Reach and come home.
// One job: wire world, ship, input, audio, render and HUD into a complete game
// with a start screen, pause/restart, win/lose, and a deterministic demo mode
// (?demo=1&shot=N) used to capture real screenshots of this same code.

import { buildWorld, nearestSite, WORLD_W, WORLD_H } from "./world.js";
import { createShip, stepShip, shipSpeed } from "./ship.js";
import { createInput, readFlightIntent } from "./input.js";
import { createAudio } from "./audio.js";
import { drawWorld, drawMinimap } from "./render.js";
import { createHud, formatClock } from "./hud.js";

const SEED = 20261204;
const MISSION_SECONDS = 360;
const DATA_GOAL = 420;
const SCAN_RADIUS = 520;
const DOCK_RADIUS = 120;

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const minimap = document.getElementById("minimap");
const els = {
  fuelNum: document.getElementById("fuel-num"), fuelBar: document.getElementById("fuel-bar"),
  hullNum: document.getElementById("hull-num"), hullBar: document.getElementById("hull-bar"),
  dataNum: document.getElementById("data-num"), sampleNum: document.getElementById("sample-num"),
  timeNum: document.getElementById("time-num"), posNum: document.getElementById("pos-num"),
  speedNum: document.getElementById("speed-num"), foundNum: document.getElementById("found-num"),
  nearestNum: document.getElementById("nearest-num"), objective: document.getElementById("objective"),
  log: document.getElementById("log"), banner: document.getElementById("banner"),
};
const hud = createHud(els);
const input = createInput(canvas);
const audio = createAudio();
const params = new URLSearchParams(location.search);
const demo = params.get("demo") === "1";
const shot = Number(params.get("shot") || "1");

let world, ship, state;

function newGame() {
  world = buildWorld(SEED);
  ship = createShip(world.home);
  state = {
    mode: "title", timeLeft: MISSION_SECONDS, elapsed: 0, time: 0,
    foundCount: 0, ruins: 0, deepChart: false, ended: false, won: false,
    objective: "Survey " + DATA_GOAL + " DATA, then return to Meridian Anchorage.",
    demoTarget: null, demoSteps: 0,
  };
  els.log.innerHTML = "";
  hud.log("SV Meridian cleared Meridian Anchorage. Chart the Shattered Reach.", "info");
  hud.log("Scan (Space / click) reveals sites. Fly close and press F to log them.", "info");
  hud.log("Watch fuel: caches refill you, and home is the only way the data counts.", "info");
  showOverlay("title");
}

function showOverlay(which) {
  for (const id of ["title", "pause", "end"]) {
    document.getElementById(id).style.display = id === which ? "flex" : "none";
  }
  if (!which) for (const id of ["title", "pause", "end"]) document.getElementById(id).style.display = "none";
}

function startMission() {
  state.mode = "play";
  showOverlay(null);
  audio.unlock();
  hud.banner("MISSION START — " + formatClock(state.timeLeft) + " ON THE CLOCK");
  setTimeout(() => hud.hideBanner(), 2200);
}

function doScan() {
  if (ship.scanCooldown > 0) return;
  ship.scanCooldown = 1.2;
  ship.scanPulse = 1;
  audio.scan();
  let hits = 0;
  for (const s of world.sites) {
    if (!s.found && Math.hypot(s.x - ship.x, s.y - ship.y) <= SCAN_RADIUS) {
      if (!s.scanned) { s.scanned = true; hits++; }
    }
  }
  hud.log(hits > 0 ? "Scan ping: " + hits + " new contact(s) charted nearby." : "Scan ping: no new contacts in range.", "scan");
}

function tryDock() {
  const { site, dist } = nearestSite(world.sites, ship.x, ship.y, true);
  if (!site || dist > DOCK_RADIUS + site.radius) {
    hud.log("No unlogged site in docking range. Scan, then fly close.", "warn");
    return;
  }
  logDiscovery(site);
}

function logDiscovery(site) {
  site.found = true;
  site.scanned = true;
  state.foundCount++;
  ship.data += site.data;
  ship.samples += 1;
  if (site.fuel) ship.fuel = Math.min(100, ship.fuel + site.fuel);
  if (site.hull) ship.hull = Math.max(0, ship.hull + site.hull);
  audio.discovery();
  if (site.fuel) audio.fuel();
  hud.log(site.name + " logged: +" + site.data + " DATA" +
    (site.fuel ? ", +" + site.fuel + " FUEL" : "") +
    (site.hull ? ", " + site.hull + " HULL" : "") + ". " + site.blurb, "find");
  hud.banner("DISCOVERY — " + site.name.toUpperCase() + "  +" + site.data + " DATA");
  setTimeout(() => hud.hideBanner(), 2400);
  if (site.kind === "beacon") {
    let n = 0;
    for (const s of world.sites) if (!s.found && !s.scanned) { s.scanned = true; n++; }
    hud.log("Beacon woke: " + n + " distant contacts now charted on your map.", "scan");
  }
  if (site.kind === "ruin") {
    state.ruins++;
    if (state.ruins >= 3 && !state.deepChart) {
      state.deepChart = true;
      ship.data += 150;
      hud.log("Three lore ruins aligned: DEEP CHART complete, +150 DATA bonus.", "find");
    }
  }
  updateObjective();
}

function updateObjective() {
  if (ship.data >= DATA_GOAL) {
    state.objective = "Goal met (" + ship.data + " DATA). Return to Meridian Anchorage to bank it!";
  } else {
    state.objective = "Survey " + DATA_GOAL + " DATA (" + ship.data + " so far), then return home. Deeper sites pay more.";
  }
}

function endGame(won, reason) {
  state.mode = "end"; state.ended = true; state.won = won;
  audio.setThrust(false);
  if (won) audio.win(); else audio.lose();
  const rank = ship.data >= 700 ? "Master Cartographer" : ship.data >= DATA_GOAL ? "Survey Captain" : ship.data >= 220 ? "Chart Runner" : "Drifter";
  document.getElementById("end-title").textContent = won ? "CHART BANKED — YOU MADE IT HOME" : "LOST IN THE REACH";
  document.getElementById("end-body").textContent =
    reason + " Final survey: " + ship.data + " DATA from " + state.foundCount + "/" + world.sites.length +
    " sites · Rank: " + rank + ". Press R or the button to fly again.";
  showOverlay("end");
}

function step(dt) {
  state.time += dt;
  if (state.mode !== "play") return;
  state.elapsed += dt;
  state.timeLeft -= dt;
  let intent;
  if (demo) intent = demoIntent(dt);
  else intent = readFlightIntent(input, canvas.width / 2, canvas.height / 2);
  stepShip(ship, intent, dt);
  audio.setThrust(ship.thrusting);
  ship.x = Math.max(30, Math.min(WORLD_W - 30, ship.x));
  ship.y = Math.max(30, Math.min(WORLD_H - 30, ship.y));
  if (input.scanQueued || (demo && state.demoSteps % 240 === 0)) { doScan(); input.scanQueued = false; }
  if (input.dockQueued) { tryDock(); input.dockQueued = false; }
  if (input.pauseQueued && !demo) { state.mode = "pause"; showOverlay("pause"); input.pauseQueued = false; }
  // Hazard fields bite while you linger inside them.
  for (const s of world.sites) {
    if (s.kind === "hazard" && Math.hypot(s.x - ship.x, s.y - ship.y) < s.radius) {
      ship.hull = Math.max(0, ship.hull - dt * 2.2);
    }
  }
  const homeDist = Math.hypot(world.home.x - ship.x, world.home.y - ship.y);
  if (homeDist < 60 && ship.data >= DATA_GOAL) return endGame(true, "You docked at Meridian Anchorage with the chart intact.");
  if (ship.fuel <= 0 && shipSpeed(ship) < 4) return endGame(false, "Tanks dry and drifting — the Reach keeps your chart.");
  if (ship.hull <= 0) return endGame(false, "Hull failure. The Meridian broke up among the shoals.");
  if (state.timeLeft <= 0) return endGame(false, "The survey window closed before you came home.");
}

// Demo autopilot: steers to the nearest unlogged site, scans, logs, then heads
// home. Deterministic with the fixed-step fast-forward in runDemo().
function demoIntent(dt) {
  state.demoSteps++;
  let target = state.demoTarget;
  // Low fuel: divert to the nearest unlogged cache, like a careful captain.
  if (ship.fuel < 38) {
    let best = null, bestD = Infinity;
    for (const s of world.sites) {
      if (s.kind !== "cache" || s.found) continue;
      const d = Math.hypot(s.x - ship.x, s.y - ship.y);
      if (d < bestD) { bestD = d; best = s; }
    }
    if (best) target = best;
  }
  if (!target || target.found) {
    const n = nearestSite(world.sites, ship.x, ship.y, true);
    target = n.site;
    if (shot === 4 && state.foundCount >= 6) target = null; // head home for the finale shot
    state.demoTarget = target;
  }
  const tx = target ? target.x : world.home.x;
  const ty = target ? target.y : world.home.y;
  const dist = Math.hypot(tx - ship.x, ty - ship.y);
  if (target && dist < DOCK_RADIUS + target.radius - 10) logDiscovery(target);
  const want = Math.atan2(ty - ship.y, tx - ship.x);
  // Coast when lined up and fast: saves fuel, shows off the drift.
  const headingErr = Math.abs(((want - ship.angle + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
  const coast = dist > 260 && shipSpeed(ship) > 190 && headingErr < 0.3;
  return { turn: 0, thrust: dist > 90 && !coast, brake: dist < 70, aimAngle: want };
}

function frame() {
  const camX = Math.max(0, Math.min(WORLD_W - canvas.width, ship.x - canvas.width / 2));
  const camY = Math.max(0, Math.min(WORLD_H - canvas.height, ship.y - canvas.height / 2));
  drawWorld(ctx, { camX, camY, w: canvas.width, h: canvas.height }, world, ship, state.time);
  drawMinimap(minimap, world, ship);
  hud.update({
    ship, timeLeft: state.timeLeft, speed: shipSpeed(ship),
    foundCount: state.foundCount, totalSites: world.sites.length,
    nearest: nearestSite(world.sites, ship.x, ship.y, true), objective: state.objective,
  });
}

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  step(dt);
  frame();
  requestAnimationFrame(loop);
}

document.getElementById("start-btn").addEventListener("click", startMission);
document.getElementById("resume-btn").addEventListener("click", () => { state.mode = "play"; showOverlay(null); });
document.getElementById("again-btn").addEventListener("click", () => { newGame(); startMission(); });
window.addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  if (k === "r" && state.mode === "end") { newGame(); startMission(); }
  if ((k === "enter" || k === " ") && state.mode === "title") startMission();
  if (k === "p" && state.mode === "pause") { state.mode = "play"; showOverlay(null); }
});

newGame();

if (demo) {
  // Fixed-step fast-forward so screenshots reproduce exactly, shot by shot.
  startMission();
  const targets = { 1: 650, 2: 1500, 3: 2400, 4: 3300 };
  const steps = targets[shot] || 1500;
  for (let i = 0; i < steps; i++) step(1 / 60);
  frame();
} else {
  requestAnimationFrame(loop);
}
