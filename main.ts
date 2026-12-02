// main.ts — the hand-in program for TERAS RALLY (Node 22, stdlib only).
//
// It copies this repository's game/ and screenshots/ into the output
// directory (/output in the grader, or $MAKEFUN_OUTPUT_DIR locally) and
// writes /output/dossier.json with buildDossier from vendor/makefun-game.ts,
// the kit's library. Run it locally with:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';
import { DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps for this bounty: the dossier text is capped at 160 KiB,
// at most 4 screenshots of 256 KiB each, game/ at most 993 entries and
// 48 MiB, and no path under game/ longer than 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(outputDir, { recursive: true });

// Pre-flight: refuse to hand in a half-built entry instead of letting the
// grader be the first to notice a missing game or an empty screenshots/.
if (!existsSync(join(repoRoot, 'game', 'index.html'))) {
  console.error('refused: game/index.html is missing');
  process.exitCode = 1;
  process.exit(1);
}
const shotFiles = existsSync(join(repoRoot, 'screenshots'))
  ? readdirSync(join(repoRoot, 'screenshots')).filter((name) => !name.startsWith('.'))
  : [];
if (shotFiles.length < 3 || shotFiles.length > 4) {
  console.error(`refused: screenshots/ holds ${shotFiles.length} images (need 3 or 4)`);
  process.exitCode = 1;
  process.exit(1);
}

cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
}

try {
  const dossier = buildDossier(outputDir, caps);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  const gameBytes = treeBytes(join(outputDir, 'game'));
  console.log(`wrote ${join(outputDir, 'dossier.json')} (${dossier.length} bytes); game/ is ${gameBytes} bytes, ${shotFiles.length} screenshots`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`dossier refused: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}

// Total bytes under a directory, files only, for the hand-in summary line.
function treeBytes(dir: string): number {
  let total = 0;
  const stack = [dir];
  while (stack.length > 0) {
    const current = stack.pop()!;
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const path = join(current, entry.name);
      if (entry.isDirectory()) stack.push(path);
      else if (entry.isFile()) total += statSync(path).size;
    }
  }
  return total;
}
