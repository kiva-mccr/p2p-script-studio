<script lang="ts" module>
  // The rows' numbers as last copied, by the script's folder names (its handle is a new one each time it opens): an
  // answer names rows by the numbers it was given, and rows may be added or moved before it is pasted.
  const copiedAt = new Map<string, Map<string, number>>();
</script>

<script lang="ts">
  // "Screen with an assistant" (WL-2f, Kiva's Go 2026-12-28), from Export / Share: copy the script, the lessons and
  // the brief to paste into an assistant the workplace has approved, then paste its answer back. See Assistant.md.
  import AssistantBook from './AssistantBook.svelte';
  import AssistantPages from './AssistantPages.svelte';
  import Notice from './Notice.svelte';
  import Spin from './Spin.svelte';
  import Window from './Window.svelte';
  import { GUIDE_PAGE, SWAP_WORDS, pack, readAnswer, type Aside } from '../lib/assist';
  import { readLessons } from '../lib/lessons.svelte';
  import { opens } from '../lib/opening.svelte';
  import { everyPast, screened } from '../lib/pastlessons.svelte';
  import type { Past } from '../lib/prescreen';
  import { keepUsed } from '../lib/notelearn';
  import { addScreening, removeScreening } from '../lib/screening';
  import { RULES_PAGE, pickable, readPicked, rulesOf, titled } from '../lib/screenpages';
  import type { Row } from '../lib/script';
  import { undo } from '../lib/undo.svelte';
  import { listPages, newPageName, readPage, type Page } from '../lib/wiki';

  let { root, dir, title, rows, me, onClose }: {
    root: FileSystemDirectoryHandle; dir: FileSystemDirectoryHandle; title: string; rows: Row[]; me: string; onClose: () => void;
  } = $props();
  opens('window: Screen with an assistant');

  const script = $derived(`${root.name}/${dir.name}`);
  const numbers = $derived(new Map(rows.map((row, i) => [row.id, i + 1])));
  const speakers = $derived(rows.some((row) => row.speaker));
  let past = $state<Past[] | null>(null); // null until the folder is read
  let aside = $state.raw<Aside[]>([]); // set aside in this script, so it isn't raised again (WL-5)
  let elsewhere = $state.raw<Aside[]>([]); // and in the other scripts, the newest
  let applied = $state.raw<Aside[]>([]); // said to apply, the same two ways (WL-7)
  let appliedElsewhere = $state.raw<Aside[]>([]);
  let guide = $state('');
  let pages = $state.raw<Page[]>([]); // the wiki's pages that can be picked (WL-2g)
  let guidePage = $state.raw<Page | null>(null); // the rules for the rules (WL-10)
  let picked = $state.raw<string[]>([]); // the picked ones' paths, the same for everyone in the folder
  let unread = $state(false); // the wiki's pages couldn't be read: said, and none are copied
  let wikiRead = $state(false);
  let tab = $state<'script' | 'book'>('script'); // WL-6: the second tab updates the team rulebook
  let names = $state(false);
  let copied = $state<'' | 'copied' | 'failed'>('');
  let answer = $state('');
  let busy = $state(false);
  let failed = $state(false);

  $effect(() => {
    // The brief by its title's file name, or as + New page names it (lib/wiki.ts `newPageName`).
    const briefs = [GUIDE_PAGE, newPageName(GUIDE_PAGE, [])];
    const brief = readPage(root, briefs[0]).then((text) => text ?? readPage(root, briefs[1]));
    const wiki = Promise.all([listPages(root), readPicked(root)]).catch(() => null);
    void Promise.all([readLessons(root).then(() => everyPast(root, dir, title, rows)), brief, wiki]).then(([all, text, found]) => {
      guide = text ?? '';
      if (found) (pages = pickable(found[0], briefs)), (picked = found[1]), (guidePage = found[0].find((p) => titled(p, RULES_PAGE)) ?? null);
      else unread = true;
      wikiRead = true;
      ({ past, aside, elsewhere, applied, appliedElsewhere } = all);
    }, () => ((unread = true), (wikiRead = true))); // said in both tabs, rather than reading on for ever
  });

  const chosen = $derived(picked.flatMap((path) => pages.filter((p) => p.path === path)).map(rulesOf));
  const rules = $derived([...chosen, ...pages.map(rulesOf)].flatMap((p) => p.rules)); // every page's: the picks may change before the paste
  async function copy() {
    if (!past) return;
    try {
      await navigator.clipboard.writeText(pack({ title, rows, numbers, past, guide, names, pages: chosen, aside, elsewhere, applied, appliedElsewhere }));
      copiedAt.set(script, numbers);
      copied = 'copied';
    } catch {
      copied = 'failed';
    }
  }

  const read = $derived((void copied, readAnswer(answer, rows, copiedAt.get(script) ?? numbers, past ?? [], rules)));
  async function add() {
    if (!past || !read.notes.length || busy) return;
    busy = true;
    failed = false;
    try {
      await keepUsed(dir, rows, me); // the answer this one replaces
      const name = await addScreening(dir, read.notes, me);
      screened.n++;
      const n = read.notes.length;
      undo.offer({
        what: `${n} ${n === 1 ? 'note' : 'notes'} added under Past lessons, in Comments.`,
        back: async () => (await removeScreening(dir, name), void screened.n++),
      });
      onClose();
    } catch {
      failed = true;
    }
    busy = false;
  }
