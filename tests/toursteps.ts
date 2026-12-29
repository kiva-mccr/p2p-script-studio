import { readdirSync, readFileSync } from 'node:fs';
import type { Helper } from '../src/lib/helpers.svelte';
import { inPart, TOURED, type Part, type PartNo, type Step, type Tab } from '../src/lib/tour';

// The guided tour's cards as the screens declare them (TR-1, src/lib/tour.md), read from the screens' own files: a
// test can't load a screen, so it reads each `tourStep('write', 30, { … });` line. Every call is on one line, a plain
// object with nothing from outside (tests/unit/tour.test.ts holds that), so the line can be read by itself.
const DIR = 'src/screens';
const CALL = /^\s*tourStep\('([\w-]+)', (\d+), (\{.*\})\);$/gm;

export type Declared = { file: string; part: Part; order: number; step: Step };

export const SCREENS = readdirSync(DIR).filter((name) => name.endsWith('.svelte')).sort();

export const DECLARED: Declared[] = SCREENS.flatMap((file) =>
  [...readFileSync(`${DIR}/${file}`, 'utf8').matchAll(CALL)].map((m) => ({ file, part: m[1] as Part, order: Number(m[2]), step: new Function(`return ${m[3]}`)() as Step })),
);

const of = (part: Part) => DECLARED.filter((d) => d.part === part).sort((a, b) => a.order - b.order).map((d) => d.step);

/** The tours of one part (BX-24c), each tab's in order, as the app puts them together; 0 is any other script's. Only the tabs that have one. */
export const toursOf = (n: PartNo) => Object.fromEntries(TOURED[n].map((tab) => [tab, of(tab).filter((step) => inPart(step, n))])) as Record<Tab, Step[]>;
/** Part 1's, on How Photosynthesis Works. */
export const TOURS = toursOf(1);
/** Meet the helpers: one card per helper. */
export const MEET = of('helpers') as (Step & { helper: Helper })[];
