# Neon Rain

[![best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/arestafirman/best-racing-game-20261202-v2/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/arestafirman/best-racing-game-20261202-v2/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)

**Neon Rain** is a top-down 2D night street-racing game: three rain-soaked
circuits, six cars, nitro boosts, drifting, and three laps under neon light.
Vanilla JavaScript + Canvas 2D, no libraries, no network calls, fully offline.

## The three circuits

| Circuit | Character |
| --- | --- |
| **Meridian Ring — Night Loop** (4.2 km) | Figure-eight, hairpin, S-curves, chicane |
| **Harbor Lights — Dockside Street** (3.8 km) | Tight 90° corners, dock chicane, underpass |
| **Neon Spiral — Downtown Loop** (4.6 km) | Fast esses + a 270° spiral loop |

Pick a circuit on the track-select screen (click, or keys 1/2/3, then Enter).

## How to play

- **Drive:** WASD or arrow keys — up accelerates, down brakes, left/right steer.
- **Nitro:** hold **Shift** or **Space**. Nitro refills while you drift and
  every time you cross the start line. Watch the flame and the nitro bar.
- **Race:** 3 laps, 6 cars (you are **Komet-7**, the yellow hatchback).
  The HUD shows lap, position, speed, best lap, nitro, and a minimap.
- **Restart:** R starts the race again, T goes back to track select.

## Depth

- Wet-weather physics: puddles are slippery, off-track slows you down,
  drifting leaves skid marks and refills nitro.
- Rival AI follows the racing line, brakes before sharp corners, and
  rubber-bands gently so the pack stays close.
- Rain, headlight cones, drift spray, speed lines, and a synthesized
  engine + skid soundtrack (WebAudio, no audio files).

## Run it

```sh
node serve.ts   # then open http://localhost:8080/
```

Hand-in: `MAKEFUN_OUTPUT_DIR=out node main.ts`

## License

MIT — see [LICENSE](LICENSE).
