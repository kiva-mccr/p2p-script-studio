<script lang="ts" module>
  import type { Before } from '../lib/camebefore';
  // Kept by the comment box for the open draft, so the list stays as it is when a comment becomes a suggestion.
  export type Seen = { open: boolean; row: boolean; found: Before | null };
</script>

<script lang="ts">
  import { cameBefore, tally, type Step } from '../lib/camebefore';
  import type { Field, Thread } from '../lib/comments';
  import type { Version } from '../lib/history';
  import type { ColumnChange } from '../lib/rowchange';
  import { glide } from '../lib/glide';
  import { flatQuotes, linkWords } from '../lib/replyquote';
  import { day } from '../lib/when';
  import { wordChanges } from '../lib/wordchanges';
  import IcChevronDown from '@lucide/svelte/icons/chevron-down';
  import IcChevronRight from '@lucide/svelte/icons/chevron-right';
  import Icon from './Icon.svelte';
  import PersonDot from './PersonDot.svelte';
  import Spin from './Spin.svelte';

  // "What came before" (CM-14, the user's picks: a list on a line, in the comment and suggestion boxes): every change
  // of the selected words, or of the whole row, newest first, with who, how and why.
  let {
    seen,
    cell,
    row,
    field,
    quote,
    threads,
    past,
    chosen,
    onPick,
  }: {
    seen: Seen;
    cell: string; // the cell as it reads now (plain)
    row: string;
    field: Field;
    quote: string; // the selected words ('' for a comment on the whole row)
    threads: Thread[]; // every comment and suggestion, settled ones too
    past: () => Promise<Version[]>; // this line's versions, oldest first: read only when the list is opened
    chosen?: string; // the suggestion's new words (none in a comment)
    onPick: (words: string) => void;
  } = $props();

  async function toggle() {
    seen.open = !seen.open;
    const mine = seen; // the box may move to other words while History is read
    if (mine.open && !mine.found) mine.found = cameBefore(await past().catch(() => []), threads, row, field, cell, quote);
  }

  const words = $derived(seen.row ? null : (seen.found?.words ?? null));
  const steps = $derived<Step[]>(words ?? seen.found?.row ?? []);
  const sum = $derived(tally(steps));
  // The ring: the wording in the box, else how it reads now.
  const ring = $derived(Math.max(0, chosen === undefined || !words ? 0 : words.findIndex((w) => w.pick === chosen)));
  const names = (text: string) => text.split('\n').filter((n) => n.trim());
  const span = $derived(sum.from && day(sum.from) !== day(sum.to) ? `${day(sum.from)} to ${day(sum.to)}` : sum.to && day(sum.to));
</script>

