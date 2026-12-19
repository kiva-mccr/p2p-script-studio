<script lang="ts">
  // What needs doing, in a band at the top of the Assets tab (AS-37b, Kiva's pick 2026-12-19: "A band on top"): the
  // files a row names that aren't in the folder, then the notes for shots still to find or film, each a dashed tile
  // with its row numbers, who is finding it (Finders, AS-2) and its quick-add (QuickAdd, AS-18).
  import { lock } from '../lib/lock.svelte';
  import { acts } from '../lib/acts';
  import { assetKey, type Asset } from '../lib/assets';
  import { bare, withFinders } from '../lib/finders';
  import { fileDrag } from '../lib/filedrag.svelte';
  import { listPeople, type Person } from '../lib/people';
  import { readFileRef, type Script } from '../lib/script';
  import type { Offer } from '../lib/undo.svelte';
  import Finders from './Finders.svelte';
  import QuickAdd from './QuickAdd.svelte';

  // `items`: the missing files, then the notes, as the tab's Find and chips leave them. `missing`: the paths not in
  // the folder. Giving a shot to people (#211) changes the script's Files lines and calls onChange.
  let { script = $bindable(), items, missing, dir, root, folderName = '', onFiles, onJump, onNotice, onChange, onApart, onUndo }: {
    script: Script; items: Asset[]; missing: Set<string>; dir: FileSystemDirectoryHandle; root: FileSystemDirectoryHandle; folderName?: string;
    onFiles: () => void; onJump: (row: number) => void; onNotice: (message: string) => void; onChange: () => void; onApart: () => void; onUndo: (offer: Offer) => void;
  } = $props();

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

  // Quick-add (AS-18, Kiva's pick A, 2026-12-14; screens/QuickAdd.md): a note still to find gets Add, a missing file
  // of this script's own assets/ Find it… (not while locked). Files dropped on the tile are copied in as Choose a
  // file… does; while files are carried over one it is outlined and says where they go.
  const canFill = (a: Asset) => !lock.on && (a.kind === 'words' || (a.kind === 'path' && /^assets\/[^/]+$/.test(a.target) && missing.has(a.target)));
  const fillers: Record<string, QuickAdd> = {}; // read when a menu opens or a drop lands, so not reactive
  let dropAt = $state<string | null>(null);
  const carriesFiles = (e: DragEvent) => !!e.dataTransfer?.types.includes('Files');
  $effect(() => {
    if (!fileDrag.on) dropAt = null;
  });
  // Not through a window drawn in the tile (Reuse a file): a drop there isn't for the tile behind it.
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
  const itemActs = (a: Asset) => () => {
    const filler = canFill(a) && fillers[assetKey(a)];
    return [
      ...(filler ? [
        { name: a.kind === 'words' ? 'Add a file…' : 'Find it…', run: () => filler.choose() },
        { name: 'Reuse a file…', run: () => filler.reuse() },
        a.kind === 'words' && { name: 'Paste a link', run: () => filler.link() },
        '-' as const,
      ] : []),
      ...a.rows.map((n) => ({ name: `Go to row ${n}`, run: () => onJump(n) })),
    ];
  };
</script>

<section class="band" aria-label="Needs doing">
  <h2>Needs doing · {items.length}</h2>
  <ul>
    {#each items as asset (assetKey(asset))}
      {@const key = assetKey(asset)}
      {@const lost = asset.kind === 'path'}
      <li class={lost ? 'lost' : 'find'} class:drop-over={dropAt === key} {@attach acts(itemActs(asset))} ondragover={(e) => dragOver(e, asset)} ondrop={(e) => dropOn(e, asset)}
        ondragleave={(e) => dropAt === key && !(e.currentTarget as Element).contains(e.relatedTarget as Node | null) && (dropAt = null)}>
        <span class="pic">{lost ? 'Missing' : 'Still to find'}</span>
        <span class="name" title={lost ? asset.target : bare(asset.label)} data-hide>{lost ? asset.label : bare(asset.label)}</span>
        <span class="rows">{#each asset.rows as n (n)}<button class="jump" onclick={() => onJump(n)}>Row {n}</button>{/each}</span>
        {#if !lost}<Finders who={asset.who} what={bare(asset.label)} people={folderPeople} onSet={(names) => assign(asset, names)} />{/if}
        {#if canFill(asset)}<QuickAdd bind:this={fillers[key]} {asset} script={() => script} {dir} {root} here={folderName} {onFiles} {onApart} {onUndo} {onNotice} />{/if}
        {#if dropAt === key}<span class="drop-sign">Drop to fill {asset.rows.length === 1 ? 'row' : 'rows'} {asset.rows.join(', ')}</span>{/if}
      </li>
    {/each}
  </ul>
</section>

<style>
  .band { margin-bottom: 16px; padding: 10px 12px 12px; border-radius: var(--radius-xl); background: var(--flag-tint); }
  h2 { margin: 0 0 8px; font-size: var(--text-s); font-weight: 600; color: var(--warn-ink); text-transform: uppercase; letter-spacing: 0.04em; }
  ul { display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: 10px; margin: 0; padding: 0; list-style: none; }
  li { position: relative; display: flex; flex-direction: column; align-items: flex-start; gap: 6px; min-width: 0; padding: 8px; border: 1px dashed var(--warn-ink);
    border-radius: var(--radius-l); background: var(--white); font-size: var(--text-m); }
  li.lost { border-color: var(--danger); }
  .pic { display: flex; align-items: center; justify-content: center; align-self: stretch; height: 72px; border-radius: var(--radius-s); background: var(--flag-tint);
    font-size: var(--text-s); font-weight: 600; color: var(--warn-ink); }
  .lost .pic { background: var(--danger-tint); color: var(--danger); }
  .name { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 500; color: var(--ink); }
  .rows { display: flex; flex-wrap: wrap; gap: 2px 8px; }
  .jump { min-height: 20px; padding: 0 2px; border: 0; border-radius: var(--radius-s); background: none; color: var(--accent); font-size: var(--text-s); white-space: nowrap; }
  .jump:hover { background: var(--accent-tint); }
  li.drop-over { background: var(--accent-tint); box-shadow: inset 0 0 0 2px var(--accent); }
  .drop-sign { position: absolute; left: 8px; right: 8px; top: 30px; pointer-events: none; padding: 4px 10px; border-radius: var(--radius-m); background: var(--accent);
    color: var(--white); font-size: var(--text-m); font-weight: 600; text-align: center; }
</style>
