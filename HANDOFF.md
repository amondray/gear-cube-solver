# Cube solver: handoff

## Summary
A browser app that solves a 3x3 Gear Cube. The user points a phone camera at a corner of the cube (three sides showing) and an arrow over the live video shows which side to turn. It re-reads the cube after each turn until it is solved. A photo mode does the same from one still image, then steps through the solution on a drawn cube.

Hosted copy (private to the owner): https://claude.ai/artifact/4wcyTjpyiPS2mKKDVMW8ub

The app opens on a menu with pictures of two cubes: the Gear Cube above, and the classic 3x3x3. The 3x3x3 offers three ways to solve it (quick, layer by layer, CFOP). The user paints or scans the six sides, then steps through the turns on a drawn cube. A Back button at the top of every other screen goes back one screen. The hosted copy above has version 1.1.0.

## Stack and architecture
- Plain HTML, CSS and JavaScript. No framework or runtime dependencies; Google Fonts (Rubik) is optional.
- `build.py` inlines `src/` into one self-contained `index.html`.
- Reading and solving run in Web Workers built from the page's own scripts, so `core.js` and `cube3.js` must work without the DOM. Some previews, Claude's included, forbid workers: `helper` in `src/app3.js` then runs the same job in the page. That is slower, so live Gear Cube video may stutter there.
- Playwright is a dev dependency, used only by `tools/`.

| Path | Contents |
| --- | --- |
| `src/core.js` | `buildModel(sign)`: positions, distances, `move`, `solve`. `Reader`: `locate`, `track`, `full`, `seams`, `adapt`. Also `HEX` colours and the geometry |
| `src/cube3.js` | 3x3x3: `readColours` (checks a cube is possible), `quick`, `layers`, `cfop`, `solve3`, and `alg`, which turns standard notation into side turns |
| `src/draw.js` | `drawCube`, `drawArrow`, `fitPose`; for the 3x3x3 `draw3`, `arrow3`, `INK`; `still` for the card pictures |
| `src/app3.js` | 3x3x3 screens: ways, colour entry, camera scan, steps |
| `src/app.html` | Markup, styles, the menu (`#gear` and `#3x3x3` in the address), and the Gear Cube worker, demo, camera, photo and walk-through modes |
| `build.py` | Writes `index.html` |
| `index.html` | Build output, committed so it can be hosted as is |
| `test/model.test.js` | Gear Cube solver tests |
| `test/cube3.test.js`, `test/quick.test.js` | 3x3x3 tests; `test/cube3.js` is shared by both |
| `tools/cube3-e2e.js` | Works through the 3x3x3 screens, turning a separate cube only as the page's words say |
| `test/fixtures/cube-photo.png` | Owner's cube photo, 270x360. **Missing from the repo**, so `npm run test:photo` needs a path for now |
| `tools/photo-e2e.js` | Reads a photo through the built page |
| `tools/camera-e2e.js` | Replaces the camera with a simulated cube, turned only as the page says. Runs once for each gear direction |
| `tools/stress.js` | Reader accuracy on simulated images, through the page's own worker. Arguments: scrambles, backgrounds, seed |
| `tools/page.js`, `tools/sim.js` | Shared by the tools: open the built page offline, draw simulated images |

## Key decisions
- **Only visible sides turn.** The hidden down-back-left corner is the fixed reference, so solutions use only the top (U), right (R) and left (F) sides. Moves 0-2 are U, R, F clockwise; 3-5 are the same anticlockwise.
- **Every move is a half turn.** The middle layer follows by a quarter turn, and its four gears each spin 5/6 of a turn.
- **165,888 positions, 13 half turns at most.** Both match Jaap's Puzzle Page. The count includes the coloured inner pieces.
- **Three sides identify any position.** Checked over every position and all 24 ways of holding the cube, with no collisions.
- **Reading is matching, not sticker-by-sticker.** The reader scores legal positions against sampled colours and keeps the best.
- **A reading is accepted when** `mean < .4`, `margin > .25` and `seams > .4`. The seam check rejects backgrounds. Live mode also needs three matching readings in a row.
- **Gear direction (`sign`) was derived from the gearing, not observed.** If a real turn matches the opposite direction, `commit()` in `src/app.html` switches it and saves it as `gearSign` in localStorage.

### 3x3x3
- **One hold throughout.** Yellow on top, green in front, white on the bottom. Standard colours only.
- **Quick solve** is Kociemba's two-phase search. It stops at 20 turns, or with the best found after 1.2 seconds, so it is short but not always the shortest.
- **Layer by layer** uses only sequences a beginner would learn. Usually 100 to 160 turns, 134 on average.
- **CFOP** uses 57 OLL and 21 PLL sequences. Usually 45 to 65 turns, 57 on average. Tests show one sequence is enough for every pattern. Middle-slice and whole-cube turns are rewritten as side turns, so the cube never has to be re-held.
- **The scan compares stickers with the six centres** in the same light and gives each colour exactly nine. The user always checks the result before solving.

## Status
Working:
- Shortest solution from every position (tested exhaustively)
- Photo mode on the owner's real photo: 12 half turns from solved (measured before the repo existed; not repeatable until the fixture is added)
- Live mode, on simulated video only: followed six turns to solved
- Automatic gear direction switch, on simulated video only: an opposite-direction cube was learned and solved, in eight turns from six away

Accuracy on 150 simulated scrambles, single look (`npm run test:stress`):

| Seed | Right | No clear reading | Wrong | False readings on 60 backgrounds |
| --- | --- | --- | --- | --- |
| 1 (default) | 80% | 13% | 7% | 0 |
| 2 | 77% | 19% | 4% | 0 |

Compare against seed 1. The original tools were lost and rewritten, with different simulated images; the originals gave 85%, 12% and 3%. The reader itself did not change. `build.py` was also rewritten and reproduces the original `index.html` exactly.

## Open issues and TODO
1. Test live mode on a real phone and cube. Not done yet.
2. Get real photos with half-twisted gears. The only real photo has every gear flat, so the twisted-gear geometry (`gearPt`, `GEAR_T`) is unconfirmed.
3. Confirm the gear direction on the real cube. The automatic switch passes `npm run test:camera`, but only in simulation.
4. Reduce wrong readings. Those in the seed 1 stress run differed only in edge pieces or gears, possibly where a protruding gear hides something. Combining readings over several frames may help.
5. Support other colour schemes. `HEX` is fixed to the owner's cube.
6. Add a way to correct a misread piece by hand. Photo mode only lets you move the outline.
7. Choose hosting. The GitHub repo is `amondray/gear-cube-solver`.
8. Try the 3x3x3 camera scan on a real cube. It has only read simulated video. Red against orange in warm light, and a logo on the white centre, are the likeliest problems.
9. Add the owner's photo as `test/fixtures/cube-photo.png`.

## Constraints
- Camera access needs `https://` or `localhost`. Opening `index.html` from another device over plain `http://` will not work.
- The hosted Claude copy cannot use the camera inside the Claude mobile app; use Safari or Chrome.
- Images stay on the device. There is no server.
- The simulated images share their geometry with the reader, so those results are optimistic compared with a real camera.
