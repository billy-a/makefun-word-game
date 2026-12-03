// The screenshot scenes behind ?shot=title|play|miss|over. Each one plays real words through the
// real game (typeLetter, weld, tick), so every frame is one a player could reach.
import { STEP } from './config.js';

/** Type `word` and weld it after `seconds` of play. */
function playWord(game, word, seconds) {
  for (let t = 0; t < seconds; t += STEP) game.tick(STEP);
  for (const letter of word) game.typeLetter(letter);
  game.weld();
}

/** Stage the named scene on `game`; returns what the effects should show on top. */
export function stageShot(name, game) {
  const state = game.state;
  if (name === 'play' || name === 'miss') {
    game.start('carpet');
    playWord(game, 'petal', 3.2);
    playWord(game, 'album', 4.1);
    playWord(game, 'umpire', 2.6);
    if (name === 'miss') {
      for (let t = 0; t < 2.4; t += STEP) game.tick(STEP);
      // RAPID starts with no ending of UMPIRE: the weld fails, the tiles stay red and the reason shows.
      for (const letter of 'rapid') game.typeLetter(letter);
      game.weld();
      return { sparks: false };
    }
    for (let t = 0; t < 1.1; t += STEP) game.tick(STEP);
    for (const letter of 'real') game.typeLetter(letter);
    return { sparks: true, points: state.lastWeld.points };
  }
  if (name === 'over') {
    state.best = 0;
    game.start('planet');
    playWord(game, 'etch', 3);
    playWord(game, 'charm', 4.4);
    playWord(game, 'armor', 3.9);
    playWord(game, 'order', 6.2);
    playWord(game, 'derby', 5.1);
    while (state.phase === 'play') game.tick(STEP);
    return { sparks: false };
  }
  return { sparks: false };
}
