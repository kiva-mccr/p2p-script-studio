import { readdirSync, readFileSync } from 'node:fs';
import type { Helper } from '../src/lib/helpers.svelte';
import type { Part, Step, Tab } from '../src/lib/tour';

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

/** Each tab's tour, in order, as the app puts it together. */
export const TOURS: Record<Tab, Step[]> = { write: of('write'), review: of('review'), history: of('history'), assets: of('assets') };
/** Meet the helpers: one card per helper. */
export const MEET = of('helpers') as (Step & { helper: Helper })[];
