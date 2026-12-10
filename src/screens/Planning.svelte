<script lang="ts">
  import { opens, shows } from '../lib/opening.svelte';
  import { glide } from '../lib/glide';
  import { problem } from '../lib/problems';
  import CopyDetails from './CopyDetails.svelte';
  import { onDestroy, onMount, tick, untrack, type Snippet } from 'svelte';
  import { caretAt } from '../lib/caret';
  import { combinePlans, flipTick, placeIn, planLines, readPlan, writePlan } from '../lib/planning';
  import { keep, recall } from '../lib/remember';
  import TextField from './TextField.svelte';
  import NoteText from './NoteText.svelte';
  import Spin from './Spin.svelte';

  // The planning panel (AP-24, mock-up 23): a tab on the right edge of Write and Review opens notes, an outline and
  // the script's learning goals, kept in plan.md beside script.md. It saves on its own, like the script.
  // In Write the same panel has a second tab, Comments (RV-13, board 37): `comments` is its content, `count` the open ones
  // (null while they are still being read: a spinner, AP-75).
  // Open or closed, and which tab, are this browser's (the Editor opens it on Comments after a send back).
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
    open = $bindable(),
    tab = $bindable(),
  }: {
    dir: FileSystemDirectoryHandle; comments?: Snippet; wiki?: Snippet; count?: number | null; looks?: number; review?: boolean;
    locked?: boolean; // a published script (YT-1c): the plan goes, Comments and the wiki stay
    open: boolean; tab: 'planning' | 'comments' | 'wiki';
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
  // The panel fills the window below the top bar, which stays up (UX-4), and below the example's banner while that shows.
  let panel = $state<HTMLElement>();
  let height = $state(0);
  const fit = () => panel && (height = innerHeight - Math.max(0, panel.getBoundingClientRect().top));
  $effect(() => {
    if (panel) fit();
  });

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

  // Kept in this browser, like folded columns.
  $effect(() => keep('planning-open', open ? '1' : ''));
  $effect(() => keep('side-tab', tab === 'planning' ? '' : tab));
  const showing = $derived(comments && (tab === 'comments' || (locked && tab !== 'wiki')) ? 'comments' : wiki && tab === 'wiki' ? 'wiki' : 'planning');
  // Opening the panel, or another of its tabs, from the click until it shows (AR-10): `panel: Planning` above is the
  // panel made with the script, open or not.
  shows('panel: side', () => open && ready && !!showing);
  const show = (to: 'planning' | 'comments' | 'wiki') => ((tab = to), (open = true));
  // The tour's Wiki step (Tour.svelte) shows the Wiki tab, then puts the panel back as it was. Neither is remembered
  // beyond what the panel always keeps.
  $effect(() => {
    let before: { open: boolean; tab: typeof tab } | null = null;
    const tour = (e: Event) => {
      if ((e as CustomEvent<boolean>).detail) {
        if (wiki && !before) (before = { open, tab }), show('wiki');
      } else if (before) ((open = before.open), (tab = before.tab), (before = null));
    };
    addEventListener('tour-wiki', tour);
    return () => removeEventListener('tour-wiki', tour);
  });
  let wide = $state(recall('wiki-wide') === '1');
  $effect(() => keep('wiki-wide', wide ? '1' : ''));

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
    const box = panel?.querySelector<HTMLTextAreaElement>('.plan textarea');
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

<svelte:window onscroll={fit} onresize={fit} onpointerdown={away} />
<svelte:document onvisibilitychange={() => document.hidden && status === 'waiting' && save()} />

{#if open}
  <aside class="panel" class:wide={showing === 'wiki' && wide} data-tour="side" aria-label={showing === 'comments' ? 'Comments' : showing === 'wiki' ? 'Wiki' : 'Planning'} bind:this={panel} style:height={height ? `${height}px` : null}>
    <div class="top">
      {#if comments}
        <div class="tabs" role="group" aria-label="Panel">
          {#if !locked}<button aria-pressed={showing === 'planning'} onclick={() => (tab = 'planning')}>Planning</button>{/if}
          <button aria-pressed={showing === 'comments'} onclick={() => (tab = 'comments')}>Comments · {#if count === null}<Spin after={500} />{:else}{count}{/if}</button>
          {#if wiki}<button aria-pressed={showing === 'wiki'} onclick={() => (tab = 'wiki')}>Wiki</button>{/if}
        </div>
      {:else}
        <h2>Planning</h2>
      {/if}
      <span class="right">
        {#if showing === 'wiki'}
          <button class="close" aria-label={wide ? 'Narrow the wiki' : 'Open the wiki wide'} title={wide ? 'Narrow' : 'Open wide'} aria-pressed={wide} onclick={() => (wide = !wide)}>{wide ? '⤡' : '⤢'}</button>
        {/if}
        <button class="close" aria-label="Close {showing}" title="Close" onclick={() => (open = false)}>›</button>
      </span>
    </div>
    {#if showing === 'comments'}
      <div {@attach glide} class="body">{@render comments?.()}</div>
    {:else if showing === 'wiki'}
      <div {@attach glide} class="body">{@render wiki?.()}</div>
    {:else}
      <div class="body plan">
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
  </aside>
{:else}
  <aside class="edge" data-tour="side">
    {#if !locked}<button class="tab" aria-label="Open planning" title="Open planning" onclick={() => show('planning')}>
      <span aria-hidden="true">‹</span><span class="word">Planning</span>
    </button>{/if}
    {#if comments}
      <button class="tab talk" aria-label={count === null ? 'Open comments, still reading them' : `Open comments, ${count} open`} title="Open comments" onclick={() => show('comments')}>
        <span aria-hidden="true">‹</span><span class="word">Comments · {#if count === null}<Spin after={500} />{:else}{count}{/if}</span>
      </button>
    {/if}
    {#if wiki}
      <button class="tab" aria-label="Open the wiki" title="Open the wiki" onclick={() => show('wiki')}>
        <span aria-hidden="true">‹</span><span class="word">Wiki</span>
      </button>
    {/if}
  </aside>
{/if}

<style>
  aside { position: sticky; top: var(--bar-h, 0px); flex: 0 0 auto; align-self: flex-start; }
  .edge { display: flex; flex-direction: column; gap: 8px; padding-top: 72px; }
  .tab { display: flex; flex-direction: column; align-items: center; gap: 8px; width: 34px; min-height: 120px; padding: 12px 0;
    border: 1px solid #dadada; border-right: 0; border-radius: 8px 0 0 8px; background: #fafafa; color: #3d3d3d; font-size: 13px; font-weight: 500; }
  .tab:hover { background: #f0f3fc; color: var(--accent); }
  .tab.talk { border-color: #c9d6f5; background: #eef2fb; color: var(--accent); }
  .tab span:first-child { font-size: 16px; line-height: 1; }
  .word { writing-mode: vertical-rl; transform: rotate(180deg); letter-spacing: 0.02em; }
  .right { display: flex; }
  /* Wide, it keeps its 380 px place and lies over the columns' right side, which can't get any narrower. */
  .panel.wide { width: min(720px, 60vw); margin-left: calc(380px - min(720px, 60vw)); z-index: 5; /* over the timeline's drawer (4) too */ background: #fff; box-shadow: -8px 0 24px rgba(0, 0, 0, 0.08); }
  .panel { width: 380px; box-sizing: border-box; height: 100vh; display: flex; flex-direction: column; border-left: 1px solid var(--line); background: #fcfcfc; }
  .top { display: flex; align-items: center; justify-content: space-between; padding: 8px 8px 8px 12px; border-bottom: 1px solid #eee; }
  .tabs { display: flex; gap: 2px; padding: 3px; border-radius: 8px; background: #f2f2f2; }
  .tabs button { min-height: 34px; padding: 0 12px; border: 0; border-radius: 6px; background: none; color: var(--muted); font-size: 13px; font-weight: 500; }
  .tabs button[aria-pressed='true'] { background: #fff; color: var(--ink); box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08); }
  h2 { margin: 0 0 0 8px; font-size: 15px; font-weight: 600; }
  .close { min-width: 44px; min-height: 44px; border: 0; border-radius: 8px; background: none; color: #3d3d3d; font-size: 18px; }
  .close:hover { background: #f0f0f0; }
  .body { flex: 1; overflow-y: auto; padding: 12px 20px 16px; font-size: 14px; }
  .plan :global(textarea) { min-height: 50vh; }
  .notes { min-height: 50vh; cursor: text; border-radius: 4px; }
  .notes:focus-visible { outline: 2px solid var(--accent); outline-offset: 6px; }
  .foot { margin: 0; padding: 10px 20px 14px; border-top: 1px solid #f0f0f0; font-size: 12px; color: var(--muted); }
</style>
