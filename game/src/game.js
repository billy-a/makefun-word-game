// The game itself, with no drawing: the chain of welded words, the torch, the score and the
// level. Input calls typeLetter, erase, weld and cut; the loop calls tick. Every change that the
// player should see or hear is pushed to `events` for the effects and the audio to read.
import { RULES, TORCH } from './config.js';
import { describeMiss, judgeWeld, seamsOf } from './splice.js';
import { describeScore, drainAt, minLengthAt, refuelFor, scoreWeld } from './scoring.js';
import { pickSeed } from './seeds.js';

export const PHASE_TITLE = 'title';
export const PHASE_PLAY = 'play';
export const PHASE_PAUSED = 'paused';
export const PHASE_OVER = 'over';

export function createGame(random, dictionary) {
  const state = {
    phase: PHASE_TITLE,
    chain: [],
    used: new Set(),
    typed: '',
    fuel: TORCH.start,
    score: 0,
    level: 1,
    welds: 0,
    clock: 0,
    lastWeldAt: 0,
    bestSeam: null,
    longest: '',
    message: null,
    lastWeld: null,
    ladder: [],
    hints: [],
    best: 0,
    newBest: false,
    events: [],
  };

  function last() {
    return state.chain[state.chain.length - 1].word;
  }

  function minLength() {
    return minLengthAt(state.level);
  }

  /** Each seam `word` offers, its multiplier and how many words could weld onto it. */
  function ladderFor(word, shortest) {
    return seamsOf(word).map((seam) => ({
      seam,
      k: seam.length,
      count: dictionary.countStartingWith(seam, Math.max(shortest, seam.length + 1)),
    }));
  }

  function buildLadder() {
    state.ladder = ladderFor(last(), minLength());
  }

  // The title card's example ladder, counted from the real word list.
  state.exampleLadder = ladderFor('charm', minLengthAt(1));

  function say(text, kind) {
    state.message = { text, kind, at: state.clock };
  }

  /** Begin a chain, from `seedWord` when given (the screenshot scenes), else a random seed. */
  function start(seedWord) {
    state.chain = [];
    state.used = new Set();
    const seed = seedWord ?? pickSeed(random, state.used);
    state.chain.push({ word: seed, k: 0, cut: false });
    state.used.add(seed);
    state.typed = '';
    state.fuel = TORCH.start;
    state.score = 0;
    state.level = 1;
    state.welds = 0;
    state.clock = 0;
    state.lastWeldAt = 0;
    state.bestSeam = null;
    state.longest = '';
    state.lastWeld = null;
    state.hints = [];
    state.newBest = false;
    state.phase = PHASE_PLAY;
    say(`Start a word with the end of ${seed.toUpperCase()}.`, 'info');
    buildLadder();
    state.events.push({ type: 'start' });
  }

  function typeLetter(letter) {
    if (state.phase !== PHASE_PLAY || state.typed.length >= RULES.maxWordLength) return;
    state.typed += letter.toLowerCase();
    state.events.push({ type: 'type' });
  }

  function erase() {
    if (state.phase !== PHASE_PLAY || state.typed.length === 0) return;
    state.typed = state.typed.slice(0, -1);
    state.events.push({ type: 'erase' });
  }

  function burn(seconds) {
    state.fuel = Math.max(0, state.fuel - seconds);
    if (state.fuel === 0) end();
  }

  function weld() {
    if (state.phase !== PHASE_PLAY || state.typed.length === 0) return;
    const word = state.typed;
    const from = last();
    const verdict = judgeWeld(from, word, minLength(), state.used, dictionary);
    if (!verdict.ok) {
      say(`${describeMiss(verdict.miss, word, from, minLength())} -${TORCH.missCost}s`, 'bad');
      state.events.push({ type: 'miss', miss: verdict.miss });
      burn(TORCH.missCost);
      return;
    }
    const quick = state.clock - state.lastWeldAt <= RULES.quickWindow;
    const result = scoreWeld(word, verdict.k, quick);
    state.score += result.points;
    state.fuel = Math.min(TORCH.max, state.fuel + refuelFor(word, verdict.k));
    state.chain.push({ word, k: verdict.k, cut: false });
    state.used.add(word);
    state.typed = '';
    state.welds += 1;
    state.lastWeldAt = state.clock;
    if (state.bestSeam === null || verdict.k > state.bestSeam.k || (verdict.k === state.bestSeam.k && result.points > state.bestSeam.points)) {
      state.bestSeam = { k: verdict.k, from, word, seam: word.slice(0, verdict.k), points: result.points };
    }
    if (word.length > state.longest.length) state.longest = word;
    state.lastWeld = { word, points: result.points, line: describeScore(word, result), k: verdict.k, at: state.clock };
    say(`+${result.points}  ${describeScore(word, result)}`, 'good');
    state.events.push({ type: 'weld', k: verdict.k, points: result.points, quick });
    if (state.welds % RULES.weldsPerLevel === 0) {
      state.level += 1;
      state.events.push({ type: 'level', level: state.level, minLength: minLength() });
      say(`+${result.points}  ${describeScore(word, result)}.  Level ${state.level}!`, 'good');
    }
    buildLadder();
  }

  /** Cut the chain: a fresh seed word for a price in fuel, when the last word is a dead end. */
  function cut() {
    if (state.phase !== PHASE_PLAY) return;
    const seed = pickSeed(random, state.used);
    state.chain.push({ word: seed, k: 0, cut: true });
    state.used.add(seed);
    state.typed = '';
    say(`Cut. New word: ${seed.toUpperCase()}. That cost ${TORCH.cutCost} seconds.`, 'info');
    state.events.push({ type: 'cut' });
    buildLadder();
    burn(TORCH.cutCost);
  }

  function end() {
    if (state.phase === PHASE_OVER) return;
    state.phase = PHASE_OVER;
    const from = last();
    // Every seam the last word offered, longest first, with common words that would have fit.
    state.hints = ladderFor(from, minLength())
      .reverse()
      .map((option) => ({ ...option, words: dictionary.hintsStartingWith(option.seam, minLength(), state.used, 3) }));
    if (state.score > state.best) {
      state.best = state.score;
      state.newBest = state.score > 0;
    }
    state.events.push({ type: 'over' });
  }

  function tick(dt) {
    if (state.phase !== PHASE_PLAY) return;
    state.clock += dt;
    const before = state.fuel;
    burn(dt * drainAt(state.level));
    if (before > TORCH.lowWarning && state.fuel <= TORCH.lowWarning && state.phase === PHASE_PLAY) state.events.push({ type: 'low' });
  }

  function pause() {
    if (state.phase === PHASE_PLAY) state.phase = PHASE_PAUSED;
  }

  function resume() {
    if (state.phase === PHASE_PAUSED) state.phase = PHASE_PLAY;
  }

  return { state, start, typeLetter, erase, weld, cut, tick, pause, resume, last, minLength };
}
