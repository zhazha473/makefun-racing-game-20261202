// hud.js — everything drawn over the road: the top race bar (lap, position,
// time, best lap), the big speed readout, the countdown lights, the menus,
// the pause card and the results table. All of it is canvas text, so the
// screenshots show exactly what the player sees.

import { COLOURS, GAME_SUBTITLE, GAME_TITLE, TOTAL_LAPS } from './config.js';
import { formatLapTime } from './race.js';
import { PLAYER_CARS } from './cars.js';

export function drawTopBar(ctx, view, race, playerPosition, totalRacers, speedKmh) {
  const barHeight = 52;
  ctx.fillStyle = COLOURS.hudPanel;
  ctx.fillRect(0, 0, view.width, barHeight);
  ctx.fillStyle = COLOURS.hudAccent;
  ctx.fillRect(0, barHeight, view.width, 3);
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLOURS.hudText;
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(GAME_TITLE, 16, barHeight / 2 + 1);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = '#cfe3b8';
  ctx.fillText('Teras Mountain Circuit  •  14 corners', 200, barHeight / 2 + 1);
  // Lap counter — the biggest number on the bar, impossible to miss.
  ctx.textAlign = 'center';
  ctx.fillStyle = COLOURS.hudAccent;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(`LAP ${Math.min(race.playerLap, TOTAL_LAPS)}/${TOTAL_LAPS}`, 640, barHeight / 2);
  ctx.fillStyle = COLOURS.hudText;
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText(`POS ${playerPosition}/${totalRacers}`, 800, barHeight / 2);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText(`TIME ${formatLapTime(race.raceTimeMs)}`, 950, barHeight / 2);
  ctx.fillText(`BEST ${formatLapTime(race.playerBestLapMs)}`, 1120, barHeight / 2);
}

export function drawSpeedometer(ctx, view, speedKmh, drifting, offRoad) {
  const x = view.width - 30;
  const y = view.height - 30;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = COLOURS.hudPanel;
  const panelW = 210;
  const panelH = 96;
  roundRect(ctx, x - panelW, y - panelH, panelW, panelH, 12);
  ctx.fill();
  ctx.fillStyle = COLOURS.hudAccent;
  ctx.font = 'bold 46px system-ui, sans-serif';
  ctx.fillText(String(speedKmh), x - 18, y - 34);
  ctx.fillStyle = COLOURS.hudText;
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText('km/h', x - 18, y - 12);
  // Speed bar under the number.
  const barW = panelW - 36;
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(x - panelW + 18, y - 26, barW, 8);
  ctx.fillStyle = speedKmh > 150 ? COLOURS.hudBad : COLOURS.hudGood;
  ctx.fillRect(x - panelW + 18, y - 26, barW * Math.min(1, speedKmh / 180), 8);
  ctx.textAlign = 'center';
  ctx.font = 'bold 15px system-ui, sans-serif';
  if (drifting) {
    ctx.fillStyle = '#ffb347';
    ctx.fillText('DRIFT!', x - panelW / 2, y - panelH - 12);
  } else if (offRoad) {
    ctx.fillStyle = COLOURS.hudBad;
    ctx.fillText('OFF ROAD — SLOW!', x - panelW / 2, y - panelH - 12);
  }
}

export function drawCountdownLights(ctx, view, lightsOn, phase) {
  if (phase !== 'countdown' && phase !== 'racing') return;
  const cy = 150;
  const gap = 74;
  const startX = view.width / 2 - gap;
  for (let i = 0; i < 3; i++) {
    const lit = lightsOn > i;
    ctx.beginPath();
    ctx.arc(startX + i * gap, cy, 26, 0, Math.PI * 2);
    ctx.fillStyle = lit ? '#ff3b30' : 'rgba(20,20,20,0.65)';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.stroke();
  }
  if (phase === 'countdown') {
    ctx.textAlign = 'center';
    ctx.fillStyle = COLOURS.hudText;
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText(lightsOn >= 3 ? 'SIAP...' : 'BERSIAP...', view.width / 2, cy + 70);
  }
}

export function drawGoFlash(ctx, view, goUntil, nowMs) {
  if (nowMs > goUntil) return;
  ctx.textAlign = 'center';
  ctx.fillStyle = COLOURS.hudGood;
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText('GO!', view.width / 2, 260);
}

export function drawCornerHint(ctx, view, cornerName, gapMetres, tightness) {
  if (gapMetres > 420) return;
  ctx.textAlign = 'left';
  ctx.fillStyle = COLOURS.hudPanel;
  roundRect(ctx, 16, 66, 300, 54, 10);
  ctx.fill();
  ctx.fillStyle = COLOURS.hudText;
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText(cornerName, 30, 86);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = tightness > 0.8 ? COLOURS.hudBad : '#cfe3b8';
  ctx.fillText(tightness > 0.8 ? `HAIRPIN — rem ${Math.round(gapMetres)} m` : `Tikungan ${Math.round(gapMetres)} m`, 30, 108);
}

