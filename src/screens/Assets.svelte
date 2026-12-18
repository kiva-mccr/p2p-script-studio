<script lang="ts" module>
  import { tourStep } from '../lib/tour';

  // This part's own cards in the guided tour (TR-1, lib/tour.md): the tour is made of what the screens declare.
  tourStep('assets', 10, { target: 'assets-list', title: 'Everything the video needs', text: 'Every file, link and "still to find" note in the script, grouped by what needs doing.' });
  tourStep('assets', 20, { target: 'assets-jump', title: 'Go to the row', text: 'A row number takes you to that row in Write. A name shows the file big, or opens the link.' });
  tourStep('assets', 30, { target: 'assets-order', title: 'Two ways to list', text: 'By what needs doing, or row by row under the section names.' });
</script>

<script lang="ts">
  import { lock } from '../lib/lock.svelte';
  import { opens } from '../lib/opening.svelte';
  import { assetFile } from '../lib/folder';
  import { openFile } from '../lib/openfile';
  import { assetKey, assetList, assetRows, type Asset } from '../lib/assets';
  import { bare, withFinders } from '../lib/finders';
  import { listPeople, type Person } from '../lib/people';
  import { readFileRef } from '../lib/script';
  import Finders from './Finders.svelte';
  import Prune from './Prune.svelte';
  import type { Offer } from '../lib/undo.svelte';
  import { makePreview, revokePreview, type Preview } from '../lib/preview';
  import { fileKind } from '../lib/filekinds';
  import { thumbKey } from '../lib/thumbs';
  import { onDestroy, untrack } from 'svelte';
  import { choices } from '../lib/choices.svelte';
  import type { Script } from '../lib/script';
  import Loading from './Loading.svelte';
  import NameFiles from './NameFiles.svelte';
  import { newName, renameAsset, toName } from '../lib/naming';
  import { problem } from '../lib/problems';
  import { acts } from '../lib/acts';
  import KindChips from './KindChips.svelte';
  import LookBig from './LookBig.svelte';
  import { findIn, fits, type Chip } from '../lib/browse';
  import QuickAdd from './QuickAdd.svelte';
  import { fileDrag } from '../lib/filedrag.svelte';

  // The Assets tab (EX-6, mock-up 12). `missing`: the paths not in the folder, worked out by the Editor so the tab's
  // count and this list always agree; `checked` is false till it has looked once (AP-75: no "missing" can show yet).
  // onJump: go to a row in Write. Giving a missing shot to people (#211) changes the script's Files lines and calls
  // onChange, so it saves, merges and gets History like any edit.
  let { script = $bindable(), dir, root, folderName = '', missing, checked = true, onFiles = () => {}, onJump, onNotice, onChange, onApart, onUndo }: {
    script: Script; dir: FileSystemDirectoryHandle; root: FileSystemDirectoryHandle; folderName?: string; missing: Set<string>; checked?: boolean; onFiles?: () => void; onJump: (row: number) => void;
    onNotice: (message: string) => void; onChange: () => void; onApart: () => void; onUndo: (offer: Offer) => void;
  } = $props();
  opens('tab: Assets', () => checked);

  // The folder's people (Credits), read the first time + Who is clicked, not on opening the tab.
  let people: Promise<Person[]> | null = null;
  const folderPeople = () => (people ??= listPeople(root));

  // Every row's line for this note gets the same people, so the shot is one item wherever it's used.
  function assign(asset: Asset, names: string[]) {
    const key = assetKey(asset);
    for (const block of script.blocks) {
      if (block.type !== 'row') continue;
      const next = block.files.map((line) => (readFileRef(line.trim()).kind === 'words' && assetKey(readFileRef(line.trim())) === key ? withFinders(line.trim(), names) : line));
      if (next.some((line, i) => line !== block.files[i])) block.files = next;
    }
    onChange();
  }

  const byRow = $derived(choices.get('assets-order') === 'row');
  const rows = $derived(assetRows(script));
  const all = $derived(assetList(script));
  const used = $derived(rows.filter((r) => r.assets.length).length);
  // The words of the first row a file is used in (#212, board 82), shown beside it under "In the folder or linked".
  const words = $derived(new Map(rows.map((r) => [r.n, r.excerpt])));
  // AS-16a (Kiva's picks, 2026-12-13): the kind chips and Find (typos forgiven, lib/browse.ts) narrow the list, by a
  // file's name, its link or note, and the words of the rows using it. `all` and the counts at the top stay whole.
  let query = $state('');
  let chip = $state<Chip>('all');
  const kinded = (a: Asset) => ({ kind: a.kind, name: a.kind === 'path' ? a.target : a.label });
  const hay = (a: Asset) => `${a.label} ${a.kind === 'words' ? '' : a.target} ${a.rows.map((n) => words.get(n) ?? '').join(' ')}`;
  const kept = $derived(new Set(findIn(all.filter((a) => fits(chip, kinded(a))), query, hay).map(assetKey)));
  const narrowed = $derived(kept.size < all.length);
  const shown = $derived(all.filter((a) => kept.has(assetKey(a))));
  // By row, narrowed: only the rows with something kept, each with only what is kept.
  const listed = $derived(narrowed ? rows.map((r) => ({ ...r, assets: r.assets.filter((a) => kept.has(assetKey(a))) })).filter((r) => r.assets.length) : rows);
  const lostAll = $derived(all.filter((a) => a.kind === 'path' && missing.has(a.target)).length);
  const findAll = $derived(all.filter((a) => a.kind === 'words').length);
  const lost = $derived(shown.filter((a) => a.kind === 'path' && missing.has(a.target)));
  const toFind = $derived(shown.filter((a) => a.kind === 'words'));
  const here = $derived(shown.filter((a) => a.kind === 'link' || (a.kind === 'path' && !missing.has(a.target))));
  // Files with a camera's name (AS-10): the button counts them and isn't shown when there are none. The window takes
  // the list as it is when opened.
  const unnamed = $derived(checked ? toName(script, missing) : []);
  let naming = $state<{ path: string; rows: number[] }[] | null>(null);

  // Thumbnails (AP-19): pictures, TIFFs, a PDF's or Word file's page 1 (EX-32) and a frame of a video in the folder, as short-lived blob
  // URLs; linked images use their link. Each shows as soon as it's made (PF-21), pictures from their kept small copy,
  // and an edit makes only the new ones: the others stay until their file leaves the list.
  const THUMBS = ['image', 'tif', 'pdf', 'word', 'video'];
  let previews = $state<Record<string, Preview>>({});
  const made = new Map<string, Preview>(); // made so far, by path (not reactive: the effect only adds to it)
  let wanted: string[] = [];
  const tried = new Set<string>(); // looked at once: one with no preview isn't read again while it stays in the list
  let filling = false;
  $effect(() => {
    wanted = here.filter((a) => a.kind === 'path' && THUMBS.includes(fileKind(a.target) ?? '')).map((a) => a.target);
    const keepOn = new Set(wanted);
    let dropped = false;
    for (const [path, preview] of made) if (!keepOn.has(path)) (revokePreview(preview), made.delete(path), (dropped = true));
    for (const path of tried) if (!keepOn.has(path)) tried.delete(path); // looked at again if it comes back
    if (dropped) untrack(() => (previews = Object.fromEntries(made)));
    void fill();
  });
  onDestroy(() => {
    wanted = [];
    made.forEach(revokePreview);
    made.clear();
  });
  async function fill() {
    if (filling) return;
    filling = true;
    try {
      for (let path; (path = wanted.find((p) => !tried.has(p))); ) {
        tried.add(path);
        const file = await assetFile(dir, path);
        const preview = file && (await makePreview(file, path, thumbKey(dir.name, path)));
        if (!preview) continue;
        if (!wanted.includes(path) || made.has(path)) revokePreview(preview);
        else (made.set(path, preview), (previews = { ...previews, [path]: preview }));
      }
    } finally {
      filling = false;
    }
  }

  // Rename (AS-16c, Kiva 2026-12-13: "rename … for sure"; here in the Assets tab): F2 or the right-click menu turns a
  // file's name into a box; Enter (or leaving it) renames the file in assets/ and on every row, one Undo step (AS-10's
  // renameAsset); Esc leaves it. Only a file of this script's own assets/ that is there, and not while locked.
  // `renaming` is the place being renamed, not the file: by row, a file in two rows has two places, and two boxes
  // fought for the keyboard (the fresh-eyes review). `at` is the row by row, 0 in the by-need list.
  let renaming = $state<string | null>(null);
  const placeId = (a: Asset, at: number) => `${at}:${a.target}`;
  let typed = $state('');
  const canRename = (a: Asset) => !lock.on && a.kind === 'path' && /^assets\/[^/]+$/.test(a.target) && !missing.has(a.target);
  function startRename(a: Asset, at: number) {
    if (!canRename(a)) return;
    typed = a.target.slice(7);
    renaming = placeId(a, at);
  }
  async function rename(a: Asset, at: number) {
    if (renaming !== placeId(a, at)) return;
    renaming = null;
    if (!canRename(a)) return; // locked, or the file gone, while the box was open
    const old = a.target.slice(7), wanted = newName(old, typed);
    if (!wanted) return;
    try {
      const done = await renameAsset(dir, () => script, a.target, wanted, onApart);
      onUndo({ name: done.path.slice(7), what: ' is the new name, in assets/ and its rows.', back: done.back, again: done.again });
    } catch (e) {
      onNotice(problem(`${old} couldn't be renamed. If the shared folder is busy, wait a moment and try again.`, 'renaming a file', e));
    }
  }
  // The name box, its stem chosen so typing replaces the name and keeps the extension.
  const pickStem = (box: HTMLInputElement) => {
    box.focus();
    const dot = box.value.lastIndexOf('.');
    box.setSelectionRange(0, dot > 0 ? dot : box.value.length);
  };
  function nameKey(e: KeyboardEvent, a: Asset, at: number) {
    if (e.key === 'Enter') (e.preventDefault(), void rename(a, at));
    else if (e.key === 'Escape') (e.preventDefault(), e.stopPropagation(), (renaming = null));
  }
  // AS-17 (Kiva's picks, 2026-12-13): a click on a file's picture or name shows it big here (screens/LookBig.md), as
  // in Reuse a file, where it opened a new browser tab before; ← and → go through the files as listed. A link still
  // opens the link, and a missing file still says so.
  let look = $state<Asset | null>(null);
  let lookFrom: HTMLElement | null = null; // what was clicked: the focus goes back to it
  const canLook = (a: Asset) => a.kind === 'path' && !missing.has(a.target);
  const lookable = $derived([...new Map((byRow ? listed.flatMap((r) => r.assets) : here).filter(canLook).map((a) => [a.target, a])).values()]);
  const lookAt = (by: number) => lookable[lookable.findIndex((a) => a.target === look?.target) + by];
  function show(a: Asset, from?: EventTarget | null) {
    if (!canLook(a)) return void open(a);
    lookFrom = from instanceof HTMLElement ? from : null;
    look = a;
  }
  function unlook() {
    look = null;
    lookFrom?.focus();
  }
  const fileActs = (a: Asset, at = 0) => () => [
    ...(at ? [] : fillActs(a)),
    canLook(a) && { name: 'See it big', run: () => show(a) },
    a.kind !== 'words' && { name: a.kind === 'link' ? 'Open the link' : 'Open in a new tab', run: () => void open(a) },
    canRename(a) && { name: 'Rename', key: 'F2', run: () => startRename(a, at) },
    '-' as const,
    ...a.rows.map((n) => ({ name: `Go to row ${n}`, run: () => onJump(n) })),
  ];

  // Quick-add (AS-18, Kiva's pick A, 2026-12-14; screens/QuickAdd.md): a note still to find gets Add, a missing file
  // of this script's own assets/ Find it… (not while locked). Files dropped on the item are copied in as Choose a
  // file… does; while files are carried over one it is outlined and says where they go.
  const canFill = (a: Asset) => !lock.on && (a.kind === 'words' || (a.kind === 'path' && /^assets\/[^/]+$/.test(a.target) && missing.has(a.target)));
  const fillers: Record<string, QuickAdd> = {}; // read when a menu opens or a drop lands, so not reactive
  let dropAt = $state<string | null>(null);
  const carriesFiles = (e: DragEvent) => !!e.dataTransfer?.types.includes('Files');
  $effect(() => {
    if (!fileDrag.on) dropAt = null;
  });
  // Not through a window drawn in the item (Reuse a file): a drop there isn't for the item behind it.
  const inWindow = (e: DragEvent) => e.target instanceof Element && !!e.target.closest('dialog');
  function dragOver(e: DragEvent, a: Asset) {
    if (!canFill(a) || !carriesFiles(e) || inWindow(e)) return;
    e.preventDefault();
    e.dataTransfer!.dropEffect = 'copy';
    dropAt = assetKey(a);
  }
  function dropOn(e: DragEvent, a: Asset) {
    if (!canFill(a) || !carriesFiles(e) || inWindow(e)) return;
    e.preventDefault();
    dropAt = null;
    void fillers[assetKey(a)]?.add(Array.from(e.dataTransfer!.files));
  }
  const fillActs = (a: Asset) => {
    const filler = canFill(a) && fillers[assetKey(a)];
    return filler ? [
      { name: a.kind === 'words' ? 'Add a file…' : 'Find it…', run: () => filler.choose() },
      { name: 'Reuse a file…', run: () => filler.reuse() },
      a.kind === 'words' && { name: 'Paste a link', run: () => filler.link() },
      '-' as const,
    ] : [];
  };

  function order() {
    choices.set('assets-order', byRow ? '' : 'row');
  }

  async function open(asset: Asset) {
    if (asset.kind === 'link') return void window.open(asset.target, '_blank', 'noopener');
    const file = await assetFile(dir, asset.target);
    if (!file) return onNotice(`${asset.target} isn't in the script's folder. If someone just added it, the shared folder may still be syncing.`);
    openFile(file, asset.target);
  }

  // A video's thumbnail is its still (AP-39), never a player.
  function thumb(a: Asset): string | null {
    const preview = a.kind === 'path' ? previews[a.target] : null;
    if (preview?.kind === 'video') return preview.still;
    if (preview && 'url' in preview) return preview.url;
    return null; // a picture on another site is never loaded (SE-1, the user's pick): its link shows ↗
  }
