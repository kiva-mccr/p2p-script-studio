<script lang="ts">
  import { glideInside } from '../lib/glide';
  import { mount, onDestroy, untrack, unmount } from 'svelte';
  import type { EditorView } from '@codemirror/view';
  import { combinePlans } from '../lib/planning';
  import { pageChunks, swapFile, titleOf, withoutTitle } from '../lib/wikitext';
  import { followPages } from '../lib/followpages';
  import { addWikiFile, listVersions, readPage, readVersion, saveVersion, writePage, type Citing, type Version } from '../lib/wiki';
  import { usable } from '../lib/usable';
  import { math } from '../lib/format';
  import { routeHash } from '../lib/route';
  import { ago, at } from '../lib/when';
  import { problem } from '../lib/problems';
  import WikiFile from './WikiFile.svelte';
  import { shows } from '../lib/opening.svelte';
  import SharedFiles from './SharedFiles.svelte';
  import MarkdownBox from './MarkdownBox.svelte';
  import LessonView from './LessonView.svelte';
  import { isLesson, lessonFrom, readLesson } from '../lib/lessonread';
  import CalcHelp from './CalcHelp.svelte';
  import type { FileView } from '../lib/livemd';
  import AddMenu from './AddMenu.svelte';
  import IcPlus from '@lucide/svelte/icons/plus';
  import IcUpload from '@lucide/svelte/icons/upload';
  import IcFolder from '@lucide/svelte/icons/folder-open';
  import IcCalculator from '@lucide/svelte/icons/calculator';
  import IcDots from '@lucide/svelte/icons/ellipsis';
  import IcHistory from '@lucide/svelte/icons/history';
  import IcBookmark from '@lucide/svelte/icons/bookmark';
  import IcSave from '@lucide/svelte/icons/save';
  import { helpers } from '../lib/helpers.svelte';

  // One wiki page (AP-69, board B): shown with its pictures and calculators, its links to other pages, and where it is
  // cited and linked from. The page is its own box of live Markdown (LM-1, MarkdownBox): formatted, the marks showing
  // only on the caret's lines; saved 1.5 s after typing (someone else's save meanwhile is combined, as the plan's is). No History for every save: "Save as a major version" keeps one, and Versions lists them.
  let { root, path, heading = '', me, named = '', edited = 0, citing = [], linkedFrom = [], counted = false, onCount, onPage, onSaved }: {
    root: FileSystemDirectoryHandle; path: string; heading?: string; me: string; named?: string; edited?: number;
    citing?: Citing[]; linkedFrom?: { path: string; name: string }[];
    counted?: boolean; onCount?: (path: string, on: boolean) => Promise<void>; onPage: (path: string, heading?: string) => void; onSaved: () => void;
  } = $props();

  const SAVE_AFTER = 1500;
  let text = $state<string | null>(null);
  let onDisk = '';
  let status = $state<'saved' | 'waiting' | 'saving' | 'failed'>('saved');
  let failed = $state('');
  let timer: ReturnType<typeof setTimeout> | undefined;
  let versions = $state<Version[]>([]);
  let showing = $state<'page' | 'versions'>('page');
  let old = $state<{ v: Version; text: string } | null>(null);
  let kept = $state('');
  let reusing = $state(false);
  let building = $state(false);
  let box = $state<EditorView>();
  shows('wiki: page', () => text !== null); // each page from the click until it shows (AR-10)

  $effect(() => {
    void path;
    let gone = false;
    text = null;
    box = undefined;
    showing = 'page';
    kept = '';
    readPage(root, path).then((t) => {
      if (!gone) ((text = onDisk = t ?? ''), scrollToHeading());
    });
    listVersions(root, path).then((v) => !gone && (versions = v));
    return () => (gone = true);
  });
  onDestroy(() => (clearTimeout(timer), status === 'waiting' && save()));

  // Until the page is read, the title the wiki's list read (`named`), so the file's name doesn't flash first.
  const title = $derived(text === null ? named || (path.split('/').at(-1) ?? path) : titleOf(text, path.split('/').at(-1) ?? path));

  // A lesson's page shows as the comment it came from (WL-3), until Edit page; one opened at a heading, or changed by
  // hand past its written shape, is the text box as any page.
  let asText = $state(false); // from the first click in the box too: a page typed back into shape mustn't take the box away
  const lesson = $derived(!asText && !heading && showing === 'page' && text !== null && isLesson(path) ? readLesson(text) : null);
  const from = $derived(lesson && lessonFrom(text!));

  // The heading a link asked for: found in the text, as the box draws only the lines near the view. The box is made a
  // moment after the text is read (CodeMirror is fetched then), so it waits for the box.
  let toHeading = $state(false);
  const scrollToHeading = () => (toHeading = true);
  $effect(() => {
    if (heading) untrack(scrollToHeading); // a link to a heading on the page already open
  });
  $effect(() => {
    if (box && toHeading) ((toHeading = false), findHeading(box));
  });
  async function findHeading(box: EditorView) {
    if (heading) (await import('../lib/livemd')).toHeading(box, heading);
  }

  // A picture or calculator on a line of its own, drawn by WikiFile inside the box.
  const fileView: FileView = (name, alt) => {
    const dom = document.createElement('div');
    const made = mount(WikiFile, { target: dom, props: { root, name, alt, page: path, onSwap: swapHere } });
    return { dom, destroy: () => void unmount(made) };
  };

  // The page may have been saved by someone else since it was read: read it again when the box is clicked into or
  // the wiki says it changed, with nothing of ours waiting, so typing starts from their text (as Edit did).
  async function fresh() {
    if (status !== 'saved' || text === null) return;
    const was = path;
    const now = await readPage(root, path);
    if (now !== null && path === was && status === 'saved' && now !== onDisk) text = onDisk = now;
  }
  $effect(() => {
    if (edited) untrack(fresh);
  });

  // A calculator's new picture swapped in (WK-1, Replace it): this page changes its own text and saves it through its
  // one saver, as if typed; the other pages are written from the folder (`swapWikiFile`). Whether it showed the old one.
  function swapHere(old: string, next: string): boolean {
    const now = text === null ? null : swapFile(text, old, next);
    if (now === null || now === text) return false;
    text = now;
    changed();
    return true;
  }

  function changed() {
    status = 'waiting';
    clearTimeout(timer);
    timer = setTimeout(save, SAVE_AFTER);
  }

  async function save() {
    clearTimeout(timer);
    if (text === null) return;
    status = 'saving';
    const mine = text;
    try {
      const theirs = (await readPage(root, path)) ?? onDisk;
      const next = combinePlans(onDisk, mine, theirs);
      if (next !== theirs) await writePage(root, path, next);
      onDisk = next;
      if (text === mine) ((text = next), (status = 'saved'));
      else changed();
      onSaved();
    } catch (e) {
      failed = problem("The page couldn't be saved, trying again.", 'saving a wiki page', e);
      status = 'failed';
      timer = setTimeout(save, 6000);
    }
  }

  const adds = [
    { name: 'Choose a file…', icon: IcUpload, run: () => picker.click() },
    { name: 'Reuse a file…', icon: IcFolder, run: () => (reusing = true) },
    { name: 'Build a calculator…', icon: IcCalculator, run: () => (building = true) },
  ];
  const addMenu = $derived(helpers.on('wiki-add'));
  const dots = $derived(helpers.on('wiki-dots'));
  function toggleVersions() {
    showing = showing === 'versions' ? 'page' : 'versions';
    old = null;
  }
  async function keepVersion() {
    if (text === null) return;
    if (status === 'waiting') await save();
    try {
      const v = await saveVersion(root, path, text, me);
      versions = [v, ...versions];
      kept = `Kept as a major version, ${at(+v.when)}.`;
    } catch (e) {
      kept = problem("The version couldn't be kept. If the shared folder is still syncing, try again in a moment.", 'keeping a wiki version', e);
    }
  }

  // Its list lines as lessons (WL-3, Kiva's pick "One list page"), for everyone in the folder.
  const countName = $derived(counted ? 'Stop counting its list as lessons' : 'Count its list as lessons');
  async function count() {
    const on = !counted;
    try {
      await onCount?.(path, on);
      kept = '';
    } catch (e) {
      kept = problem("That couldn't be saved. If the shared folder is still syncing, try again in a moment.", 'counting a page as lessons', e);
    }
  }

  async function look(v: Version) {
    const t = await readVersion(root, path, v.name);
    old = t === null ? null : { v, text: t };
  }

  // Brings an old version back as the page: the page now is kept as a version first, so nothing is lost.
  async function bringBack() {
    if (!old || text === null) return;
    await saveVersion(root, path, text, me);
    text = old.text;
    await writePage(root, path, text);
    onDisk = text;
    versions = await listVersions(root, path);
    old = null;
    showing = 'page';
    onSaved();
  }

  // A file goes in on a line of its own, after the caret's line.
  function insertFile(name: string) {
    if (text === null) return;
    const line = `\n\n![[${name}]]\n`;
    // Into the box itself: its tables may be lined up, so a place in it is not the same place in `text`.
    // (Versions open: that box is gone, and the file goes at the page's end.)
    if (box?.dom.isConnected) return box.dispatch({ changes: { from: box.state.doc.lineAt(box.state.selection.main.to).to, insert: line } });
    text += line;
    changed();
  }
  let picker: HTMLInputElement;
  async function picked(e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    for (const f of input.files ?? []) {
      try {
        insertFile(await addWikiFile(root, (await usable(f)).file)); // itself, or a JPEG for a phone's HEIC (lib/usable.md)
      } catch (err) {
        failed = problem("That file couldn't be added. If the shared folder is still syncing, try again in a moment.", 'adding a wiki file', err);
      }
    }
    input.value = '';
  }