export function drawMenu(ctx, view, selectedCarIndex, hoverIndex) {
  ctx.fillStyle = 'rgba(8, 24, 10, 0.72)';
  ctx.fillRect(0, 0, view.width, view.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLOURS.hudAccent;
  ctx.font = 'bold 72px system-ui, sans-serif';
  ctx.fillText(GAME_TITLE, view.width / 2, 130);
  ctx.fillStyle = COLOURS.hudText;
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText(GAME_SUBTITLE, view.width / 2, 172);
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillStyle = '#cfe3b8';
  ctx.fillText('Balapan rally di terasering sawah — 3 lap, 14 tikungan, 8 rival. Rem lebih awal, drift di hairpin.', view.width / 2, 205);
  // Three car cards, clickable.
  const cardW = 300;
  const cardH = 250;
  const gap = 36;
  const totalW = cardW * 3 + gap * 2;
  const startX = (view.width - totalW) / 2;
  const cardY = 250;
  PLAYER_CARS.forEach((car, i) => {
    const x = startX + i * (cardW + gap);
    const selected = i === selectedCarIndex;
    const hovered = i === hoverIndex;
    ctx.fillStyle = selected ? 'rgba(255,210,63,0.22)' : 'rgba(255,255,255,0.07)';
    roundRect(ctx, x, cardY, cardW, cardH, 14);
    ctx.fill();
    ctx.lineWidth = selected ? 4 : 2;
    ctx.strokeStyle = selected ? COLOURS.hudAccent : 'rgba(255,255,255,0.35)';
    ctx.stroke();
    drawCarCard(ctx, x + cardW / 2, cardY + 78, car, 1.6);
    ctx.fillStyle = COLOURS.hudText;
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillText(car.name, x + cardW / 2, cardY + 150);
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillStyle = COLOURS.hudAccent;
    ctx.fillText(car.tagline, x + cardW / 2, cardY + 178);
    ctx.fillStyle = '#d8e6c8';
    ctx.font = '14px system-ui, sans-serif';
    wrapText(ctx, car.description, x + cardW / 2, cardY + 200, cardW - 36, 18);
  });
  // Start button.
  ctx.fillStyle = COLOURS.hudAccent;
  roundRect(ctx, view.width / 2 - 150, 560, 300, 64, 12);
  ctx.fill();
  ctx.fillStyle = '#1c2b12';
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.fillText('▶  MULAI BALAPAN', view.width / 2, 600);
  ctx.fillStyle = '#cfe3b8';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('WASD / panah untuk gas & setir  •  Spasi = handbrake drift  •  C = ganti kamera  •  R = restart', view.width / 2, 668);
  ctx.fillText('Klik kartu mobil untuk memilih — mouse dan keyboard sama-sama bisa.', view.width / 2, 694);
}

export function drawCarCard(ctx, cx, cy, car, scale) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  drawCarShape(ctx, 0, 0, 0, car, true);
  ctx.restore();
}

export function drawPauseCard(ctx, view) {
  ctx.fillStyle = 'rgba(8, 24, 10, 0.66)';
  ctx.fillRect(0, 0, view.width, view.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLOURS.hudText;
  ctx.font = 'bold 52px system-ui, sans-serif';
  ctx.fillText('JEDA', view.width / 2, 340);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('Tekan P untuk lanjut  •  R untuk restart  •  Esc untuk kembali ke menu', view.width / 2, 390);
}

export function drawResults(ctx, view, results, playerName) {
  ctx.fillStyle = 'rgba(8, 24, 10, 0.78)';
  ctx.fillRect(0, 0, view.width, view.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLOURS.hudAccent;
  ctx.font = 'bold 54px system-ui, sans-serif';
  ctx.fillText('HASIL BALAPAN', view.width / 2, 110);
  const playerRow = results.ranked.find((row) => row.isPlayer);
  ctx.fillStyle = COLOURS.hudText;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(
    playerRow ? `Kamu finis P${playerRow.position} dari ${results.totalRacers} — Best lap ${formatLapTime(results.playerBestLapMs)}` : 'Balapan selesai',
    view.width / 2, 155,
  );
  // Results table.
  const tableX = view.width / 2 - 330;
  const tableY = 200;
  const rowH = 46;
  ctx.font = '20px system-ui, sans-serif';
  results.ranked.forEach((row, i) => {
    const y = tableY + i * rowH;
    if (row.isPlayer) {
      ctx.fillStyle = 'rgba(255,210,63,0.20)';
      roundRect(ctx, tableX - 12, y - 26, 684, rowH - 6, 8);
      ctx.fill();
    }
    ctx.textAlign = 'left';
    ctx.fillStyle = row.isPlayer ? COLOURS.hudAccent : COLOURS.hudText;
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText(`P${row.position}`, tableX, y);
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText(row.isPlayer ? `${playerName} (KAMU)` : row.name, tableX + 70, y);
    ctx.textAlign = 'right';
    ctx.fillText(row.finished ? formatLapTime(row.finishMs) : `Lap ${row.lap}`, tableX + 660, y);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#cfe3b8';
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText('Tekan R untuk balapan lagi  •  Esc untuk kembali ke menu', view.width / 2, tableY + results.ranked.length * rowH + 30);
}

export function drawLapFlash(ctx, view, text, untilMs, nowMs) {
  if (nowMs > untilMs || !text) return;
  ctx.textAlign = 'center';
  ctx.fillStyle = COLOURS.hudAccent;
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillText(text, view.width / 2, 250);
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function wrapText(ctx, text, cx, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  const lines = [''];
  for (const word of words) {
    const test = lines[lines.length - 1] ? `${lines[lines.length - 1]} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && lines[lines.length - 1]) lines.push(word);
    else lines[lines.length - 1] = test;
  }
  lines.forEach((line, i) => ctx.fillText(line, cx, y + i * lineHeight));
}

// drawCarShape is defined in render.js and re-exported here so the menu can
// draw the same silhouettes the race uses; it is assigned at boot.
export let drawCarShape = () => {};
export function bindCarShapeDrawer(fn) {
  drawCarShape = fn;
}
