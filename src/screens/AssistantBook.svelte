<script lang="ts" module>
  // The comments last copied, by the picked folder's name: the answer names them C1, C2… in that order, and the window
  // may be closed while the assistant works.
  const copiedAt = new Map<string, { ids: string[]; rules: Rule[] }>();
</script>

<script lang="ts">
  // "Update the rulebook", the second tab of Screen with an assistant (WL-6, Kiva's picks and Go 2026-12-29): copy the
  // team rulebook and every comment ended since the last update, paste the assistant's answer back, tick each change
  // that is right, and save it to the wiki page. See AssistantBook.md.
  import Notice from './Notice.svelte';
  import BookChange from './BookChange.svelte';
  import { glide } from '../lib/glide';
  import Spin from './Spin.svelte';
  import type { Aside } from '../lib/assist';
  import { BOOK, MOST, addTaken, applyChanges, bookPack, countsOf, exceptionsOf, gather, readChanges, removeTaken, takenIn, type Change, type Gathered } from '../lib/rulebook';
  import { pickPage, rulesOf, type Rule } from '../lib/screenpages';
  import { undo } from '../lib/undo.svelte';
  import { newPageName, readPage, saveVersion, writePage, type Page } from '../lib/wiki';

  let { root, pages, wikiUnread, picked, aside, me, onClose }: {
    root: FileSystemDirectoryHandle; pages: Page[] | null; wikiUnread: boolean; picked: string[]; aside: Aside[]; me: string; onClose: () => void;
  } = $props();

  const book = $derived(pages?.find((p) => p.title.trim().toLowerCase() === BOOK.toLowerCase()) ?? null);
  const rules = $derived(book ? rulesOf(book).rules : []);
  let found = $state.raw<Gathered | null>(null);
  let taken = $state.raw<Set<string> | null>(null);
  let unread = $state(false);
  let copied = $state<'' | 'copied' | 'failed'>('');
  let answer = $state('');
  let ticked = $state.raw<Set<number>>(new Set());
  let edits = $state.raw<Map<number, Pick<Change, 'rule' | 'not'>>>(new Map()); // the rules reworded, by place in the list (WL-9)
  let busy = $state(false);
  let failed = $state(false);

  $effect(() => {
    if (!pages) return;
    const path = book?.path ?? '';
    void Promise.all([gather(root, path), takenIn(root)]).then(([g, t]) => ((found = g), (taken = t)), () => (unread = true));
  });

  const fresh = $derived(found && taken ? found.ended.filter((e) => !taken!.has(e.id)) : null);
  const many = (n: number, one: string, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;
  const answers = $derived(fresh?.filter((e) => e.how === 'applies' || e.how === 'aside').length ?? 0); // lessons judged, with why (WL-7)
  const said = $derived([...(fresh && fresh.length > answers ? [many(fresh.length - answers, 'comment has', 'comments have') + ' ended'] : []), ...(answers ? [many(answers, 'lesson was', 'lessons were') + ' judged, with why,'] : [])].join(' and '));
  const sending = $derived(fresh?.slice(0, MOST) ?? []);
  const counts = $derived(found ? countsOf(rules, found.counts) : new Map());
  // svelte-ignore state_referenced_locally
  let last = $state.raw(copiedAt.get(root.name) ?? null); // a window's folder never changes

  async function copy() {
    if (!fresh?.length) return;
    try {
      await navigator.clipboard.writeText(bookPack({ rules, counts, aside, ended: sending }));
      last = { ids: sending.map((e) => e.id), rules };
      copiedAt.set(root.name, last);
      copied = 'copied';
      restart();
    } catch {
      copied = 'failed';
    }
  }

  // Read against the rules and the comments as they were copied: an answer names them by those. A rule edited since is
  // still read, and its change is added as a new rule on Save.
  const read = $derived(last ? readChanges(answer, last.rules, last.ids.length) : { changes: [], unread: 0 });
  const changes = $derived(read.changes.map((c, i) => ({ ...c, ...edits.get(i) })));
  const chosen = $derived(changes.filter((_, i) => ticked.has(i)));
  const restart = () => ((ticked = new Set()), (edits = new Map()));
  const tick = (i: number, on: boolean) => (ticked = new Set([...ticked].filter((n) => n !== i).concat(on ? [i] : [])));
  // A rule reworded, or its "Not when" changed, ticks itself (Kiva's pick); back to the assistant's words, it is no edit.
  function edit(i: number, words: Pick<Change, 'rule' | 'not'>) {
    const c = read.changes[i];
    const next = new Map(edits);
    if (words.rule === c.rule && words.not === c.not) next.delete(i);
    else next.set(i, words);
    edits = next;
    tick(i, true);
  }
  const putBack = (i: number) => (edits = new Map([...edits].filter(([n]) => n !== i)));
  const excepts = $derived(exceptionsOf(last?.rules ?? []));
  const byId = $derived(new Map(found?.ended.map((e) => [e.id, e])));
  const behind = (from: number[]) => from.flatMap((n) => byId.get(last?.ids[n - 1] ?? '') ?? []);

  async function save() {
    if (!last || !chosen.length || busy) return;
    const { ids } = last;
    const saving = chosen;
    busy = true;
    failed = false;
    try {
      const path = book?.path ?? newPageName(BOOK, (pages ?? []).map((p) => p.path));
      const was = await readPage(root, path);
      if (book && was === null) throw new Error('unread'); // never write the ticked changes over a page that couldn't be read
      if (was !== null) await saveVersion(root, path, was, me); // the page as it was, kept in its versions
      await writePage(root, path, applyChanges(was, saving, counts));
      // The page is saved: nothing after this may fail the save, or a second Save would add the rules twice.
      copiedAt.delete(root.name);
      last = null;
      const name = await addTaken(root, ids, me).catch(() => '');
      if (!picked.includes(path)) await pickPage(root, path, true, me).catch(() => {}); // screening reads it from now on
      const n = saving.length;
      undo.offer({
        what: `${many(n, 'change')} saved to the wiki page “${BOOK}”.`,
        back: async () => {
          await writePage(root, path, was ?? `# ${BOOK}\n`);
          if (name) await removeTaken(root, name);
        },
      });
      onClose();
    } catch {
      failed = true;
    }
    busy = false;
  }
</script>

<div class="body" data-rulebook>
  <h3>1. Copy</h3>
  {#if unread || wikiUnread}
    <Notice small>The wiki or the scripts couldn't all be read. Check the folder is still open, then open this window again.</Notice>
  {:else if !fresh}
    <p class="quiet"><Spin />Reading every script's comments…</p>
  {:else}
    <p class="quiet" role="status">
      {#if fresh.length}{said} since the last update, in {many(found!.scripts, 'script')}.{#if fresh.length > MOST}{' '}The oldest {MOST} are copied now, the rest next time.{/if}
      {:else}No comments have ended since the last update.{/if}
    </p>
    <ul class="quiet">
      <li>{book ? `The rulebook as it stands: ${many(rules.length, 'rule')}, with how often each was raised and set aside` : `No rulebook yet: saving makes the wiki page “${BOOK}”`}</li>
      <li>The comments: the row's words, the comment, how it ended and any replies</li>
      {#if answers}<li>The lessons and notes said to apply or not, and why</li>{/if}
      {#if aside.length}<li>The assistant's notes set aside with “Doesn't apply”</li>{/if}
    </ul>
    <p class="quiet">Left out: who commented or decided, and files.</p>
  {/if}
  <Notice small --notice-margin="0">Only paste this into an assistant your workplace has approved for this material.</Notice>
  <div class="actions">
    {#if copied === 'failed'}<span class="quiet" role="status">Couldn't copy. Try again.</span>{/if}
    <button class="primary" disabled={!fresh?.length} onclick={copy}>{copied === 'copied' ? 'Copied' : 'Copy for an assistant'}</button>
  </div>

  <h3>2. Paste the changes back</h3>
  <textarea rows="5" bind:value={answer} oninput={restart} aria-label="The assistant's changes" placeholder="NEW | rule | not when or - | C1 C4" spellcheck="false" disabled={!last}></textarea>
  {#if !last}
    <p class="quiet help">Copy first: the answer names the comments as they were copied.</p>
  {:else if answer.trim()}
    {#if read.changes.length}
      <p class="quiet">Tick the ones that are right: only those are saved. Double-click a rule to reword it.</p>
      <ul class="changes" aria-label="Changes the assistant suggests" {@attach glide}>
        {#each changes as c, i (i)}
          <BookChange change={c} first={read.changes[i]} edited={edits.has(i)} ticked={ticked.has(i)} {excepts} comments={behind(c.from)}
            onTick={(on) => tick(i, on)} onEdit={(words) => edit(i, words)} onPutBack={() => putBack(i)} />
        {/each}
      </ul>
    {/if}
    <p class="quiet" role="status">{many(read.changes.length, 'change')} read.{#if read.unread}{' '}{many(read.unread, "line couldn't", "lines couldn't")} be read.{/if}</p>
  {:else}
    <p class="quiet help">Read as plain words. Ticked changes go to the wiki page “{BOOK}”; nothing changes a script.</p>
  {/if}
  {#if failed}<Notice small --notice-margin="0">The changes couldn't be saved. Check the folder is still open, then try again.</Notice>{/if}
  <div class="actions">
    <button class="link" onclick={onClose} disabled={busy}>Close</button>
    <button class="primary" disabled={!chosen.length || busy} class:busy onclick={save}>{#if busy}<Spin />Saving…{:else}Save {many(chosen.length, 'change')}{/if}</button>
  </div>
</div>

<style>
  .body { display: flex; flex-direction: column; gap: 8px; padding: 12px 20px 20px; }
  h3 { margin: 8px 0 0; font-size: var(--text-m); }
  .quiet { margin: 0; font-size: var(--text-m); color: var(--muted); }
  ul { margin: 0; padding-left: 18px; }
  textarea { font: inherit; font-size: var(--text-m); padding: 9px 11px; border: 1px solid var(--line-strong); border-radius: var(--radius-l); resize: vertical; }
  .changes { list-style: none; padding: 0; max-height: 280px; overflow-y: auto; overscroll-behavior: contain; }
  .actions { display: flex; justify-content: flex-end; align-items: center; gap: 8px; }
</style>
