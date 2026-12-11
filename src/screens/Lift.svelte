<script lang="ts">
  // Lifting and carrying (AR-7c): everything inside can be picked up, by a grip at once or by a held press (a ring
  // fills, the user's pick 2C), and put down somewhere. The carrying is dnd-kit's; this file says when a press lifts,
  // draws the ring, and shows the red bin beside a file carried out of the rows. See Lift.md.
  import { untrack, type Snippet } from 'svelte';
  import { DragDropProvider, PointerSensor } from '@dnd-kit/svelte';
  import { AutoScroller, DragDropManager, Feedback, PointerActivationConstraints, StyleInjector, type Draggable, type Droppable } from '@dnd-kit/dom';
  import '../lift.css';
  import { HOLD, SLACK, lift } from '../lib/lift.svelte';
  import { helpers } from '../lib/helpers.svelte';

  // onOver: the thing carried is over another (rows make room there). onEnd: put down on `target` (none: outside
  // everything that takes it), or `dropped` false when the carry was called off (Esc).
  // onAt: what a carried thing that is not a row is over now (null: nothing that takes it). children is handed the
  // manager, for things made with the library's own classes (a file in FilesCell, GripPicture).
  // leaving: what the red bin beside a thing carried outside everything that takes it says to a screen reader
  // ("Take off row 3"). The bin is the user's pick (2026-12-11) over a cross or the words themselves.
  // hint: "Hold to move" beside the ring of a held row (the `row-hold` helper, HP-4). Left out, the helper decides;
  // its picture in Settings says it for itself.
  // scrolls: the page scrolls when a thing is carried near its top or bottom edge (not for a side panel's tab).
  let { children, onStart, onOver, onAt, onEnd, leaving, hint, scrolls = true }: {
    children: Snippet<[DragDropManager]>;
    onStart?: (source: Draggable) => void;
    onOver?: (source: Draggable, target: Droppable) => void;
    onAt?: (target: Droppable | null) => void;
    onEnd: (source: Draggable, target: Droppable | null, dropped: boolean) => void;
    leaving?: (source: Draggable) => string;
    hint?: boolean;
    scrolls?: boolean;
  } = $props();
  const hinted = $derived(hint ?? helpers.on('row-hold'));

  // The library adds its styles in a <style> tag, which the policy refuses (lib/csp.md): they are in lift.css, and
  // its injector is given nowhere to put them. Its "draggable" roles on every row, and its keyboard carrying, are
  // left out too: the keys that move things are the app's own (Alt+↑ and Alt+↓ on a row, the menu's Move up and down).
  const plugins = untrack(() => (scrolls ? [AutoScroller, Feedback] : [Feedback]));
  const manager = new DragDropManager({ plugins });
  Object.defineProperty(manager.registry.plugins.get(StyleInjector), 'roots', { value: new Set() });
  const carrying = (on: boolean) => document.documentElement.classList.toggle('carrying', on);
  $effect(() => () => (carrying(false), manager.destroy()));

  const { Delay, Distance } = PointerActivationConstraints;
  // Where a press never lifts: a row's text boxes (the user's pick: a hold there selects words, as ever), anything
  // that is pressed for itself, a window opened from the thing, and a film's own controls.
  const NEVER = 'textarea, input, select, [contenteditable], form, video, audio';
  const WINDOW = 'dialog, [role="dialog"]';
  const ROW_NEVER = `${NEVER}, button, a, .dialogue, .screen`;

  let ring = $state<{ x: number; y: number; row: boolean } | null>(null);
  let where = $state({ x: 0, y: 0 }); // the pointer, while something is carried
  let words = $state(''); // the sign's words, while it shows
  let out = false; // a carried thing that is not a row is over nothing that takes it
  // The carried thing is in the browser's top layer (the library's way), so the ring and the bin go there too, after
  // it and so above it.
  const top = (node: HTMLElement) => node.showPopover();

  const sensors = [PointerSensor.configure({
    preventActivation(event, source) {
      const at = event.target as Element;
      if (at.closest('.grip')) return false;
      const opened = at.closest(WINDOW);
      if (opened && source.element?.contains(opened)) return true;
      return !!at.closest(source.type === 'row' ? ROW_NEVER : `${NEVER}, .over button, .chip button:not(.open)`);
    },
    activationConstraints(event, source) {
      // A grip is for dragging: it lifts as soon as it moves. Anywhere else the press must rest until the ring is
      // full; a file also lifts when dragged off, as it always has.
      if ((event.target as Element).closest('.grip')) return [new Distance({ value: 3 })];
      ring = { x: event.clientX, y: event.clientY, row: source.type === 'row' };
      const hold = new Delay({ value: HOLD, tolerance: SLACK });
      return source.type === 'row' ? [hold] : [hold, new Distance({ value: 5 })];
    },
  })];

  let last: { x: number; y: number } | null = null;
  function strayed(e: PointerEvent) {
    last = { x: e.clientX, y: e.clientY };
    if (out) where = { x: e.clientX, y: e.clientY };
    if (ring && Math.hypot(e.clientX - ring.x, e.clientY - ring.y) > SLACK) ring = null;
  }
