# Weld

A word chain game for desktop Chrome. Start each word with the end of the last one. The shared letters are the seam, and the seam multiplies your points: seam 2 pays x2, seam 3 pays x3. Every weld refuels the torch. When the torch runs dry, the game ends.

The splice ladder under the chain shows every seam the last word offers and how many words fit it, so you can see the risk before you take it.

## Play

    node serve.ts

Then open http://localhost:8080. Plain canvas 2D, static files, no network requests.

Type letters, Enter welds, Backspace erases, Tab cuts to a new word for 5 seconds of fuel, Esc pauses. Ctrl+M or the speaker button mutes. The on-screen keys work with the mouse.

## Layout

- `game/src/splice.js` the seam rule: seams of a word, seam length, weld judging and miss reasons
- `game/src/game.js` chain, torch, score, levels, cut and the end-of-game hints
- `game/src/scoring.js` points, refuel, burn rate and minimum length per level
- `game/src/dictionary.js` binary search over the word list
- `game/src/chainview.js` the staircase layout of the chain
- `game/src/render.js`, `tiles.js`, `fx.js`, `audio.js` drawing, tiles, sparks and sound
- `game/src/input.js`, `layout.js` keyboard and mouse on shared rectangles
- `game/src/shots.js` the `?shot=` scenes used for the screenshots
- `game/vendor/words.min.js` the ENABLE word list (public domain) and its common subset

`main.ts` hands the game in for make.fun: `MAKEFUN_OUTPUT_DIR=out node main.ts`.
