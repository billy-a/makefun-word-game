// Lays the chain out as a staircase: each word starts in the columns where the last word ended,
// so its seam letters sit straight under the same letters above. Pure layout, no drawing.
import { alignTyping } from './splice.js';
import { TILE_ARC, TILE_BAD, TILE_GHOST, TILE_PLAIN, TILE_SEAM } from './tiles.js';

export const VISIBLE_HISTORY = 3;
/** How many columns fit between the left and right edges of the chain area. */
export const COLUMNS = 18;

/**
 * Rows to draw: the last few chain words and the typing row, each with a start column, its
 * letters and a style for every letter. Also returns the camera column the view should settle on.
 */
export function layoutChain(chain, typed) {
  const starts = [0];
  for (let i = 1; i < chain.length; i += 1) {
    const prev = chain[i - 1];
    starts.push(chain[i].cut ? starts[i - 1] : starts[i - 1] + prev.word.length - chain[i].k);
  }
  const lastIndex = chain.length - 1;
  const last = chain[lastIndex].word;
  const align = alignTyping(last, typed);
  const rows = [];

  const first = Math.max(0, chain.length - VISIBLE_HISTORY);
  for (let i = first; i <= lastIndex; i += 1) {
    const entry = chain[i];
    const nextK = i < lastIndex && !chain[i + 1].cut ? chain[i + 1].k : 0;
    const styles = [];
    for (let j = 0; j < entry.word.length; j += 1) {
      const inHead = !entry.cut && j < entry.k;
      const inTail = j >= entry.word.length - nextK;
      styles.push(inHead || inTail ? TILE_SEAM : TILE_PLAIN);
    }
    // The last word lights the letters the typing is reaching for.
    if (i === lastIndex && align !== null) {
      for (let j = last.length - align.k; j < last.length; j += 1) styles[j] = align.complete ? TILE_SEAM : TILE_ARC;
    }
    rows.push({ word: entry.word, col: starts[i], styles, cut: entry.cut, k: entry.k, age: lastIndex - i });
  }

  const typedStyles = [];
  let letters = typed;
  let inputCol;
  if (typed.length === 0) {
    inputCol = starts[lastIndex] + last.length - 1;
  } else if (align === null) {
    inputCol = starts[lastIndex] + last.length;
    for (let j = 0; j < typed.length; j += 1) typedStyles.push(TILE_BAD);
  } else {
    inputCol = starts[lastIndex] + last.length - align.k;
    for (let j = 0; j < typed.length; j += 1) typedStyles.push(j < align.k && align.complete ? TILE_SEAM : TILE_ARC);
    // Dashed ghosts show the rest of a seam the typing is on its way to.
    if (!align.complete) {
      const seam = last.slice(last.length - align.k);
      for (let j = typed.length; j < align.k; j += 1) {
        letters += seam[j];
        typedStyles.push(TILE_GHOST);
      }
    }
  }
  const input = { word: letters, col: inputCol, styles: typedStyles, typedLength: typed.length, align };

  // Centre the whole visible staircase when it fits (leaving room for a six-letter word to be
  // typed); when it is wider, keep the newest letters in view and let the oldest slide off left.
  const inputEnd = inputCol + Math.max(letters.length, 6);
  let minCol = inputCol;
  let maxEnd = inputEnd;
  for (const row of rows) {
    minCol = Math.min(minCol, row.col);
    maxEnd = Math.max(maxEnd, row.col + row.word.length);
  }
  const span = maxEnd - minCol;
  const camera = span <= COLUMNS ? minCol - (COLUMNS - span) / 2 : maxEnd - COLUMNS;
  return { rows, input, camera };
}
