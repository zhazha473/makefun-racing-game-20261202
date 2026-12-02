// physics.js — arcade car dynamics: one step function every car shares.
// Acceleration, braking, steering that fades with speed, lateral grip that
// bleeds off into a drift when the wheel is hard over, and grass that drags.

import { PHYSICS } from './config.js';
import { TRACK_TOTAL_LENGTH, angleDifference, nearestSample } from './track.js';

export function makeCarState(def, x, y, heading) {
  return {
    def,
    x,
    y,
    heading,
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
}

export function stepCarPhysics(car, input, dt) {
  const def = car.def;
  const forwardX = Math.cos(car.heading);
  const forwardY = Math.sin(car.heading);
  const rightX = -forwardY;
  const rightY = forwardX;

  // Forward speed is the velocity projected on the nose; lateral speed is
  // the sideways slide that becomes a drift.
  let forwardSpeed = car.velocityX * forwardX + car.velocityY * forwardY;
  let lateralSpeed = car.velocityX * rightX + car.velocityY * rightY;

  const trackInfo = nearestSample(car.x, car.y, car.sampleIndex);
  car.sampleIndex = trackInfo.index;
  car.offRoad = trackInfo.offRoad;
  car.offRoadAmount = trackInfo.offRoadAmount;

  const topSpeed = car.offRoad
    ? Math.min(def.topSpeed, PHYSICS.offroadTopSpeed)
    : def.topSpeed;
  const grip = car.offRoad ? PHYSICS.gripGrass : def.grip;

  // Throttle and brake.
  if (input.throttle) {
    forwardSpeed += def.acceleration * dt;
  }
  if (input.brake) {
    if (forwardSpeed > 30) forwardSpeed -= PHYSICS.brakeForce * dt;
    else forwardSpeed -= def.acceleration * 0.55 * dt; // reverse
  }
  if (!input.throttle && !input.brake) {
    forwardSpeed -= forwardSpeed * 0.35 * dt;
  }
  // Drag grows with the square of speed, so top speed is a balance point.
  forwardSpeed -= forwardSpeed * Math.abs(forwardSpeed) * 0.00042 * dt;
  if (car.offRoad) forwardSpeed -= forwardSpeed * PHYSICS.dragGrass * dt;
  if (forwardSpeed > topSpeed) forwardSpeed = topSpeed;
  if (forwardSpeed < -PHYSICS.reverseMax) forwardSpeed = -PHYSICS.reverseMax;
  if (Math.abs(forwardSpeed) < 4 && !input.throttle && !input.brake) forwardSpeed = 0;

  // Steering: full lock at low speed, gentle at high speed, and reversed
  // when reversing. A hard steer at speed starts a drift.
  const speedFactor = Math.min(1, Math.abs(forwardSpeed) / 260);
  const steerRate = def.steering * (PHYSICS.steerBase - speedFactor * PHYSICS.steerAtSpeed);
  const steerInput = (input.left ? -1 : 0) + (input.right ? 1 : 0);
  const wantDrift =
    Math.abs(steerInput) === 1 &&
    Math.abs(forwardSpeed) > 240 &&
    (input.handbrake || Math.abs(steerInput) * speedFactor > 0.85);
  car.drifting = wantDrift || input.handbrake;
  const slip = car.drifting ? def.drift + (input.handbrake ? PHYSICS.handbrakeSlip : 0) : PHYSICS.driftSlip * 0.25;
  car.driftAmount += ((car.drifting ? 1 : 0) - car.driftAmount) * Math.min(1, dt * 6);

  if (forwardSpeed !== 0) {
    const direction = forwardSpeed >= 0 ? 1 : -1;
    car.heading += steerInput * steerRate * direction * dt * (car.drifting ? 1.25 : 1);
  }

  // Recompose velocity: forward part follows the nose, lateral part decays
  // by grip — low grip leaves a slide, which is the drift you can see.
  const gripNow = grip * (car.drifting ? PHYSICS.driftGripLoss : 1);
  lateralSpeed *= Math.max(0, 1 - gripNow * 9 * dt);
  if (car.drifting) lateralSpeed += steerInput * slip * Math.abs(forwardSpeed) * dt * 2.2;
  const newForwardX = Math.cos(car.heading);
  const newForwardY = Math.sin(car.heading);
  const newRightX = -newForwardY;
  const newRightY = newForwardX;
  car.velocityX = newForwardX * forwardSpeed + newRightX * lateralSpeed;
  car.velocityY = newForwardY * forwardSpeed + newRightY * lateralSpeed;
  car.x += car.velocityX * dt;
  car.y += car.velocityY * dt;
  car.speed = Math.hypot(car.velocityX, car.velocityY);

  // Track progress: advance along the loop by the sample distance delta.
  const after = nearestSample(car.x, car.y, car.sampleIndex);
  car.sampleIndex = after.index;
  let delta = after.sample.distance - trackInfo.sample.distance;
  const halfLoop = TRACK_TOTAL_LENGTH / 2;
  if (delta > halfLoop) delta -= TRACK_TOTAL_LENGTH;
  if (delta < -halfLoop) delta += TRACK_TOTAL_LENGTH;
  car.lapProgress += delta;
  car.progress += delta;
  return car;
}

export function carSpeedKmh(car) {
  return Math.round((car.speed / 505) * 178);
}

export function angleToTarget(car, tx, ty) {
  return angleDifference(Math.atan2(ty - car.y, tx - car.x), car.heading);
}
