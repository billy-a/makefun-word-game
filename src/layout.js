// Where everything sits on the 1280 x 720 board. The renderer draws these rectangles and the
// input hit-tests the same ones, so a key is clickable exactly where it is drawn.

export const TILE = 54;
export const TILE_STEP = 60;

export const ROWS = {
  /** Top of each earlier word's row, oldest first, then the row the player types into. */
  history: [166, 236, 306],
  input: 376,
};

export const BAR = { x: 150, y: 110, w: 980, h: 22 };
export const QUICK_BAR = { x: 150, y: 136, w: 980, h: 4 };
export const LADDER_Y = 452;
export const MESSAGE_Y = 524;
export const SPEAKER = { x: 1212, y: 12, w: 44, h: 36 };

const KEY_W = 60;
const KEY_H = 50;
const KEY_GAP = 8;
const KEY_ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
const KEY_TOP = 548;

/** Every on-screen key: letters, erase and weld, each { id, label, x, y, w, h }. */
function buildKeys() {
  const keys = [];
  KEY_ROWS.forEach((row, r) => {
    const y = KEY_TOP + r * (KEY_H + KEY_GAP);
    const wide = r === 2;
    const lettersWidth = row.length * KEY_W + (row.length - 1) * KEY_GAP;
    const total = wide ? lettersWidth + 2 * (100 + KEY_GAP) : lettersWidth;
    let x = 640 - total / 2;
    if (wide) {
      keys.push({ id: 'erase', label: 'ERASE', x, y, w: 100, h: KEY_H });
      x += 100 + KEY_GAP;
    }
    for (const letter of row) {
      keys.push({ id: letter, label: letter.toUpperCase(), x, y, w: KEY_W, h: KEY_H });
      x += KEY_W + KEY_GAP;
    }
    if (wide) keys.push({ id: 'weld', label: 'WELD', x, y, w: 100, h: KEY_H });
  });
  return keys;
}

export const KEYS = buildKeys();

export const LEFT_PANEL = { x: 32, y: 548, w: 232, h: 166 };
export const RIGHT_PANEL = { x: 1016, y: 548, w: 232, h: 166 };
export const CUT_BUTTON = { id: 'cut', label: 'CUT', x: 48, y: 656, w: 200, h: 44 };

/** The big button on the title and end screens. */
export const START_BUTTON = { id: 'start', x: 500, y: 628, w: 280, h: 62 };

export function inside(rect, x, y) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}
