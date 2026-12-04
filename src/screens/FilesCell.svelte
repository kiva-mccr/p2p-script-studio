<script lang="ts">
  import { citedIn, tag, type CiteKit } from '../lib/cite';
  import CitePicker from './CitePicker.svelte';
  import CiteCard from './CiteCard.svelte';
  import { problem } from '../lib/problems';
  import Preview from './Preview.svelte';
  import SharedFiles from './SharedFiles.svelte';
  import { addAsset, assetFile } from '../lib/folder';
  import { openFile } from '../lib/openfile';
  import { kindName, makePreview, previewKind, revokePreview, type Preview as Made } from '../lib/preview';
  import { sizeText } from '../lib/comments';
  import { readFileRef, timelineOnly } from '../lib/script';
  import { near } from '../lib/near';
  import { fileDrag } from '../lib/filedrag.svelte';
  import { pastedName } from '../lib/pasted';

  // files: the row's Files lines. root and here: the picked folder and this script's folder name, for "Reuse a
  // file…" (AS-1, #262); row: the row's number. onChange: called with the new list. onNotice: a message for the page.
  // came: a line just added from a comment's files (RV-12), and whose: "From Sam's comment" under its chip.
  let {
    files,
    came = null,
    dir,
    root,
    here,
    row,
    onChange,
    onRemoved = () => {},
    onNotice,
    cite,
  }: {
    files: string[];
    came?: { line: string; from: string } | null;
    dir: FileSystemDirectoryHandle;
    root: FileSystemDirectoryHandle;
    here: string;
    row: number;
    onChange: (files: string[]) => void;
    onRemoved?: (label: string, before: string[]) => void; // a line taken out with ×, and the list before (Undo, UX-10)
    onNotice: (message: string) => void;
    cite?: CiteKit; // a picture's credit (AP-8): a citation after the file's line
  } = $props();

  // Credits (AP-8): © beside a file's × cites where it came from; a credited file shows "Credit [3]", which opens its card.
  let crediting = $state<{ i: number; pick: boolean } | null>(null);
  const creditOf = (line: string) => citedIn(line)[0] ?? '';
  function setCredit(i: number, key: string | null) {
    crediting = null;
    const line = files[i];
    const bare = line.replace(/ ?\[@[^\]\n]+\]/g, '');
    const timeline = timelineOnly(bare);
    const base = bare.replace(/\s+\(timeline\)$/, '');
    const next = (key ? `${base} ${tag(key)}` : base) + (timeline ? ' (timeline)' : '');
    onChange(files.map((l, j) => (j === i ? next : l)));
  }

  let adding = $state(false);
  let browsing = $state(false);
  // The add menu closes on Escape from any of its controls and on a click outside it (#263); while "Reuse a
  // file…" is open, clicks land in that box and its own Escape closes only it. Feedback's own panel leaves it open,
  // so a note can be written about it.
  let form = $state<HTMLFormElement>();
  let addButton = $state<HTMLButtonElement>();
  const away = (e: PointerEvent) => {
    const at = e.target as Element;
    if (adding && !browsing && !form?.contains(at) && !at.closest?.('[data-feedback-ui]')) adding = false;
  };
  function escape(e: KeyboardEvent) {
    if (e.key !== 'Escape') return;
    e.stopPropagation();
    adding = false;
    requestAnimationFrame(() => addButton?.focus());
  }
  // The line last added from another script, and that script's title, shown under its chip.
  let copied = $state<{ line: string; from: string } | null>(null);
  // Previews of files in the script's folder, by path (AP-19), and the size of each found file, named on chips with
  // no preview. Linked images use their link.
  let previews = $state<Record<string, Made | null>>({});
  let sizes = $state<Record<string, number>>({});
  // AP-39: previews are made once the cell comes near the screen (`near`); until a file's is tried, a grey box of
  // about its size holds the place (`.stand-in`), so the row doesn't jump when it comes.
  let shown = $state(false);
  let tried = $state<Set<string>>(new Set());

  $effect(() => {
    const paths = files.map(readFileRef).filter((ref) => ref.kind === 'path').map((ref) => ref.target);
    if (!shown) return;
    let gone = false;
    const made: Made[] = [];
    (async () => {
      const next: Record<string, Made | null> = {};
      const found: Record<string, number> = {};
      for (const path of paths) {
        const file = await assetFile(dir, path);
        if (!file) continue;
        found[path] = file.size;
        const preview = await makePreview(file, path);
        if (gone) revokePreview(preview);
        else {
          if (preview) made.push(preview);
          next[path] = preview; // null: no preview after all, so its chip says its kind and size
        }
      }
      if (!gone) [previews, sizes, tried] = [next, found, new Set(paths)];
    })();
    return () => {
      gone = true;
      made.forEach(revokePreview);
    };
  });

  // A video or sound the browser can't play after all: back to a chip with its kind and size.
  function failed(path: string) {
    previews = { ...previews, [path]: null };
  }

  // Files added only for the storyboard timeline (SB-1) are shown minimised: one "+2 for the timeline" chip.
  let extras = $state(false);
  const extraCount = $derived(files.filter(timelineOnly).length);

  let typed = $state('');
  let picker: HTMLInputElement;

  async function openAsset(path: string) {
    const file = await assetFile(dir, path);
    if (!file) {
      onNotice(`${path} isn't in the script's folder. If someone just added it, the shared folder may still be syncing.`);
      return;
    }
    openFile(file, path);
  }

  function picked() {
    const chosen = Array.from(picker.files ?? []);
    picker.value = '';
    addFiles(chosen);
  }

  // Files dropped from Explorer (#262): while files are over the page every cell has a dashed outline
  // (`fileDrag`), and this one turns solid under the pointer; dropped, they are copied in as Choose a file… does.
  let hover = $state(false);
  $effect(() => {
    if (!fileDrag.on) hover = false;
  });
  const carriesFiles = (e: DragEvent) => !!e.dataTransfer?.types.includes('Files');
  function dragover(e: DragEvent) {
    if (!carriesFiles(e)) return;
    e.preventDefault();
    e.dataTransfer!.dropEffect = 'copy';
    hover = true;
  }
  function dragleave(e: DragEvent) {
    if (!(e.currentTarget as Node).contains(e.relatedTarget as Node | null)) hover = false;
  }
  function dropped(e: DragEvent) {
    if (!carriesFiles(e)) return;
    e.preventDefault();
    hover = false;
    addFiles(Array.from(e.dataTransfer!.files));
  }

  // A screen grab pasted with Ctrl+V while the cell (or anything in it) has the focus (#304): only pictures are
  // taken, named "pasted 2026-11-18 21-14.png" (a grab is always called image.png); text pastes as usual.
  function pasted(e: ClipboardEvent) {
    const pictures = Array.from(e.clipboardData?.files ?? []).filter((file) => file.type.startsWith('image/'));
    if (!pictures.length) return;
    e.preventDefault();
    addFiles(pictures.map((file) => new File([file], pastedName(file, new Date()), { type: file.type })));
  }

  async function addFiles(chosen: File[]) {
    if (!chosen.length) return;
    try {
      const paths = [];
      for (const file of chosen) paths.push(await addAsset(dir, file));
      onChange([...files, ...paths]);
      adding = false;
    } catch (e) {
      onNotice(problem("The file couldn't be copied into the script's folder.", 'copying a file into the script', e));
    }
  }

  function addShared(line: string, from: string) {
    onChange([...files, line]);
    copied = from ? { line, from } : null; // this script's own file: nothing was copied
    browsing = adding = false;
  }

  function addTyped(event: SubmitEvent) {
    event.preventDefault();
    const line = typed.trim();
    if (line) onChange([...files, line]);
    typed = '';
    adding = false;
  }
