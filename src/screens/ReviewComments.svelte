<script lang="ts">
  import { onDestroy, tick } from 'svelte';
  import { Linger } from '../lib/linger.svelte';
  import { stepComment } from '../lib/shortcuts.svelte';
  import { flash } from '../lib/quotehit';
  import { typesText } from '../lib/selecting';
  import { grow, slideAway } from '../lib/slide';
  import { quoteGone, threads, type Field, type Note, type Thread } from '../lib/comments';
  import { heading, newestResolved, sortThreads, toSort, PLAY_SORT_KEY, SORT_KEY } from '../lib/commentsort';
  import { recall } from '../lib/remember';
  import type { Row } from '../lib/script';
  import AttachBox from './AttachBox.svelte';
  import CommentCard from './CommentCard.svelte';
  import SortSwitch from './SortSwitch.svelte';

  // Review's comments, beside the script (mock-up 4): the new comment box, then the open cards, On hold and Resolved.
  // Review opens the box with `start` (a row's Comment, or words selected in the script).
  let {
    dir,
    notes,
    ends,
    me,
    rows,
    numbers,
    active = $bindable(),
    lit = [],
    playing,
    onAdd,
    onApply,
    onShow,
  }: {
    dir: FileSystemDirectoryHandle; // files on comments (RV-11) are read from it
    notes: Note[];
    ends: string[]; // sends for review and official versions: holds before one are over (RV-19)
    me: string; // Edit and Delete show on what this person wrote (RV-7)
    rows: Row[]; // the script's rows, for sorting by Line and spotting quotes that are gone
    numbers: Map<string, number>; // each row's number
    active: string; // the card picked: its quote is marked brighter in the script
    lit?: string[]; // the cards whose words were clicked (RV-29), lit with `active`
    playing: string; // the row being played ('' when not playing): its cards are lit and the list follows it
    onAdd: (note: Omit<Note, 'v' | 'id' | 'when' | 'who'>, files?: File[]) => Promise<boolean>;
    onApply: (row: string, field: Field, from: string, to: string) => boolean;
    onShow: (row: string) => void; // a card clicked: the script goes to its row
  } = $props();

  const LABELS: Record<Field, string> = { dialogue: 'Dialogue', on_screen: 'On screen', files: 'Images & files' };

  let target = $state<{ row: string; field: Field; quote: string; on?: 'timeline' } | null>(null);
  let draft = $state('');
  let draftFiles = $state<File[]>([]);
  let draftMissing = $state('');
  let suggesting = $state(false);
  // A suggestion's reason (#242, board 84): optional, behind "+ Add a reason", saved as the suggestion's `text`.
  let why = $state('');
  let whyOpen = $state(false);
  let whyBox = $state<HTMLTextAreaElement>();
  // What is typed is kept (UX-9): the comment while you try Suggest a change and back, and the changed words while
  // you go back to Comment. Selecting other words keeps an unsent comment; only Cancel or sending clears it.
  let said = '';
  let changed = '';
  let showResolved = $state(false);
  let showHeld = $state(false);
  let box = $state<HTMLTextAreaElement>();
  let form = $state<HTMLFormElement>();
  let marked = $state<Range | null>(null); // the selected words the box was opened on (RV-31)

  let recent = $state<string[]>([]); // decided here just now: kept in place, with Undo (mock-up 4)
  let gone = $state<string[]>([]); // deleted here just now: kept in place as "… deleted. Undo" (RV-7, mock-up 24)
  // Put on hold here (RV-19): in place with Undo for 5 seconds, then into On hold, sliding away.
  const holding = new Linger();
  onDestroy(() => holding.clear());

  // Deleted ones are kept only while they are in `gone`.
  const all = $derived(
    threads(notes, true, ends)
      .filter((t) => !t.deleted || gone.includes(t.comment.id))
      .map((t) => ({ ...t, replies: t.replies.filter((r) => !r.deleted || gone.includes(r.id)) })),
  );
  const open = $derived(all.filter((t) => !t.deleted && !t.resolved && !t.held));
  let sort = $state(toSort(recall(SORT_KEY))); // RV-16: Line by default, or Time or Type
  // While playing (#210, board 85) the list has its own sort, Line unless changed while playing, and follows the row
  // being played; stopped, it goes back to the sort and the place it had.
  let playSort = $state(toSort(recall(PLAY_SORT_KEY)));
  const sorted = $derived(sortThreads(all, playing ? playSort : sort, rows));
  const shown = $derived(sorted.filter((t) => (!t.resolved && !t.held) || recent.includes(t.comment.id) || holding.has(t.comment.id)));
  const held = $derived(sorted.filter((t) => !t.resolved && t.held && !holding.has(t.comment.id)));
  const resolved = $derived(newestResolved(all.filter((t) => t.resolved && !recent.includes(t.comment.id))));

  // The comments scroll on their own (RV-30): the new comment box and "Open · n" stay at the top of the column and
  // the cards scroll under them. Under the script (a narrow window, or Planning open) the column also leaves room for
  // the timeline's drawer, which can cover its bottom there.
  let aside = $state<HTMLElement>();
  let scroller = $state<HTMLElement>();
  let beside = $state(false);
  $effect(() => {
    const row = aside?.parentElement;
    if (!aside || !row) return;
    const look = () => (beside = aside!.getBoundingClientRect().left - row.getBoundingClientRect().left > 100);
    const seen = new ResizeObserver(look);
    seen.observe(row);
    look();
    return () => seen.disconnect();
  });

  // Next and previous comment (AP-44): pick it as a click would, and bring its card and its row into view.
  async function stepKeys(e: KeyboardEvent) {
    const id = stepComment(e, sorted.filter((t) => !t.deleted && !t.resolved && !t.held).map((t) => t.comment.id), active);
    if (!id) return;
    active = id;
    await tick();
    aside?.querySelector(`[data-id="${id}"]`)?.scrollIntoView({ block: 'nearest' });
    const row = open.find((t) => t.comment.id === id)?.comment.row;
    document.querySelector(`[data-play="${row}"]`)?.scrollIntoView({ block: 'nearest' });
  }

  // A click on a comment's words in the script (RV-29): its card is brought into view and flashes.
  export async function show(id: string) {
    await tick();
    const card = aside?.querySelector(`[data-id="${id}"]`);
    card?.scrollIntoView({ block: 'nearest' });
    flash(card);
  }

  // The first card on the row being played, else on the next row with one, is brought to the top of the list.
  $effect(() => {
    const row = playing, list = shown;
    if (!row || !scroller) return;
    const at = numbers.get(row) ?? 0;
    const first = list.find((t) => t.comment.row === row) ?? list.find((t) => (numbers.get(t.comment.row ?? '') ?? 0) > at);
    if (!first) return;
    tick().then(() => {
      const card = scroller?.querySelector(`[data-id="${first.comment.id}"]`);
      if (scroller && card) scroller.scrollTo({ top: card.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop - 8 });
    });
  });

  function where(t: Thread): string {
    const n = numbers.get(t.comment.row ?? '');
    return n ? `row ${n}${t.comment.on === 'timeline' ? ', on the timeline' : ''}` : 'a deleted row';
  }

  // `words` (RV-31): the selected words the box was opened on. The box then waits without taking the cursor, so the
  // words stay selected (Ctrl+C copies them) and the first key typed goes into it; they are marked meanwhile.
  export function start(t: { row: string; field: Field; quote: string; on?: 'timeline' }, words?: Range) {
    if (!target) clear();
    if (suggesting) draft = said; // the new words' suggestion starts from them again
    target = t;
    marked = words ?? null;
    changed = '';
    draftMissing = '';
    suggesting = false;
    if (!words) queueMicrotask(() => box?.focus());
  }

  // Nothing written yet (RV-31): no comment, no changed words, no reason, no files. A box left like that is never
  // saved; it closes on a click elsewhere, Esc, or a click in the script that selects nothing (`dismiss`).
  function blank() {
    const wrote = suggesting ? draft !== target?.quote || !!said.trim() : !!draft.trim() || (!!changed && changed !== target?.quote);
    return !wrote && !why.trim() && !draftFiles.length;
  }
  export function dismiss() {
    if (target && blank()) close();
  }

  function clear() {
    draft = said = changed = why = '';
    whyOpen = false;
    draftFiles = [];
  }

  function close() {
    target = null;
    marked = null;
    clear();
  }

  $effect(() => {
    if (!marked) return;
    CSS.highlights.set('comment-draft', new Highlight(marked));
    return () => CSS.highlights.delete('comment-draft');
  });

  // A click anywhere but the box or the script's cells (whose mouseup decides) puts a blank box away.
  function pressed(e: MouseEvent) {
    const at = e.target as Element | null;
    if (target && !form?.contains(at) && !at?.closest?.('[data-field]')) dismiss();
  }
  // Esc puts a blank box away; a letter typed while the box waits goes into it.
  function keys(e: KeyboardEvent) {
    if (!target) return;
    if (e.key === 'Escape') return dismiss();
    const on = document.activeElement;
    if (typesText(e) && !on?.closest('input, textarea, select, [contenteditable]')) box?.focus();
  }

  // Suggesting starts from the selected words, ready to change. Picked files wait for the comment (a suggestion is
  // only words).
  function suggest(on: boolean) {
    if (on === suggesting) return;
    if (on) (said = draft), (draft = changed || target!.quote);
    else (changed = draft), (draft = said);
    suggesting = on;
    draftMissing = '';
    queueMicrotask(() => box?.focus());
  }

  async function send(e: SubmitEvent) {
    e.preventDefault();
    if (!target) return;
    const { row, field, quote, on } = target;
    if (suggesting) {
      if (draft === quote) return void ((draftMissing = 'Change the text first.'), box?.focus());
      const reason = why.trim();
      if (await onAdd({ kind: 'suggestion', row, field, quote, replace: draft, ...(reason ? { text: reason } : {}) })) close();
      return;
    }
    if (!draft.trim() && !draftFiles.length) return void ((draftMissing = 'Write a comment first.'), box?.focus());
    if (await onAdd({ kind: 'comment', row, field, quote, ...(on ? { on } : {}), text: draft.trim() }, draftFiles)) close();
  }

  // A click on a card picks it and takes the script to its words, as in Write (Kiva, 2026-12-02); a click on one of its
  // buttons or boxes only picks it, so replying under the script doesn't move the page away.
  function activate(t: Thread, e: MouseEvent) {
    active = t.comment.id;
    if (t.comment.row && !(e.target as HTMLElement).closest('button, a, input, textarea, select, label')) onShow(t.comment.row);
  }

  // Deleted ones stay in place as "… deleted. Undo" while their id is in `gone` (RV-7).
  const setGone = (id: string, deleted: boolean) => (gone = deleted ? [...gone, id] : gone.filter((g) => g !== id));
