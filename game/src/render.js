// Paints every screen from the game state: the title with its how-to-play card, the board in
// play (torch, chain staircase, splice ladder, keyboard), the pause veil and the end screen.
import { COLORS, FONT, RULES, TORCH, VIEW } from './config.js';
import { COLUMNS, layoutChain } from './chainview.js';
import { BAR, CUT_BUTTON, KEYS, LADDER_Y, LEFT_PANEL, MESSAGE_Y, QUICK_BAR, RIGHT_PANEL, ROWS, SPEAKER, START_BUTTON, TILE, TILE_STEP } from './layout.js';
import { drainAt, minLengthAt } from './scoring.js';
import { PHASE_OVER, PHASE_PAUSED, PHASE_TITLE } from './game.js';
import { TILE_PLAIN, TILE_SEAM, drawTile, roundRect } from './tiles.js';

const CHAIN_LEFT = (VIEW.width - COLUMNS * TILE_STEP) / 2;
const ROW_PITCH = ROWS.history[1] - ROWS.history[0];

function text(ctx, value, x, y, font, color, align = 'left', baseline = 'alphabetic') {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.fillText(value, x, y);
}

/** Draws pieces of text in a row, each [string, color], starting at x (or centred on x). */
function richText(ctx, parts, x, y, font, align = 'left') {
  ctx.font = font;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  const width = parts.reduce((sum, [value]) => sum + ctx.measureText(value).width, 0);
  let cursor = align === 'center' ? x - width / 2 : x;
  for (const [value, color] of parts) {
    ctx.fillStyle = color;
    ctx.fillText(value, cursor, y);
    cursor += ctx.measureText(value).width;
  }
}

function panel(ctx, rect, fill = COLORS.panel) {
  ctx.fillStyle = fill;
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12);
  ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
}

