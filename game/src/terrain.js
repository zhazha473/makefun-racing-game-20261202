// terrain.js — paints the whole mountain once onto an offscreen canvas:
// terraced rice fields, paddy patches, a village, a waterfall, a river and
// thousands of trees. The race renderer then blits this canvas every frame,
// so the scenery costs nothing at 60 fps.

import { WORLD_HEIGHT, WORLD_WIDTH } from './config.js';
import { makeSeededRandom, seededRange, smoothNoise } from './random.js';
import { TRACK_SAMPLES } from './track.js';

function distanceToTrack(x, y) {
  let best = Infinity;
  for (let i = 0; i < TRACK_SAMPLES.length; i += 6) {
    const s = TRACK_SAMPLES[i];
    const dx = s.x - x;
    const dy = s.y - y;
    const d = dx * dx + dy * dy;
    if (d < best) best = d;
  }
  return Math.sqrt(best);
}

function paintTerraceBands(ctx, random) {
  // Concentric stepped bands around the mountain peak (top centre), like
  // contour lines of a terraced hillside.
  const peakX = 1250;
  const peakY = 240;
  const greens = ['#8fbf57', '#6da344', '#a8cf6d', '#7fae4e', '#95c25e'];
  for (let ring = 0; ring < 26; ring++) {
    const radius = 180 + ring * 52 + random() * 18;
    ctx.strokeStyle = greens[ring % greens.length];
    ctx.lineWidth = 34 + random() * 10;
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.arc(peakX, peakY, radius, 0.15, Math.PI * 1.15);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function paintPaddyFields(ctx, random) {
  const noise = smoothNoise(random, 8);
  for (let i = 0; i < 170; i++) {
    const x = random() * WORLD_WIDTH;
    const y = random() * WORLD_HEIGHT;
    if (distanceToTrack(x, y) < 110) continue;
    const w = 60 + random() * 150;
    const h = 34 + random() * 70;
    const shade = noise(x / WORLD_WIDTH, y / WORLD_HEIGHT);
    const greens = ['#b5d977', '#9ccc65', '#c5e08a', '#8fbf57'];
    ctx.fillStyle = greens[Math.floor(shade * greens.length) % greens.length];
    ctx.globalAlpha = 0.55 + shade * 0.3;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((random() - 0.5) * 0.9);
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.strokeStyle = 'rgba(90, 120, 50, 0.5)';
    ctx.lineWidth = 2;
    ctx.strokeRect(-w / 2, -h / 2, w, h);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

function paintRiverAndWaterfall(ctx, random) {
  // A river runs down from the waterfall at the top, under the bamboo
  // bridge corner, and off the bottom edge.
  ctx.strokeStyle = '#4fa8c9';
  ctx.lineWidth = 34;
  ctx.lineCap = 'round';
  ctx.globalAlpha = 0.9;
  ctx.beginPath();
  ctx.moveTo(1240, 260);
  ctx.bezierCurveTo(1180, 480, 1360, 620, 1290, 820);
  ctx.bezierCurveTo(1230, 1000, 1420, 1180, 1380, 1420);
  ctx.stroke();
  ctx.strokeStyle = '#7cc4de';
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.moveTo(1240, 260);
  ctx.bezierCurveTo(1180, 480, 1360, 620, 1290, 820);
  ctx.stroke();
  ctx.globalAlpha = 1;
  // Waterfall: white streaks over the cliff face above the top straight.
  for (let i = 0; i < 26; i++) {
    const x = 1180 + random() * 130;
    ctx.strokeStyle = i % 3 === 0 ? '#d9f2fb' : '#a8d8ec';
    ctx.lineWidth = 3 + random() * 5;
    ctx.beginPath();
    ctx.moveTo(x, 180 + random() * 20);
    ctx.lineTo(x + (random() - 0.5) * 14, 300 + random() * 30);
    ctx.stroke();
  }
  // Mountain rock face behind the waterfall.
  ctx.fillStyle = '#8d8578';
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.moveTo(1080, 200);
  ctx.lineTo(1420, 200);
  ctx.lineTo(1380, 330);
  ctx.lineTo(1120, 330);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
  // Re-paint the waterfall over the rock so it reads on top.
  for (let i = 0; i < 18; i++) {
    const x = 1190 + random() * 110;
    ctx.strokeStyle = '#e8f7fd';
    ctx.lineWidth = 3 + random() * 4;
    ctx.beginPath();
    ctx.moveTo(x, 205);
    ctx.lineTo(x + (random() - 0.5) * 10, 320);
    ctx.stroke();
  }
}

function paintVillage(ctx, random) {
  // A small village of red-roofed houses beside the Desa corner.
  const houses = [
    { x: 1560, y: 520 }, { x: 1640, y: 560 }, { x: 1600, y: 640 },
    { x: 1700, y: 500 }, { x: 1500, y: 600 }, { x: 1680, y: 660 },
    { x: 1560, y: 700 }, { x: 1740, y: 590 },
  ];
  for (const house of houses) {
    const w = 42 + random() * 16;
    const h = 30 + random() * 12;
    ctx.fillStyle = '#f2e3c2';
    ctx.fillRect(house.x - w / 2, house.y - h / 2, w, h);
    ctx.fillStyle = '#c0392b';
    ctx.beginPath();
    ctx.moveTo(house.x - w / 2 - 4, house.y - h / 2);
    ctx.lineTo(house.x, house.y - h / 2 - 20);
    ctx.lineTo(house.x + w / 2 + 4, house.y - h / 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5d4037';
    ctx.fillRect(house.x - 5, house.y + h / 2 - 12, 10, 12);
  }
  // A dirt plaza in the middle of the village.
  ctx.fillStyle = '#c9a06c';
  ctx.beginPath();
  ctx.ellipse(1620, 600, 90, 60, 0.3, 0, Math.PI * 2);
  ctx.fill();
}

function paintTrees(ctx, random) {
  const noise = smoothNoise(random, 6);
  for (let i = 0; i < 1500; i++) {
    const x = random() * WORLD_WIDTH;
    const y = random() * WORLD_HEIGHT;
    if (distanceToTrack(x, y) < 95) continue;
    const shade = noise(x / WORLD_WIDTH, y / WORLD_HEIGHT);
    const r = 7 + random() * 10;
    ctx.fillStyle = shade > 0.5 ? '#2f6b2a' : '#3f7d33';
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4c9a3f';
    ctx.beginPath();
    ctx.arc(x - r * 0.25, y - r * 0.25, r * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function paintBambooGrove(ctx, random) {
  // Tall bamboo clumps near the hairpin, drawn as thin green stalks.
  for (let clump = 0; clump < 14; clump++) {
    const cx = 380 + random() * 260;
    const cy = 700 + random() * 320;
    for (let i = 0; i < 12; i++) {
      const x = cx + (random() - 0.5) * 60;
      ctx.strokeStyle = i % 2 ? '#5da244' : '#7cbf5a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, cy + 20);
      ctx.lineTo(x + (random() - 0.5) * 10, cy - 30 - random() * 30);
      ctx.stroke();
    }
  }
}

export function paintTerrainCanvas(seed, textureImage) {
  const random = makeSeededRandom(seed);
  const canvas = document.createElement('canvas');
  canvas.width = WORLD_WIDTH;
  canvas.height = WORLD_HEIGHT;
  const ctx = canvas.getContext('2d');
  // Base: a soft green gradient, darker at the mountain top.
  const base = ctx.createLinearGradient(0, 0, 0, WORLD_HEIGHT);
  base.addColorStop(0, '#6da344');
  base.addColorStop(0.45, '#7fae4e');
  base.addColorStop(1, '#8fbf57');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
  // Photographic grain from the generated terrain texture, if it loaded.
  if (textureImage) {
    ctx.globalAlpha = 0.14;
    ctx.drawImage(textureImage, 0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    ctx.globalAlpha = 1;
  }
  paintTerraceBands(ctx, random);
  paintPaddyFields(ctx, random);
  paintRiverAndWaterfall(ctx, random);
  paintVillage(ctx, random);
  paintBambooGrove(ctx, random);
  paintTrees(ctx, random);
  // A soft vignette so the edges of the world feel like a valley.
  const vignette = ctx.createRadialGradient(1200, 800, 500, 1200, 800, 1500);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(20,40,10,0.28)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
  return canvas;
}