</script>

<svelte:window onpointerup={() => (ring = null)} onpointercancel={() => (ring = null)} onpointermovecapture={strayed} />

<DragDropProvider {manager} {sensors} {plugins}
  onDragStart={(e) => {
    ring = null;
    carrying(true);
    const source = e.operation.source;
    if (!source) return;
    if (source.type === 'file') lift.file = source.data as { row: string; line: string; i: number };
    onStart?.(source);
  }}
  onDragOver={(e) => {
    const { source, target } = e.operation;
    if (!source) return;
    if (source.type === 'row') return void (target && onOver?.(source, target));
    out = !target;
    words = out ? (leaving?.(source) ?? '') : '';
    if (out && last) where = last;
    if (source.type === 'file') lift.over = target ? String(target.id) : null;
    onAt?.(target);
  }}
  onDragEnd={(e) => {
    out = false;
    words = '';
    carrying(false);
    lift.file = lift.over = null;
    if (e.operation.source) onEnd(e.operation.source, e.operation.target, !e.canceled);
    lift.slot = null; // read by onEnd: a file put down on its own row moves to it
  }}>
  {@render children(manager)}
</DragDropProvider>

{#if ring}<span class="ring" popover="manual" {@attach top} style:left="{ring.x}px" style:top="{ring.y}px" style:--hold="{HOLD}ms" aria-hidden="true"></span>
  <!-- To the right of the ring, or to its left near the window's right edge. -->
  {#if ring.row && hinted}<span class="hold-words" class:left={ring.x > innerWidth - 150} popover="manual" {@attach top} style:left="{ring.x}px" style:top="{ring.y}px" aria-hidden="true">Hold to move</span>{/if}
{/if}
{#if words}
  <span class="bin" popover="manual" {@attach top} style:left="{where.x}px" style:top="{where.y}px" role="status" aria-label={words}>
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18" /><path d="M8 6V4h8v2" /><path d="M6 6l1 14h10l1-14" /><path d="M10 11v5M14 11v5" /></svg>
  </span>
{/if}

<style>
  @property --filled { syntax: '<percentage>'; inherits: false; initial-value: 0%; }
  /* The ring waits a moment before it shows, so a plain click never flashes one. */
  .ring, .bin, .hold-words { position: fixed; inset: auto; padding: 0; border: 0; overflow: visible; }
  .ring { width: 34px; height: 34px; margin: -17px 0 0 -17px; border-radius: var(--round); pointer-events: none;
    background: conic-gradient(var(--accent) var(--filled), transparent 0);
    mask: radial-gradient(circle, transparent 11px, black 12px); opacity: 0;
    animation: fill calc(var(--hold) - 120ms) linear 120ms forwards; }
  /* Shows with the ring, after the same moment's wait. */
  .hold-words { margin: -11px 0 0 24px; padding: 1px 7px; border: 1px solid var(--line); border-radius: var(--radius-m); background: var(--ground); color: var(--ink);
    font-size: var(--text-s); line-height: 18px; white-space: nowrap; box-shadow: var(--pop-shadow); pointer-events: none; opacity: 0; animation: say 1ms linear 120ms forwards; }
  .hold-words.left { margin-left: 0; translate: calc(-100% - 24px) 0; }
  @keyframes say { to { opacity: 1; } }
  @keyframes fill { from { --filled: 0%; opacity: 1; } to { --filled: 100%; opacity: 1; } }
  .bin:popover-open { display: grid; }
  .bin { place-items: center; width: 32px; height: 32px; margin: 12px 0 0 12px;
    border-radius: var(--round); background: var(--danger); color: var(--ground); box-shadow: var(--lift-shadow); pointer-events: none; }
</style>
