// Hearth & Ledger — the hand-in program for the household budget bounty.
// It is a plain Node 22 program (standard library only) that the grader runs
// twice: each run must write the same bytes to /output.
//
// What it does:
//   1. copies the whole static site (app/) into the output directory,
//   2. copies the screenshots the maker took of the site running,
//   3. writes dossier.json — the summary the judge reads — with the kit's
//      vendored buildDossier helper, which must stay byte-identical to the
//      copy the kit shipped (vendor/makefun-frontend.ts is untouched).
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The site itself: plain files under app/, served as-is by any static server.
mkdirSync(outDir, { recursive: true });
cpSync(join(repoRoot, 'app'), join(outDir, 'app'), { recursive: true });

// Screenshots of the site running in a browser (the first by name is the cover).
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

// The dossier, built from exactly what was copied above, under the scorer's
// own caps: at most 4 screenshots of 256 KiB, app/ at most 993 files and
// 16 MiB, the dossier text at most 160 KiB.
writeFileSync(
  join(outDir, 'dossier.json'),
  buildDossier(outDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    app_max_files: 993,
    app_max_bytes: 16777216,
  }),
);
