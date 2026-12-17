<script lang="ts">
  import IcRectangleHorizontal from '@lucide/svelte/icons/rectangle-horizontal';
  import IcRectangleVertical from '@lucide/svelte/icons/rectangle-vertical';
  import IcMinus from '@lucide/svelte/icons/minus';
  import Icon from './Icon.svelte';
  import IcPlus from '@lucide/svelte/icons/plus';
  import { opens } from '../lib/opening.svelte';
  // Export > Print / PDF (EX-1, EX-9): the page as it will print, and Print's choices. Print… hands them to the Editor,
  // which mounts the real Print.svelte at the top level (the print CSS needs it there).
  import { citeOrder } from '../lib/cite';
  import { creditsSwitch } from '../lib/exportkept.svelte';
  import { shownCredits } from '../lib/people';
  import { COLUMNS, readHidden, type Column } from '../lib/printcolumns';
  import { keep, recall } from '../lib/remember';
  import type { Script } from '../lib/script';
  import type { PrintChoices } from './Export.svelte';
  import ExportFrame from './ExportFrame.svelte';
  import Print from './Print.svelte';

  let { script, dir, title, version, onPrint }: {
    script: Script; dir: FileSystemDirectoryHandle; title: string; version: string; onPrint: (choices: PrintChoices) => void;
  } = $props();
  opens('export: Print');

  // Print keeps its keys from before (they were in the Export menu).
  // Notes lines on every page (EX-15): how many, 2 to 8; `lineCount` is kept while they are off.
  const savedCount = Math.min(8, Math.max(2, Number(recall('print-line-count')) || 4));
  let lineCount = $state(savedCount);
  const credits = creditsSwitch();
  let printing = $state<Omit<PrintChoices, 'credits'>>({ column: !!recall('print-notes'), lines: recall('print-lines') ? savedCount : 0, scale: Number(recall('print-scale')) || 100,
    hidden: readHidden(recall('print-hide')), landscape: recall('print-page') === 'landscape',
    citeMarks: recall('print-cite-marks') !== 'off', citeSources: recall('print-cite-sources') !== 'off',
    names: recall('print-names') === 'on' }); // EX-31: file names off at first (Kiva 2026-12-17)
  $effect(() => {
    keep('print-notes', printing.column ? '1' : '');
    keep('print-lines', printing.lines ? '1' : '');
    keep('print-line-count', String(lineCount));
    keep('print-scale', String(printing.scale));
    keep('print-hide', printing.hidden.join(','));
    keep('print-page', printing.landscape ? 'landscape' : '');
    keep('print-cite-marks', printing.citeMarks ? '' : 'off');
    keep('print-cite-sources', printing.citeSources ? '' : 'off');
    keep('print-names', printing.names ? 'on' : '');
  });
  function setLines(on: boolean, count = lineCount) {
    lineCount = Math.min(8, Math.max(2, count));
    printing.lines = on ? lineCount : 0;
  }
  // Ticks a column on or off; the hidden ones stay in the order they were unticked (their room goes in turns).
  function showColumn(id: Column, on: boolean) {
    printing.hidden = on ? printing.hidden.filter((c) => c !== id) : [...printing.hidden, id];
  }
  // The preview is one Letter page in CSS px, with Print's margins (14, 12 and 16 mm), so the columns wrap as on paper,
  // shrunk to fit the box's width and 75% of the window's height, but never under 60% (#356).
  let boxWidth = $state(0);
  let windowHeight = $state(800);
  const paper = $derived(printing.landscape ? { w: 1056, h: 816 } : { w: 816, h: 1056 });
  const fit = $derived(boxWidth ? Math.min(1, (boxWidth - 2) / paper.w, Math.max(0.6, (windowHeight * 0.75) / paper.h)) : 1);

  // The script's credits (AP-31), unless the Credits switch is off.
  const people = $derived(shownCredits(script.front));
  const cited = $derived(citeOrder(script).length > 0); // the citation choices show only for a script with some (AP-8)
</script>

<svelte:window bind:innerHeight={windowHeight} />

