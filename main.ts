// TIDEBREAK — make.fun hand-in entrypoint.
//
// What this program does: it assembles the competition entry in an output
// directory and writes the dossier the scorer checks. It copies the playable
// game (game/) and the renders (screenshots/) from this repository into the
// output directory, then asks ./vendor/makefun-game.ts (buildDossier) to write
// dossier.json (schema makefun/dossier/v1) from exactly those copied files,
// so the dossier always describes what is handed in.
//
// How to run it outside the grader (Node 22, no build, no install — the
// standard library only; the .ts files run as-is under `node main.ts`):
//
//   node main.ts
//       Writes the entry to /output (game/, screenshots/, dossier.json).
//
//   MAKEFUN_OUTPUT_DIR=/tmp/tidebreak-out node main.ts
//       Writes the entry to that directory instead.
//
// The grader runs the same command with its own MAKEFUN_OUTPUT_DIR and
// compares the dossier.json it gets against what buildDossier writes from
// the handed-in game/ and screenshots/, so this program never edits the
// dossier text itself: it only copies files and hands the output directory
// to buildDossier.
//
// When buildDossier refuses the entry it throws DossierError and no
// dossier.json is written. This program then prints why, plus its own
// checklist of every specific rejection it can find in the copied files
// (game/ present, its file count and total bytes, game/index.html present
// and its size, screenshots/ present, its file count, each file's name,
// size and PNG/JPEG magic bytes), and exits non-zero. Any other error is
// rethrown.

