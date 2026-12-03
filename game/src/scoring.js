// What a weld pays and what it puts back in the torch. Points pay for risk: every letter counts,
// the seam multiplies, and a quick weld multiplies again.
import { RULES, TORCH } from './config.js';

/** Points for a weld of `word` on a seam of `k` letters; `quick` when inside the quick window. */
export function scoreWeld(word, k, quick) {
  const base = word.length * RULES.pointsPerLetter;
  const points = Math.round(base * k * (quick ? RULES.quickMultiplier : 1));
  return { letters: word.length, seam: k, quick, base, points };
}

/** Seconds of fuel a weld puts back. */
export function refuelFor(word, k) {
  return word.length * TORCH.refuelPerLetter + Math.max(0, k - 1) * TORCH.refuelPerExtraSeam;
}

/** Fuel burned per second at `level`. */
export function drainAt(level) {
  return TORCH.drain + (level - 1) * TORCH.drainPerLevel;
}

/** Shortest word allowed at `level`. */
export function minLengthAt(level) {
  const table = RULES.minLengthByLevel;
  return table[Math.min(level - 1, table.length - 1)];
}

/** The breakdown line shown under a weld, such as "NEST 4 letters x seam 2 x quick 1.5". */
export function describeScore(word, result) {
  const parts = [`${result.letters} letters`, `seam ${result.seam}`];
  if (result.quick) parts.push(`quick ${RULES.quickMultiplier}`);
  return `${word.toUpperCase()}  ${parts.join(' x ')}`;
}
