// Several files added at once (Kiva 2026-12-16): they join what the row already is (a sequence takes them in turn, a
// collage gives each a place, an empty row or one picture gets a collage), and "Add as" can say otherwise.
import { describe, expect, it } from 'vitest';
import { addAsFor, addedAs, type AddAs } from '../../src/lib/addas';
import { parseScript, rows, type Row } from '../../src/lib/script';
import { picks, readChoices, rowPlaces } from '../../src/lib/timeline';

const rowOf = (files: string[], timeline = '') => rows(parseScript(`## 1 <!-- id: aaaaa -->
Dialogue:
One two three.

Files:
${files.map((f) => `- ${f}`).join('\n')}
${timeline ? `\nTimeline: ${timeline}\n` : ''}`))[0];
function add(r: Row, lines: string[], as: AddAs = addAsFor(r, lines.length)) {
  const out = addedAs(r, lines, as), after: Row = { ...r, files: out.files, timeline: out.line };
  const c = readChoices(after.timeline);
  return { as, after, c, places: c.collage ? rowPlaces(after, c, picks(after)) : [picks(after)] };
}

describe('files added together join what the row is', () => {
  it('an empty row given several gets a collage, one place each', () => {
    const { as, places, c } = add(rowOf([]), ['assets/a.png', 'assets/b.png', 'assets/c.png']);
    expect(as).toBe('collage');
    expect(c.collage).toBe(true);
    expect(places).toEqual([['assets/a.png'], ['assets/b.png'], ['assets/c.png']]);
  });
  it('one picture and several more: a collage, the picture as place 1; one more alone joins in turn', () => {
    expect(add(rowOf(['assets/a.png']), ['assets/b.png', 'assets/c.png']).places).toEqual([['assets/a.png'], ['assets/b.png'], ['assets/c.png']]);
    const one = add(rowOf(['assets/a.png']), ['assets/b.png']);
    expect([one.as, one.c.collage, one.places]).toEqual(['sequence', false, [['assets/a.png', 'assets/b.png']]]);
  });
  it('a sequence takes them in turn', () => {
    const { as, c, places } = add(rowOf(['assets/a.png', 'assets/b.png']), ['assets/c.png', 'assets/d.png']);
    expect(as).toBe('sequence');
    expect(c.collage).toBe(false);
    expect(places).toEqual([['assets/a.png', 'assets/b.png', 'assets/c.png', 'assets/d.png']]);
  });
  it('a collage gives each its own place; a collage with a place in turn adds to that place', () => {
    expect(add(rowOf(['assets/a.png', 'assets/b.png'], 'collage'), ['assets/c.png']).places).toEqual([['assets/a.png'], ['assets/b.png'], ['assets/c.png']]);
    const turning = add(rowOf(['assets/a.png', 'assets/b.png', 'assets/x.png'], 'collage, same place assets/b.png'), ['assets/c.png']);
    expect(turning.as).toBe('sequence');
    expect(turning.places).toEqual([['assets/a.png', 'assets/b.png', 'assets/c.png'], ['assets/x.png']]);
    expect(turning.after.files).toEqual(['assets/a.png', 'assets/b.png', 'assets/c.png', 'assets/x.png']);
  });
});

describe('Add as says otherwise', () => {
  it('a sequence given Collage keeps its sequence as place 1', () => {
    expect(add(rowOf(['assets/a.png', 'assets/b.png']), ['assets/c.png', 'assets/d.png'], 'collage').places)
      .toEqual([['assets/a.png', 'assets/b.png'], ['assets/c.png'], ['assets/d.png']]);
  });
  it('On top: each a clip on top, in its own free corner, its Files line marked for the timeline', () => {
    const { after, c, places } = add(rowOf(['assets/a.png']), ['assets/b.png', 'assets/c.png'], 'top');
    expect(places).toEqual([['assets/a.png']]);
    expect(after.files).toEqual(['assets/a.png', 'assets/b.png (timeline)', 'assets/c.png (timeline)']);
    expect(c.insets.map((i) => [i.path, i.corner])).toEqual([['assets/b.png', 'top right'], ['assets/c.png', 'top left']]);
  });
  it('a file the row already has, or one that is not a picture, adds no place', () => {
    const { places, after } = add(rowOf(['assets/a.png']), ['assets/a.png', 'assets/notes.pdf'], 'collage');
    expect(places).toEqual([['assets/a.png']]);
    expect(after.files).toEqual(['assets/a.png', 'assets/notes.pdf']);
  });
});
