// STAR HARVEST — the entrypoint for make.fun's "Make the best arcade game".
// Node 22, standard library only. It copies the playable game and its
// screenshots beside this file into the output directory and writes the
// dossier (dossier.json) the judge reads, using the vendored make.fun
// library. Run it locally with MAKEFUN_OUTPUT_DIR set to a scratch folder:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  buildDossier,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps: at most 4 screenshots, each at most 256 KiB;
// the game tree at most 993 files and 48 MiB in all.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: DOSSIER_MAX_BYTES },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  const shots = readdirSync(join(out, 'screenshots'))
    .filter((name) => !name.startsWith('.'))
    .sort();
  const gameFiles = countFiles(join(out, 'game'));
  console.log(
    `star-harvest: dossier written — ${shots.length} screenshot(s), ${gameFiles} game file(s)`,
  );
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`star-harvest: no dossier.json written: ${err.message}`);
  console.error(reportProblems(out));
  process.exitCode = 1;
}

// A plain count of the files under a directory, for the success line.
function countFiles(dir: string): number {
  let n = 0;
  const stack = [dir];
  while (stack.length > 0) {
    const cur = stack.pop()!;
    for (const entry of readdirSync(cur, { withFileTypes: true })) {
      if (entry.isDirectory()) stack.push(join(cur, entry.name));
      else n++;
    }
  }
  return n;
}

// Best-effort list of what would make buildDossier refuse, so a local run
// shows every problem at once instead of one at a time.
function reportProblems(dir: string): string {
  const found: string[] = [];
  const gameDir = join(dir, 'game');
  if (!existsSync(join(gameDir, 'index.html'))) {
    found.push('  dossier: game/index.html is missing (the page a browser opens)');
  }
  const shotsDir = join(dir, 'screenshots');
  if (!existsSync(shotsDir)) {
    found.push('  dossier: screenshots/ is missing');
  } else {
    const shots = readdirSync(shotsDir)
      .filter((name) => !name.startsWith('.'))
      .sort();
    if (shots.length === 0) found.push('  dossier: screenshots/ holds no image');
    if (shots.length > DOSSIER_MAX_IMAGES) {
      found.push(`  dossier cap: screenshots/ has ${shots.length} files (max ${DOSSIER_MAX_IMAGES})`);
    }
    for (const name of shots) {
      const bytes = lstatSync(join(shotsDir, name)).size;
      if (bytes > DOSSIER_MAX_BYTES) {
        found.push(`  dossier cap: screenshots/${name} is ${bytes} bytes (max ${DOSSIER_MAX_BYTES})`);
      }
    }
  }
  return found.length > 0
    ? ['star-harvest: problems found:', ...found].join('\n')
    : 'star-harvest: (no further detail — see the message above)';
}
