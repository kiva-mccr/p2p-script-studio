<script lang="ts">
  import { opens, shows } from '../lib/opening.svelte';
  import { glide } from '../lib/glide';
  import { problem } from '../lib/problems';
  import CopyDetails from './CopyDetails.svelte';
  import { onDestroy, onMount, tick, untrack, type Snippet } from 'svelte';
  import { caretAt } from '../lib/caret';
  import { combinePlans, flipTick, placeIn, planLines, readPlan, writePlan } from '../lib/planning';
  import TextField from './TextField.svelte';
  import NoteText from './NoteText.svelte';
  import { Droppable, type Draggable } from '@dnd-kit/dom';
  import { pointerIntersection } from '@dnd-kit/collision';
  import { SIDES, SIDE_TABS, type Docks, type Side, type SideTab } from '../lib/docks.svelte';
  import Lift from './Lift.svelte';
  import SideDock from './SideDock.svelte';

  // The planning panel (AP-24, mock-up 23): a tab on the right edge of Write and Review opens notes, an outline and
  // the script's learning goals, kept in plan.md beside script.md. It saves on its own, like the script.
  // In Write the same panel has a second tab, Comments (RV-13, board 37): `comments` is its content, `count` the open ones
  // (null while they are still being read: a spinner, AP-75).
  // Each tab docks on the left or the right of the script (DK-1, `docks`, lib/docks.svelte.md): this file keeps the
  // plan and says what each tab shows, `SideDock.svelte` draws a side. The Editor opens Comments after a send back.
  // The plan is shown (#233, board 82; in Write too since AP-71, #395): its tick boxes tick with a click, a click elsewhere
  // opens the text box right where it landed (#395: the user found double-click awkward), and Esc or a click outside
  // the box shows the plan again.
  // And a third, the Wiki (AP-69): `wiki` is its content; it can open wide (720 px) for long pages.
  let {
    dir,
    comments,
    wiki,
    count = 0,
    looks = 0,
    review = false,
    locked = false,
    docks,
  }: {
    dir: FileSystemDirectoryHandle; comments?: Snippet; wiki?: Snippet; count?: number | null; looks?: number; review?: boolean;
    locked?: boolean; // a published script (YT-1c): the plan goes, Comments and the wiki stay
    docks: Docks;
  } = $props();
  opens('panel: Planning', () => ready);

  const SAVE_AFTER = 1500; // ms after the last change, as the script
  const RETRY_AFTER = 6000;
  const PLAN_FAILED = "The plan couldn't be saved, trying again"; // the copy icon's key; the foot says it shorter

  let text = $state('');
  let ready = $state(false);
  let status = $state<'saved' | 'waiting' | 'saving' | 'failed'>('saved');
  let onDisk = ''; // plan.md as last read or written here
  let timer: ReturnType<typeof setTimeout> | undefined;
  onMount(async () => {
    try {
      text = onDisk = await readPlan(dir);
      ready = true;
    } catch {
      status = 'failed';
    }
  });
  // Someone else's save is looked for with the Editor's 5 s check, when it looks inside the script (PF-15).
  $effect(() => {
    if (looks) untrack(check);
  });

  onDestroy(() => {
    clearTimeout(timer);
    if (status === 'waiting' || status === 'failed') save();
  });

  // The tabs there are now: no Planning on a published script (YT-1c), only Planning in Review.
  const have = $derived(SIDE_TABS.filter((t) => (t === 'planning' ? !locked : t === 'comments' ? !!comments : !!wiki)));
  $effect.pre(() => {
    docks.have = have;
    return () => (docks.have = []);
  });
  // Opening a panel, or another of its tabs, from the click until it shows (AR-10): `panel: Planning` above is the
  // panel made with the script, open or not.
  shows('panel: side', () => ready && SIDES.some((s) => docks.open[s] && !!docks.showing(s)));
  // The tour's ring goes round the side of the tab last asked for, or the side that has tabs.
  const toured = $derived<Side>(have.includes(docks.last) ? docks.side(docks.last) : docks.tabs('right').length ? 'right' : 'left');
  // The tour's Wiki step (Tour.svelte) shows the Wiki tab, then puts its side back as it was.
  $effect(() => {
    let before: ReturnType<Docks['snap']> | null = null;
    const tour = (e: Event) => {
      if ((e as CustomEvent<boolean>).detail) {
        if (wiki && !before) (before = docks.snap(docks.side('wiki'))), docks.show('wiki');
      } else if (before) (docks.put(before), (before = null));
    };
    addEventListener('tour-wiki', tour);
    return () => removeEventListener('tour-wiki', tour);
  });

  // A tab carried (Lift.md): each half of the window takes it, and says so while one is in the air.
  let carried = $state(false);
  let over = $state<Side | null>(null);
  const takes = (side: Side, manager: ConstructorParameters<typeof Droppable>[1]) => (node: HTMLElement) => {
    const half = new Droppable({ id: side, element: node, accept: 'tab', collisionDetector: pointerIntersection }, manager);
    return () => half.destroy();
  };
  function putDown(source: Draggable, target: Droppable | null, dropped: boolean) {
    carried = false;
    over = null;
    if (dropped && target) docks.move((source.data as { tab: SideTab }).tab, target.id as Side);
  }

  // The plan is shown until it is clicked, and starts shown again on each switch between Write and Review.
  // An empty plan is the text box straight away; typing in it counts as editing, so it stays the box.
  let editing = $state(false);
  $effect(() => {
    void review;
    untrack(() => (editing = false));
  });
  const lines = $derived(planLines(text));
  const typing = $derived(editing || !lines.length);
  let shown = $state<HTMLElement>();
  let plan = $state<HTMLElement>();

  // A click puts the caret where it landed (`placeIn` matches the shown words against plan.md's line), at the
  // same height in the window, so nothing seems to move; with no line under it, at the end.
  async function edit(e?: MouseEvent) {
    let at = text.length;
    const word = e && (e.target as Element).closest?.('[data-line]');
    if (e && word) {
      const index = Number(word.getAttribute('data-line'));
      const place = document.caretPositionFromPoint?.(e.clientX, e.clientY);
      const words = word.classList.contains('words') ? word : word.querySelector('.words');
      let before = '';
      if (place && words?.contains(place.offsetNode)) {
        const range = document.createRange();
        range.setStart(words, 0);
        range.setEnd(place.offsetNode, place.offset);
        before = range.toString();
      } else if (words) before = words.textContent ?? '';
      at = placeIn(text, index, before);
    }
    getSelection()?.removeAllRanges();
    editing = true;
    await tick();
    const box = plan?.querySelector<HTMLTextAreaElement>('textarea');
    if (!box) return;
    box.focus({ preventScroll: true });
    box.setSelectionRange(at, at);
    const body = box.closest<HTMLElement>('.body');
    if (e && body) body.scrollTop += box.getBoundingClientRect().top + caretAt(box, at).top - e.clientY + 10;
  }
  async function done() {
    editing = false;
    await tick();
    shown?.focus();
  }
  // Esc, or a press anywhere but the box and its list buttons.
  function away(e: PointerEvent) {
    if (editing && !(e.target as Element).closest?.('.plan .typing')) editing = false;
  }
  // A tick saves as typing does.
  function flip(index: number) {
    text = flipTick(text, index);
    changed();
  }

  function changed() {
    status = 'waiting';
    clearTimeout(timer);
    timer = setTimeout(save, SAVE_AFTER);
  }

  // Someone else's save, read again before writing, is combined with yours (`combinePlans`).
  async function save() {
    clearTimeout(timer);
    if (!ready) return;
    status = 'saving';
    const mine = text;
    try {
      const theirs = await readPlan(dir);
      const next = combinePlans(onDisk, mine, theirs);
      if (next !== theirs) await writePlan(dir, next);
      onDisk = next;
      if (text === mine) {
        text = next;
        status = 'saved';
      } else changed(); // typed while saving
    } catch (e) {
      problem(PLAN_FAILED, 'saving plan.md', e);
      status = 'failed';
      timer = setTimeout(save, RETRY_AFTER);
    }
  }

  // With nothing waiting, someone else's save shows quietly; a plan read for the first time is read here too.
  async function check() {
    if (document.hidden || (ready && status !== 'saved')) return;
    try {
      const now = await readPlan(dir);
      if (!ready) ((text = onDisk = now), (ready = true), (status = 'saved'));
      else if (now !== onDisk && status === 'saved') text = onDisk = now;
    } catch {
      // OneDrive may be busy; the next look tries again.
    }
  }