</script>

{#snippet opener(asset: Asset, at: number)}
  {#if renaming === placeId(asset, at)}
    <input class="rename" aria-label="New name for {asset.target.slice(7)}" bind:value={typed} {@attach pickStem} onkeydown={(e) => nameKey(e, asset, at)} onblur={() => rename(asset, at)} data-hide />
  {:else}
    <button class="open" onclick={(e) => show(asset, e.currentTarget)} onkeydown={(e) => e.key === 'F2' && (e.preventDefault(), startRename(asset, at))}><span data-hide>{asset.label}</span></button>
  {/if}
{/snippet}

{#snippet item(asset: Asset, kind: 'lost' | 'find' | 'here')}
  {@const t = thumb(asset)}
  {@const key = assetKey(asset)}
  <li class={kind} class:drop-over={dropAt === key} {@attach acts(fileActs(asset))} ondragover={(e) => dragOver(e, asset)} ondrop={(e) => dropOn(e, asset)}
    ondragleave={(e) => dropAt === key && !(e.currentTarget as Element).contains(e.relatedTarget as Node | null) && (dropAt = null)}>
    {#if t && canLook(asset)}
      <!-- the name beside it does the same for the keyboard and a screen reader -->
      <button class="thumb" tabindex="-1" aria-hidden="true" onclick={(e) => show(asset, e.currentTarget)}><img src={t} alt="" onerror={(e) => ((e.currentTarget as HTMLElement).hidden = true)} /></button>
    {:else}
      <span class="thumb" aria-hidden="true">{#if asset.kind === 'link'}↗{/if}</span>
    {/if}
    <span class="name">
      {#if kind === 'find'}
        <span data-hide>{bare(asset.label)}</span>
      {:else}
        {@render opener(asset, 0)}
        <span class="where" data-hide>{asset.kind === 'link' ? asset.target.replace(/^https?:\/\//, '') : asset.target}</span>
      {/if}
    </span>
    {#if kind === 'here' && words.get(asset.rows[0])}
      <span class="excerpt" title={words.get(asset.rows[0])} data-hide>{words.get(asset.rows[0])}</span>
    {/if}
    {#if kind === 'find'}<Finders who={asset.who} what={bare(asset.label)} people={folderPeople} onSet={(names) => assign(asset, names)} />{/if}
    {#if canFill(asset)}<QuickAdd bind:this={fillers[key]} {asset} script={() => script} {dir} {root} here={folderName} {onFiles} {onApart} {onUndo} {onNotice} />{/if}
    {#if dropAt === key}<span class="drop-sign">Drop to fill {asset.rows.length === 1 ? 'row' : 'rows'} {asset.rows.join(', ')}</span>{/if}
    <span class="rows">
      {#each asset.rows as n (n)}<button class="jump" data-tour="assets-jump" onclick={() => onJump(n)}>Row {n}</button>{/each}
    </span>
  </li>
{/snippet}

<section class="assets" aria-label="Assets">
  <div class="top">
    <h1>Assets</h1>
    <p class="sum">
      {all.length} in {used} {used === 1 ? 'row' : 'rows'}{#if lostAll}{' · '}<span class="bad">{lostAll} missing</span>{/if}{#if findAll}{` · ${findAll} to find`}{/if}{#if !checked && all.length}<Loading text="Checking for missing files…" inline />{/if}
    </p>
    {#if unnamed.length}
      {#if !lock.on}<button class="primary name-files" onclick={() => (naming = unnamed.map((a) => ({ path: a.target, rows: a.rows })))}>Name files one by one · {unnamed.length}</button>{/if}
    {/if}
    <button class="outline" data-tour="assets-order" onclick={order}>Order: {byRow ? 'by row' : 'by what needs doing'}</button>
  </div>

  {#if all.length}
    <div class="narrow">
      <label class="find">Find <input bind:value={query} placeholder="name or words in its rows" /></label>
      <KindChips items={all.map(kinded)} bind:value={chip} />
    </div>
  {/if}
  {#if !all.length}
    <p class="empty">No files, links or notes in the Files column yet.<span class="help"> Add them in Write.</span></p>
  {:else if !shown.length}
    <p class="empty">{query.trim() ? 'Nothing matches ' : 'Nothing here.'}{#if query.trim()}"<span data-hide>{query.trim()}</span>".{/if}</p>
  {:else if byRow}
    <div class="box" data-tour="assets-list">
      {#each listed as row, i (row.n)}
        {#if row.section && row.section !== listed[i - 1]?.section}<h2 data-hide>{row.section}</h2>{/if}
        {#if row.assets.length}
          <div class="by-row">
            <button class="jump" data-tour="assets-jump" onclick={() => onJump(row.n)}>Row {row.n}</button>
            <ul>
              {#each row.assets as asset (asset.line)}
                {#if asset.kind === 'words'}
                  <li class="find">To find: <span data-hide>{bare(asset.label)}</span>{#if asset.who.length}{' · '}<span data-hide>{asset.who.join(', ')}</span>{/if}</li>
                {:else if asset.kind === 'path' && missing.has(asset.target)}
                  <li class="lost" {@attach acts(fileActs(asset, row.n))}><button class="open" onclick={() => open(asset)}><span data-hide>{asset.label}</span></button> · missing</li>
                {:else}
                  <li {@attach acts(fileActs(asset, row.n))}>{@render opener(asset, row.n)}{asset.kind === 'link' ? ' ↗' : ''}</li>
                {/if}
              {/each}
            </ul>
          </div>
        {/if}
      {/each}
    </div>
  {:else}
    <div class="box" data-tour="assets-list">
      {#if lost.length}
        <h2 class="lost-head">Missing from the folder</h2>
        <ul>{#each lost as asset (asset.line)}{@render item(asset, 'lost')}{/each}</ul>
      {/if}
      {#if toFind.length}
        <h2 class="find-head">Still to find or film</h2>
        <ul>{#each toFind as asset (assetKey(asset))}{@render item(asset, 'find')}{/each}</ul>
      {/if}
      {#if here.length}
        <h2>In the folder or linked</h2>
        <ul>{#each here as asset (asset.line)}{@render item(asset, 'here')}{/each}</ul>
      {/if}
    </div>
  {/if}
  <p class="hint help">A row number goes to that row in Write; a file's name shows it big. Links are listed but not checked online.</p>
  <Prune {script} {dir} {onUndo} {onNotice} />
</section>

{#if look}
  {@const file = look}
  <LookBig name={file.target.replace(/^assets\//, '')} about={`${file.rows.length === 1 ? 'Row' : 'Rows'} ${file.rows.join(', ')}`} read={() => assetFile(dir, file.target)}
    canStep={(by) => !!lookAt(by)} onOpen={() => open(file)} onStep={(by) => (look = lookAt(by) ?? look)} onClose={unlook} />
{/if}

{#if naming}
  <NameFiles script={() => script} {dir} files={naming} {words} {onApart} {onUndo} {onNotice} onClose={() => (naming = null)} />
{/if}

<style>
  .assets { max-width: 820px; margin: 0 auto; }
  .top { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; margin-bottom: 12px; }
  h1 { margin: 0; font-size: var(--text-4xl); font-weight: 600; }
  .sum { flex: 1 1 200px; margin: 0; font-size: var(--text-m); color: var(--muted); }
  .narrow { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 14px; margin-bottom: 12px; }
  .find { display: flex; align-items: center; gap: 6px; font-size: var(--text-m); color: var(--muted); }
  .find input { width: 230px; min-height: 32px; box-sizing: border-box; padding: 0 10px; border: 1px solid var(--line-strong);
    border-radius: var(--radius-m); font: inherit; font-size: var(--text-m); color: var(--ink); }
  .bad, .lost .open, li.lost { color: var(--danger); }
  .outline, .name-files { min-height: 40px; padding: 0 12px; font-size: var(--text-m); }
  .box { border: 1px solid var(--line); border-radius: var(--radius-xl); overflow: hidden; }
  h2 { margin: 0; padding: 10px 16px; background: var(--surface); font-size: var(--text-s); font-weight: 600; color: var(--muted);
    text-transform: uppercase; letter-spacing: 0.04em; }
  h2:not(:first-child) { border-top: 1px solid var(--line); }
  .lost-head { background: var(--danger-tint); color: var(--danger); }
  .find-head { background: var(--flag-tint); color: var(--warn-ink); }
  ul { margin: 0; padding: 0; list-style: none; }
  .box > ul > li { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; padding: 10px 16px; border-top: 1px solid var(--tray); }
  button.thumb { padding: 0; border: 0; cursor: zoom-in; }
  .thumb { flex: none; display: inline-flex; align-items: center; justify-content: center; width: 44px; height: 32px;
    border-radius: var(--radius-s); background: var(--tray); overflow: hidden; color: var(--accent); font-size: var(--text-m); }
  .thumb img { width: 100%; height: 100%; object-fit: cover; }
  .lost .thumb { border: 1px dashed var(--danger); box-sizing: border-box; }
  .find .thumb { background: var(--flag-tint); }
  li.drop-over { background: var(--accent-tint); box-shadow: inset 0 0 0 2px var(--accent); }
  .box > ul > li { position: relative; }
  .drop-sign { position: absolute; right: 16px; top: 50%; transform: translateY(-50%); pointer-events: none; padding: 4px 10px; border-radius: var(--radius-m); background: var(--accent); color: var(--white); font-size: var(--text-m); font-weight: 600; white-space: nowrap; }
  .name { flex: 1; min-width: 0; display: flex; flex-direction: column; }
  .here .name { flex: 0 1 auto; max-width: 40%; }
  .here .rows { margin-left: auto; }
  .excerpt { flex: 1; min-width: 0; font-size: var(--text-m); color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .find .name { color: var(--warn-ink); font-size: var(--text-l); }
  .open { align-self: flex-start; max-width: 100%; padding: 0; border: 0; background: none; color: var(--ink); font-size: var(--text-l);
    font-weight: 500; text-align: left; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .open:hover { text-decoration: underline; }
  .rename { align-self: flex-start; width: min(100%, 320px); min-height: 32px; box-sizing: border-box; padding: 0 8px; border: 1px solid var(--accent);
    border-radius: var(--radius-m); font: inherit; font-size: var(--text-l); color: var(--ink); }
  .where { font-size: var(--text-s); color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .rows { display: flex; flex-wrap: wrap; gap: 4px; justify-content: flex-end; }
  .jump { min-height: 32px; padding: 0 8px; border: 0; border-radius: var(--radius-m); background: none; color: var(--accent); font-size: var(--text-m); white-space: nowrap; }
  .jump:hover { background: var(--accent-tint); }
  .by-row { display: flex; align-items: flex-start; gap: 12px; padding: 8px 16px; border-top: 1px solid var(--tray); font-size: var(--text-l); }
  .by-row ul { flex: 1; display: flex; flex-direction: column; gap: 4px; padding-top: 6px; }
  .by-row .open { font-weight: 400; }
  li.find { color: var(--warn-ink); }
  .empty, .hint { font-size: var(--text-m); color: var(--muted); }
  .empty { padding: 24px 0; }
  .hint { margin: 8px 0 0; }
</style>
