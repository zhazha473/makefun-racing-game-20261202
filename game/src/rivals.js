// rivals.js — the 8 AI drivers: they follow the racing line, brake early
// for corners, take different lines through them, and rubber-band to the
// player so the field stays close for the whole race.

import { RUBBER_BAND } from './config.js';
import { angleToTarget, stepCarPhysics } from './physics.js';
import { TRACK_SAMPLES, TRACK_TOTAL_LENGTH, nextCornerAhead, sampleAtDistance } from './track.js';

export function makeRival(def, shape, gridSlot, gridX, gridY, gridHeading, random) {
  const car = {
    def: { ...shape, name: def.name },
    x: gridX,
    y: gridY,
    heading: gridHeading,
    speed: 0,
    velocityX: 0,
    velocityY: 0,
    driftAmount: 0,
    drifting: false,
    offRoad: false,
    offRoadAmount: 0,
    sampleIndex: 0,
    progress: 0,
    lapProgress: 0,
    spin: 0,
  };
  return {
    def,
    car,
    name: def.name,
    colour: def.colour,
    skill: def.skill,
    lineOffset: (random() - 0.5) * 52,
    reaction: 0.35 + random() * 0.4,
    wobble: random() * Math.PI * 2,
    gridSlot,
  };
}

function rivalTargetSpeed(rival, playerGapMetres, cornerGap) {
  // Base pace from skill: the best rival runs at ~97% of the player's car.
  let pace = rival.skill;
  // Brake early for the next corner: tighter corner, earlier and harder.
  const corner = cornerGap.corner;
  const brakeDistance = 90 + corner.tightness * 260;
  if (cornerGap.gapMetres < brakeDistance) {
    const closeness = 1 - cornerGap.gapMetres / brakeDistance;
    pace *= 1 - closeness * (0.25 + corner.tightness * 0.5);
  }
  // Rubber-banding: behind the player they gain pace, ahead they ease off.
  if (playerGapMetres > 0) {
    pace *= 1 + Math.min(RUBBER_BAND.catchUpMax, playerGapMetres * RUBBER_BAND.catchUpPerMetre) / 520;
  } else {
    pace *= 1 - Math.min(RUBBER_BAND.slowDownMax, -playerGapMetres * RUBBER_BAND.slowDownPerMetre) / 520;
  }
  // A little human wobble so no two rivals drive the same line.
  pace *= 1 + Math.sin(rival.wobble) * 0.012;
  return Math.max(0.45, Math.min(1.12, pace));
}

export function stepRival(rival, playerCar, dt, timeNow) {
  const car = rival.car;
  const lookAhead = 150 + car.speed * 0.55;
  const target = sampleAtDistance(car.progress + lookAhead);
  // Each rival holds its own lateral offset from the centre line, and the
  // offset flips through S-curves so they weave instead of queuing.
  const weave = Math.sin(car.progress / 700 + rival.wobble) * 14;
  const offset = rival.lineOffset + weave;
  const tx = target.x + -Math.sin(target.heading) * offset;
  const ty = target.y + Math.cos(target.heading) * offset;
  const steerError = angleToTarget(car, tx, ty);

  const cornerGap = nextCornerAhead(car.progress);
  const playerGap = playerCar.progress - car.progress;
  const pace = rivalTargetSpeed(rival, playerGap, cornerGap);
  const wantSpeed = car.def.topSpeed * pace;
  const input = {
    throttle: car.speed < wantSpeed,
    brake: car.speed > wantSpeed * 1.06 || (cornerGap.gapMetres < 60 && cornerGap.corner.tightness > 0.8 && car.speed > 300),
    left: steerError < -0.06,
    right: steerError > 0.06,
    handbrake: false,
  };
  // Rivals drift a little through the hairpins, like the player can.
  if (cornerGap.corner.hairpin && cornerGap.gapMetres < 120 && car.speed > 280) {
    input.handbrake = Math.abs(steerError) > 0.25;
  }
  stepCarPhysics(car, input, dt);
  return car;
}

export function rivalCount() {
  return 8;
}

export function trackSampleCount() {
  return TRACK_SAMPLES.length;
}
