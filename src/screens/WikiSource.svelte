<script lang="ts">
  import Notice from './Notice.svelte';
  import { glide } from '../lib/glide';
  import { cites, pictureUrl, saveSource } from '../lib/sources.svelte';
  import type { Source } from '../lib/cite';
  import type { Citing } from '../lib/wiki';
  import { pageChunks } from '../lib/wikitext';
  import { routeHash } from '../lib/route';
  import { problem } from '../lib/problems';
  import WikiFile from './WikiFile.svelte';
  import { followPages } from '../lib/followpages';

  // A source as a wiki page (AP-69, board D): its fields, excerpt and notes, and the scripts and rows citing it.
  // Edit changes its fields in place (wiki/sources/<key>.md, as Cite's New source writes it, AP-8).
  let { root, key, citing = [], onPage }: { root: FileSystemDirectoryHandle; key: string; citing?: Citing[]; onPage: (page: string, heading?: string) => void } = $props();

  const source = $derived(cites.sources.find((s) => s.key === key));
  const link = $derived(source && /^https?:\/\//i.test(source.link) ? source.link : '');
  let draft = $state<Source | null>(null);
  let failed = $state('');
  let picture = $state<string | null>(null);
  $effect(() => {
    const name = source?.picture ?? '';
    let url: string | null = null;
    let gone = false;
    if (name) pictureUrl(root, name).then((u) => (gone ? u && URL.revokeObjectURL(u) : (picture = url = u)));
    return () => ((gone = true), url && URL.revokeObjectURL(url), (picture = null));
  });

  const FIELDS = [['title', 'Title'], ['author', 'Author'], ['publisher', 'Publisher'], ['link', 'Link'], ['date', 'Date'], ['note', 'Note']] as const;

  async function save(e: SubmitEvent) {
    e.preventDefault();
    if (!draft) return;
    if (!draft.title.trim()) return void (failed = 'A source needs a title.');
    if (draft.link.trim() && !/^https?:\/\//i.test(draft.link.trim())) return void (failed = 'A link starts with http:// or https://.');
    try {
      await saveSource(root, { ...draft, link: draft.link.trim() });
      draft = null;
      failed = '';
    } catch (err) {
      failed = problem("The source couldn't be saved. If the shared folder is still syncing, try again in a moment.", 'saving a source', err);
    }
  }
</script>

<article class="source">
  {#if !source}
    <p class="help">This source isn't in the wiki any more.</p>
  {:else if draft}
    <form onsubmit={save} novalidate>
      {#each FIELDS as [f, label] (f)}
        <label>{label}<input bind:value={draft[f]} data-hide /></label>
      {/each}
      <label>Excerpt<textarea {@attach glide} rows="3" bind:value={draft.excerpt} data-hide></textarea></label>
      <label>Notes<textarea {@attach glide} rows="5" bind:value={draft.body} data-hide></textarea></label>
      {#if failed}<Notice>{failed}</Notice>{/if}
      <div class="acts">
        <button type="button" class="outline small" onclick={() => ((draft = null), (failed = ''))}>Cancel</button>
        <button type="submit" class="primary small">Save</button>
      </div>
    </form>
  {:else}
    <div class="tools"><button class="outline small" onclick={() => (draft = { ...source })}>Edit</button></div>
    <p class="kind">Source</p>
    <h2 data-hide>{source.title || source.key}</h2>
    <dl>
      {#if source.author}<dt>Author</dt><dd data-hide>{source.author}</dd>{/if}
      {#if source.publisher}<dt>Publisher</dt><dd data-hide>{source.publisher}</dd>{/if}
      {#if link}<dt>Link</dt><dd><a href={link} target="_blank" rel="noopener" data-hide>{link}</a></dd>{/if}
      {#if source.date}<dt>Date</dt><dd data-hide>{source.date}</dd>{/if}
      {#if source.note}<dt>Note</dt><dd data-hide>{source.note}</dd>{/if}
      <dt>Short name</dt><dd><span data-hide>{source.key}</span> <span class="help">(what scripts cite)</span></dd>
    </dl>
    {#if source.excerpt}<blockquote data-hide>“{source.excerpt}”</blockquote>{/if}
    {#if picture}<img src={picture} alt="Excerpt of {source.title}" data-hide />{/if}
    {#if source.body}
      <div class="shown" {@attach followPages(onPage)}>
        {#each pageChunks(source.body) as c, i (i)}{#if 'html' in c}<div data-hide>{@html c.html}</div>{:else}<WikiFile {root} name={c.file} alt={c.alt} />{/if}{/each}
      </div>
    {/if}
    <footer>
      {#if citing.length}
        <p>Cited in:
          {#each citing as c, i (c.folder)}{i ? ', ' : ' '}<a href={routeHash(c.folder.split('/'))}><span data-hide>{c.title}</span></a> · {c.rows.length === 1 ? 'row' : 'rows'} {c.rows.join(', ')}{/each}
        </p>
      {:else}
        <p>Not cited in any script yet.</p>
      {/if}
    </footer>
  {/if}
</article>

<style>
  .source { display: flex; flex-direction: column; gap: 8px; font-size: var(--text-l); line-height: 1.55; }
  .tools { display: flex; justify-content: flex-end; }
  .kind { margin: 0; font-size: var(--text-s); font-weight: 600; letter-spacing: 0.04em; text-transform: uppercase; color: var(--muted); }
  h2 { margin: 0; font-size: var(--text-6xl); font-weight: 600; overflow-wrap: anywhere; }
  dl { display: grid; grid-template-columns: max-content 1fr; gap: 4px 16px; margin: 4px 0; padding: 10px 0; border-block: 1px solid var(--line); }
  dt { color: var(--muted); }
  dd { margin: 0; overflow-wrap: anywhere; }
  dd a { color: var(--accent); }
  blockquote { margin: 0; padding: 8px 10px; background: var(--surface-sunken); border-radius: var(--radius-m); white-space: pre-wrap; }
  img { max-width: 100%; max-height: 240px; object-fit: contain; border-radius: var(--radius-m); border: 1px solid var(--line); }
  .shown :global(p) { margin: 0 0 10px; }
  .shown :global(a) { color: var(--accent); }
  .shown :global(li > ul), .shown :global(li > ol) { margin: 0; }
  .shown :global(table) { margin: 0 0 10px; border-collapse: collapse; }
  .shown :global(th), .shown :global(td) { padding: 4px 8px; border: 1px solid var(--line); vertical-align: top; }
  footer { margin-top: 8px; padding-top: 10px; border-top: 1px solid var(--line); font-size: var(--text-m); color: var(--muted); }
  footer p { margin: 0; }
  footer a { color: var(--accent); }
  form { display: flex; flex-direction: column; gap: 8px; }
  label { display: flex; flex-direction: column; gap: 4px; font-size: var(--text-m); color: var(--muted); }
  input, textarea { min-height: 36px; box-sizing: border-box; padding: 6px 10px; border: 1px solid var(--line-strong); border-radius: var(--radius-m); font: inherit; font-size: var(--text-l); color: var(--ink); }
  .acts { display: flex; justify-content: flex-end; gap: 6px; }
</style>
