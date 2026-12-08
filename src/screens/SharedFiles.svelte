<script lang="ts">
  import { glide } from '../lib/glide';
  import { subdir } from '../lib/dirs';
  import { problem } from '../lib/problems';
  import CopyDetails from './CopyDetails.svelte';
  // Reuse a file (AS-1, mock-up 29; #262, board 81): a window in the page, opened from a row's + Add. Lists this
  // script's own files first, then the files and links of every other script, newest edited first; Find narrows by
  // name; one is picked and added to the row.
  // Without onAdd it only browses (the script list's Files, AS-1b): every script, a file opens, a script's name opens it.
  import { IMAGE } from './Attached.svelte';
  import { assetFile } from '../lib/folder';
  import { openFile } from '../lib/openfile';
  import { routeHash } from '../lib/route';
  import { copyShared, scriptFiles, sharedFiles, wikiGroup, type SharedFile, type SharedScript } from '../lib/shared';
  import { addWikiFile } from '../lib/wiki';
  import { makePreview } from '../lib/preview';
  import { thumbKey } from '../lib/thumbs';
  import Spin from './Spin.svelte';

  // The wiki's files come first (AP-69). `wiki`: adding to a wiki page, so a picked file goes into wiki/assets and
  // onAdd gets its name (links are left out: a page links with Markdown).
  let { root, here = '', dir, row = 0, wiki = false, onAdd, onClose }: {
    root: FileSystemDirectoryHandle; here?: string; dir?: FileSystemDirectoryHandle; row?: number; wiki?: boolean;
    onAdd?: (line: string, from: string) => void; onClose: () => void;
  } = $props();

  let groups = $state<SharedScript[] | null>(null);
  let failed = $state(''); // what went wrong, shown in place of the list or at the foot
  let query = $state('');
  let picked = $state<{ group: SharedScript; file: SharedFile } | null>(null);
  let adding = $state(false);
  let previews = $state<Record<string, string>>({});
  let find = $state<HTMLInputElement>();

  let others = $state<SharedScript[]>([]); // the other scripts read so far, shown as they come (PF-21)
  let looking = $state(true); // still reading the other scripts
  $effect(() => {
    let gone = false;
    find?.focus();
    // Adding to a row, this script's own files come first (#262), shown without waiting for the other scripts.
    const mine = onAdd && dir ? scriptFiles(dir).catch(() => []) : Promise.resolve([]);
    const theWiki = wikiGroup(root).catch(() => null);
    const show = async () => {
      const own = await mine, wikiFiles = await theWiki;
      if (gone) return;
      let found: SharedScript[] = own.length ? [{ folder: here, title: 'In this script', status: '', files: own, here: true }, ...others] : [...others];
      if (wikiFiles) found = [wikiFiles, ...found];
      if (wiki) found = found.map((g) => ({ ...g, files: g.files.filter((f) => f.kind === 'path') })).filter((g) => g.files.length);
      groups = found;
    };
    void show();
    sharedFiles(root, here, (some) => !gone && ((others = some), void show())).then(
      (all) => { if (gone) return; others = all; looking = false; void show(); },
      (e) => { looking = false; failed = problem("The scripts couldn't be read. If the shared folder is still syncing, wait a moment and try again.", 'looking through the other scripts', e); },
    );
    return () => {
      gone = true;
      made.forEach((url) => URL.revokeObjectURL(url));
      made.clear();
      asked.clear();
    };
  });

  // Thumbnails (PF-21): made only when a tile comes into view, from the picture's small copy kept in this browser
  // (lib/thumbs.ts), never the full photo drawn small. Blob URLs revoked when the window closes.
  const made = new Map<string, string>();
  const asked = new Set<string>();
  function seen(g: SharedScript, f: SharedFile) {
    return (tile: HTMLElement) => {
      if (f.kind !== 'path' || !IMAGE.test(f.name)) return;
      const key = `${g.folder}/${f.target}`;
      const watch = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting || asked.has(key)) return;
        asked.add(key);
        watch.disconnect();
        void (async () => {
          const file = await assetFile(await folderOf(g), f.target).catch(() => null);
          const preview = file && (await makePreview(file, f.target, thumbKey(g.wiki ? 'wiki' : g.here && dir ? dir.name : g.folder, f.target)));
          if (!preview || !('url' in preview)) return;
          if (!asked.has(key)) return URL.revokeObjectURL(preview.url); // closed meanwhile
          made.set(key, preview.url);
          previews = { ...previews, [key]: preview.url };
        })();
      });
      watch.observe(tile);
      return () => watch.disconnect();
    };
  }

  const shown = $derived.by(() => {
    const q = query.trim().toLowerCase();
    return (groups ?? []).map((g) => ({ ...g, files: g.files.filter((f) => !q || f.name.toLowerCase().includes(q)) }))
      .filter((g) => g.files.length);
  });
  const count = $derived((groups ?? []).reduce((n, g) => n + g.files.length, 0));

  // This script's folder is the one open (it may be the example's, not under root).
  const folderOf = (g: SharedScript) => (g.here && dir ? Promise.resolve(dir) : subdir(root, g.folder)); // the wiki's is wiki/

  // Under a tile: the rows using it in this script ("Rows 3, 5"), how many in another.
  function usesOf(g: SharedScript, f: SharedFile): string {
    if (g.wiki) return 'In the wiki';
    if (!f.uses) return 'Not in any row';
    if (g.here) return `${f.rows.length === 1 ? 'Row' : 'Rows'} ${f.rows.join(', ')}`;
    return `In ${f.uses} ${f.uses === 1 ? 'row' : 'rows'}`;
  }

  function thumb(g: SharedScript, f: SharedFile): string {
    if (f.kind === 'link') return ''; // never a picture on another site (SE-1)
    return previews[`${g.folder}/${f.target}`] ?? '';
  }

  function kindOf(f: SharedFile): string {
    if (f.kind === 'link') return 'Link ↗';
    const dot = f.name.lastIndexOf('.');
    return dot > 0 ? f.name.slice(dot + 1).toUpperCase() : 'File';
  }

  // Browsing: opens a file (as Write does) or a link in a new tab.
  async function open(g: SharedScript, f: SharedFile) {
    if (f.kind === 'link') return void window.open(f.target, '_blank', 'noopener');
    const file = await assetFile(await folderOf(g), f.target).catch(() => null);
    if (!file) return void (failed = problem("That file couldn't be opened. If the shared folder is still syncing, wait a moment and try again.", 'opening a file from another script'));
    openFile(file, f.target);
  }

  async function add() {
    if (!picked || adding || !onAdd || (!dir && !wiki)) return;
    adding = true;
    try {
      if (wiki) {
        // Into a wiki page: the wiki's own file as it is, another script's copied into wiki/assets first.
        if (picked.group.wiki) return onAdd(picked.file.name, '');
        const file = await assetFile(await folderOf(picked.group), picked.file.target);
        if (!file) throw new Error('gone');
        return onAdd(await addWikiFile(root, file), picked.group.title);
      }
      if (!dir) return;
      // This script's own file or link is used as it is; another script's file is copied in first.
      if (picked.group.here) onAdd(picked.file.line, '');
      else onAdd(await copyShared(root, picked.group.folder, picked.file, dir), picked.group.title);
    } catch (e) {
      failed = problem("That file couldn't be copied. If the shared folder is still syncing, wait a moment and try again.", 'copying a file from another script', e);
      adding = false;
    }
  }
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && onClose()} />