{#snippet marked(was: string, now: string, around: number)}
  {@const html = wordChanges(was, now, around)}
  <!-- No use:math needed: wordChanges gives null for a line holding an equation, which then shows as its words. -->
  <span class="marked" data-hide>{#if html}{@html html}{:else}{#if was.trim()}<del>{was}</del>{' '}{/if}{#if now.trim()}<ins>{now}</ins>{/if}{/if}</span>
{/snippet}

{#snippet column(c: ColumnChange)}
  <span class="col"><span class="name">{c.name}</span>{' '}{#if c.key === 'files'}<span class="marked" data-hide>{#each names(c.was).filter((n) => !names(c.now).includes(n)) as n (n)}<del>{n}</del>{' '}{/each}{#each names(c.now).filter((n) => !names(c.was).includes(n)) as n (n)}<ins>{n}</ins>{' '}{/each}</span>{:else}{@render marked(c.was, c.now, 3)}{/if}</span>
{/snippet}

{#snippet story(s: Step)}
  {@const when = s.when ? day(s.when) : ''}
  {#each s.causes as c (c.id)}
    <span class="by">{#if c.kind === 'suggestion'}<PersonDot name={c.who} size="s" /> <span data-hide>{c.who}</span>’s suggestion{#if c.by}, accepted by <span data-hide>{c.by}</span>{/if}{:else}{@render saver(s.who)}After <span data-hide>{c.who}</span>’s comment{/if}{` · `}<span class="when">{when}</span></span>
    {#if c.why}<span class="reason" data-hide>{linkWords(flatQuotes(c.why))}</span>{/if}
  {:else}
    <span class="by">{@render saver(s.who, !s.how)}{s.how}{#if when}{` · `}<span class="when">{when}</span>{/if}</span>
  {/each}
{/snippet}

{#snippet saver(who: string, alone = false)}
  {#if who}{#if !who.includes(' and ')}<PersonDot name={who} size="s" />{' '}{/if}<span data-hide>{who}</span>{alone ? '' : ' · '}{/if}
{/snippet}

<div class="before">
  <button class="link open" type="button" aria-expanded={seen.open} onclick={toggle}><Icon of={seen.open ? IcChevronDown : IcChevronRight} /> What came before</button>
  {#if seen.open}
    {#if !seen.found}
      <p class="quiet"><Spin />Reading History…</p>
    {:else}
      <p>{#if sum.times}<b>Changed {sum.times === 1 ? 'once' : `${sum.times} times`}{#if sum.people.length === 1}{' by '}<span data-hide>{sum.people[0]}</span>{:else if sum.people.length}{` by ${sum.people.length} people`}{/if}</b>{span ? `, ${span}` : ''}.{#if sum.review}{' '}{sum.times === 1 ? 'It' : sum.review} came from a review.{/if}{:else if words}These words haven’t changed.{:else}This row hasn’t changed.{/if}</p>
      {#if seen.found.words}
        <div class="switch" role="group" aria-label="What to show">
          <button type="button" aria-pressed={!seen.row} onclick={() => (seen.row = false)}>These words</button>
          <button type="button" aria-pressed={seen.row} onclick={() => (seen.row = true)}>Whole row</button>
        </div>
      {/if}
      {#if steps.length}
        <ol aria-label="What came before" {@attach glide}>
          {#if words}
            {#each words as w, i (w.id)}
              {@const pick = i || chosen !== undefined ? w.pick : null}
              <li class:on={i === ring}>
                {#snippet said()}
                  <span class="said">{#if w.first}<span data-hide>{w.now}</span>{:else}{@render marked(w.was, w.now, 0)}{/if}{#if !i}{' '}<span class="now">now</span>{/if}</span>
                  {@render story(w)}
                {/snippet}
                {#if pick !== null}<button class="step" type="button" aria-current={i === ring} onclick={() => onPick(pick)}>{@render said()}</button>
                {:else}<div class="step">{@render said()}</div>{/if}
              </li>
            {/each}
          {:else}
            {#each seen.found.row as r, i (r.id)}
              <li class:on={i === ring}><div class="step">
                <span class="said">{#each r.columns as c (c.key)}{@render column(c)}{:else}Row written{/each}{#if !i}{' '}<span class="now">now</span>{/if}</span>
                {@render story(r)}
              </div></li>
            {/each}
          {/if}
        </ol>
      {/if}
    {/if}
  {/if}
</div>

<style>
  .before { display: flex; flex-direction: column; gap: 8px; font-size: var(--text-m); }
  .open { align-self: flex-start; gap: 4px; padding-left: 0; font-size: var(--text-m); }
  p { margin: 0; }
  .quiet { color: var(--muted); }
  .switch { display: flex; gap: 2px; padding: 3px; border-radius: var(--radius-l); background: var(--tray); align-self: flex-start; }
  .switch button { min-height: 32px; padding: 0 12px; border: 0; border-radius: var(--radius-m); background: none; color: var(--muted); font-size: var(--text-m); }
  .switch button[aria-pressed='true'] { background: var(--white); color: var(--ink); box-shadow: var(--shadow-1); }
  /* Its own scroll: the box is above the comments' scroll, so a long list would push them off the page. */
  ol { list-style: none; margin: 0; padding: 2px 0; max-height: min(320px, 26vh); overflow-y: auto; overscroll-behavior: contain; }
  li { position: relative; padding-left: 24px; }
  /* The line, from the first dot to the last, and the dots. */
  li::before { content: ''; position: absolute; left: 8px; top: 0; bottom: 0; width: 2px; background: var(--accent); }
  li:first-child::before { top: 16px; }
  li:last-child::before { bottom: auto; height: 16px; }
  li:only-child::before { display: none; }
  li::after { content: ''; position: absolute; left: 4px; top: 12px; width: 10px; height: 10px; border-radius: var(--round); background: var(--accent); }
  li.on::after { box-shadow: 0 0 0 3px var(--lit); }
  .step { display: block; box-sizing: border-box; width: 100%; padding: 6px 8px; border: 0; border-radius: var(--radius-m); background: none; color: var(--ink); text-align: left; font: inherit; overflow-wrap: anywhere; }
  button.step { cursor: pointer; }
  button.step:hover { background: var(--tray); }
  button.step[aria-current='true'] { background: var(--accent-tint); }
  .said, .by, .col { display: block; line-height: 1.5; }
  .col:not(:has(+ .col)) { display: inline; }
  .name, .by { font-size: var(--text-s); color: var(--muted); }
  .when { white-space: nowrap; }
  .reason { display: block; margin: 2px 0 4px; padding-left: 8px; border-left: 2px solid var(--line-strong); font-size: var(--text-s); }
  .now { padding: 1px 7px; border-radius: var(--radius-xl); background: var(--ink); color: var(--white); font-size: var(--text-xs); }
  /* As History's marks (UI-6). */
  .marked :global(del) { padding: 0 2px; border-radius: var(--radius-s); color: var(--removed); background: color-mix(in srgb, var(--removed) 10%, transparent); }
  .marked :global(ins) { padding: 0 2px; border-radius: var(--radius-s); color: var(--added); background: var(--added-bg); text-decoration: none; }
</style>
