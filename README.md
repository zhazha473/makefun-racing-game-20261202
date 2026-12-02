[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/zhazha473/makefun-racing-game-20261202/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/zhazha473/makefun-racing-game-20261202/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

An entry for the [make.fun "Make the best racing game" bounty](https://make.fun/bounty/best-racing-game-20261202-2000) — $100 in USDC.

# TERAS RALLY: 3 cars, 8 rivals, 14 corners, 3 laps on a terraced mountain circuit

A top-down 2D rally racing game set on a terraced mountain circuit in
Indonesia. Pick one of 3 cars with genuinely different handling, race 8 AI
rivals over 3 laps, brake early for 14 corners including hairpins, drift
through the terraces, and chase the best lap.

## Play

- Serve `game/` with any static server (`node serve.ts`, then open
  http://localhost:8080) and play in desktop Chrome. No network needed.
- Keyboard: W / Up to accelerate, S / Down to brake and reverse,
  A D / Left Right to steer, Space for handbrake drift, R restart,
  P pause, M mute, C camera (full track / follow), Esc back to menu.
- Mouse: pick a car on the menu, click Start, click buttons.
- Staging shots: `?shot=start|play|drift|end&seed=1` renders a fixed,
  deterministic scene for screenshots.

## Cars

1. **Kancil Hatch** — nimble hatchback, quick steering, lower top speed.
2. **Singa Pickup** — strong grip, best corner exit, heavier feel.
3. **Bajaj Tiga** — three-wheeled drifter, loose tail, big drift angles.

## Race

3 laps, 14 corners, checkpoints, live position (1st–9th), lap times, best
lap, rubber-banded rivals so the field stays close, countdown start lights,
drift smoke and skid marks, off-road slowdown on grass and terraces.
