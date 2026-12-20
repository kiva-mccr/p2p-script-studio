<script lang="ts" module>
  import { tourStep } from '../lib/tour';

  // This part's own cards in the guided tour (TR-1, lib/tour.md): the tour is made of what the screens declare.
  tourStep('helpers', 20, { helper: 'dots', sign: '.act-dots', dots: true, demo: 'menu', title: '⋯ means there is a menu', text: 'Right-click a row, a file, a timeline block or a comment for its actions and keys. The ⋯ opens the same menu.' });
</script>

<script lang="ts">
  import Icon from './Icon.svelte';
  import IcEllipsis from '@lucide/svelte/icons/ellipsis';
  // The right-click menu (AR-7b, the user's pick 1C): the actions of the thing under the pointer and their keys, from
  // its own list (lib/acts.md). Shift+right-click gives the browser's menu. UX-19 (issue #847, Kiva's pick "Never",
  // 2026-12-17): never the browser's otherwise: a text box or words picked get our Cut, Copy, Paste and Select all, and
  // a place with no list gets no menu at all.
  // Drawn by Bits UI's DropdownMenu (MIT; the user's pick): arrow keys, a first letter, Esc, and it stays on screen.
  // One for the whole app, in App.svelte.
  import { DropdownMenu } from 'bits-ui';
  import { tick } from 'svelte';
  import { actsAt, thingAt, type Act } from '../lib/acts';
  import { meet } from '../lib/help.svelte';
  import { helpers } from '../lib/helpers.svelte';
  import { keys } from '../lib/keys';
  import { show } from '../lib/shortcuts.svelte';
  import '../menu.css';

  let open = $state(false);
  let items = $state.raw<(Act | '-')[]>([]);
  let at = { x: 0, y: 0 };
  // The ⋯ helper (HP-1): on the thing under the pointer, and the menu's last line. Settings' two pictures say which
  // way they are themselves (`data-dots`), whatever the switch says.
  let dots = $state<{ el: Element; x: number; y: number } | null>(null);
  let foot = $state(false);
  const signed = (el: Element) => (el.closest<HTMLElement>('[data-dots]')?.dataset.dots ?? (helpers.on('dots') ? 'on' : 'off')) === 'on';
  // Where the menu opens: the pointer, as a box with no size.
  const anchor = { getBoundingClientRect: () => DOMRect.fromRect({ x: at.x, y: at.y, width: 0, height: 0 }) };

  async function menu(e: MouseEvent) {
    if (e.shiftKey || e.defaultPrevented) return;
    // While it is open Bits UI stops the page under it taking the pointer (`pointer-events: none` on <body>), so a
    // right-click on another thing lands on <html>: what is really under the pointer is looked up with that lifted.
    // (Read from the page, not from `open`: the press that came before this event has already closed the menu.)
    let on = e.target instanceof Element ? e.target : null;
    if (getComputedStyle(document.body).pointerEvents === 'none') {
      const was = document.body.style.pointerEvents;
      document.body.style.pointerEvents = 'auto';
      on = document.elementFromPoint(e.clientX, e.clientY);
      document.body.style.pointerEvents = was;
      if (on?.closest('.act-menu')) return e.preventDefault(); // on the menu itself: nothing
    }
    if (!on) return;
    e.preventDefault();
    // A text box, or words picked under the pointer: our own text menu (UX-19).
    const sel = getSelection();
    const field = on.closest<HTMLElement>('input, textarea, [contenteditable]:not([contenteditable="false"])');
    const list = field || (sel && !sel.isCollapsed && sel.containsNode(on, true)) ? textActs(field) : actsAt(on);
    if (!list?.length) return;
    if (open) (open = false), await tick(); // open on another thing: it closes and opens there
    // From the keyboard's menu key there is no pointer: it opens under the thing itself.
    const box = on.getBoundingClientRect();
    showAt(list, e.clientX || e.clientY ? { x: e.clientX, y: e.clientY } : { x: box.left, y: box.bottom }, on);
  }
  // UX-19: Cut, Copy, Paste and Select all for a text box (`field`) or words picked on the page (null). The field gets
  // the focus and its selection back before each runs (the menu took them); Paste reads the clipboard, which Chrome and
  // Edge ask leave for the first time; insertText keeps the box's own Undo and its input events.
  function textActs(field: HTMLElement | null): Act[] {
    const box = field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement ? field : null;
    const keep = box ? [box.selectionStart, box.selectionEnd] : null;
    const range = getSelection()?.rangeCount ? getSelection()!.getRangeAt(0).cloneRange() : null;
    const picked = box ? keep![0] !== keep![1] : !!range && !range.collapsed;
    const editable = !!field && !(box?.readOnly || box?.disabled) && !(box instanceof HTMLInputElement && /^(checkbox|radio|range|color|file|button|submit)$/.test(box.type));
    const back = () => {
      field?.focus();
      if (box && keep) box.setSelectionRange(keep[0], keep[1]);
      else if (range) getSelection()?.removeAllRanges(), getSelection()?.addRange(range);
    };
    const run = (command: string, text?: string) => () => (back(), document.execCommand(command, false, text));
    const paste = async () => {
      const text = await navigator.clipboard.readText().catch(() => null);
      if (text !== null) run('insertText', text)();
    };
    return [
      ...(editable && picked ? [{ name: 'Cut', key: 'Ctrl+X', run: run('cut') }] : []),
      ...(picked ? [{ name: 'Copy', key: 'Ctrl+C', run: run('copy') }] : []),
      ...(editable ? [{ name: 'Paste', key: 'Ctrl+V', run: () => void paste() }, { name: 'Select all', key: 'Ctrl+A', run: run('selectAll') }] : []),
    ];
  }

  function showAt(list: (Act | '-')[], where: { x: number; y: number }, on: Element) {
    at = where;
    items = list;
    foot = signed(on);
    if (!on.closest('[data-dots]')) helpers.used('dots'); // Learning mode (HP-6); a picture in Settings is not use
    dots = null;
    open = true;
  }

  // The ⋯ sits in the top right corner of the nearest thing under the pointer that has a list, a text box in it
  // included (the row's ⋯ stays while the pointer is on its words). A thing too low to hold it (a file's line, which
  // has its own buttons at that end) has it just past its end. Not under the top bar, and not while a button is down.
  let last = { x: 0, y: 0 };
  function hover(e: PointerEvent) {
    last = { x: e.clientX, y: e.clientY };
    if (meet.dots) return; // held by the tour (below)
    if (e.pointerType === 'touch' || e.buttons) dots = null;
    else put(e.target);
  }
  function put(on: EventTarget | null) {
    if (!(on instanceof Element) || on.closest('.act-dots')) return;
    const el = thingAt(on)?.el;
    if (!el || !signed(el)) return void (dots = null);
    const box = el.getBoundingClientRect();
    const ceiling = el.closest('dialog') ? 0 : parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bar-h')) || 0;
    if (box.bottom < ceiling + 30) dots = null;
    else if (box.height < 40) dots = { el, x: Math.min(box.right - 2, innerWidth - 28), y: box.top + (box.height - 22) / 2 };
    else dots = { el, x: box.right - 28, y: Math.max(box.top, ceiling) + 4 };
  }
  function fromDots(e: MouseEvent) {
    const el = dots?.el;
    const list = el?.isConnected && thingAt(el)?.list;
    const box = (e.currentTarget as Element).getBoundingClientRect();
    if (el && list) showAt(list, { x: box.left, y: box.bottom + 2 }, el);
  }
  // A scroll moves things under a pointer that stays still: the ⋯ goes to whatever is under it once the page has moved.
  $effect(() => {
    let frame = 0;
    const moved = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => dots && put(meet.dots ?? document.elementFromPoint(last.x, last.y)));
    };
    addEventListener('scroll', moved, { capture: true, passive: true });
    return () => (removeEventListener('scroll', moved, { capture: true }), cancelAnimationFrame(frame));
  });

  // Meet the helpers (HP-9): the tour holds the ⋯ on a thing while its card shows, wherever the pointer is.
  $effect(() => {
    if (!meet.dots) return;
    put(meet.dots);
    return () => (dots = null);
  });

  // The action runs once the menu has gone and nothing holds the keyboard, so a box it opens (a rename, a comment's
  // edit) takes the focus itself; `onCloseAutoFocus` below keeps Bits UI from moving it after.
  async function choose(act: Act) {
    open = false;
    await tick();
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    act.run();
  }

  // While it is open: Esc closes only the menu, and the key goes no further (not to the player, a recording or the
  // window under it: lib/keys.md, a capture layer stops the key itself).
  $effect(() => {
    if (open) return keys.on({ Escape: (e) => (e.stopPropagation(), e.preventDefault(), (open = false), true) }, { capture: true });
  });
