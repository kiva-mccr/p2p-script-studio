<script lang="ts" module>
  import { tourStep } from '../lib/tour';

  // This part's own cards in the guided tour (TR-1, lib/tour.md): the tour is made of what the screens declare.
  tourStep('assets', 10, { target: 'assets-list', title: 'Everything the video needs', text: 'Every file and link in the script, as tiles; what still needs doing (to find, missing) sits in a band above them. Click a tile to see it big.' });
  tourStep('assets', 20, { target: 'assets-jump', title: 'Go to the row', text: 'A row number on a tile takes you to that row in Write.' });
  tourStep('assets', 30, { target: 'assets-order', title: 'Order, tiles or a list', text: 'Order by what needs doing, or row by row under the section names; Tiles and List beside it switch the view. Every script, at the top, shows the files of all your scripts.' });
</script>

<script lang="ts">
  import { lock } from '../lib/lock.svelte';
  import { opens } from '../lib/opening.svelte';
  import { assetFile } from '../lib/folder';
  import { openFile } from '../lib/openfile';
  import { assetKey, assetList, assetRows, type Asset } from '../lib/assets';
  import Prune from './Prune.svelte';
  import type { Offer } from '../lib/undo.svelte';
  import { kindName } from '../lib/filekinds';
  import { thumbKey } from '../lib/thumbs';
  import { onDestroy } from 'svelte';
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
  import AssetNeeds from './AssetNeeds.svelte';
  import SharedFiles from './SharedFiles.svelte';
  import FileTile from './FileTile.svelte';
  import FileList, { type Line } from './FileList.svelte';
  import IconButton from './IconButton.svelte';
  import LayoutGrid from '@lucide/svelte/icons/layout-grid';
  import List from '@lucide/svelte/icons/list';
  import { TilePics, type TileFile } from '../lib/tilepics.svelte';
  import { tabGrid } from '../lib/tabgrid';
  import { factsOf, type Facts } from '../lib/fileinfo';
  import { eachAtOnce } from '../lib/atonce';
  import { clock } from '../lib/time';
  import { readVideo } from '../lib/published';

  // The Assets tab (EX-6, mock-up 12; an asset browser since AS-37b, Kiva's picks 2026-12-19: tiles first, what needs
  // doing in a band on top). `missing`: the paths not in the folder, worked out by the Editor so the tab's count and
  // this list always agree; `checked` is false till it has looked once (AP-75: no "missing" can show yet).
  // onJump: go to a row in Write.
  let { script = $bindable(), dir, root, folderName = '', missing, checked = true, onFiles = () => {}, onJump, onNotice, onChange, onApart, onUndo }: {
    script: Script; dir: FileSystemDirectoryHandle; root: FileSystemDirectoryHandle; folderName?: string; missing: Set<string>; checked?: boolean; onFiles?: () => void; onJump: (row: number) => void;
    onNotice: (message: string) => void; onChange: () => void; onApart: () => void; onUndo: (offer: Offer) => void;
  } = $props();
  opens('tab: Assets', () => checked);

  const byRow = $derived(choices.get('assets-order') === 'row');
  const view = $derived(choices.get('assets-view') === 'list' ? 'list' : 'grid');
  const rows = $derived(assetRows(script));
  const all = $derived(assetList(script));
  const used = $derived(rows.filter((r) => r.assets.length).length);
  // The words of the first row a file is used in (#212, board 82), shown under its name in the List.
  const words = $derived(new Map(rows.map((r) => [r.n, r.excerpt])));
  // AS-16a (Kiva's picks, 2026-12-13): the kind chips and Find (typos forgiven, lib/browse.ts) narrow the tiles, by a
  // file's name, its link or note, and the words of the rows using it. `all` and the counts at the top stay whole.
  // AS-37c (Kiva's pick 2026-12-19, "A switch in the tab"): Every script draws every script's files here
  // (SharedFiles, as the script list's Files window does), this script's first. It starts on This script each time.
  let every = $state(false);
  let query = $state('');
  let chip = $state<Chip>('all');
  const needs = (a: Asset) => a.kind === 'words' || (a.kind === 'path' && missing.has(a.target));
  const kinded = (a: Asset) => ({ kind: a.kind, name: a.kind === 'path' ? a.target : a.label, needs: needs(a) });
  const hay = (a: Asset) => `${a.label} ${a.kind === 'words' ? '' : a.target} ${a.rows.map((n) => words.get(n) ?? '').join(' ')}`;
  const kept = $derived(new Set(findIn(all.filter((a) => fits(chip, kinded(a))), query, hay).map(assetKey)));
  const shown = $derived(all.filter((a) => kept.has(assetKey(a))));
  const lostAll = $derived(all.filter((a) => a.kind === 'path' && missing.has(a.target)).length);
  const findAll = $derived(all.filter((a) => a.kind === 'words').length);
  // What needs doing (the band): the missing files, then the notes. The rest are the tiles.
  const todo = $derived([...shown.filter((a) => a.kind === 'path' && missing.has(a.target)), ...shown.filter((a) => a.kind === 'words')]);
  const here = $derived(shown.filter((a) => !needs(a)));
  // By row: only the rows with a tile kept, each with only what is kept.
  const listed = $derived(rows.map((r) => ({ ...r, assets: r.assets.filter((a) => !needs(a) && kept.has(assetKey(a))) })).filter((r) => r.assets.length));
  // Files with a camera's name (AS-10): the button counts them and isn't shown when there are none. The window takes
  // the list as it is when opened.
  const unnamed = $derived(checked ? toName(script, missing) : []);
  let naming = $state<{ path: string; rows: number[] }[] | null>(null);

  // The published video's thumbnail when no row has it (YT-2b, Kiva's yes 2026-12-19): uploaded on Export › Published
  // video, it has a tile of its own marked "Thumbnail", after the rows' files. Read once as the tab opens.
  let thumbnail = $state<Asset | null>(null);
  $effect(() => {
    let gone = false;
    void readVideo(dir).then(async ({ thumbnail: path }) => {
      if (gone || !path.startsWith('assets/') || all.some((a) => a.kind === 'path' && a.target.toLowerCase() === path.toLowerCase())) return;
      if (await assetFile(dir, path).catch(() => null)) thumbnail = gone ? null : { kind: 'path', label: path.slice(7), target: path, line: '', rows: [], who: [] };
    }, () => {});
    return () => void (gone = true);
  });

  // The tiles (AS-37, screens/FileTile.md): their pictures, lengths and skims are this tab's `TilePics`, let go with it.
  // A TIFF and a PDF's page 1 get a picture here too, as the tab's list had (AP-19).
  const pics = new TilePics(['tif', 'pdf']);
  onDestroy(() => pics.close());
  const tiles = new Map<string, TileFile>(); // one per file while the tab is open, so a tile keeps its own
  function tileOf(a: Asset): TileFile {
    const key = assetKey(a);
    let tile = tiles.get(key);
    if (!tile) tiles.set(key, (tile = { key, name: a.kind === 'link' ? a.label : a.target.slice(a.target.lastIndexOf('/') + 1), kind: a.kind === 'link' ? 'link' : 'path', path: a.target,
      thumb: thumbKey(dir.name, a.target), read: () => assetFile(dir, a.target) }));
    return tile;
  }

  // The List (AS-16c's, screens/FileList.md): each file's facts are read only while it is shown, four at a time, once.
  let facts = $state<Record<string, Facts>>({});
  const factsAsked = new Set<string>();
  $effect(() => {
    if (view !== 'list') return;
    const ask = here.filter((a) => a.kind === 'path' && !factsAsked.has(a.target));
    ask.forEach((a) => factsAsked.add(a.target));
    void eachAtOnce(ask, async (a) => {
      const file = pics.closed ? null : await assetFile(dir, a.target).catch(() => null);
      const got = file && (await factsOf(file, a.target));
      if (got && !pics.closed) facts = { ...facts, [a.target]: got };
    }, 4);
  });
  const byKey = $derived(new Map(here.map((a) => [assetKey(a), a])));
  const lines = $derived(here.map((a): Line => {
    const seconds = pics.lengths[assetKey(a)];
    return { key: assetKey(a), name: tileOf(a).name, from: words.get(a.rows[0]) ?? '', own: false, uses: '', kind: a.kind === 'link' ? 'Link' : kindName(a.target),
      facts: facts[a.target] ?? (seconds ? { seconds } : undefined), place: -1 };
  }));

  // Rename (AS-16c, Kiva 2026-12-13: "rename … for sure"; here in the Assets tab): F2 or the right-click menu puts a
  // box over a file's name; Enter (or leaving it) renames the file in assets/ and on every row, one Undo step (AS-10's
  // renameAsset); Esc leaves it. Only a file of this script's own assets/ that is there, and not while locked.
  // `renaming` is the place being renamed, not the file: by row, a file in two rows has two places, and two boxes
  // fought for the keyboard (the fresh-eyes review). `at` is the row by row, 0 otherwise.
  let renaming = $state<string | null>(null);
  const placeId = (a: Asset, at: number) => `${at}:${a.target}`;
  let typed = $state('');
  const canRename = (a: Asset) => a !== thumbnail && !lock.on && a.kind === 'path' && /^assets\/[^/]+$/.test(a.target) && !missing.has(a.target);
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
    e.stopPropagation(); // the grid's arrows are for the tiles
    if (e.key === 'Enter') (e.preventDefault(), void rename(a, at));
    else if (e.key === 'Escape') (e.preventDefault(), (renaming = null));
  }
  // AS-17 (Kiva's picks, 2026-12-13): a click on a file shows it big here (screens/LookBig.md), as in Reuse a file;
  // ← and → go through the files as listed. A link opens the link.
  let look = $state<Asset | null>(null);
  let lookFrom: HTMLElement | null = null; // what was clicked: the focus goes back to it
  const lookable = $derived([...new Map((byRow && view === 'grid' ? listed.flatMap((r) => r.assets) : here).filter((a) => a.kind === 'path').map((a) => [a.target, a])).values()]);
  const lookAt = (by: number) => lookable[lookable.findIndex((a) => a.target === look?.target) + by];
  function show(a: Asset, from?: EventTarget | null) {
    if (a.kind !== 'path') return void open(a);
    lookFrom = from instanceof HTMLElement ? from : null;
    look = a;
  }
  function unlook() {
    look = null;
    lookFrom?.focus();
  }
  // Space shows it big (Enter is the tile's own click, the same here); F2 renames.
  function tileKey(e: KeyboardEvent, a: Asset, at: number) {
    if (e.key === 'F2') (e.preventDefault(), startRename(a, at));
    else if (e.key === ' ' && !e.repeat) (e.preventDefault(), show(a, e.currentTarget));
  }
  const fileActs = (a: Asset, at = 0) => () => [
    a.kind === 'path' && { name: 'See it big', key: 'Space', run: () => show(a) },
    { name: a.kind === 'link' ? 'Open the link' : 'Open in a new tab', run: () => void open(a) },
    canRename(a) && { name: 'Rename', key: 'F2', run: () => startRename(a, at) },
    '-' as const,
    ...a.rows.map((n) => ({ name: `Go to row ${n}`, run: () => onJump(n) })),
  ];
  const withKey = (k: string, run: (a: Asset) => void) => { const a = byKey.get(k); if (a) run(a); };

  async function open(asset: Asset) {
    if (asset.kind === 'link') return void window.open(asset.target, '_blank', 'noopener');
    const file = await assetFile(dir, asset.target);
    if (!file) return onNotice(`${asset.target} isn't in the script's folder. If someone just added it, the shared folder may still be syncing.`);
    openFile(file, asset.target);
  }
