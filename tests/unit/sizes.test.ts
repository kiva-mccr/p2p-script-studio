import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';

// Size ceilings (LK-2, .claude/rules/build-deploy.md): a code file grows a little at every step and nobody sees the
// day it became too long to read. A file stays under ROOM lines, or under its own number here: its length on
// 2026-12-15 plus a tenth. A pull request that has to pass one raises the number on purpose, in its own diff, and
// says why (or splits the file, as RL-3 did the timeline). The start-up download has its ceiling in .size-limit.json.
const ROOM = 400;
const CEILINGS: Record<string, number> = {
  'src/screens/Editor.svelte': 1131, // 1131 for BX-24c: the published note is LockedNote.svelte; 1139 for KP-119: Unpublish waits while the drive is down, and the Published video page opens again after; 1133 for LF-2b: joining branches waits while the drive is down; 1131 for WL-2f: the Screen with an assistant window is mounted here; 1128 for RM-1: Write starts closer under the top bar; 1126 for KP-100: a quote's row link in History goes to Write; 1118 for KP-116: the toasts sit between the side panels; 1117 for the shared pictures (madepics); 1115 for TR-4: the tour's screen stays for Meet the helpers outside the example; 1114 for DR-2: a drawing made on a frame goes to Review's comment box; 1110 for IM-2: a row found on the list opens Write with Find; 1092 for PR 893, 1090 for IM-3, 1070 for AP-80
  'src/screens/List.svelte': 438, // BX-24c: a small example's part of the tour under its name; LF-2b: scripts not on this computer greyed while the drive is down (the line over the list is DriveLine.svelte); RM-1: the Example tag beside the folder's name; IM-2: the search box's state, its line and its empty state (its logic is ListFind.svelte)
  'src/App.svelte': 414, // LF-2b: the folder kept here takes the drive's place (the work is lib/drive.svelte.ts); RM-1: the example's strip went into the top bar's Example tag (ExampleTag.svelte); // TR-4: the ? menu's and Settings' Take the tour and Meet the helpers; 416 for BX-16: See the example opens the big example once it is here
  'src/screens/EditClip.svelte': 950,
  'src/screens/Write.svelte': 800,
  'src/screens/History.svelte': 780,
  'src/screens/FilesCell.svelte': 792, // RM-1: pictures side by side as small tiles, other lines a line of their own
  'src/lib/saving.svelte.ts': 770,
  'src/lib/editxml.ts': 425, // GS-3: a splat's camera move timed by its turn; AS-21: a repeating clip placed again for each round (`rounds`)
  'src/lib/timeline.ts': 740, // AS-30a: a collage's layout and places set by hand (the `place` words of step 6 go in a file of their own)
  'src/lib/video.ts': 500,
  'src/lib/voice.svelte.ts': 620,
  'src/lib/history.ts': 620,
  'src/lib/shotstage.ts': 570,
  'src/screens/Feedback.svelte': 550,
  'src/screens/WriteRow.svelte': 540,
  'src/screens/TimelineTracks.svelte': 564, // TL-2c: the drawer's one line stands in for the panel (the line itself is DrawerLine.svelte); 558 for TL-1: where the docked preview sits when the timeline fills the window; SW-1b: stitches made and let go
  'src/screens/InsetStack.svelte': 446, // TL-2c: open only where the timeline fills the window (the open-on-click code is gone); before, 465 for SW-1b (+review fixes): an end clicked or dragged onto a stitch spot (the drawing is StitchLayer.svelte)
  'src/lib/livemd.ts': 530,
  'src/screens/Tour.svelte': 510,
  'src/screens/Review.svelte': 480,
  'src/screens/TextField.svelte': 480,
  'src/screens/HistoryTree.svelte': 412, // TR-6: History's own two cards on the drawing; TR-4: Meet the helpers' Join card is declared here, on History; 405 for the ring is you (2026-12-17): only the ring is carried off the base
  'src/screens/Header.svelte': 493, // BX-24c: Part 3's card on the exports; LF-2b: Saved on this computer;  WL-2f: Export / Share's Screen with an assistant item; KP-115: keepRoom and its room; RM-1: the Example tag and Write's flags (their own files); AP-80: ⋯'s Archive script / Unarchive and the Archived pill
  'src/screens/Timeline.svelte': 457, // TL-4: showFile, Full opened on a file clicked in Write's timeline strip; 452 for DR-2: the preview's pencil (its doing is lib/framedraw.svelte.ts); 445 for BD-2: the Storyboard layout (its board, zoom and View off the bar; the board is TimelineBoard). Before, 432 for GS-1: a splat's small picture (lib/splatsmall). Before: swapping a clip between the row and on top: the one place that knows the blocks, the picks and the preview's boxes
  'src/screens/ReviewComments.svelte': 450,
};

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));
}
const lines = new Map(walk('src').map((f) => f.replaceAll('\\', '/')).filter((f) => /\.(ts|svelte)$/.test(f) && !f.endsWith('.d.ts'))
  .map((f) => [f, readFileSync(f, 'utf8').split('\n').length - 1]));

it(`no code file grows past its ceiling: ${ROOM} lines, or its own number in this file`, () => {
  const over = [...lines].filter(([f, n]) => n > (CEILINGS[f] ?? ROOM)).map(([f, n]) => `${f}: ${n} lines, ceiling ${CEILINGS[f] ?? ROOM}`);
  expect(over, 'Split the file, or raise its number in tests/unit/sizes.test.ts on purpose and say why in the pull request').toEqual([]);
});

it('a ceiling comes down with its file: no number is left far above a file that shrank, or for one that is gone', () => {
  const slack = Object.entries(CEILINGS).filter(([f, top]) => (lines.get(f) ?? 0) < top * 0.75 || top <= ROOM).map(([f, top]) => `${f}: ${lines.get(f) ?? 'gone'} lines, ceiling ${top}`);
  expect(slack, 'Lower the number to the file’s length plus a tenth, or take its line out once it is under the shared ceiling').toEqual([]);
});