</script>

<svelte:window onpointerdown={(e) => (away(e), crediting && !(e.target as Element).closest?.('.credit-pop, .credit, .credit-add') && (crediting = null))} />

{#snippet credit(label: string, i: number)}
  {#if cite && !creditOf(files[i]) && readFileRef(files[i]).kind !== 'words'}
    <button class="remove credit-add" aria-label="Credit for {label}" title="Cite where this came from" onclick={() => (crediting = { i, pick: true })}>©</button>
  {/if}
{/snippet}
{#snippet remove(label: string, i: number)}
  <button class="remove" aria-label="Remove {label}" onclick={() => { const before = [...files]; onChange(files.filter((_, j) => j !== i)); onRemoved(label, before); }}>×</button>
{/snippet}

<!-- tabindex: a click on the cell gives it the focus, so Ctrl+V lands here (#304). -->
<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div class="files" class:target={fileDrag.on} class:over={hover} data-tour="files" use:near={() => (shown = true)} tabindex="0"
  role="group" aria-label="Images and files, row {row}" ondragover={dragover} ondragleave={dragleave} ondrop={dropped} onpaste={pasted}>
  {#if hover}<span class="drop-here">Drop to add to row {row}</span>{/if}
  {#each files as line, i (i + line)}
    {#if extras || !timelineOnly(line)}
    {@const ref = readFileRef(line)}
    {@const preview = ref.kind === 'path' ? previews[ref.target] : null}
    {@const waiting = ref.kind === 'path' && !!previewKind(ref.target) && !tried.has(ref.target)}
    {#if preview && preview.kind !== 'audio'}
      <!-- #209: a file with a preview has no chip; its name and × fade in over the bottom of the preview on hover or
           focus, so the row's height never changes. A sound's slim player keeps its chip (a name over it would hide it). -->
      <span class="shot">
        <Preview {preview} name={ref.label} onOpen={() => openAsset(ref.target)} onFail={() => failed(ref.target)} />
        <span class="over">
          {@render credit(ref.label, i)}
          <span class="name" title={ref.target} data-hide>{ref.label}</span>
          {@render remove(ref.label, i)}
        </span>
      </span>
    {:else}
    {#if preview}
      <Preview {preview} name={ref.label} onOpen={() => openAsset(ref.target)} onFail={() => failed(ref.target)} />
    {:else if waiting}
      <span class="stand-in {previewKind(ref.target)}" aria-hidden="true"></span>
    {/if}
    {#if !waiting || previewKind(ref.target) === 'audio'}
    <span class="chip">
      {#if ref.kind === 'link'}
        <a href={ref.target} target="_blank" rel="noopener noreferrer" title={ref.target}><span data-hide>{ref.label}</span></a>
      {:else if ref.kind === 'path'}
        <button class="open" title={ref.target} onclick={() => openAsset(ref.target)}><span data-hide>{ref.label}</span>{#if sizes[ref.target] !== undefined && (previews[ref.target] === null || !previewKind(ref.target))}<span class="kind">{` · ${kindName(ref.target)}, ${sizeText(sizes[ref.target])}`}</span>{/if}</button>
      {:else}
        <span class="words" data-hide>{ref.label}</span>
      {/if}
      {@render credit(ref.label, i)}
      {@render remove(ref.label, i)}
    </span>
    {/if}
    {/if}
    {#if cite && creditOf(line)}
      <button class="credit" onclick={() => (crediting = { i, pick: false })}>Credit <span class="mark">{cite.label(creditOf(line)) ?? '[?]'}</span></button>
    {/if}
    {#if cite && crediting?.i === i}
      <!-- svelte-ignore a11y_no_static_element_interactions -->
      <div class="credit-pop" onkeydown={(e) => e.key === 'Escape' && (e.stopPropagation(), (crediting = null))}>
        {#if crediting.pick}
          <CitePicker root={cite.root} onPick={(key) => setCredit(i, key)} onClose={() => (crediting = null)} />
        {:else}
          {@const key = creditOf(line)}
          <CiteCard {key} label={cite.label(key) ?? '[?]'} found={cite.find(key)} root={cite.root}
            onChange={() => (crediting = { i, pick: true })} onRemove={() => setCredit(i, null)} />
        {/if}
      </div>
    {/if}
    {#if copied?.line === line}<span class="copied">Copied from <span data-hide>{copied.from}</span></span>
    {:else if came?.line === line}<span class="copied">From {came.from}</span>{/if}
    {/if}
  {/each}
  {#if extraCount}
    <button class="extras" aria-expanded={extras} title={files.filter(timelineOnly).map((l) => readFileRef(l).label).join(', ')}
      onclick={() => (extras = !extras)}>{extras ? 'Fold the timeline’s files' : `+${extraCount} for the timeline`}</button>
  {/if}

  {#if adding}
    <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
    <form class="add-form" bind:this={form} onsubmit={addTyped} onkeydown={escape}>
      <span class="ways">
        <button type="button" class="choose" onclick={() => picker.click()}>Choose a file…</button>
        <button type="button" class="choose" onclick={() => (browsing = true)}>Reuse a file…</button>
      </span>
      <!-- svelte-ignore a11y_autofocus -->
      <input bind:value={typed} placeholder="or paste a link, or describe it" aria-label="Link or description" autofocus />
      <span class="help drop-hint">or drop a file here, or paste a picture</span>
    </form>
  {:else}
    <span class="add-line">
      <button class="add" bind:this={addButton} onclick={() => (adding = true)}>+ Add</button>
      <span class="help paste-hint">or paste a picture (Ctrl+V)</span>
    </span>
  {/if}
  <input type="file" multiple hidden bind:this={picker} onchange={picked} />
  {#if browsing}<SharedFiles {root} {here} {dir} {row} onAdd={addShared} onClose={() => (browsing = false)} />{/if}
</div>

<style>
  .credit { padding: 0; border: 0; background: none; font: inherit; font-size: 12px; color: var(--muted); cursor: pointer; }
  .credit .mark { color: var(--accent); font-weight: 600; }
  .credit-pop { position: relative; z-index: 4; }
  .files { position: relative; display: flex; flex-direction: column; align-items: flex-start; gap: 6px; border-radius: 6px; }
  /* #262: dashed while files are over the page, solid under the pointer (the user's note on board 81). */
  .files.target { min-height: 44px; outline: 2px dashed #9db0e0; outline-offset: 4px; }
  .files.over { outline: 2px solid var(--accent); }
  .drop-here { position: absolute; inset: -4px; z-index: 2; display: flex; align-items: center; justify-content: center;
    padding: 8px; border-radius: 8px; background: rgba(238, 242, 251, 0.94); color: var(--accent); font-size: 13px;
    font-weight: 500; text-align: center; pointer-events: none; }
  .drop-hint { font-size: 12px; color: var(--muted); }
  .stand-in { display: block; width: 160px; max-width: 100%; height: 120px; border-radius: 6px; background: #ededed; }
  .stand-in.video { width: 213px; }
  .stand-in.pdf { width: 86px; height: 112px; border-radius: 3px; }
  .stand-in.audio { width: 220px; height: 42px; border-radius: 22px; }
  .stand-in.text, .stand-in.word { width: 260px; height: 92px; }
  .chip { display: inline-flex; align-items: center; max-width: 100%; border-radius: 6px; background: #f5f5f5; font-size: 13px; }
  .chip > a, .open, .words { padding: 6px 4px 6px 10px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--ink); }
  .chip > a { text-decoration: underline; text-decoration-color: var(--line-strong); }
  .open { border: 0; background: none; font-size: 13px; text-align: left; }
  .open:hover, .chip > a:hover { color: var(--accent); }
  .kind { color: var(--muted); }
  .words { color: var(--muted); font-style: italic; }
  .remove { border: 0; background: none; color: var(--muted); padding: 4px 8px; font-size: 15px; opacity: 0; }
  .chip:hover .remove, .remove:focus-visible { opacity: 1; }
  .remove:hover { color: var(--danger); }
  /* #209: the name over the preview's bottom, faded in on hover or focus; clicks on the name reach the preview. */
  /* At least wide and tall enough for a name: a tiny picture sits in the middle. */
  .shot { position: relative; display: flex; align-items: center; justify-content: center; width: fit-content;
    max-width: 100%; min-width: 120px; min-height: 48px; }
  .over { position: absolute; left: 0; right: 0; bottom: 0; display: flex; align-items: center; gap: 4px;
    padding: 18px 2px 4px 8px; border-radius: 0 0 6px 6px; background: linear-gradient(transparent, rgba(0, 0, 0, 0.65));
    color: #fff; font-size: 12px; line-height: 1.3; opacity: 0; transition: opacity 0.15s; pointer-events: none; }
  .shot:hover .over, .shot:focus-within .over { opacity: 1; }
  .over .name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .over .remove { color: #fff; opacity: 1; pointer-events: auto; }
  /* © (AP-8) only takes clicks while the strip shows, at its left, so a small preview's middle still opens it. */
  .credit-add { padding: 4px; font-size: 13px; }
  .over .credit-add { pointer-events: none; }
  .shot:hover .over .credit-add, .shot:focus-within .over .credit-add { pointer-events: auto; }
  .over .remove:hover { color: #ffb4ab; }
  /* A video being played has its controls at the bottom: the name goes to the top instead. */
  .shot:has(:global(video)) .over { top: 0; bottom: auto; padding: 4px 2px 18px 8px; border-radius: 6px 6px 0 0;
    background: linear-gradient(rgba(0, 0, 0, 0.65), transparent); }
  .files:focus { outline: 1px solid var(--line-strong); outline-offset: 4px; }
  /* The hint never takes a second line: in a narrow column it is cut short, so rows don't grow (#304). */
  .add-line { display: flex; align-items: baseline; gap: 6px; max-width: 100%; }
  .add, .paste-hint { opacity: 0; }
  .add { flex: none; border: 0; background: none; padding: 4px 0; color: var(--muted); font-size: 13px; white-space: nowrap; }
  .paste-hint { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; color: var(--muted); }
  .add:focus-visible, :global(.row:hover) :is(.add, .paste-hint), :global(.row:focus-within) :is(.add, .paste-hint) { opacity: 1; }
  .add:hover { color: var(--accent); }
  .add-form { display: flex; flex-direction: column; gap: 6px; width: 100%; }
  .ways { display: flex; flex-wrap: wrap; gap: 6px; }
  .copied { font-size: 12px; color: var(--muted); }
  .extras { padding: 2px 8px; border: 0; border-radius: 10px; background: #f2f2f2; font-size: 12px; color: var(--muted); }
  .extras:hover { background: #e4e4e4; color: var(--ink); }
  .choose { border: 1px solid var(--line-strong); border-radius: 6px; background: #fff; padding: 5px 10px; font-size: 13px; }
  .add-form input { font: inherit; font-size: 13px; padding: 6px 8px; border: 1px solid var(--line-strong); border-radius: 6px; }
</style>
