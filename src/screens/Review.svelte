<script lang="ts" module>
  import { tourStep } from '../lib/tour';

  // This part's own cards in the guided tour (TR-1, lib/tour.md): the tour is made of what the screens declare.
  tourStep('review', 10, { target: 'review-note', title: 'The note from the writer', text: 'What Sam asked when sending it for review again. The number on the Review tab was the rows changed since it was sent back.' });
  tourStep('review', 20, { target: 'review-changed', title: 'What\'s changed', text: 'Rows changed since the last review are marked in blue, with what they said before.' });
  tourStep('review', 40, { target: 'review-folds', demo: 'fold', title: 'Fold a column', text: '‹ folds a column you don\'t need right now; a grey dot shows a row has something in it.' });
</script>

<script lang="ts">
  import { keys } from '../lib/keys';
  import { opens } from '../lib/opening.svelte';
  import type { Caption } from '../lib/caption';
  import type { Board } from './Export.svelte';
  import { citeOrder } from '../lib/cite';
  import { citeKit } from '../lib/sources.svelte';
  import CiteCard from './CiteCard.svelte';
  import { bring } from '../lib/followrow';
  import { grow } from '../lib/slide';
  import { onDestroy, tick, untrack } from 'svelte';
  import { markedOf, threads, type Field, type Flag, type Note } from '../lib/comments';
  import FoldHeads from './FoldHeads.svelte';
  import ReviewComments from './ReviewComments.svelte';
  import ReviewRow from './ReviewRow.svelte';
  import Timeline from './Timeline.svelte';
  import type { Player } from '../lib/play.svelte';
  import type { VoiceOver } from '../lib/voice.svelte';
  import { plain } from '../lib/format';
  import { nextOf } from '../lib/quotehit';
  import { QuoteMarks, quotesOf } from '../lib/quotemarks';
  import { markName } from '../lib/markcolours';
  import { who } from '../lib/who.svelte';
  import { reviewRows } from '../lib/rowwindow.svelte';
  const { heightOf, isFar, near, rowsAre } = reviewRows;
  import { parseVersion, type Row, type Script } from '../lib/script';
  import { speakers } from '../lib/people';
  import { tintOf, whoShown } from '../lib/whoshown';
  import { choices } from '../lib/choices.svelte';
  import { helpers } from '../lib/helpers.svelte';
  import { Folds, type Column } from '../lib/folds.svelte';
  import { sectionWords, speaking } from '../lib/readtime.svelte';
  import { clock } from '../lib/time';
  import { ago, at } from '../lib/when';
  import { sinceReview, type Version } from '../lib/history';
  import type { Marks } from '../lib/visit';
  import { selectedIn } from '../lib/selecting';
  import { FORGOTTEN, keepDrafts, recallDrafts, type Draft } from '../lib/drafts';
  import { SpokenMark } from '../lib/spoken';

  // Review (mock-up 4): the script to read, and comments beside it. Select text in a cell, then its Comment button, to
  // comment or suggest a change, or use Comment on a row; reply and resolve comments, accept or reject suggestions.
  let {
    dir,
    root,
    title,
    script,
    notes,
    notesRead = true,
    ends,
    flagged,
    me,
    sent,
    reviewedAt,
    sentAt,
    visit,
    voice,
    player,
    canPlay,
    onAdd,
    onApply,
    onCaption,
    onPrintBoard,
    onPlayFrom,
    onNotice,
    past,
    ringed = '',
    onUnring = () => {},
    drawn = null,
    onDrawn = () => {},
  }: {
    dir: FileSystemDirectoryHandle; // the script's folder: files on comments (RV-11) are read from it
    root: FileSystemDirectoryHandle; // the picked folder: the wiki's sources (AP-8) and lessons (WL-1)
    title: string; // the script's title, for a lesson (WL-1)
    script: Script;
    notes: Note[];
    notesRead?: boolean; // false while the comments are still being read (AP-75)
    ends: string[]; // sends for review and official versions: holds before one are over (RV-19)
    flagged: Map<string, Flag>; // flagged rows (AP-9): shown with their note, cleared only in Write
    me: string; // this person's name: Edit and Delete show on what they wrote (RV-7)
    sent?: Version; // the note sent with it for review (RV-8), shown at the top while it is in review
    reviewedAt?: Version; // when the last review ended (RV-4): rows changed since are marked
    sentAt?: Version; // this round's send, while the tabs take turns (RF-1b): rows changed since are quick fixes
    visit: Marks | null; // changed since you last looked (RV-15): marked instead when there is no reviewedAt
    // `files`: new files to attach to it (RV-11).
    onAdd: (note: Omit<Note, 'v' | 'id' | 'when' | 'who'>, files?: File[]) => Promise<boolean>;
    // Replaces `from` with `to` in a row's field (Write's text); false if `from` is no longer there.
    onApply: (row: string, field: Field, from: string, to: string) => boolean;
    // The text over the timeline's preview (SB-23): a setting kept in the script, saved as Write's text is.
    onCaption: (caption: Caption) => void;
    onPrintBoard?: (board: Board) => void; // the timeline's Storyboard layout's Print… (BD-2)
    // Takes and Play the script (AU-9), kept by the Editor as for Write, only listened to here.
    voice: VoiceOver;
    player: Player;
    canPlay: boolean; // a row's number plays from that row (onPlayFrom)
    onPlayFrom: (id: string) => void;
    onNotice: (message: string) => void;
    past: () => Promise<Version[]>; // this line's versions, read when a suggestion picks from before (CM-8)
    // DR-2: a drawing made on a frame of the preview: a new comment's box opens on its row, on the timeline, with these
    // words and the picture attached; `onDrawn` says it was taken.
    drawn?: { row: string; text: string; file: File } | null;
    onDrawn?: () => void;
    ringed?: string; // the row a link to one row opened at (IM-3, Editor brings it): ringed until the next click
    onUnring?: () => void;
  } = $props();
  opens('tab: Review');

  let active = $state(''); // the card picked: its quote is marked brighter
  let lit = $state<string[]>([]); // the cards whose words were clicked (RV-29): all lit, `active` the one gone to
  // Playing lets go of the card picked (#186), so only the playing row is lit.
  $effect(() => {
    if (player.on) untrack(() => ((active = ''), (lit = [])));
  });
  let hideSent = $state(false); // the review note folded to a button (RV-8), until Review is left
  let whole = $state(false); // the review note read whole ("more", RM-2); one line otherwise
  let cut = $state(false); // the note's one line is cut short, so "more" shows
  // Whether the note's one line runs past its end: looked at again as the strip changes width.
  function cutShort(el: HTMLElement) {
    if (whole) return; // read whole: "less" shows; the line is looked at again when it is one line once more
    const look = () => (cut = el.scrollWidth > el.clientWidth + 1);
    const watch = new ResizeObserver(look);
    watch.observe(el);
    return () => watch.disconnect();
  }
  let comments = $state<ReviewComments>(); // the comments beside the script: `start` opens a new one
  const start = (t: { row: string; field: Field; quote: string; on?: 'timeline' }) => comments?.start(t);
  $effect(() => {
    if (!drawn || !comments) return;
    const { row, text, file } = drawn;
    untrack(() => (comments!.start({ row, field: 'dialogue', quote: '', on: 'timeline' }, false, { text, files: [file] }), onDrawn()));
  });
  // Selecting words in a cell, by dragging or a double-click, opens the comment box on them at once (RV-31); a click
  // that selects nothing puts away a box left blank.
  // Comments started and not sent (RV-32): kept in this browser per script until it's sent back or approved.
  let drafts = $state<Draft[]>([]);
  let openDraft = $state('');
  let draftsRead = false;
  recallDrafts(untrack(() => dir)).then((kept) => {
    draftsRead = true;
    if (kept.length) drafts = [...drafts, ...kept];
  });
  $effect(() => {
    const forgotten = (e: Event) => (e as CustomEvent<string>).detail === dir.name && ((drafts = []), (openDraft = ''));
    window.addEventListener(FORGOTTEN, forgotten);
    return () => window.removeEventListener(FORGOTTEN, forgotten);
  });
  // Kept 0.3 s after the last change (each keep writes the files again), and at once when Review is left.
  let pending: Draft[] | null = null;
  let wait: ReturnType<typeof setTimeout> | undefined;
  const flush = () => (clearTimeout(wait), pending && keepDrafts(dir, pending), (pending = null));
  $effect(() => {
    const list = $state.snapshot(drafts) as Draft[];
    if (!untrack(() => draftsRead)) return;
    pending = list;
    clearTimeout(wait);
    wait = setTimeout(flush, 300);
  });
  onDestroy(flush);

  function selecting(row: string, field: Field, cell: HTMLElement) {
    const got = selectedIn(cell);
    if (got) (comments?.start({ row, field, quote: got.quote }, true), helpers.used('review-select'));
    else comments?.dismiss();
  }
  let block = $state(''); // the block picked on the storyboard timeline (SB-1)
  // Open comments, for marking their quotes (the list itself is ReviewComments').
  // The one picked is marked on hold or set aside too (KP-123).
  const open = $derived(markedOf(threads(notes, true, ends), active));
  // The words open comments quote in a row's Images & files: a picture's name they quote stays shown over it.
  const filesQuoted = (row: string) => open.flatMap(({ comment: c }) => (c.row === row && c.field === 'files' && c.quote ? [c.quote] : []));
  const rowList = $derived(script.blocks.filter((b): b is Row => b.type === 'row'));
  // Who says each row (UI-4): named where the speaker changes, as Write does (lib/whoshown.ts), with their dot.
  const cast = $derived(speakers(script.front));
  const named = $derived(whoShown(script.blocks));
  // The word being said lit while the script plays (AU-14, lib/spoken.ts), as in Write.
  const spoken = new SpokenMark(() => player, () => voice.takes, (id) => rowList.find((r) => r.id === id)?.dialogue ?? '',
    (id) => table?.querySelector<HTMLElement>(`[data-row="${id}"][data-field="dialogue"]`) ?? null);
  $effect(() => {
    if (player.started) spoken.run();
    else spoken.stop();
  });
  $effect(() => () => spoken.stop());

  const words = $derived(sectionWords(script)); // each section's read time (AP-12)
  const activeRow = $derived(open.find((t) => t.comment.id === active)?.comment.row ?? '');
  const numbers = $derived(new Map(rowList.map((row, i) => [row.id, i + 1])));

  let table = $state<HTMLElement>();
  // A long script draws only the rows near the screen, with a row window like Write's, its own (AR-1, TS-1, lib/rowwindow.md).
  const blockIds = () => script.blocks.map((b) => (b.type === 'row' ? b.id : ''));
  rowsAre(untrack(blockIds), true); // before the first drawing, so a long script never draws every row
  $effect(() => {
    const ids = blockIds();
    untrack(() => rowsAre(ids, false));
  });
  // A row, or the box it is while far from the screen: `reveal` and `bring` draw a box before they scroll to it.
  const rowEl = (id: string) => table?.querySelector(`[data-play="${id}"]`);

  // Columns folded away (RV-23, board 60): as in Write, but Review's own, so all three are open until folded here.
  const shut = new Folds('review-folded');
  const grid = $derived(shut.grid('56px', [1.25, 1, 0.7]));
  const column = (field: Field): Column => (field === 'on_screen' ? 'screen' : field);
  // Picking a card whose words are in a folded column opens that column, so you see what it is about.
  function pick(id: string) {
    active = id;
    lit = [];
    const t = open.find((t) => t.comment.id === id);
    if (t?.comment.quote) shut.open(column(t.comment.field ?? 'dialogue'));
  }

  // Listening (AU-9): a take's ▶ plays that take alone through the script's player (AU-13), or pauses and carries on
  // on the row the player is at.
  const play = (id: string) => player.playOnly(id);

  // A click on a row, not on a button or while selecting words, puts the playhead on it (AU-13), as in Write.
  function pickLine(e: MouseEvent, id: string) {
    if (!canPlay || e.button !== 0 || getSelection()?.toString()) return;
    if ((e.target as HTMLElement).closest('button, a, input, textarea, select, label, [contenteditable], [role="dialog"]')) return;
    player.pick(id);
  }

  // The page follows the row being played, as in Write, until you scroll yourself (UX-12).
  $effect(() => {
    const row = player.following && player.row && rowEl(player.row);
    if (row) bring(row);
  });

  // What's changed since the last review (RV-4, mock-up 28; always on since RM-2). Show the edits is remembered, Only
  // changed rows is not.
  const showEdits = $derived(!!choices.get('review-edits'));
  let onlyChanged = $state(false);
  // A link to one row (IM-3): shown even among Only changed rows; the ring goes at the next click anywhere, so a tab
  // that opened behind Teams still shows it when you come to it.
  $effect(() => {
    if (!ringed) return;
    untrack(() => (onlyChanged = false));
    const off = () => onUnring();
    addEventListener('pointerdown', off, { once: true, capture: true });
    return () => removeEventListener('pointerdown', off, { capture: true });
  });
  // Rows shown again (Only changed rows off) grow in; rows drawn as they come near the screen don't.
  let growing = false;
  $effect.pre(() => {
    void onlyChanged;
    growing = true;
    tick().then(() => (growing = false));
  });
  // Rows changed since this round's send (RF-1b): quick fixes, tagged for the reviewers.
  const fixed = $derived(sentAt ? sinceReview(parseVersion(sentAt.text), script).changed : null);
  const since = $derived(reviewedAt ? sinceReview(parseVersion(reviewedAt.text), script) : null);
  // With no review round to compare with, the rows others changed since your last look are marked the same way.
  const marks = $derived(since ?? visit);
  const changed = $derived(!!since && (since.changed.size > 0 || since.removed.length > 0));
  const edits = $derived(since ? showEdits : !!visit?.edits);
  const visitBy = (id: string) => (since ? undefined : visit?.by.get(id));
  const removedAfter = $derived.by(() => {
    const map = new Map<string, Row[]>();
    for (const { after, row } of marks?.removed ?? []) map.set(after, [...(map.get(after) ?? []), row]);
    return map;
  });
  const plural = (n: number, what: string) => `${n} ${n === 1 ? 'row' : 'rows'} ${what}`;
  const sinceText = $derived.by(() => {
    if (!since || !reviewedAt) return { what: '', who: '', when: '' };
    const parts = [since.changed.size && plural(since.changed.size, 'changed'), since.removed.length && plural(since.removed.length, 'removed')];
    const verb = reviewedAt.note.startsWith('Approved') ? 'approved it' : 'sent it back';
    return { what: parts.filter(Boolean).join(' · '), who: reviewedAt.who, when: ` ${verb} · ${at(Date.parse(reviewedAt.when))}` };
  });
  // Only changed rows: each run of unchanged rows folds to one line, shown at its first row.
  const folds = $derived.by(() => {
    const label = new Map<string, string>();
    const skip = new Set<string>();
    // An approval starts the marks again: with nothing changed since, the tick is gone and so is the folding.
    if (!marks || !onlyChanged || (since && !changed)) return { label, skip };
    let run: Row[] = [];
    const end = () => {
      if (!run.length) return;
      const [a, b] = [numbers.get(run[0].id), numbers.get(run.at(-1)!.id)];
      label.set(run[0].id, run.length === 1 ? `Row ${a} unchanged` : `Rows ${a}–${b} unchanged`);
      run.slice(1).forEach((row) => skip.add(row.id));
      run = [];
    };
    for (const block of script.blocks) {
      if (block.type !== 'row' || marks.changed.has(block.id)) end();
      else {
        run.push(block);
        if (removedAfter.has(block.id)) end(); // a removed row's line sits after it
      }
    }
    end();
    return { label, skip };
  });

  // Each open comment's quote is marked in its cell with the browser's highlights (CSS.highlights), which can cross
  // bold, links and so on without changing the page; your drafts' words too (RV-32), the open one's like a picked
  // comment's, the folded ones lighter. Kept per cell by Write's own helper (AR-1, lib/quotemarks.md), so a key in
  // the comment box or a card picked finds no quote again.
  const cell = (table: HTMLElement, row: string, field: Field) => table.querySelector<HTMLElement>(`[data-row="${row}"][data-field="${field}"]`);
  const said = $derived(new Map(open.map((t) => [t.comment.id, t.comment])));
  // Each writer's comments in their colour (ME-2); where two share words, the newest is drawn, the one picked above all.
  const quotes = new QuoteMarks(() => table, () => quotesOf(open), {
    cell,
    name: (id) => (id !== active && said.get(id)?.kind === 'suggestion' ? 'suggestion' : markName(who.pick(said.get(id)?.who ?? ''), id === active)),
    names: ['comment', 'comment-on', 'suggestion'],
    rank: (id) => (id === active ? Infinity : Date.parse(said.get(id)?.when ?? '') || 0),
  });
  const draftWords = $derived(drafts.map((d) => `${d.id}\n${d.row}\n${d.field}\n${d.quote}`).join('\n\n'));
  const draftQuotes = new QuoteMarks(() => table, () => drafts.map((d) => ({ id: d.id, row: d.row, field: d.field, quote: d.quote })), {
    cell,
    name: (id) => (id === openDraft ? 'comment-draft' : 'draft'),
    names: ['comment-draft', 'draft'],
  });
  const both = [quotes, draftQuotes];
  $effect(() => {
    void [open, script, marks, edits, onlyChanged, shut.folded]; // the comments, and what draws the cells again
    tick().then(() => quotes.now());
  });
  $effect(() => {
    void [draftWords, script, marks, edits, onlyChanged, shut.folded];
    tick().then(() => draftQuotes.now());
  });
  $effect(() => {
    void [active, openDraft, who.people]; // the card picked, a draft opened, someone's colour read or changed
    untrack(() => both.forEach((q) => q.paint()));
  });
  $effect(() => () => both.forEach((q) => q.stop()));
  // Rows drawn (coming near the screen, or their text or equations changed): their quotes are looked for a moment
  // later, once for all of them.
  const shown = () => both.forEach((q) => q.soon(100));

  // A click on a comment's highlighted words goes to its card (RV-29).
  const under = (cell: HTMLElement, e: MouseEvent) => quotes.under(cell, e.clientX, e.clientY);
  const onDraft = (cell: HTMLElement, e: MouseEvent) => draftQuotes.under(cell, e.clientX, e.clientY).find((id) => id !== openDraft);
  function hover(e: MouseEvent & { currentTarget: HTMLElement }) {
    const on = under(e.currentTarget, e).length > 0;
    const draft = !on && onDraft(e.currentTarget, e);
    e.currentTarget.classList.toggle('quoted', on || !!draft);
    e.currentTarget.title = on ? 'Go to the comment' : draft ? 'Back to your draft' : '';
  }
  // Citations (AP-8): drawn as Write draws them; a click on one shows its card, without Write's buttons.
  const citing = $derived(citeOrder(script).join('\n'));
  const kit = $derived(citeKit(citing, root));
  let card = $state<{ key: string; x: number; y: number } | null>(null);
  function showCite(sup: HTMLElement) {
    const r = sup.getBoundingClientRect();
    card = { key: sup.dataset.cite ?? '', x: Math.min(r.left, innerWidth - 376), y: r.bottom + 6 };
  }

  function goToQuote(e: MouseEvent & { currentTarget: HTMLElement }) {
    const sup = (e.target as Element).closest?.<HTMLElement>('sup.cite');
    if (sup) return showCite(sup);
    if (getSelection()?.isCollapsed === false) return; // selecting words opens a box instead
    const ids = under(e.currentTarget, e);
    const draft = !ids.length && onDraft(e.currentTarget, e);
    if (draft) return comments?.go(draft);
    if (!ids.length) return;
    active = nextOf(ids, active);
    lit = ids;
    comments?.show(active);
  }

  // Esc closes a source's card (lib/keys.ts: a layer on top while it is open).
  $effect(() => {
    if (card) return keys.on({ Escape: () => ((card = null), true) });
  });
