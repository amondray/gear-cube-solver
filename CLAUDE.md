# Gear Cube solver

Camera-guided solver for the 3x3 Gear Cube. Read `HANDOFF.md` for status, decisions and open issues.

## Commands
```sh
npm install && npx playwright install chromium   # once, for tools/
npm run build         # src/ -> index.html
npm start             # http://localhost:8000
npm test              # solver tests, a few seconds
npm run test:photo    # fixture photo; pass another: node tools/photo-e2e.js path.jpg
npm run test:camera   # simulated live solve
npm run test:stress   # reader accuracy
```

## Layout
- `src/core.js`: model, solver and reader. No DOM access: it also runs in a worker.
- `src/draw.js`: canvas drawing.
- `src/app.html`: markup, styles and app logic.
- `index.html`: generated. Never edit it by hand.
- `test/`: solver tests and fixtures. `tools/`: Playwright checks.

## Rules
- Edit `src/`, run `npm run build`, and commit `index.html` with the source.
- Keep it dependency-free at runtime, and keep the output a single file.
- Plain JavaScript, compact style, short names. Comment the why, mainly for geometry.
- Axes: x right, y up, z toward the viewer. Labels 0-5 are U R F D L B. Moves 0-2 are clockwise U R F, 3-5 anticlockwise.
- "Clockwise" always means looking straight at that side.
- User-facing text: plain words, Australian spelling, "top", "left side" and "right side" rather than cube notation.

## Before finishing a change
- Model or solver: `npm test`. Positions must stay 165,888 and the maximum 13.
- Reader: `npm run test:photo` and `npm run test:stress`. Compare with the figures in `HANDOFF.md`, and keep false readings (`neg.fp`) at 0.
- App logic: `npm run test:camera` must print `PASS`.
- Update `HANDOFF.md` when status, decisions or known issues change.

## Avoid
- Loosening the acceptance thresholds to make a failing image pass. Fix the geometry or colours instead.
- Treating simulated results as proof that it works on a real cube.
- Using `HEX` for page styling. Those values are the reader's colour references.
- Putting the text `</script>` inside `src/*.js`: it breaks the inlined page.
- Uploading camera images anywhere, or committing new personal photos without asking.