</script>

<svelte:window oncontextmenu={menu} onpointerover={hover} />
<svelte:document onpointerleave={() => (dots = null)} />

<!-- Not in the Tab order: the keyboard has the menu key. The press is held back so the box being typed in keeps the cursor. -->
{#if dots}<button class="act-dots" data-over-windows style:left="{dots.x}px" style:top="{dots.y}px" tabindex="-1" aria-label="Menu" title="Menu (or right-click)"
    onpointerdown={(e) => e.preventDefault()} onclick={fromDots}><Icon of={IcEllipsis} /></button>{/if}

<DropdownMenu.Root bind:open>
  <DropdownMenu.Portal>
    <DropdownMenu.Content class="act-menu" customAnchor={anchor} side="bottom" align="start" sideOffset={2} collisionPadding={8} aria-label="Actions"
      onCloseAutoFocus={(e) => e.preventDefault()}>
      {#each items as item, i (i)}
        {#if item === '-'}
          <DropdownMenu.Separator class="act-line" />
        {:else}
          <DropdownMenu.Item class={item.danger ? 'act danger' : 'act'} onSelect={() => choose(item)}>{item.name}{#if item.key}<kbd>{show(item.key)}</kbd>{/if}</DropdownMenu.Item>
        {/if}
      {/each}
      {#if foot}<div class="act-foot">Shift+right-click: the browser’s menu</div>{/if}
    </DropdownMenu.Content>
  </DropdownMenu.Portal>
</DropdownMenu.Root>

<style>
  /* Over a window (z 20), under the tour's dimming (z 30). The menu's own styles are src/menu.css. */
  .act-dots { position: fixed; z-index: var(--z-act); display: grid; place-items: center; width: 24px; height: 22px; min-height: 0; padding: 0; border: 1px solid var(--line); border-radius: var(--radius-m);
    background: var(--ground); color: var(--muted); font-size: var(--text-l); line-height: 1; }
  .act-dots:hover { border-color: var(--muted); color: var(--ink); }
</style>
