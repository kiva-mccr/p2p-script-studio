// One made-up script that uses every feature of the format (tests/fixtures/every-feature.md), read by today's code
// and held, feature by feature, to what the app read before the core rebuild (every-feature.json, made by the code
// at commit b5b5fc5). A failure names the feature, the row or line, and what to look at. When the format gains a
// feature on purpose: add it to the script, run `UPDATE_GOLDEN=1 npx vitest run everyfeature`, and read the diff of
// the .json before committing it (the user, 2026-12-08: "show off every feature so you can debug every feature").
import { describe, expect, it } from 'vitest';
import { readFileSync, writeFileSync } from 'node:fs';
import { readAll, type Lib } from './everyfeature';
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

type Data = Record<string, unknown>;
const GOLDEN = 'tests/fixtures/every-feature.json';
const lib: Lib = { script, clip, finders, cite, timeline, people, caption, changes, merge, format, layers };
const now = readAll(lib, text) as Data;
if (process.env.UPDATE_GOLDEN) writeFileSync(GOLDEN, JSON.stringify(now, null, 1) + '\n');
const before = JSON.parse(readFileSync(GOLDEN, 'utf8')) as Data;

const WHERE: Record<string, string> = {
  'the script as read': 'lib/script.ts parseScript and lib/fields.ts',
  'the script written back': 'lib/script.ts writeScript: script.md must be saved byte for byte',
  'front matter': 'lib/script.ts frontValue / frontList, lib/people.ts, lib/timeline.ts shapeOf, lib/layers.ts, lib/caption.ts',
  'each Files line': 'how a Files line is read: lib/script.ts readFileRef, lib/clipedit.ts, lib/finders.ts, lib/cite.ts',
  'each row for the timeline': 'lib/timeline.ts (readChoices, pictureFiles, picks), lib/format.ts clearMarks, lib/caption.ts',
  'citations in order': 'lib/cite.ts citeOrder',
  'a change file (mine)': 'lib/changes.ts diff: what is written to .studio/changes/',
  'a change file (theirs)': 'lib/changes.ts diff: what is written to .studio/changes/',
  'theirs folded into mine': 'lib/changes.ts fold',
  'a merge of both': 'lib/merge.ts merge',
};
const check = (what: string, got: unknown, want: unknown, feature: string) =>
  expect(got, `\n\n"${what}" no longer reads as it did before the rebuild.\nLook at: ${WHERE[feature]}.\nIf this change is meant, see the top of tests/unit/everyfeature.test.ts.\n`).toEqual(want);

describe('every feature of the format, held to what the app read before the rebuild', () => {
  it('the golden copy and the script cover the same features', () => {
    expect(Object.keys(now), 'readAll in tests/unit/everyfeature.ts and every-feature.json list different features').toEqual(Object.keys(before));
    expect(Object.keys(WHERE)).toEqual(Object.keys(before));
  });

  it('the script is written back byte for byte', () => {
    check('the whole script, written back', now['the script written back'], text, 'the script written back');
  });

  // One test per feature, and inside the two big ones a check per Files line and per row, each named.
  for (const feature of Object.keys(before)) {
    const [got, want] = [now[feature], before[feature]];
    const perItem = feature === 'each Files line' || feature === 'each row for the timeline';
    if (!perItem) {
      it(feature, () => {
        if (want && typeof want === 'object' && !Array.isArray(want)) {
          for (const part of Object.keys(want as Data)) check(`${feature} › ${part}`, (got as Data)?.[part], (want as Data)[part], feature);
        }
        check(feature, got, want, feature);
      });
      continue;
    }
    describe(feature, () => {
      it('lists the same items', () => expect(Object.keys(got as Data), `${feature}: the script's rows or Files lines are no longer read as the same list`).toEqual(Object.keys(want as Data)));
      for (const item of Object.keys(want as Data)) {
        it(item, () => {
          const [g, w] = [(got as Data)[item] as Data, (want as Data)[item] as Data];
          for (const part of Object.keys(w)) check(`${item} › ${part}`, g?.[part], w[part], feature);
        });
      }
    });
  }

  it('the script really does use every feature (so a feature dropped from it is noticed)', () => {
    const lines = Object.values(before['each Files line'] as Record<string, { reads: { kind: string }; 'timeline only': boolean; edit: unknown; credit: string[]; finders: string[] }>);
    const rows = Object.values(before['each row for the timeline'] as Record<string, { choices: { collage: boolean; without: string[]; same: string[]; cuts: string[]; after: { kind: string } | null; clip: string; rest: string[] } }>).map((r) => r.choices);
    const read = before['the script as read'] as { intro: string; blocks: { type: string; note: string; speaker?: string; dialogue?: string }[] };
    const uses: Record<string, boolean> = {
      'a file path': lines.some((l) => l.reads.kind === 'path'), 'a link': lines.some((l) => l.reads.kind === 'link'), 'plain words': lines.some((l) => l.reads.kind === 'words'),
      'a file only for the timeline': lines.some((l) => l['timeline only']), "a video's edit": lines.some((l) => l.edit), "a picture's credit": lines.some((l) => l.credit.length > 0),
      'who finds a shot': lines.some((l) => l.finders.length > 0), 'a credit, an edit and (timeline) on one line': lines.some((l) => l.edit && l.credit.length && l['timeline only']),
      'a collage': rows.some((c) => c.collage), 'a picture left out': rows.some((c) => c.without.length > 0), 'a picture sharing a place': rows.some((c) => c.same.length > 0), 'cuts on words': rows.some((c) => c.cuts.length > 0),
      'a hold': rows.some((c) => c.after?.kind === 'hold'), 'a placeholder': rows.some((c) => c.after?.kind === 'placeholder'), 'clip waits': rows.some((c) => c.clip === 'waits'),
      'clip stops': rows.some((c) => c.clip === 'stops'), 'clip runs': rows.some((c) => c.clip === 'runs'), 'a timeline part the app does not understand': rows.some((c) => c.rest.length > 0),
      'a note above everything': !!read.intro, 'a section with a note': read.blocks.some((b) => b.type === 'section' && b.note), 'a row with a note': read.blocks.some((b) => b.type === 'row' && b.note),
      'a speaker': read.blocks.some((b) => b.speaker), 'an empty row': read.blocks.some((b) => b.type === 'row' && !b.dialogue && !b.note),
      'a line that looks like a label': read.blocks.some((b) => b.dialogue?.includes('\nDialogue: a line')), 'several paragraphs': read.blocks.some((b) => b.dialogue?.includes('\n\n')),
      'bold, italic, underline, strike, a link, an equation, a citation': read.blocks.some((b) => ['**', '*quiet*', '<u>', '~~', '](https://', '$6CO_2', '[@'].every((m) => b.dialogue?.includes(m))),
      'a clash, rows only one side changed, a deleted row, an added row': (() => { const m = before['a merge of both'] as { clashes: unknown[]; 'only mine': number[]; 'only theirs': number[] }; return m.clashes.length > 0 && m['only mine'].length > 0 && m['only theirs'].length > 0; })(),
    };
    for (const [feature, used] of Object.entries(uses)) expect(used, `tests/fixtures/every-feature.md no longer uses: ${feature}`).toBe(true);
  });
});
