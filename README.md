# The Last Light of Tanjung Bay

[![make.fun](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/JakeSullyID/best-point-and-click-game-20261206/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/JakeSullyID/best-point-and-click-game-20261206/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000)

An original point and click adventure, built for the
[best point and click game bounty](https://make.fun/bounty/best-point-and-click-game-20261206-2000).

Mara, keeper of the Tanjung Bay lighthouse. A storm night, dawn in an hour,
the fishing boat KM Cahaya lost in the fog — and the great lamp has gone dark.
Find the brass key, oil the lamp, clean the Fresnel lens, strike the flint,
and pull the signal lever to bring the boat home.

## How to play

- **Click the glowing spots** to look at things, take them, and use them.
- **Click an item** in the inventory strip, then **click where to use it**.
- **Click Mara** (or the Hint button) when you are stuck — she knows what to do next.
- **Esc** puts an item away; **1–4** select inventory slots.
- Three scenes to explore: the Cliff Path, the Keeper's Room, and the Lamp Room.
- Five objectives, up to 120 points, and a win screen with the full breakdown.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network request, no library — plain static files under
`game/`, all art painted in code on a canvas. Node 22 runs `main.ts`, which
copies `game/` and `screenshots/` to `/output` and writes `dossier.json`.

## Layout

- `main.ts` — the hand-in program (Node 22, standard library only)
- `game/index.html` — the page
- `game/src/config.js` — tuning numbers, palette, layout
- `game/src/story.js` — scenes, hotspots, items, dialogue
- `game/src/world.js` — the rules: inventory, puzzles, score, win
- `game/src/input.js` — pointer and keyboard, hit-testing
- `game/src/render.js` — all the painting
- `game/src/sound.js` — small WebAudio blips
- `game/src/shots.js` — the screenshot scenes (`?shot=start|cliff|room|lamp|win`)
- `vendor/makefun-game.ts` — the make.fun dossier library, copied from the kit unchanged

## License

MIT — see [LICENSE](LICENSE).
