# TWIN TIDES — 240 Harbours, 16 Lies Each

[![make.fun](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/Azazil1666/twin-tides-game/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/Azazil1666/twin-tides-game/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)

Entered in [the competition on make.fun](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400).

![cover](screenshots/1-cover.jpg)

A spot-the-difference race across twin harbours. Two panels look like the
same harbour at the same moment — but one of them is lying, sixteen times
over. Find every lie before the clock runs out and before the rival
harbourmaster finds them first.

## How to play

- Compare the left harbour with the right harbour and tap (or click) each
  difference. Either panel counts.
- Each harbour hides exactly **16 lies**. Find all 16 to clear it and earn
  up to 3 stars, based on the time left on the clock.
- A correct find pays **+15 coins** and builds your combo.
- A wrong tap costs **5 seconds** and breaks the combo.
- You start each harbour with **240 seconds**. If the clock hits zero, the
  harbour resets and you try again — no hard fail.
- The rival harbourmaster finds one lie roughly every 14 seconds. If the
  rival reaches 16 before you, they celebrate, drop back to 8, and the
  hunt carries on.

## Scale

- **240 harbours** to clear, shown on the harbour map.
- **16 lies** planted in every harbour.
- **8 worlds**, each with its own sky, sea, sand and accent colours.
- **48 named tricks** across **6 lie types** (vanish, colour, grow, flip,
  shrink, swap) — so no two harbours lie in quite the same way.
- **3,840 deterministic lies** in total (240 harbours x 16 lies each).

## Priced help

Coins are earned by finding lies and spent on help:

| Help   | Cost | Effect                                  |
| ------ | ---- | --------------------------------------- |
| Hint   | 40¢  | Rings one unfound lie for 4 seconds, with a magnifier inset |
| Freeze | 60¢  | Freezes the rival for 20 seconds        |
| Time   | 50¢  | Adds 30 seconds to the clock            |

You start with 220 coins. If you cannot afford a button, the game says so
instead of taking your coins.

## Controls

- **Click / tap** a difference on either panel.
- **H** — hint, **F** — freeze the rival, **T** — buy time.
- **M** — open or close the 240-harbour map.
- **N** — sail to the next harbour.
- **Arrow keys** — move the crosshair on the right panel.
- **Enter / Space** — mark a difference at the crosshair.

## Run it

Preview the game locally (serves the `game/` folder on port 8080):

```sh
node serve.ts
```

Then open localhost:8080 in a browser.

Hand in the finished entry — copies `game/` and `screenshots/` to the
output directory (`MAKEFUN_OUTPUT_DIR`, or `/output` by default) and
writes `dossier.json` beside them:

```sh
node main.ts
```

## Structure

- `game/src/config.js` — game constants and tuning.
- `game/src/random.js` — seeded random helpers.
- `game/src/scenes.js` — harbour scene generation.
- `game/src/paint.js` — canvas painting of both panels.
- `game/src/hud.js` — heads-up display and controls.
- `game/src/audio.js` — sound effects.
- `game/src/main.js` — game entry point and main loop.

MIT licensed. Original art, names and code.
