// race.js — race state: countdown lights, laps, checkpoints, live
// positions, lap times, best lap and the results table at the end.

import { CHECKPOINT_FRACTIONS, TRACK_TOTAL_LENGTH } from './track.js';
import { COUNTDOWN_STEP_MS, FINISH_HOLD_MS, MAX_RACE_TIME_MS, TOTAL_LAPS } from './config.js';

export const RACE_PHASES = {
  MENU: 'menu',
  COUNTDOWN: 'countdown',
  RACING: 'racing',
  FINISHED: 'finished',
};

export function makeRaceState() {
  return {
    phase: RACE_PHASES.MENU,
    countdownStartedAt: 0,
    countdownLights: 0,
    raceStartedAt: 0,
    raceTimeMs: 0,
    playerLap: 1,
    playerLapStartMs: 0,
    playerLapTimes: [],
    playerBestLapMs: null,
    playerCheckpoints: [false, false, false],
    // The lap only counts after the car has passed mid-lap since the last
    // line crossing: without this, sitting on the line would count a lap
    // every frame while the fraction stays above 0.995.
    lapArmed: false,
    playerFinished: false,
    playerFinishMs: null,
    positions: [],
    results: null,
    finishHoldUntil: 0,
    message: '',
    messageUntil: 0,
  };
}

export function startCountdown(race, nowMs) {
  race.phase = RACE_PHASES.COUNTDOWN;
  race.countdownStartedAt = nowMs;
  race.countdownLights = 0;
  race.raceStartedAt = 0;
  race.raceTimeMs = 0;
  race.playerLap = 1;
  race.playerLapStartMs = 0;
  race.playerLapTimes = [];
  race.playerBestLapMs = null;
  race.playerCheckpoints = [false, false, false];
  race.lapArmed = false;
  race.playerFinished = false;
  race.playerFinishMs = null;
  race.results = null;
}

export function countdownLightsOn(race, nowMs) {
  if (race.phase !== RACE_PHASES.COUNTDOWN) return 0;
  const elapsed = nowMs - race.countdownStartedAt;
  return Math.min(3, Math.floor(elapsed / COUNTDOWN_STEP_MS) + 1);
}

export function updateCountdown(race, nowMs) {
  if (race.phase !== RACE_PHASES.COUNTDOWN) return false;
  const elapsed = nowMs - race.countdownStartedAt;
  race.countdownLights = Math.min(3, Math.floor(elapsed / COUNTDOWN_STEP_MS) + 1);
  if (elapsed >= COUNTDOWN_STEP_MS * 3) {
    race.phase = RACE_PHASES.RACING;
    race.raceStartedAt = nowMs;
    race.playerLapStartMs = nowMs;
    return true;
  }
  return false;
}

// Called every frame with the player's lap progress (metres along the lap).
// Returns a lap event string ('lap', 'finish', 'checkpoint') or ''.
export function updatePlayerLap(race, lapProgressMetres, nowMs) {
  if (race.phase !== RACE_PHASES.RACING) return '';
  race.raceTimeMs = nowMs - race.raceStartedAt;
  // Lap progress is measured inside the current lap only, so the fraction
  // restarts at 0 every lap and the checkpoints arm again.
  const lapFraction = ((lapProgressMetres % TRACK_TOTAL_LENGTH) + TRACK_TOTAL_LENGTH) % TRACK_TOTAL_LENGTH / TRACK_TOTAL_LENGTH;
  // Re-arm the lap counter once the car is past mid-lap, so the line
  // crossing that ends the lap is a real crossing, not a lingering fraction.
  if (lapFraction < 0.5) race.lapArmed = true;
  let event = '';
  CHECKPOINT_FRACTIONS.forEach((fraction, i) => {
    if (!race.playerCheckpoints[i] && lapFraction >= fraction) {
      race.playerCheckpoints[i] = true;
      event = 'checkpoint';
    }
  });
  if (lapFraction >= 0.995 && race.lapArmed && race.playerCheckpoints.every(Boolean)) {
    const lapMs = nowMs - race.playerLapStartMs;
    race.playerLapTimes.push(lapMs);
    if (race.playerBestLapMs === null || lapMs < race.playerBestLapMs) {
      race.playerBestLapMs = lapMs;
    }
    race.playerCheckpoints = [false, false, false];
    race.lapArmed = false;
    race.playerLapStartMs = nowMs;
    if (race.playerLap >= TOTAL_LAPS) {
      race.playerFinished = true;
      race.playerFinishMs = race.raceTimeMs;
      race.finishHoldUntil = nowMs + FINISH_HOLD_MS;
      return 'finish';
    }
    race.playerLap += 1;
    return 'lap';
  }
  if (race.raceTimeMs > MAX_RACE_TIME_MS && !race.playerFinished) {
    race.playerFinished = true;
    race.playerFinishMs = race.raceTimeMs;
    race.finishHoldUntil = nowMs + FINISH_HOLD_MS;
    return 'finish';
  }
  return event;
}

export function computePositions(entries) {
  // entries: [{ name, isPlayer, lap, progress, score, finished, finishMs }]
  // `score` is raw accumulated progress (metres along the race, negative on
  // the grid), so sorting never confuses a car sitting behind the line.
  const sorted = entries.slice().sort((a, b) => {
    if (a.finished && b.finished) return (a.finishMs || 0) - (b.finishMs || 0);
    if (a.finished) return -1;
    if (b.finished) return 1;
    const aScore = a.score !== undefined ? a.score : (a.lap - 1) * TRACK_TOTAL_LENGTH + a.progress;
    const bScore = b.score !== undefined ? b.score : (b.lap - 1) * TRACK_TOTAL_LENGTH + b.progress;
    return bScore - aScore;
  });
  return sorted.map((entry, i) => ({ ...entry, position: i + 1 }));
}

export function buildResults(entries, playerBestLapMs) {
  const ranked = computePositions(entries);
  return {
    ranked,
    playerBestLapMs,
    totalRacers: ranked.length,
    generatedAt: Date.now(),
  };
}

export function formatLapTime(ms) {
  if (ms === null || ms === undefined) return '--:--.---';
  const totalSeconds = ms / 1000;
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = Math.floor(totalSeconds % 60);
  const millis = Math.floor(ms % 1000);
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${String(millis).padStart(3, '0')}`;
}

export function formatRaceTime(ms) {
  return formatLapTime(ms);
}

export function lapProgressFraction(lapProgressMetres) {
  const f = lapProgressMetres / TRACK_TOTAL_LENGTH;
  return Math.max(0, Math.min(1, f));
}
