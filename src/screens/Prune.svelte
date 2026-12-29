<script lang="ts" module>
  import { tourStep } from '../lib/tour';

  // This part's own cards in the guided tour (TR-1, lib/tour.md): the tour is made of what the screens declare.
  tourStep('assets', 40, { on: 2, target: 'assets-unused', title: 'Files no row uses', text: 'Files left in assets/ that no row names gather here. Move them out to removed/ in one go; Undo brings them back.' });
</script>

<script lang="ts">
  import { listVersions } from '../lib/history';
  import { openFile } from '../lib/openfile';
  import { makePreview, revokePreview, type Preview } from '../lib/preview';
  import { fileKind } from '../lib/filekinds';
  import { sizeText } from '../lib/time';
  import { lastUsed, moveBack, moveOut, removedFiles, unusedFiles, usedNames, type Unused } from '../lib/prune';
  import { problem } from '../lib/problems';
  import type { Offer } from '../lib/undo.svelte';
  import type { Script } from '../lib/script';
  import BroomIcon from './BroomIcon.svelte';

  // Files no row uses (AS-3, mock-up agreed by the user, 2026-12-04), at the bottom of the Assets tab: the files in
  // assets/ that no row names, all ticked; one button moves the ticked ones to removed/, with Undo.
  let { script, dir, onUndo, onNotice }: {
    script: Script; dir: FileSystemDirectoryHandle; onUndo: (offer: Offer) => void; onNotice: (message: string) => void;
  } = $props();

  let unused = $state<Unused[]>([]);
  let unticked = $state(new Set<string>());
  let last = $state(new Map<string, { name: string; when: string }>());
  let previews = $state<Record<string, Preview>>({});
  let moving = $state(false);
  let removed = $state({ count: 0, bytes: 0 });
  let round = $state(0); // bumped after a move or its Undo, so the list is read again

  // Read again only when the set of files the rows name changes, not on every key typed.
  const used = $derived([...usedNames(script)].sort().join('\n'));

  $effect(() => {
    void used;
    void round;
    let gone = false;
    const made: Preview[] = [];
    (async () => {
      const files = await unusedFiles(dir, script).catch(() => []);
      if (gone) return;
      unused = files;
      if (!files.length) removed = await removedFiles(dir);
      const next: Record<string, Preview> = {};
      for (const f of files) {
        if (!['image', 'tif', 'pdf', 'word', 'slides', 'page', 'video'].includes(fileKind(f.name) ?? '')) continue;
        const preview = await makePreview(f.file, f.name).catch(() => null);
        if (gone) return revokePreview(preview);
        if (preview) made.push((next[f.name] = preview));
      }
      previews = next;
      // When each was last named, from History: only read when there is something to show it for.
      if (files.length) {
        const versions = await listVersions(dir).catch(() => []);
        if (!gone) last = lastUsed(versions, files.map((f) => f.name));
      }
    })();
    return () => {
      gone = true;
      made.forEach(revokePreview);
    };
  });

  const ticked = $derived(unused.filter((f) => !unticked.has(f.name)));
  const total = $derived(unused.reduce((sum, f) => sum + f.size, 0));
  const chosen = $derived(ticked.reduce((sum, f) => sum + f.size, 0));

  function tick(name: string, on: boolean) {
    const next = new Set(unticked);
    if (on) next.delete(name);
    else next.add(name);
    unticked = next;
  }

  function thumb(name: string): string | null {
    const p = previews[name];
    if (p?.kind === 'video') return p.still;
    return p && 'url' in p ? p.url : null;
  }

  function when(name: string): string {
    const v = last.get(name);
    if (!v) return 'never in a row';
    const day = new Date(v.when).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
    return v.name ? `last in version ${v.name} · ${day}` : `last in a version of ${day}`;
  }

  async function moveTicked() {
    if (moving || !ticked.length) return;
    moving = true;
    try {
      const moved = await moveOut(dir, ticked.map((f) => f.name));
      const n = moved.length;
      onUndo({ what: `${n} ${n === 1 ? 'file' : 'files'} moved to removed/.`, icon: 'broom', back: async () => {
        await moveBack(dir, moved);
        round++;
      } });
    } catch (e) {
      onNotice(problem("Some files couldn't be moved. If the shared folder is busy, wait a moment and try again.", 'moving files out', e));
    } finally {
      moving = false;
      unticked = new Set();
      round++;
    }
  }