</script>

<svelte:window onkeydown={(e) => (keys(e), stepKeys(e))} />
<svelte:document onmousedown={pressed} />
<aside aria-label="Comments" data-tour="review-cards" class:under={!beside} bind:this={aside}>
  <div class="top">
  {#if target}
    <form class="card compose" bind:this={form} aria-label="New comment" novalidate onsubmit={send} in:grow>
      <div class="who">{suggesting ? 'Suggest a change to' : 'Comment on'} row {numbers.get(target.row)}{target.quote ? ` · ${LABELS[target.field]}` : target.on === 'timeline' ? ', on the timeline' : ''}</div>
      {#if target.quote && target.field !== 'files'}
        <div class="switch" role="group" aria-label="Comment or suggest">
          <button type="button" aria-pressed={!suggesting} onclick={() => suggest(false)}>Comment</button>
          <button type="button" aria-pressed={suggesting} onclick={() => suggest(true)}>Suggest a change</button>
        </div>
      {/if}
      {#if target.quote}<blockquote data-hide>{target.quote}</blockquote>{/if}
      {#snippet typing()}
        <textarea bind:this={box} bind:value={draft} oninput={() => (draftMissing = '')} aria-label={suggesting ? 'Replace with' : 'Comment'} rows="3"></textarea>
        {#if draftMissing}<p class="missing" role="alert">{draftMissing}</p>{/if}
      {/snippet}
      {#snippet buttons()}
        <button class="primary small" type="submit">{suggesting ? 'Add suggestion' : 'Add comment'}</button>
        <button class="link" type="button" onclick={close}>Cancel</button>
      {/snippet}
      {#if suggesting}
        {@render typing()}
        {#if whyOpen}
          <label class="why">Why (optional)<textarea bind:this={whyBox} bind:value={why} rows="2"></textarea></label>
        {:else}
          <button class="link add-why" type="button" onclick={() => ((whyOpen = true), queueMicrotask(() => whyBox?.focus()))}>+ Add a reason</button>
        {/if}
        <div class="actions">{@render buttons()}</div>
      {:else}
        <AttachBox {dir} bind:files={draftFiles} actions={buttons}>{@render typing()}</AttachBox>
      {/if}
    </form>
  {/if}

  <div class="open">
    <h2>Open · {open.length}</h2>
    {#if all.length}
      {#if playing}<SortSwitch bind:sort={playSort} key={PLAY_SORT_KEY} />{:else}<SortSwitch bind:sort />{/if}
    {/if}
  </div>
  </div>

  <div class="list" bind:this={scroller}>
  {#each shown as t, i (t.comment.id)}
    {@const kind = heading(shown, i, playing ? playSort : sort)}
    {#if kind}<h3 class="kind">{kind}</h3>{/if}
    <div class="slot" class:now={!!playing && t.comment.row === playing} out:slideAway>{@render card(t)}</div>
  {:else}
    <p class="quiet">No open comments.</p>
  {/each}

  {#if held.length}
    <button class="link" aria-expanded={showHeld} onclick={() => (showHeld = !showHeld)}>
      {showHeld ? '▾' : '▸'} On hold · {held.length}
    </button>
    {#if showHeld}
      <div class="group" in:grow>
        <p class="quiet help">Back in the open list at the next Send for review or official version.</p>
        {#each held as t (t.comment.id)}<div class="slot" out:slideAway>{@render card(t)}</div>{/each}
      </div>
    {/if}
  {/if}

  {#if resolved.length}
    <button class="link" aria-expanded={showResolved} onclick={() => (showResolved = !showResolved)}>
      {showResolved ? '▾' : '▸'} Resolved · {resolved.length}
    </button>
    {#if showResolved}
      <div class="group" in:grow><p class="quiet help">Newest resolved first.</p>{#each resolved as t (t.comment.id)}<div class="slot" out:slideAway>{@render card(t)}</div>{/each}</div>
    {/if}
  {/if}
  </div>
</aside>

{#snippet card(t: Thread)}
  <CommentCard {t} {dir} {me} where={where(t)} gone={quoteGone(t.comment, rows)} active={t.comment.id === active || (!t.resolved && !t.held && lit.includes(t.comment.id))} recent={recent.includes(t.comment.id) || holding.has(t.comment.id)}
    onActivate={(e) => activate(t, e)} {onAdd} {onApply} onDecided={(id) => (recent = [...recent, id])} onHeld={(id) => holding.add(id)} onGone={setGone} />
{/snippet}

<style>
  /* Its own scroll: the column fills the window under the top bar; only the cards scroll. The list's padding keeps
     the lit cards' rings from being cut at its edges. */
  aside { flex: 1 1 300px; display: flex; flex-direction: column; gap: 12px; position: sticky; top: calc(var(--bar-h, 0px) + 16px);
    max-height: calc(100vh - var(--bar-h, 0px) - 32px); }
  aside.under { max-height: calc(100vh - var(--bar-h, 0px) - var(--drawer, 0px) - 32px); }
  .top, .list { display: flex; flex-direction: column; gap: 12px; }
  .top { flex: none; padding-bottom: 12px; border-bottom: 1px solid var(--line); }
  .list { flex: 1 1 auto; min-height: 0; overflow-y: auto; overscroll-behavior: contain; margin: -12px -4px 0; padding: 12px 4px 4px; }
  h2 { margin: 0; font-size: 14px; font-weight: 600; }
  .open { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 4px 8px; }
  .kind { margin: 4px 0 0; font-size: 12px; font-weight: 600; color: var(--muted); }
  .card { display: flex; flex-direction: column; gap: 10px; padding: 16px; border: 1px solid var(--line); border-radius: 10px; background: #fff; }
  .compose { border-color: var(--accent); }
  .who { display: flex; justify-content: space-between; gap: 8px; font-size: 13px; color: var(--muted); }
  .switch { display: flex; gap: 2px; padding: 3px; border-radius: 8px; background: #f2f2f2; align-self: flex-start; }
  .switch button { min-height: 32px; padding: 0 12px; border: 0; border-radius: 6px; background: none; color: var(--muted); font-size: 13px; }
  .switch button[aria-pressed='true'] { background: #fff; color: var(--ink); box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08); }
  blockquote { margin: 0; padding-left: 10px; border-left: 3px solid #e0b100; font-size: 14px; color: #3d3d3d; }
  textarea { font: inherit; font-size: 14px; padding: 8px 10px; border: 1px solid var(--line-strong); border-radius: 8px; resize: vertical; }
  .why { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: var(--muted); }
  .add-why { align-self: flex-start; font-size: 13px; }
  .actions { display: flex; flex-wrap: wrap; gap: 8px; }
  .small { min-height: 40px; padding: 0 16px; font-size: 14px; }
  .missing { margin: 0; font-size: 13px; color: var(--danger); }
  .quiet { margin: 0; font-size: 13px; color: var(--muted); }
  .slot { display: flex; flex-direction: column; }
  /* Playing: the playing row's cards are lit as its row (under the script too, the list then scrolls on its own). */
  .slot.now { border-radius: 10px; box-shadow: 0 0 0 3px #c9d7f2; }
  .group { display: flex; flex-direction: column; gap: inherit; }
</style>
