<script lang="ts" module>
  import { tourStep } from '../lib/tour';

  // Meet the helpers' card for joining (HP-9), shown on History itself (TR-4, the user: "helpers 7 and 8 both don't show
  // you the pages they are on"): Tour.svelte loads this file when the helpers part starts, so the card is counted.
  // History's own tour starts with the drawing (TR-6, the user: "the tour of history doesn't even include the graph").
  tourStep('history', 4, { target: 'tree', title: 'The timeline of saves', text: 'Every save is a dot, oldest on the left. A line of its own is a branch: a copy split off to try something. Pills like r1 and w1 are sends for review and official versions.' });
  tourStep('history', 6, { target: 'ring', title: 'The yellow ring', text: 'The ring is the version you\'re looking at. Click a dot to look at it; drag the ring onto a dot to go there and work from it. "You are here" marks your own newest save.' });
  tourStep('helpers', 90, { helper: 'join', tab: 'history', sign: '.signs .base', title: 'Join versions in History', text: 'The filled dot grows under the pointer: drag it onto another version to join the two.' });
</script>

<script lang="ts">
  import IcPencil from '@lucide/svelte/icons/pencil';
  import IcTrash from '@lucide/svelte/icons/trash-2';
  import IcMinus from '@lucide/svelte/icons/minus';
  import Icon from './Icon.svelte';
  import PersonDot from './PersonDot.svelte';
  import IcPlus from '@lucide/svelte/icons/plus';
  import { click, double } from '../lib/clicks';
  import { at as clock } from '../lib/when';
  import { seriesOf, touched, type Version } from '../lib/history';
  import { fold, glides, layout, MAIN, newest, preview, roomFor, rowsLabel, tree } from '../lib/tree';
  import type { Snippet } from 'svelte';
  import { helpers } from '../lib/helpers.svelte';
  import { crowding } from '../lib/crowding';
  import { grows, PanZoom, ZOOM_MOST } from '../lib/panzoom.svelte';

  let {
    versions,
    lit,
    joining,
    landing,
    apart,
    named,
    branch,
    reviewing,
    current: newestMine,
    me,
    title,
    onLight,
    onBase,
    onGo,
    onRename,
    removable,
    onRemove,
    bar,
  }: {
    versions: Version[]; // newest first, as History has them
    lit: number[]; // the lit versions, the base first
    joining: boolean; // a join from the base would land on its line: preview it
    landing: boolean; // Join Lines was pressed: the preview plays the join (the lines glide in, the new dot pops)
    apart: string | undefined; // Split Off, or a join from an older dot, would start a line with this name from the base: preview it (HI-4c)
    named: Map<string, { name: string; who: string; closed?: string }>; // the named branches, by id
    branch: string; // the branch this person works in: '' is script.md
    reviewing: string | undefined; // the branch out for review (HI-4d), once the script has named branches
    current: number; // the newest version of that branch
    me: string; // this person's name, for their dot on "You are here"
    title: (i: number) => string;
    onLight: (i: number) => void; // a click on a dot: lights it, or turns it off
    onBase: (i: number) => void; // the base's ring dropped on a dot
    onGo: (branch: string) => void; // a click on another line's name: work in it
    onRename: (branch: string, typed: string) => void; // an open branch's name edited in place
    removable: Set<string>; // branches that hold only their split (HI-9): a bin beside the pencil deletes them
    onRemove: (branch: string) => void;
    bar: Snippet; // what is said and offered above the timeline
  } = $props();

  const SHOWN = 40; // dots drawn
  const TALL = 240; // px: the box is at least this high, the drawing in its middle, so there is room to zoom into
  const READ = 120; // versions looked at to make them: each one's rows are read
  let width = $state(0);

  const oldestFirst = $derived([...versions].reverse());
  const whole = $derived(tree(oldestFirst, named, branch));
  const recent = $derived(newest(whole, READ));

  // The rows each save changed, against the save it was made from (only the rows the two differ in are read, AR-2).
  // Only plain edits fold into the dot before.
  const rows = $derived(recent.tree.nodes.map((x, k) => {
    const v = oldestFirst[recent.start + k];
    const from = whole.nodes[recent.start + k].from;
    return x.kind === 'pill' || from < 0 ? null : { ...touched(oldestFirst[from].text, v.text), folds: v.kind === 'edit' };
  }));
  // A plain edit that only changed how the video looks is a tick (HI-5).
  const folded = $derived(fold(recent.tree, rows.map((r) => (r?.folds ? r.ids : null)), rows.map((r) => !!r?.folds && r.style)));
  const cut = $derived(newest(folded.tree, SHOWN));
  // The saves a dot stands for, as places in `versions`, oldest first; a click picks the newest.
  const saves = $derived(folded.members.slice(cut.start).map((list) => list.map((m) => versions.length - 1 - recent.start - m)));
  const at = (k: number) => saves[k].at(-1)!;
  // The lit version a dot holds (a dot is lit when any of its saves is), and the dots of the lit versions.
  const litIn = (k: number) => lit.find((i) => saves[k].includes(i));
  const dotOf = (i: number) => saves.findIndex((list) => list.includes(i));
  const base = $derived(dotOf(lit[0]));
  // This person's newest dot: the newest of all when theirs is further back than what is drawn.
  const current = $derived(dotOf(newestMine) >= 0 ? dotOf(newestMine) : cut.tree.nodes.length - 1);
  const mineDrawn = $derived(dotOf(newestMine) >= 0); // "You are here" only on this person's own dot, never a stand-in
  const others = $derived(lit.slice(1).map(dotOf).filter((k) => k >= 0));
  // What a join would make is one more dot, in dashes; its place is held open all the time, so nothing moves.
  // Split Off's, and a join's from an older dot, is the same dot on a line of its own.
  const ghost = $derived(base >= 0 && (apart !== undefined || (joining && others.length > 0)));
  const shownTree = $derived(ghost ? preview(cut.tree, base, others, apart) : cut.tree);
  // Moved and zoomed like a map (lib/panzoom.svelte.md): places spread by k, dots and text grow by f, so each item
  // is drawn at `s` inside the box that is scaled by k. The drawing is laid out as at k 1 (`z` only lets squeezed
  // dots and labels show once they have the room).
  const pan = new PanZoom('.dot, .name, .zoom, input');
  const zoom = $derived(pan.t.k); // a number: a move that keeps the zoom draws nothing again
  const f = $derived(grows(zoom));
  const s = $derived(f / zoom);
  const drawn = $derived(layout(shownTree, width, 1, zoom / f));
  const dw = $derived(drawn.width), dh = $derived(drawn.height);
  const tall = $derived(Math.max(dh, TALL));
  $effect(() => pan.size(width, tall, dw, dh));
  const gliding = $derived(landing && ghost ? glides(shownTree, drawn) : []);

  // The base's ring can be dragged onto another dot: a ring follows the pointer, and the dot under it is the one
  // that would be the base.
  let drag = $state<{ x: number; y: number; over: number } | null>(null);
  // The join helper (AR-7d, the user's pick 9C, Settings › Help and helpers): the base grows under the pointer, with a hand and
  // a note; carried, a line follows from it and the other dots glow. Off, the drag works the same with none of them.
  const signs = $derived(helpers.on('join'));
  let box = $state<HTMLElement>();
  const dotAt = (e: PointerEvent) => Number((document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-dot]') as HTMLElement | null)?.dataset.dot ?? -1);
  function move(e: PointerEvent) {
    if (!drag || !box) return;
    const edge = box.getBoundingClientRect(); // scaled by the zoom: the drawing's own place is back by k
    drag = { x: (e.clientX - edge.left) / pan.t.k, y: (e.clientY - edge.top) / pan.t.k, over: dotAt(e) };
  }
  function drop(e: PointerEvent) {
    if (!drag) return;
    const k = dotAt(e);
    drag = null;
    if (k >= 0 && k !== base) (helpers.used('join'), onBase(litIn(k) ?? at(k)));
  }
  // Under a dot: the rows it first changed.
  const labels = $derived(folded.members.slice(cut.start).map((list, k) => {
    const rowsOf = cut.tree.nodes[k].small ? '' : rowsLabel(rows[list[0]]?.numbers ?? [], drawn.short);
    return k === base && k !== current && others.length ? (rowsOf ? `${rowsOf} · base` : 'base') : rowsOf;
  }));
  const older = $derived(recent.start + cut.start > 0);
  // Where it comes from, under an official version (HI-4d), once the script has named branches.
  const fromOf = (k: number) => {
    const of = versions[at(k)].branch;
    return cut.tree.nodes[k].kind === 'pill' && named.size ? (of ? (named.get(of)?.name ?? 'Branch') : 'Working line') : '';
  };
  // Only the labels with room show (HI-8, option B of the mock-up, Kiva 2026-12-14: "every single point have a piece of
  // text below it feels crowded"): each keeps clear of its neighbours on its line, the lit, official and newest dots
  // first; the rest show while the pointer or the keyboard is on their dot (`peek`). Measured as drawn, then put in the
  // drawing's units by `s`, as the labels are drawn at `s`.
  const pen = document.createElement('canvas').getContext('2d');
  const tokens = getComputedStyle(document.documentElement);
  function wide(text: string, size: string, bold = false) {
    if (!text) return 0;
    if (!pen) return text.length * 8;
    pen.font = `${bold ? 600 : 400} ${tokens.getPropertyValue(size)} ${tokens.getPropertyValue('--font')}`;
    return pen.measureText(text).width + 8; // the span's padding
  }
  const GAP = 14; // px clear on each side of a label
  const HERE = 54; // px from the top of "You are here" down to its dot's middle: its pointer clears the base's ring
  const ghostAt = $derived(cut.tree.nodes.length); // the preview's dot, after the drawn ones
  const shown = $derived.by(() => {
    const widths = labels.map((text, k) => Math.max(wide(text, '--text-s', k === base), wide(fromOf(k) && `from ${fromOf(k)}`, '--text-xs')) * s);
    if (ghost) widths[ghostAt] = wide(landing ? 'joined' : 'new', '--text-s', true) * s;
    const pills = cut.tree.nodes.flatMap((x, k) => (x.kind === 'pill' ? [k] : []));
    return roomFor(drawn.dots, widths, [base, ...(ghost ? [ghostAt] : []), ...others, current, ...pills], GAP * s);
  });
  let peek = $state(-1);
  // Measured once drawn (#780, lib/crowding.md): "You are here" on its line's name goes beside its dot, where the line
  // has ended; a "from …" on a branch's name waits for its dot to be pointed at.
  let here = $state<HTMLElement>(), aside = $state(false), crowded = $state(new Set<number>());
  $effect(() => {
    void [drawn, current, s, shown];
    const [tag, inside] = [here, box];
    if (!tag || !inside) return;
    const frame = requestAnimationFrame(() => ({ aside, crowded } = crowding(inside, current, tag, HERE, 28)));
    return () => cancelAnimationFrame(frame);
  });
  // Under a lit dot its label clears the yellow ring (Kiva, 2026-12-14: "the Row label is occluding the yellow dot
  // highlight"): the ring reaches 20 px out from a lit dot's middle, 24 from the base pill's.
  const below = (k: number, on: boolean) => {
    const pill = cut.tree.nodes[k].kind === 'pill';
    return k === base ? (pill ? 28 : 24) : on ? (pill ? 22 : 18) : 14;
  };

  // Renaming an open branch in place (agreed 2026-12-10, option A): a double-click on its name (AR-7), or the pencil
  // beside it (a helper, lib/helpers.svelte.md), turns the name into a field. A click still works in the branch, after
  // the wait for a second click (lib/clicks.md). Enter or leaving the field keeps the name, Esc puts the old one back.
  let renaming = $state('');
  function field(input: HTMLInputElement) {
    input.focus();
    input.select();
  }
  function keep(id: string, typed: string) {
    if (renaming !== id) return; // already ended (Esc, or Enter before the blur)
    renaming = '';
    onRename(id, typed);
  }
</script>

<svelte:window onpointermove={drag ? move : undefined} onpointerup={drag ? drop : undefined} onpointercancel={() => (drag = null)} />

<section class="tree" aria-label="Timeline" data-tour="tree">
  {@render bar()}
  <div class="view" bind:clientWidth={width} style:height="{tall}px" {@attach pan.attach}
    onfocusin={(e) => (e.target as Element).matches(':focus-visible') && pan.show(e.target as Element)}>
    <div class="box" class:dragging={drag} class:signs bind:this={box} style:width="{drawn.width}px" style:height="{drawn.height}px"
      style:transform="translate({pan.t.x}px, {pan.t.y}px) scale({pan.t.k})" style:--s={s}>
      <svg viewBox="0 0 {drawn.width} {drawn.height}" width={drawn.width} height={drawn.height} aria-hidden="true">
        {#each drawn.lines as line, i (i)}
          <path d={line.d} fill="none" stroke={line.color} stroke-width={(line.casing ? 7 : line.wide ? 4 : 2) * s} stroke-dasharray={line.dash ? `${6 * s} ${5 * s}` : undefined} />
        {/each}
      </svg>
      {#if gliding.length}
        <svg class="glide" viewBox="0 0 {drawn.width} {drawn.height}" width={drawn.width} height={drawn.height} aria-hidden="true">
          {#each gliding as g, i (i)}<path d={g.d} fill="none" stroke={g.color} stroke-width={4 * s} stroke-linecap="round" style:--dy="{g.dy}px" />{/each}
        </svg>
      {/if}
      {#each drawn.names as { x, y, branch } (branch.id)}
        {@const who = branch.closed ? 'closed' : branch.who}
        {@const sent = reviewing !== undefined && branch.go === reviewing && !branch.closed}
        {@const mine = branch.id === cut.tree.mine}
        {@const own = branch.go !== undefined && branch.go !== '' ? '' : undefined}
        {@const renamable = !!branch.go && named.has(branch.go) && !branch.closed}
        <!-- Grown round the line it names (main's sits 20 px above its line, the others 40 px above and 6 px before). -->
        <span class="name" class:main={branch.id === MAIN} style:left="{x}px" style:top="{y}px" style:color={branch.color}
          style:transform-origin={branch.id === MAIN ? '0 20px' : '6px 40px'}>
          {#if renamable && renaming === branch.go}
            <input class="rename" aria-label="Rename {branch.name}" value={branch.name} maxlength="40" size={Math.max(branch.name.length, 8)} data-hide
              style:border-color={branch.color} {@attach field}
              onkeydown={(e) => {
                if (e.key === 'Enter') keep(branch.go!, e.currentTarget.value);
                else if (e.key === 'Escape') (e.stopPropagation(), (renaming = ''));
              }}
              onblur={(e) => keep(branch.go!, e.currentTarget.value)} />
          {:else if branch.go !== undefined && !mine && !branch.closed}
            <button class="go" aria-label="Work in {branch.name}" title={renamable ? 'Double-click or F2 to rename' : undefined} style:color={branch.color}
              onkeydown={renamable ? (e) => e.key === 'F2' && (renaming = branch.go!) : undefined}
              onclick={(e) => (renamable ? click(e, () => onGo(branch.go!)) : onGo(branch.go!))}
              ondblclick={renamable ? (e) => double(e, () => (renaming = branch.go!)) : undefined}><span data-hide={own}>{branch.name}</span></button>
          {:else}
            <!-- A name that can be renamed takes the keyboard, for F2 (CR-12). -->
            <!-- svelte-ignore a11y_no_static_element_interactions, a11y_no_noninteractive_tabindex -->
            <span class:mine style:background={mine ? branch.color : undefined} data-hide={own} title={renamable ? 'Double-click or F2 to rename' : undefined}
              tabindex={renamable ? 0 : undefined} aria-label={renamable ? `${branch.name}, F2 to rename` : undefined}
              onkeydown={renamable ? (e) => e.key === 'F2' && (renaming = branch.go!) : undefined}
              ondblclick={renamable ? () => (renaming = branch.go!) : undefined}>{branch.name}</span>
          {/if}{#if who}{' · '}<span
              data-hide={who === branch.who && branch.id !== MAIN ? '' : undefined}>{who}</span>{/if}{#if sent}{' · '}in review{/if}<!--
          The pencil and bin come last: hidden, they still take their room, which sat between the name and its person (#791).
          -->{#if renamable && renaming !== branch.go}<button class="pen pencil" aria-label="Rename {branch.name}" title="Rename" onclick={() => (renaming = branch.go!)}>
              <Icon of={IcPencil} size={12} /></button>{/if}{#if renamable && renaming !== branch.go && removable.has(branch.go!)}<button class="pen bin" aria-label="Delete {branch.name}"
              title="Delete this branch: nothing is saved in it yet" onclick={() => onRemove(branch.go!)}><Icon of={IcTrash} size={12} /></button>{/if}
        </span>
      {/each}
      {#each cut.tree.nodes as node, k (node.id)}
        {@const dot = drawn.dots[k]}
        {@const on = litIn(k) !== undefined}
        {@const color = cut.tree.branches.find((b) => b.id === node.b)!.color}
        <button class="dot" class:lit={on} class:base={k === base} class:over={drag?.over === k && k !== base} data-dot={k}
          aria-label="Version: {title(at(k))}{saves[k].length > 1 ? ` · ${saves[k].length} saves` : ''}" aria-pressed={on} aria-current={k === base ? 'true' : undefined} data-tour={k === base ? 'ring' : undefined}
          style:left="{dot.x - dot.half}px" style:top="{dot.y - 22}px" style:width="{dot.half * 2}px" style:--dot={color}
          onpointerenter={() => (peek = k)} onpointerleave={() => peek === k && (peek = -1)}
          onfocus={() => (peek = k)} onblur={() => peek === k && (peek = -1)}
          onpointerdown={(e) => k === base && e.button === 0 && (drag = { x: dot.x, y: dot.y, over: k })}
          onclick={() => onLight(litIn(k) ?? at(k))}>
          {#if node.kind === 'pill'}
            <span class="version-tag {seriesOf(node.tag)}">{node.tag}</span>
          {:else}
            <span class="mark" class:ring={node.kind === 'ring'} class:tiny={dot.tiny && !on} class:tick={dot.small}></span>
          {/if}
        </button>
        {#if dot.small}
          <!-- A tick has no label: its note shows while the pointer or the keyboard is on it (HI-5). -->
          {@const left = Math.min(Math.max(dot.x, 170), drawn.width - 170)}
          <span class="note" style:left="{left}px" style:top="{dot.y + 16}px" style:transform-origin="{dot.x - left}px -16px">{title(at(k))} · <span data-hide>{versions[at(k)].who}</span> · {clock(Date.parse(versions[at(k)].when))}</span>
        {/if}
        {#if k === base && signs && !drag}
          <!-- The join helper's note, shown by CSS while the pointer or the keyboard is on the base (`~`: a base tick's own note comes first). -->
          <!-- Beside the dot, on the side with room: under it the box ends, and the lines' names sit above. -->
          {@const right = dot.x + 230 <= drawn.width}
          <span class="note join-note" style:left="{right ? dot.x + dot.half + 12 : dot.x - dot.half - 12}px" style:top="{dot.y - 14}px" style:translate={right ? '50%' : '-50%'} style:transform-origin={right ? `calc(-50% - ${dot.half + 12}px) 14px` : `calc(50% + ${dot.half + 12}px) 14px`}>Drag the ring to go to a save</span>
        {/if}
        {@const seen = shown.has(k) || peek === k}
        {@const down = below(k, on)}
        {#if fromOf(k) && seen}
          <!-- Where an official version came from (HI-4d), once the script has named branches. -->
          <span class="label from" class:peek={!shown.has(k)} class:crowded={crowded.has(k) && peek !== k} data-of={k} style:left="{dot.x - 60}px" style:top="{dot.y + down}px" style:transform-origin="50% -{down}px"><span>from <span data-hide={versions[at(k)].branch ? '' : undefined}>{fromOf(k)}</span></span></span>
        {/if}
        {#if labels[k] && seen}
          <span class="label" class:lit={k === base} class:peek={!shown.has(k)} style:left="{dot.x - 40}px" style:top="{dot.y + down}px" style:transform-origin="50% -{down}px"><span>{labels[k]}</span></span>
        {/if}
      {/each}
      {#if ghost}
        {@const dot = drawn.dots[shownTree.nodes.length - 1]}
        <span class="new" class:landed={landing} style:left="{dot.x - 7}px" style:top="{dot.y - 7}px" style:--dot={shownTree.branches.find((b) => b.id === shownTree.nodes.at(-1)!.b)!.color}></span>
        <span class="label lit" style:left="{dot.x - 40}px" style:top="{dot.y + 14}px"><span>{landing ? 'joined' : 'new'}</span></span>
      {/if}
      <!-- Where this person is (#780, Kiva's pick A), clear of the yellow ring, which is only what they look at. -->
      {#if mineDrawn && drawn.dots[current]}{@const at = drawn.dots[current]}<span class="here" class:aside bind:this={here} style:left="{aside ? at.x + 28 : at.x - 100}px"
        style:top="{aside ? at.y - 11 : at.y - HERE}px" style:transform-origin={aside ? '-28px 11px' : `50% ${HERE}px`}><span><PersonDot name={me} size="s" /> You are here</span></span>{/if}
      {#if drag && signs && base >= 0}
        {@const from = drawn.dots[base]}
        <svg class="follow" viewBox="0 0 {drawn.width} {drawn.height}" width={drawn.width} height={drawn.height} aria-hidden="true"
          style:color={cut.tree.branches.find((b) => b.id === cut.tree.nodes[base].b)!.color}>
          <line x1={from.x} y1={from.y} x2={drag.x} y2={drag.y} stroke="currentColor" stroke-width={2 * s} stroke-dasharray="{4 * s} {4 * s}" />
        </svg>
      {/if}
      {#if drag}<span class="carried" style:left="{drag.x - 20}px" style:top="{drag.y - 20}px"></span>{/if}
    </div>
  </div>
  <div class="under">
  <p class="help">Each dot is the saves that changed the same rows, and a new dot starts when another row is first changed. Pills are official versions.{cut.tree.nodes.some((x) => x.small)
      ? ' A tick is a save that only changed how the video looks.'
      : ''}{older
      ? ' Older versions are in the list.'
      : ''}</p>
    <!-- Under the box, clear of the drawing (a name or "You are here" at the top right would sit under it). -->
    <span class="zoom" role="group" aria-label="Zoom the timeline">
      <span class="help">Drag to move · wheel zooms</span>
      <button aria-label="Zoom out" title="Zoom out" disabled={zoom <= 1} onclick={() => pan.by(1 / 2)}><Icon of={IcMinus} /></button>
      <button aria-label="Zoom in" title="Zoom in" disabled={zoom >= ZOOM_MOST} onclick={() => pan.by(2)}><Icon of={IcPlus} /></button>
      <button title="Show it all" disabled={pan.fitted} onclick={() => pan.fit()}>Fit</button>
    </span>
  </div>
</section>

<style>
  .tree { margin-bottom: 28px; }
  /* Looked through like a map (lib/panzoom.svelte.md): the box is moved and scaled by the zoom, and everything in it
     but the lines is scaled back by --s, round its own anchor (a dot's middle, a label's dot), so it grows only by f. */
  /* clip, not hidden: a hidden box still scrolls (to a focused dot, Find), behind d3-zoom's back. */
  .view { position: relative; overflow: clip; border: 1px solid var(--line); border-radius: var(--radius-xl); cursor: grab; touch-action: pan-y; }
  .view:active { cursor: grabbing; }
  .box { position: relative; transform-origin: 0 0; }
  .box > :not(svg) { scale: var(--s); }
  .box > svg { position: absolute; left: 0; top: 0; pointer-events: none; }
  .under { display: flex; align-items: flex-start; gap: 16px; }
  .under > .help { flex: 1; }
  .zoom { display: flex; flex: none; align-items: center; gap: 2px; margin-top: 6px; }
  .zoom .help { margin: 0 8px 0 0; font-size: var(--text-s); color: var(--muted); }
  .zoom button { min-width: 32px; height: 32px; min-height: 0; padding: 0 8px; border: 1px solid var(--line-strong); border-radius: var(--radius-m); background: var(--ground); font-size: var(--text-l); }
  .zoom button:disabled { opacity: 0.4; }
  .box > svg.follow { z-index: 1; overflow: visible; }
  .name { position: absolute; transform-origin: 0 100%; font-size: var(--text-m); font-weight: 600; white-space: nowrap; background: var(--white); }
  .name.main { width: 100px; white-space: normal; line-height: 1.3; }
  .mine { padding: 2px 10px; border-radius: var(--pill); color: var(--white); }
  .go { min-height: 0; padding: 2px 9px; border: 1px solid currentColor; border-radius: var(--pill); background: var(--ground); font: inherit; }
  .go:hover { background: var(--line); }
  /* The pencil shows while the name is hovered or it has the keyboard (the agreed option A, 2026-12-10). */
  .pen { min-height: 0; padding: 4px; margin-left: 2px; border: 0; border-radius: var(--radius-s); background: none; color: var(--muted); vertical-align: middle; line-height: 0; opacity: 0; }
  .name:hover .pen, .pen:focus-visible { opacity: 1; }
  .pen:hover { color: var(--ink); background: var(--line); }
  .bin:hover { color: var(--danger); }
  .rename { padding: 2px 9px; border: 1px solid; border-radius: var(--pill); background: var(--ground); color: var(--ink); font: inherit; outline: 2px solid color-mix(in srgb, var(--accent) 20%, transparent); }
  .dot { touch-action: none; user-select: none; position: absolute; display: flex; align-items: center; justify-content: center; height: 44px; min-height: 0; padding: 0; border: 0; border-radius: var(--round); background: none; }
  .mark { width: 12px; height: 12px; border-radius: var(--round); background: var(--dot); box-shadow: 0 0 0 3px var(--white); }
  .mark.ring { box-sizing: border-box; width: 16px; height: 16px; border: 3px solid var(--dot); background: var(--white); }
  .mark.tiny { width: 6px; height: 6px; box-shadow: 0 0 0 1px var(--white); }
  /* A save that only changed how the video looks (HI-5, option A of the mock-up, 2026-12-10): a tick across the line. */
  .mark.tick { width: 3px; height: 14px; border-radius: var(--radius-s); box-shadow: 0 0 0 2px var(--ground); }
  .dot:not(.lit):hover .mark.tick, .dot:not(.lit):focus-visible .mark.tick { box-shadow: 0 0 0 2px var(--ground), 0 0 0 5px color-mix(in srgb, var(--accent) 22%, transparent); }
  .note { position: absolute; z-index: 1; transform-origin: 0 -16px; display: none; padding: 4px 9px; border-radius: var(--radius-m); background: var(--ink); color: var(--ground); font-size: var(--text-s); line-height: 18px; white-space: nowrap; transform: translateX(-50%); pointer-events: none; }
  .dot:hover + .note, .dot:focus-visible + .note { display: block; }
  .version-tag { box-shadow: 0 0 0 3px var(--white); }
  /* A lit one has the yellow ring. The base, the version shown, is a dot twice the size in its line's colour, with a
     white centre, inside the lit ring (the agreed option A, 2026-12-09); it can be dragged. */
  .lit .mark, .lit .version-tag { box-shadow: 0 0 0 3px var(--white), 0 0 0 9px var(--lit); }
  .base .mark, .dragging .over .mark { width: 22px; height: 22px; border: 0; background: radial-gradient(circle, var(--ground) 0 3.5px, var(--dot) 4px); }
  /* A base pill keeps its own colours, a size up, with a thick border in its line's colour (option C, 2026-12-09). */
  .base .version-tag, .dragging .over .version-tag { padding: 2px 10px; border: 3px solid var(--dot); font-size: var(--text-m); }
  /* The join helper (AR-7d): a hand, the base growing under the pointer, the other dots glowing while it is carried. */
  .signs .base { cursor: grab; }
  .signs:not(.dragging) .base:hover .mark, .signs:not(.dragging) .base:focus-visible .mark { transform: scale(1.45); }
  .signs:not(.dragging) .base:hover .version-tag, .signs:not(.dragging) .base:focus-visible .version-tag { transform: scale(1.15); }
  .signs .base .mark, .signs .base .version-tag { transition: transform 0.12s; }
  @media (prefers-reduced-motion: reduce) { .signs .base .mark, .signs .base .version-tag { transition: none; } }
  .base:hover ~ .join-note, .base:focus-visible ~ .join-note { display: block; }
  .join-note { border: 1px solid var(--line); background: var(--ground); color: var(--flag-mark); }
  .dragging, .dragging .dot { cursor: grabbing; }
  .signs.dragging .dot:not(.lit) .mark, .signs.dragging .dot:not(.lit) .version-tag { box-shadow: 0 0 0 3px var(--white), 0 0 0 7px color-mix(in srgb, var(--accent) 22%, transparent); }
  .dragging .over .mark, .dragging .over .version-tag { box-shadow: 0 0 0 3px var(--white), 0 0 0 5px var(--dot), 0 0 0 11px var(--lit); }
  /* A picked tick stays a bar (HI-5a, option C of the mock-up, 2026-12-10): a tick sits 18 px after the dot before it,
     whose edge is 9 px out, so a bar's half-width, ground gap and ring stay within 9 px. The base is the taller one. */
  .lit .mark.tick, .base .mark.tick, .dragging .over .mark.tick { width: 6px; height: 20px; border-radius: var(--radius-s); background: var(--dot); box-shadow: 0 0 0 2px var(--ground), 0 0 0 6px var(--lit); }
  .base .mark.tick, .dragging .over .mark.tick { height: 28px; }
  .dragging .base .mark, .dragging .base .version-tag { box-shadow: 0 0 0 3px var(--white); } /* only the ring is carried (Kiva, 2026-12-17) */
  .carried { position: absolute; width: 40px; height: 40px; box-sizing: border-box; border: 6px solid var(--lit); border-radius: var(--round); pointer-events: none; }
  .new { position: absolute; width: 14px; height: 14px; box-sizing: border-box; border: 2px dashed var(--dot); border-radius: var(--round); background: var(--white); }
  /* Join Lines (agreed 2026-12-10): the lines taken from glide into the new dot's line and fade, then the new dot
     pops in, solid with the lit ring; about 0.75 s, which History waits before the join is made. Still when the
     computer asks for less motion (History doesn't wait then). */
  .glide path { animation: rise 0.6s cubic-bezier(0.3, 0.7, 0.2, 1) forwards; }
  @keyframes rise { 80% { transform: translateY(var(--dy)); opacity: 1; } 100% { transform: translateY(var(--dy)); opacity: 0; } }
  .new.landed { border: 0; background: var(--dot); box-shadow: 0 0 0 3px var(--white), 0 0 0 7px var(--lit); animation: pop 0.3s 0.45s both; }
  @keyframes pop { 0% { opacity: 0; transform: scale(0.3); } 70% { transform: scale(1.25); } 100% { opacity: 1; transform: scale(1); } }
  @media (prefers-reduced-motion: reduce) { .glide path, .new.landed { animation: none; } }
  .label { position: absolute; transform-origin: 50% -14px; width: 80px; text-align: center; font-size: var(--text-s); line-height: 18px; color: var(--muted); pointer-events: none; }
  .label span { padding: 0 4px; background: var(--white); }
  .label.from { width: 120px; font-size: var(--text-xs); line-height: 15px; }
  .label.from span span { padding: 0; }
  .label.lit { font-weight: 600; color: var(--ink); }
  /* A label without room, shown while its dot is pointed at (HI-8): over its neighbours. */
  .label.peek { z-index: 1; color: var(--ink); }
  .label.peek > span { border-radius: var(--radius-s); box-shadow: var(--shadow-1); }
    /* "You are here" (#780): a dark pill with the person's dot and a small pointer down to their dot. */
  .here { position: absolute; z-index: 1; width: 200px; text-align: center; pointer-events: none; }
  .here > span { position: relative; display: inline-flex; align-items: center; gap: 6px; padding: 2px 10px 2px 2px; border-radius: var(--pill); background: var(--ink); color: var(--white); font-size: var(--text-s); line-height: 18px; font-weight: 600; white-space: nowrap; }
  .label.crowded { visibility: hidden; }
  .here.aside { width: auto; text-align: left; }
  .here > span::after { content: ''; position: absolute; left: 50%; top: 100%; margin-left: -5px; border: 5px solid transparent; border-top-color: var(--ink); }
  .here.aside > span::after { left: auto; right: 100%; top: 50%; margin: -5px 0 0; border-color: transparent; border-right-color: var(--ink); }
  .help { margin: 8px 0 0; font-size: var(--text-m); color: var(--muted); }
</style>
