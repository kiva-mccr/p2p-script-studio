import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { INTROS } from '../../src/lib/intros';
import { DEMOS, inPart, PARTS, TABS, TOURED, type PartNo, type Tab } from '../../src/lib/tour';
import { SCRIPT } from '../../src/lib/example';
import { RAINDROP, SKY } from '../../src/lib/exampleparts';
import { DECLARED, MEET, SCREENS } from '../toursteps';

const DIR = 'src/screens';
const code = (file: string) => readFileSync(`${DIR}/${file}`, 'utf8');

// HP-9 (lib/tour.md): Meet the helpers has a card for every helper that introduces itself, so a new helper with a
// sign can't be left out of it; and one helper never has two cards.
test('every helper with an intro has a card in Meet the helpers, once', () => {
  const met = MEET.map((step) => step.helper);
  for (const intro of INTROS) expect(met, intro.id).toContain(intro.id);
  expect(new Set(met).size).toBe(met.length);
  for (const step of MEET) expect(!!step.sign !== !!step.target, `${step.helper}: a sign or a marked part`).toBe(true);
});

// TR-1 (lib/tour.md): the tour is made of the cards the screens declare. Each is one plain line, so the tests (and a
// person) can read it where it stands; a call written another way would be in the app's tour and in no test.
test('every card a screen declares is one plain line the tests can read', () => {
  for (const file of SCREENS) {
    const calls = code(file).match(/\btourStep\(/g)?.length ?? 0;
    expect(DECLARED.filter((d) => d.file === file).length, `${file}: a tourStep(…) that is not one line of ('tab', number, { … });`).toBe(calls);
  }
  for (const d of DECLARED) expect(['helpers', ...Object.keys(TABS)], `${d.file}: '${d.part}' is no tab`).toContain(d.part);
});

test('no two cards share a place, each tab has a tour, and a tab\'s cards point at a marked part', () => {
  const places = DECLARED.map((d) => `${d.part} ${d.order}`);
  expect(places.filter((p, i) => places.indexOf(p) !== i), 'two cards with one number in the same tour').toEqual([]);
  // BX-24c: each part of the tour plays on exactly the tabs TOURED names, and the parts are the three small examples.
  for (const n of [0, 1, 2, 3] as PartNo[]) {
    const tabs = (Object.keys(TABS) as Tab[]).filter((tab) => DECLARED.some((d) => d.part === tab && inPart(d.step, n)));
    expect(tabs, `part ${n}`).toEqual((Object.keys(TABS) as Tab[]).filter((tab) => TOURED[n].includes(tab)));
  }
  expect(Object.keys(PARTS)).toEqual([SCRIPT, RAINDROP, SKY]);
  for (const d of DECLARED.filter((d) => d.part !== 'helpers')) expect(d.step.target, `${d.file}: "${d.step.title}"`).toBeTruthy();
});

// The card and the part it rings stay in one file: a part that moves to another screen, or goes, takes its card along.
test('a card\'s part is drawn by the screen that declares it', () => {
  for (const { file, step } of DECLARED) {
    const text = code(file);
    if (step.target) expect(new RegExp(`data-tour=("${step.target}"|\\{[^}]*'${step.target}')`).test(text), `${file}: no data-tour="${step.target}" here for "${step.title}"`).toBe(true);
    const sign = step.sign?.match(/\.([\w-]+)$/)?.[1];
    if (step.sign) expect(!!sign && new RegExp(`class[=:][^>]*\\b${sign}\\b`).test(text), `${file}: nothing with class ${step.sign} here for "${step.title}"`).toBe(true);
  }
});

// The user's pick (2026-12-12): every screen says whether it is in the tour, so a new one can't be left out by
// forgetting. Its note (name.md, or the note that names it in its title) has a "- **Tour:**" line: "none", or its cards.
test('every screen says whether it is in the tour', () => {
  const notes = readdirSync(DIR).filter((name) => name.endsWith('.md'));
  for (const file of SCREENS) {
    const own = file.replace(/\.svelte$/, '.md');
    const note = existsSync(`${DIR}/${own}`) ? own : notes.find((name) => code(name).split('\n')[0].includes(file));
    expect(note, `${file}: no note`).toBeTruthy();
    const line = code(note!).match(/^- \*\*Tour:\*\* (.*)$/m)?.[1];
    expect(line, `${note}: add "- **Tour:** none." or give ${file} a card (tourStep, lib/tour.md)`).toBeTruthy();
    const cards = DECLARED.some((d) => d.file === file);
    const none = line!.startsWith('none');
    if (own === note) expect(none, `${note} says "${line}", but ${file} declares ${cards ? 'cards' : 'no card'}`).toBe(!cards);
  }
});

// TR-2 (lib/tourdemo.md): a card's `demo` names a gesture the tour can act out. A name it doesn't know would leave
// the card words only without anyone noticing; and a gesture no card uses is code to take out.
test('a card\'s demo is a gesture the tour knows, and every gesture has a card', () => {
  const named = DECLARED.filter((d) => d.step.demo !== undefined);
  for (const d of named) expect(DEMOS, `${d.file}: "${d.step.title}" asks for the demo '${d.step.demo}', which isn't one`).toContain(d.step.demo);
  for (const demo of DEMOS) expect(named.some((d) => d.step.demo === demo), `no card shows '${demo}'`).toBe(true);
});

// KP-80 (site crawl, Kiva's pick 2026-12-18): the storyboard timeline's card was 95 words, three times the others, and
// was split in two. A card says one thing in a few sentences; more goes in a card of its own.
test('no tour card is over 60 words', () => {
  const long = DECLARED.filter(({ step }) => step.text.split(/\s+/).length > 60).map(({ file, step }) => `${file}: "${step.title}"`);
  expect(long).toEqual([]);
});
