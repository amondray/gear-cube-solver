# Gear Cube solver: handoff

## Summary
A browser app that solves a 3x3 Gear Cube. The user points a phone camera at a corner of the cube (three sides showing) and an arrow over the live video shows which side to turn. It re-reads the cube after each turn until it is solved. A photo mode does the same from one still image, then steps through the solution on a drawn cube.

Hosted copy (private to the owner): https://claude.ai/artifact/4wcyTjpyiPS2mKKDVMW8ub

## Stack and architecture
- Plain HTML, CSS and JavaScript. No framework or runtime dependencies; Google Fonts (Rubik) is optional.
- `build.py` inlines `src/` into one self-contained `index.html`.
- Reading runs in a Web Worker built from the text of `<script id="core">`, so `core.js` must work without the DOM.
- Playwright is a dev dependency, used only by `tools/`.

| Path | Contents |
| --- | --- |
| `src/core.js` | `buildModel(sign)`: positions, distances, `move`, `solve`. `Reader`: `locate`, `track`, `full`, `seams`, `adapt`. Also `HEX` colours and the geometry |
| `src/draw.js` | `drawCube`, `drawArrow`, `fitPose` |
| `src/app.html` | Markup, styles, the worker, and the demo, camera, photo and walk-through modes |
| `build.py` | Writes `index.html` |
| `index.html` | Build output, committed so it can be hosted as is |
| `test/model.test.js` | Solver tests |
| `test/fixtures/cube-photo.png` | Owner's cube photo, 270x360 |
| `tools/photo-e2e.js` | Reads a photo through the built page |
| `tools/camera-e2e.js` | Plays a simulated solve as a fake camera |
| `tools/stress.js` | Reader accuracy on simulated images |

## Key decisions
- **Only visible sides turn.** The hidden down-back-left corner is the fixed reference, so solutions use only the top (U), right (R) and left (F) sides. Moves 0-2 are U, R, F clockwise; 3-5 are the same anticlockwise.
- **Every move is a half turn.** The middle layer follows by a quarter turn, and its four gears each spin 5/6 of a turn.
- **165,888 positions, 13 half turns at most.** Both match Jaap's Puzzle Page. The count includes the coloured inner pieces.
- **Three sides identify any position.** Checked over every position and all 24 ways of holding the cube, with no collisions.
- **Reading is matching, not sticker-by-sticker.** The reader scores legal positions against sampled colours and keeps the best.
- **A reading is accepted when** `mean < .4`, `margin > .25` and `seams > .4`. The seam check rejects backgrounds. Live mode also needs three matching readings in a row.
- **Gear direction (`sign`) was derived from the gearing, not observed.** If a real turn matches the opposite direction, `commit()` in `src/app.html` switches it and saves it as `gearSign` in localStorage.

## Status
Working:
- Shortest solution from every position (tested exhaustively)
- Photo mode on the owner's real photo: 12 half turns from solved
- Live mode, on simulated video only: followed six turns to solved

Accuracy on 150 simulated scrambles, single look: 85% right, 12% no clear reading, 3% wrong. No false readings on 60 backgrounds.

## Open issues and TODO
1. Test live mode on a real phone and cube. Not done yet.
2. Get real photos with half-twisted gears. The only real photo has every gear flat, so the twisted-gear geometry (`gearPt`, `GEAR_T`) is unconfirmed.
3. Confirm the gear direction on the real cube, and that the automatic switch works. It has no test.
4. Reduce wrong readings. The five in the stress run differed only in edge pieces or gears, possibly where a protruding gear hides something. Combining readings over several frames may help.
5. Support other colour schemes. `HEX` is fixed to the owner's cube.
6. Add a way to correct a misread piece by hand. Photo mode only lets you move the outline.
7. Create the GitHub repo and choose hosting.

## Constraints
- Camera access needs `https://` or `localhost`. Opening `index.html` from another device over plain `http://` will not work.
- The hosted Claude copy cannot use the camera inside the Claude mobile app; use Safari or Chrome.
- Images stay on the device. There is no server.
- The simulated images share their geometry with the reader, so those results are optimistic compared with a real camera.