</script>

{#if unused.length}
  <section class="prune" aria-label="Not used in any row" data-tour="assets-unused">
    <h2>Not used in any row <span class="count">{unused.length} {unused.length === 1 ? 'file' : 'files'} · {sizeText(total)} in assets/</span></h2>
    <p class="help">No row's Files names these. Moving them out puts them in the script's removed/ folder, so the drive keeps them until someone empties it.</p>
    <ul>
      {#each unused as f (f.name)}
        {@const t = thumb(f.name)}
        <li>
          <label>
            <input type="checkbox" checked={!unticked.has(f.name)} onchange={(e) => tick(f.name, e.currentTarget.checked)} />
            <span class="thumb" aria-hidden="true">{#if t}<img src={t} alt="" onerror={(e) => ((e.currentTarget as HTMLElement).hidden = true)} />{/if}</span>
            <span class="name" data-hide>{f.name}</span>
          </label>
          <span class="when">{when(f.name)}</span>
          <span class="size">{sizeText(f.size)}</span>
          <button class="link" onclick={() => openFile(f.file, `assets/${f.name}`)}>Open</button>
        </li>
      {/each}
    </ul>
    <button class="outline move" disabled={moving || !ticked.length} onclick={moveTicked}>
      <BroomIcon />Move {ticked.length} {ticked.length === 1 ? 'file' : 'files'} out ({sizeText(chosen)})
    </button>
  </section>
{:else if removed.count}
  <section class="prune" aria-label="Removed files">
    <p class="kept">Every file in assets/ is used by a row. {removed.count} {removed.count === 1 ? 'file' : 'files'} ({sizeText(removed.bytes)}) {removed.count === 1 ? 'is' : 'are'} in removed/.</p>
    <p class="help">To get one back, move it from removed/ to assets/ in Explorer. Empty removed/ in Explorer when you are sure.</p>
  </section>
{/if}

<style>
  .prune { margin-top: 20px; padding-top: 16px; border-top: 1px solid var(--line); }
  h2 { margin: 0 0 4px; font-size: var(--text-l); font-weight: 600; }
  .count { margin-left: 8px; font-size: var(--text-m); font-weight: 400; color: var(--muted); }
  .kept { margin: 0 0 4px; font-size: var(--text-l); color: var(--muted); }
  .help { margin: 0 0 10px; font-size: var(--text-m); color: var(--muted); max-width: 680px; }
  ul { margin: 0 0 12px; padding: 0; list-style: none; border: 1px solid var(--line); border-radius: var(--radius-xl); overflow: hidden; }
  li { display: flex; align-items: center; gap: 12px; padding: 8px 16px; font-size: var(--text-l); }
  li + li { border-top: 1px solid var(--tray); }
  label { flex: 1; min-width: 0; display: flex; align-items: center; gap: 12px; cursor: pointer; }
  input { width: 18px; height: 18px; flex: none; }
  .thumb { flex: none; width: 44px; height: 32px; border-radius: var(--radius-s); background: var(--tray); overflow: hidden; }
  .thumb img { width: 100%; height: 100%; object-fit: cover; }
  .name { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .when { font-size: var(--text-m); color: var(--muted); white-space: nowrap; }
  .size { width: 72px; text-align: right; font-size: var(--text-m); color: var(--muted); white-space: nowrap; }
  .move { display: inline-flex; align-items: center; gap: 8px; min-height: 44px; padding: 0 16px; }
</style>
