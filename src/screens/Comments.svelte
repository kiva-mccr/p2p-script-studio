<script lang="ts">
  import Icon from './Icon.svelte';
  import SetAside from './SetAside.svelte';
  import PastLessonsList from './PastLessons.svelte';
  import { PastLessons, screened } from '../lib/pastlessons.svelte';
  import IcChevronDown from '@lucide/svelte/icons/chevron-down';
  import IcChevronRight from '@lucide/svelte/icons/chevron-right';
  import { opens } from '../lib/opening.svelte';
  import { onDestroy, tick, untrack } from 'svelte';
  import { Linger } from '../lib/linger.svelte';
  import { stepComment } from '../lib/shortcuts.svelte';
  import { keys } from '../lib/keys';
  import { flash } from '../lib/quotehit';
  import { grow, slideAway } from '../lib/slide';
  import { changed } from '../lib/autoresolve';
  import { plain } from '../lib/format';
  import { typing } from '../lib/typingcell.svelte';
  import { fieldText, isOpen, quoteGone, threads, type Attachment, type Field, type Note, type Thread } from '../lib/comments';
  import type { Version } from '../lib/history';
  import type { Row, Script } from '../lib/script';
  import { ago } from '../lib/when';
  import CommentCard from './CommentCard.svelte';
  import { linkFor, peekAt } from '../lib/replyquote';
  import { threadOf, type Judged } from '../lib/notelearn';
  import { endLessons, lessonKit, readLessons } from '../lib/lessons.svelte';
  import SortSwitch from './SortSwitch.svelte';
  import { heading, newestResolved, sortThreads, toSort, SORT_KEY } from '../lib/commentsort';
  import { recall } from '../lib/remember';
  import { cardWindow, cardsAre } from '../lib/cardwindow.svelte';
  import { readBackNotes, writeBackNote, type BackNote, type SentNote } from '../lib/backnotes';
  import { flipTick } from '../lib/planning';
  import NoteText from './NoteText.svelte';
  import Loading from './Loading.svelte';
  import { cheer, dealtWith, roundProgress } from '../lib/roundprogress';

  // Write's Comments tab (RV-13, board 37 idea A): the writer replies, resolves and accepts or rejects suggestions
  // beside the text. New comments are started in Review. A card takes you to its row (onShow).
  let {
    dir,
    root,
    title,
    script,
    notes,
    ready = true,
    ends,
    me,
    back,
    since = '',
    looks = 0,
    older = false,
    active = $bindable(),
    goTo = 0,
    lit = [],
    onAdd,
    onApply,
    onShow,
    onUse,
  }: {
    dir: FileSystemDirectoryHandle;
    root: FileSystemDirectoryHandle; // the picked folder: lessons go in its wiki (WL-1)
    title: string; // the script's title, for a lesson
    script: Script;
    notes: Note[];
    ready?: boolean; // false while the comments are still being read (AP-75)
    ends: string[]; // sends for review and official versions: holds before one are over (RV-19)
    me: string;
    back?: Version; // the send back (its notes at the top), while the script is a draft again
    since?: string; // when it was last sent for review: the round's comments are the ones made since (CM-1)
    looks?: number; // the Editor's rounds that looked inside the script: the notes' ticks are read again then
    older?: boolean; // an older save is shown: nothing is kept about its rows (WL-5)
    active: string; // the card being read; its quote is marked darker in Write
    goTo?: number; // bumped each time Write asks for `active` (a bubble or a quote), even the same one again (RV-17)
    lit?: string[]; // the cards whose quote was clicked in Write (RV-29), lit with `active`
    onAdd: (note: Omit<Note, 'v' | 'id' | 'when' | 'who'>, files?: File[]) => Promise<boolean>;
    onApply: (row: string, field: Field, from: string, to: string) => boolean;
    onShow: (row: string) => void;
    onUse: (row: string, item: Attachment, from: string) => Promise<boolean>; // "Use in script" (RV-12)
  } = $props();
  opens('panel: Comments', () => ready);

  const LABELS: Record<Field, string> = { dialogue: 'Dialogue', on_screen: 'On screen', files: 'Images & files' };
  // Decided, resolved or put on hold here: in place with Undo for 5 seconds, then into Resolved or On hold by itself
  // (RV-18, RV-19), sliding away (`slideAway`). Undo within that time leaves it open.
  const recent = new Linger();
  onDestroy(() => recent.clear());
  // Put on hold, it is no longer the one read: its words lose their mark until its card is clicked again (KP-123).
  const onHeld = (id: string) => (recent.add(id), id === active && (active = ''));
  let gone = $state<string[]>([]); // deleted here: kept as "… deleted. Undo"
  let showResolved = $state(false);
  let showHeld = $state(false);
  const all = $derived(
    threads(notes, true, ends)
      .filter((t) => !t.deleted || gone.includes(t.comment.id))
      .map((t) => ({ ...t, replies: t.replies.filter((r) => !r.deleted || gone.includes(r.id)) })),
  );
  const rows = $derived(script.blocks.filter((b): b is Row => b.type === 'row'));
  let sort = $state(toSort(recall(SORT_KEY))); // RV-16: Line by default, or Time or Type
  const sorted = $derived(sortThreads(all, sort, rows));
  const shown = $derived(sorted.filter((t) => isOpen(t) || recent.has(t.comment.id)));
  const aside = $derived(sorted.filter((t) => !t.resolved && !t.held && t.aside && !recent.has(t.comment.id))); // #780, SetAside.md
  const held = $derived(sorted.filter((t) => !t.resolved && t.held && !recent.has(t.comment.id)));
  const resolved = $derived(newestResolved(all.filter((t) => t.resolved && !recent.has(t.comment.id))));
  const numbers = $derived(new Map(rows.map((row, i) => [row.id, i + 1])));
  // CM-1 (issue #788, the user's pick A): how far through this review round, at the top.
  const round = $derived(roundProgress(all, since));

  // Only the cards near the panel's view are drawn (AR-1b, lib/cardwindow.md): code that looks for a card draws it first.
  const cards = cardWindow();
  $effect.pre(() => cardsAre(cards, [...shown, ...held, ...aside, ...resolved].map((t) => t.comment.id)));
  async function cardOf(id: string): Promise<HTMLElement | null | undefined> {
    await cards.draw(id);
    return list?.querySelector<HTMLElement>(`article[data-id="${id}"]`);
  }

  // "Use in script" (RV-12) on an open card's files, into its row; none for a deleted row.
  function use(c: Note) {
    const row = rows.find((r) => r.id === c.row);
    if (!row) return undefined;
    return { row: numbers.get(row.id)!, lines: row.files, add: (item: Attachment, from: string) => onUse(row.id, item, from) };
  }

  // Save as a lesson (WL-1): which comments are saved is read when the tab opens.
  // Words pasted from the script into a comment or reply become a link to their row (RL-1; several lines, a quote, CM-7).
  const quoteIn = (text: string) => linkFor(text, rows, plain);
  // A pasted row link's hover card (RL-1).
  const peek = (row: string) => peekAt(rows, row, plain);
  $effect(() => void readLessons(root));
  // Its words typed over in the cell still being typed in (CM-2, the user's pick B): the card stays, faded, showing
  // the old and new words it will be resolved with when the cell is left.
  function leaving(t: Thread): [string, string] | null {
    const c = t.comment;
    const cell = typing.cell;
    if (!cell || t.resolved || !c.quote || !typing.is(c.row, c.field) || !quoteGone(c, rows)) return null;
    const was = plain(cell.was);
    const row = rows.find((r) => r.id === c.row);
    return row && was.includes(c.quote) ? changed(was, plain(fieldText(row, cell.field)), c.quote) : null;
  }
  // The pre-screen (WL-2a): rows whose words match a past lesson or an accepted suggestion, folded under the comments.
  const past = new PastLessons(() => ({ root, dir }), () => ({ title, rows, threads: all, numbers, older }));
  $effect(() => (void looks, void screened.n, past.read()));
  $effect(() => past.look());
  $effect(() => past.learn(me));
  const noteThread = (f: Judged) => threadOf(f, rows.find((r) => r.id === f.row));
  // A lesson saved while its comment was open fills in how it ended (CM-6), or its note: only by what was decided
  // for everyone, since words may be missing only from the save or the branch shown (WL-5).
  $effect(() => endLessons(root, [...all, ...past.resolved.filter((f) => f.end).map(noteThread)]));
  const lesson = (t: Thread) => lessonKit(root, title, me, t, rows, numbers.get(t.comment.row ?? '') ?? 0);

  function where(c: Note) {
    const n = numbers.get(c.row ?? '');
    if (!n) return 'a deleted row';
    return c.quote ? `row ${n}, ${LABELS[c.field ?? 'dialogue']}` : c.on === 'timeline' ? `row ${n}, on the timeline` : `row ${n}`;
  }

  // Next and previous comment (AP-44), even while typing in Write: pick it as a click would (Write goes to its row).
  $effect(() => keys.on({ '*': stepKeys })); // Alt+N, Alt+P (lib/shortcuts), heard through lib/keys.ts
  async function stepKeys(e: KeyboardEvent) {
    const id = stepComment(e, sorted.filter((t) => !t.deleted && isOpen(t)).map((t) => t.comment.id), active);
    if (!id) return;
    active = id;
    const row = all.find((t) => t.comment.id === id)?.comment.row;
    if (row) onShow(row);
    await tick();
    (await cardOf(id))?.scrollIntoView({ block: 'nearest' });
  }

  // A bubble or a quote in Write picked a card: bring it into view in the panel, every time it is asked for, even
  // when it is already the one being read (RV-17), and flash it so the eye finds it (RV-20; filled yellow, RV-29).
  let list = $state<HTMLElement>();
  $effect(() => {
    void goTo;
    const id = untrack(() => active);
    tick().then(async () => {
      const card = await cardOf(id);
      if (!card) return;
      card.scrollIntoView({ block: 'nearest' });
      flash(card);
    });
  });

  // The send back's notes (#248): ticked here by the writer, each tick a new file in .studio/notes/ (lib/backnotes.ts),
  // read again when the Editor looks inside the script. The sender's own note goes by the send back's id.
  let ticked = $state(new Map<string, BackNote>());
  $effect(() => {
    void looks;
    if (back) readBackNotes(dir).then((read) => (ticked = read)).catch(() => {});
  });
  const shownText = (n: SentNote) => ticked.get(n.id)?.text ?? n.text;
  async function flip(n: SentNote, line: number) {
    const was = ticked;
    const text = flipTick(shownText(n), line);
    ticked = new Map(was).set(n.id, { v: 1, ...n, who: me, when: new Date().toISOString(), text });
    try {
      await writeBackNote(dir, { ...n, who: me, text });
    } catch {
      ticked = was; // the box goes back: the folder may be busy
    }
  }