</script>

<div class="review">
  <div class="script" bind:this={table}>
    <!-- One strip above the script (RM-2): the note it was sent with, cut to one line, and what changed since the last
         review. Shown only when there is a note or a change. -->
    {#if sent || changed}
      <div class="strip">
        {#if sent && !hideSent}
          <div class="sent" class:whole data-tour="review-note" role="note" aria-label="Note from {sent.who}" in:grow>
            <p class="line" {@attach cutShort}><span class="from" title={at(Date.parse(sent.when))}><b data-hide>{sent.who}</b> sent this · {ago(Date.parse(sent.when))}:</span> <span class="message" data-hide>{sent.message}</span></p>
            {#if cut || whole}<button class="more" aria-expanded={whole} onclick={() => (whole = !whole)}>{whole ? 'less' : 'more'}</button>{/if}
            <button class="more" onclick={() => (hideSent = true)}>Hide</button>
          </div>
        {:else if sent}
          <button class="sent-folded" aria-expanded="false" onclick={() => (hideSent = false)}><span data-hide>{sent.who}</span>'s note</button>
        {/if}
        {#if changed}
          <div class="changes" data-tour="review-changed" role="group" aria-label="What's changed">
            <span class="what" title="{sinceText.who}{sinceText.when}"><b>{sinceText.what}</b> since <span data-hide>{sinceText.who}</span></span>
            <label class="tick"><input type="checkbox" bind:checked={onlyChanged} /> Only changed</label>
            <label class="tick"><input type="checkbox" checked={showEdits} onchange={(e) => choices.set('review-edits', e.currentTarget.checked ? '1' : '')} /> Show edits</label>
          </div>
        {/if}
      </div>
    {/if}
    <div class="head grid" data-tour="review-folds" data-tour-over style:grid-template-columns={grid}><span>#</span><FoldHeads folds={shut} /></div>
    {@render removedRows('')}
    {#each script.blocks as block, i (i)}
      {#if block.type === 'section'}
        <h3 class="section"><span data-hide>{block.title}</span>{#if words.get(block)}<span class="time" title="{words.get(block)} words at {speaking.wpm} words a minute">{clock((words.get(block)! / speaking.wpm) * 60)}</span>{/if}</h3>
      {:else if folds.label.has(block.id)}
        <p class="folded">{folds.label.get(block.id)}</p>
        {@render removedRows(block.id)}
      {:else if !folds.skip.has(block.id)}
        {@const was = marks?.changed.get(block.id)}
        {@const by = was !== undefined ? visitBy(block.id) : undefined}
        {#if isFar(block.id)}
          <div class="far-row" data-row={block.id} data-play={block.id} data-visit={by ? block.id : undefined} style:height="{heightOf(block.id)}px" {@attach near}></div>
        {:else}
          <ReviewRow fixed={!!fixed?.has(block.id)} {dir} {block} n={numbers.get(block.id) ?? 0} named={named.has(block) ? tintOf(block.speaker, cast) : null} {grid} {shut} {kit} {was} {by} quoted={filesQuoted(block.id)} stepped={!!by && visit?.on === block.id} {edits} flag={flagged.get(block.id)} {voice} {player} {canPlay}
            active={activeRow === block.id} ringed={ringed === block.id} growing={() => growing} onPick={(e) => pickLine(e, block.id)} onPlay={() => play(block.id)} {onPlayFrom} onSeen={() => visit?.onSeen(block.id)}
            onComment={() => start({ row: block.id, field: 'dialogue', quote: '' })} onSelect={(field, cell) => selecting(block.id, field, cell)} onQuote={goToQuote} onHover={hover} onShown={shown} />
        {/if}
        {@render removedRows(block.id)}
      {/if}
    {/each}
    <!-- The storyboard timeline (SB-1), read only: a click on a block comments on its row. -->
    <Timeline {script} {dir} {voice} {player} {canPlay} readOnly bind:selected={block} {onCaption} {onPlayFrom} {onNotice} {onPrintBoard}
      onComment={(row) => start({ row, field: 'dialogue', quote: '', on: 'timeline' })} />
  </div>

  <ReviewComments bind:this={comments} {root} {title} bind:drafts bind:openDraft bind:active={() => active, pick} {lit} playing={player.on ? player.row : ''} {dir} {notes} {notesRead} {ends} {me} rows={rowList} {numbers} {past} {onAdd} {onApply}
    onShow={(row) => { const el = rowEl(row); if (el) bring(el); }} />
</div>
{#if card}
  <div class="cite-card" style:left="{card.x}px" style:top="{card.y}px">
    <CiteCard key={card.key} label={kit.label(card.key) ?? '[?]'} found={kit.find(card.key)} {root} />
  </div>
{/if}
<svelte:window onscroll={() => (card = null)}
  onpointerdown={(e) => card && !(e.target as Element).closest?.('.cite-card, sup.cite') && (card = null)} />

<!-- Rows removed since the last review (RV-4): one grey struck line each, where they were. -->
{#snippet removedRows(after: string)}
  {#each removedAfter.get(after) ?? [] as row (row.id)}
    <p class="removed grid" style:grid-template-columns={grid}><span class="tag">Removed</span><span class="gone"><s>{#if plain(row.dialogue || row.onScreen || row.files.join(', '))}<span data-hide>{plain(row.dialogue || row.onScreen || row.files.join(', '))}</span>{:else}(empty row){/if}</s>{#if visitBy(row.id)}{' · '}<span data-hide>{visitBy(row.id)?.who}</span>{/if}</span></p>
  {/each}
{/snippet}

<style>
  .cite-card { position: fixed; z-index: var(--z-pop); }
  /* The strip (RM-2): one line, the note cut short on the left, what changed on the right; wraps when narrow. */
  .strip { display: flex; flex-wrap: wrap; align-items: center; gap: 0 16px; margin: 0 0 8px; padding: 0 4px 0 14px; border-radius: var(--radius-l);
    background: var(--accent-tint); font-size: var(--text-m); }
  .sent { display: flex; flex: 1 1 280px; align-items: center; min-width: 0; }
  .line { flex: 0 1 auto; min-width: 0; margin: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .whole { align-items: flex-start; padding: 10px 0; }
  .whole .line { white-space: pre-wrap; overflow-wrap: anywhere; }
  .from { color: var(--muted); }
  .from b { color: var(--ink); font-weight: 600; }
  .more, .sent-folded { flex: none; min-height: 44px; padding: 0 8px; border: 0; background: none; color: var(--accent); font-size: var(--text-m); font-weight: 500; }
  .sent-folded { padding: 0; }
  .review { display: flex; flex-wrap: wrap; gap: 32px; align-items: flex-start; }
  .script { position: relative; flex: 999 1 640px; min-width: 0; }
  /* Its columns are set on the element (`grid`), as a folded column is a thin strip. */
  .grid { display: grid; gap: 20px; padding: 0 12px; }
  .head { position: sticky; top: var(--bar-h, 0px); z-index: 1; background: var(--ground); padding-top: 10px; padding-bottom: 10px; font-size: var(--text-m);
    font-weight: 500; color: var(--muted); border-bottom: 1px solid var(--line); }
  .section { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; margin: 0; padding: 28px 12px 8px; font-size: var(--text-4xl); font-weight: 600; border-bottom: 1px solid var(--line); }
  .head + .section { padding-top: 12px; } /* the first: nothing above it to keep apart from (RM-2) */
  .time { font-size: var(--text-m); font-weight: 400; color: var(--muted); font-variant-numeric: tabular-nums; }
  .changes { display: flex; flex: none; align-items: center; gap: 0 4px; margin-left: auto; }
  .what b { font-weight: 600; }
  .tick { display: inline-flex; align-items: center; gap: 8px; min-height: 44px; padding: 0 8px; cursor: pointer; white-space: nowrap; }
  .tick input { width: 18px; height: 18px; margin: 0; accent-color: var(--accent); }
  /* What's changed (RV-4): a removed row is a grey bar at its edge (a changed one's blue is ReviewRow's). */
  .tag { font-size: var(--text-xs); font-weight: 600; color: var(--accent-dark); }
  .removed { align-items: center; margin: 0; padding-top: 8px; padding-bottom: 8px; border-bottom: 1px solid var(--tray); box-shadow: inset 4px 0 0 var(--faint); }
  .removed .tag { color: var(--muted); }
  .removed .gone { grid-column: 2 / -1; font-size: var(--text-l); color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .far-row { border-bottom: 1px solid var(--tray); }
  .folded { margin: 0; padding: 8px 12px; border-bottom: 1px solid var(--tray); font-size: var(--text-m); color: var(--muted); }
</style>
