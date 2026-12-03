// The words a chain starts from, and what a cut hands the player: common words with friendly
// endings, so the first weld is always easy and the hard part is the player's own choice.
const SEED_WORDS = [
  'planet', 'stone', 'garden', 'silver', 'market', 'winter', 'basket', 'candle', 'forest', 'harbor',
  'rocket', 'castle', 'pencil', 'ticket', 'meadow', 'island', 'butter', 'carpet', 'shadow', 'mirror',
  'tunnel', 'button', 'pirate', 'velvet', 'saddle', 'lemon', 'river', 'tiger', 'cabin', 'magnet',
  'orange', 'pillar', 'hammer', 'monster', 'ladder', 'rabbit', 'helmet', 'cotton', 'anchor', 'parent',
  'spider', 'thunder', 'marble', 'pocket', 'singer', 'banner', 'dragon', 'tablet', 'violet', 'copper',
  'rodent', 'spinner', 'trumpet', 'lantern', 'printer', 'blanket', 'corner', 'player', 'border', 'master',
  'stable', 'cradle', 'jacket', 'temper', 'wander', 'feather', 'leather', 'sister', 'plaster', 'barter',
  'charter', 'ballet', 'puppet', 'sonnet', 'bonnet', 'rattle', 'kettle', 'needle', 'bottle', 'carton',
];

/** A seed word for this chain that is not in `used`. */
export function pickSeed(random, used) {
  for (let tries = 0; tries < 40; tries += 1) {
    const word = SEED_WORDS[Math.floor(random() * SEED_WORDS.length)];
    if (!used.has(word)) return word;
  }
  return SEED_WORDS.find((word) => !used.has(word)) ?? 'planet';
}
