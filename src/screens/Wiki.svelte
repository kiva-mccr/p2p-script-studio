<script lang="ts">
  import Icon from './Icon.svelte';
  import IcSearch from '@lucide/svelte/icons/search';
  import Notice from './Notice.svelte';
  import { opens } from '../lib/opening.svelte';
  import { untrack } from 'svelte';
  import { cites, loadCites } from '../lib/sources.svelte';
  import { search, type Source } from '../lib/cite';
  import { allCitations, badTitle, citeTarget, ensureWiki, listPages, newPageName, pageOf, shownPath, writePage, type Citing, type Page } from '../lib/wiki';
  import { embedsOf, linksOf, RUNS, searchText } from '../lib/wikitext';
  import { wikiNav } from '../lib/wikinav.svelte';
  import { ago } from '../lib/when';
  import { problem } from '../lib/problems';
  import LessonList from './LessonList.svelte';
  import { isLesson, lessonsOf } from '../lib/lessonread';
  import { GUIDE_PAGE } from '../lib/assist';
  import { pickable, pickPage, readPicked, rulesOf } from '../lib/screenpages';
  import WikiPage from './WikiPage.svelte';
  import WikiSource from './WikiSource.svelte';
  import SourceForm from './SourceForm.svelte';
  import Loading from './Loading.svelte';

  // The team's wiki (AP-69, mock-up agreed by the user): pages, sources and the calculators they show, all in the
  // shared folder's wiki/ (docs/wiki.md). The same screen sits in Write's side panel and opens from the script list.
  // A citation's card opens it at a page (`wikiNav`).
  let { root, me }: { root: FileSystemDirectoryHandle; me: string } = $props();
  opens('panel: Wiki', () => !!pages);

  type View = { kind: 'home' } | { kind: 'page'; path: string; heading?: string } | { kind: 'source'; key: string } | { kind: 'new-page' } | { kind: 'new-source' };
  let view = $state<View>({ kind: 'home' });
  let pages = $state<Page[] | null>(null);
  // Every script's citations (AR-10f): read after the pages and sources show, so the panel never waits on every script.
  let citations = $state<Map<string, Citing[]> | null>(null);
  let query = $state('');
  let title = $state('');
  let failed = $state('');

  const unread = (e: unknown) => (failed = problem("The wiki couldn't be read. If the shared folder is still syncing, wait a moment and try again.", 'reading the wiki', e));
  // The pages show as soon as they are read (AR-10f). The sources (`cites`, kept for the whole folder and already read
  // when a script opens) fill in beside them, and what cites each page and source after, once every script is read.
  let sourcesRead = $state(false);
  // The pages whose list lines are lessons (WL-3): the ones Screen with an assistant checks against (lib/screenpages.ts).
  let picked = $state<string[]>([]);
  let reads = 0;
  async function load() {
    const seq = ++reads;
    loadCites(root).then(() => (sourcesRead = true), unread);
    try {
      pages = await listPages(root);
    } catch (e) {
      unread(e);
      pages ??= [];
    }
    readPicked(root).then((p) => seq === reads && (picked = p), unread);
    allCitations(root).then((c) => seq === reads && (citations = c), unread);
  }
  $effect(() => {
    void root;
    untrack(load);
  });

  // Opened at a page or a source from a citation's card.
  $effect(() => {
    if (!wikiNav.seq || wikiNav.seq === untrack(() => wikiNav.done)) return;
    const key = wikiNav.key;
    untrack(() => {
      wikiNav.done = wikiNav.seq;
      const page = pageOf(key);
      if (page !== null) toPage(page, key.includes('#') ? key.slice(key.indexOf('#') + 1) : undefined);
      else view = { kind: 'source', key };
    });
  });

  // A [[link]] names a page by its title, or its path (as shown, or as its files are named).
  function toPage(name: string, heading?: string) {
    const n = name.trim().toLowerCase();
    const hit = pages?.find((p) => [p.path, shownPath(p)].some((a) => a.toLowerCase() === n)) ?? pages?.find((p) => p.title.toLowerCase() === n);
    view = { kind: 'page', path: hit?.path ?? name.trim(), heading };
  }
  const home = () => ((view = { kind: 'home' }), load());

  const q = $derived(query.trim().toLowerCase());
  const has = (p: Page) => !q || p.title.toLowerCase().includes(q) || searchText(p.text).includes(q);
  // A list someone keeps in the Lessons folder by hand, once it counts, is a page of rules like any other.
  const lessons = $derived(lessonsOf((pages ?? []).filter((p) => !picked.includes(p.path))));
  const plainPages = $derived((pages ?? []).filter((p) => !isLesson(p.path) || picked.includes(p.path)));
  const shownPages = $derived(plainPages.filter(has));
  // Lessons are a list of their own (WL-3), the rules on a page that counts after the ones saved from comments.
  const rules = $derived(plainPages.filter((p) => picked.includes(p.path)).flatMap((p) => rulesOf(p).rules.map((r, i) => ({ ...r, id: `${p.path} ${i}` }))));
  const shownLessons = $derived(lessons.filter(has));
  const shownRules = $derived(rules.filter((r) => !q || r.text.toLowerCase().includes(q)));
  const canCount = (path: string) => pickable(pages ?? [], [GUIDE_PAGE, newPageName(GUIDE_PAGE, [])]).some((p) => p.path === path);
  async function countRules(path: string, on: boolean) {
    await pickPage(root, path, on, me);
    picked = await readPicked(root);
  }
  const shownSources = $derived(q ? search(cites.sources, q) : cites.sources);
  const rowsCiting = (key: string) => (citations?.get(key) ?? []).reduce((n, c) => n + c.rows.length, 0);
  const runs = (p: Page) => embedsOf(p.text).some((f) => RUNS.test(f));

  const openPath = $derived(view.kind === 'page' ? view.path : '');
  const here = $derived(openPath ? pages?.find((p) => p.path === openPath) : undefined);
  const linkedFrom = $derived.by(() => {
    if (!openPath) return [];
    const names = [openPath, here && shownPath(here), here?.title].map((n) => n?.toLowerCase());
    return (pages ?? []).filter((p) => p.path !== openPath && linksOf(p.text).some((l) => names.includes(l.toLowerCase()))).map((p) => ({ path: p.path, name: shownPath(p) }));
  });

  async function makePage(e: SubmitEvent) {
    e.preventDefault();
    failed = badTitle(title, (pages ?? []).filter((p) => !p.path.includes('/')).map((p) => p.title));
    if (failed) return;
    try {
      await ensureWiki(root);
      const path = newPageName(title.trim(), (pages ?? []).map((p) => p.path));
      await writePage(root, path, `# ${title.trim()}\n\n`);
      title = '';
      await load();
      view = { kind: 'page', path };
    } catch (err) {
      failed = problem("The page couldn't be made. If the shared folder is still syncing, try again in a moment.", 'making a wiki page', err);
    }
  }
