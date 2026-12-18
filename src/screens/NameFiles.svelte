<script lang="ts">
  import { opens } from '../lib/opening.svelte';
  import { assetFile } from '../lib/folder';
  import { makePreview, revokePreview, type Preview } from '../lib/preview';
  import { newName, renameAsset } from '../lib/naming';
  import { problem } from '../lib/problems';
  import type { Offer } from '../lib/undo.svelte';
  import type { Script } from '../lib/script';
  import Window from './Window.svelte';
  import { untrack } from 'svelte';

  // Name the files one by one (AS-10, layout A of the mock-up, Kiva 2026-12-10): each file with a camera's name in
  // turn, large, with its first row's words and a box for its new name. Rename and next renames the file in assets/
  // and on every row that names it (lib/naming.ts), offered for Undo as one step.
  // `paths`: the files to name, taken when the window opened, so one renamed stays in the list for Back.
  // `words`: a row's words by its number. `onApart`: the rows changed with the file (not a step of their own).
  let { script, dir, files, words, onApart, onUndo, onNotice, onClose }: {
    script: () => Script; dir: FileSystemDirectoryHandle; files: { path: string; rows: number[] }[]; words: Map<number, string>;
    onApart: () => void; onUndo: (offer: Offer) => void; onNotice: (message: string) => void; onClose: () => void;
  } = $props();
  opens('window: Name the files');

  let items = $state(untrack(() => files.map((f) => ({ ...f }))));
  let at = $state(0);
  let typed = $state('');
  let busy = $state(false);
  let preview = $state<Preview | null>(null);
  let box = $state<HTMLInputElement>();

  const item = $derived(items[at]);
  const name = $derived(item.path.slice(7));
  const ext = $derived(name.includes('.') ? name.slice(name.lastIndexOf('.')) : '');
  const usable = $derived(newName(name, typed) !== null);
  const src = $derived(picture(preview));

  // The picture of the file shown: a photo, a PDF's page 1, a video's still; anything else shows its name alone.
  $effect(() => {
    const path = item.path;
    let gone = false;
    let made: Preview | null = null;
    (async () => {
      const file = await assetFile(dir, path);
      made = file && (await makePreview(file, path).catch(() => null));
      if (gone) revokePreview(made);
      else preview = made;
    })();
    return () => {
      gone = true;
      revokePreview(made);
      preview = null;
    };
  });

  function picture(p: Preview | null): string | null {
    if (p?.kind === 'video') return p.still;
    return p && 'url' in p && p.kind !== 'audio' && p.kind !== 'splat' ? p.url : null; // a splat's url is the file: its name instead
  }

  function go(to: number) {
    if (to >= items.length) return onClose();
    at = Math.max(0, to);
    typed = '';
    box?.focus();
  }

  async function rename() {
    const wanted = newName(name, typed);
    if (busy || !wanted) return;
    busy = true;
    try {
      const done = await renameAsset(dir, script, item.path, wanted, onApart);
      items[at].path = done.path;
      onUndo({ name: done.path.slice(7), what: ' is the new name, in assets/ and its rows.', back: done.back, again: done.again });
      go(at + 1);
    } catch (e) {
      onNotice(problem(`${name} couldn't be renamed. If the shared folder is busy, wait a moment and try again.`, 'renaming a file', e));
    } finally {
      busy = false;
    }
  }
</script>

<Window labelledby="name-files-title" width={880} gap={32} {onClose} data-name-files>
  {#snippet top()}
    <h2 id="name-files-title">Name the files</h2>
    <span class="count">{at + 1} of {items.length}</span>
  {/snippet}
  <div class="picture">
    {#if src}<img {src} alt="" />{:else}<span class="none" data-hide>{name}</span>{/if}
  </div>
  <form class="body" onsubmit={(e) => (e.preventDefault(), rename())}>
    <p class="now">
      Now <span class="file" data-hide>{name}</span>{#if item.rows.length}{' · '}Row {item.rows[0]}{#if words.get(item.rows[0])}: <i data-hide>{words.get(item.rows[0])}</i>{/if}{/if}
    </p>
    <label for="name-files-box">New name</label>
    <div class="line">
      <span class="field">
        <input id="name-files-box" bind:this={box} bind:value={typed} autocomplete="off" spellcheck="false" placeholder={name.slice(0, name.length - ext.length)} {@attach (el) => el.focus()} />
        <span class="ext">{ext}</span>
      </span>
      <button type="button" class="outline" disabled={at === 0 || busy} onclick={() => go(at - 1)}>‹ Back</button>
      <button type="button" class="outline" disabled={busy} onclick={() => go(at + 1)}>Skip</button>
      <button type="submit" class="primary" disabled={!usable || busy}>Rename and next ›</button>
    </div>
    <p class="help">Renames the file in assets/ and on every row that uses it · Enter renames and moves on · Esc closes</p>
  </form>
</Window>

<style>
  .count { font-size: var(--text-m); color: var(--muted); }
  .picture { display: flex; justify-content: center; align-items: center; height: min(440px, 50vh); background: var(--ink); }
  .picture img { max-width: 100%; max-height: 100%; object-fit: contain; }
  .none { color: var(--line); font-size: var(--text-l); }
  .body { display: flex; flex-direction: column; gap: 10px; padding: 16px 20px; }
  .now { margin: 0; font-size: var(--text-m); color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .file { font-family: ui-monospace, Menlo, monospace; color: var(--ink); }
  label { font-size: var(--text-m); font-weight: 500; }
  .line { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
  .field { flex: 1 1 240px; display: flex; align-items: center; height: 42px; box-sizing: border-box; padding: 0 12px;
    border: 2px solid var(--accent); border-radius: var(--radius-l); }
  .field input { flex: 1; min-width: 0; border: 0; outline: none; font: inherit; font-size: var(--text-l); background: none; }
  .ext { font-size: var(--text-l); color: var(--muted); }
  .line button { min-height: 42px; padding: 0 14px; font-size: var(--text-m); }
  .line .primary:disabled { opacity: 0.5; cursor: default; }
  .help { margin: 0; font-size: var(--text-s); color: var(--muted); }
</style>