</script>

{#snippet renameBox(asset: Asset, at: number)}
  <input class="rename" aria-label="New name for {asset.target.slice(7)}" bind:value={typed} {@attach pickStem} onkeydown={(e) => nameKey(e, asset, at)} onblur={() => rename(asset, at)} data-hide />
{/snippet}

{#snippet tile(asset: Asset, at: number)}
  <FileTile {pics} file={tileOf(asset)} uses={'\u00a0'} actsOf={acts(fileActs(asset, at))} onclick={(e) => show(asset, e.currentTarget)} onkeydown={(e) => tileKey(e, asset, at)}>
    <span class="rows">{#each asset.rows as n (n)}<button class="jump" data-tour="assets-jump" onclick={() => onJump(n)}>Row {n}</button>{/each}</span>
    {#if renaming === placeId(asset, at)}{@render renameBox(asset, at)}{/if}
  </FileTile>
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
    <span class="scope" role="group" aria-label="Whose files">{#each [[false, 'This script'], [true, 'Every script']] as const as [v, name] (name)}<button aria-pressed={every === v} onclick={() => (every = v)}>{name}</button>{/each}</span>
    {#if all.length && !every}<label class="find">Find <input bind:value={query} placeholder="name or words in its rows" /></label>{/if}
  </div>

  {#if every}
    <SharedFiles {root} here={folderName} {dir} inline onClose={() => (every = false)} />
  {:else}

  {#if all.length}
    <div class="narrow">
      <KindChips items={all.map(kinded)} bind:value={chip} />
      <button class="outline" data-tour="assets-order" onclick={() => choices.set('assets-order', byRow ? '' : 'row')}>Order: {byRow ? 'by row' : 'by what needs doing'}</button>
      <span class="views" role="group" aria-label="View">{#each [['grid', 'Tiles', LayoutGrid], ['list', 'List', List]] as const as [v, name, icon] (v)}<IconButton {icon} label={name} aria-pressed={view === v} onclick={() => choices.set('assets-view', v === 'list' ? 'list' : '')} />{/each}</span>
    </div>
  {/if}
  {#if !all.length}
    <p class="empty">No files, links or notes in the Files column yet.<span class="help"> Add them in Write.</span></p>
  {:else if !shown.length}
    <p class="empty">{query.trim() ? 'Nothing matches ' : 'Nothing here.'}{#if query.trim()}"<span data-hide>{query.trim()}</span>".{/if}</p>
  {/if}
  {#if todo.length}<AssetNeeds bind:script items={todo} {missing} {dir} {root} {folderName} {onFiles} {onJump} {onNotice} {onChange} {onApart} {onUndo} />{/if}
  {#if here.length}
    <div class="files" data-tour="assets-list" data-dots="off" {@attach tabGrid}>
      {#if view === 'list'}
        <FileList {lines} rowsOf={(k) => byKey.get(k)?.rows ?? []} {onJump} editing={renaming?.startsWith('0:') ? `path:${renaming.slice(2)}` : undefined} onClick={(k, e) => withKey(k, (a) => show(a, e.currentTarget))} onDouble={() => {}}
          onKey={(k, e) => withKey(k, (a) => tileKey(e, a, 0))} actsOf={(k) => { const a = byKey.get(k); return acts(a ? fileActs(a) : () => []); }}>
          {#snippet edit(k: string)}{@const a = byKey.get(k)}{#if a}{@render renameBox(a, 0)}{/if}{/snippet}
        </FileList>
      {:else if byRow}
        {#each listed as row, i (row.n)}
          {#if row.section && row.section !== listed[i - 1]?.section}<h2 class="section" data-hide>{row.section}</h2>{/if}
          <div class="by-row">
            <button class="jump row" data-tour="assets-jump" onclick={() => onJump(row.n)}>Row {row.n}</button>
            <div class="grid">{#each row.assets as asset (asset.line)}{@render tile(asset, row.n)}{/each}</div>
          </div>
        {/each}
      {:else}
        <h2>In the folder or linked</h2>
        <div class="grid">{#each here as asset (asset.line)}{@render tile(asset, 0)}{/each}</div>
      {/if}
    </div>
  {/if}
  {#if thumbnail && !query.trim() && (chip === 'all' || chip === 'pictures')}
    <h2>Published video</h2>
    <div class="grid" role="group" aria-label="Thumbnail">
      <FileTile {pics} file={tileOf(thumbnail)} uses="Thumbnail" actsOf={acts(fileActs(thumbnail))} onclick={(e) => thumbnail && show(thumbnail, e.currentTarget)}
        onkeydown={(e) => thumbnail && tileKey(e, thumbnail, 0)} />
    </div>
  {/if}
  <p class="hint help">A row number goes to that row in Write; a click on a file shows it big. Links are listed but not checked online.</p>
  <Prune {script} {dir} {onUndo} {onNotice} />
  {/if}
</section>

{#if look}
  {@const file = look}
  <LookBig name={file.target.replace(/^assets\//, '')} about={[file.rows.length ? `${file.rows.length === 1 ? 'Row' : 'Rows'} ${file.rows.join(', ')}` : 'Thumbnail', pics.lengths[assetKey(file)] ? clock(pics.lengths[assetKey(file)]) : ''].filter(Boolean).join(' · ')} read={() => assetFile(dir, file.target)}
    canStep={(by) => !!lookAt(by)} onOpen={() => open(file)} onStep={(by) => (look = lookAt(by) ?? look)} onClose={unlook} />
{/if}

{#if naming}
  <NameFiles script={() => script} {dir} files={naming} {words} {onApart} {onUndo} {onNotice} onClose={() => (naming = null)} />
{/if}

<style>
  .assets { max-width: 980px; margin: 0 auto; }
  .top { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; margin-bottom: 12px; }
  h1 { margin: 0; font-size: var(--text-4xl); font-weight: 600; }
  .sum { flex: 1 1 200px; margin: 0; font-size: var(--text-m); color: var(--muted); }
  .narrow { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; margin-bottom: 12px; }
  .narrow > :global(:first-child) { flex: 1 1 300px; }
  .find { display: flex; align-items: center; gap: 6px; font-size: var(--text-m); color: var(--muted); }
  .find input { width: 230px; min-height: 36px; box-sizing: border-box; padding: 0 10px; border: 1px solid var(--line-strong);
    border-radius: var(--radius-m); font: inherit; font-size: var(--text-m); color: var(--ink); }
  .scope { display: flex; border: 1px solid var(--line-strong); border-radius: var(--radius-m); overflow: hidden; }
  .scope button { min-height: 34px; padding: 0 11px; border: 0; background: none; font-size: var(--text-m); color: var(--muted); white-space: nowrap; }
  .scope button[aria-pressed='true'] { background: var(--tray); color: var(--ink); font-weight: 600; }
  .views { display: flex; border: 1px solid var(--line-strong); border-radius: var(--radius-m); overflow: hidden; }
  .views :global(button) { min-width: 36px; min-height: 34px; border: 0; background: none; color: var(--muted); }
  .views :global(button[aria-pressed='true']) { background: var(--tray); color: var(--ink); }
  .bad { color: var(--danger); }
  .outline, .name-files { min-height: 36px; padding: 0 12px; font-size: var(--text-m); }
  h2 { margin: 16px 0 8px; font-size: var(--text-s); font-weight: 600; color: var(--muted); text-transform: uppercase; letter-spacing: 0.04em; }
  h2.section { margin-top: 20px; font-size: var(--text-l); color: var(--ink); text-transform: none; letter-spacing: 0; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: 10px; }
  .by-row { display: flex; align-items: flex-start; gap: 12px; margin-bottom: 10px; }
  .by-row .grid { flex: 1; }
  /* A tile's row numbers sit on its last line (FileTile draws them in its cell, over the tile). */
  .rows { position: absolute; left: 8px; right: 8px; bottom: 7px; display: flex; gap: 8px; height: 20px; overflow: hidden; }
  .jump { min-height: 20px; padding: 0 2px; border: 0; border-radius: var(--radius-s); background: none; color: var(--accent); font-size: var(--text-s); white-space: nowrap; }
  .jump:hover { background: var(--accent-tint); }
  .jump.row { flex: none; width: 60px; min-height: 32px; font-size: var(--text-m); text-align: left; }
  .rename { position: absolute; left: 6px; right: 6px; bottom: 28px; z-index: 1; min-height: 28px; box-sizing: border-box; padding: 0 6px; border: 1px solid var(--accent);
    border-radius: var(--radius-m); background: var(--white); font: inherit; font-size: var(--text-m); color: var(--ink); }
  .files :global(td .rename) { position: static; width: min(100%, 320px); margin: 6px 10px; }
  .empty, .hint { font-size: var(--text-m); color: var(--muted); }
  .empty { padding: 24px 0; }
  .hint { margin: 12px 0 0; }
</style>
