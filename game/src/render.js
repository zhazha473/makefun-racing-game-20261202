// render.js — draws the race: the terrain canvas, the road with its edge
// and centre line, the checkered start/finish line, the cars (each a
// different silhouette), skid marks, smoke and the HUD. Two cameras: the
// full-track view that shows the whole circuit in one frame, and a
// follow camera that chases the player.

import { COLOURS, VIEW_HEIGHT, VIEW_WIDTH, WORLD_HEIGHT, WORLD_WIDTH } from './config.js';
import { TRACK_SAMPLES } from './track.js';
import { drawParticles } from './particles.js';

export function makeCamera() {
  return { mode: 'full', x: 0, y: 0, scale: 0.5, targetScale: 0.5 };
}

export function fullTrackScale() {
  return Math.min(VIEW_WIDTH / WORLD_WIDTH, VIEW_HEIGHT / WORLD_HEIGHT);
}

export function updateCamera(camera, playerCar, dt) {
  if (camera.mode === 'full') {
    camera.targetScale = fullTrackScale();
    // Centre the 2400-wide world (1200 px at scale 0.5) inside the 1280 px
    // view instead of leaving a dead green band on the right.
    camera.x = -((VIEW_WIDTH - WORLD_WIDTH * camera.targetScale) / 2 / camera.targetScale);
    camera.y = 0;
  } else {
    camera.targetScale = 1.35;
    const wantX = playerCar.x - VIEW_WIDTH / 2 / camera.targetScale;
    const wantY = playerCar.y - VIEW_HEIGHT / 2 / camera.targetScale;
    camera.x += (wantX - camera.x) * Math.min(1, dt * 4);
    camera.y += (wantY - camera.y) * Math.min(1, dt * 4);
  }
  camera.scale += (camera.targetScale - camera.scale) * Math.min(1, dt * 5);
}

export function drawTrack(ctx, terrainCanvas) {
  ctx.drawImage(terrainCanvas, 0, 0);
  // Road: draw the loop as a thick polyline, edge first, then asphalt.
  drawRoadStroke(ctx, 104, COLOURS.roadEdge);
  drawRoadStroke(ctx, 92, COLOURS.roadFill);
  // Centre dashes.
  ctx.strokeStyle = COLOURS.roadCentre;
  ctx.lineWidth = 3;
  ctx.setLineDash([26, 30]);
  ctx.beginPath();
  TRACK_SAMPLES.forEach((s, i) => {
    if (i === 0) ctx.moveTo(s.x, s.y);
    else ctx.lineTo(s.x, s.y);
  });
  ctx.closePath();
  ctx.stroke();
  ctx.setLineDash([]);
  drawStartFinishLine(ctx);
  drawCornerLabels(ctx);
}

function drawRoadStroke(ctx, width, colour) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  TRACK_SAMPLES.forEach((s, i) => {
    if (i === 0) ctx.moveTo(s.x, s.y);
    else ctx.lineTo(s.x, s.y);
  });
  ctx.closePath();
  ctx.stroke();
}

function drawStartFinishLine(ctx) {
  // Checkered line across the road at the start sample, plus a gantry bar.
  const s = TRACK_SAMPLES[0];
  const nx = -Math.sin(s.heading);
  const ny = Math.cos(s.heading);
  const half = 52;
  const rows = 2;
  const cols = 8;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const along = (r - rows / 2 + 0.5) * 14;
      const across = ((c - cols / 2 + 0.5) / cols) * half * 2;
      const px = s.x + Math.cos(s.heading) * along + nx * across;
      const py = s.y + Math.sin(s.heading) * along + ny * across;
      ctx.fillStyle = (r + c) % 2 === 0 ? '#111111' : '#ffffff';
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(s.heading);
      ctx.fillRect(-7, -6.5, 14, 13);
      ctx.restore();
    }
  }
  // Gantry: two posts and a banner that reads START / FINISH.
  const postLx = s.x + nx * -62;
  const postLy = s.y + ny * -62;
  const postRx = s.x + nx * 62;
  const postRy = s.y + ny * 62;
  ctx.strokeStyle = '#222222';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(postLx, postLy);
  ctx.lineTo(postLx, postLy - 46);
  ctx.moveTo(postRx, postRy);
  ctx.lineTo(postRx, postRy - 46);
  ctx.stroke();
  ctx.save();
  ctx.translate(s.x, s.y - 52);
  ctx.rotate(s.heading);
  ctx.fillStyle = '#ffd23f';
  ctx.fillRect(-64, -13, 128, 26);
  ctx.fillStyle = '#1c2b12';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('START / FINISH', 0, 1);
  ctx.restore();
  ctx.textBaseline = 'alphabetic';
}

function drawCornerLabels(ctx) {
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const labels = [
    { f: 0.17, text: 'HAIRPIN BAMBU' },
    { f: 0.38, text: 'AIR TERJUN' },
    { f: 0.45, text: 'DESA' },
    { f: 0.71, text: 'HAIRPIN KOPI' },
  ];
  for (const label of labels) {
    const s = TRACK_SAMPLES[Math.floor(label.f * TRACK_SAMPLES.length)];
    ctx.fillStyle = 'rgba(12, 20, 12, 0.72)';
    const w = ctx.measureText(label.text).width + 18;
    ctx.fillRect(s.x - w / 2, s.y - 118, w, 24);
    ctx.fillStyle = '#f5f1e6';
    ctx.fillText(label.text, s.x, s.y - 106);
  }
  ctx.textBaseline = 'alphabetic';
}

