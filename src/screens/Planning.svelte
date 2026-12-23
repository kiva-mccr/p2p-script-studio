<script lang="ts">
  import { opens, shows } from '../lib/opening.svelte';
  import { glide } from '../lib/glide';
  import { problem } from '../lib/problems';
  import CopyDetails from './CopyDetails.svelte';
  import { onDestroy, onMount, untrack, type Snippet } from 'svelte';
  import type { EditorView } from '@codemirror/view';
  import { combinePlans, readPlan, writePlan } from '../lib/planning';
  import { toggleList, type List } from '../lib/format';
  import MarkdownBox from './MarkdownBox.svelte';
  import { Toolbar } from 'bits-ui';
  import Icon from './Icon.svelte';
  import IcList from '@lucide/svelte/icons/list';
  import IcListOrdered from '@lucide/svelte/icons/list-ordered';
  import IcListChecks from '@lucide/svelte/icons/list-checks';
  import type { Draggable, Droppable } from '@dnd-kit/dom';
  import type { Carrier } from '../lib/lift.svelte';
  import { SIDES, SIDE_TABS, type Docks, type Side, type SideTab } from '../lib/docks.svelte';
  import Lift from './Lift.svelte';
  import SideDock from './SideDock.svelte';

  // The planning panel (AP-24, mock-up 23): a tab on the right edge of Write and Review opens notes, an outline and
  // the script's learning goals, kept in plan.md beside script.md. It saves on its own, like the script.
  // In Write the same panel has a second tab, Comments (RV-13, board 37): `comments` is its content, `count` the open ones
  // (null while they are still being read: a spinner, AP-75).
  // Each tab docks on the left or the right of the script (DK-1, `docks`, lib/docks.svelte.md): this file keeps the
  // plan and says what each tab shows, `SideDock.svelte` draws a side. The Editor opens Comments after a send back.
  // The plan is one box of live Markdown (LM-2, MarkdownBox): formatted, its tick boxes ticking with a click, and only
  // the caret's line showing its marks. Before, it was shown and a click swapped in a text box (#233, AP-71).
  // And a third, the Wiki (AP-69): `wiki` is its content; it can open wide (720 px) for long pages.
  // And Plugins (PL-1a): `plugins` is its content, given only while a plugin that shows as a tab is added.
  let {
    dir,
    comments,
    wiki,
    plugins,
    count = 0,
    looks = 0,
    locked = false,
    docks,
  }: {
    dir: FileSystemDirectoryHandle; comments?: Snippet; wiki?: Snippet; plugins?: Snippet; count?: number | null; looks?: number;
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
  const have = $derived(SIDE_TABS.filter((t) => (t === 'planning' ? !locked : t === 'comments' ? !!comments : t === 'wiki' ? !!wiki : !!plugins)));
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
  const takes = (side: Side, carrier: Carrier | null) => (node: HTMLElement) => {
    if (!carrier) return; // the library is not here yet (AR-7e)
    const { lib, manager } = carrier;
    const half = new lib.Droppable({ id: side, element: node, accept: 'tab', collisionDetector: lib.pointerIntersection }, manager);
    return () => half.destroy();
  };
  function putDown(source: Draggable, target: Droppable | null, dropped: boolean) {
    carried = false;
    over = null;
    if (dropped && target) docks.move((source.data as { tab: SideTab }).tab, target.id as Side);
  }

  // The list buttons above the box (AP-24), on the lines the caret or selection is on.
  let box = $state<EditorView>();
  // A strip joined to the box's top, its own toolbar (KP-79, Kiva's pick B): Bits UI's Toolbar walks it with ← →.
  const LISTS: { kind: List; icon: typeof IcList; name: string }[] = [
    { kind: 'bullet', icon: IcList, name: 'Bulleted list' },
    { kind: 'number', icon: IcListOrdered, name: 'Numbered list' },
    { kind: 'tick', icon: IcListChecks, name: 'Tick box (again to tick it)' },
  ];
  // Held once the box is made (it fetched it), so a click changes the text at once, before the next key lands.
  let lib: typeof import('../lib/livemd') | undefined;
  $effect(() => void (box && import('../lib/livemd').then((l) => (lib = l))));
  function list(kind: List) {
    if (!box || !lib) return;
    lib.change(box, (t, a, b) => toggleList(t, a, b, kind));
    box.focus();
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

<svelte:document onvisibilitychange={() => document.hidden && status === 'waiting' && save()} />

<Lift scrolls={false} onStart={() => (carried = true)} onAt={(target) => (over = target ? (target.id as Side) : null)} onEnd={putDown}>
  {#snippet children(carrier)}
    {#each SIDES as side (side)}
      <SideDock {side} {docks} {count} {carrier} {body} tour={toured === side} />
      <div class="half {side}" class:carried class:over={over === side} aria-hidden="true" {@attach takes(side, carrier)}><span><b>Dock on the {side}</b></span></div>
    {/each}
  {/snippet}
</Lift>

{#snippet body(tab: SideTab)}
  {#if tab === 'comments'}
    <div {@attach glide} class="body">{@render comments?.()}</div>
  {:else if tab === 'wiki'}
    <div {@attach glide} class="body">{@render wiki?.()}</div>
  {:else if tab === 'plugins'}
    {@render plugins?.()}
  {:else}
    <div class="body plan">
      {#if ready}
        <Toolbar.Root class="lists" aria-label="Lists">
          {#each LISTS as tool (tool.kind)}
            <Toolbar.Button class="tool" aria-label={tool.name} title={tool.name} onmousedown={(e) => e.preventDefault()} onclick={() => list(tool.kind)}><Icon of={tool.icon} size={16} /></Toolbar.Button>
          {/each}
        </Toolbar.Root>
        <MarkdownBox bind:value={text} bind:box oninput={changed} label="Planning notes"
          placeholder="Learning goals, an outline, notes… anything that helps you plan this video. Not part of the script." />
      {/if}
    </div>
    <p class="foot" aria-live="polite">
      Kept with the script, in plan.md{status === 'failed' ? " · Couldn't save, trying again" : status === 'saving' ? ' · Saving…' : status === 'waiting' ? ' · Editing…' : ''}{#if status === 'failed'}<CopyDetails message={PLAN_FAILED} />{/if}
    </p>
  {/if}
{/snippet}

<style>
  .body { flex: 1; overflow-y: auto; padding: 12px 20px 16px; font-size: var(--text-l); }
  .plan :global(.md > .cm-editor > .cm-scroller > .cm-content) { min-height: 50vh; }
  .plan :global(.lists) { display: flex; gap: 2px; padding: 3px 6px; border: 1px solid var(--line-strong); border-bottom: 0;
    border-radius: var(--radius-l) var(--radius-l) 0 0; background: var(--tray); }
  .plan :global(.lists + .md) { border-top-left-radius: 0; border-top-right-radius: 0; }
  .plan :global(.tool) { display: grid; place-items: center; width: 32px; height: 28px; border: 0; border-radius: var(--radius-m); background: none; color: var(--ink-2); }
  .plan :global(.tool:hover) { background: var(--ground); color: var(--accent); }
  .foot { margin: 0; padding: 10px 20px 14px; border-top: 1px solid var(--tray); font-size: var(--text-s); color: var(--muted); }
  /* Where a carried tab can be put down: each half of the window, shown as a dashed box the panel's size at its edge. */
  .half { position: fixed; z-index: var(--z-bar); top: var(--bar-h, 0px); bottom: 0; width: 50%; visibility: hidden; pointer-events: none; }
  .half.left { left: 0; }
  .half.right { right: 0; }
  .half.carried { visibility: visible; }
  .half span { position: absolute; top: 8px; bottom: 8px; width: 364px; display: grid; place-items: center; border: 2px dashed var(--line); border-radius: var(--radius-xl);
    background: color-mix(in srgb, var(--muted) 6%, transparent); }
  .half b { padding: 4px 10px; border-radius: var(--radius-l); background: var(--ground); color: var(--muted); font-size: var(--text-l); font-weight: 600; }
  .half.left span { left: 8px; }
  .half.right span { right: 8px; }
  .half.over span { border-color: var(--accent); background: color-mix(in srgb, var(--accent) 14%, transparent); }
  .half.over b { color: var(--accent); }
</style>
