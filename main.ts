// Hands in Weld, a word chain game (Node 22, standard library only). The game is game/, static
// files a desktop browser plays offline. This program copies game/ and screenshots/ to /output
// (MAKEFUN_OUTPUT_DIR outside the grader) and writes /output/dossier.json with the make.fun library.
//
// Play it locally: `node serve.ts`, then open http://localhost:8080.
// Hand it in locally: MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The gate scorer's caps: 4 screenshots of at most 256 KiB, 993 entries and 48 MiB under game/,
// paths of at most 1000 bytes, and a dossier text of at most 160 KiB.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

/** Each screenshot over the byte cap, named, so a failed hand-in says which file to shrink. */
function oversizedShots(): string[] {
  const dir = join(out, 'screenshots');
  return readdirSync(dir)
    .filter((name) => !name.startsWith('.') && statSync(join(dir, name)).size > caps.screenshots!.max_bytes!)
    .map((name) => `screenshots/${name} is ${statSync(join(dir, name)).size} bytes (max ${caps.screenshots!.max_bytes})`);
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  for (const line of oversizedShots()) console.error(`  ${line}`);
  process.exitCode = 1;
}
