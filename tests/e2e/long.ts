import { expect, type Page } from './base';
import { setUp } from './folder';

// A made-up long script for the long-script tests (CR-4, CR-10) and the speed guard (CR-9): 240 rows of very
// different heights, so a guessed height is wrong for most of them. Row 200 says "chlorophyll"; every seventh row has
// "a sketch of row n to find".
export const SCRIPT = 'Long/script.md';
export const ROWS = 240;
const words = (n: number) => Array.from({ length: n }, (_, k) => ['leaf', 'light', 'sugar', 'water', 'cell'][(n + k) % 5]).join(' ');
export const TEXT = `---\ntitle: A Long One\nstatus: draft\nauthors: [Sam]\n---\n\n# Part one\n\n${Array.from({ length: ROWS }, (_, i) => {
  const n = i + 1;
  // Rows of very different heights, so a guessed height is wrong for most of them.
  const dialogue = n === 200 ? 'The needle row says chlorophyll here.' : `Row ${n} says ${words(4 + ((n * 37) % 90))}.`;
  return `## ${n} <!-- id: r${String(n).padStart(4, '0')} -->\nDialogue:\n${dialogue}\n\nOn screen:\n${n % 3 ? '' : `Caption ${n}.`}\n\nFiles:\n${n % 7 ? '' : `- a sketch of row ${n} to find`}`;
}).join('\n\n')}\n`;

export async function open(page: Page, files: Record<string, string> = {}) {
  await page.setViewportSize({ width: 1280, height: 700 });
  await setUp(page, '#/Long', { [SCRIPT]: TEXT, ...files });
  await expect(page.locator(`[data-row="r${String(ROWS).padStart(4, '0')}"]`)).toBeAttached();
}
