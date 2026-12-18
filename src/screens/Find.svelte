<script lang="ts">
  import Icon from './Icon.svelte';
  import IcArrowDown from '@lucide/svelte/icons/arrow-down';
  import IcArrowUp from '@lucide/svelte/icons/arrow-up';
  import IcX from '@lucide/svelte/icons/x';
  import { opens } from '../lib/opening.svelte';
  import { floor } from '../lib/floor';
  import { reveal } from '../lib/reveal';
  import { draw, writeRows } from '../lib/rowwindow.svelte';
  import { tick, untrack } from 'svelte';
  import { before, findAll, rangesAt, replaceAll, replaceOne, type Field, type Spot, type TitleMark } from '../lib/find';
  import type { Script } from '../lib/script';
  import type { Seek } from '../lib/route';

  // The find and replace bar in Write (AP-32, board 44). Matches are marked in the formatted text with CSS highlights;
  // section titles are boxes, which highlights can't reach, so their matches go back to Write (`titles`), by block.
  // onUnfold: a match is in a folded column. onDeleted: Replace all, for the Undo bar.
  // findOnly: a published script (YT-1c), so Replace is left out. seek: words found by the script list's search (IM-2):
  // the bar takes them (once: onSought) and goes to their first match in that row, or to the row itself when Find
  // can't see them there (a file's name).
  let { script, table, seek = null, onSought = () => {}, titles = $bindable(), findOnly = false, onUnfold, onChange, onDeleted, onClose }: {
    script: Script; table: HTMLElement | undefined; seek?: Seek | null; onSought?: () => void; findOnly?: boolean;
    titles: Map<number, TitleMark[]>;
    onUnfold: (field: Exclude<Field, 'title'>) => void; onChange: () => void; onDeleted: (what: string) => void; onClose: () => void;
  } = $props();
  opens('panel: Find');

  let query = $state('');
  let typed = $state('');
  let matchCase = $state(false);
  let wholeWords = $state(false);
  let cur = $state(0);
  let box = $state<HTMLInputElement>();

  const options = $derived({ matchCase, wholeWords });
  const spots = $derived(findAll(script.blocks, query, options));
  const at = $derived(spots.length ? Math.min(cur, spots.length - 1) : -1);
  const count = $derived(!query ? '' : spots.length ? `${at + 1} of ${spots.length}` : 'No matches');

  $effect(() => {
    if (!seek) return;
    const to = seek;
    untrack(async () => {
      onSought(); // taken once: the next Ctrl+F opens the bar as usual
      query = to.words;
      const block = script.blocks.findIndex((b) => b.type === 'row' && b.id === to.row);
      const first = spots.findIndex((s) => s.block === block);
      if (first >= 0 || block < 0) return void ((cur = Math.max(first, 0)), show());
      await draw(block);
      const el = table?.querySelector(`[data-block="${block}"]`);
      if (el) void reveal(el);
    });
  });

  // Ctrl+F with the bar already open but the cursor elsewhere comes back here.
  export function focus() {
    box?.focus();
    box?.select();
  }
  $effect(() => focus());

  const shown = (spot: Spot) => {
    const block = `[data-block="${spot.block}"]`;
    if (spot.field === 'title') return table?.querySelector<HTMLElement>(`${block} .section-title`);
    if (spot.field === 'files') return table?.querySelectorAll(`${block} .files .chip`)[spot.line]?.querySelector<HTMLElement>('a, .words');
    return table?.querySelector<HTMLElement>(`${block} ${spot.field === 'dialogue' ? '.dialogue' : '.screen'} .shown`);
  };

  // The matches by field ("block field line"), in reading order: each field's text is found and read once (AR-10b).
  const fields = $derived.by(() => {
    const by = new Map<string, number[]>();
    spots.forEach((s, i) => {
      if (s.field === 'title') return;
      const key = `${s.block} ${s.field} ${s.line}`;
      by.set(key, [...(by.get(key) ?? []), i]);
    });
    return by;
  });
  // Each drawn field's marks, kept while its drawn text and its matches stay the same (as lib/quotemarks.ts does).
  type Kept = { el: HTMLElement; first: Node | null; text: string; at: string; ranges: (StaticRange | null)[] };
  let kept = new Map<string, Kept>();

  // Section titles are boxes, which highlights can't reach: their matches go back to Write, by block.
  $effect(() => {
    const found = new Map<number, TitleMark[]>();
    spots.forEach((s, i) => {
      if (s.field === 'title') found.set(s.block, [...(found.get(s.block) ?? []), { start: s.start, end: s.end, on: i === at }]);
    });
    titles = found;
  });

  // The marks, again whenever the matches, the one you're on, the drawn text or the rows drawn change. A row far
  // from the screen is a box (lib/rowwindow.md): its marks come when it is drawn.
  $effect(() => {
    const [list, by, on] = [spots, fields, at];
    void JSON.stringify(script.blocks); // the fields' text, and so what is drawn
    const rows = script.blocks.map((b) => (b.type === 'row' && writeRows.isFar(b.id) ? null : b));
    tick().then(() => {
      const now = new Map<string, Kept>();
      const marks: StaticRange[] = [];
      const onMark: StaticRange[] = [];
      for (const [key, ids] of by) {
        if (!rows[list[ids[0]].block]) continue;
        const el = shown(list[ids[0]]);
        if (!el) continue;
        const text = el.textContent ?? '';
        const spans = ids.map((i) => [list[i].start, list[i].end] as [number, number]);
        const was = kept.get(key);
        const sig = spans.join();
        const field = was && was.el === el && was.first === el.firstChild && was.text === text && was.at === sig
          ? was
          : { el, first: el.firstChild, text, at: sig, ranges: rangesAt(el, spans) };
        now.set(key, field);
        field.ranges.forEach((range, k) => range && (ids[k] === on ? onMark : marks).push(range));
      }
      kept = now;
      // Above the comments' marks (priority 0), which are yellow too and hid a match in a quote (#215).
      const [all, here] = [new Highlight(...marks), new Highlight(...onMark)];
      [all.priority, here.priority] = [1, 2];
      CSS.highlights.set('find', all);
      CSS.highlights.set('find-on', here);
    });
  });
  $effect(() => () => {
    ['find', 'find-on'].forEach((name) => CSS.highlights.delete(name));
    titles = new Map();
  });

  // Brings the match you're on into view (opening its column if folded), under the bar and the column headings.
  async function show() {
    const spot = spots[at];
    if (!spot) return;
    if (spot.field !== 'title') onUnfold(spot.field);
    await tick();
    await draw(spot.block); // a far row is a box until drawn (CR-10)
    const el = shown(spot);
    if (!el) return;
    const { top, bottom } = el.getBoundingClientRect();
    const block = el.closest('[data-block]');
    if (block && (top < 160 || bottom > floor())) void reveal(block);
  }

  function step(by: number) {
    if (!spots.length) return;
    cur = (at + by + spots.length) % spots.length;
    show();
  }

  function search() {
    cur = 0;
    show();
  }

  // Replace changes the match you're on and goes to the next one, never into the words just put in.
  function replace() {
    const spot = spots[at];
    if (!spot) return;
    const words = replaceOne(script.blocks, spot, typed, matchCase);
    onChange();
    const past = { ...spot, start: spot.start + words.length };
    const next = findAll(script.blocks, query, options).findIndex((s) => !before(s, past));
    cur = Math.max(next, 0);
    show();
  }

  function all() {
    if (!spots.length) return;
    const done = replaceAll(script.blocks, query, typed, options);
    const rows = spots.every((s) => s.field !== 'title');
    onDeleted(done.count === 1 ? 'Replaced 1.' : `Replaced ${done.count} in ${done.blocks} ${rows ? (done.blocks === 1 ? 'row' : 'rows') : 'places'}.`);
    onChange();
  }

  function keys(e: KeyboardEvent, enter: () => void) {
    if (e.key === 'Escape') return (e.preventDefault(), onClose());
    if (e.key !== 'Enter') return;
    e.preventDefault();
    enter();
  }