</script>

<svelte:window onpointerdown={away} />
<svelte:document onvisibilitychange={() => document.hidden && status === 'waiting' && save()} />

<Lift scrolls={false} onStart={() => (carried = true)} onAt={(target) => (over = target ? (target.id as Side) : null)} onEnd={putDown}>
  {#snippet children(manager)}
    {#each SIDES as side (side)}
      <SideDock {side} {docks} {count} {manager} {body} tour={toured === side} />
      <div class="half {side}" class:carried class:over={over === side} aria-hidden="true" {@attach takes(side, manager)}><span><b>Dock on the {side}</b></span></div>
    {/each}
  {/snippet}
</Lift>

{#snippet body(tab: SideTab)}
  {#if tab === 'comments'}
    <div {@attach glide} class="body">{@render comments?.()}</div>
  {:else if tab === 'wiki'}
    <div {@attach glide} class="body">{@render wiki?.()}</div>
  {:else}
    <div class="body plan" bind:this={plan}>
      {#if ready && !typing}
        <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions (Enter edits; its boxes are its own) -->
        <div class="notes" role="group" aria-label="The plan, click or Enter to edit" tabindex="0" bind:this={shown}
          onclick={(e) => !(e.target as Element).closest('input, a') && getSelection()?.isCollapsed !== false && edit(e)}
          onkeydown={(e) => e.key === 'Enter' && e.target === shown && (e.preventDefault(), edit())}>
          <NoteText text={text} onflip={flip} />
        </div>
      {:else if ready}
        <!-- svelte-ignore a11y_no_static_element_interactions (Esc in the box inside) -->
        <div class="typing" onfocusin={() => (editing = true)} onkeydown={(e) => e.key === 'Escape' && lines.length && (e.stopPropagation(), done())}>
          <TextField bind:value={text} oninput={changed} lists label="Planning notes"
            placeholder="Learning goals, an outline, notes… anything that helps you plan this video. Not part of the script." />
        </div>
      {/if}
    </div>
    <p class="foot" aria-live="polite">
      Kept with the script, in plan.md{status === 'failed' ? " · Couldn't save, trying again" : status === 'saving' ? ' · Saving…' : status === 'waiting' ? ' · Editing…' : ''}{#if status === 'failed'}<CopyDetails message={PLAN_FAILED} />{/if}
    </p>
  {/if}
{/snippet}

<style>
  .body { flex: 1; overflow-y: auto; padding: 12px 20px 16px; font-size: 14px; }
  .plan :global(textarea) { min-height: 50vh; }
  .notes { min-height: 50vh; cursor: text; border-radius: 4px; }
  .notes:focus-visible { outline: 2px solid var(--accent); outline-offset: 6px; }
  .foot { margin: 0; padding: 10px 20px 14px; border-top: 1px solid #f0f0f0; font-size: 12px; color: var(--muted); }
  /* Where a carried tab can be put down: each half of the window, shown as a dashed box the panel's size at its edge. */
  .half { position: fixed; z-index: 7; top: var(--bar-h, 0px); bottom: 0; width: 50%; visibility: hidden; pointer-events: none; }
  .half.left { left: 0; }
  .half.right { right: 0; }
  .half.carried { visibility: visible; }
  .half span { position: absolute; top: 8px; bottom: 8px; width: 364px; display: grid; place-items: center; border: 2px dashed var(--line); border-radius: 10px;
    background: color-mix(in srgb, var(--muted) 6%, transparent); }
  .half b { padding: 4px 10px; border-radius: 8px; background: var(--ground); color: var(--muted); font-size: 14px; font-weight: 600; }
  .half.left span { left: 8px; }
  .half.right span { right: 8px; }
  .half.over span { border-color: var(--accent); background: color-mix(in srgb, var(--accent) 14%, transparent); }
  .half.over b { color: var(--accent); }
</style>
