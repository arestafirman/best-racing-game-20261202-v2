// Neon Rain — hand-in program for best-racing-game-20261202-2000.
// Copies game/ and screenshots/ from this repository into the output
// directory and writes dossier.json there with buildDossier from the
// vendored kit module. Written by hand in this session (no starter copy).
// Run: MAKEFUN_OUTPUT_DIR=out node main.ts   (or /output in the grader)
import { buildDossier } from "./vendor/makefun-game.ts";
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? "/output");

// Caps from the competition kit: dossier text 160 KiB, at most 4 shots of
// 256 KiB each, game/ at most 993 entries / 48 MiB.
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

function emptyDirContents(dir: string): void {
  // Clear only the CONTENTS of the output directory, never the directory
  // itself: as the grader user the directory itself is not removable.
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
    return;
  }
  for (const entry of readdirSync(dir)) {
    rmSync(join(dir, entry), { recursive: true, force: true });
  }
}

function main(): void {
  emptyDirContents(outDir);
  cpSync(join(repoRoot, "game"), join(outDir, "game"), { recursive: true });
  cpSync(join(repoRoot, "screenshots"), join(outDir, "screenshots"), { recursive: true });
  const dossier = buildDossier(outDir, CAPS);
  writeFileSync(join(outDir, "dossier.json"), dossier);
  console.log("Neon Rain: wrote " + outDir + " (dossier " + dossier.length + " bytes)");
}

main();
