# Cube solver

Camera-guided solver for the 3x3 Gear Cube, plus three ways to solve a 3x3x3, behind one menu. Read `HANDOFF.md` for status, decisions and open issues.

## Commands
```sh
npm install && npx playwright install chromium   # once, for tools/
npm run build         # src/ -> index.html
npm start             # http://localhost:8000
npm test              # solver tests for both cubes, about 15 seconds
npm run test:photo    # fixture photo; pass another: node tools/photo-e2e.js path.jpg
npm run test:camera   # simulated live solve
npm run test:3x3x3    # 3x3x3 screens, by hand and simulated camera
npm run test:stress   # reader accuracy
```

## Layout
- `src/core.js`: Gear Cube model, solver and reader. No DOM access: it also runs in a worker.
- `src/cube3.js`: 3x3x3 model and its three solvers. No DOM access either. Needs `core.js` first.
- `src/draw.js`: canvas drawing for both cubes.
- `src/app3.js`: the 3x3x3 screens.
- `src/app.html`: markup and styles for everything, the menu, and Gear Cube logic.
- `index.html`: generated. Never edit it by hand.
- `test/`: solver tests and fixtures. `tools/`: Playwright checks.

## Rules
- Edit `src/`, run `npm run build`, and commit `index.html` with the source.
- Keep it dependency-free at runtime, and keep the output a single file.
- Plain JavaScript, compact style, short names. Comment the why, mainly for geometry.
- Axes: x right, y up, z toward the viewer. Labels 0-5 are U R F D L B. Gear Cube moves 0-2 are clockwise U R F, 3-5 anticlockwise. 3x3x3 moves are `side*3` plus 0 clockwise, 1 half turn, 2 anticlockwise.
- "Clockwise" always means looking straight at that side.
- User-facing text: plain words, Australian spelling, "top", "left side" and "right side" rather than cube notation.

## Before finishing a change
- Model or solver: `npm test`. Gear Cube positions must stay 165,888 and the maximum 13.
- Reader: `npm run test:photo` and `npm run test:stress`. Compare with the figures in `HANDOFF.md`, and keep false readings (`neg.fp`) at 0.
- App logic: `npm run test:camera` and `npm run test:3x3x3` must print `PASS`.
- Update `HANDOFF.md` when status, decisions or known issues change.

## Avoid
- Loosening the acceptance thresholds to make a failing image pass. Fix the geometry or colours instead.
- Treating simulated results as proof that it works on a real cube.
- Using `HEX` for page styling. Those values are the reader's colour references. The 3x3x3 has its own `INK` colours in `draw.js`.
- Putting the text `</script>` inside `src/*.js`: it breaks the inlined page.
- Uploading camera images anywhere, or committing new personal photos without asking.
