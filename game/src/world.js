// world.js — builds the Shattered Reach: stars, planets, wrecks and anomalies.
// One job: generate the chart (seeded) and describe every site worth reaching.
// Discoveries change the next move: fuel caches refill the tanks, beacons reveal
// distant sites, hazards bite, and lore shards together unlock the deep chart.

import { makeRng } from "./rng.js";

export const WORLD_W = 4200;
export const WORLD_H = 3000;
export const HOME = { x: 380, y: 1500, name: "Meridian Anchorage" };

const PLANET_NAMES = [
  "Vesskar", "Ondine", "Thale", "Brinemere", "Kettra", "Solace",
  "Irridan", "Pell", "Vantaris", "Mirelle", "Cinderfall", "Ysolde",
];
const PLANET_HUES = [18, 38, 95, 150, 195, 225, 265, 305, 335, 55, 120, 210];

const SITE_TEMPLATES = [
  { kind: "planet", label: "Planet" },
  { kind: "planet", label: "Planet" },
  { kind: "planet", label: "Planet" },
  { kind: "derelict", label: "Derelict" },
  { kind: "cache", label: "Fuel cache" },
  { kind: "anomaly", label: "Anomaly" },
  { kind: "ruin", label: "Ruins" },
  { kind: "beacon", label: "Survey beacon" },
  { kind: "hazard", label: "Radiation shoal" },
  { kind: "planet", label: "Planet" },
  { kind: "cache", label: "Fuel cache" },
  { kind: "derelict", label: "Derelict" },
  { kind: "anomaly", label: "Anomaly" },
  { kind: "ruin", label: "Ruins" },
  { kind: "hazard", label: "Radiation shoal" },
  { kind: "planet", label: "Planet" },
  { kind: "beacon", label: "Survey beacon" },
  { kind: "anomaly", label: "Anomaly" },
];

export function buildWorld(seed) {
  const rng = makeRng(seed);
  const stars = [];
  for (let i = 0; i < 900; i++) {
    stars.push({
      x: rng.range(0, WORLD_W),
      y: rng.range(0, WORLD_H),
      r: rng.range(0.6, 2.2),
      tw: rng.range(0, Math.PI * 2),
      warm: rng.chance(0.35),
    });
  }
  const nebulae = [];
  for (let i = 0; i < 14; i++) {
    nebulae.push({
      x: rng.range(200, WORLD_W - 200),
      y: rng.range(200, WORLD_H - 200),
      r: rng.range(260, 620),
      hue: rng.pick([210, 260, 300, 175, 25]),
      a: rng.range(0.05, 0.12),
    });
  }
  const sites = [];
  let planetIdx = 0;
  const placed = [{ x: HOME.x, y: HOME.y }];
  for (let i = 0; i < SITE_TEMPLATES.length; i++) {
    const tpl = SITE_TEMPLATES[i];
    let x = 0, y = 0, ok = false;
    for (let tries = 0; tries < 80 && !ok; tries++) {
      // Later sites sit deeper in the Reach: going further pays more.
      const depth = i / SITE_TEMPLATES.length;
      x = rng.range(480 + depth * 1400, WORLD_W - 260);
      y = rng.range(260, WORLD_H - 260);
      ok = placed.every((p) => Math.hypot(p.x - x, p.y - y) > 360);
    }
    placed.push({ x, y });
    const distHome = Math.hypot(x - HOME.x, y - HOME.y);
    const depthBonus = Math.round(distHome / 90);
    let site;
    if (tpl.kind === "planet") {
      const name = PLANET_NAMES[planetIdx % PLANET_NAMES.length];
      site = {
        id: "site-" + i, kind: "planet", name: name, x, y,
        radius: rng.range(56, 92), hue: PLANET_HUES[planetIdx % PLANET_HUES.length],
        ring: rng.chance(0.4), moons: rng.intRange(0, 2),
        data: 60 + depthBonus, fuel: 0, hull: 0,
        blurb: "Uncharted world. Orbital scan will log its survey value.",
        found: false, scanned: false,
      };
      planetIdx++;
    } else if (tpl.kind === "cache") {
      site = {
        id: "site-" + i, kind: "cache", name: "Fuel Cache " + (i + 1), x, y,
        radius: 22, hue: 42, data: 10, fuel: 48, hull: 0,
        blurb: "Abandoned tender pods. Dock to siphon reaction mass.",
        found: false, scanned: false,
      };
    } else if (tpl.kind === "derelict") {
      site = {
        id: "site-" + i, kind: "derelict", name: "Derelict Hulk " + (i + 1), x, y,
        radius: 30, hue: 200, data: 45 + depthBonus, fuel: 8, hull: 0,
        blurb: "Silent hull, intact logs. Boarding yields rich survey data.",
        found: false, scanned: false,
      };
    } else if (tpl.kind === "anomaly") {
      site = {
        id: "site-" + i, kind: "anomaly", name: "Anomaly " + (i + 1), x, y,
        radius: 34, hue: 280, data: 90 + depthBonus, fuel: 0, hull: -6,
        blurb: "It answers scans a half-second early. Valuable. Unkind to hulls.",
        found: false, scanned: false,
      };
    } else if (tpl.kind === "ruin") {
      site = {
        id: "site-" + i, kind: "ruin", name: "Lore Ruin " + (i + 1), x, y,
        radius: 28, hue: 160, data: 55 + depthBonus, fuel: 0, hull: 0,
        blurb: "Carved star-charts. Three ruins together complete the deep chart.",
        found: false, scanned: false,
      };
    } else if (tpl.kind === "beacon") {
      site = {
        id: "site-" + i, kind: "beacon", name: "Survey Beacon " + (i + 1), x, y,
        radius: 20, hue: 190, data: 25, fuel: 0, hull: 0,
        blurb: "Wake it and it pings every unvisited site in the Reach.",
        found: false, scanned: false,
      };
    } else {
      site = {
        id: "site-" + i, kind: "hazard", name: "Radiation Shoal " + (i + 1), x, y,
        radius: 90, hue: 0, data: 30 + depthBonus, fuel: 0, hull: -10,
        blurb: "Glowing shallows. Rich spectra, rough on plating. Skim, don't linger.",
        found: false, scanned: false,
      };
    }
    sites.push(site);
  }
  return { stars, nebulae, sites, home: HOME, w: WORLD_W, h: WORLD_H };
}

export function nearestSite(sites, x, y, onlyUnfound) {
  let best = null, bestD = Infinity;
  for (const s of sites) {
    if (onlyUnfound && s.found) continue;
    const d = Math.hypot(s.x - x, s.y - y);
    if (d < bestD) { bestD = d; best = s; }
  }
  return { site: best, dist: bestD };
}
