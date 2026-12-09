<script lang="ts">
  import type { Caption } from '../lib/caption';
  import { citeOrder } from '../lib/cite';
  import { citeKit } from '../lib/sources.svelte';
  import CiteCard from './CiteCard.svelte';
  import { bring } from '../lib/followrow';
  import { problem } from '../lib/problems';
  import { grow } from '../lib/slide';
  import { onDestroy, tick, untrack } from 'svelte';
  import { fieldText as text, threads, type Field, type Flag, type Note } from '../lib/comments';
  import FlagIcon from './FlagIcon.svelte';
  import FoldHeads from './FoldHeads.svelte';
  import ReviewComments from './ReviewComments.svelte';
  import PlayIcon from './PlayIcon.svelte';
  import Take from './Take.svelte';
  import { timingNote } from '../lib/spoken';
  import Timeline from './Timeline.svelte';
  import type { Player } from '../lib/play.svelte';
  import type { VoiceOver } from '../lib/voice.svelte';
  import { plain, rangeOf, renderMath, toHtml } from '../lib/format';
  import { nextOf, onWords } from '../lib/quotehit';
  import { parseScript, type Row, type Script } from '../lib/script';
  import { keep, recall } from '../lib/remember';
  import { Folds, type Column } from '../lib/folds.svelte';
  import { sectionWords, speaking } from '../lib/readtime.svelte';
  import { clock } from '../lib/time';
  import { at } from '../lib/when';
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
    script,
    notes,
    notesRead = true,
    ends,
    flagged,
    me,
    sent,
    reviewedAt,
    visit,
    voice,
    player,
    canPlay,
    onAdd,
    onApply,
    onCaption,
    onPlayFrom,
    onNotice,
  }: {
    dir: FileSystemDirectoryHandle; // the script's folder: files on comments (RV-11) are read from it
    root: FileSystemDirectoryHandle; // the picked folder: the wiki's sources (AP-8)
    script: Script;
    notes: Note[];
    notesRead?: boolean; // false while the comments are still being read (AP-75)
    ends: string[]; // sends for review and official versions: holds before one are over (RV-19)
    flagged: Map<string, Flag>; // flagged rows (AP-9): shown with their note, cleared only in Write
    me: string; // this person's name: Edit and Delete show on what they wrote (RV-7)
    sent?: Version; // the note sent with it for review (RV-8), shown at the top while it is in review
    reviewedAt?: Version; // when the last review ended (RV-4): rows changed since are marked
    visit: Marks | null; // changed since you last looked (RV-15): marked instead when there is no reviewedAt
    // `files`: new files to attach to it (RV-11).
    onAdd: (note: Omit<Note, 'v' | 'id' | 'when' | 'who'>, files?: File[]) => Promise<boolean>;
    // Replaces `from` with `to` in a row's field (Write's text); false if `from` is no longer there.
    onApply: (row: string, field: Field, from: string, to: string) => boolean;
    // The text over the timeline's preview (SB-23): a setting kept in the script, saved as Write's text is.
    onCaption: (caption: Caption) => void;
    // Takes and Play the script (AU-9), kept by the Editor as for Write, only listened to here.
    voice: VoiceOver;
    player: Player;
    canPlay: boolean; // a row's number plays from that row (onPlayFrom)
    onPlayFrom: (id: string) => void;
    onNotice: (message: string) => void;
  } = $props();

  const FIELDS: [Field, string][] = [['dialogue', 'Dialogue'], ['on_screen', 'On screen'], ['files', 'Images & files']];

  let active = $state(''); // the card picked: its quote is marked brighter
  let lit = $state<string[]>([]); // the cards whose words were clicked (RV-29): all lit, `active` the one gone to
  // Playing lets go of the card picked (#186), so only the playing row is lit.
  $effect(() => {
    if (player.on) untrack(() => ((active = ''), (lit = [])));
  });
  let hideSent = $state(false); // the review note folded to a button (RV-8), until Review is left
  let comments = $state<ReviewComments>(); // the comments beside the script: `start` opens a new one
  const start = (t: { row: string; field: Field; quote: string; on?: 'timeline' }) => comments?.start(t);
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
    if (got) comments?.start({ row, field, quote: got.quote }, true);
    else comments?.dismiss();
  }
  let block = $state(''); // the block picked on the storyboard timeline (SB-1)
  // Open comments, for marking their quotes (the list itself is ReviewComments').
  const open = $derived(threads(notes, true, ends).filter((t) => !t.deleted && !t.resolved && !t.held));
  const rowList = $derived(script.blocks.filter((b): b is Row => b.type === 'row'));
  // The word being said lit while the script plays (AU-14, lib/spoken.ts), as in Write.
  const spoken = new SpokenMark(() => player, () => voice.takes, (id) => rowList.find((r) => r.id === id)?.dialogue ?? '',
    (id) => table?.querySelector<HTMLElement>(`[data-row="${id}"][data-field="dialogue"]`) ?? null);
  $effect(() => {
    if (player.started) spoken.run();
    else spoken.stop();
  });
  $effect(() => () => spoken.stop());

  const words = $derived(sectionWords(script)); // each section's read time (AP-12)
  const numbers = $derived(new Map(rowList.map((row, i) => [row.id, i + 1])));

  let table = $state<HTMLElement>();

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
  // on the row the player is at. Only when the script can't play (a clash) on its own.
  async function play(id: string) {
    if (canPlay) return player.playOnly(id);
    await voice.play(dir, id).catch((e) => onNotice(problem("That take couldn't be played. If someone just recorded it, the shared folder may still be syncing.", 'playing a take', e)));
  }

  // A click on a row, not on a button or while selecting words, puts the playhead on it (AU-13), as in Write.
  function pickLine(e: MouseEvent, id: string) {
    if (!canPlay || e.button !== 0 || getSelection()?.toString()) return;
    if ((e.target as HTMLElement).closest('button, a, input, textarea, select, label, [contenteditable], [role="dialog"]')) return;
    player.pick(id);
  }

  // The page follows the row being played, as in Write, until you scroll yourself (UX-12).
  $effect(() => {
    const row = player.following && player.row && table?.querySelector(`[data-play="${player.row}"]`);
    if (row) bring(row);
  });

  // What's changed since the last review (RV-4, mock-up 28). On unless this person turned it off; Show the edits is
  // remembered too, Only changed rows is not.
  let marking = $state(recall('review-changes') !== 'off');
  let showEdits = $state(!!recall('review-edits'));
  let onlyChanged = $state(false);
  const since = $derived(reviewedAt ? sinceReview(parseScript(reviewedAt.text), script) : null);
  // With no review round to compare with, the rows others changed since your last look are marked the same way.
  const marks = $derived(since ? (marking ? since : null) : visit);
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
    return { what: parts.filter(Boolean).join(' · ') || 'Nothing changed', who: reviewedAt.who, when: ` ${verb} · ${at(Date.parse(reviewedAt.when))}` };
  });
  // Only changed rows: each run of unchanged rows folds to one line, shown at its first row.
  const folds = $derived.by(() => {
    const label = new Map<string, string>();
    const skip = new Set<string>();
    if (!marks || !onlyChanged) return { label, skip };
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

  // A click on a comment's highlighted words goes to its card (RV-29): `quotes` are the marks, by cell.
  let quotes = new Map<HTMLElement, { id: string; range: Range }[]>();
  let draftQuotes = new Map<HTMLElement, { id: string; range: Range }[]>(); // your drafts' words (RV-32)
  const under = (cell: HTMLElement, e: MouseEvent) => (quotes.get(cell) ?? []).filter((q) => onWords(q.range, e.clientX, e.clientY)).map((q) => q.id);
  function hover(e: MouseEvent & { currentTarget: HTMLElement }) {
    const on = under(e.currentTarget, e).length > 0;
    const draft = !on && onDraft(e.currentTarget, e);
    e.currentTarget.classList.toggle('quoted', on || !!draft);
    e.currentTarget.title = on ? 'Go to the comment' : draft ? 'Back to your draft' : '';
  }
  const onDraft = (cell: HTMLElement, e: MouseEvent) => (draftQuotes.get(cell) ?? []).find((q) => q.id !== openDraft && onWords(q.range, e.clientX, e.clientY))?.id;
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

  // Your drafts' words (RV-32): the open one's marked like a picked comment's, the folded ones lighter.
  $effect(() => {
    const list = drafts.map((d) => ({ id: d.id, row: d.row, field: d.field, quote: d.quote }));
    const on = openDraft;
    void [script, marks, edits, onlyChanged, shut.folded]; // each redraws the cells
    tick().then(() => {
      if (!table) return;
      const found = new Map<HTMLElement, { id: string; range: Range }[]>();
      const marked: Record<string, Range[]> = { 'comment-draft': [], draft: [] };
      for (const d of list) {
        const cell = table.querySelector<HTMLElement>(`[data-row="${d.row}"][data-field="${d.field}"]`);
        const range = cell && d.quote ? rangeOf(cell, d.quote) : null;
        if (!range) continue;
        marked[d.id === on ? 'comment-draft' : 'draft'].push(range);
        found.set(cell!, [...(found.get(cell!) ?? []), { id: d.id, range }]);
      }
      draftQuotes = found;
      for (const [name, ranges] of Object.entries(marked)) CSS.highlights.set(name, new Highlight(...ranges));
    });
    return () => ['comment-draft', 'draft'].forEach((name) => CSS.highlights.delete(name));
  });

  // Each open comment's quote is marked in its cell with the browser's highlights (CSS.highlights), which can
  // cross bold, links and so on without changing the page.
  $effect(() => {
    const list = open;
    const on = active;
    void [script, marks, edits, onlyChanged, shut.folded]; // each redraws the cells
    tick().then(async () => {
      if (!table) return;
      await renderMath(table);
      const marks: Record<string, Range[]> = { comment: [], 'comment-on': [], suggestion: [] };
      const found = new Map<HTMLElement, { id: string; range: Range }[]>();
      for (const t of list) {
        const cell = table.querySelector<HTMLElement>(`[data-row="${t.comment.row}"][data-field="${t.comment.field}"]`);
        const range = cell && t.comment.quote ? rangeOf(cell, t.comment.quote) : null;
        if (!range) continue;
        marks[t.comment.id === on ? 'comment-on' : t.comment.kind === 'suggestion' ? 'suggestion' : 'comment'].push(range);
        found.set(cell!, [...(found.get(cell!) ?? []), { id: t.comment.id, range }]);
      }
      quotes = found;
      for (const [name, ranges] of Object.entries(marks)) CSS.highlights.set(name, new Highlight(...ranges));
    });
    return () => ['comment', 'comment-on', 'suggestion'].forEach((name) => CSS.highlights.delete(name));
  });
</script>

<div class="review">
  <div class="script" bind:this={table}>
    {#if sent && !hideSent}
      <div class="sent" data-tour="review-note" role="note" aria-label="Note from {sent.who}" in:grow>
        <div>
          <p class="from"><b data-hide>{sent.who}</b> sent this for review · {at(Date.parse(sent.when))}</p>
          <p class="message" data-hide>{sent.message}</p>
        </div>
        <button class="fold" aria-expanded="true" onclick={() => (hideSent = true)}>Hide</button>
      </div>
    {:else if sent}
      <button class="sent-folded" aria-expanded="false" onclick={() => (hideSent = false)}><span data-hide>{sent.who}</span>'s note</button>
    {/if}
    <p class="hint help">Select any text to comment or suggest a change. The writer accepts or rejects each suggestion.</p>
    {#if since}
      <div class="changes" class:off={!marking} data-tour="review-changed" role="group" aria-label="What's changed">
        <label class="tick"><input type="checkbox" bind:checked={marking} onchange={() => keep('review-changes', marking ? '' : 'off')} /> What's changed</label>
        {#if marking}
          <span class="what"><b>{sinceText.what}</b> since <span data-hide>{sinceText.who}</span>{sinceText.when}</span>
          {#if since.changed.size || since.removed.length}
            <label class="tick"><input type="checkbox" bind:checked={onlyChanged} /> Only changed rows</label>
            <label class="tick"><input type="checkbox" bind:checked={showEdits} onchange={() => keep('review-edits', showEdits ? '1' : '')} /> Show the edits</label>
          {/if}
        {:else}
          <span class="what">Off: the script shows as it is, with no marks.</span>
        {/if}
      </div>
    {/if}
    <div class="head grid" data-tour="review-folds" style:grid-template-columns={grid}><span>#</span><FoldHeads folds={shut} /></div>
    {@render removedRows('')}
    {#each script.blocks as block, i (i)}
      {#if block.type === 'section'}
        <h3 class="section"><span data-hide>{block.title}</span>{#if words.get(block)}<span class="time" title="{words.get(block)} words at {speaking.wpm} words a minute">{clock((words.get(block)! / speaking.wpm) * 60)}</span>{/if}</h3>
      {:else if folds.label.has(block.id)}
        <p class="folded">{folds.label.get(block.id)}</p>
        {@render removedRows(block.id)}
      {:else if !folds.skip.has(block.id)}
        {@const n = numbers.get(block.id)}
        {@const was = marks?.changed.get(block.id)}
        {@const take = voice.takes[block.id]}
        {@const here = player.row === block.id}
        {@const sounding = voice.playing === block.id || (here && player.on)}
        {@const by = was !== undefined ? visitBy(block.id) : undefined}
        <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
        <div class="row grid" onclick={(e) => pickLine(e, block.id)} class:active={open.some((t) => t.comment.id === active && t.comment.row === block.id)}
          style:grid-template-columns={grid} class:changed={was !== undefined} class:visit-on={by && visit?.on === block.id} class:here data-play={block.id} data-visit={by ? block.id : undefined} data-tour="review-row" in:grow>
          <div class="num">
            {#if canPlay && here && player.on}
              <button class="playfrom" aria-label="Pause at row {n}" title="Pause" onclick={() => player.toggle()}><PlayIcon pause /></button>
            {:else if canPlay}
              <!-- Paused on this row, ▶ carries on (AU-13); on any other row it plays from there. -->
              <button class="playfrom" class:paused={here} aria-label={here ? `Carry on at row ${n}` : `Play from row ${n}`} title={here ? 'Carry on' : 'Play from here'}
                onclick={() => onPlayFrom(block.id)}><span class="n">{n}</span><span class="go"><PlayIcon /></span></button>
            {:else}
              <span>{n}</span>
            {/if}
            {#if was !== undefined}<span class="tag" title={by ? `${by.who} · ${at(Date.parse(by.when))}` : undefined}>{was ? 'Changed' : 'New'}</span>{/if}
            {#if by}
              <span class="by-who" data-hide>{by.who}</span>
              <button class="seen" aria-label="Seen, row {n}" title="Seen: clear this mark" onclick={() => visit?.onSeen(block.id)}>✓</button>
            {/if}
            <button class="add" aria-label="Comment on row {n}" title="Comment on this row"
              onclick={() => start({ row: block.id, field: 'dialogue', quote: '' })}>Comment</button>
          </div>
          {#each FIELDS as [field, name] (field)}
            {#snippet cell()}
              <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
              <p class="cell {field}" aria-label="{name}, row {n}" data-row={block.id} data-field={field}
                data-hide onmouseup={(e) => selecting(block.id, field, e.currentTarget)} onclick={goToQuote} onmousemove={hover}>{@html toHtml(text(block, field), kit.label)}</p>
            {/snippet}
            {#snippet content()}
              <!-- Who says the row (#221), above its dialogue; none is the narrator. -->
              {#if field === 'dialogue' && block.speaker}<div><p class="who" data-hide>{block.speaker}</p>{@render shown()}</div>{:else}{@render shown()}{/if}
            {/snippet}
            {#snippet shown()}
              {#if edits && was && text(was, field) !== text(block, field)}
                <!-- Show the edits (RV-4): the old text struck through above the new, as in History. -->
                <div class="edited"><p class="was {field}" aria-label="{name} before, row {n}" data-hide>{@html toHtml(text(was, field))}</p>{@render cell()}</div>
              {:else}
                {@render cell()}
              {/if}
            {/snippet}
            {#if shut.has(column(field))}
              <!-- A folded column (RV-23): a grey dot when the row has something there, as in Write. -->
              <span class="dot">{#if text(block, field)}<span title="{name} has something here">•</span>{/if}</span>
            {:else if field === 'dialogue' && (take || here)}
              <!-- The take under the dialogue, as in Write but only to listen (AU-9). -->
              <div class="spoken">
                {@render content()}
                {#if take}
                  <Take {take} dialogue={block.dialogue} n={n ?? 0} {sounding} note={timingNote(take, block.id, voice)} at={here ? player.at : voice.playing === block.id ? voice.at : 0}
                    onPlay={() => play(block.id)} />
                {:else}
                  <p class="waiting" role="status">
                    <span class="bar"><span style:width="{player.at * 100}%"></span></span>
                    No take yet · waiting its read time, {clock(player.steps[player.i].seconds)}
                  </p>
                {/if}
              </div>
            {:else}
              {@render content()}
            {/if}
          {/each}
          {#if flagged.get(block.id)}
            {@const flag = flagged.get(block.id)!}
            <p class="flag-note" aria-label="Flag, row {n}"><FlagIcon size={13} /><span>{#if flag.text}<span data-hide>{flag.text}</span>{:else}Flagged{/if}</span><span class="by" data-hide>{flag.who}</span></p>
          {/if}
        </div>
        {@render removedRows(block.id)}
      {/if}
    {/each}
    <!-- The storyboard timeline (SB-1), read only: a click on a block comments on its row. -->
    <Timeline {script} {dir} {voice} {player} {canPlay} readOnly bind:selected={block} {onCaption} {onPlayFrom} {onNotice}
      onComment={(row) => start({ row, field: 'dialogue', quote: '', on: 'timeline' })} />
  </div>

  <ReviewComments bind:this={comments} bind:drafts bind:openDraft bind:active={() => active, pick} {lit} playing={player.on ? player.row : ''} {dir} {notes} {notesRead} {ends} {me} rows={rowList} {numbers} {onAdd} {onApply}
    onShow={(row) => { const el = table?.querySelector(`[data-play="${row}"]`); if (el) bring(el); }} />
</div>
{#if card}
  <div class="cite-card" style:left="{card.x}px" style:top="{card.y}px">
    <CiteCard key={card.key} label={kit.label(card.key) ?? '[?]'} found={kit.find(card.key)} {root} />
  </div>
{/if}
<svelte:window onkeydown={(e) => e.key === 'Escape' && (card = null)} onscroll={() => (card = null)}
  onpointerdown={(e) => card && !(e.target as Element).closest?.('.cite-card, sup.cite') && (card = null)} />

<!-- Rows removed since the last review (RV-4): one grey struck line each, where they were. -->
{#snippet removedRows(after: string)}
  {#each removedAfter.get(after) ?? [] as row (row.id)}
    <p class="removed grid" style:grid-template-columns={grid}><span class="tag">Removed</span><span class="gone"><s>{#if plain(row.dialogue || row.onScreen || row.files.join(', '))}<span data-hide>{plain(row.dialogue || row.onScreen || row.files.join(', '))}</span>{:else}(empty row){/if}</s>{#if visitBy(row.id)}{' · '}<span data-hide>{visitBy(row.id)?.who}</span>{/if}</span></p>
  {/each}
{/snippet}

<style>
  .cite-card { position: fixed; z-index: 20; }
  .cell :global(sup.cite) { color: var(--accent); font-size: 0.72em; font-weight: 600; padding: 0 1px; cursor: pointer; }
  .sent { display: flex; gap: 12px; align-items: flex-start; margin: 0 0 20px; padding: 14px 16px; border: 1px solid #d6e0f7;
    border-radius: 10px; background: #f5f8fe; }
  .sent > div { flex: 1; min-width: 0; }
  .sent p { margin: 0; }
  .sent .from { margin-bottom: 4px; font-size: 13px; color: var(--muted); }
  .from b { color: var(--ink); font-weight: 600; }
  .message { font-size: 15px; line-height: 1.55; white-space: pre-wrap; overflow-wrap: anywhere; }
  .sent .fold, .sent-folded { flex: none; min-height: 44px; padding: 0 12px; border-radius: 8px; color: var(--accent); font-size: 13px; font-weight: 500; }
  .sent .fold { border: 0; background: none; }
  .sent-folded { display: block; margin: 0 0 20px; border: 1px solid #d6e0f7; background: #f5f8fe; }
  .review { display: flex; flex-wrap: wrap; gap: 32px; align-items: flex-start; }
  .script { position: relative; flex: 999 1 640px; min-width: 0; }
  .hint { margin: 0 0 20px; font-size: 14px; color: var(--muted); }
  /* Its columns are set on the element (`grid`), as a folded column is a thin strip. */
  .grid { display: grid; gap: 20px; padding: 0 12px; }
  .dot { text-align: center; color: #b8b8b8; }
  .head { position: sticky; top: var(--bar-h, 0px); z-index: 1; background: var(--ground); padding-top: 10px; padding-bottom: 10px; font-size: 13px;
    font-weight: 500; color: var(--muted); border-bottom: 1px solid var(--line); }
  .section { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; margin: 0; padding: 28px 12px 8px; font-size: 18px; font-weight: 600; border-bottom: 1px solid var(--line); }
  .time { font-size: 13px; font-weight: 400; color: var(--muted); font-variant-numeric: tabular-nums; }
  .row { align-items: start; padding-top: 20px; padding-bottom: 20px; border-bottom: 1px solid #f0f0f0; }
  .row.active { background: #f7f9fe; }
  /* Play the script (AU-9, as in Write): the row being played is tinted; its number turns into ▶ under the mouse. */
  .row.here { border-radius: 8px; background: #eef2fb; }
  .playfrom { margin: -4px -8px; padding: 4px 8px; border: 0; border-radius: 6px; background: none; color: inherit; font: inherit; }
  .playfrom:hover { background: #f0f0f0; color: var(--accent); }
  .playfrom .go, .row:hover .playfrom .n { display: none; }
  .row:hover .playfrom .go, .playfrom.paused .go { display: inline-flex; color: var(--accent); }
  .playfrom.paused .n { display: none; }
  .row.here .playfrom { color: var(--accent); }
  .spoken { min-width: 0; }
  .waiting { display: flex; align-items: center; gap: 8px; margin: 6px 0 0; font-size: 13px; color: var(--muted); }
  .bar { flex: 0 1 72px; height: 4px; border-radius: 2px; background: var(--line); overflow: hidden; }
  .bar span { display: block; height: 100%; background: #8a8a8a; }
  /* What's changed (RV-4): a blue bar at the row's edge, a grey one for a removed row. */
  .changes { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 12px; margin: 0 0 16px; padding: 4px 8px 4px 4px; border-radius: 8px; background: #eef2fb; font-size: 14px; }
  .changes.off { background: #f2f2f2; }
  .changes .what { flex: 1 1 300px; }
  .changes.off .what { color: var(--muted); }
  .what b { font-weight: 600; }
  .tick { display: inline-flex; align-items: center; gap: 8px; min-height: 44px; padding: 0 10px; cursor: pointer; }
  .tick input { width: 18px; height: 18px; margin: 0; accent-color: var(--accent); }
  .row.changed { box-shadow: inset 4px 0 0 var(--accent); }
  .tag { font-size: 11px; font-weight: 600; color: var(--accent-dark); }
  .removed { align-items: center; margin: 0; padding-top: 8px; padding-bottom: 8px; border-bottom: 1px solid #f0f0f0; box-shadow: inset 4px 0 0 #9a9a9a; }
  .removed .tag { color: var(--muted); }
  .removed .gone { grid-column: 2 / -1; font-size: 14px; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  /* Changed since you last looked (RV-15): who, and ✓ Seen, under the tag; the row stepped to is tinted. */
  .by-who { margin-top: -4px; max-width: 56px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 11px; }
  .seen { width: 26px; height: 24px; margin-left: -4px; padding: 0; border: 1px solid #c9d5f2; border-radius: 6px; background: #fff; color: var(--accent); font-size: 13px; }
  .seen:hover { border-color: var(--accent); }
  .row.visit-on { background: #f5f8fe; }
  .folded { margin: 0; padding: 8px 12px; border-bottom: 1px solid #f0f0f0; font-size: 13px; color: var(--muted); }
  .edited { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
  .was { margin: 0; line-height: 1.55; white-space: pre-wrap; color: #8a2b2b; text-decoration: line-through; }
  .edited .cell { color: #1b6b3e; }
  .flag-note { grid-column: 2 / -1; display: flex; align-items: center; gap: 8px; margin: 0; padding: 6px 12px; border-radius: 8px;
    background: #fff7ed; color: var(--flag); font-size: 13px; }
  .flag-note .by { margin-left: auto; font-size: 12px; }
  .num { display: flex; flex-direction: column; align-items: flex-start; gap: 6px; font-size: 13px; color: var(--muted); padding-top: 3px; }
  .add { padding: 2px 6px; margin-left: -6px; border: 0; border-radius: 6px; background: none; color: var(--muted); font-size: 12px; opacity: 0; }
  .row:hover .add, .add:focus { opacity: 1; }
  .add:hover { background: #f0f0f0; color: var(--ink); }
  .cell { margin: 0; line-height: 1.55; white-space: pre-wrap; }
  .cell:global(.quoted) { cursor: pointer; } /* over a comment's words: a click goes to its card (RV-29) */
  .dialogue { font-size: 17px; }
  .who { margin: 0 0 2px; font-size: 12px; font-weight: 600; letter-spacing: 0.04em; text-transform: uppercase; color: var(--muted); }
  .on_screen { font-size: 15px; color: #3d3d3d; }
  .files { font-size: 13px; color: #3d3d3d; }
  .cell :global(a) { color: var(--accent); }
  .cell :global(s) { color: #8a8a8a; }
</style>
