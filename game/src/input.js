// input.js — keyboard and mouse, translated into one flight intent per frame.
// One job: read WASD/arrows, mouse aim and clicks; never touches game state.

export function createInput(canvas) {
  const keys = {};
  const state = {
    keys, mouseX: 0, mouseY: 0, mouseDown: false,
    scanQueued: false, dockQueued: false, pauseQueued: false,
  };
  window.addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();
    keys[k] = true;
    if (k === " " || k === "e") state.scanQueued = true;
    if (k === "f" || k === "enter") state.dockQueued = true;
    if (k === "p" || k === "escape") state.pauseQueued = true;
    if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) e.preventDefault();
  });
  window.addEventListener("keyup", (e) => { keys[e.key.toLowerCase()] = false; });
  canvas.addEventListener("mousemove", (e) => {
    const r = canvas.getBoundingClientRect();
    state.mouseX = (e.clientX - r.left) * (canvas.width / r.width);
    state.mouseY = (e.clientY - r.top) * (canvas.height / r.height);
  });
  canvas.addEventListener("mousedown", (e) => {
    state.mouseDown = true;
    if (e.button === 0) state.scanQueued = true;
  });
  window.addEventListener("mouseup", () => { state.mouseDown = false; });
  return state;
}

export function readFlightIntent(input, shipScreenX, shipScreenY) {
  const k = input.keys;
  let turn = 0;
  if (k["a"] || k["arrowleft"]) turn -= 1;
  if (k["d"] || k["arrowright"]) turn += 1;
  const thrust = !!(k["w"] || k["arrowup"] || input.mouseDown);
  const brake = !!(k["s"] || k["arrowdown"]);
  let aimAngle = null;
  if (input.mouseDown) {
    aimAngle = Math.atan2(input.mouseY - shipScreenY, input.mouseX - shipScreenX);
  }
  return { turn, thrust, brake, aimAngle };
}
