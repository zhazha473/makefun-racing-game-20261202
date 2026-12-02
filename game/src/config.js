// config.js — every tunable number for TERAS RALLY lives here, so a balance
// change is one edit in one place and no other file has magic numbers.

export const GAME_TITLE = 'TERAS RALLY';
export const GAME_SUBTITLE = '3 cars, 8 rivals, 14 corners, 3 laps on a terraced mountain circuit';
export const WORLD_WIDTH = 2400;
export const WORLD_HEIGHT = 1600;
export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 800;
export const TOTAL_LAPS = 3;
export const RIVAL_COUNT = 8;
export const ROAD_HALF_WIDTH = 46;
export const ROAD_HALF_WIDTH_MIN = 38;
export const ROAD_HALF_WIDTH_MAX = 54;
export const START_LINE_SAMPLE = 0;
export const COUNTDOWN_STEP_MS = 750;
export const MAX_RACE_TIME_MS = 6 * 60 * 1000;
export const FINISH_HOLD_MS = 2500;

// Physics tuning, shared by the player car and the rivals.
export const PHYSICS = {
  gripRoad: 0.92,
  gripGrass: 0.45,
  accelBase: 620,
  brakeForce: 980,
  reverseMax: 150,
  dragRoad: 0.28,
  dragGrass: 1.15,
  steerBase: 2.55,
  steerAtSpeed: 1.35,
  driftSlip: 0.42,
  driftGripLoss: 0.55,
  handbrakeSlip: 0.62,
  offroadTopSpeed: 210,
};

// Rubber-banding: how hard the AI chases or waits, in units per second of
// progress gap, so the field stays close for the whole race.
export const RUBBER_BAND = {
  catchUpPerMetre: 0.55,
  catchUpMax: 150,
  slowDownPerMetre: 0.4,
  slowDownMax: 110,
  skillSpread: 0.09,
};

export const COLOURS = {
  grassLight: '#7fae4e',
  grassDark: '#5d8f3a',
  terraceA: '#8fbf57',
  terraceB: '#6da344',
  terraceC: '#a8cf6d',
  paddy: '#b5d977',
  roadEdge: '#f2ead8',
  roadFill: '#4a4642',
  roadCentre: '#d8d2c2',
  dirt: '#a9805a',
  water: '#4fa8c9',
  waterfall: '#d9f2fb',
  hudPanel: 'rgba(12, 20, 12, 0.78)',
  hudText: '#f5f1e6',
  hudAccent: '#ffd23f',
  hudGood: '#7ee081',
  hudBad: '#ff6b5e',
};

export const KEY_BINDINGS = {
  up: ['KeyW', 'ArrowUp'],
  down: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  handbrake: ['Space'],
  restart: ['KeyR'],
  pause: ['KeyP'],
  mute: ['KeyM'],
  camera: ['KeyC'],
  confirm: ['Enter'],
  back: ['Escape'],
};
