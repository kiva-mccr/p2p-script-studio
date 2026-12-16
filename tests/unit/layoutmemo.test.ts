import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseScript, rows, type Row, type Script } from '../../src/lib/script';
import { layout, type Heard } from '../../src/lib/timeline';
import { plan } from '../../src/lib/play.svelte';
import { rowLength, type Take } from '../../src/lib/voice.svelte';
import { citeOrder } from '../../src/lib/cite';
import { dialogueWords, sectionWords } from '../../src/lib/readtime.svelte';
import { variant } from './variants';

// CR-3: a row's results are kept with the row (lib/rowmemo.ts). Two things are held here: what is kept is what would
// be made from scratch, whatever was changed and in what order; and a key press makes one row's results again.
const base = readFileSync('tests/fixtures/every-feature.md', 'utf8');
const said = (dialogue: string) => dialogue.replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(Boolean);

// Takes for most rows, heard word by word: `reads` counts each time a take's heard words are gone through.
function takesFor(script: Script, reads: Record<string, number>): Record<string, Take> {
  const takes: Record<string, Take> = {};
  rows(script).forEach((row, i) => {
    if (i % 4 === 3) return; // some rows have no take: read time, or a placeholder
    const heard: Heard = said(row.dialogue).map((word, j) => [word, 0.2 + j * 0.3]);
    const words = i % 3 === 2 ? undefined : new Proxy(heard, { get: (t, k, r) => (k === 'length' && (reads[row.id] = (reads[row.id] ?? 0) + 1), Reflect.get(t, k, r)) });
    takes[row.id] = { by: 'Sam', at: 1, seconds: 2 + heard.length * 0.3, text: row.dialogue, words, ...(i % 2 ? { from: 0.1, to: 1.5 + heard.length * 0.3, gain: 1 } : {}) } as Take;
  });
  return takes;
}

// The same script and takes as new objects, so nothing kept applies: the answer made from scratch.
const fresh = (script: Script, takes: Record<string, Take>) => {
  const copy = structuredClone(script);
  const again = Object.fromEntries(Object.entries(takes).map(([id, t]) => [id, { ...t, words: t.words && [...t.words] }]));
  return { laid: layout(copy, rowLength(again, 150), () => 9), cites: citeOrder(copy), count: dialogueWords(copy), sections: [...sectionWords(copy).values()] };
};
const kept = (script: Script, takes: Record<string, Take>) =>
  ({ laid: layout(script, rowLength(takes, 150), () => 9), cites: citeOrder(script), count: dialogueWords(script), sections: [...sectionWords(script).values()] });

const EDITS: ((row: Row, takes: Record<string, Take>) => void)[] = [
  (row) => (row.dialogue += ' and one more word [@lima-2023]'),
  (row) => (row.dialogue = ''),
  (row) => (row.onScreen = 'A new caption with $x^2$'),
  (row) => row.files.push('assets/added.png'),
  (row) => (row.files = row.files.slice(1)),
  (row) => (row.files[0] = `${row.files[0] ?? 'assets/a.mp4'} (timeline)`),
  (row) => (row.timeline = row.timeline ? '' : 'then hold 2s'),
  (row, takes) => delete takes[row.id],
  (row, takes) => (takes[row.id] = { by: 'Ana', at: 2, seconds: 4, text: row.dialogue }),
  (row, takes) => takes[row.id] && (takes[row.id] = { ...takes[row.id], words: undefined }),
  (row, takes) => takes[row.id] && (takes[row.id].seconds += 1),
];

describe('results kept with rows', () => {
  it('are what would be made from scratch, after any run of changes (200 scripts, 12 changes each)', () => {
    for (let n = 0; n < 200; n++) {
      const script = parseScript(variant(base, n * 97).text);
      const takes = takesFor(script, {});
      expect(kept(script, takes), `script ${n * 97}, as opened`).toEqual(fresh(script, takes));
      const all = rows(script);
      for (let step = 0; step < 12 && all.length; step++) {
        const row = all[(n * 7 + step * 5) % all.length], edit = (n + step * 3) % EDITS.length;
        EDITS[edit](row, takes);
        expect(kept(script, takes), `script ${n * 97}, change ${step + 1} (kind ${edit}) to row ${row.id}: what is kept with the rows is not what a fresh look gives`).toEqual(fresh(script, takes));
      }
    }
  }, 20_000); // 200 scripts: about 4 s on GitHub, 6 s on a slow runner (PR 794 timed out twice at the default 5 s)

  it('a key press in one row goes through that row\'s take again, and no other', () => {
    const one = parseScript(base);
    const script: Script = { ...one, blocks: Array.from({ length: 60 }, (_, i) => one.blocks.map((b) => (b.type === 'row' ? { ...b, id: `${b.id}${i}`, files: [...b.files] } : { ...b }))).flat() };
    const reads: Record<string, number> = {};
    const takes = takesFor(script, reads);
    plan(script, takes, 150);
    layout(script, rowLength(takes, 150));
    const typed = rows(script).find((row) => takes[row.id]?.words && row.dialogue)!;
    for (const id in reads) reads[id] = 0;
    typed.dialogue += ' x';
    plan(script, takes, 150); // the top bar's length and Play
    layout(script, rowLength(takes, 150)); // the timeline
    const again = Object.entries(reads).filter(([, n]) => n > 0).map(([id]) => id);
    expect(again, `rows whose takes were gone through again after typing in ${typed.id} (of ${Object.keys(reads).length})`).toEqual([typed.id]);
  });
});
