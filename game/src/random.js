// random.js — one small deterministic generator, used by the track, the
// terrain painter and the race setup so a seed always replays the same race.

export function makeSeededRandom(seed) {
  let state = (seed >>> 0) || 1;
  return function nextRandom() {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 4294967296;
  };
}

export function seededRange(random, min, max) {
  return min + random() * (max - min);
}

export function seededPick(random, list) {
  return list[Math.floor(random() * list.length)];
}

export function seededShuffle(random, list) {
  const copy = list.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

// A tiny value-noise helper for the terrain painter: smooth pseudo-random
// bumps without pulling in a noise library.
export function smoothNoise(random, gridSize) {
  const grid = [];
  for (let y = 0; y <= gridSize; y++) {
    grid.push([]);
    for (let x = 0; x <= gridSize; x++) grid[y].push(random());
  }
  return function noiseAt(u, v) {
    const gx = u * gridSize;
    const gy = v * gridSize;
    const x0 = Math.floor(gx);
    const y0 = Math.floor(gy);
    const x1 = Math.min(gridSize, x0 + 1);
    const y1 = Math.min(gridSize, y0 + 1);
    const fx = gx - x0;
    const fy = gy - y0;
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    const top = grid[y0][x0] * (1 - sx) + grid[y0][x1] * sx;
    const bottom = grid[y1][x0] * (1 - sx) + grid[y1][x1] * sx;
    return top * (1 - sy) + bottom * sy;
  };
}
