// hud.js — the ship's instruments: fuel, clock, data, hull and the discovery log.
// One job: keep every number and log line the captain needs readable at a glance.

export function createHud(els) {
  function bar(el, pct, warn) {
    el.style.width = Math.max(0, Math.min(100, pct)) + "%";
    el.className = "fill" + (warn ? " warn" : "");
  }
  function update(state) {
    const ship = state.ship;
    els.fuelNum.textContent = Math.round(ship.fuel);
    bar(els.fuelBar, ship.fuel, ship.fuel < 25);
    els.hullNum.textContent = Math.round(ship.hull);
    bar(els.hullBar, ship.hull, ship.hull < 30);
    els.dataNum.textContent = ship.data;
    els.sampleNum.textContent = ship.samples;
    els.timeNum.textContent = formatClock(state.timeLeft);
    els.posNum.textContent = Math.round(ship.x) + ", " + Math.round(ship.y);
    els.speedNum.textContent = Math.round(state.speed);
    els.foundNum.textContent = state.foundCount + " / " + state.totalSites;
    if (state.nearest && state.nearest.site) {
      els.nearestNum.textContent = state.nearest.site.name + " · " + Math.round(state.nearest.dist) + "u";
    } else {
      els.nearestNum.textContent = "—";
    }
    els.objective.textContent = state.objective;
  }
  function log(text, kind) {
    const li = document.createElement("li");
    li.className = "log-" + (kind || "info");
    li.textContent = text;
    els.log.prepend(li);
    while (els.log.children.length > 6) els.log.removeChild(els.log.lastChild);
  }
  function banner(text) {
    els.banner.textContent = text;
    els.banner.classList.add("show");
  }
  function hideBanner() { els.banner.classList.remove("show"); }
  return { update, log, banner, hideBanner };
}

export function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(s / 60), r = s % 60;
  return m + ":" + String(r).padStart(2, "0");
}