import { buildDossier, DossierError, DOSSIER_SCHEMA, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts';
import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** The repository this file lives in (main.ts sits at its root). */
const REPO_DIR = dirname(fileURLToPath(import.meta.url));

/** Where the entry is assembled: MAKEFUN_OUTPUT_DIR when set, /output otherwise. */
const OUT_DIR = process.env.MAKEFUN_OUTPUT_DIR || '/output';

/** The bounty's caps (gate.json), as buildDossier expects them. */
const TEXT_MAX_BYTES = 163840;
const SCREENSHOTS_MAX = 4;
const SCREENSHOTS_MAX_BYTES = 262144;
const GAME_MAX_FILES = 993;
const GAME_MAX_BYTES = 50331648;

const CAPS: DossierCaps = {
  text_max_bytes: TEXT_MAX_BYTES,
  screenshots: { max: SCREENSHOTS_MAX, max_bytes: SCREENSHOTS_MAX_BYTES },
  game_max_files: GAME_MAX_FILES,
  game_max_bytes: GAME_MAX_BYTES,
  game_path_max_bytes: GAME_PATH_MAX_BYTES,
};

/** A screenshot file's name: letters, digits and . _ -, 1 to 128 characters, not starting with . or -. */
const IMAGE_NAME = /^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/;

/** A file's first bytes: PNG's 8-byte signature, JPEG's 3-byte SOI marker. */
const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const JPEG_MAGIC = [0xff, 0xd8, 0xff];

const startsWith = (bytes: Uint8Array, magic: readonly number[]): boolean =>
  bytes.length >= magic.length && magic.every((b, i) => bytes[i] === b);

/**
 * Every specific rejection this program can find in the assembled output
 * directory, as one line each: game/ present or not, its file and directory
 * count and total bytes, any over-long path or symbolic link, game/index.html
 * present and its size, screenshots/ present or not, its file count, and
 * each screenshot's name, size and PNG/JPEG magic bytes. A line is only
 * added for something actually wrong, so an empty list means the hand-in
 * checks found nothing and the refusal came from buildDossier alone.
 */
function diagnose(outDir: string): string[] {
  const problems: string[] = [];
  const gameDir = join(outDir, 'game');

  let gameStat;
  try {
    gameStat = lstatSync(gameDir);
  } catch {
    gameStat = null;
  }
  if (gameStat === null) {
    problems.push('game/: no such directory in the output (an entry hands in game/ with index.html at its root)');
  } else if (!gameStat.isDirectory()) {
    problems.push('game/: not a directory (an entry hands in game/ as a directory of static files)');
  } else {
    let files = 0;
    let dirs = 0;
    let bytes = 0;
    const stack: string[] = [''];
    while (stack.length > 0) {
      const rel = stack.pop()!;
      let entries;
      try {
        entries = readdirSync(rel === '' ? gameDir : join(gameDir, rel), { withFileTypes: true });
      } catch {
        problems.push(`game/${rel === '' ? '' : `${rel}/`}: cannot be read`);
        continue;
      }
      for (const entry of entries) {
        const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
        const pathBytes = Buffer.byteLength(path, 'utf8');
        if (pathBytes > GAME_PATH_MAX_BYTES) {
          problems.push(`game/${path}: a path of ${pathBytes} bytes, over the ${GAME_PATH_MAX_BYTES} allowed`);
        }
        let st;
        try {
          st = lstatSync(join(gameDir, path));
        } catch {
          problems.push(`game/${path}: cannot be read`);
          continue;
        }
        if (st.isDirectory()) {
          dirs++;
          stack.push(path);
        } else if (st.isFile()) {
          files++;
          bytes += st.size;
        } else {
          problems.push(`game/${path}: a symbolic link or special file (game/ holds plain files and directories only)`);
        }
      }
    }
    const count = files + dirs;
    if (count > GAME_MAX_FILES) {
      problems.push(`game/: holds ${count} files and directories, over the ${GAME_MAX_FILES} allowed`);
    }
    if (bytes > GAME_MAX_BYTES) {
      problems.push(`game/: its files come to ${bytes} bytes, over the ${GAME_MAX_BYTES} allowed`);
    }
    const indexPath = join(gameDir, 'index.html');
    let indexStat;
    try {
      indexStat = lstatSync(indexPath);
    } catch {
      indexStat = null;
    }
    if (indexStat === null) {
      problems.push('game/index.html: no such file (a game is a directory of static files, its index.html at its root)');
    } else if (!indexStat.isFile()) {
      problems.push('game/index.html: not a file');
    } else if (indexStat.size > INDEX_HTML_MAX_BYTES) {
      problems.push(`game/index.html: ${indexStat.size} bytes, over the ${INDEX_HTML_MAX_BYTES} a page may be`);
    }
  }

  const shotsDir = join(outDir, 'screenshots');
  let shotsStat;
  try {
    shotsStat = lstatSync(shotsDir);
  } catch {
    shotsStat = null;
  }
  if (shotsStat === null) {
    problems.push('screenshots/: no such directory (an entry hands in 3 or 4 renders of its game, the first by name the cover)');
  } else if (!shotsStat.isDirectory()) {
    problems.push('screenshots/: not a directory');
  } else {
    let names: string[] = [];
    try {
      names = readdirSync(shotsDir, { withFileTypes: true })
        .filter((e) => e.isFile() && !e.name.startsWith('.'))
        .map((e) => e.name)
        .sort();
    } catch {
      problems.push('screenshots/: cannot be read');
    }
    if (names.length === 0) {
      problems.push('screenshots/: holds no image (the first is the cover)');
    }
    if (names.length > SCREENSHOTS_MAX) {
      problems.push(`screenshots/: holds ${names.length} files, over the ${SCREENSHOTS_MAX} allowed`);
    }
    for (const name of names) {
      const shown = `screenshots/${name}`;
      if (!IMAGE_NAME.test(name)) {
        problems.push(`${shown}: an invalid name (letters, digits and . _ -, 1 to 128 characters, not starting with . or -)`);
      }
      let shot: Buffer;
      try {
        shot = readFileSync(join(shotsDir, name));
      } catch {
        problems.push(`${shown}: cannot be read`);
        continue;
      }
      if (shot.length > SCREENSHOTS_MAX_BYTES) {
        problems.push(`${shown}: ${shot.length} bytes, over the ${SCREENSHOTS_MAX_BYTES} allowed`);
      }
      if (!startsWith(shot, PNG_MAGIC) && !startsWith(shot, JPEG_MAGIC)) {
        problems.push(`${shown}: neither a PNG nor a JPEG (its first bytes match neither signature)`);
      }
    }
  }

  if (problems.length === 0) {
    problems.push('(no specific rejection found by these checks — the refusal is in the DossierError above, for example the text cap)');
  }
  return problems;
}

function main(): void {
  mkdirSync(OUT_DIR, { recursive: true });

  const repoGame = join(REPO_DIR, 'game');
  if (existsSync(repoGame)) {
    cpSync(repoGame, join(OUT_DIR, 'game'), { recursive: true });
  }
  mkdirSync(join(OUT_DIR, 'screenshots'), { recursive: true });
  const repoShots = join(REPO_DIR, 'screenshots');
  if (existsSync(repoShots)) {
    cpSync(repoShots, join(OUT_DIR, 'screenshots'), { recursive: true });
  }

  let dossier: Uint8Array;
  try {
    dossier = buildDossier(OUT_DIR, CAPS);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error('dossier.json was NOT written: buildDossier refused the entry.');
      console.error(`DossierError${err.limit === null ? '' : ` (limit: ${err.limit})`}: ${err.message}`);
      console.error('Specific rejections found in the assembled output:');
      for (const problem of diagnose(OUT_DIR)) {
        console.error(`  - ${problem}`);
      }
      process.exitCode = 1;
      return;
    }
    throw err;
  }

  const dossierPath = join(OUT_DIR, 'dossier.json');
  writeFileSync(dossierPath, dossier);
  const doc = JSON.parse(new TextDecoder('utf-8').decode(dossier)) as { schema?: unknown };
  if (doc.schema !== DOSSIER_SCHEMA) {
    throw new Error(`dossier.json has schema ${JSON.stringify(doc.schema)}, expected ${DOSSIER_SCHEMA}`);
  }
  console.log(`Wrote ${dossierPath} (${dossier.length} bytes, schema ${DOSSIER_SCHEMA}).`);
}

main();
