// The word list: one sorted array of every allowed word and one of common words, searched by
// binary search, so checking a word and counting the words behind a seam are both instant.
import { ALL_WORDS, COMMON_WORDS } from '../vendor/words.min.js';

/** First index in sorted `list` whose word is >= `key`. */
function lowerBound(list, key) {
  let lo = 0;
  let hi = list.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (list[mid] < key) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

export function createDictionary() {
  const all = ALL_WORDS.split(' ');
  const common = COMMON_WORDS.split(' ');

  /** True when `word` (lower case) is in the list. */
  function isWord(word) {
    const i = lowerBound(all, word);
    return i < all.length && all[i] === word;
  }

  /** How many listed words start with `prefix` and run to at least `minLength` letters. */
  function countStartingWith(prefix, minLength) {
    const from = lowerBound(all, prefix);
    const to = lowerBound(all, prefix + '{');
    let count = 0;
    for (let i = from; i < to; i += 1) if (all[i].length >= minLength) count += 1;
    return count;
  }

  /**
   * Up to `limit` common words that start with `prefix`, at least `minLength` long and not in
   * `used`, the ones nearest six letters first: the words a player would have known.
   */
  function hintsStartingWith(prefix, minLength, used, limit) {
    const from = lowerBound(common, prefix);
    const to = lowerBound(common, prefix + '{');
    const found = [];
    for (let i = from; i < to; i += 1) {
      const word = common[i];
      if (word.length >= minLength && word.length > prefix.length && !used.has(word)) found.push(word);
    }
    found.sort((a, b) => Math.abs(a.length - 6) - Math.abs(b.length - 6) || (a < b ? -1 : 1));
    return found.slice(0, limit);
  }

  return { isWord, countStartingWith, hintsStartingWith, size: all.length };
}
