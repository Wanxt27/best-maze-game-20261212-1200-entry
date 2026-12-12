// LABIRIN SENJA — hand-in program for the make.fun maze bounty.
// Copies game/ and screenshots/ into the output directory and writes
// dossier.json with the kit's buildDossier, byte for byte as the gate rebuilds it.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function clearKnownContents(dir: string): void {
  // Never remove the output directory itself: in the grader it is a mount point.
  for (const name of ['game', 'screenshots', 'dossier.json']) {
    const target = join(dir, name);
    if (existsSync(target)) rmSync(target, { recursive: true, force: true });
  }
}

function copyTree(name: string): void {
  cpSync(join(repoRoot, name), join(outputDir, name), { recursive: true });
}

mkdirSync(outputDir, { recursive: true });
clearKnownContents(outputDir);
copyTree('game');
copyTree('screenshots');

const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outputDir, 'dossier.json'), dossier);

// Verify the hand-in before declaring success: the page, its scripts and
// exactly four screenshots must be present and non-empty in the output.
function verifyOutput(): void {
  const required = [
    join(outputDir, 'game', 'index.html'),
    join(outputDir, 'game', 'src', 'main.js'),
    join(outputDir, 'dossier.json'),
  ];
  for (const file of required) {
    if (!existsSync(file) || statSync(file).size === 0) {
      throw new Error(`labirin-senja: hand-in is missing or empty: ${file}`);
    }
  }
  const shots = readdirSync(join(outputDir, 'screenshots'))
    .filter((name) => /\.(?:jpe?g|png)$/i.test(name));
  if (shots.length !== 4) {
    throw new Error(`labirin-senja: expected 4 screenshots in the output, found ${shots.length}`);
  }
  for (const shot of shots) {
    const size = statSync(join(outputDir, 'screenshots', shot)).size;
    if (size === 0 || size > 262144) {
      throw new Error(`labirin-senja: screenshot ${shot} is ${size} bytes, outside 1..262144`);
    }
  }
}
verifyOutput();
console.log(`labirin-senja: wrote game/, screenshots/ and dossier.json (${dossier.length} bytes) to ${outputDir}`);