</script>

<div class="wiki">
  {#if view.kind !== 'home'}
    <button class="back" onclick={home}>‹ Wiki</button>
  {/if}

  {#if view.kind === 'home'}
    <div class="top">
      {#if pages}<span class="sum">{`${plainPages.length} ${plainPages.length === 1 ? 'page' : 'pages'}`}{lessons.length + rules.length ? ` · ${lessons.length + rules.length} ${lessons.length + rules.length === 1 ? 'lesson' : 'lessons'}` : ''}{sourcesRead ? ` · ${cites.sources.length} ${cites.sources.length === 1 ? 'source' : 'sources'}` : ''}</span>{:else}<Loading text="Reading the wiki…" />{/if}
    </div>
    <label class="find">
      <Icon of={IcSearch} size={14} />
      <input bind:value={query} placeholder="Search every page" aria-label="Search the wiki" />
    </label>
    {#if failed}<Notice>{failed}</Notice>{/if}
    <h3>Pages</h3>
    {#if pages && !shownPages.length}<p class="help">{q ? `No page has "${query.trim()}".` : 'No pages yet: the style guide, how-tos, notes… anything the team shares.'}</p>{/if}
    <ul>
      {#each shownPages as p (p.path)}
        <li><button class="item" onclick={() => (view = { kind: 'page', path: p.path })}>
          <span class="name"><span data-hide>{shownPath(p)}</span>{#if runs(p)} <span class="runs">runs</span>{/if}</span>
          <span class="when">{ago(p.edited)}</span>
        </button></li>
      {/each}
    </ul>
    {#if shownLessons.length + shownRules.length}<LessonList lessons={shownLessons} rules={shownRules} every={!!q} onPage={(path) => (view = { kind: 'page', path })} />{/if}
    <h3>Sources · {cites.sources.length}</h3>
    {#if sourcesRead && !shownSources.length}<p class="help">{q ? `No source has "${query.trim()}".` : 'No sources yet. A source added here or with Cite is kept once for every script.'}</p>{/if}
    <ul>
      {#each shownSources as s (s.key)}
        {@const n = rowsCiting(s.key)}
        <li><button class="item" onclick={() => (view = { kind: 'source', key: s.key })}>
          <span class="name" data-hide>{s.title || s.key}</span>
          <span class="when">{!citations ? '' : n ? `cited in ${n} ${n === 1 ? 'row' : 'rows'}` : 'not cited'}</span>
        </button></li>
      {/each}
    </ul>
    <div class="adds">
      <button class="outline small" onclick={() => ((view = { kind: 'new-page' }), (failed = ''))}>+ New page</button>
      <button class="outline small" onclick={() => (view = { kind: 'new-source' })}>+ New source</button>
    </div>
  {:else if view.kind === 'new-page'}
    <form class="new" onsubmit={makePage} novalidate>
      <label>Title of the new page<input bind:value={title} placeholder="Style guide" /></label>
      {#if failed}<Notice>{failed}</Notice>{/if}
      <div class="adds"><button type="button" class="outline small" onclick={home}>Cancel</button><button class="primary small" type="submit">Make the page</button></div>
    </form>
  {:else if view.kind === 'new-source'}
    <SourceForm {root} onSaved={(s: Source) => (view = { kind: 'source', key: s.key })} onCancel={home} />
  {:else if view.kind === 'page'}
    {#key view.path}
      <WikiPage {root} path={view.path} heading={view.heading} {me} named={here?.title} edited={here?.edited ?? 0}
        citing={citations?.get(citeTarget(`wiki/${view.path}`)) ?? []} {linkedFrom} counted={picked.includes(view.path)} onCount={canCount(view.path) ? countRules : undefined} onPage={toPage} onSaved={load} />
    {/key}
  {:else if view.kind === 'source'}
    <WikiSource {root} key={view.key} citing={citations?.get(view.key) ?? []} onPage={toPage} />
  {/if}
</div>

<style>
  .wiki { display: flex; flex-direction: column; gap: 8px; font-size: var(--text-l); }
  .back { align-self: flex-start; min-height: 36px; padding: 0 6px; border: 0; background: none; color: var(--accent); font: inherit; }
  .top { display: flex; align-items: center; gap: 8px; }
  .sum { font-size: var(--text-m); color: var(--muted); }
  .find { display: flex; align-items: center; gap: 8px; padding: 0 10px; border: 1px solid var(--line-strong); border-radius: var(--radius-l); color: var(--muted); }
  .find input { flex: 1; min-height: 38px; border: 0; outline: 0; font: inherit; color: var(--ink); background: none; }
  .find:focus-within { border-color: var(--accent); }
  h3 { margin: 10px 0 0; font-size: var(--text-s); font-weight: 600; letter-spacing: 0.04em; text-transform: uppercase; color: var(--muted); }
  ul { list-style: none; margin: 0; padding: 0; }
  .item { display: flex; justify-content: space-between; align-items: center; gap: 12px; width: 100%; min-height: 38px; padding: 0 8px;
    border: 0; border-radius: var(--radius-m); background: none; text-align: left; font: inherit; color: var(--ink); }
  .item:hover { background: var(--accent-tint); }
  .name { min-width: 0; overflow-wrap: anywhere; }
  .when { flex: 0 0 auto; font-size: var(--text-s); color: var(--muted); }
  .runs { margin-left: 4px; padding: 1px 6px; border-radius: var(--radius-s); background: var(--accent-tint); color: var(--accent-dark); font-size: var(--text-xs); }
  .adds { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
  .new { display: flex; flex-direction: column; gap: 8px; }
  .new label { display: flex; flex-direction: column; gap: 4px; font-size: var(--text-m); color: var(--muted); }
  .new input { min-height: 40px; padding: 0 10px; border: 1px solid var(--line-strong); border-radius: var(--radius-m); font: inherit; color: var(--ink); }
</style>
