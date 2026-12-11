<script lang="ts">
  import { glide, glideInside } from '../lib/glide';
  import { onDestroy, tick } from 'svelte';
  import { combinePlans } from '../lib/planning';
  import { pageChunks, titleOf, withoutTitle } from '../lib/wikitext';
  import { addWikiFile, listVersions, readPage, readVersion, saveVersion, writePage, type Citing, type Version } from '../lib/wiki';
  import { renderMath } from '../lib/format';
  import { routeHash } from '../lib/route';
  import { ago, at } from '../lib/when';
  import { problem } from '../lib/problems';
  import WikiFile from './WikiFile.svelte';
  import { shows } from '../lib/opening.svelte';
  import SharedFiles from './SharedFiles.svelte';

  // One wiki page (AP-69, board B): shown with its pictures and calculators, its links to other pages, and where it is
  // cited and linked from. Edit swaps in its Markdown, saved 1.5 s after typing (someone else's save meanwhile is
  // combined, as the plan's is). No History for every save: "Save as a major version" keeps one, and Versions lists them.
  let { root, path, heading = '', me, edited = 0, citing = [], linkedFrom = [], onPage, onSaved }: {
    root: FileSystemDirectoryHandle; path: string; heading?: string; me: string; edited?: number;
    citing?: Citing[]; linkedFrom?: { path: string; name: string }[]; onPage: (path: string, heading?: string) => void; onSaved: () => void;
  } = $props();

  const SAVE_AFTER = 1500;
  let text = $state<string | null>(null);
  let onDisk = '';
  let editing = $state(false);
  let status = $state<'saved' | 'waiting' | 'saving' | 'failed'>('saved');
  let failed = $state('');
  let timer: ReturnType<typeof setTimeout> | undefined;
  let versions = $state<Version[]>([]);
  let showing = $state<'page' | 'versions'>('page');
  let old = $state<{ v: Version; text: string } | null>(null);
  let kept = $state('');
  let reusing = $state(false);
  let box = $state<HTMLTextAreaElement>();
  let shown = $state<HTMLElement>();
  shows('wiki: page', () => text !== null); // each page from the click until it shows (AR-10)

  $effect(() => {
    void path;
    let gone = false;
    text = null;
    editing = false;
    showing = 'page';
    kept = '';
    readPage(root, path).then((t) => {
      if (!gone) ((text = onDisk = t ?? ''), scrollToHeading());
    });
    listVersions(root, path).then((v) => !gone && (versions = v));
    return () => (gone = true);
  });
  onDestroy(() => (clearTimeout(timer), status === 'waiting' && save()));

  const title = $derived(titleOf(text ?? '', path.split('/').at(-1) ?? path));
  const chunks = $derived(text === null ? [] : pageChunks(withoutTitle(text, title)));

  async function scrollToHeading() {
    await tick();
    if (!heading || !shown) return;
    const h = [...shown.querySelectorAll<HTMLElement>('[data-heading]')].find((el) => el.dataset.heading?.toLowerCase() === heading.toLowerCase());
    h?.scrollIntoView({ block: 'start' });
  }

  // Links between pages go through the Wiki, not the address bar.
  function clicked(e: MouseEvent) {
    const a = (e.target as Element).closest<HTMLAnchorElement>('a.page');
    if (!a) return;
    e.preventDefault();
    onPage(a.dataset.page ?? '', a.dataset.heading);
  }
  function math(node: HTMLElement, _c: unknown) {
    renderMath(node);
    return { update: () => renderMath(node) };
  }

  async function edit() {
    const now = await readPage(root, path);
    if (now !== null && status === 'saved') text = onDisk = now;
    editing = true;
    await tick();
    box?.focus();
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

  async function done() {
    if (status === 'waiting') await save();
    editing = false;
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
    const at = box ? text.indexOf('\n', box.selectionEnd) : -1;
    const cut = at < 0 ? text.length : at;
    text = `${text.slice(0, cut)}\n\n![[${name}]]\n${text.slice(cut)}`;
    changed();
  }
  async function picked(e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    for (const f of input.files ?? []) {
      try {
        insertFile(await addWikiFile(root, f));
      } catch (err) {
        failed = problem("That file couldn't be added. If the shared folder is still syncing, try again in a moment.", 'adding a wiki file', err);
      }
    }
    input.value = '';
  }
</script>

<article class="page">
  <div class="tools">
    {#if editing}
      <label class="outline small">+ Add a file<input type="file" hidden onchange={picked} /></label>
      <button class="outline small" onclick={() => (reusing = true)}>Reuse a file…</button>
      <button class="primary small" onclick={done}>Done</button>
    {:else}
      <button class="outline small" onclick={edit}>Edit</button>
      <button class="outline small" aria-pressed={showing === 'versions'} onclick={() => ((showing = showing === 'versions' ? 'page' : 'versions'), (old = null))}>Versions · {versions.length}</button>
    {/if}
  </div>
  <h2 data-hide>{title}</h2>
  <p class="meta">
    {#if editing}
      <span aria-live="polite">{status === 'failed' ? failed : status === 'saving' ? 'Saving…' : status === 'waiting' ? 'Editing…' : 'Saved'}</span>
      · <span class="help">Markdown: # heading, **bold**, - list, [[Page]] links, ![[file]] on its own line shows a picture or runs a calculator.</span>
    {:else}
      {#if edited}Edited {ago(edited)} ·{' '}{/if}<button class="link" onclick={keepVersion}>Save as a major version</button>
      {#if kept}<span aria-live="polite"> · {kept}</span>{/if}
    {/if}
  </p>

  {#if showing === 'versions' && !editing}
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
          <div class="shown" {@attach glideInside('pre')} use:math={old.text}>
            {#each pageChunks(withoutTitle(old.text, title)) as c, i (i)}{#if 'html' in c}<div data-hide>{@html c.html}</div>{:else}<WikiFile {root} name={c.file} alt={c.alt} />{/if}{/each}
          </div>
        </div>
      {/if}
    </section>
  {:else if text === null}
    <p class="help">Opening…</p>
  {:else if editing}
    <textarea {@attach glide} bind:this={box} bind:value={text} oninput={changed} aria-label="The page, in Markdown" spellcheck="true" data-hide></textarea>
  {:else}
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions (the links inside are real links) -->
    <div class="shown" {@attach glideInside('pre')} bind:this={shown} onclick={clicked} use:math={chunks}>
      {#if !withoutTitle(text, title).trim()}<p class="help">This page is empty. Press Edit to write it.</p>{/if}
      {#each chunks as c, i (i)}{#if 'html' in c}<div data-hide>{@html c.html}</div>{:else}<WikiFile {root} name={c.file} alt={c.alt} />{/if}{/each}
    </div>
  {/if}

  {#if !editing && (citing.length || linkedFrom.length)}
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
  <SharedFiles {root} wiki onAdd={(added) => ((reusing = false), [...added].reverse().forEach((a) => insertFile(a.line)))} onClose={() => (reusing = false)} />
{/if}

<style>
  .page { display: flex; flex-direction: column; gap: 8px; }
  .tools { display: flex; flex-wrap: wrap; gap: 6px; justify-content: flex-end; }
  .tools label { display: inline-flex; align-items: center; cursor: pointer; }
  h2 { margin: 0; font-size: 22px; font-weight: 600; overflow-wrap: anywhere; }
  .meta { margin: 0; font-size: 13px; color: var(--muted); }
  .meta .link { padding: 0; min-height: 0; }
  textarea { width: 100%; min-height: 55vh; box-sizing: border-box; padding: 12px; border: 1px solid var(--line-strong); border-radius: 8px;
    font: 13px/1.6 ui-monospace, Menlo, Consolas, monospace; color: var(--ink); resize: vertical; }
  .shown { font-size: 14px; line-height: 1.6; overflow-wrap: anywhere; }
  .shown :global(h3), .shown :global(h4), .shown :global(h5), .shown :global(h6) { margin: 18px 0 6px; font-weight: 600; }
  .shown :global(h3) { font-size: 17px; }
  .shown :global(h4) { font-size: 15px; }
  .shown :global(p) { margin: 0 0 10px; }
  .shown :global(ul), .shown :global(ol) { margin: 0 0 10px; padding-left: 22px; }
  .shown :global(li.tick) { list-style: none; margin-left: -20px; }
  .shown :global(blockquote) { margin: 0 0 10px; padding: 6px 12px; border-left: 3px solid var(--line-strong); color: #444; }
  .shown :global(pre) { margin: 0 0 10px; padding: 10px; background: #f6f6f6; border-radius: 6px; overflow-x: auto; font-size: 12px; }
  .shown :global(a) { color: var(--accent); }
  .versions { display: flex; flex-direction: column; gap: 4px; }
  .version { text-align: left; min-height: 36px; padding: 0 10px; border: 1px solid var(--line); border-radius: 6px; background: #fff; font: inherit; font-size: 13px; }
  .version[aria-pressed='true'] { border-color: var(--accent); background: #eef2fb; }
  .old { margin-top: 8px; padding: 12px; border: 1px dashed var(--line-strong); border-radius: 8px; }
  footer { margin-top: 12px; padding-top: 10px; border-top: 1px solid var(--line); font-size: 13px; color: var(--muted); }
  footer p { margin: 0 0 4px; }
  footer a, footer .to { color: var(--accent); }
  .to { padding: 0; border: 0; background: none; font: inherit; cursor: pointer; }
</style>
