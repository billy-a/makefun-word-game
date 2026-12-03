// The letter tile, the one look the whole game is built from: cream plates for welded letters,
// molten orange plates where two words share a seam, blue-white arc plates for the word being
// typed, red for a word that cannot weld, and a dashed ghost where a seam is waiting.
import { COLORS, FONT } from './config.js';
import { TILE } from './layout.js';

export const TILE_PLAIN = 'plain';
export const TILE_SEAM = 'seam';
export const TILE_ARC = 'arc';
export const TILE_BAD = 'bad';
export const TILE_GHOST = 'ghost';

const EDGE = 6;

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

const STYLES = {
  [TILE_PLAIN]: { top: COLORS.tile, bottom: COLORS.tile, edge: COLORS.tileEdge, ink: COLORS.tileInk, glow: null },
  [TILE_SEAM]: { top: COLORS.seamTop, bottom: COLORS.seamBottom, edge: COLORS.seamEdge, ink: COLORS.seamInk, glow: COLORS.seamGlow },
  [TILE_ARC]: { top: '#e9fbff', bottom: COLORS.arc, edge: COLORS.arcDeep, ink: COLORS.arcInk, glow: null },
  [TILE_BAD]: { top: '#ff8a95', bottom: COLORS.bad, edge: COLORS.badEdge, ink: '#2a0308', glow: null },
};

/**
 * One tile with its top-left corner at (x, y). `size` scales it (TILE by default), `alpha` fades
 * it and `glow` (0 to 1) brightens a seam tile's heat.
 */
export function drawTile(ctx, x, y, letter, style, { size = TILE, alpha = 1, glow = 0.6 } = {}) {
  const scale = size / TILE;
  const edge = EDGE * scale;
  const r = 9 * scale;
  ctx.save();
  ctx.globalAlpha *= alpha;
  if (style === TILE_GHOST) {
    ctx.setLineDash([6 * scale, 5 * scale]);
    ctx.lineWidth = 2 * scale;
    ctx.strokeStyle = COLORS.seamBottom;
    roundRect(ctx, x + 1, y + 1, size - 2, size - 2, r);
    ctx.stroke();
    ctx.restore();
    return;
  }
  const look = STYLES[style] ?? STYLES[TILE_PLAIN];
  if (look.glow && glow > 0) {
    ctx.shadowColor = look.glow;
    ctx.shadowBlur = 26 * scale * glow;
  }
  ctx.fillStyle = look.edge;
  roundRect(ctx, x, y + edge, size, size - edge, r);
  ctx.fill();
  ctx.shadowBlur = 0;
  const face = ctx.createLinearGradient(0, y, 0, y + size - edge);
  face.addColorStop(0, look.top);
  face.addColorStop(1, look.bottom);
  ctx.fillStyle = face;
  roundRect(ctx, x, y, size, size - edge, r);
  ctx.fill();
  if (letter) {
    ctx.fillStyle = look.ink;
    ctx.font = FONT.tile.replace('34px', `${Math.round(32 * scale)}px`);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(letter.toUpperCase(), x + size / 2, y + (size - edge) / 2 + 2 * scale);
  }
  ctx.restore();
}