<div {@attach glide} class="backdrop" role="presentation" onpointerdown={(e) => e.target === e.currentTarget && onClose()}>
  <div class="window" role="dialog" aria-modal="true" aria-labelledby="shared-title" tabindex="-1">
    <div class="top">
      <h2 id="shared-title">{onAdd ? 'Reuse a file' : 'Files in every script and the wiki'}</h2>
      <span class="sum">{#if groups && !looking}{count} {count === 1 ? 'file' : 'files'} in {groups.length} {groups.length === 1 ? 'script' : 'scripts'}{/if}</span>
      <label class="find">Find <input bind:this={find} bind:value={query} placeholder="file name" /></label>
      <button class="close" aria-label="Close" onclick={onClose}>×</button>
    </div>
    <div {@attach glide} class="body">
      {#if !groups}
        <p class="empty">{failed || 'Looking through the scripts…'}<CopyDetails message={failed} /></p>
      {:else if !groups.length && !looking}
        <p class="empty">No script has files yet.</p>
      {:else if !shown.length && !looking}
        <p class="empty">No file has "{query.trim()}" in its name.</p>
      {/if}
      {#each shown as g (g.folder)}
        <section aria-label={g.title}>
          <h3>{#if onAdd || g.wiki}{@render title(g)}{:else}<a href={routeHash([g.folder])} onclick={onClose}>{@render title(g)}</a>{/if}{#if !g.here && !g.wiki}{' '}<span>· {g.status === 'in review' ? 'In review' : g.status[0].toUpperCase() + g.status.slice(1)}</span>{/if}</h3>
          <div class="grid">
            {#each g.files as f (f.kind + f.target)}
              {@const src = thumb(g, f)}
              {@const on = picked?.group.folder === g.folder && picked.file.kind === f.kind && picked.file.target === f.target}
              <button {@attach seen(g, f)} class="tile" class:on aria-pressed={onAdd ? on : undefined}
                onclick={() => (onAdd ? (picked = { group: g, file: f }) : open(g, f))} ondblclick={add}>
                <span class="pic">{#if src}<img {src} alt="" onerror={(e) => ((e.currentTarget as HTMLElement).hidden = true)} />{:else}{kindOf(f)}{/if}</span>
                <span class="name" title={f.name} data-hide>{f.name}</span>
                <span class="uses">{usesOf(g, f)}</span>
              </button>
            {/each}
          </div>
        </section>
      {/each}
      {#if groups && looking && !failed}<p class="empty more"><Spin after={300} /> Looking through the other scripts…</p>{/if}
    </div>
    <div class="foot">
      <span>
        {#if failed && groups}{failed}<CopyDetails message={failed} />
        {:else if !onAdd}Click a file to open it, or a script's name to open the script.
        {:else if picked && wiki}{picked.group.wiki ? `${picked.file.name} is already in the wiki.` : `${picked.file.name} will be copied into the wiki's assets folder.`}
        {:else if picked}{picked.group.wiki ? `${picked.file.name} will be copied from the wiki into this script's assets folder.` : picked.group.here ? `${picked.file.name} is already in this script: the row uses the same ${picked.file.kind === 'link' ? 'link' : 'file'}.` : picked.file.kind === 'link' ? `${picked.file.name} is a link: it is added as the same link.` : `${picked.file.name} will be copied into this script's assets folder.`}
        {:else}Pick a file.{/if}
      </span>
      {#if onAdd}<button class="dark" disabled={!picked || adding} onclick={add}>{wiki ? 'Add to the page' : `Add to row ${row}`}</button>{/if}
    </div>
  </div>
</div>


<!-- A script's title is covered in Feedback's picture; "In this script" is the app's. -->
{#snippet title(g: SharedScript)}{#if g.here || g.wiki}{g.title}{:else}<span data-hide>{g.title}</span>{/if}{/snippet}

<style>
  .backdrop { position: fixed; inset: 0; z-index: 20; display: flex; justify-content: center; align-items: flex-start;
    padding: 64px 16px; background: rgba(20, 20, 20, 0.25); overflow: auto; }
  .window { width: 100%; max-width: 860px; box-sizing: border-box; border-radius: 12px; background: var(--ground);
    box-shadow: 0 16px 48px rgba(0, 0, 0, 0.18); }
  .top { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; padding: 8px 8px 8px 20px; border-bottom: 1px solid #eee; }
  h2 { margin: 0; font-size: 17px; font-weight: 600; }
  .sum { flex: 1; font-size: 13px; color: var(--muted); }
  .find { display: flex; align-items: center; gap: 6px; font-size: 13px; color: var(--muted); }
  .find input { width: 180px; min-height: 36px; box-sizing: border-box; padding: 0 10px; border: 1px solid #d0d0d0; border-radius: 6px;
    font: inherit; font-size: 13px; color: var(--ink); }
  .close { min-width: 44px; min-height: 44px; border: 0; border-radius: 8px; background: none; color: var(--muted); font-size: 20px; }
  .close:hover { background: #f2f2f2; }
  .body { max-height: 60vh; overflow: auto; padding: 4px 20px 16px; }
  .more { display: flex; align-items: center; gap: 8px; }
  .empty { margin: 16px 0; font-size: 14px; color: var(--muted); }
  h3 { margin: 16px 0 8px; font-size: 12px; font-weight: 600; color: var(--muted); text-transform: uppercase; letter-spacing: 0.04em; }
  h3 a { color: inherit; }
  h3 a:hover { color: var(--accent); }
  h3 span { font-weight: 400; text-transform: none; letter-spacing: 0; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: 10px; }
  .tile { display: flex; flex-direction: column; gap: 6px; min-width: 0; padding: 8px; border: 1px solid var(--line); border-radius: 8px;
    background: #fff; text-align: left; font-size: 13px; color: var(--ink); }
  .tile:hover { border-color: var(--line-strong); }
  .tile.on { border: 2px solid var(--accent); padding: 7px; background: #eef2fb; }
  .pic { display: flex; align-items: center; justify-content: center; height: 72px; border-radius: 4px; background: #f2f2f2;
    overflow: hidden; font-size: 12px; font-weight: 600; color: #3d3d3d; }
  .pic img { width: 100%; height: 100%; object-fit: cover; }
  .name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 500; }
  .uses { font-size: 12px; color: var(--muted); }
  .foot { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 12px 20px; border-top: 1px solid #eee;
    font-size: 13px; color: var(--muted); }
  .dark { min-height: 44px; padding: 0 18px; border: 0; border-radius: 8px; background: var(--ink); color: #fff; font-size: 14px; font-weight: 500; }
  .dark:hover:not(:disabled) { background: #333; }
  .dark:disabled { opacity: 0.4; cursor: default; }
</style>
