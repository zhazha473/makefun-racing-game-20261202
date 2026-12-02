// main.js — boots TERAS RALLY: loads the terrain texture, paints the
// mountain, places the 9-car grid, runs the frame loop and owns the screen
// state machine (menu, countdown, racing, paused, results).

import { COLOURS, COUNTDOWN_STEP_MS, TOTAL_LAPS, VIEW_HEIGHT, VIEW_WIDTH, WORLD_HEIGHT, WORLD_WIDTH } from './config.js';
import { PLAYER_CARS, RIVAL_DEFS, carShapeForRival } from './cars.js';
import { makeCarState, stepCarPhysics, carSpeedKmh } from './physics.js';
import { makeRival, stepRival } from './rivals.js';
import { TRACK_SAMPLES, TRACK_TOTAL_LENGTH, nextCornerAhead, sampleAtDistance } from './track.js';
import { makeRaceState, startCountdown, updateCountdown, updatePlayerLap, computePositions, buildResults, formatLapTime, RACE_PHASES } from './race.js';
import { makeParticleSystem, initSkidLayer, spawnSmoke, spawnDust, updateParticles, addSkidMark } from './particles.js';
import { paintTerrainCanvas } from './terrain.js';
import { makeAudioEngine, ensureAudio, setEngineSound, playCountdownBeeps, playGoBeep, playLapBeep, playFinishFanfare, setMuted } from './audio.js';
import { makeInputState, attachInput, driveInputFromKeys } from './input.js';
import { makeCamera, updateCamera, drawRaceScene, drawFollowMinimap, fullTrackScale } from './render.js';
import { drawTopBar, drawSpeedometer, drawCountdownLights, drawGoFlash, drawCornerHint, drawMenu, drawPauseCard, drawResults, drawLapFlash, bindCarShapeDrawer } from './hud.js';
import { drawCarShape } from './render.js';
import { parseShotQuery, applyShotStaging } from './shots.js';
import { makeSeededRandom } from './random.js';

bindCarShapeDrawer(drawCarShape);

window.__errors = [];
window.addEventListener('error', (event) => {
  window.__errors.push(String(event.message || event.error));
});

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_WIDTH;
canvas.height = VIEW_HEIGHT;

const input = makeInputState();
const audio = makeAudioEngine();
const particles = makeParticleSystem();
const camera = makeCamera();
const race = makeRaceState();
const random = makeSeededRandom(20261202);

const game = {
  phase: 'menu',
  paused: false,
  selectedCarIndex: 0,
  playerCar: null,
  rivals: [],
  terrainCanvas: null,
  camera,
  race,
  particles,
  input,
  shotReady: false,
  goFlashUntil: 0,
  lapFlashText: '',
  lapFlashUntil: 0,
  lastFrameMs: 0,
  frameCount: 0,
  muted: false,
  playerName: 'Kamu',
  spawnSmokeAt(x, y, i) {
    spawnSmoke(particles, x + (Math.random() - 0.5) * 20, y + (Math.random() - 0.5) * 20, -30 - i * 4, -10, 0.8, 'rgba(235,235,225,0.6)');
  },
};

function gridSlotPosition(slotIndex) {
  // Two columns behind the start line, staggered rows, 62 m apart so the
  // cars never overlap on the grid.
  const row = Math.floor(slotIndex / 2);
  const col = slotIndex % 2;
  const distance = -30 - row * 62;
  const lateral = col === 0 ? -22 : 22;
  const s = sampleAtDistance(distance);
  return {
    x: s.x + -Math.sin(s.heading) * lateral,
    y: s.y + Math.cos(s.heading) * lateral,
    heading: s.heading,
    distance,
  };
}

function placeGrid() {
  const carDef = PLAYER_CARS[game.selectedCarIndex];
  const playerSlot = gridSlotPosition(8);
  game.playerCar = makeCarState(carDef, playerSlot.x, playerSlot.y, playerSlot.heading);
  game.playerCar.progress = playerSlot.distance;
  game.playerCar.lapProgress = playerSlot.distance;
  game.playerCar.sampleIndex = 0;
  game.rivals = RIVAL_DEFS.map((def, i) => {
    const slot = gridSlotPosition(i);
    const shape = carShapeForRival(def);
    const rival = makeRival(def, shape, i, slot.x, slot.y, slot.heading, random);
    rival.car.progress = slot.distance;
    rival.car.lapProgress = slot.distance;
    rival.car.sampleIndex = 0;
    return rival;
  });
}

function resetRace() {
  placeGrid();
  startCountdown(race, performance.now());
  game.phase = 'countdown';
  game.paused = false;
  game.lapFlashText = '';
  playCountdownBeeps(audio, 1);
}