<ExportFrame action="Print…" onSave={() => onPrint({ ...$state.snapshot(printing), credits: credits.on })}>
  {#snippet preview()}
    <p class="caption">As it will print, {printing.landscape ? 'landscape' : 'portrait'}{printing.lines ? ', with the Notes lines at the foot of every page' : ''}. Print… opens the browser's print window, where "Save as PDF" makes the PDF.</p>
    <div bind:clientWidth={boxWidth}>
      <!-- A page drawn at the paper's size and shrunk to fit: the rows scroll in what the Notes lines leave of it. -->
      <div class="page" style:width="{paper.w * fit}px" style:height="{paper.h * fit}px">
        <div class="paper" style:width="{paper.w}px" style:height="{paper.h}px" style:zoom={fit}>
          <Print {script} {dir} {title} {version} column={printing.column} lines={printing.lines} scale={printing.scale / 100} hidden={printing.hidden} landscape={printing.landscape} credits={credits.on ? people : []} citeMarks={printing.citeMarks} citeSources={printing.citeSources} names={printing.names} onScreen />
        </div>
      </div>
    </div>
  {/snippet}
  {#snippet settings()}
    <fieldset>
      <legend>Page</legend>
      <div class="turns">
        <label><input type="radio" name="page" checked={!printing.landscape} onchange={() => (printing.landscape = false)} />
          <Icon of={IcRectangleVertical} size={18} /> Portrait</label>
        <label><input type="radio" name="page" checked={printing.landscape} onchange={() => (printing.landscape = true)} />
          <Icon of={IcRectangleHorizontal} size={18} /> Landscape</label>
      </div>
    </fieldset>
    <fieldset>
      <legend>Columns to print</legend>
      {#each COLUMNS as c (c.id)}
        {@const on = !printing.hidden.includes(c.id)}
        <label><input type="checkbox" checked={on} disabled={on && printing.hidden.length === COLUMNS.length - 1} onchange={() => showColumn(c.id, !on)} /> {c.name}</label>
      {/each}
      {#if printing.hidden.length === COLUMNS.length - 1}<p class="kept">At least one column prints.</p>{/if}
      <label><input type="checkbox" bind:checked={printing.names} disabled={printing.hidden.includes('files')} /> File names</label>
    </fieldset>
    <label><input type="checkbox" bind:checked={printing.column} /> Notes column on each row</label>
    <label><input type="checkbox" checked={printing.lines > 0} onchange={(e) => setLines(e.currentTarget.checked)} /> Notes lines on every page</label>
    {#if printing.lines}
      <div class="count">Lines
        <button type="button" aria-label="Fewer lines" disabled={lineCount <= 2} onclick={() => setLines(true, lineCount - 1)}><Icon of={IcMinus} /></button>
        <span aria-live="polite">{lineCount}</span>
        <button type="button" aria-label="More lines" disabled={lineCount >= 8} onclick={() => setLines(true, lineCount + 1)}><Icon of={IcPlus} /></button>
      </div>
    {/if}
    {#if cited}
      <label><input type="checkbox" bind:checked={printing.citeMarks} /> Citation marks in the text</label>
      <label><input type="checkbox" bind:checked={printing.citeSources} /> Sources page at the end</label>
    {/if}
    <label class="size">Text size <input type="range" min="60" max="140" step="5" bind:value={printing.scale} /> <span>{printing.scale}%</span></label>
    {#if people.length}<label><input type="checkbox" bind:checked={credits.on} /> Credits after the rows</label>{/if}
  {/snippet}
  {#snippet after()}
    <p class="kept help">If words can't be selected in the PDF, choose "Microsoft Print to PDF" instead of "Adobe PDF".</p>
  {/snippet}
</ExportFrame>

<style>
  .page { box-sizing: content-box; overflow: hidden; background: var(--white); border: 1px solid var(--line); box-shadow: var(--pop-shadow); }
  .paper { box-sizing: border-box; padding: 53px 45px 60px; } /* Print's margins: 14, 12 and 16 mm */
  .size input { flex: 1; min-width: 0; }
  .turns { display: flex; gap: 8px; }
  .turns label { flex: 1; min-height: 44px; padding: 0 10px; border: 1.5px solid var(--line-strong); border-radius: var(--radius-l); cursor: pointer; }
  .turns label:has(input:checked) { border-color: var(--accent); background: var(--accent-tint); }
  .turns input { margin: 0; }
  .count { display: flex; align-items: center; gap: 8px; min-height: 32px; padding-left: 26px; color: var(--muted); }
  .count button { width: 32px; height: 32px; padding: 0; border: 1px solid var(--line-strong); border-radius: var(--radius-m); background: var(--ground); color: var(--ink); font-size: var(--text-2xl); }
  .count button:disabled { color: var(--line-strong); }
  .count span { min-width: 1ch; text-align: center; color: var(--ink); }
</style>
