<script lang="ts">
  // Lifting and carrying (AR-7c): everything inside can be picked up, by a grip at once or by a held press (a ring
  // fills, the user's pick 2C), and put down somewhere. The carrying is dnd-kit's; this file says when a press lifts,
  // draws the ring, and shows the red bin beside a file carried out of the rows. See Lift.md.
  import { tick, untrack, type Snippet } from 'svelte';
  import type { Draggable, Droppable } from '@dnd-kit/dom';
  import '../lift.css';
  import { HOLD, SLACK, giveHands, lift, loadLib, type Carrier, type Lib } from '../lib/lift.svelte';
  import { helpers } from '../lib/helpers.svelte';
  import { quiet } from '../lib/quiet';

  // onOver: the thing carried is over another (rows make room there). onEnd: put down on `target` (none: outside
  // everything that takes it), or `dropped` false when the carry was called off (Esc).
  // onAt: what a carried thing that is not a row is over now (null: nothing that takes it). children is handed the
  // library and the manager (null until the library is here, AR-7e), for things made with the library's own classes
  // (a file in FilesCell, GripPicture).
  // leaving: what the red bin beside a thing carried outside everything that takes it says to a screen reader
  // ("Take off row 3"). The bin is the user's pick (2026-12-11) over a cross or the words themselves.
  // hint: "Hold to move" beside the ring of a held row (the `row-hold` helper, HP-4). Left out, the helper decides;
  // its picture in Settings says it for itself.
  // scrolls: the page scrolls when a thing is carried near its top or bottom edge (not for a side panel's tab).
  let { children, onStart, onOver, onAt, onEnd, leaving, hint, scrolls = true }: {
    children: Snippet<[Carrier | null]>;
    onStart?: (source: Draggable) => void;
    onOver?: (source: Draggable, target: Droppable) => void;
    onAt?: (target: Droppable | null) => void;
    onEnd: (source: Draggable, target: Droppable | null, dropped: boolean) => void;
    leaving?: (source: Draggable) => string;
    hint?: boolean;
    scrolls?: boolean;
  } = $props();
  const hinted = $derived(hint ?? helpers.on('row-hold'));

  // The library and this Lift's manager, once fetched (AR-7e): every thing inside reads them from here and is made
  // again when they come.
  let carrier = $state.raw<Carrier | null>(null);
  giveHands({ get now() { return carrier; } });

  const carrying = (on: boolean) => document.documentElement.classList.toggle('carrying', on);

  // The library waits for the page to be drawn after each change it asks for, before it measures (the Svelte adapter's
  // own way, kept when the adapter went: AR-7e).
  let drawn = $state(0);
  let drawing: Promise<void> | null = null;
  let done: (() => void) | null = null;
  $effect(() => {
    void drawn;
    done?.();
    drawing = null;
  });
  const renderer = { get rendering() { return drawing ?? Promise.resolve(); } };
  function redraws(run: () => void) {
    drawing ??= new Promise((resolve) => (done = resolve));
    run();
    void tick().then(() => drawn++);
  }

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

  function make(lib: Lib): Carrier {
    const { Delay, Distance } = lib.PointerActivationConstraints;
    const sensors = [lib.PointerSensor.configure({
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
    // The library adds its styles in a <style> tag, which the policy refuses (lib/csp.md): they are in lift.css, and
    // its injector is given nowhere to put them. Its "draggable" roles on every row, and its keyboard carrying, are
    // left out too: the keys that move things are the app's own (Alt+↑ and Alt+↓ on a row, the menu's Move up and down).
    const plugins = untrack(() => (scrolls ? [lib.AutoScroller, lib.Feedback] : [lib.Feedback]));
    const manager = new lib.DragDropManager({ plugins, sensors, modifiers: [], renderer });
    Object.defineProperty(manager.registry.plugins.get(lib.StyleInjector), 'roots', { value: new Set() });
    const { monitor } = manager;
    monitor.addEventListener('dragstart', (e) => {
      ring = null;
      carrying(true);
      const source = e.operation.source;
      if (!source) return;
      if (source.type === 'file') lift.file = source.data as { row: string; line: string; i: number };
      onStart?.(source);
    });
    monitor.addEventListener('dragover', (e) => redraws(() => {
      const { source, target } = e.operation;
      if (!source) return;
      if (source.type === 'row') return void (target && onOver?.(source, target));
      out = !target;
      words = out ? (leaving?.(source) ?? '') : '';
      if (out && last) where = last;
      if (source.type === 'file') lift.over = target ? String(target.id) : null;
      onAt?.(target);
    }));
    monitor.addEventListener('dragend', (e) => redraws(() => {
      out = false;
      words = '';
      carrying(false);
      lift.file = lift.over = null;
      if (e.operation.source) onEnd(e.operation.source, e.operation.target, !e.canceled);
      lift.slot = null; // read by onEnd: a file put down on its own row moves to it
    }));
    return { lib, manager };
  }

  // The library is fetched when the pointer first moves, or in the first quiet moment (lib/quiet.ts), whichever
  // comes first; a fetch that failed (a tab left open across a deploy) is asked for again at the next move (the
  // browser may keep the failure; KP-11a offers a reload to the new version), and meanwhile nothing lifts and the page works as ever (AR-7e).
  // A press that came before it, still held when it comes, is pressed again for the library, so that carry still
  // happens (a fast first press, or a test).
  let early: { at: Element; init: PointerEventInit } | null = null;
  $effect(() => {
    const stop = new AbortController();
    const fetch = () => void loadLib().then((lib) => {
      if (stop.signal.aborted || carrier) return;
      carrier = make(lib);
      removeEventListener('pointermove', fetch);
      void tick().then(again);
    }, () => {});
    addEventListener('pointermove', fetch, { passive: true, signal: stop.signal });
    void quiet(stop.signal).then(() => !stop.signal.aborted && fetch());
    return () => {
      stop.abort();
      carrying(false);
      carrier?.manager.destroy(); // Lift made the manager, so Lift destroys it
      carrier = null;
    };
  });
  function pressed(e: PointerEvent) {
    early = !carrier && e.isTrusted && e.isPrimary && e.button === 0 && e.target instanceof Element
      ? { at: e.target, init: { bubbles: true, cancelable: true, composed: true, pointerId: e.pointerId, pointerType: e.pointerType, isPrimary: true, button: 0, buttons: e.buttons, clientX: e.clientX, clientY: e.clientY, screenX: e.screenX, screenY: e.screenY } }
      : null;
  }
  // Pressed again only on a thing this Lift carries, and stopped at the outermost one, so the page's other listeners
  // (a menu closing on a press outside it) hear the press once.
  function again() {
    const press = early;
    early = null;
    if (!press || !carrier || !press.at.isConnected) return;
    let outer: Element | null = null;
    for (const thing of carrier.manager.registry.draggables) {
      const el = thing.element;
      if (el?.contains(press.at) && (!outer || el.contains(outer))) outer = el;
    }
    const above = outer?.parentElement;
    if (!above) return;
    const event = new PointerEvent('pointerdown', press.init);
    const hush = (e: Event) => e === event && e.stopPropagation();
    above.addEventListener('pointerdown', hush);
    press.at.dispatchEvent(event);
    above.removeEventListener('pointerdown', hush);
  }

  let last: { x: number; y: number } | null = null;
  function strayed(e: PointerEvent) {
    last = { x: e.clientX, y: e.clientY };
    if (out) where = { x: e.clientX, y: e.clientY };
    if (ring && Math.hypot(e.clientX - ring.x, e.clientY - ring.y) > SLACK) ring = null;
  }
</script>

<svelte:window onpointerdowncapture={pressed} onpointerup={() => ((ring = null), (early = null))} onpointercancel={() => ((ring = null), (early = null))} onpointermovecapture={strayed} />

{@render children(carrier)}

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
