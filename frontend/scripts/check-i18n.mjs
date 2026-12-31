// Fails (exit 1) when a UI string used in the code has no German translation.
//
//   npm run i18n:check
//
// It looks for the patterns the app uses to translate text:
//   {{ 'Text' | t }}            template pipe
//   {{ (a ? 'A' : 'B') | t }}   conditional text
//   t('Text')                   code (this.i18n.t / local `t`)
//   label: 'Text'               option / navigation / metric labels
// plus the enum values that are shown as chips (see ENUM_VALUES).

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../src/app/', import.meta.url));
const LIT = String.raw`'((?:[^'\\\n]|\\.)*)'`;

/** Strings that are intentionally identical in both languages. */
const SAME_IN_BOTH = new Set(['LittleHeart', 'SpO₂', 'Dr. Weber', 'Hebamme']);

const ENUM_VALUES = [
  'doctor', 'hebamme', 'therapy', 'other',
  'cardiology', 'feeding', 'growth', 'medication', 'general',
  'open', 'asked', 'all',
  'echo', 'bloodwork', 'discharge', 'imaging',
  'motor', 'social',
  'mild', 'moderate', 'severe',
  'pending', 'overdue', 'given', 'skipped',
];

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) yield* walk(path);
    else if (/\.(ts|html)$/.test(name) && !name.endsWith('translations.ts') && !name.endsWith('.spec.ts')) yield path;
  }
}

const used = new Map(); // key -> first file that uses it
const add = (key, file) => {
  const k = key.replaceAll("\\'", "'");
  if (!used.has(k)) used.set(k, file);
};
const each = (pattern, text, fn) => {
  for (const m of text.matchAll(new RegExp(pattern, 'g'))) fn(m);
};

for (const file of walk(ROOT)) {
  const rel = file.slice(ROOT.length);
  const text = readFileSync(file, 'utf8');

  each(`${LIT}\\s*\\|\\s*t\\b`, text, m => add(m[1], rel));
  each(String.raw`\(([^()]*?\?[^()]*?)\)\s*\|\s*t\b`, text, m =>
    each(LIT, m[1].split('?').slice(1).join('?'), l => add(l[1], rel)));
  each(String.raw`\?\s*${LIT}\s*:\s*${LIT}\s*\)\s*\|\s*t\b`, text, m => { add(m[1], rel); add(m[2], rel); });
  each(String.raw`\bt\(\s*${LIT}`, text, m => add(m[1], rel));
  each(String.raw`\blabel: ${LIT}`, text, m => add(m[1], rel));

  if (rel.endsWith('milestones.ts')) {
    each(String.raw`const IDEAS = \[([\s\S]*?)\];`, text, m => each(LIT, m[1], l => add(l[1], rel)));
  }
  if (rel.endsWith('labels.ts')) each(String.raw`:\s*${LIT}`, text, m => add(m[1], rel));
}
for (const value of ENUM_VALUES) add(value, 'enum value');

const dictionary = new Map();
for (const line of readFileSync(join(ROOT, 'core/translations.ts'), 'utf8').split('\n')) {
  const m = line.match(/^\s*'(.+?)':\s*'(.*)',\s*$/);
  if (m) dictionary.set(m[1], m[2]);
}

const missing = [...used].filter(([key]) => !dictionary.has(key) && !SAME_IN_BOTH.has(key));
const unused = [...dictionary.keys()].filter(key => !used.has(key));

console.log(`${used.size} strings used, ${dictionary.size} German entries.`);
if (unused.length) console.warn(`\nUnused German entries (${unused.length}):\n  - ${unused.join('\n  - ')}`);
if (missing.length) {
  console.error(`\nMissing German for ${missing.length} string(s):`);
  for (const [key, file] of missing) console.error(`  - "${key}"  (${file})`);
  process.exit(1);
}
console.log('i18n check passed: every string has a German translation.');
