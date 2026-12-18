<script lang="ts">
  import { opens } from '../lib/opening.svelte';
  import { glide } from '../lib/glide';
  import { fileKind, isPicture, isVideo } from '../lib/filekinds';
  import { onMount, untrack } from 'svelte';
  import { assetFile } from '../lib/folder';
  import { renderMath, toHtml } from '../lib/format';
  import { authors as people, citedIn, citeOrder, entry, isPage, markFor, type Source } from '../lib/cite';
  import { cites, findCite } from '../lib/sources.svelte';
  import type { Credit } from '../lib/people';
  import { COLUMNS, widths, type Column } from '../lib/printcolumns';
  import { standOf, today, walk } from '../lib/exported';
  import { frontList, type Script } from '../lib/script';
  import { shown, type ShownFile } from '../lib/shown';
  import { secs } from '../lib/timeline';
  import { storyStill } from '../lib/storystills';
  import IcPlay from '@lucide/svelte/icons/play';
  import Icon from './Icon.svelte';

  // The print version (EX-1, mock-up 9): only shown when printing. `version` is "r3", or "" for a draft.
  // For notes during production (asked by the user): column, a blank Notes column on each row; lines, how many
  // Notes lines go at the foot of every page (EX-15, board 42; 0 = none). scale: the text size, 1 = as drawn (asked by the user). hidden: the columns that don't
  // print, in the order they were unticked (EX-16); their room goes to the others. landscape: the page turned sideways (EX-18).
  // credits: listed after the rows, names and blurbs only (AP-31; none when the export's Credits switch is off).
  // onReady: called once images and equations are in, so the print window shows the whole page.
  // onScreen: drawn on screen as the export screen's preview (EX-9), never printed.
  // names: each file's name printed under its picture (EX-31, Kiva 2026-12-17: off at first).
  let { script, dir, title, version, column, lines, scale, hidden, landscape = false, credits = [], citeMarks = true, citeSources = true, names = true, onScreen = false, onReady = () => {} }: {
    script: Script; dir: FileSystemDirectoryHandle; title: string; version: string; column: boolean; lines: number; scale: number; hidden: Column[]; landscape?: boolean; credits?: Credit[];
    citeMarks?: boolean; citeSources?: boolean; // citations (AP-8): their marks, and the Sources page after the rows
    names?: boolean; onScreen?: boolean; onReady?: () => void;
  } = $props();
  let drawn = $state(false); // images and equations in: the print window's reading ends (lib/opening.svelte.md)
  opens(untrack(() => onScreen) ? 'export: Print preview' : 'window: Print', () => drawn);

  // Citations (AP-8): only sources print; a plain wiki page is the team's own, so its mark is left out and the rest
  // are numbered without it. The Sources list: in the order cited with numbers, alphabetical with author and year.
  const printed = $derived(citeOrder(script, (key) => !isPage(key) && !!findCite(key)));
  const label = $derived.by(() => {
    const settings = cites.settings;
    return (key: string) => (printed.includes(key) ? markFor(key, printed, settings, findCite) : null);
  });
  const sources = $derived.by(() => {
    const list = printed.map((key, i) => ({ n: i + 1, source: findCite(key) as Source }));
    const by = (s: Source) => `${people(s.author)[0]?.last ?? (s.publisher || s.title)} ${s.date} ${s.title}`;
    return cites.settings.mark === 'number' ? list : list.sort((a, b) => by(a.source).localeCompare(by(b.source)));
  });

  const stand = $derived(standOf(script.front, version));
  const authors = $derived(frontList(script.front, 'authors').join(', '));
  // The footer is drawn by the browser on every page (@page margin boxes), so it is a CSS string.
  const footer = $derived(`${title} · ${version || 'Draft'}`.replace(/[\\"]/g, '\\$&').replace(/</g, '\\3C '));

  let page: HTMLElement;
  let previews = $state<Record<string, string>>({}); // image files in the script's folder, as blob URLs
  // A video, TIFF or PDF's picture (EX-31), as the storyboard draws it (lib/storystills.ts): a video's first frame as
  // it plays (its cut, speed and crop), with its length for the play mark; keyed by the line, as two rows can cut the
  // same clip differently.
  let stills = $state<Record<string, { url: string; seconds?: number }>>({});
  const hasStill = (path: string) => isVideo(path) || fileKind(path) === 'tif' || fileKind(path) === 'pdf';
  const cols = $derived(COLUMNS.filter((c) => !hidden.includes(c.id)));
  const width = $derived(widths(hidden, column));
  const walked = $derived(walk(script));

  onMount(() => {
    let gone = false; // closed while the pictures were still being made (KP-69)
    const made: string[] = [];
    const keep = (url: string) => (gone ? (URL.revokeObjectURL(url), false) : (made.push(url), true));
    (async () => {
      const paths = walked.flatMap((w) => ('row' in w ? shown(w.row).files : []))
        .map((f) => f.ref).filter((r) => r.kind === 'path' && isPicture(r.target)).map((r) => r.target);
      const next: Record<string, string> = {};
      for (const path of new Set(paths)) {
        const file = await assetFile(dir, path);
        if (file) keep((next[path] = URL.createObjectURL(file)));
      }
      if (gone) return;
      previews = next;
      // One after another, as the storyboard does: a long script would otherwise decode dozens of videos at once.
      const files = walked.flatMap((w) => ('row' in w ? shown(w.row).files : [])).filter((f) => f.ref.kind === 'path' && hasStill(f.ref.target));
      const got: typeof stills = {};
      for (const f of files) {
        if (gone) return;
        if (f.line in got) continue;
        let seconds: number | undefined;
        const url = await storyStill(dir, { path: f.ref.target, video: isVideo(f.ref.target), at: 0, edit: f.edit }, (s) => (seconds = s)).catch(() => null);
        if (url && !keep((got[f.line] = { url, seconds }).url)) return;
      }
      stills = got;
      await Promise.resolve(); // let the images be drawn into the page
      await renderMath(page).catch(() => {});
      // A missing or broken image is hidden, not waited for.
      await Promise.all([...page.querySelectorAll('img')].map((img) => img.decode().catch(() => (img.hidden = true))));
      if (gone) return;
      drawn = true;
      onReady();
    })();
    return () => {
      gone = true;
      made.forEach((url) => URL.revokeObjectURL(url));
    };
  });

  // The page's size and footer, as a stylesheet made in code: the Content Security Policy (SE-1) refuses <style> tags.
  $effect(() => {
    if (onScreen) return;
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(`@page { size: ${landscape ? 'landscape' : 'portrait'}; margin: 14mm 12mm 16mm;
      @bottom-left { content: "${footer}"; font: 8pt 'Inter Variable', Inter, system-ui, sans-serif; color: var(--faint); }
      @bottom-right { content: "Page " counter(page) " of " counter(pages); font: 8pt 'Inter Variable', Inter, system-ui, sans-serif; color: var(--faint); } }`);
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
    return () => (document.adoptedStyleSheets = document.adoptedStyleSheets.filter((s) => s !== sheet));
  });

  function preview({ ref }: ShownFile): string {
    if (!isPicture(ref.target)) return '';
    return ref.kind === 'path' ? (previews[ref.target] ?? '') : ''; // never a picture on another site (SE-1)
  }
</script>


<div class="sheet" class:print-view={!onScreen} class:on-screen={onScreen} bind:this={page} style:font-size="{10 * scale}pt" style:--lines={lines}>
  <div {@attach glide} class="rows" class:room={lines && !onScreen}>
    <div class="top">
      <div>
        <h1 data-hide>{title}</h1>
        {#if authors}<p data-hide>{authors}</p>{/if}
      </div>
      <p class="stand">{stand}<br />{today()}</p>
    </div>
    {#if script.intro}<p class="note" data-hide>{script.intro}</p>{/if}
    <table>
      <thead><tr>
        <th style:width="{width.num}%">#</th>
        {#each cols as c (c.id)}<th style:width="{width[c.id]}%">{c.name}</th>{/each}
        {#if column}<th style:width="{width.notes}%">Notes</th>{/if}
      </tr></thead>
      <tbody>
        {#each walked as w ('row' in w ? w.row : w.section)}
          {#if 'section' in w}
            <tr class="section"><td colspan={cols.length + (column ? 2 : 1)} data-hide>{w.section.title}</td></tr>
          {:else}
            {@const block = w.row}
            <tr>
              <td class="num">{w.n}</td>
              {#each cols as c, k (c.id)}
                <td class={c.id}>
                  <!-- A row's note goes in the first column that prints. -->
                  {#if k === 0 && block.note}<p class="note" data-hide>{block.note}</p>{/if}
                  {#if c.id === 'dialogue'}
                    {#if block.speaker}<p class="who" data-hide>{block.speaker}</p>{/if}
                    <div class="text" data-hide>{@html toHtml(block.dialogue, citeMarks ? label : undefined)}</div>
                  {:else if c.id === 'screen'}
                    <div class="text" data-hide>{@html toHtml(block.onScreen, citeMarks ? label : undefined)}</div>
                  {:else}
                    {#each shown(block).files as file, j (j + file.line)}
                      {@const { ref, line } = file}
                      {@const still = stills[line]}
                      {@const src = still?.url ?? preview(file)}
                      {@const mark = citeMarks && citedIn(line)[0] ? label(citedIn(line)[0]) : ''}
                      <!-- File names are off at first (EX-31): a file then shows only its picture; one with none
                           (a Word file, a sound, a link) isn't printed. "To find" notes always print. -->
                      {#if names || src || ref.kind === 'words'}
                        <div class:words={ref.kind === 'words'}>
                          {#if src}
                            <span class="pic"><img {src} alt="" />{#if still && isVideo(ref.target)}<span class="play" role="img" aria-label={still.seconds ? `Video, ${secs(still.seconds)}` : 'Video'}><Icon of={IcPlay} size={10} />{#if still.seconds}{' '}{secs(still.seconds)}{/if}</span>{/if}</span>
                          {/if}
                          {#if names || ref.kind === 'words'}
                            {#if ref.kind === 'words'}{'To find: '}{/if}<span data-hide>{ref.label}</span>{#if mark}<sup class="cite">{mark}</sup>{/if}
                            {#if ref.kind === 'link' && ref.label !== ref.target}<span class="target" data-hide>{ref.target}</span>{/if}
                          {:else if mark}<sup class="cite">{mark}</sup>{/if}
                        </div>
                      {/if}
                    {/each}
                  {/if}
                </td>
              {/each}
              {#if column}<td class="blank"></td>{/if}
            </tr>
          {/if}
        {/each}
      </tbody>
    </table>
    {#if citeSources && sources.length}
      <section class="sources">
        <h2>Sources</h2>
        {#each sources as { n, source } (source.key)}
          <p data-hide>{#if cites.settings.mark === 'number'}{`${n}. `}{/if}{@html entry(source, cites.settings.style)}</p>
        {/each}
      </section>
    {/if}
    {#if credits.length}
      <section class="credits">
        <h2>Credits</h2>
        {#each credits as credit (credit.id)}<p><span data-hide>{credit.name}</span><span class="role" data-hide>{credit.role}</span></p>{/each}
      </section>
    {/if}
  </div>
  {#if lines}
    <!-- Printed, it is fixed to the foot of every page, and the rows' cloned padding (.room) keeps that much room free
         on each one. On screen it sits at the foot of the preview's page, under the rows. -->
    <section class="lines">
      <h2>Notes</h2>
      {#each { length: lines }, i (i)}<div class="line"></div>{/each}
    </section>
  {/if}
</div>

<style>
  /* On screen the print version is never seen; when printing, it is all that is seen. */
  @media screen { .print-view { display: none; } }
  /* Only while a print view is mounted: every screen's styles are in one stylesheet, so a bare #app > :not(.print-view)
     blanked every other page printed, For IT's among them (#365). */
  @media print { :global(#app:has(> .print-view) > :not(.print-view)) { display: none !important; } }
  .sheet { font: 10pt/1.5 var(--font); color: var(--ink); }
  .top { display: flex; justify-content: space-between; align-items: baseline; gap: 16px; padding-bottom: 8px; border-bottom: 1.5px solid var(--ink); }
  /* Sizes in em, so the text size choice scales them all. */
  h1 { margin: 0; font-size: 1.6em; font-weight: 600; }
  .top p { margin: 2px 0 0; color: var(--muted); }
  .stand { text-align: right; white-space: nowrap; }
  table { width: 100%; border-collapse: collapse; table-layout: fixed; }
  th { padding: 8px 6px 4px; text-align: left; font-size: 0.8em; font-weight: 600; color: var(--muted); text-transform: uppercase;
    letter-spacing: 0.04em; border-bottom: 1px solid var(--line-strong); }
  .blank { border-left: 1px solid var(--line); }
  tr { break-inside: avoid; }
  td { padding: 8px 6px; vertical-align: top; border-bottom: 1px solid var(--line); overflow-wrap: break-word; }
  /* Line breaks typed in a field are kept; only the text itself, or the template's spaces would show. */
  .text { white-space: pre-wrap; }
  .num { color: var(--muted); }
  .dialogue { font-size: 1.05em; }
  /* Who says the row (#221), above its dialogue; none is the narrator. */
  .who { margin: 0 0 2px; font-size: 0.8em; font-weight: 600; letter-spacing: 0.04em; text-transform: uppercase; }
  .screen { color: var(--ink-2); }
  .files { font-size: 0.9em; }
  .files div + div { margin-top: 4px; }
  .files img { display: block; max-width: 100%; max-height: 22mm; margin-bottom: 2px; border-radius: var(--radius-s); }
  /* A video's play mark and length on its still (EX-31). */
  .pic { position: relative; display: inline-block; max-width: 100%; }
  .play { position: absolute; left: 3px; bottom: 5px; display: inline-flex; align-items: center; gap: 2px; padding: 0 4px; border-radius: var(--radius-s);
    background: color-mix(in srgb, var(--ink) 72%, transparent); color: var(--white); font-size: 0.9em; font-weight: 600; print-color-adjust: exact; -webkit-print-color-adjust: exact; }
  .play :global(svg) { fill: currentColor; }
  .words, .target, .note { color: var(--muted); }
  .target { display: block; }
  .note { margin: 0 0 4px; font-size: 0.9em; white-space: pre-wrap; }
  .section td { padding-top: 14px; font-size: 1.1em; font-weight: 600; border-bottom: 1px solid var(--line-strong); }
  /* The Notes lines: printed, at the foot of every page, above the footer; on screen, at the foot of the preview's
     page. Their height is fixed, and printed, .room (the rows' bottom padding, cloned onto every page) is just as tall.
     A repeated <tfoot> did this before #356, but Chrome stops repeating one taller than a quarter of the page. */
  .lines { box-sizing: border-box; height: calc(var(--lines) * 8mm + 2.4em); padding-top: 0.6em; }
  @media print { .print-view .lines { position: fixed; left: 0; right: 0; bottom: 0; background: var(--white); } }
  .room { padding-bottom: calc(var(--lines) * 8mm + 2.4em); box-decoration-break: clone; -webkit-box-decoration-break: clone; }
  /* The preview is one page: the rows scroll in what the lines leave of it (#356). */
  .on-screen { display: flex; flex-direction: column; height: 100%; }
  .on-screen .rows { flex: 1 1 0; min-height: 0; overflow: auto; }
  .on-screen .lines { flex: none; }
  h2 { margin: 0; font-size: 1.1em; line-height: 1.6; font-weight: 600; }
  .line { height: 8mm; border-bottom: 1px solid var(--line-strong); }
  .sheet :global(a) { color: inherit; }
  .sources { padding-top: 1.2em; }
  .sources p { margin: 0.3em 0 0; padding-left: 1.6em; text-indent: -1.6em; overflow-wrap: anywhere; }
  .sources :global(a) { color: inherit; }
  .sheet :global(sup.cite) { font-size: 0.7em; }
  .credits { padding-top: 1.2em; break-inside: avoid; }
  .credits p { display: grid; grid-template-columns: 30% 1fr; gap: 1em; margin: 0.3em 0 0; }
  .credits .role { color: var(--ink-2); }
</style>
