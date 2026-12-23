import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { describe, expect, test } from 'vitest';
import { colord, extend } from 'colord';
import a11y from 'colord/plugins/a11y';
import { paints } from '../../src/lib/markcolours';

// IM-5: the contrast floor (WCAG 2.2). Words need 4.5:1 on what they sit on; icons, control edges and anything else
// that must be seen to be used need 3:1 (1.4.11). The colours live in tokens.css (UI-1), so the floor is held there,
// and a screen may only colour something with a token under 3:1 where it draws on a dark ground.
extend([a11y]);

const css = readFileSync('src/tokens.css', 'utf8');
const raw = Object.fromEntries([...css.matchAll(/--([\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
function token(name: string, depth = 0): string | null {
  const value = raw[name];
  if (!value || depth > 5) return null;
  const to = value.match(/^var\(--([\w-]+)\)$/);
  return to ? token(to[1], depth + 1) : value;
}
const ratio = (fg: string, bg = 'ground') => colord(token(fg)!).contrast(token(bg)!);

// Words: text and the words of links and buttons, each on the ground it is made for.
const WORDS: [string, string][] = [
  ['ink', 'ground'], ['ink-2', 'ground'], ['muted', 'ground'], ['muted', 'surface'], ['accent', 'ground'], ['accent-dark', 'accent-tint'],
  ['danger', 'ground'], ['danger', 'danger-tint'], ['flag', 'flag-tint'], ['warn-ink', 'flag-tint'], ['warn-ink', 'ground'], ['added', 'added-bg'], ['removed', 'ground'],
  ['on-dark', 'ink'], ['on-dark', 'accent'], ['on-dark', 'danger'],
];
// Marks that must be seen: idle icons and placeholders (--faint), the flag, a collage's places, the list's dots.
const MARKS = ['faint', 'flag-mark', 'place-1', 'place-2', 'place-3', 'place-more', 'status-approved'];

// Screens that draw light colours on a dark ground of their own (the teleprompter, the preview, a picture's frame,
// the dark ? button), or a colour set per person or place inline (checked where it is made).
// White words (--on-dark, --white, --ground as a colour) are for a coloured ground, held above in WORDS.
const ON_COLOUR = ['on-dark', 'white', 'ground'];
const ON_DARK = ['Teleprompter', 'TimelinePreview', 'HistoryPlayer', 'TimelineTracks', 'PreviewShot', 'NameFiles', 'HelpMenu', 'FilesCell', 'PersonDot', 'PictureLine'];

describe('the contrast floor (IM-5)', () => {
  test.each(WORDS)('--%s words on --%s reach 4.5:1', (fg, bg) => {
    expect(ratio(fg, bg), `--${fg} on --${bg}`).toBeGreaterThanOrEqual(4.5);
  });

  test.each(MARKS)('--%s reaches 3:1 on the page', (mark) => {
    expect(ratio(mark), `--${mark} on --ground`).toBeGreaterThanOrEqual(3);
  });

  test('no screen colours words or icons under 3:1 on a light ground', () => {
    const files = execSync("git ls-files 'src/*.svelte' 'src/*.css'", { encoding: 'utf8' }).trim().split('\n');
    const faint: string[] = [];
    for (const file of files) {
      if (ON_DARK.some((name) => file.endsWith(`/${name}.svelte`))) continue;
      for (const rule of readFileSync(file, 'utf8').matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
        const [, selector, body] = rule;
        if (selector.includes(':disabled')) continue; // WCAG asks nothing of a control that can't be used
        const own = body.match(/(?<![-\w])background(?:-color)?:\s*var\(--([\w-]+)\)/)?.[1];
        for (const m of body.matchAll(/(?<![-\w])color:\s*var\(--([\w-]+)\)/g)) {
          if (ON_COLOUR.includes(m[1])) continue;
          const ground = own && token(own) && colord(token(own)!).isValid() ? own : 'ground';
          if (token(m[1]) && colord(token(m[1])!).isValid() && ratio(m[1], ground) < 3) faint.push(`${file}: ${selector.trim()} { color: var(--${m[1]}) } on --${ground}`);
        }
      }
    }
    expect(faint, 'a colour under 3:1 (darken it to --faint or stronger, or list a dark screen in ON_DARK)').toEqual([]);
  });
});

// ME-2: a person's comments are marked in their colour. Whatever colour they picked (the eight set ones, or any from
// the picker, pale ones too), the words on the mark reach 4.5:1 and the line under them 3:1 on the page. Checked with
// colord, not the app's own sums.
describe("each person's comment marks (ME-2)", () => {
  const SET = Array.from({ length: 8 }, (_, i) => token(`person-${i + 1}`)!);
  const steps = ['00', '33', '66', '99', 'cc', 'ff'];
  const ANY = steps.flatMap((r) => steps.flatMap((g) => steps.map((b) => `#${r}${g}${b}`)));
  test.each([...SET, '#ffee00', '#9ad9c6', ...ANY])('%s', (colour) => {
    const p = paints(colour);
    expect(colord(token('ink')!).contrast(p.tint), 'words on the mark').toBeGreaterThanOrEqual(4.5);
    expect(colord(token('ink')!).contrast(p.on), 'words on the mark being read').toBeGreaterThanOrEqual(4.5);
    expect(colord(p.line).contrast(token('ground')!), 'the line under the words').toBeGreaterThanOrEqual(3);
  });
  test('a set colour is dark enough to be its own line', () => {
    for (const colour of SET) expect(paints(colour).line).toBe(colour); // dark enough as they are
  });
});