// One car silhouette, drawn from its shape definition: hatchback, pickup
// with an open bed, or the three-wheeler with one front wheel.
export function drawCarShape(ctx, x, y, heading, shape, isPlayer) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(heading);
  const len = shape.length;
  const wid = shape.width;
  const body = shape.bodyColour || '#e8443a';
  const roof = shape.roofColour || '#f6e8d8';
  const accent = shape.accentColour || '#ffd23f';
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(2, 3, len / 2 + 2, wid / 2 + 2, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wheels.
  ctx.fillStyle = '#161616';
  const wheelW = 12;
  const wheelH = 6;
  if (shape.wheels === 3) {
    ctx.fillRect(-3, -wid / 2 - 3, wheelW, wheelH);
    ctx.fillRect(-len / 2 + 2, -wid / 2 - 2, wheelW, wheelH);
    ctx.fillRect(-len / 2 + 2, wid / 2 - 4, wheelW, wheelH);
  } else {
    ctx.fillRect(len / 2 - 12, -wid / 2 - 3, wheelW, wheelH);
    ctx.fillRect(len / 2 - 12, wid / 2 - 3, wheelW, wheelH);
    ctx.fillRect(-len / 2 + 2, -wid / 2 - 3, wheelW, wheelH);
    ctx.fillRect(-len / 2 + 2, wid / 2 - 3, wheelW, wheelH);
  }
  // Body.
  ctx.fillStyle = body;
  roundRectPath(ctx, -len / 2, -wid / 2, len, wid, 8);
  ctx.fill();
  if (shape.wheels === 4 && len > 50) {
    // Pickup: open bed at the back, cab at the front.
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(-len / 2 + 4, -wid / 2 + 4, len * 0.42, wid - 8);
    ctx.fillStyle = roof;
    roundRectPath(ctx, len * 0.08, -wid / 2 + 3, len * 0.32, wid - 6, 5);
    ctx.fill();
  } else {
    // Hatchback / trike: roof and windscreen.
    ctx.fillStyle = roof;
    roundRectPath(ctx, -len * 0.18, -wid / 2 + 4, len * 0.42, wid - 8, 5);
    ctx.fill();
    ctx.fillStyle = '#9ec7e8';
    ctx.fillRect(len * 0.24, -wid / 2 + 5, 5, wid - 10);
  }
  // Nose stripe and number plate.
  ctx.fillStyle = accent;
  ctx.fillRect(len / 2 - 6, -wid / 2 + 4, 3, wid - 8);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillText(shape.number || '', -len * 0.05, 0);
  ctx.textBaseline = 'alphabetic';
  if (isPlayer) {
    ctx.strokeStyle = '#ffd23f';
    ctx.lineWidth = 3;
    roundRectPath(ctx, -len / 2 - 3, -wid / 2 - 3, len + 6, wid + 6, 10);
    ctx.stroke();
  }
  ctx.restore();
}

export function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawRaceScene(ctx, world, camera) {
  ctx.save();
  ctx.scale(camera.scale, camera.scale);
  ctx.translate(-camera.x, -camera.y);
  drawTrack(ctx, world.terrainCanvas);
  if (world.particles.skidCanvas) ctx.drawImage(world.particles.skidCanvas, 0, 0);
  // Rivals first, player last so the player's car is always on top.
  for (const rival of world.rivals) {
    drawCarShape(ctx, rival.car.x, rival.car.y, rival.car.heading, {
      ...rival.car.def,
      bodyColour: rival.colour,
      roofColour: '#f6e8d8',
      accentColour: '#ffffff',
      number: String(rival.gridSlot + 1),
    }, false);
    drawDriverTag(ctx, rival.car.x, rival.car.y, rival.name);
  }
  drawCarShape(ctx, world.playerCar.x, world.playerCar.y, world.playerCar.heading, {
    ...world.playerCar.def,
    number: '9',
  }, true);
  drawDriverTag(ctx, world.playerCar.x, world.playerCar.y, 'KAMU');
  drawParticles(ctx, world.particles);
  ctx.restore();
}

function drawDriverTag(ctx, x, y, text) {
  ctx.font = 'bold 13px system-ui, sans-serif';
  const w = ctx.measureText(text).width + 12;
  ctx.fillStyle = 'rgba(12, 20, 12, 0.75)';
  ctx.fillRect(x - w / 2, y - 44, w, 18);
  ctx.fillStyle = '#f5f1e6';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y - 35);
  ctx.textBaseline = 'alphabetic';
}

export function drawFollowMinimap(ctx, camera, playerCar, rivals) {
  // In follow-cam mode the full track no longer fits, so a small map in the
  // corner keeps the circuit's shape visible at all times.
  const mapW = 220;
  const mapH = 146;
  const x0 = 16;
  const y0 = 132;
  ctx.fillStyle = 'rgba(12, 20, 12, 0.72)';
  ctx.fillRect(x0 - 8, y0 - 8, mapW + 16, mapH + 16);
  const sx = mapW / WORLD_WIDTH;
  const sy = mapH / WORLD_HEIGHT;
  ctx.strokeStyle = '#f2ead8';
  ctx.lineWidth = 5;
  ctx.beginPath();
  TRACK_SAMPLES.forEach((s, i) => {
    const px = x0 + s.x * sx;
    const py = y0 + s.y * sy;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.stroke();
  const dot = (car, colour, r) => {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(x0 + car.x * sx, y0 + car.y * sy, r, 0, Math.PI * 2);
    ctx.fill();
  };
  for (const rival of rivals) dot(rival.car, '#ffffff', 3);
  dot(playerCar, '#ffd23f', 5);
}
