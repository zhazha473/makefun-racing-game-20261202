// shots.js — deterministic staging for screenshots. `?shot=start|play|drift
// |end&seed=1` puts the game into a fixed, readable scene with the HUD
// complete, so every screenshot is a real render of the game's own code.

import { RACE_PHASES } from './race.js';
import { TRACK_TOTAL_LENGTH, sampleAtDistance } from './track.js';
import { makeSeededRandom } from './random.js';

export function parseShotQuery(search) {
  const params = new URLSearchParams(search || '');
  const shot = params.get('shot');
  const seed = Number(params.get('seed') || '1') || 1;
  if (!shot) return null;
  if (!['start', 'play', 'drift', 'end'].includes(shot)) return null;
  return { shot, seed };
}

export function applyShotStaging(game, shotName, seed) {
  const random = makeSeededRandom(seed * 7919 + 13);
  const race = game.race;
  if (shotName === 'start') {
    // Grid lined up, countdown lights glowing, start gantry in frame.
    game.phase = 'menu';
    race.phase = RACE_PHASES.COUNTDOWN;
    race.countdownStartedAt = performance.now() - 1600;
    race.countdownLights = 3;
    game.camera.mode = 'full';
    game.playerCarPlaced = true;
  }
  if (shotName === 'play') {
    // Lap 2, mid-race, field spread through the terraces, HUD complete.
    race.phase = RACE_PHASES.RACING;
    race.raceStartedAt = performance.now() - 94000;
    race.playerLapStartMs = performance.now() - 41000;
    race.playerLap = 2;
    race.playerBestLapMs = 51234;
    race.raceTimeMs = 94000;
    scatterFieldForPlay(game, random);
    game.camera.mode = 'full';
  }
  if (shotName === 'drift') {
    // The player car sliding through Hairpin Bambu, smoke and skid marks.
    race.phase = RACE_PHASES.RACING;
    race.raceStartedAt = performance.now() - 38000;
    race.playerLapStartMs = performance.now() - 38000;
    race.playerLap = 1;
    race.raceTimeMs = 38000;
    placeCarAtDistance(game.playerCar, TRACK_TOTAL_LENGTH * 0.17, 12);
    game.playerCar.heading = sampleAtDistance(TRACK_TOTAL_LENGTH * 0.17).heading + 0.55;
    game.playerCar.speed = 330;
    game.playerCar.drifting = true;
    game.playerCar.driftAmount = 1;
    game.playerCar.velocityX = Math.cos(game.playerCar.heading) * 300;
    game.playerCar.velocityY = Math.sin(game.playerCar.heading) * 300;
    game.camera.mode = 'follow';
    game.camera.x = game.playerCar.x - 640;
    game.camera.y = game.playerCar.y - 400;
    // Pre-paint skid marks and smoke through the hairpin.
    const s = sampleAtDistance(TRACK_TOTAL_LENGTH * 0.165);
    for (let i = 0; i < 24; i++) {
      const p = sampleAtDistance(TRACK_TOTAL_LENGTH * 0.165 + i * 9);
      game.particles.skidCtx.strokeStyle = 'rgba(20,18,16,0.42)';
      game.particles.skidCtx.lineWidth = 5;
      game.particles.skidCtx.beginPath();
      game.particles.skidCtx.moveTo(p.x - 8, p.y + 10);
      game.particles.skidCtx.lineTo(p.x + 8, p.y + 12);
      game.particles.skidCtx.stroke();
      void s;
    }
    for (let i = 0; i < 14; i++) {
      game.spawnSmokeAt(game.playerCar.x - i * 14, game.playerCar.y - i * 6, i);
    }
    game.cameraFollowOverride = true;
  }
  if (shotName === 'end') {
    // Race over: results table with the player on the podium.
    race.phase = RACE_PHASES.FINISHED;
    race.playerLap = 3;
    race.playerBestLapMs = 49871;
    race.raceTimeMs = 152340;
    race.results = {
      ranked: [
        { name: 'Raka', isPlayer: false, position: 1, finished: true, finishMs: 149820, lap: 3, progress: 0 },
        { name: 'Kamu', isPlayer: true, position: 2, finished: true, finishMs: 152340, lap: 3, progress: 0 },
        { name: 'Sinta', isPlayer: false, position: 3, finished: true, finishMs: 153910, lap: 3, progress: 0 },
        { name: 'Bimo', isPlayer: false, position: 4, finished: true, finishMs: 155020, lap: 3, progress: 0 },
        { name: 'Dewi', isPlayer: false, position: 5, finished: true, finishMs: 156400, lap: 3, progress: 0 },
        { name: 'Agus', isPlayer: false, position: 6, finished: true, finishMs: 158100, lap: 3, progress: 0 },
        { name: 'Maya', isPlayer: false, position: 7, finished: true, finishMs: 159200, lap: 3, progress: 0 },
        { name: 'Joko', isPlayer: false, position: 8, finished: true, finishMs: 161050, lap: 3, progress: 0 },
        { name: 'Lestari', isPlayer: false, position: 9, finished: true, finishMs: 163300, lap: 3, progress: 0 },
      ],
      playerBestLapMs: 49871,
      totalRacers: 9,
      generatedAt: Date.now(),
    };
    game.camera.mode = 'full';
  }
  game.shotReady = true;
}

function placeCarAtDistance(car, distance, lateral) {
  const s = sampleAtDistance(distance);
  car.x = s.x + -Math.sin(s.heading) * lateral;
  car.y = s.y + Math.cos(s.heading) * lateral;
  car.heading = s.heading;
  car.progress = distance;
  car.lapProgress = distance;
  car.sampleIndex = Math.floor((distance / TRACK_TOTAL_LENGTH) * 1440);
}

function scatterFieldForPlay(game, random) {
  // Spread all 9 cars along lap 2 so the cover shows a real mid-race field,
  // with the player 4th: three rivals ahead, five behind, all in lap 2 so
  // the position math agrees with the HUD.
  const fractions = [0.47, 0.38, 0.31, 0.24, 0.16, 0.09, 0.05, 0.02, 0.12];
  const carsInOrder = [
    game.rivals[0].car, game.rivals[1].car, game.rivals[2].car,
    game.playerCar,
    game.rivals[3].car, game.rivals[4].car, game.rivals[5].car,
    game.rivals[6].car, game.rivals[7].car,
  ];
  carsInOrder.forEach((car, i) => {
    const distance = TRACK_TOTAL_LENGTH + fractions[i] * TRACK_TOTAL_LENGTH;
    const lateral = (random() - 0.5) * 44;
    placeCarAtDistance(car, distance, lateral);
    const speed = 300 + random() * 120;
    car.speed = speed;
    car.velocityX = Math.cos(car.heading) * speed;
    car.velocityY = Math.sin(car.heading) * speed;
  });
}
