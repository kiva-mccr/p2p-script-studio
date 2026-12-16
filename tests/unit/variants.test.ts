// 20,000 full scripts, each made from tests/fixtures/every-feature.md (so each uses every feature) and changed in
// its own ways (tests/unit/variants.ts), each with two people's later edits. Everything the app reads from each
// (readAll in everyfeature.ts: the script, its bytes written back, every Files line, the timeline's choices, change
// files, a fold and a merge) is held to a mark made by the code before the core rebuild (commit b5b5fc5):
// tests/fixtures/every-feature-variants.txt, one line a script, two letters a feature.
// `npm test` checks every tenth script (a few seconds); `VARIANTS=all` and the Tests workflow (CI) check all 20,000.
// A failure names the script's number, the feature, where to look, how the script was changed, and writes the
// script and what the app reads from it now to test-results/variant-<n>/ to look at.
// When the format gains a feature on purpose: UPDATE_GOLDEN=1 VARIANTS=all npx vitest run variants
import { describe, expect, it } from 'vitest';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { readAll, type Lib } from './everyfeature';
import { laterBy, mark, variant } from './variants';
import * as script from '../../src/lib/script';
import * as clip from '../../src/lib/clipedit';
import * as finders from '../../src/lib/finders';
import * as cite from '../../src/lib/cite';
import * as timeline from '../../src/lib/timeline';
import * as people from '../../src/lib/people';
import * as caption from '../../src/lib/caption';
import * as layers from '../../src/lib/layers';
import * as changes from '../../src/lib/changes';
import * as merge from '../../src/lib/merge';
import * as format from '../../src/lib/format';
import text from '../fixtures/every-feature.md?raw';

const GOLDEN = 'tests/fixtures/every-feature-variants.txt';
const lib: Lib = { script, clip, finders, cite, timeline, people, caption, changes, merge, format, layers };
const all = !!process.env.CI || process.env.VARIANTS === 'all';
const TOTAL = 20000;
const WHERE: Record<string, string> = {
  'the script as read': 'lib/script.ts parseScript, lib/fields.ts',
  'the script written back': 'lib/script.ts writeScript (script.md must be saved byte for byte)',
  'front matter': 'lib/script.ts frontValue / frontList, lib/people.ts, lib/timeline.ts shapeOf, lib/layers.ts, lib/caption.ts',
  'each Files line': 'lib/script.ts readFileRef, lib/clipedit.ts, lib/finders.ts, lib/cite.ts',
  'each row for the timeline': 'lib/timeline.ts, lib/format.ts clearMarks, lib/caption.ts',
  'citations in order': 'lib/cite.ts citeOrder',
  'a change file (mine)': 'lib/changes.ts diff',
  'a change file (theirs)': 'lib/changes.ts diff',
  'theirs folded into mine': 'lib/changes.ts fold',
  'a merge of both': 'lib/merge.ts merge',
};

function read(n: number) {
  const v = variant(text, n);
  const [mine, theirs] = [laterBy(v, 1), laterBy(v, 2)];
  return { v, mine, theirs, now: readAll(lib, v.text, mine.text, theirs.text) as Record<string, unknown> };
}

describe(`${all ? 'all 20,000' : 'every tenth of 20,000'} full scripts read as they did before the rebuild`, () => {
  it('each script still uses every feature', () => {
    for (const n of [0, 1, 2, 3, 500, 9999, 19999]) {
      const { text: t } = variant(text, n);
      for (const [feature, mark] of Object.entries({ 'a speaker': /^Speaker:/m, "a video's edit": / \(edit: /, "a picture's credit": /^[-*] .*\[@/m, 'a timeline-only file': / \(timeline\)$/m, 'who finds a shot': /\(to find: /,
        'a to-film note': /\(to film/, 'a link': /\]\(https:/, 'a collage or its change': /^Timeline:/m, 'an escaped label': /^\\Dialogue:/m, 'a citation in the words': /factory \[@/, 'a section': /^# /m, 'credits': /^credits: /m })) {
        expect(mark.test(t), `script ${n} no longer uses: ${feature}`).toBe(true);
      }
    }
  });

  it('is the same list of scripts as the golden marks were made from', () => {
    expect(readFileSync(GOLDEN, 'utf8').trim().split('\n').length).toBe(TOTAL);
  });

  // In 20 groups, so a run shows progress and several groups can fail with their own messages.
  const golden = process.env.UPDATE_GOLDEN ? [] : readFileSync(GOLDEN, 'utf8').trim().split('\n');
  const fresh: string[] = [];
  for (let group = 0; group < 20; group++) {
    it(`scripts ${group * 1000} to ${group * 1000 + 999}`, () => {
      const problems: string[] = [];
      for (let n = group * 1000; n < (group + 1) * 1000; n += all ? 1 : 10) {
        const { v, mine, theirs, now } = read(n);
        const features = Object.keys(now);
        const marks = Object.values(now).map(mark);
        if (process.env.UPDATE_GOLDEN) { fresh[n] = marks.join(''); continue; }
        const wrong = features.filter((_, i) => marks[i] !== golden[n].slice(i * 2, i * 2 + 2));
        if (!wrong.length) continue;
        if (problems.length < 5) {
          const dir = `test-results/variant-${n}`;
          mkdirSync(dir, { recursive: true });
          writeFileSync(`${dir}/script.md`, v.text);
          writeFileSync(`${dir}/mine.md`, mine.text);
          writeFileSync(`${dir}/theirs.md`, theirs.text);
          writeFileSync(`${dir}/read-now.json`, JSON.stringify(now, null, 1));
          problems.push([`Script ${n}: ${wrong.length} of ${features.length} features read differently from before the rebuild:`, ...wrong.map((f) => `    ✗ ${f}   (look at: ${WHERE[f]})`),
            `  How this script differs from tests/fixtures/every-feature.md: ${v.changes.join('; ') || 'nothing'}`, `  Mine: ${mine.changes.join('; ') || 'nothing'}. Theirs: ${theirs.changes.join('; ') || 'nothing'}.`,
            `  The script, both edits and what the app reads now are in ${dir}/ (compare read-now.json with the same from \`git stash\` or main).`].join('\n'));
        } else problems.push(`Script ${n}: ${wrong.join(', ')}`);
      }
      expect(problems.length, `\n\n${problems.slice(0, 40).join('\n\n')}\n\n${problems.length} script(s) in this group differ.\n`).toBe(0);
    }, 120000);
  }

  it.runIf(!!process.env.UPDATE_GOLDEN)('writes the golden marks', () => {
    expect(all, 'UPDATE_GOLDEN needs VARIANTS=all').toBe(true);
    writeFileSync(GOLDEN, fresh.join('\n') + '\n');
  });
});
