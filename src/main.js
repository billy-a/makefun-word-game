// Boot and the loop. Input changes the game inside its event handler, the game ticks in fixed
// 1/60 s steps, and each game event turns into sparks, popups and sound here.
//
// ?seed=N fixes the seed words. ?shot=title|play|miss|over stages that scene instead of running
// the loop, paints it and sets window.__shotReady for a screenshot.
import { BEST_KEY, COLORS, MUTE_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createDictionary } from './dictionary.js';
import { createGame, PHASE_OVER, PHASE_PAUSED, PHASE_PLAY, PHASE_TITLE } from './game.js';
import { createRenderer } from './render.js';
import { attachInput } from './input.js';
import { createEffects } from './fx.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;
/** The end screen ignores Enter and clicks this long, so a last frantic key does not restart. */
const OVER_GUARD = 0.7;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const random = createRandom(seed);
const dictionary = createDictionary();
const game = createGame(random, dictionary);
const renderer = createRenderer(canvas);
const effects = createEffects();

function readStored(key, fallback) {
  try {
    return window.localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}

function writeStored(key, value) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Storage can be off (private windows): the value then lasts this visit only.
  }
}

/** Turn the game's events into effects and sound. */
function react(audio) {
  const state = game.state;
  for (const event of state.events) {
    if (event.type === 'weld') {
      const at = renderer.weldPoint(state);
      effects.burst(at.seamX, at.y - 8, 24 + event.k * 18, Math.min(1, event.k / 3));
      effects.popup(`+${event.points}`, at.endX + 50, at.y, event.k >= 3 ? COLORS.seamTop : COLORS.text, 26 + event.k * 6);
      effects.shake(2 + event.k * 1.5, 0.18);
      if (event.k >= 3) effects.flashScreen(COLORS.seamGlow, 0.18);
      audio?.play('weld', event.k);
      announce(state.message?.text ?? 'Welded.');
    } else if (event.type === 'miss') {
      effects.shake(7, 0.25);
      effects.flashScreen(COLORS.bad, 0.12);
      audio?.play('miss');
      announce(state.message?.text ?? 'Miss.');
    } else if (event.type === 'level') {
      effects.popup(`LEVEL ${event.level}`, 640, 290, COLORS.arc, 46);
      effects.popup(`Faster torch. ${event.minLength}+ letters.`, 640, 336, COLORS.arc, 22);
      audio?.play('level');
    } else if (event.type === 'cut') {
      audio?.play('cut');
      announce(state.message?.text ?? 'Cut.');
    } else if (event.type === 'low') {
      audio?.play('low');
    } else if (event.type === 'over') {
      effects.shake(10, 0.4);
      audio?.play('over');
      announce(`The torch went out. Score ${state.score}.`);
    } else if (event.type === 'type') {
      audio?.play('type');
    } else if (event.type === 'erase') {
      audio?.play('erase');
    } else if (event.type === 'start') {
      audio?.play('start');
    }
  }
  state.events.length = 0;
}

function announce(message) {
  status.textContent = message;
}

function runShot(name) {
  const scene = stageShot(name, game);
  game.state.events.length = 0;
  if (name === 'title') game.state.phase = PHASE_TITLE;
  let painted = 0;
  function paint() {
    painted += 1;
    if (painted === 2 && scene.sparks) {
      // Show the welding moment of the last word: sparks mid-flight and its points rising.
      const fixed = createRandom(7);
      const at = renderer.weldPoint(game.state);
      effects.burst(at.seamX, at.y - 30, 36, 0.8, fixed);
      effects.popup(`+${scene.points}`, at.endX + 50, at.y, COLORS.seamTop, 40);
      effects.update(0.14);
    }
    renderer.draw(game.state, { time: 0.3, hover: null, muted: false, effects });
    if (painted < 3) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const state = game.state;
  state.best = Number.parseInt(readStored(BEST_KEY, '0'), 10) || 0;
  const audio = createAudio(readStored(MUTE_KEY, '0') === '1');
  let hover = null;
  let accumulator = 0;
  let last = performance.now();
  let time = 0;
  let overAt = 0;

  function begin() {
    effects.clear();
    renderer.resetCamera();
    game.start();
    accumulator = 0;
  }

  function confirm() {
    if (state.phase === PHASE_TITLE) begin();
    else if (state.phase === PHASE_PAUSED) game.resume();
    else if (state.phase === PHASE_OVER && time - overAt > OVER_GUARD) begin();
  }

  attachInput(canvas, renderer.toBoard, {
    letter(ch) {
      audio.unlock();
      if (state.phase === PHASE_PAUSED && ch === 'r') begin();
      else game.typeLetter(ch);
    },
    erase: () => game.erase(),
    weld() {
      audio.unlock();
      game.weld();
    },
    enter() {
      audio.unlock();
      if (state.phase === PHASE_PLAY) game.weld();
      else confirm();
    },
    cut: () => game.cut(),
    confirm() {
      audio.unlock();
      if (state.phase !== PHASE_PLAY) confirm();
    },
    pause() {
      if (state.phase === PHASE_PLAY) game.pause();
      else if (state.phase === PHASE_PAUSED) game.resume();
    },
    mute() {
      audio.unlock();
      writeStored(MUTE_KEY, audio.toggleMute() ? '1' : '0');
    },
    hover(id) {
      hover = id;
      canvas.style.cursor = id ? 'pointer' : 'default';
    },
  });

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    time += dt;
    accumulator += dt;
    while (accumulator >= STEP) {
      game.tick(STEP);
      accumulator -= STEP;
    }
    if (state.phase === PHASE_OVER && overAt < 0) overAt = time;
    if (state.phase !== PHASE_OVER) overAt = -1;
    if (state.events.some((e) => e.type === 'over')) writeStored(BEST_KEY, String(state.best));
    react(audio);
    effects.update(dt);
    renderer.draw(state, { time, hover, muted: audio.isMuted(), effects });
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) game.pause();
  });

  window.__weld = game;
  announce('Weld. Press Enter or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