</script>

<article class="page">
  <!-- WK-2 (issue #776, the user's pick B): the ways to add sit in one Add dropdown by the title, and Versions moves into
       the line under it, beside Save as a major version, so the page has no row of tools of its own. Kiva 2026-12-17,
       "A and B, pair of helpers": `wiki-add` is that Add dropdown (on to begin with) and `wiki-dots` (on to begin
       with) a ⋯ by the title holding Versions and Save as a major version, and the ways to add when Add is off. Both off,
       the ways to add are the row of outlined buttons of before WK-2. -->
  {#if !addMenu && !dots && !lesson}
    <div class="tools">
      {#each adds as way (way.name)}<button class="outline small" onclick={way.run}>{way.name}</button>{/each}
    </div>
  {/if}
  <div class="head">
    <h2 class:lesson={isLesson(path)} data-hide>{title}</h2>
    {#if addMenu && !lesson}<AddMenu label="Add" icon={IcPlus} head="Add to this page" what="to this page" ways={adds} />{/if}
    {#if dots}<AddMenu label="More" icon={IcDots} plain head="This page" what="for this page" ways={[
      ...(addMenu || lesson ? [] : adds),
      { name: `Versions · ${versions.length}`, icon: IcHistory, run: toggleVersions },
      { name: 'Save as a major version', icon: IcSave, run: keepVersion },
      ...(onCount ? [{ name: countName, icon: IcBookmark, run: count }] : []),
    ]} />{/if}
    <input type="file" hidden bind:this={picker} onchange={picked} />
  </div>
  <p class="meta">
    {#if from && status === 'saved'}<span data-hide>{from.script}</span>{from.rest}{:else}<span aria-live="polite">{status === 'failed' ? failed : status === 'saving' ? 'Saving…' : status === 'waiting' ? 'Editing…' : edited ? `Edited ${ago(edited)}` : 'Saved'}</span>{/if}
    {#if !dots}
      · <button class="link" aria-pressed={showing === 'versions'} onclick={toggleVersions}>Versions · {versions.length}</button>
      · <button class="link" onclick={keepVersion}>Save as a major version</button>
      {#if onCount}· <button class="link" onclick={count}>{countName}</button>{/if}
    {/if}
    {#if counted}<span> · Each line of its lists is a lesson</span>{/if}
    {#if kept}<span aria-live="polite"> · {kept}</span>{/if}
  </p>

  {#if showing === 'versions'}
    <section class="versions" aria-label="Versions">
      {#if !versions.length}
        <p class="help">No major versions yet. "Save as a major version" keeps the page as it is now.</p>
      {/if}
      {#each versions as v (v.name)}
        <button class="version" aria-pressed={old?.v.name === v.name} onclick={() => look(v)}>{at(+v.when)} · <span data-hide>{v.who}</span></button>
      {/each}
      {#if old}
        <div class="old">
          <p class="meta">As it was {at(+old.v.when)}. <button class="link" onclick={bringBack}>Bring this version back</button></p>
          <div class="shown" {@attach glideInside('pre')} {@attach followPages(onPage)} use:math={old.text}>
            {#each pageChunks(withoutTitle(old.text, title)) as c, i (i)}{#if 'html' in c}<div data-hide>{@html c.html}</div>{:else}<WikiFile {root} name={c.file} alt={c.alt} />{/if}{/each}
          </div>
        </div>
      {/if}
    </section>
  {:else if text === null}
    <p class="help">Opening…</p>
  {:else if lesson}
    <LessonView {root} parts={lesson} {onPage} />
    <button class="link edit" onclick={() => (asText = true)}>Edit page</button>
  {:else}
    {#key path}
      <MarkdownBox bind:value={text} bind:box oninput={changed} onfocus={() => ((asText = true), fresh())} label="The page" {title} file={fileView} {onPage} scriptWords={false} tables
        placeholder="This page is empty. Write here: # heading, **bold**, - list, [[Page]] links, ![[file]] on its own line." />
    {/key}
    {#if asText && isLesson(path) && readLesson(text)}<button class="link edit" onclick={() => (asText = false)}>Done</button>{/if}
    <p class="help">Click any line to see and change its Markdown. [[Page]] links to a page; ![[file]] on its own line shows a picture or runs a calculator. A table is a grid: click a row's or column's edge to add, move or sort.</p>
  {/if}

  {#if citing.length || linkedFrom.length}
    <footer>
      {#if citing.length}
        <p>Cited in:
          {#each citing as c, i (c.folder)}{i ? ', ' : ' '}<a href={routeHash(c.folder.split('/'))}><span data-hide>{c.title}</span></a> · {c.rows.length === 1 ? 'row' : 'rows'} {c.rows.join(', ')}{/each}
        </p>
      {/if}
      {#if linkedFrom.length}
        <p>Linked from:
          {#each linkedFrom as p, i (p.path)}{i ? ', ' : ' '}<button class="to" onclick={() => onPage(p.path)}><span data-hide>{p.name}</span></button>{/each}
        </p>
      {/if}
    </footer>
  {/if}
</article>

{#if reusing}
  <!-- Each goes right after the caret's line, so the last first keeps the order picked. -->
  <SharedFiles {root} wiki onAdd={(added) => [...added].reverse().forEach((a) => insertFile(a.line))} onClose={() => (reusing = false)} />
{/if}

{#if building}<CalcHelp onClose={() => (building = false)} />{/if}

<style>
  .page { display: flex; flex-direction: column; gap: 8px; }
  .tools { display: flex; flex-wrap: wrap; gap: 6px; justify-content: flex-end; }
  .head { display: flex; align-items: flex-start; gap: 12px; }
  .head :global(.add-button) { flex: none; margin-top: 6px; }
  h2 { flex: 1; min-width: 0; margin: 0; font-size: var(--text-6xl); font-weight: 600; overflow-wrap: anywhere; }
  h2.lesson { font-size: var(--text-4xl); line-height: 1.3; }
  .edit { align-self: flex-start; padding: 0; color: var(--accent); }
  .meta { margin: 0; font-size: var(--text-m); color: var(--muted); }
  .meta .link { padding: 0; min-height: 0; }
  .meta .link[aria-pressed='true'] { font-weight: 600; text-decoration: underline; }
  .page :global(.md > .cm-editor > .cm-scroller > .cm-content) { min-height: 55vh; }
  .shown { font-size: var(--text-l); line-height: 1.6; overflow-wrap: anywhere; }
  .shown :global(h3), .shown :global(h4), .shown :global(h5), .shown :global(h6) { margin: 18px 0 6px; font-weight: 600; }
  .shown :global(h3) { font-size: var(--text-3xl); }
  .shown :global(h4) { font-size: var(--text-l); }
  .shown :global(p) { margin: 0 0 10px; }
  .shown :global(ul), .shown :global(ol) { margin: 0 0 10px; padding-left: 22px; }
  .shown :global(li > ul), .shown :global(li > ol) { margin: 0; }
  .shown :global(table) { margin: 0 0 10px; border-collapse: collapse; }
  .shown :global(th), .shown :global(td) { padding: 4px 8px; border: 1px solid var(--line); vertical-align: top; }
  .shown :global(li.tick) { list-style: none; margin-left: -20px; }
  .shown :global(blockquote) { margin: 0 0 10px; padding: 6px 12px; border-left: 3px solid var(--line-strong); color: var(--ink-2); }
  .shown :global(pre) { margin: 0 0 10px; padding: 10px; background: var(--surface-sunken); border-radius: var(--radius-m); overflow-x: auto; font-size: var(--text-s); }
  .shown :global(a) { color: var(--accent); }
  .versions { display: flex; flex-direction: column; gap: 4px; }
  .version { text-align: left; min-height: 36px; padding: 0 10px; border: 1px solid var(--line); border-radius: var(--radius-m); background: var(--white); font: inherit; font-size: var(--text-m); }
  .version[aria-pressed='true'] { border-color: var(--accent); background: var(--accent-tint); }
  .old { margin-top: 8px; padding: 12px; border: 1px dashed var(--line-strong); border-radius: var(--radius-l); }
  footer { margin-top: 12px; padding-top: 10px; border-top: 1px solid var(--line); font-size: var(--text-m); color: var(--muted); }
  footer p { margin: 0 0 4px; }
  footer a, footer .to { color: var(--accent); }
  .to { padding: 0; border: 0; background: none; font: inherit; cursor: pointer; }
</style>