</script>

{#snippet backed(n: SentNote, head: string)}
  <div class="back" role="note" aria-label="Note from {n.by}">
    <p><b data-hide>{n.by}</b>{head} · {ago(Date.parse(n.made))}</p>
    {#if shownText(n).trim()}<div class="message"><NoteText text={shownText(n)} onflip={(i) => flip(n, i)} /></div>{/if}
  </div>
{/snippet}
{#snippet far(id: string)}<div class="far-card" style:height="{cards.heightOf(id)}px"></div>{/snippet}
<div class="comments" bind:this={list}>
  {#if back}
    {@render backed({ id: back.id, by: back.who, made: back.when, text: back.message ?? '' }, ' sent it back')}
    {#each back.notes ?? [] as n (n.id)}{@render backed(n, "'s note")}{/each}
  {/if}
  {#if round}
    <!-- On hold stays counted, a yellow stretch after the green (the user's ask, 2026-12-22). -->
    <div class="round" class:all={dealtWith(round)}>
      <p><b>{round.done === round.of ? `All ${round.of}` : `${round.done} of ${round.of}`}</b> from this round resolved{#if round.held}{' '}<span class="held">· {round.held} on hold</span>{/if}</p>
      <div class="track" role="progressbar" aria-label="This round resolved" aria-valuemin={0} aria-valuemax={round.of} aria-valuenow={round.done}
        aria-valuetext={round.held ? `${round.done} of ${round.of} resolved, ${round.held} on hold` : undefined}
        ><div class="fill" style:width="{(round.done / round.of) * 100}%"></div>{#if round.held}<div class="fill hold" style:width="{(round.held / round.of) * 100}%"></div>{/if}</div>
      {#if cheer(round)}<p class="cheer" aria-live="polite">{cheer(round)}</p>{/if}
    </div>
  {/if}
  {#if all.length}<div class="bar"><SortSwitch bind:sort /></div>{/if}
  {#each shown as t, i (t.comment.id)}
    {#if heading(shown, i, sort)}<h3 class="kind">{heading(shown, i, sort)}</h3>{/if}
    <div class="slot" data-card={t.comment.id} {@attach cards.near} out:slideAway>
      {#if cards.isFar(t.comment.id)}{@render far(t.comment.id)}{:else}
      <CommentCard {t} {dir} {me} quote={quoteIn} onRow={onShow} {peek} lesson={lesson(t)} where={where(t.comment)} gone={quoteGone(t.comment, rows)} leaving={leaving(t)} active={t.comment.id === active || lit.includes(t.comment.id)}
        recent={recent.has(t.comment.id)} undoResolve use={t.resolved ? undefined : use(t.comment)} onActivate={() => ((active = t.comment.id), t.comment.row && onShow(t.comment.row))}
        {onAdd} {onApply} onDecided={(id) => recent.add(id)} {onHeld}
        onGone={(id, deleted) => (gone = deleted ? [...gone, id] : gone.filter((g) => g !== id))} />
      {/if}
    </div>
  {:else}
    {#if ready}<p class="quiet">No open comments.</p>{:else}<Loading text="Reading comments…" />{/if}
  {/each}
  {#if held.length}
    <button class="link" aria-expanded={showHeld} onclick={() => (showHeld = !showHeld)}>
      <Icon of={showHeld ? IcChevronDown : IcChevronRight} /> On hold · {held.length}
    </button>
    {#if showHeld}
      <div class="group" in:grow>
        <p class="quiet help">Back in the open list at the next Send for review or official version.</p>
        {#each held as t (t.comment.id)}
          <div class="slot" data-card={t.comment.id} {@attach cards.near} out:slideAway>
            {#if cards.isFar(t.comment.id)}{@render far(t.comment.id)}{:else}
            <CommentCard {t} {dir} {me} quote={quoteIn} onRow={onShow} {peek} lesson={lesson(t)} where={where(t.comment)} gone={quoteGone(t.comment, rows)} active={t.comment.id === active}
              onActivate={() => ((active = t.comment.id), t.comment.row && onShow(t.comment.row))} {onAdd} {onApply} onDecided={() => {}} onGone={() => {}} />
            {/if}
          </div>
        {/each}
      </div>
    {/if}
  {/if}
  <SetAside list={aside}>{#snippet slot(t)}
    <div class="slot" data-card={t.comment.id} {@attach cards.near} out:slideAway>
      {#if cards.isFar(t.comment.id)}{@render far(t.comment.id)}{:else}
      <CommentCard {t} {dir} {me} quote={quoteIn} onRow={onShow} {peek} lesson={lesson(t)} where={where(t.comment)} gone={quoteGone(t.comment, rows)} leaving={leaving(t)} active={t.comment.id === active}
        recent={recent.has(t.comment.id)} undoResolve use={use(t.comment)} onActivate={() => ((active = t.comment.id), t.comment.row && onShow(t.comment.row))}
        {onAdd} {onApply} onDecided={(id) => recent.add(id)} {onHeld} onGone={() => {}} />
      {/if}
    </div>
  {/snippet}</SetAside>
  {#if resolved.length}
    <button class="link" aria-expanded={showResolved} onclick={() => (showResolved = !showResolved)}>
      <Icon of={showResolved ? IcChevronDown : IcChevronRight} /> Resolved · {resolved.length}
    </button>
    {#if showResolved}
      <div class="group" in:grow>
        <p class="quiet help">Newest resolved first.</p>
        {#each resolved as t (t.comment.id)}
          <div class="slot" data-card={t.comment.id} {@attach cards.near} out:slideAway>
            {#if cards.isFar(t.comment.id)}{@render far(t.comment.id)}{:else}
            <CommentCard {t} {dir} {me} quote={quoteIn} onRow={onShow} {peek} lesson={lesson(t)} where={where(t.comment)} gone={quoteGone(t.comment, rows)} active={false} onActivate={() => {}}
              {onAdd} {onApply} onDecided={() => {}} onGone={() => {}} />
            {/if}
          </div>
        {/each}
      </div>
    {/if}
  {/if}
  <PastLessonsList {past} {numbers} {me} {onShow} lesson={(f) => lesson(noteThread(f))} />
  <p class="quiet help">Click a card to go to its row. New comments are started in Review.</p>
</div>

<style>
  .comments { display: flex; flex-direction: column; gap: 10px; }
  .back { padding: 10px 12px; border-radius: var(--radius-l); background: var(--flag-tint); font-size: var(--text-m); line-height: 1.5; color: var(--ink-2); }
  .back p { margin: 0; }
  .back b { color: var(--ink); font-weight: 600; }
  .message { margin-top: 2px; white-space: pre-wrap; overflow-wrap: anywhere; }
  .link { align-self: flex-start; }
  .slot { display: flex; flex-direction: column; }
  .group { display: flex; flex-direction: column; gap: inherit; }
  .quiet { margin: 0; font-size: var(--text-s); color: var(--muted); }
  .bar { display: flex; justify-content: flex-end; }
  .round { display: flex; flex-direction: column; gap: 6px; }
  .round p { margin: 0; font-size: var(--text-m); color: var(--ink-2); }
  .round b { font-weight: 600; color: var(--ink); }
  .track { display: flex; height: 8px; border-radius: var(--radius-xl); background: var(--line); overflow: hidden; }
  .fill { height: 100%; background: var(--status-approved); transition: width 0.4s; }
  .fill:last-child { border-radius: 0 var(--radius-xl) var(--radius-xl) 0; }
  .fill.hold { background: var(--comment-line); }
  .round .held { color: var(--warn-ink); }
  .round .cheer { font-size: var(--text-s); color: var(--added); }
  @media (prefers-reduced-motion: reduce) { .fill { transition: none; } }
  .kind { margin: 4px 0 0; font-size: var(--text-s); font-weight: 600; color: var(--muted); }
</style>
