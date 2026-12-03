// The one rule: a new word starts with the end of the last word. The shared letters are the seam,
// and the seam's length is the weld's multiplier. These functions are pure, so the game, the
// renderer and the screenshot scenes all read the rule from one place.
import { RULES } from './config.js';

/** The seams a word offers: its endings from 1 letter up to one short of the whole word. */
export function seamsOf(word, maxSeam = RULES.ladderMaxSeam) {
  const seams = [];
  for (let k = 1; k <= Math.min(maxSeam, word.length - 1); k += 1) seams.push(word.slice(word.length - k));
  return seams;
}

/** The longest ending of `last` (shorter than all of it) that `word` starts with; 0 when none. */
export function seamLength(last, word) {
  for (let k = Math.min(last.length - 1, word.length); k >= 1; k -= 1) {
    if (word.startsWith(last.slice(last.length - k))) return k;
  }
  return 0;
}

/**
 * Where typed letters will line up under the last word while the player is still typing: the
 * longest seam the letters already complete, else the shortest seam they are on the way to.
 * Returns { k, complete } or null when the letters fit no seam at all.
 */
export function alignTyping(last, typed) {
  if (typed.length === 0) return null;
  const full = seamLength(last, typed);
  if (full > 0) {
    // A longer seam may still be coming: STONE with "ON" is on its way to ONE.
    for (let k = full + 1; k <= last.length - 1; k += 1) {
      const seam = last.slice(last.length - k);
      if (seam.startsWith(typed)) return { k, complete: false };
    }
    return { k: full, complete: true };
  }
  for (let k = 1; k <= last.length - 1; k += 1) {
    if (last.slice(last.length - k).startsWith(typed)) return { k, complete: false };
  }
  return null;
}

export const MISS_SHORT = 'short';
export const MISS_NO_SEAM = 'seam';
export const MISS_WHOLE = 'whole';
export const MISS_NOT_WORD = 'word';
export const MISS_USED = 'used';
export const MISS_NO_NEW = 'new';

/**
 * Judge one weld. Returns { ok: true, k } or { ok: false, miss, k }. `used` holds every word
 * already in the chain, `dictionary.isWord` checks the list.
 */
export function judgeWeld(last, word, minLength, used, dictionary) {
  const k = seamLength(last, word);
  if (word.length < minLength) return { ok: false, miss: MISS_SHORT, k };
  if (k === 0) return { ok: false, miss: word.startsWith(last) ? MISS_WHOLE : MISS_NO_SEAM, k };
  if (word.length <= k) return { ok: false, miss: MISS_NO_NEW, k };
  if (used.has(word)) return { ok: false, miss: MISS_USED, k };
  if (!dictionary.isWord(word)) return { ok: false, miss: MISS_NOT_WORD, k };
  return { ok: true, k };
}

/** One short line telling the player why a weld failed. */
export function describeMiss(miss, word, last, minLength) {
  const up = word.toUpperCase();
  switch (miss) {
    case MISS_SHORT:
      return `Too short. Words need ${minLength} letters now.`;
    case MISS_WHOLE:
      return `The seam can't be all of ${last.toUpperCase()}.`;
    case MISS_NO_SEAM:
      return `${up} doesn't start with the end of ${last.toUpperCase()}.`;
    case MISS_NO_NEW:
      return 'Add at least one new letter.';
    case MISS_USED:
      return `${up} is already in the chain.`;
    default:
      return `${up} is not in the word list.`;
  }
}