</script>

<Window labelledby="assistant-title" width={560} canClose={!busy} {onClose} data-assistant>
  {#snippet top()}<h2 id="assistant-title">Screen with an assistant</h2>{/snippet}
  <div class="switch" role="group" aria-label="What to do">
    <button type="button" aria-pressed={tab === 'script'} onclick={() => (tab = 'script')} disabled={busy}>Screen this script</button>
    <button type="button" aria-pressed={tab === 'book'} onclick={() => (tab = 'book')} disabled={busy}>Update the rulebook</button>
  </div>
  {#if tab === 'book'}
    <AssistantBook {root} pages={wikiRead && !unread ? pages : null} {guidePage} wikiUnread={unread} {picked} aside={[...aside, ...elsewhere]} {me} {onClose} />
  {:else}
  <div class="body">
    <h3>1. Copy</h3>
    <p class="quiet">Copies the text below for you to paste into an assistant. The app sends nothing itself.</p>
    <ul class="quiet">
      <li>The script: {rows.length} {rows.length === 1 ? 'row' : 'rows'}, dialogue and on screen</li>
      <li>{#if past}{past.length} past {past.length === 1 ? 'lesson' : 'lessons'} and accepted suggestions{:else}Past lessons and accepted suggestions…{/if}</li>
      {#if aside.length + elsewhere.length}<li>What was set aside with “Doesn't apply”{elsewhere.length ? ', here and in other scripts' : ''}, so it isn't raised again</li>{/if}
      {#if applied.length + appliedElsewhere.length}<li>What was said to apply{appliedElsewhere.length ? ', here and in other scripts' : ''}</li>{/if}
      <li>The brief: {guide ? `the wiki page “${GUIDE_PAGE}”` : `the built-in one (a wiki page named “${GUIDE_PAGE}” replaces it)`}</li>
      <li>Instructions: flag problems, swaps of {SWAP_WORDS} words at most, no rewriting</li>
    </ul>
    {#if unread}<Notice small>The wiki's pages couldn't be read, so none are copied. Check the folder is still open, then open this window again.</Notice>
    {:else}<AssistantPages {root} {pages} bind:picked {me} ready={!!past} onChange={() => (copied = '')} />{/if}
    <p class="quiet">Left out: who commented, files and notes.</p>
    {#if speakers}<label class="tick"><input type="checkbox" bind:checked={names} onchange={() => (copied = '')} /> Include the speakers' names</label>{/if}
    <Notice small --notice-margin="0">Only paste this into an assistant your workplace has approved for this material.</Notice>
    <div class="actions">
      {#if copied === 'failed'}<span class="quiet" role="status">Couldn't copy. Try again.</span>{/if}
      <button class="primary" disabled={!past} onclick={copy}>{copied === 'copied' ? 'Copied' : 'Copy for an assistant'}</button>
    </div>

    <h3>2. Paste the answer</h3>
    <textarea rows="6" bind:value={answer} aria-label="The assistant's answer" placeholder="ROW 2 | words | what is wrong | swap or - | lesson or EDITOR" spellcheck="false"></textarea>
    <p class="quiet" role="status">
      {#if answer.trim()}
        {read.notes.length} {read.notes.length === 1 ? 'note' : 'notes'} read.
        {#if read.swaps}{read.swaps} {read.swaps === 1 ? 'suggestion' : 'suggestions'} over {SWAP_WORDS} words left out.{/if}
        {#if read.unread}{read.unread} {read.unread === 1 ? "line couldn't" : "lines couldn't"} be read.{/if}
      {:else}
        Read as plain words. Notes show as cards under Past lessons, in Comments: nothing changes the script.
      {/if}
    </p>
    {#if failed}<Notice small --notice-margin="0">The notes couldn't be added. Check the folder is still open, then try again.</Notice>{/if}
    <div class="actions">
      <button class="link" onclick={onClose} disabled={busy}>Close</button>
      <button class="primary" disabled={!past || !read.notes.length || busy} class:busy onclick={add}>{#if busy}<Spin />Adding…{:else}Add the notes{/if}</button>
    </div>
  </div>
  {/if}
</Window>

<style>
  .switch { display: flex; gap: 2px; margin: 12px 20px 0; padding: 3px; border-radius: var(--radius-l); background: var(--tray); align-self: flex-start; width: fit-content; }
  .switch button { min-height: 32px; padding: 0 12px; border: 0; border-radius: var(--radius-m); background: none; color: var(--muted); font-size: var(--text-m); }
  .switch button[aria-pressed='true'] { background: var(--white); color: var(--ink); box-shadow: var(--shadow-1); }
  .body { display: flex; flex-direction: column; gap: 8px; padding: 12px 20px 20px; }
  h3 { margin: 8px 0 0; font-size: var(--text-m); }
  .quiet { margin: 0; font-size: var(--text-m); color: var(--muted); }
  ul { padding-left: 18px; }
  .tick { display: flex; align-items: center; gap: 6px; font-size: var(--text-m); }
  textarea { font: inherit; font-size: var(--text-m); padding: 9px 11px; border: 1px solid var(--line-strong); border-radius: var(--radius-l); resize: vertical; }
  .actions { display: flex; justify-content: flex-end; align-items: center; gap: 8px; }
</style>