function formatNumber(n) {
  return Math.round(n).toLocaleString('en-US');
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, offsetX: 0, offsetY: 0 };
  let camera = null;
  let rowLift = 0;
  let chainLength = 0;

  function resize() {
    const dpr = window.devicePixelRatio || 1;
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    view.scale = Math.min(w / VIEW.width, h / VIEW.height);
    view.offsetX = (w - VIEW.width * view.scale) / 2;
    view.offsetY = (h - VIEW.height * view.scale) / 2;
    view.dpr = dpr;
  }

  /** A mouse position in page pixels as board coordinates. */
  function toBoard(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return { x: (clientX - rect.left - view.offsetX) / view.scale, y: (clientY - rect.top - view.offsetY) / view.scale };
  }

  function drawBackground() {
    ctx.fillStyle = '#0e1013';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    grad.addColorStop(0, COLORS.bgPlate);
    grad.addColorStop(1, COLORS.bg);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    // Steel plates with rivets: the workbench the words are welded on.
    ctx.strokeStyle = COLORS.plateLine;
    ctx.lineWidth = 2;
    for (let y = 180; y < VIEW.height; y += 180) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(VIEW.width, y);
      ctx.stroke();
    }
    ctx.fillStyle = COLORS.plateLine;
    for (let y = 180; y < VIEW.height; y += 180) {
      for (let x = 40; x < VIEW.width; x += 160) {
        ctx.beginPath();
        ctx.arc(x, y - 12, 3, 0, Math.PI * 2);
        ctx.arc(x, y + 12, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawLogo(x, y, size) {
    const word = 'weld';
    for (let i = 0; i < word.length; i += 1) drawTile(ctx, x + i * size * 1.08, y, word[i], i === 3 ? TILE_SEAM : TILE_PLAIN, { size, glow: 0.8 });
  }

  function drawSpeaker(muted) {
    const { x, y, w, h } = SPEAKER;
    ctx.save();
    ctx.fillStyle = COLORS.panel;
    roundRect(ctx, x, y, w, h, 8);
    ctx.fill();
    ctx.fillStyle = muted ? COLORS.textFaint : COLORS.text;
    ctx.beginPath();
    ctx.moveTo(x + 10, y + 14);
    ctx.lineTo(x + 16, y + 14);
    ctx.lineTo(x + 24, y + 8);
    ctx.lineTo(x + 24, y + 28);
    ctx.lineTo(x + 16, y + 22);
    ctx.lineTo(x + 10, y + 22);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = muted ? COLORS.bad : COLORS.text;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    if (muted) {
      ctx.moveTo(x + 29, y + 12);
      ctx.lineTo(x + 37, y + 24);
      ctx.moveTo(x + 37, y + 12);
      ctx.lineTo(x + 29, y + 24);
    } else {
      ctx.arc(x + 26, y + 18, 7, -0.9, 0.9);
      ctx.moveTo(x + 32, y + 9);
      ctx.arc(x + 26, y + 18, 12, -0.9, 0.9);
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawTopBar(state, muted) {
    drawLogo(28, 10, 40);
    text(ctx, 'SCORE', 520, 26, FONT.small, COLORS.textDim, 'right');
    text(ctx, formatNumber(state.score), 530, 46, FONT.big.replace('56px', '38px'), COLORS.text, 'left');
    text(ctx, 'LEVEL', 860, 26, FONT.small, COLORS.textDim, 'right');
    text(ctx, String(state.level), 870, 46, FONT.big.replace('56px', '38px'), COLORS.seamTop, 'left');
    text(ctx, `BEST ${formatNumber(Math.max(state.best, state.score))}`, 1196, 36, FONT.head, COLORS.textDim, 'right');
    drawSpeaker(muted);
  }

  function drawRuleStrip() {
    richText(
      ctx,
      [
        ['Start each word with the end of the last one. ', COLORS.text],
        ['The overlap is the seam: ', COLORS.textDim],
        ['seam 2 pays x2, seam 3 pays x3.', COLORS.seamTop],
      ],
      640,
      92,
      FONT.body,
      'center',
    );
  }

  function drawTorch(state, time) {
    const { x, y, w, h } = BAR;
    const low = state.fuel <= TORCH.lowWarning;
    text(ctx, 'TORCH', x - 14, y + 18, FONT.head, low ? COLORS.bad : COLORS.text, 'right');
    ctx.fillStyle = '#0c0d10';
    roundRect(ctx, x, y, w, h, h / 2);
    ctx.fill();
    const fill = Math.max(0, Math.min(1, state.fuel / TORCH.max)) * w;
    if (fill > 0) {
      const grad = ctx.createLinearGradient(x, 0, x + w, 0);
      if (low) {
        const pulse = 0.5 + 0.5 * Math.sin(time * 14);
        grad.addColorStop(0, COLORS.badEdge);
        grad.addColorStop(1, pulse > 0.5 ? COLORS.bad : '#ff8a95');
      } else {
        grad.addColorStop(0, COLORS.seamEdge);
        grad.addColorStop(0.6, COLORS.seamBottom);
        grad.addColorStop(1, COLORS.seamTop);
      }
      ctx.save();
      ctx.fillStyle = grad;
      roundRect(ctx, x, y, Math.max(fill, h), h, h / 2);
      ctx.fill();
      // The flame at the burning end.
      ctx.globalCompositeOperation = 'lighter';
      const flame = ctx.createRadialGradient(x + fill, y + h / 2, 2, x + fill, y + h / 2, 30);
      flame.addColorStop(0, 'rgba(220,250,255,0.95)');
      flame.addColorStop(0.35, 'rgba(127,227,255,0.55)');
      flame.addColorStop(1, 'rgba(127,227,255,0)');
      ctx.fillStyle = flame;
      ctx.fillRect(x + fill - 30, y - 18, 60, h + 36);
      ctx.restore();
    }
    text(ctx, `${state.fuel.toFixed(1)}s`, x + w + 14, y + 18, FONT.head, low ? COLORS.bad : COLORS.text, 'left');
    // The quick window: a weld before this runs out pays x1.5.
    const since = state.clock - state.lastWeldAt;
    if (since < RULES.quickWindow) {
      const left = 1 - since / RULES.quickWindow;
      ctx.fillStyle = COLORS.arc;
      ctx.fillRect(QUICK_BAR.x, QUICK_BAR.y, QUICK_BAR.w * left, QUICK_BAR.h);
      text(ctx, `QUICK x${RULES.quickMultiplier}`, QUICK_BAR.x + QUICK_BAR.w * left + 8, QUICK_BAR.y + 14, FONT.small, COLORS.arc, 'left');
    }
  }

  function colX(col) {
    return CHAIN_LEFT + (col - camera) * TILE_STEP;
  }

  function drawChain(state, time) {
    const layout = layoutChain(state.chain, state.typed);
    if (camera === null) camera = layout.camera;
    if (state.chain.length !== chainLength) {
      if (state.chain.length > chainLength && chainLength > 0) rowLift = 1;
      chainLength = state.chain.length;
    }
    ctx.save();
    ctx.beginPath();
    ctx.rect(24, 150, VIEW.width - 48, 290);
    ctx.clip();
    const lift = rowLift * ROW_PITCH;
    const rows = layout.rows;
    const firstSlot = ROWS.history.length - rows.length;
    rows.forEach((row, i) => {
      const y = ROWS.history[firstSlot + i] + lift;
      const fade = row.age === 0 ? 1 : row.age === 1 ? 0.8 : 0.55;
      if (row.cut && i > 0) {
        text(ctx, 'CUT', colX(row.col) - 12, y + 34, FONT.small, COLORS.textDim, 'right');
      }
      for (let j = 0; j < row.word.length; j += 1) {
        const x = colX(row.col + j);
        if (x < -TILE || x > VIEW.width) continue;
        const style = row.styles[j];
        drawTile(ctx, x, y, row.word[j], style, { alpha: fade, glow: style === TILE_SEAM ? 0.5 + 0.2 * Math.sin(time * 4 + j) : 0 });
      }
      if (row.k > 1) {
        const x = colX(row.col);
        text(ctx, `x${row.k}`, x - 10, y + 36, FONT.num.replace('26px', '20px'), COLORS.seamTop, 'right');
      }
    });
    // The typing row, with a blinking caret after the last typed letter.
    const input = layout.input;
    const y = ROWS.input + lift;
    for (let j = 0; j < input.word.length; j += 1) drawTile(ctx, colX(input.col + j), y, input.word[j], input.styles[j], { glow: 0.9 });
    if (Math.sin(time * 8) > -0.2) {
      const cx = colX(input.col + input.typedLength) + (input.typedLength === 0 ? TILE / 2 - 2 : -3);
      ctx.fillStyle = COLORS.arc;
      ctx.fillRect(cx, y + 6, 4, TILE - 16);
    }
    if (input.align && input.align.complete) {
      text(ctx, `x${input.align.k}`, colX(input.col) - 10, y + 36, FONT.num.replace('26px', '20px'), COLORS.arc, 'right');
    }
    ctx.restore();
    camera += (layout.camera - camera) * 0.18;
    rowLift *= 0.82;
    if (rowLift < 0.01) rowLift = 0;
    return layout;
  }

  function drawLadder(state, layout) {
    const ladder = state.ladder;
    const chipW = 216;
    const gap = 14;
    const total = ladder.length * chipW + (ladder.length - 1) * gap;
    let x = 640 - total / 2 + 60;
    text(ctx, 'SEAMS', x - 18, LADDER_Y + 22, FONT.head, COLORS.text, 'right');
    text(ctx, 'words that fit', x - 18, LADDER_Y + 42, FONT.small, COLORS.textDim, 'right');
    const align = layout.input.align;
    for (const option of ladder) {
      const active = align !== null && align.k === option.k;
      const dead = option.count === 0;
      ctx.fillStyle = active ? (align.complete ? '#3a1d0c' : '#0d2a33') : COLORS.panel;
      roundRect(ctx, x, LADDER_Y, chipW, 52, 10);
      ctx.fill();
      ctx.strokeStyle = active ? (align.complete ? COLORS.seamBottom : COLORS.arc) : COLORS.panelEdge;
      ctx.lineWidth = active ? 3 : 2;
      ctx.stroke();
      ctx.globalAlpha = dead ? 0.4 : 1;
      for (let i = 0; i < option.seam.length; i += 1) drawTile(ctx, x + 8 + i * 27, LADDER_Y + 12, option.seam[i], TILE_SEAM, { size: 25, glow: 0 });
      const tx = x + 14 + option.seam.length * 27;
      text(ctx, `x${option.k}`, tx, LADDER_Y + 33, FONT.num.replace('26px', '22px'), COLORS.seamTop, 'left');
      ctx.globalAlpha = 1;
      text(ctx, formatNumber(option.count), x + chipW - 12, LADDER_Y + 26, FONT.head, dead ? COLORS.bad : COLORS.text, 'right');
      text(ctx, dead ? 'dead end' : option.count === 1 ? 'word' : 'words', x + chipW - 12, LADDER_Y + 44, FONT.small, dead ? COLORS.bad : COLORS.textDim, 'right');
      x += chipW + gap;
    }
  }

  function drawMessage(state) {
    const message = state.message;
    if (!message) return;
    const age = state.clock - message.at;
    const color = message.kind === 'bad' ? COLORS.bad : message.kind === 'good' ? COLORS.good : COLORS.text;
    ctx.save();
    ctx.globalAlpha = age < 4 ? 1 : 0.55;
    text(ctx, message.text, 640, MESSAGE_Y, FONT.head, color, 'center');
    ctx.restore();
  }

  function drawKey(key, hover, label = key.label, accent = null) {
    const wide = key.w > 70;
    ctx.fillStyle = hover ? '#3a404c' : accent ?? '#2b3039';
    roundRect(ctx, key.x, key.y + 4, key.w, key.h - 4, 8);
    ctx.fill();
    ctx.fillStyle = hover ? '#4a5160' : accent ? accent : '#353b46';
    roundRect(ctx, key.x, key.y, key.w, key.h - 5, 8);
    ctx.fill();
    text(ctx, label, key.x + key.w / 2, key.y + key.h / 2, wide ? FONT.small.replace('15px', '16px') : FONT.key, accent ? COLORS.seamInk : COLORS.text, 'center', 'middle');
  }

  function drawKeyboard(hover) {
    for (const key of KEYS) {
      if (key.id === 'weld') drawKey(key, hover === key.id, 'WELD', COLORS.seamBottom);
      else drawKey(key, hover === key.id);
    }
  }

  function drawPanels(state, hover) {
    panel(ctx, LEFT_PANEL);
    const lx = LEFT_PANEL.x + 16;
    text(ctx, `LEVEL ${state.level}`, lx, LEFT_PANEL.y + 30, FONT.head, COLORS.seamTop);
    text(ctx, `Words need ${minLengthAt(state.level)}+ letters.`, lx, LEFT_PANEL.y + 56, FONT.small, COLORS.text);
    text(ctx, `Torch burns ${drainAt(state.level).toFixed(2)}x.`, lx, LEFT_PANEL.y + 78, FONT.small, COLORS.text);
    const toNext = RULES.weldsPerLevel - (state.welds % RULES.weldsPerLevel);
    text(ctx, `Next level in ${toNext} weld${toNext === 1 ? '' : 's'}.`, lx, LEFT_PANEL.y + 100, FONT.small, COLORS.textDim);
    drawKey(CUT_BUTTON, hover === 'cut', `CUT (Tab)  -${TORCH.cutCost}s`);

    panel(ctx, RIGHT_PANEL);
    const rx = RIGHT_PANEL.x + 16;
    text(ctx, `WELDS ${state.welds}`, rx, RIGHT_PANEL.y + 30, FONT.head, COLORS.text);
    text(ctx, 'BEST SEAM', rx, RIGHT_PANEL.y + 60, FONT.small, COLORS.textDim);
    if (state.bestSeam) {
      for (let i = 0; i < state.bestSeam.seam.length; i += 1) drawTile(ctx, rx + i * 30, RIGHT_PANEL.y + 70, state.bestSeam.seam[i], TILE_SEAM, { size: 28, glow: 0.3 });
      text(ctx, `x${state.bestSeam.k}`, rx + state.bestSeam.seam.length * 30 + 6, RIGHT_PANEL.y + 92, FONT.num.replace('26px', '20px'), COLORS.seamTop);
    } else {
      text(ctx, 'none yet', rx, RIGHT_PANEL.y + 90, FONT.small, COLORS.textFaint);
    }
    text(ctx, 'LONGEST WORD', rx, RIGHT_PANEL.y + 126, FONT.small, COLORS.textDim);
    text(ctx, state.longest ? state.longest.toUpperCase() : 'none yet', rx, RIGHT_PANEL.y + 150, FONT.head, state.longest ? COLORS.text : COLORS.textFaint);
  }

  function drawPlay(state, time, hover, muted) {
    drawTopBar(state, muted);
    drawRuleStrip();
    drawTorch(state, time);
    const layout = drawChain(state, time);
    drawLadder(state, layout);
    drawMessage(state);
    drawKeyboard(hover);
    drawPanels(state, hover);
  }

  /**
   * A staircase of `words` from (x, y): each word starts under the seam it shares with the one
   * above, seam letters molten. Used by the title card's example and the end screen's recap.
   */
  function drawStaircase(words, x, y, size, rowPitch, labels) {
    const step = size + 4;
    let col = 0;
    words.forEach((entry, i) => {
      if (i > 0) col = entry.cut ? col : col + words[i - 1].word.length - entry.k;
      const nextK = i < words.length - 1 && !words[i + 1].cut ? words[i + 1].k : 0;
      for (let j = 0; j < entry.word.length; j += 1) {
        const seam = (i > 0 && !entry.cut && j < entry.k) || j >= entry.word.length - nextK;
        drawTile(ctx, x + (col + j) * step, y + i * rowPitch, entry.word[j], seam ? TILE_SEAM : TILE_PLAIN, { size, glow: 0.5 });
      }
      if (labels && i > 0 && !entry.cut) {
        text(ctx, `seam ${entry.word.slice(0, entry.k).toUpperCase()}  x${entry.k}`, x + col * step - 12, y + i * rowPitch + size * 0.62, FONT.head, COLORS.seamTop, 'right');
      }
    });
  }

  /** The example on the title card: PLANET, ETCH, CHARM. */
  function drawExample(x, y) {
    const words = [
      { word: 'planet', k: 0 },
      { word: 'etch', k: 2 },
      { word: 'charm', k: 2 },
    ];
    drawStaircase(words, x, y, 42, 56, true);
  }

  /** The title card's picture of the splice ladder for CHARM: every seam, its multiplier, its words. */
  function drawMiniLadder(x, y, options) {
    text(ctx, 'THE SPLICE LADDER', x, y, FONT.small, COLORS.seamTop);
    text(ctx, 'Each seam, its multiplier and how many words fit it.', x, y + 22, FONT.small, COLORS.text);
    options.forEach(({ seam, count }, i) => {
      const cx = x + i * 128;
      const cy = y + 36;
      ctx.fillStyle = COLORS.bg;
      roundRect(ctx, cx, cy, 120, 62, 8);
      ctx.fill();
      ctx.globalAlpha = count === 0 ? 0.45 : 1;
      for (let j = 0; j < seam.length; j += 1) drawTile(ctx, cx + 6 + j * 21, cy + 6, seam[j], TILE_SEAM, { size: 20, glow: 0 });
      text(ctx, `x${seam.length}`, cx + 112, cy + 22, FONT.small, COLORS.seamTop, 'right');
      text(ctx, count === 0 ? 'dead end' : `${formatNumber(count)} words`, cx + 8, cy + 50, FONT.small, count === 0 ? COLORS.bad : COLORS.text);
      ctx.globalAlpha = 1;
    });
    text(ctx, 'A long seam pays more, but fewer words fit it.', x, y + 124, FONT.body, COLORS.textDim);
  }

  function drawTitle(state, time, hover, muted) {
    drawSpeaker(muted);
    drawLogo(452, 36, 86);
    text(ctx, 'A word chain where the overlap is the multiplier.', 640, 170, FONT.head, COLORS.textDim, 'center');

    const card = { x: 70, y: 200, w: 1140, h: 404 };
    panel(ctx, card);
    text(ctx, 'HOW TO PLAY', card.x + 36, card.y + 46, FONT.head, COLORS.seamTop);
    drawExample(card.x + 40, card.y + 76);
    const steps = [
      'Start each word with the end of the last word.',
      'The overlap is the seam. Seam 2 pays x2, seam 3 pays x3.',
      'Points are letters x seam x 10. Weld within 5s for x1.5.',
      'Every weld refuels the torch. If it runs dry, you lose.',
      'Every 5 welds the torch burns faster and words get longer.',
    ];
    drawMiniLadder(card.x + 40, card.y + 262, state.exampleLadder);
    const rx = card.x + 590;
    let y = card.y + 84;
    steps.forEach((step, i) => {
      drawTile(ctx, rx, y - 25, String(i + 1), i === 1 ? TILE_SEAM : TILE_PLAIN, { size: 34, glow: 0.4 });
      text(ctx, step, rx + 48, y, FONT.body, COLORS.text);
      y += 42;
    });
    y += 14;
    text(ctx, 'CONTROLS', rx, y, FONT.head, COLORS.seamTop);
    text(ctx, 'Type letters. Enter welds. Backspace erases.', rx, y + 30, FONT.body, COLORS.text);
    text(ctx, 'Tab cuts to a new word for 5s of fuel. Esc pauses.', rx, y + 58, FONT.body, COLORS.text);
    text(ctx, 'Mouse: click the keys on screen.', rx, y + 86, FONT.body, COLORS.text);

    const pulse = 0.5 + 0.5 * Math.sin(time * 4);
    drawStartButton(hover === 'start' || pulse > 0.98, 'PRESS ENTER TO START');
    text(ctx, state.best > 0 ? `Best score ${formatNumber(state.best)}` : 'or click anywhere', 640, 712, FONT.small, COLORS.textDim, 'center');
  }

  function drawStartButton(hot, label) {
    const b = START_BUTTON;
    ctx.save();
    ctx.shadowColor = COLORS.seamGlow;
    ctx.shadowBlur = hot ? 30 : 16;
    ctx.fillStyle = COLORS.seamEdge;
    roundRect(ctx, b.x, b.y + 6, b.w, b.h - 6, 12);
    ctx.fill();
    ctx.shadowBlur = 0;
    const g = ctx.createLinearGradient(0, b.y, 0, b.y + b.h);
    g.addColorStop(0, COLORS.seamTop);
    g.addColorStop(1, COLORS.seamBottom);
    ctx.fillStyle = g;
    roundRect(ctx, b.x, b.y, b.w, b.h - 8, 12);
    ctx.fill();
    ctx.restore();
    text(ctx, label, b.x + b.w / 2, b.y + (b.h - 8) / 2 + 1, FONT.head, COLORS.seamInk, 'center', 'middle');
  }

  function drawPaused() {
    ctx.save();
    ctx.fillStyle = 'rgba(10,11,14,0.78)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.restore();
    text(ctx, 'PAUSED', 640, 320, FONT.big, COLORS.text, 'center');
    text(ctx, 'The torch is off. Press Enter or click to go on.', 640, 370, FONT.head, COLORS.textDim, 'center');
    text(ctx, 'Press R to start over.', 640, 404, FONT.head, COLORS.textDim, 'center');
  }

  function drawOver(state, hover, muted) {
    drawSpeaker(muted);
    text(ctx, 'THE TORCH WENT OUT', 640, 92, FONT.big, COLORS.bad, 'center');
    const last = state.chain[state.chain.length - 1].word.toUpperCase();
    text(ctx, `The fuel ran dry before your next weld after ${last}.`, 640, 134, FONT.head, COLORS.text, 'center');

    const left = { x: 70, y: 168, w: 560, h: 430 };
    panel(ctx, left);
    text(ctx, 'FINAL SCORE', left.x + 30, left.y + 44, FONT.head, COLORS.textDim);
    text(ctx, formatNumber(state.score), left.x + 30, left.y + 112, FONT.big.replace('56px', '68px'), COLORS.seamTop);
    if (state.newBest) text(ctx, 'New best!', left.x + left.w - 30, left.y + 44, FONT.head, COLORS.good, 'right');
    else text(ctx, `Best ${formatNumber(state.best)}`, left.x + left.w - 30, left.y + 44, FONT.head, COLORS.textDim, 'right');
    const stats = [
      ['Welds', String(state.welds)],
      ['Level reached', String(state.level)],
      ['Best seam', state.bestSeam ? `${state.bestSeam.from.toUpperCase()} > ${state.bestSeam.word.toUpperCase()}  x${state.bestSeam.k}` : 'none'],
      ['Longest word', state.longest ? state.longest.toUpperCase() : 'none'],
    ];
    stats.forEach(([label, value], i) => {
      const y = left.y + 170 + i * 40;
      text(ctx, label, left.x + 30, y, FONT.body, COLORS.textDim);
      text(ctx, value, left.x + left.w - 30, y, FONT.head, COLORS.text, 'right');
    });
    text(ctx, 'YOUR LAST WELDS', left.x + 30, left.y + 334, FONT.small, COLORS.textDim);
    const tail = state.chain.slice(-3);
    if (tail[0]) tail[0] = { ...tail[0], k: 0, cut: false };
    drawStaircase(tail, left.x + 30, left.y + 346, 22, 26, false);

    const right = { x: 650, y: 168, w: 560, h: 430 };
    panel(ctx, right);
    text(ctx, `YOU COULD HAVE WELDED ONTO ${last}`, right.x + 30, right.y + 44, FONT.head, COLORS.seamTop);
    let y = right.y + 72;
    for (const hint of state.hints) {
      const dead = hint.count === 0;
      ctx.globalAlpha = dead ? 0.45 : 1;
      for (let i = 0; i < hint.seam.length; i += 1) drawTile(ctx, right.x + 30 + i * 32, y, hint.seam[i], TILE_SEAM, { size: 30, glow: 0.3 });
      ctx.globalAlpha = 1;
      const tx = right.x + 30 + hint.seam.length * 32 + 8;
      text(ctx, `x${hint.k}`, tx, y + 23, FONT.num.replace('26px', '20px'), COLORS.seamTop);
      const fit = dead ? 'dead end' : `${formatNumber(hint.count)} word${hint.count === 1 ? '' : 's'} fit`;
      text(ctx, fit, right.x + right.w - 30, y + 22, FONT.body, dead ? COLORS.bad : COLORS.textDim, 'right');
      const words = hint.words.length > 0 ? hint.words.map((w) => w.toUpperCase()).join(',  ') : dead ? '' : 'Only rare words fit.';
      text(ctx, words, right.x + 30, y + 58, FONT.head, COLORS.text);
      y += dead ? 48 : 86;
    }
    text(ctx, 'Tip: end a word on letters that many words start with.', right.x + 30, right.y + right.h - 24, FONT.small, COLORS.textDim);

    drawStartButton(hover === 'start', 'WELD AGAIN (ENTER)');
  }

  /** Paint one frame. `effects` draws sparks and popups over the board. */
  function draw(state, { time, hover, muted, effects }) {
    const dpr = view.dpr || 1;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#0e1013';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const shake = effects ? effects.offset() : { x: 0, y: 0 };
    ctx.setTransform(view.scale * dpr, 0, 0, view.scale * dpr, (view.offsetX + shake.x * view.scale) * dpr, (view.offsetY + shake.y * view.scale) * dpr);
    drawBackground();
    if (state.phase === PHASE_TITLE) drawTitle(state, time, hover, muted);
    else if (state.phase === PHASE_OVER) drawOver(state, hover, muted);
    else drawPlay(state, time, hover, muted);
    if (effects) effects.draw(ctx);
    if (state.phase === PHASE_PAUSED) drawPaused();
  }

  /**
   * Where the newest word sits on the board, for sparks and popups: the middle of its seam
   * letters (seamX), just past its last letter (endX) and its row's middle (y).
   */
  function weldPoint(state) {
    const layout = layoutChain(state.chain, '');
    const row = layout.rows[layout.rows.length - 1];
    const cam = camera ?? layout.camera;
    const left = CHAIN_LEFT + (row.col - cam) * TILE_STEP;
    const seamWidth = Math.max(1, row.k) * TILE_STEP;
    return { seamX: left + seamWidth / 2 - 3, endX: left + row.word.length * TILE_STEP + 10, y: ROWS.history[ROWS.history.length - 1] + TILE / 2 };
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, toBoard, weldPoint, resetCamera: () => { camera = null; chainLength = 0; rowLift = 0; } };
}
