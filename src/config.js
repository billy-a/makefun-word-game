// Tuning and look for Weld. The canvas is drawn at a fixed 1280 x 720 logical size and scaled to fit.

export const VIEW = { width: 1280, height: 720 };

/** The torch: seconds of fuel, what a weld puts back, what mistakes cost. */
export const TORCH = {
  start: 24,
  max: 25,
  /** Seconds of fuel burned per second at level 1; each level adds `drainPerLevel`. */
  drain: 1,
  drainPerLevel: 0.25,
  /** Refuel per letter of the new word, plus a bonus per seam letter past the first. */
  refuelPerLetter: 1.45,
  refuelPerExtraSeam: 1.5,
  missCost: 2,
  cutCost: 5,
  lowWarning: 6,
};

export const RULES = {
  maxWordLength: 12,
  /** A weld inside this many seconds of the last one is quick and pays x1.5. */
  quickWindow: 5,
  quickMultiplier: 1.5,
  pointsPerLetter: 10,
  weldsPerLevel: 5,
  /** Shortest word allowed, by level (the last entry holds from then on). */
  minLengthByLevel: [3, 3, 4, 4, 4, 5, 5, 6],
  /** Longest seam the splice ladder lists. */
  ladderMaxSeam: 4,
};

export const STEP = 1 / 60;
export const BEST_KEY = 'weld.best.v1';
export const MUTE_KEY = 'weld.mute.v1';

export const COLORS = {
  bg: '#15171c',
  bgPlate: '#1b1e25',
  plateLine: '#23272f',
  text: '#f1ead9',
  textDim: '#8d93a1',
  textFaint: '#5a606d',
  tile: '#efe6d2',
  tileEdge: '#b6aa90',
  tileInk: '#1b1d22',
  seamTop: '#ffd54a',
  seamBottom: '#ff6a1a',
  seamEdge: '#a8360b',
  seamInk: '#2b0f00',
  seamGlow: '#ff7a1a',
  arc: '#7fe3ff',
  arcDeep: '#2fb6e0',
  arcInk: '#06222c',
  bad: '#ff4b5c',
  badEdge: '#9e1f2c',
  good: '#9be564',
  panel: '#1f232b',
  panelEdge: '#2c313b',
};

export const FONT = {
  tile: '900 34px "Arial Black", "Segoe UI Black", Impact, sans-serif',
  logo: '900 44px "Arial Black", "Segoe UI Black", Impact, sans-serif',
  big: '900 56px "Arial Black", "Segoe UI Black", Impact, sans-serif',
  head: '800 22px "Segoe UI", "Helvetica Neue", Arial, sans-serif',
  body: '600 18px "Segoe UI", "Helvetica Neue", Arial, sans-serif',
  small: '600 15px "Segoe UI", "Helvetica Neue", Arial, sans-serif',
  key: '800 20px "Segoe UI", "Helvetica Neue", Arial, sans-serif',
  num: '900 26px "Arial Black", "Segoe UI Black", Impact, sans-serif',
};
