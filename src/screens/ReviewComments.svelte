<script lang="ts" module>
  import { tourStep } from '../lib/tour';

  // This part's own cards in the guided tour (TR-1, lib/tour.md): the tour is made of what the screens declare.
  tourStep('review', 50, { target: 'review-cards', title: 'Comments and suggestions', text: 'Reply, resolve, accept a suggestion, or put a comment On hold. Sort them by line, time or type.' });
</script>

<script lang="ts">
  import Icon from './Icon.svelte';
  import SetAside from './SetAside.svelte';
  import IcChevronDown from '@lucide/svelte/icons/chevron-down';
  import IcChevronRight from '@lucide/svelte/icons/chevron-right';
  import Notice from './Notice.svelte';
  import { keys } from '../lib/keys';
  import { glide } from '../lib/glide';
  import { onDestroy, tick } from 'svelte';
  import { Linger } from '../lib/linger.svelte';
  import { stepComment } from '../lib/shortcuts.svelte';
  import { flash } from '../lib/quotehit';
  import { reveal } from '../lib/reveal';
  import { typesText } from '../lib/selecting';
  import { leave, opening, wrote, type Draft, type Target } from '../lib/drafts';
  import { grow, slideAway } from '../lib/slide';
  import { fieldText, isOpen, quoteGone, threads, type Field, type Note, type Thread } from '../lib/comments';
  import { heading, newestResolved, sortThreads, toSort, PLAY_SORT_KEY, SORT_KEY } from '../lib/commentsort';
  import { recall } from '../lib/remember';
  import { cardWindow, cardsAre } from '../lib/cardwindow.svelte';
  import type { Row } from '../lib/script';
  import AttachBox from './AttachBox.svelte';
  import CommentCard from './CommentCard.svelte';
  import { linkFor, peekAt } from '../lib/replyquote';
  import { plain } from '../lib/format';
  import { endLessons, lessonKit, readLessons } from '../lib/lessons.svelte';
  import SortSwitch from './SortSwitch.svelte';
  import SuggestPast from './SuggestPast.svelte';
  import UndoWarn from './UndoWarn.svelte';
  import { undoes } from '../lib/undoes';
  import type { Version } from '../lib/history';
  import Loading from './Loading.svelte';
  import Spin from './Spin.svelte';
  import MarkdownBox from './MarkdownBox.svelte';
  import type { EditorView } from '@codemirror/view';

  // Review's comments, beside the script (mock-up 4): the new comment box, then the open cards, On hold and Resolved.
  // Review opens the box with `start` (a row's Comment, or words selected in the script).
  let {
    dir,
    root,
    title,
    notes,
    notesRead = true,
    ends,
    me,
    rows,
    numbers,
    active = $bindable(),
    drafts = $bindable([]),
    openDraft = $bindable(''),
    lit = [],
    playing,
    onAdd,
    onApply,
    onShow,
    past,
  }: {
    dir: FileSystemDirectoryHandle; // files on comments (RV-11) are read from it
    root: FileSystemDirectoryHandle; // the picked folder: lessons go in its wiki (WL-1)
    title: string; // the script's title, for a lesson
    notes: Note[];
    notesRead?: boolean; // false while the comments are still being read (AP-75)
    ends: string[]; // sends for review and official versions: holds before one are over (RV-19)
    me: string; // Edit and Delete show on what this person wrote (RV-7)
    rows: Row[]; // the script's rows, for sorting by Line and spotting quotes that are gone
    numbers: Map<string, number>; // each row's number
    active: string; // the card picked: its quote is marked brighter in the script
    drafts?: Draft[]; // comments started and not sent (RV-32): Review marks their words and keeps them
    openDraft?: string; // the draft whose box is open ('' for none)
    lit?: string[]; // the cards whose words were clicked (RV-29), lit with `active`
    playing: string; // the row being played ('' when not playing): its cards are lit and the list follows it
    onAdd: (note: Omit<Note, 'v' | 'id' | 'when' | 'who'>, files?: File[]) => Promise<boolean>;
    onApply: (row: string, field: Field, from: string, to: string) => boolean;
    onShow: (row: string) => void; // a card clicked: the script goes to its row
    past: () => Promise<Version[]>; // this line's versions, for a suggestion's earlier wordings (CM-8)
  } = $props();

  // Save as a lesson (WL-1): which comments are saved is read when Review opens.
  // Words pasted from the script into a comment or reply become a link to their row (RL-1; several lines, a quote, CM-7).
  const quoteIn = (text: string) => linkFor(text, rows, plain);
  // A pasted row link's hover card (RL-1).
  const peek = (row: string) => peekAt(rows, row, plain);
  $effect(() => void readLessons(root));
  // A lesson saved while its comment was open fills in how it ended (CM-6).
  $effect(() => endLessons(root, all));

  const LABELS: Record<Field, string> = { dialogue: 'Dialogue', on_screen: 'On screen', files: 'Images & files' };

  const cur = $derived(drafts.find((d) => d.id === openDraft));
  let draftMissing = $state('');
  let showResolved = $state(false);
  let showHeld = $state(false);
  // The comment's live box (LM-3), or a suggestion's new words in a plain one.
  let live = $state<EditorView>();
  let area = $state<HTMLTextAreaElement>();
  const box = { focus: () => (cur?.suggesting ? area : live)?.focus() };
  let takeFocus = $state(true);
  void import('../lib/livemd'); // CodeMirror fetched ahead, so the first comment's box is there when words are picked
  let form = $state<HTMLFormElement>();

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
  const open = $derived(all.filter((t) => !t.deleted && isOpen(t)));
  let sort = $state(toSort(recall(SORT_KEY))); // RV-16: Line by default, or Time or Type
  // While playing (#210, board 85) the list has its own sort, Line unless changed while playing, and follows the row
  // being played; stopped, it goes back to the sort and the place it had.
  let playSort = $state(toSort(recall(PLAY_SORT_KEY)));
  const sorted = $derived(sortThreads(all, playing ? playSort : sort, rows));
  const shown = $derived(sorted.filter((t) => isOpen(t) || recent.includes(t.comment.id) || holding.has(t.comment.id)));
  const setAside = $derived(sorted.filter((t) => !t.resolved && !t.held && t.aside && !recent.includes(t.comment.id))); // #780, SetAside.md
  const held = $derived(sorted.filter((t) => !t.resolved && t.held && !holding.has(t.comment.id)));
  const resolved = $derived(newestResolved(all.filter((t) => t.resolved && !recent.includes(t.comment.id))));

  // Only the cards near the list's view are drawn (AR-1b, lib/cardwindow.md): code that looks for a card draws it first.
  const cards = cardWindow();
  $effect.pre(() => cardsAre(cards, [...shown, ...held, ...setAside, ...resolved].map((t) => t.comment.id)));
  async function cardOf(id: string): Promise<Element | null | undefined> {
    await cards.draw(id);
    return aside?.querySelector(`article[data-id="${id}"]`);
  }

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
  // Heard through lib/keys.ts: the blank box's keys, and Alt+N, Alt+P (lib/shortcuts).
  $effect(() => keys.on({ '*': (e) => (draftKeys(e), stepKeys(e)) }));
  async function stepKeys(e: KeyboardEvent) {
    const id = stepComment(e, sorted.filter((t) => !t.deleted && isOpen(t)).map((t) => t.comment.id), active);
    if (!id) return;
    active = id;
    await tick();
    (await cardOf(id))?.scrollIntoView({ block: 'nearest' });
    const row = open.find((t) => t.comment.id === id)?.comment.row;
    const el = document.querySelector(`[data-play="${row}"]`);
    if (el) void reveal(el, 'nearest', false); // a far row is a box until drawn (lib/rowwindow.md)
  }

  // A click on a comment's words in the script (RV-29): its card is brought into view and flashes.
  export async function show(id: string) {
    await tick();
    const card = await cardOf(id);
    card?.scrollIntoView({ block: 'nearest' });
    flash(card);
  }

  // A suggestion's cell as it reads (CM-8), and See it: the earlier suggestion's card, with Resolved opened.
  const cellOf = (d: Draft) => { const r = rows.find((r) => r.id === d.row); return r ? plain(fieldText(r, d.field)) : ''; };
  async function see(id: string) {
    showResolved = true;
    active = id;
    await show(id);
  }

  // The first card on the row being played, else on the next row with one, is brought to the top of the list.
  $effect(() => {
    const row = playing, list = shown;
    if (!row || !scroller) return;
    const at = numbers.get(row) ?? 0;
    const first = list.find((t) => t.comment.row === row) ?? list.find((t) => (numbers.get(t.comment.row ?? '') ?? 0) > at);
    if (!first) return;
    tick().then(() => {
      const card = scroller?.querySelector(`[data-card="${first.comment.id}"]`); // its slot: a far card is a box in it
      if (scroller && card) scroller.scrollTo({ top: card.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop - 8 });
    });
  });

  function where(t: Thread): string {
    const n = numbers.get(t.comment.row ?? '');
    return n ? `row ${n}${t.comment.on === 'timeline' ? ', on the timeline' : ''}` : 'a deleted row';
  }

  // A box on words or a row (RV-31, RV-32): a blank open box moves to them; a started one stays on its words, folded
  // to a line, and a fresh box opens. `selected`: the words are still selected, so the box waits without taking the
  // cursor (Ctrl+C copies them) and the first key typed goes into it.
  // `filled` (DR-2): the box opens with words and files already in it (a drawing made on a frame of the preview).
  export function start(t: Target, selected = false, filled?: { text: string; files: File[] }) {
    ({ list: drafts, open: openDraft } = opening(drafts, openDraft, t));
    if (filled) drafts = drafts.map((d) => (d.id === openDraft ? { ...d, ...filled } : d));
    draftMissing = '';
    takeFocus = !selected; // the comment's box may not be made yet (CodeMirror is fetched once): it takes it when made
    if (!selected) queueMicrotask(() => box.focus());
  }

  // Back to a folded draft (its Continue, or a click on its words in the script): the open one folds, or goes if blank.
  export function go(id: string) {
    if (id !== openDraft) (drafts = leave(drafts, openDraft)), (openDraft = id), (draftMissing = '');
    queueMicrotask(() => box.focus());
  }

  // A blank box is never saved: it goes on a click elsewhere, Esc, or a click in the script that selects nothing.
  export function dismiss() {
    if (cur && !wrote(cur)) close();
  }

  // Cancel or sent: this draft is over.
  function close() {
    drafts = drafts.filter((d) => d.id !== openDraft);
    openDraft = '';
  }

  // A click anywhere but the box, the drafts' lines or the script's cells (whose mouseup decides) puts a blank box away.
  function pressed(e: MouseEvent) {
    const at = e.target as Element | null;
    if (cur && !form?.contains(at) && !at?.closest?.('[data-field], .folded-draft')) dismiss();
  }
  // Esc puts a blank box away; a letter typed while the box waits goes into it.
  function draftKeys(e: KeyboardEvent) {
    if (!cur) return;
    if (e.key === 'Escape') return void dismiss();
    const on = document.activeElement;
    if (!typesText(e) || on?.closest('input, textarea, select, [contenteditable]')) return;
    if (cur.suggesting || live?.dom.isConnected) return void box.focus();
    // The comment's box is not made yet (CodeMirror is still being fetched): the letter waits in the draft, and the
    // box takes the cursor, after it, when made.
    e.preventDefault();
    cur.text += e.key;
    takeFocus = true;
  }

  // Suggesting starts from the selected words, ready to change. Picked files wait for the comment (a suggestion is
  // only words). What is typed is kept across the switch (UX-9): the comment in `said`, the new words in `changed`.
  function suggest(on: boolean) {
    const d = cur!;
    if (on === d.suggesting) return;
    if (on) (d.said = d.text), (d.text = d.changed || d.quote);
    else (d.changed = d.text), (d.text = d.said);
    d.suggesting = on;
    draftMissing = '';
    queueMicrotask(() => box.focus());
  }

  // #787 (the user's idea): an earlier wording picked under the warning turns the comment into a suggestion of those
  // words; what was typed as the comment becomes its reason. Comment takes it back to the comment, as typed.
  function pickWording(words: string) {
    const d = cur!;
    suggest(true);
    d.text = words;
    if (d.said.trim()) (d.why = d.said.trim()), (d.whyOpen = true);
  }

  // Sent: that draft goes (the box may have moved on while it was being written).
  function finish(id: string) {
    drafts = drafts.filter((d) => d.id !== id);
    if (openDraft === id) openDraft = '';
  }

  // While it is being written the button says "Adding…" and can't send it twice (AP-75: slow on a VPN).
  let adding = $state(false);
  async function send(e: SubmitEvent) {
    e.preventDefault();
    const d = cur;
    if (!d || adding) return;
    const { row, field, quote, on } = d;
    if (d.suggesting && d.text === quote) return void ((draftMissing = 'Change the text first.'), box.focus());
    if (!d.suggesting && !d.text.trim() && !d.files.length) return void ((draftMissing = 'Write a comment first.'), box.focus());
    const reason = d.why.trim();
    adding = true;
    try {
      const sent = d.suggesting
        ? await onAdd({ kind: 'suggestion', row, field, quote, replace: d.text, ...(reason ? { text: reason } : {}) })
        : await onAdd({ kind: 'comment', row, field, quote, ...(on ? { on } : {}), text: d.text.trim() }, d.files);
      if (sent) finish(d.id);
    } finally {
      adding = false;
    }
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

<svelte:document onmousedown={pressed} />
<aside aria-label="Comments" data-tour="review-cards" class:under={!beside} bind:this={aside}>
  <div class="top">
  {#if cur}
    <form class="card compose" bind:this={form} aria-label="New comment" novalidate onsubmit={send} in:grow>
      <div class="who">{cur.suggesting ? 'Suggest a change to' : 'Comment on'} row {numbers.get(cur.row)}{cur.quote ? ` · ${LABELS[cur.field]}` : cur.on === 'timeline' ? ', on the timeline' : ''}</div>
      {#if cur.quote && cur.field !== 'files'}
        <div class="switch" role="group" aria-label="Comment or suggest">
          <button type="button" aria-pressed={!cur.suggesting} onclick={() => suggest(false)}>Comment</button>
          <button type="button" aria-pressed={cur.suggesting} onclick={() => suggest(true)}>Suggest a change</button>
        </div>
      {/if}
      {#if cur.quote}<blockquote data-hide>{cur.quote}</blockquote>{/if}
      {#snippet typing()}
        {#if cur!.suggesting}
          <!-- The new words are the script's own, not a comment: a plain box (LM-3). -->
          <textarea {@attach glide} bind:this={area} bind:value={cur!.text} oninput={() => (draftMissing = '')} aria-label="Replace with" rows="3"></textarea>
          <!-- KP-62: a fresh one per draft, so Pick from before never offers another draft's wordings. -->
          {#key cur!.id}
            <SuggestPast list={all} cell={cellOf(cur!)} row={cur!.row} field={cur!.field} quote={cur!.quote} bind:text={cur!.text} {past} onSee={see} />
          {/key}
          <!-- #787: a change made for a comment says so too, unless CM-8's note above already does. -->
          {#if !undoes(all, cellOf(cur!), cur!.row, cur!.field, cur!.quote, cur!.text)}{@render warn(false)}{/if}
        {:else}
          <MarkdownBox bind:box={live} bind:value={cur!.text} oninput={() => (draftMissing = '')} label="Comment" lines={3} autofocus={takeFocus} onpaste={quoteIn} />
          {@render warn(true)}
        {/if}
        {#if draftMissing}<Notice small>{draftMissing}</Notice>{/if}
      {/snippet}
      {#snippet warn(words: boolean)}
        {#if cur!.quote && cur!.field !== 'files'}<UndoWarn list={all} {me} cell={cellOf(cur!)} row={cur!.row} field={cur!.field} quote={cur!.quote} {words} {past} onSee={see} onPick={pickWording} />{/if}
      {/snippet}
      {#snippet buttons()}
        <button class="primary small" class:busy={adding} type="submit" disabled={adding}>{#if adding}<Spin />Adding…{:else}{cur!.suggesting ? 'Add suggestion' : 'Add comment'}{/if}</button>
        <button class="link" type="button" onclick={close}>Cancel</button>
      {/snippet}
      {#if cur.suggesting}
        {@render typing()}
        {#if cur.whyOpen}
          <div class="why">Why (optional)<MarkdownBox bind:value={cur.why} label="Why (optional)" lines={2} autofocus /></div>
        {:else}
          <button class="link add-why" type="button" onclick={() => (cur!.whyOpen = true)}>+ Add a reason</button>
        {/if}
        <div class="actions">{@render buttons()}</div>
      {:else}
        <AttachBox {dir} bind:files={cur.files} actions={buttons}>{@render typing()}</AttachBox>
      {/if}
    </form>
  {/if}
  {#each drafts.filter((d) => d.id !== openDraft) as d (d.id)}
    <div class="folded-draft" role="group" aria-label="Your draft, row {numbers.get(d.row) ?? '?'}">
      <span class="what">Your draft · row {numbers.get(d.row) ?? '?'}{#if d.quote}{' · '}<b data-hide>“{d.quote}”</b>{/if}{#if (d.suggesting ? d.said : d.text).trim()}{' · '}<span data-hide>{(d.suggesting ? d.said : d.text).trim()}</span>{/if}</span>
      <button class="link" onclick={() => go(d.id)}>Continue</button>
    </div>
  {/each}

  <div class="open">
    <h2>Open · {#if notesRead}{open.length}{:else}<Spin after={500} />{/if}</h2>
    {#if all.length}
      {#if playing}<SortSwitch bind:sort={playSort} key={PLAY_SORT_KEY} />{:else}<SortSwitch bind:sort />{/if}
    {/if}
  </div>
  </div>

  <div {@attach glide} class="list" bind:this={scroller}>
  {#each shown as t, i (t.comment.id)}
    {@const kind = heading(shown, i, playing ? playSort : sort)}
    {#if kind}<h3 class="kind">{kind}</h3>{/if}
    <div class="slot" class:now={!!playing && t.comment.row === playing} data-card={t.comment.id} {@attach cards.near} out:slideAway>{@render card(t)}</div>
  {:else}
    {#if notesRead}<p class="quiet">No open comments.</p>{:else}<Loading text="Reading comments…" />{/if}
  {/each}

  {#if held.length}
    <button class="link" aria-expanded={showHeld} onclick={() => (showHeld = !showHeld)}>
      <Icon of={showHeld ? IcChevronDown : IcChevronRight} /> On hold · {held.length}
    </button>
    {#if showHeld}
      <div class="group" in:grow>
        <p class="quiet help">Back in the open list at the next Send for review or official version.</p>
        {#each held as t (t.comment.id)}<div class="slot" data-card={t.comment.id} {@attach cards.near} out:slideAway>{@render card(t)}</div>{/each}
      </div>
    {/if}
  {/if}

  <SetAside list={setAside}>{#snippet slot(t)}<div class="slot" data-card={t.comment.id} {@attach cards.near} out:slideAway>{@render card(t)}</div>{/snippet}</SetAside>

  {#if resolved.length}
    <button class="link" aria-expanded={showResolved} onclick={() => (showResolved = !showResolved)}>
      <Icon of={showResolved ? IcChevronDown : IcChevronRight} /> Resolved · {resolved.length}
    </button>
    {#if showResolved}
      <div class="group" in:grow><p class="quiet help">Newest resolved first.</p>{#each resolved as t (t.comment.id)}<div class="slot" data-card={t.comment.id} {@attach cards.near} out:slideAway>{@render card(t)}</div>{/each}</div>
    {/if}
  {/if}
  </div>
</aside>

{#snippet card(t: Thread)}
  {#if cards.isFar(t.comment.id)}<div class="far-card" style:height="{cards.heightOf(t.comment.id)}px"></div>{:else}
  <CommentCard {t} {dir} {me} quote={quoteIn} onRow={onShow} {peek} lesson={lessonKit(root, title, me, t, rows, numbers.get(t.comment.row ?? '') ?? 0)} where={where(t)} gone={quoteGone(t.comment, rows)} active={t.comment.id === active || (!t.resolved && !t.held && lit.includes(t.comment.id))} recent={recent.includes(t.comment.id) || holding.has(t.comment.id)}
    onActivate={(e) => activate(t, e)} {onAdd} {onApply} onDecided={(id) => (recent = [...recent, id])} onHeld={(id) => holding.add(id)} onGone={setGone} />
  {/if}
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
  h2 { margin: 0; font-size: var(--text-l); font-weight: 600; }
  .open { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 4px 8px; }
  .kind { margin: 4px 0 0; font-size: var(--text-s); font-weight: 600; color: var(--muted); }
  .card { display: flex; flex-direction: column; gap: 10px; padding: 16px; border: 1px solid var(--line); border-radius: var(--radius-xl); background: var(--white); }
  .compose { border-color: var(--accent); }
  .folded-draft { display: flex; align-items: center; gap: 6px; padding: 4px 4px 4px 10px; border: 1px dashed var(--line); border-radius: var(--radius-l); font-size: var(--text-m); }
  .folded-draft .what { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: var(--muted); }
  .folded-draft b { color: var(--ink); font-weight: 500; }
  .folded-draft .link { font-weight: 500; white-space: nowrap; }
  .who { display: flex; justify-content: space-between; gap: 8px; font-size: var(--text-m); color: var(--muted); }
  .switch { display: flex; gap: 2px; padding: 3px; border-radius: var(--radius-l); background: var(--tray); align-self: flex-start; }
  .switch button { min-height: 32px; padding: 0 12px; border: 0; border-radius: var(--radius-m); background: none; color: var(--muted); font-size: var(--text-m); }
  .switch button[aria-pressed='true'] { background: var(--white); color: var(--ink); box-shadow: var(--shadow-1); }
  blockquote { margin: 0; padding-left: 10px; border-left: 3px solid var(--comment-line); font-size: var(--text-l); color: var(--ink-2); }
  textarea { font: inherit; font-size: var(--text-l); padding: 8px 10px; border: 1px solid var(--line-strong); border-radius: var(--radius-l); resize: vertical; }
  .why { display: flex; flex-direction: column; gap: 4px; font-size: var(--text-s); color: var(--muted); }
  .add-why { align-self: flex-start; font-size: var(--text-m); }
  .actions { display: flex; flex-wrap: wrap; gap: 8px; }
  .small { min-height: 40px; padding: 0 16px; font-size: var(--text-l); }
  .quiet { margin: 0; font-size: var(--text-m); color: var(--muted); }
  .slot { display: flex; flex-direction: column; }
  /* Playing: the playing row's cards are lit as its row (under the script too, the list then scrolls on its own). */
  .slot.now { border-radius: var(--radius-xl); box-shadow: 0 0 0 3px var(--accent-line); }
  .group { display: flex; flex-direction: column; gap: inherit; }
</style>
