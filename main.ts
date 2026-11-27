// token-radar-01 entry: reads the sealed snapshot, ranks pre-token protocols by an implied value, writes
// the board, the page data and the dossier the judge reads. Node 22, standard library only.
//
// Outside the grader's container MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input ../input/snapshot.json

import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { boardIssue, buildRadar, dataScript, parseSnapshot } from './lib/model.ts';
import { buildDossier } from './vendor/makefun-board.ts';

const repo = fileURLToPath(new URL('.', import.meta.url));
const TEXT_CAP = 65_536;
const SHOT_CAP = { max: 4, max_bytes: 524_288 };
const NAME_RULE = /^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/;

/** `--name value` or `--name=value`, else the fallback. */
function opt(name: string, fallback: string): string {
  const at = process.argv.indexOf(`--${name}`);
  if (at >= 0 && at + 1 < process.argv.length) return process.argv[at + 1] as string;
  const eq = process.argv.find((a) => a.startsWith(`--${name}=`));
  return eq === undefined ? fallback : eq.slice(name.length + 3);
}

const input = opt('input', '/input');
const snapshotPath = input.endsWith('.json') ? input : join(input, 'snapshot.json');
if (!existsSync(snapshotPath)) {
  process.stderr.write(`no snapshot at ${snapshotPath}: pass --input <file|dir>\n`);
  process.exit(2);
}
const out = opt('output', process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

// Score before touching the output tree, so a refused board leaves nothing half-written.
const snapshot = parseSnapshot(readFileSync(snapshotPath, 'utf8'));
const { board, radar } = buildRadar(snapshot);
const issue = boardIssue(board, snapshot);
if (issue !== null) {
  process.stderr.write(`the board the gate would refuse: ${issue}\n`);
  process.exit(1);
}

const uncovered = snapshot.watchlist.filter((s) => !board.some((r) => r.slug === s)).length;
if (uncovered > 0) process.stderr.write(`coverage: ${uncovered} watchlist slugs missing\n`);

mkdirSync(out, { recursive: true });

/** Copy a directory's regular, non-dotted files into `to`; returns the names copied. */
function mirror(from: string, to: string): string[] {
  if (!existsSync(from)) return [];
  mkdirSync(to, { recursive: true });
  const copied: string[] = [];
  for (const name of readdirSync(from)) {
    if (name.startsWith('.') || name.startsWith('-')) continue;
    const src = join(from, name);
    if (!statSync(src).isFile()) continue;
    copyFileSync(src, join(to, name));
    copied.push(name);
  }
  return copied;
}

writeFileSync(join(out, 'board.json'), `${JSON.stringify({ rows: board })}\n`);
writeFileSync(join(out, 'data.js'), dataScript(radar));
mirror(join(repo, 'dashboard'), join(out, 'dashboard'));

const shots = mirror(join(repo, 'screenshots'), join(out, 'screenshots'));
if (shots.length < 3) {
  process.stderr.write(`screenshots/ holds ${shots.length}: hand in 3, the board, a detail and a filtered view\n`);
  process.exit(1);
}
for (const name of shots) {
  if (!NAME_RULE.test(name)) {
    process.stderr.write(`screenshots/${name}: letters, digits and . _ - only, 1 to 128 characters\n`);
    process.exit(1);
  }
}

// The dossier last: the scorer rebuilds it from this tree and compares every byte.
writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, { text_max_bytes: TEXT_CAP, screenshots: SHOT_CAP, dashboard: { max_files: 400, max_bytes: 4_194_304 } }),
);

process.stdout.write(
  `token radar: ${snapshot.protocols.length} protocols, ${snapshot.watchlist.length} watchlist, ` +
    `${board.length} rows (${radar.early_size} early, ${radar.live_size} live aside)\n`,
);
