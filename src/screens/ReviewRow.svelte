<script lang="ts" module>
  import { tourStep } from '../lib/tour';

  // This part's own cards in the guided tour (TR-1, lib/tour.md): the tour is made of what the screens declare.
  tourStep('review', 30, { target: 'review-row', demo: 'select', title: 'Select text to comment', text: 'Select any words, or double-click one, and the comment box opens on them: comment, or suggest new words. Comment on a row works too.' });
</script>

<script lang="ts">
  import { tick } from 'svelte';
  import { fieldText as text, type Field, type Flag } from '../lib/comments';
  import type { Column, Folds } from '../lib/folds.svelte';
  import { renderMath, toHtml } from '../lib/format';
  import type { Player } from '../lib/play.svelte';
  import { reviewRows } from '../lib/rowwindow.svelte';
  const { near } = reviewRows;
  import type { Row } from '../lib/script';
  import { shown as asShown } from '../lib/shown';
  import { grow } from '../lib/slide';
  import type { CiteKit } from '../lib/cite';
  import { timingNote } from '../lib/spoken';
  import { clock } from '../lib/time';
  import type { VoiceOver } from '../lib/voice.svelte';
  import { at } from '../lib/when';
  import FilePreviews from './FilePreviews.svelte';
  import FlagIcon from './FlagIcon.svelte';
  import PlayIcon from './PlayIcon.svelte';
  import Take from './Take.svelte';

  // One row of Review (mock-up 4): its number (▶ while the script can play), RV-4's and RV-15's marks, Comment, the
  // three columns to read (or a dot for a folded one), the take to listen to, and the flag's note.
  let { dir, block, n, named = null, grid, shut, kit, was, by, stepped, edits, active, flag, voice, player, canPlay, growing, onPick, onPlay, onPlayFrom, onSeen, onComment, onSelect, onQuote, onHover, onShown }: {
    dir: FileSystemDirectoryHandle; // the script's folder: the files' previews are read from it
    block: Row;
    n: number;
    named?: string | null; // the speaker's dot colour where the row names its speaker (UI-4, lib/whoshown.ts), else null
    grid: string; // the grid's columns, as the heading has them
    shut: Folds; // the columns folded away (RV-23)
    kit: CiteKit; // citations' marks (AP-8)
    was: Row | null | undefined; // changed since the last review or look: the row as it was (null: new); undefined: not changed
    by?: { who: string; when: string }; // who changed it last (RV-15), with ✓ Seen
    stepped: boolean; // the changed row the bar's ‹ › stepped to
    edits: boolean; // Show the edits
    active: boolean; // the card being read is on this row
    flag?: Flag;
    voice: VoiceOver;
    player: Player;
    canPlay: boolean;
    growing: () => boolean; // shown again (Only changed rows off): grows in; drawn as it comes near the screen: doesn't
    onPick: (e: MouseEvent) => void; // a click on the row: the playhead goes to it
    onPlay: () => void; // its take's ▶
    onPlayFrom: (id: string) => void;
    onSeen: () => void;
    onComment: () => void;
    onSelect: (field: Field, cell: HTMLElement) => void; // a mouseup in a cell: words selected, or none
    onQuote: (e: MouseEvent & { currentTarget: HTMLElement }) => void; // a click on a cell: a quote's words or a citation
    onHover: (e: MouseEvent & { currentTarget: HTMLElement }) => void;
    onShown: () => void; // its cells were drawn again (and their equations): the quotes in them are looked for
  } = $props();

  const FIELDS: [Field, string][] = [['dialogue', 'Dialogue'], ['on_screen', 'On screen'], ['files', 'Images & files']];
  const column = (field: Field): Column => (field === 'on_screen' ? 'screen' : field);
  const take = $derived(voice.takes[block.id]);
  const here = $derived(player.row === block.id);
  const sounding = $derived(here && player.on);

  let row = $state<HTMLElement>();
  $effect(() => {
    void [FIELDS.map(([field]) => text(block, field)), was, edits, shut.folded, kit]; // each draws the cells again
    tick().then(() => row && renderMath(row)).then(onShown);
  });
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="row grid" bind:this={row} onclick={onPick} class:active style:grid-template-columns={grid} class:changed={was !== undefined} class:visit-on={stepped} class:here
  {@attach near} data-row={block.id} data-play={block.id} data-visit={by ? block.id : undefined} data-tour="review-row" in:grow={{ duration: growing() ? 180 : 0 }}>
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
      <button class="seen" aria-label="Seen, row {n}" title="Seen: clear this mark" onclick={onSeen}>✓</button>
    {/if}
    <button class="add" aria-label="Comment on row {n}" title="Comment on this row" onclick={onComment}>Comment</button>
  </div>
  {#each FIELDS as [field, name] (field)}
    {#snippet cell()}
      <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
      <p class="cell {field}" aria-label="{name}, row {n}" data-row={block.id} data-field={field}
        data-hide onmouseup={(e) => onSelect(field, e.currentTarget)} onclick={onQuote} onmousemove={onHover}>{@html toHtml(text(block, field), kit.label)}</p>
    {/snippet}
    {#snippet content()}
      <!-- Who says the row (#221), above its dialogue where the speaker changes (UI-4, lib/whoshown.ts), with their dot. The files' previews above their names, as
           big as in Write (Kiva, 2026-12-10); timeline-only files keep just their name, as Write folds them away. -->
      {#if field === 'dialogue' && named}<div><p class="who"><span class="tint" aria-hidden="true" style:background={named}></span><span data-hide>{block.speaker}</span></p>{@render shown()}</div>
      {:else if field === 'files'}<div><FilePreviews {dir} files={asShown(block).files.filter((f) => !f.timeline)} />{@render shown()}</div>
      {:else}{@render shown()}{/if}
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
          <Take {take} dialogue={block.dialogue} {n} {sounding} note={timingNote(take, block.id, voice)} at={here ? player.at : 0}
            {onPlay} />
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
  {#if flag}
    <p class="flag-note" aria-label="Flag, row {n}"><FlagIcon size={13} /><span>{#if flag.text}<span data-hide>{flag.text}</span>{:else}Flagged{/if}</span><span class="by" data-hide>{flag.who}</span></p>
  {/if}
</div>

<style>
  /* Review says why an equation can't be read (EQ-1); a pseudo-element, so quotes and Find never see it. */
  .cell :global(.math.bad)::after { content: ' (' attr(data-why) ')'; display: inline-block; text-decoration: none; color: var(--danger); font-size: var(--text-m); }
  .cell :global(sup.cite) { color: var(--accent); font-size: 0.72em; font-weight: 600; padding: 0 1px; cursor: pointer; }
  /* Its columns are set on the element (`grid`), as a folded column is a thin strip. */
  .grid { display: grid; gap: 20px; padding: 0 12px; }
  .dot { text-align: center; color: var(--faint); }
  .row { align-items: start; padding-top: 20px; padding-bottom: 20px; border-bottom: 1px solid var(--tray); }
  .row.active { background: var(--accent-tint); }
  /* Play the script (AU-9, as in Write): the row being played is tinted; its number turns into ▶ under the mouse. */
  .row.here { border-radius: var(--radius-l); background: var(--accent-tint); }
  .playfrom { margin: -4px -8px; padding: 4px 8px; border: 0; border-radius: var(--radius-m); background: none; color: inherit; font: inherit; }
  .playfrom:hover { background: var(--tray); color: var(--accent); }
  .playfrom .go, .row:hover .playfrom .n { display: none; }
  .row:hover .playfrom .go, .playfrom.paused .go { display: inline-flex; color: var(--accent); }
  .playfrom.paused .n { display: none; }
  .row.here .playfrom { color: var(--accent); }
  .spoken { min-width: 0; }
  .waiting { display: flex; align-items: center; gap: 8px; margin: 6px 0 0; font-size: var(--text-m); color: var(--muted); }
  .bar { flex: 0 1 72px; height: 4px; border-radius: var(--radius-s); background: var(--line); overflow: hidden; }
  .bar span { display: block; height: 100%; background: var(--faint); }
  /* What's changed (RV-4): a blue bar at the row's edge. */
  .row.changed { box-shadow: inset 4px 0 0 var(--accent); }
  .tag { font-size: var(--text-xs); font-weight: 600; color: var(--accent-dark); }
  /* Changed since you last looked (RV-15): who, and ✓ Seen, under the tag; the row stepped to is tinted. */
  .by-who { margin-top: -4px; max-width: 56px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: var(--text-xs); }
  .seen { width: 26px; height: 24px; margin-left: -4px; padding: 0; border: 1px solid var(--accent-line); border-radius: var(--radius-m); background: var(--white); color: var(--accent); font-size: var(--text-m); }
  .seen:hover { border-color: var(--accent); }
  .row.visit-on { background: var(--accent-tint); }
  .edited { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
  .was { margin: 0; line-height: 1.55; white-space: pre-wrap; color: var(--removed); text-decoration: line-through; }
  .edited .cell { color: var(--added); }
  .flag-note { grid-column: 2 / -1; display: flex; align-items: center; gap: 8px; margin: 0; padding: 6px 12px; border-radius: var(--radius-l);
    background: var(--flag-tint); color: var(--flag); font-size: var(--text-m); }
  .flag-note .by { margin-left: auto; font-size: var(--text-s); }
  .num { display: flex; flex-direction: column; align-items: flex-start; gap: 6px; font-size: var(--text-m); color: var(--muted); padding-top: 3px; }
  .add { padding: 2px 6px; margin-left: -6px; border: 0; border-radius: var(--radius-m); background: none; color: var(--muted); font-size: var(--text-s); opacity: 0; }
  .row:hover .add, .add:focus { opacity: 1; }
  .add:hover { background: var(--tray); color: var(--ink); }
  .cell { margin: 0; line-height: 1.55; white-space: pre-wrap; }
  .cell:global(.quoted) { cursor: pointer; } /* over a comment's words: a click goes to its card (RV-29) */
  .dialogue { font-size: var(--text-3xl); }
  .tint { flex: none; width: 7px; height: 7px; border-radius: var(--round); }
  .who { display: flex; align-items: center; gap: 6px; margin: 0 0 2px; font-size: var(--text-s); font-weight: 600; letter-spacing: 0.04em; text-transform: uppercase; color: var(--muted); }
  .on_screen { font-size: var(--text-l); color: var(--ink-2); }
  .files { font-size: var(--text-m); color: var(--ink-2); }
  .cell :global(a) { color: var(--accent); }
  .cell :global(s) { color: var(--faint); }
</style>
