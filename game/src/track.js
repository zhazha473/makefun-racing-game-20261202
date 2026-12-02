// track.js — the Teras mountain circuit: one closed Catmull-Rom loop with
// 14 named corners, sampled densely so physics, rivals and the renderer all
// ask the same question ("where is the road here?") and get one answer.
//
// The loop climbs terraced slopes on the left, runs a fast top straight,
// drops through S-curves on the right and returns along the valley floor.
// Control points are world coordinates in a 2400 x 1600 world.

import { ROAD_HALF_WIDTH, ROAD_HALF_WIDTH_MAX, ROAD_HALF_WIDTH_MIN, WORLD_HEIGHT, WORLD_WIDTH } from './config.js';

export const TRACK_NAME = 'Teras Mountain Circuit';
export const TRACK_LENGTH_METRES = 2140;
export const CORNER_COUNT = 14;

// The 14 corners, in race order. `tightness` 0..1 drives the AI braking
// point and the suggested-gear hint; `hairpin` marks the two U-turns.
export const CORNERS = [
  { name: 'Tikungan Sawah 1', sample: 0.03, tightness: 0.35, hairpin: false },
  { name: 'Lembah Kiri', sample: 0.10, tightness: 0.45, hairpin: false },
  { name: 'Hairpin Bambu', sample: 0.17, tightness: 0.95, hairpin: true },
  { name: 'Tanjakan Teras 1', sample: 0.24, tightness: 0.55, hairpin: false },
  { name: 'Tanjakan Teras 2', sample: 0.31, tightness: 0.6, hairpin: false },
  { name: 'Puncak Air Terjun', sample: 0.38, tightness: 0.7, hairpin: false },
  { name: 'Tikungan Desa', sample: 0.45, tightness: 0.5, hairpin: false },
  { name: 'Jembatan Bambu', sample: 0.52, tightness: 0.4, hairpin: false },
  { name: 'S-Kanan 1', sample: 0.58, tightness: 0.65, hairpin: false },
  { name: 'S-Kiri 2', sample: 0.64, tightness: 0.65, hairpin: false },
  { name: 'Hairpin Kopi', sample: 0.71, tightness: 0.95, hairpin: true },
  { name: 'Turun Tebing', sample: 0.78, tightness: 0.75, hairpin: false },
  { name: 'Tikungan Sawah 2', sample: 0.86, tightness: 0.45, hairpin: false },
  { name: 'Lurus Finish', sample: 0.95, tightness: 0.2, hairpin: false },
];

const CONTROL_POINTS = [
  { x: 420, y: 1310 },
  { x: 900, y: 1390 },
  { x: 1480, y: 1420 },
  { x: 1980, y: 1340 },
  { x: 2140, y: 1150 },
  { x: 2030, y: 940 },
  { x: 2240, y: 800 },
  { x: 2130, y: 590 },
  { x: 1880, y: 470 },
  { x: 1480, y: 380 },
  { x: 1080, y: 330 },
  { x: 700, y: 420 },
  { x: 460, y: 610 },
  { x: 610, y: 810 },
  { x: 360, y: 950 },
  { x: 310, y: 1150 },
];