</script>

<div class="find" role="search" aria-label="Find and replace">
  <label>Find <input bind:this={box} bind:value={query} oninput={search} onkeydown={(e) => keys(e, () => step(e.shiftKey ? -1 : 1))} aria-label="Find" /></label>
  <span class="count" class:none={count === 'No matches'} role="status">{count}</span>
  <button class="icon" aria-label="Previous match" title="Previous (Shift+Enter)" disabled={!spots.length} onclick={() => step(-1)}><Icon of={IcArrowUp} /></button>
  <button class="icon" aria-label="Next match" title="Next (Enter)" disabled={!spots.length} onclick={() => step(1)}><Icon of={IcArrowDown} /></button>
  <button class="toggle" aria-pressed={matchCase} onclick={() => ((matchCase = !matchCase), search())}>Match case</button>
  <button class="toggle" aria-pressed={wholeWords} onclick={() => ((wholeWords = !wholeWords), search())}>Whole words</button>
  <span class="split"></span>
  {#if !findOnly}
  <label>Replace with <input bind:value={typed} onkeydown={(e) => keys(e, replace)} aria-label="Replace with" /></label>
  <button disabled={!spots.length} onclick={replace}>Replace</button>
  <button disabled={!spots.length} onclick={all}>Replace all</button>
  {/if}
  <button class="icon close" aria-label="Close find" title="Close (Esc)" onclick={onClose}><Icon of={IcX} /></button>
</div>

<style>
  .find { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 0 -8px 8px; padding: 10px 8px;
    border-bottom: 1px solid var(--line); background: var(--surface); }
  label { display: flex; align-items: center; gap: 8px; font-size: var(--text-m); color: var(--muted); }
  input { width: 200px; height: 36px; box-sizing: border-box; padding: 0 10px; border: 1px solid var(--faint); border-radius: var(--radius-l); font: inherit; font-size: var(--text-l); color: var(--ink); background: var(--white); }
  .count { min-width: 76px; font-size: var(--text-m); color: var(--muted); }
  .count.none { color: var(--danger); }
  button { min-height: 36px; padding: 0 12px; border: 1px solid var(--line-strong); border-radius: var(--radius-l); background: var(--white); color: var(--ink); font-size: var(--text-l); font-weight: 500; }
  button:disabled { color: var(--faint); }
  .icon { width: 36px; padding: 0; }
  .toggle { padding: 0 10px; font-size: var(--text-m); }
  .toggle[aria-pressed='true'] { border-color: var(--accent); background: var(--accent-tint); }
  .split { width: 1px; height: 24px; margin: 0 4px; background: var(--line-strong); }
  .close { margin-left: auto; }
</style>
