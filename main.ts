// PricePulse BF entry point for black-friday-deal-finder-01 (Node 22+ standard library only).
// Copies static app/ and real browser screenshots/ to /output (or MAKEFUN_OUTPUT_DIR)
// and emits dossier.json via the unchanged vendored makefun-frontend.ts builder.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outputDir, { recursive: true });
cpSync(join(repoRoot, 'app'), join(outputDir, 'app'), { recursive: true });

const screenshotsSrc = join(repoRoot, 'screenshots');
const screenshotsDest = join(outputDir, 'screenshots');
mkdirSync(screenshotsDest, { recursive: true });
if (existsSync(screenshotsSrc)) {
  cpSync(screenshotsSrc, screenshotsDest, { recursive: true });
}

const dossierBytes = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
});

writeFileSync(join(outputDir, 'dossier.json'), dossierBytes);