function catmullRomPoint(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return {
    x: 0.5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
    y: 0.5 * (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
  };
}

function buildTrackSamples() {
  const raw = [];
  const n = CONTROL_POINTS.length;
  const stepsPerSegment = 90;
  for (let i = 0; i < n; i++) {
    const p0 = CONTROL_POINTS[(i - 1 + n) % n];
    const p1 = CONTROL_POINTS[i];
    const p2 = CONTROL_POINTS[(i + 1) % n];
    const p3 = CONTROL_POINTS[(i + 2) % n];
    for (let s = 0; s < stepsPerSegment; s++) {
      raw.push(catmullRomPoint(p0, p1, p2, p3, s / stepsPerSegment));
    }
  }
  // Cumulative distance along the loop, plus a heading per sample.
  const samples = [];
  let total = 0;
  for (let i = 0; i < raw.length; i++) {
    const a = raw[i];
    const b = raw[(i + 1) % raw.length];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const seg = Math.hypot(dx, dy);
    samples.push({
      x: a.x,
      y: a.y,
      heading: Math.atan2(dy, dx),
      distance: total,
      halfWidth: ROAD_HALF_WIDTH,
    });
    total += seg;
  }
  // Smooth the road width: wide on the straights, narrow in the hairpins.
  for (let i = 0; i < samples.length; i++) {
    const ahead = samples[(i + 60) % samples.length];
    const behind = samples[(i - 60 + samples.length) % samples.length];
    let turn = Math.abs(angleDifference(ahead.heading, behind.heading));
    const narrow = Math.min(1, turn / 0.9);
    samples[i].halfWidth = ROAD_HALF_WIDTH_MAX - narrow * (ROAD_HALF_WIDTH_MAX - ROAD_HALF_WIDTH_MIN);
  }
  // Curvature per sample, signed, for AI braking and drift hints.
  for (let i = 0; i < samples.length; i++) {
    const ahead = samples[(i + 24) % samples.length];
    const behind = samples[(i - 24 + samples.length) % samples.length];
    samples[i].curvature = angleDifference(ahead.heading, behind.heading) / 48;
  }
  return { samples, totalLength: total };
}

export function angleDifference(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export function angleLerp(a, b, t) {
  return a + angleDifference(b, a) * t;
}

const TRACK = buildTrackSamples();
export const TRACK_SAMPLES = TRACK.samples;
export const TRACK_TOTAL_LENGTH = TRACK.totalLength;
export const SAMPLE_COUNT = TRACK.samples.length;

export function sampleAtDistance(distance) {
  const d = ((distance % TRACK_TOTAL_LENGTH) + TRACK_TOTAL_LENGTH) % TRACK_TOTAL_LENGTH;
  // Binary search on the cumulative distance column.
  let lo = 0;
  let hi = SAMPLE_COUNT - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (TRACK_SAMPLES[mid].distance <= d) lo = mid;
    else hi = mid - 1;
  }
  return TRACK_SAMPLES[lo];
}

export function sampleAtFraction(fraction) {
  return sampleAtDistance(fraction * TRACK_TOTAL_LENGTH);
}

export function cornerAtFraction(fraction) {
  let best = CORNERS[0];
  let bestGap = Infinity;
  for (const corner of CORNERS) {
    const gap = Math.abs(corner.sample - fraction);
    if (gap < bestGap) {
      bestGap = gap;
      best = corner;
    }
  }
  return best;
}

export function nextCornerAhead(distance) {
  const fraction = ((distance % TRACK_TOTAL_LENGTH) + TRACK_TOTAL_LENGTH) % TRACK_TOTAL_LENGTH / TRACK_TOTAL_LENGTH;
  let best = null;
  let bestGap = Infinity;
  for (const corner of CORNERS) {
    let gap = corner.sample - fraction;
    if (gap < 0) gap += 1;
    if (gap < bestGap) {
      bestGap = gap;
      best = corner;
    }
  }
  return { corner: best, gapMetres: bestGap * TRACK_TOTAL_LENGTH };
}

// Nearest-sample search, seeded from the car's last known sample so it
// stays O(1) in the common case and only scans the whole loop on a reset.
export function nearestSample(x, y, hintIndex) {
  const window = 48;
  let bestIndex = hintIndex >= 0 ? hintIndex : 0;
  let bestDist = Infinity;
  const start = hintIndex >= 0 ? hintIndex - window : 0;
  const count = hintIndex >= 0 ? window * 2 + 1 : SAMPLE_COUNT;
  for (let k = 0; k < count; k++) {
    const i = ((start + k) % SAMPLE_COUNT + SAMPLE_COUNT) % SAMPLE_COUNT;
    const s = TRACK_SAMPLES[i];
    const dx = s.x - x;
    const dy = s.y - y;
    const d = dx * dx + dy * dy;
    if (d < bestDist) {
      bestDist = d;
      bestIndex = i;
    }
  }
  // If the window search landed far away, the car was teleported: rescan.
  if (bestDist > 120 * 120) {
    for (let i = 0; i < SAMPLE_COUNT; i++) {
      const s = TRACK_SAMPLES[i];
      const dx = s.x - x;
      const dy = s.y - y;
      const d = dx * dx + dy * dy;
      if (d < bestDist) {
        bestDist = d;
        bestIndex = i;
      }
    }
  }
  const sample = TRACK_SAMPLES[bestIndex];
  const nx = x - sample.x;
  const ny = y - sample.y;
  const lateral = nx * -Math.sin(sample.heading) + ny * Math.cos(sample.heading);
  return {
    index: bestIndex,
    sample,
    distance: sample.distance,
    lateral,
    offRoad: Math.abs(lateral) > sample.halfWidth,
    offRoadAmount: Math.max(0, Math.abs(lateral) - sample.halfWidth),
  };
}

export function trackBounds() {
  return { width: WORLD_WIDTH, height: WORLD_HEIGHT };
}

// Sector checkpoints: a lap only counts after the car passes the 1/4, 1/2
// and 3/4 marks, so cutting a corner can never skip a lap.
export const CHECKPOINT_FRACTIONS = [0.25, 0.5, 0.75];
