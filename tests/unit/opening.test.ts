import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';

// Every screen, tab, panel and window carries a sensor for how long it takes to show (lib/opening.svelte.md), so a
// new one can't be left out of the speed readings.
const SHOWN = ['App', 'Editor', 'List', 'Setup', 'ForIT', 'DownloadSealed', 'Write', 'Review', 'History', 'Assets', 'Timeline',
  'Comments', 'Wiki', 'Planning', 'Export', 'ExportPrint', 'ExportScreenplay', 'ExportVoice', 'ExportEdit', 'ExportVideo',
  'ExportSubtitles', 'Print', 'Teleprompter', 'Find', 'Feedback', 'Tour'];

describe('opening sensors', () => {
  it('every screen, tab, panel and window has one', () => {
    const path = (name: string) => (name === 'App' ? 'src/App.svelte' : `src/screens/${name}.svelte`);
    const windows = readdirSync('src/screens').filter((f) => f.endsWith('.svelte') && f !== 'Window.svelte' && readFileSync(`src/screens/${f}`, 'utf8').includes('<Window'))
      .map((f) => f.slice(0, -'.svelte'.length));
    expect(windows.length).toBeGreaterThan(5);
    const without = [...new Set([...SHOWN, ...windows])].filter((name) => !/\b(opens|shows)\(/.test(readFileSync(path(name), 'utf8')));
    expect(without, 'add opens(…) (lib/opening.svelte.ts)').toEqual([]);
  });
});