function buildRaceEntries() {
  const entries = game.rivals.map((rival) => ({
    name: rival.name,
    isPlayer: false,
    lap: Math.floor(rival.car.progress / TRACK_TOTAL_LENGTH) + 1,
    progress: ((rival.car.progress % TRACK_TOTAL_LENGTH) + TRACK_TOTAL_LENGTH) % TRACK_TOTAL_LENGTH,
    score: rival.car.progress,
    finished: rival.car.finished || false,
    finishMs: rival.car.finishMs || null,
  }));
  entries.push({
    name: game.playerName,
    isPlayer: true,
    lap: race.playerLap,
    progress: ((game.playerCar.progress % TRACK_TOTAL_LENGTH) + TRACK_TOTAL_LENGTH) % TRACK_TOTAL_LENGTH,
    score: game.playerCar.progress,
    finished: race.playerFinished,
    finishMs: race.playerFinishMs,
  });
  return entries;
}

function playerPositionNow() {
  const ranked = computePositions(buildRaceEntries());
  const me = ranked.find((row) => row.isPlayer);
  return me ? me.position : 9;
}

function finishRace(nowMs) {
  race.phase = RACE_PHASES.FINISHED;
  game.phase = 'finished';
  const entries = buildRaceEntries();
  // Rivals that have not finished get an estimated finish from their gap.
  entries.forEach((entry) => {
    if (!entry.finished) {
      entry.finished = true;
      entry.finishMs = (race.playerFinishMs || race.raceTimeMs) + Math.round((9 - (entry.position || 5)) * 1400 + 800);
    }
  });
  race.results = buildResults(entries, race.playerBestLapMs);
  playFinishFanfare(audio);
}

function stepGame(dt, nowMs) {
  if (game.phase === 'countdown') {
    const lights = Math.min(3, Math.floor((nowMs - race.countdownStartedAt) / COUNTDOWN_STEP_MS) + 1);
    if (lights !== race.countdownLights) {
      race.countdownLights = lights;
      playCountdownBeeps(audio, lights);
    }
    if (updateCountdown(race, nowMs)) {
      game.phase = 'racing';
      game.goFlashUntil = nowMs + 900;
      playGoBeep(audio);
    }
    return;
  }
  if (game.phase !== 'racing') return;
  // Player physics, with skid marks and smoke while drifting.
  const prevX = game.playerCar.x;
  const prevY = game.playerCar.y;
  stepCarPhysics(game.playerCar, driveInputFromKeys(input), dt);
  if (game.playerCar.drifting && game.playerCar.speed > 200) {
    const backX = game.playerCar.x - Math.cos(game.playerCar.heading) * 20;
    const backY = game.playerCar.y - Math.sin(game.playerCar.heading) * 20;
    addSkidMark(particles, prevX, prevY, game.playerCar.x, game.playerCar.y, 5);
    spawnSmoke(particles, backX, backY, -game.playerCar.velocityX * 0.2, -game.playerCar.velocityY * 0.2, game.playerCar.driftAmount, 'rgba(235,235,225,0.55)');
  }
  if (game.playerCar.offRoad && game.playerCar.speed > 120) {
    spawnDust(particles, game.playerCar.x, game.playerCar.y, game.playerCar.velocityX * 0.2, game.playerCar.velocityY * 0.2);
  }
  // Rivals.
  for (const rival of game.rivals) {
    stepRival(rival, game.playerCar, dt, nowMs);
    if (rival.car.drifting && rival.car.speed > 200) {
      spawnSmoke(particles, rival.car.x, rival.car.y, 0, 0, 0.5, 'rgba(235,235,225,0.4)');
    }
  }
  // Laps, checkpoints and the finish.
  const withinLap = ((game.playerCar.progress % TRACK_TOTAL_LENGTH) + TRACK_TOTAL_LENGTH) % TRACK_TOTAL_LENGTH;
  const lapEvent = updatePlayerLap(race, withinLap, nowMs);
  if (lapEvent === 'lap') {
    game.lapFlashText = `LAP ${race.playerLap}/${TOTAL_LAPS}`;
    game.lapFlashUntil = nowMs + 1800;
    playLapBeep(audio);
  }
  if (lapEvent === 'finish') {
    finishRace(nowMs);
  }
  updateParticles(particles, dt);
  const speedKmh = carSpeedKmh(game.playerCar);
  setEngineSound(audio, speedKmh, game.playerCar.drifting, true);
}

