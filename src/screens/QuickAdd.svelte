<script lang="ts">
  // Quick-add (AS-18, Kiva's picks 2026-12-14, mock-up https://claude.ai/artifact/6y7zEg1CAirZTadsYYsNfK, option A):
  // on a note still to find in the Assets tab, Add (Choose a file…, Reuse a file…, Paste a link) puts the file in
  // every row that has the note, in its place, named after the note; on a missing file, Find it… (Choose a file…,
  // Reuse a file…) copies a file in under the missing name. One Undo and Ctrl+Z step. Files dropped on the item
  // come through `add`, as Choose a file… does (Assets.svelte takes the drop).
  import FileUp from '@lucide/svelte/icons/upload';
  import FolderOpen from '@lucide/svelte/icons/folder-open';
  import Link from '@lucide/svelte/icons/link';
  import Plus from '@lucide/svelte/icons/plus';
  import Search from '@lucide/svelte/icons/search';
  import { assetKey, type Asset } from '../lib/assets';
  import { fillNote, foundName, noteName, unfill } from '../lib/fill';
  import { bare } from '../lib/finders';
  import { addAsset } from '../lib/folder';
  import { renameInRows } from '../lib/naming';
  import { problem } from '../lib/problems';
  import type { Script } from '../lib/script';
  import type { Offer } from '../lib/undo.svelte';
  import { usable } from '../lib/usable';
  import { readFileRef } from '../lib/script';
  import AddMenu from './AddMenu.svelte';
  import SharedFiles from './SharedFiles.svelte';

  let { asset, script, dir, root, here, onFiles, onApart, onUndo, onNotice }: {
    asset: Asset; script: () => Script; dir: FileSystemDirectoryHandle; root: FileSystemDirectoryHandle; here: string; onFiles: () => void;
    onApart: () => void; onUndo: (offer: Offer) => void; onNotice: (message: string) => void;
  } = $props();

  const note = $derived(asset.kind === 'words');
  const what = $derived(note ? bare(asset.label) : asset.label);
  const where = $derived(`${asset.rows.length === 1 ? 'row' : 'rows'} ${asset.rows.join(', ')}`);
  let picker = $state<HTMLInputElement>();
  let browsing = $state(false);
  let linking = $state(false);
  let typed = $state('');
  let copying = $state<number | null>(null); // how much is copied, in %, while it copies

  export const choose = () => picker?.click();
  export const reuse = () => (browsing = true);
  export const link = () => note && ((typed = ''), (linking = true));

  // Chosen or dropped files, copied in one after another (lib/usable.md first: a HEIC becomes a JPEG). A missing file
  // takes only the first.
  // One fails: the ones copied before it still fill the note (as Reuse a file does, KP-13), and it is named.
  export async function add(files: File[]) {
    if (!files.length) return;
    if (copying !== null) return onNotice(`Still copying into ${where}: add more once it is done.`);
    const list = note ? files : files.slice(0, 1);
    const total = list.reduce((n, f) => n + f.size, 0) || 1; // the picked sizes: a HEIC's JPEG is near enough
    let before = 0;
    copying = 0;
    const paths: string[] = [];
    let at = list[0];
    try {
      for (const picked of list) {
        at = picked;
        const { file, said } = await usable(picked);
        if (said) onNotice(said);
        const name = note ? noteName(asset.label, file.name) : foundName(asset.target.slice(7), file.name);
        const share = picked.size / (file.size || 1);
        paths.push(await addAsset(dir, file, { name, onProgress: (done) => (copying = Math.min(100, Math.round((100 * (before + done * share)) / total))) }));
        before += picked.size;
      }
    } catch (e) {
      onNotice(problem(`${at.name} couldn't be copied into the script's folder. If the shared folder is busy, wait a moment and try again.`, 'quick-adding a file in Assets', e));
    } finally {
      copying = null;
    }
    if (!paths.length) return;
    if (note) fill(paths);
    else found(paths[0]);
  }

  // The note becomes these lines in every row that has it; Undo puts the note back (the copied files stay in
  // assets/, where Files no row uses lists them).
  function fill(lines: string[]) {
    const key = assetKey(asset), words = what, rows = where;
    let filled = fillNote(script(), key, lines);
    if (!filled.length) return onNotice(`"${words}" isn't in the script any more: the file is in assets/, in no row.`);
    onApart();
    const name = lines.length === 1 ? lines[0].replace(/^assets\//, '') : `${lines.length} files`;
    onUndo({
      name, what: ` ${lines.length === 1 ? 'is' : 'are'} in ${rows}, in place of "${words}".`,
      back: () => (unfill(script(), filled), onApart()),
      again: async () => ((filled = fillNote(script(), key, lines)), onApart()),
    });
  }

  // A missing file found: under its own name nothing in the rows changes; under another (another kind of file, or the
  // same file already there by another name) the rows name that one, with Undo.
  function found(path: string) {
    const old = asset.target, rows = where;
    // The Editor looks for missing files again now: its own news doesn't wake the 5 s check.
    if (path === old) return (onNotice(`${old.slice(7)} is in the folder now.`), onFiles());
    renameInRows(script(), old, path);
    onApart();
    onUndo({
      name: path.replace(/^assets\//, ''), what: ` is in ${rows}, in place of the missing ${old.slice(7)}.`,
      back: () => (renameInRows(script(), path, old), onApart()),
      again: async () => (renameInRows(script(), old, path), onApart()),
    });
  }

  function reused(added: { line: string }[]) {
    if (!added.length) return;
    if (note) fill(added.map((a) => a.line));
    else found(readFileRef(added[0].line.trim()).target); // `one`: a single file, never a link
  }

  // Also the box's blur, which comes after Enter or Esc has taken the box away: then it does nothing.
  function linked() {
    if (!linking) return;
    const url = typed.trim();
    linking = false;
    if (!url) return;
    if (!/^https?:\/\/\S+$/i.test(url)) return onNotice('A link starts with http:// or https://.');
    fill([url]);
  }
  function linkKey(e: KeyboardEvent) {
    if (e.key === 'Enter') (e.preventDefault(), linked());
    else if (e.key === 'Escape') (e.preventDefault(), e.stopPropagation(), (linking = false));
  }
  const focusIt = (box: HTMLInputElement) => box.focus();

  const ways = $derived([
    { name: 'Choose a file…', icon: FileUp, run: choose },
    { name: 'Reuse a file…', icon: FolderOpen, run: reuse },
    ...(note ? [{ name: 'Paste a link', icon: Link, run: link }] : []),
  ]);
</script>

{#if copying !== null}
  <span class="copying">Copying… {copying}%</span>
{:else if linking}
  <input class="link" aria-label="Link for {what}" placeholder="Paste a link, then Enter" bind:value={typed} {@attach focusIt} onkeydown={linkKey} onblur={linked} data-hide />
{:else if note}
  <AddMenu label="Add" icon={Plus} {what} head="Put a file in {where}" {ways} />
{:else}
  <AddMenu label="Find it…" icon={Search} {what} head="Copy a file in as {asset.label}" {ways} />
{/if}
<input type="file" multiple={note} hidden bind:this={picker} onchange={() => { const files = Array.from(picker?.files ?? []); if (picker) picker.value = ''; void add(files); }} />
{#if browsing}<SharedFiles {root} {here} {dir} {where} one={!note} onAdd={reused} onClose={() => (browsing = false)} />{/if}

<style>
  .copying { font-size: var(--text-m); color: var(--muted); white-space: nowrap; }
  .link { width: min(100%, 300px); min-height: 32px; box-sizing: border-box; padding: 0 8px; border: 1px solid var(--accent);
    border-radius: var(--radius-m); font: inherit; font-size: var(--text-m); color: var(--ink); }
</style>
