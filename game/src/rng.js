// rng.js — seeded pseudo-random numbers for reproducible world generation.
// One job: turn a seed into a deterministic stream so every run (and every
// screenshot) charts the same Shattered Reach.

export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  function nextFloat() {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 4294967296;
  }
  function range(min, max) {
    return min + nextFloat() * (max - min);
  }
  function intRange(min, max) {
    return Math.floor(range(min, max + 1));
  }
  function pick(list) {
    return list[Math.floor(nextFloat() * list.length)];
  }
  function chance(p) {
    return nextFloat() < p;
  }
  return { nextFloat, range, intRange, pick, chance };
}

export function hashString(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