function drawGame(nowMs) {
  ctx.clearRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  if (game.phase === 'menu') {
    drawRaceScene(ctx, game, camera);
    const hover = menuHoverIndex();
    drawMenu(ctx, { width: VIEW_WIDTH, height: VIEW_HEIGHT }, game.selectedCarIndex, hover);
    return;
  }
  updateCamera(camera, game.playerCar, 1 / 60);
  drawRaceScene(ctx, game, camera);
  if (camera.mode === 'follow') drawFollowMinimap(ctx, camera, game.playerCar, game.rivals);
  const view = { width: VIEW_WIDTH, height: VIEW_HEIGHT };
  const position = playerPositionNow();
  drawTopBar(ctx, view, race, position, 9, carSpeedKmh(game.playerCar));
  const corner = nextCornerAhead(game.playerCar.progress);
  drawCornerHint(ctx, view, corner.corner.name, corner.gapMetres, corner.corner.tightness);
  drawSpeedometer(ctx, view, carSpeedKmh(game.playerCar), game.playerCar.drifting, game.playerCar.offRoad);
  if (game.phase === 'countdown') {
    drawCountdownLights(ctx, view, race.countdownLights, 'countdown');
  }
  drawGoFlash(ctx, view, game.goFlashUntil, nowMs);
  drawLapFlash(ctx, view, game.lapFlashText, game.lapFlashUntil, nowMs);
  if (game.paused) drawPauseCard(ctx, view);
  if (game.phase === 'finished' && race.results) {
    drawResults(ctx, view, race.results, game.playerName);
  }
}

function menuHoverIndex() {
  const cardW = 300;
  const cardH = 250;
  const gap = 36;
  const totalW = cardW * 3 + gap * 2;
  const startX = (VIEW_WIDTH - totalW) / 2;
  const cardY = 250;
  for (let i = 0; i < 3; i++) {
    const x = startX + i * (cardW + gap);
    if (input.mouseX >= x && input.mouseX <= x + cardW && input.mouseY >= cardY && input.mouseY <= cardY + cardH) return i;
  }
  return -1;
}

function menuClick(x, y) {
  const hover = menuHoverIndex();
  if (hover >= 0) {
    game.selectedCarIndex = hover;
    placeGrid();
    return;
  }
  if (x >= VIEW_WIDTH / 2 - 150 && x <= VIEW_WIDTH / 2 + 150 && y >= 560 && y <= 624) {
    ensureAudio(audio);
    resetRace();
  }
}

function frame(nowMs) {
  const dt = Math.min(0.05, Math.max(0.001, (nowMs - game.lastFrameMs) / 1000 || 0.016));
  game.lastFrameMs = nowMs;
  if (!game.paused && !game.frozen) stepGame(dt, nowMs);
  drawGame(nowMs);
  game.frameCount += 1;
  if (game.frameCount === 12) window.__shotReady = true;
  requestAnimationFrame(frame);
}

function boot() {
  const texture = new Image();
  let terrainReady = false;
  const finishBoot = (image) => {
    if (terrainReady) return;
    terrainReady = true;
    game.terrainCanvas = paintTerrainCanvas(20261202, image || null);
    initSkidLayer(particles, WORLD_WIDTH, WORLD_HEIGHT);
    placeGrid();
    const shot = parseShotQuery(window.location.search);
    if (shot) {
      // Start from the menu scene, then stage the fixed shot on top.
      game.phase = 'menu';
      applyShotStaging(game, shot.shot, shot.seed);
      // Staged scenes are frozen tableaus: the simulation does not run, so
      // the speed readout, positions and lights stay exactly as staged.
      game.frozen = true;
      if (shot.shot === 'play' || shot.shot === 'drift' || shot.shot === 'start') {
        game.phase = shot.shot === 'start' ? 'countdown' : 'racing';
      }
      if (shot.shot === 'end') game.phase = 'finished';
      if (shot.shot === 'drift') game.phase = 'racing';
    }
    game.lastFrameMs = performance.now();
    requestAnimationFrame(frame);
    // Staging shots render a frozen scene; mark ready after a few frames.
    setTimeout(() => {
      window.__shotReady = true;
    }, 900);
  };
  texture.onload = () => finishBoot(texture);
  texture.onerror = () => finishBoot(null);
  texture.src = 'assets/terrain.png';
  setTimeout(() => finishBoot(null), 2500);
}

attachInput(input, canvas, {
  onRestart: () => {
    if (game.phase === 'racing' || game.phase === 'countdown' || game.phase === 'finished') resetRace();
  },
  onPause: () => {
    if (game.phase === 'racing' || game.phase === 'countdown') game.paused = !game.paused;
  },
  onMute: () => {
    game.muted = !game.muted;
    setMuted(audio, game.muted);
  },
  onCamera: () => {
    camera.mode = camera.mode === 'full' ? 'follow' : 'full';
  },
  onConfirm: () => {
    if (game.phase === 'menu') {
      ensureAudio(audio);
      resetRace();
    }
  },
  onBack: () => {
    if (game.phase !== 'menu') {
      game.phase = 'menu';
      race.phase = RACE_PHASES.MENU;
      game.paused = false;
      camera.mode = 'full';
      placeGrid();
    }
  },
  onClick: (x, y) => {
    ensureAudio(audio);
    if (game.phase === 'menu') menuClick(x, y);
  },
});

boot();
