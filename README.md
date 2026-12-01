# TIDEBREAK — The Last Light

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/Rendarpn/tidebreak/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/Rendarpn/tidebreak/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

An underwater survival game for [make.fun's](https://make.fun/bounty/best-survival-game-20261130-2200)
`best-survival-game-20261130-2200` bounty ($100 top 50).
One diver, one day — Day 3 — four moments: build the Air Shelter,
gather seaweed, ride the current, survive the night shark.

## How to play

Open `game/index.html` in a desktop browser (no network needed, no build
step). Click or press Enter to dive.

| Action | Key |
|---|---|
| Swim | W / A / S / D or arrow keys |
| Fast swim (burns O2 faster) | Shift |
| Collect / build | E (or click the item) |
| Build menu | B |
| Mute | M |
| Restart after the end screen | R |

## The four scenes (Day 3)

1. **BUILD — 12:34.** Collect rock x6, metal x4, rope x2 from the sand,
   then press E at the shelter to finish the roof (2/3 → 3/3). The fish
   trap catches +1 fish every 8 seconds. The finished shelter is an air
   pocket: stand inside it to restore oxygen.
2. **GATHER — 13:24.** Collect seaweed until the quest reads 12/12.
   A crab is worth +3 food. Sunlit reef, jellyfish, a school of fish.
3. **CURRENT — 15:40.** A 3.4 kn current pushes you right. Ride it and
   grab the 3 glowing items in the flow. Speed is shown live in the HUD.
4. **NIGHT — 21:47.** A blue-grey shark with a glowing orange eye hunts
   you. Oxygen is at 34% and falling. Follow the green dashed escape
   route to the SAFE ZONE — the radar (bottom right) tracks YOU vs SHARK.
   Reach the zone and the shark turns away: **SURVIVED DAY 3**.

## Systems (it is dense on purpose)

- **Oxygen** drains constantly, faster when sprinting; 0% drains health.
  Air pockets (shelter) and the trap area restore it.
- **Health, hunger, food, depth, speed** — all live in the HUD and all
  change as you play. Depth follows how deep you swim.
- **Quest chain** in the top bar: BUILD → GATHER 12/12 → RIDE THE
  CURRENT → SURVIVE THE NIGHT, with a NEXT hint at every step.
- **Shark AI**: chases, bites at close range (-6 health, screen shake,
  red vignette), backs off once you reach the safe zone.
- **Hotbar** (8 slots) tracks seaweed, fish, knife, medkit, rock, metal,
  rope and trap catch in real time. Toasts confirm every pickup.
- **Synthesized sound** (WebAudio, no audio files): pickups, building,
  shark alarm, victory fanfare. M mutes.

## Tech

- Phaser 3.80.1, vendored at `game/vendor/phaser.min.js` — the page
  loads only local files, no CDN or network at runtime.
- Static files under `game/` (total well under 48 MiB), no build step.
- All art is original and drawn in code (`tools/gen_assets.py`, Pillow):
  four painted background plates derived from the project's own locked
  concept frames, plus one canonical diver sprite set (navy wetsuit,
  yellow tank and fins, black mask) reused in every scene, and a
  blue-grey shark (body RGB 65,90,120, lighter belly, glowing
  orange eye, open jaw with teeth).
- `main.ts` + `vendor/makefun-game.ts` build the submission dossier
  exactly like the kit starter (`MAKEFUN_OUTPUT_DIR=out node main.ts`).

## Screenshots

`screenshots/` holds the four gameplay shots (one per scene), taken from
a real Playwright playthrough of the full game. `docs/evidence/` holds
the title screen, the victory screen, 300px versions and the
game-vs-concept side-by-side comparisons.
