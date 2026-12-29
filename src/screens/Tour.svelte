<script lang="ts">
  import Icon from './Icon.svelte';
  import IcRotateCw from '@lucide/svelte/icons/rotate-cw';
  import { shows } from '../lib/opening.svelte';
  import { tick, untrack } from 'svelte';
  import { prefersReducedMotion } from 'svelte/motion';
  import { keys } from '../lib/keys';
  import { helpers } from '../lib/helpers.svelte';
  import { feedback, meet, settingsAsk } from '../lib/help.svelte';
  import { fileDrag } from '../lib/filedrag.svelte';
  import { skipTours, TABS, tourDue, tourSeen, TOURED, tourSteps, tourTaken, yourTurn, type Demo, type PartNo, type Step, type Tab } from '../lib/tour';
  import Pointer from './Pointer.svelte';
  import TourDemo from './TourDemo.svelte';
  import RepliesPeek from './RepliesPeek.svelte';

  // The guided tour in the example (AP-34, board 53). tab: the open tab; again: goes up when Take the tour is clicked;
  // onTab: shows another tab (the helpers part plays on Write).
  // part: which part of the tour the script is for (BX-24c, lib/tour.ts's PARTS).
  // again is undefined outside the example (TR-4): only Meet the helpers plays there, never a tab's tour.
  let { tab, again, part = 0, onTab }: { tab: Tab; again?: number; part?: PartNo; onTab: (to: Tab) => void } = $props();

  const PAD = 6; // room around the part shown
  const GAP = 12; // between it and the card
  const EDGE = 16; // the card keeps this far from the window's edges
  const RING = 3; // the ring's width, drawn outside the hole

  let playing = $state<Tab | null>(null);
  let at = $state(0); // the step shown; steps.length is the "Your turn" card
  let steps = $state<Step[]>([]);
  shows('tour: step', () => (void at, steps.length > 0));
  let hole = $state<{ x: number; y: number; w: number; h: number } | null>(null);
  let card = $state({ x: 0, y: 0 });
  let cardEl = $state<HTMLElement>();
  let nextEl = $state<HTMLButtonElement>();
  let shown: Element[] = []; // the part shown, in pieces
  let unfolded = false; // the timeline's drawer was asked to open for this step
  let wikiShown = false; // the side panel was asked to show the Wiki for this step
  let glide = $state(false); // the ring and card slide to a new step, but follow a part that moves (a scroll) at once
  let glideTimer: ReturnType<typeof setTimeout> | undefined;
  let seenAgain = untrack(() => again); // a new script opened after Take the tour doesn't replay it
  // Meet the helpers (HP-9), the optional last part: one card per helper that is on, on Write.
  let meeting = $state(false);
  let paused = $state(false); // Settings is open from "Turn this helper off…": the tour waits behind it
  let before = $state.raw<{ tab: Tab; steps: Step[] } | null>(null); // the tour whose last card it was taken from: Back returns there
  let lit = false; // the Images & files cells were lit for the "Drop here" card
  // The gesture the card's step acts out (TR-2, TourDemo.md), once its part is ringed.
  let acting = $state.raw<{ demo: Demo; part: Element } | null>(null);
  let demoEl = $state<TourDemo>();

  // A tab's tour plays only from Take the tour (KP-114: it started by itself on a first visit, beside the welcome
  // that offers it): the open tab's at once, then each other tab's the first time it opens, unless every helper is
  // off (KP-77).
  $effect(() => {
    const now = tab;
    if (meet.asked) {
      if (now !== 'write') return void onTab('write');
      meet.playing = true; // set before the ask is taken: outside the example Editor.svelte keeps this screen for either
      meet.asked = false;
      untrack(meetHelpers);
    } else if (meeting) {
      return;
    } else if (again !== seenAgain) {
      if (!TOURED[part].includes(now)) return void onTab('write'); // this part has nothing on the open tab: it starts on Write
      seenAgain = again;
      tourTaken();
      start(now);
    } else if (again !== undefined && playing !== now && tourDue(now, part) && helpers.all) start(now);
  });
  $effect(() => () => void (meet.playing = false));

  // Waits for the tab's first part to be drawn (a script takes a moment to open), checked every frame, then shows the
  // first step at once (AR-10k): the ring follows the part while pictures come in, and scrolls to it again if it slides
  // off screen. A later step's part is looked for when its step comes (show()), not waited for here.
  async function start(which: Tab) {
    // The cards are what the tab's screens declare (TR-1, lib/tour.md), read once they are drawn: none, no tour.
    let list = tourSteps(which, part);
    const until = performance.now() + 5000;
    while (!(part === 3 ? list.some(find) : find(list[0])) && performance.now() < until) {
      await frame();
      list = tourSteps(which, part);
    }
    if (part === 3) list = list.filter(find); // unpublished, the published example has no note to ring
    if (which !== tab || !list.length) return;
    helpers.welcomed(); // a tour is an answer to the welcome (HP-7): its card never sits beside the tour's
    steps = [...list];
    playing = which;
    show(0);
  }

  const helperSteps = () => tourSteps('helpers').filter((step) => helpers.on(step.helper!));

  // The helpers part waits for Write's rows as a tab's tour waits for its first part. With every helper off there is
  // no card: it goes straight to where they are switched on.
  async function meetHelpers() {
    if (playing) finish();
    paused = false;
    meeting = true;
    // Cards declared by screens that load when opened: Join's in HistoryTree (TR-4), Select words to comment's in ReviewRow (RM-2).
    await Promise.all([import('./HistoryTree.svelte'), import('./ReviewRow.svelte')]).catch(() => {});
    const until = performance.now() + 5000;
    while (!document.querySelector('[data-tour="row"]') && performance.now() < until) await frame();
    if (tab !== 'write') return void (meeting = meet.playing = false);
    helpers.welcomed();
    steps = helperSteps();
    playing = 'write';
    if (steps.length) show(0);
    else toSettings();
  }

  // The offer on a tour's last card: that tour is over, and Back on the first helper's card returns to its last card.
  function toHelpers() {
    const from = { tab: playing!, steps };
    finish();
    before = from;
    meet.asked = true;
  }

  // The helpers part ends where every switch is: Settings › Help and helpers, none lit.
  function toSettings() {
    finish();
    settingsAsk.helper = 'all';
  }

  // "Turn this helper off…": Settings opens at this helper, lit, and the tour waits; closed, the same card is back,
  // or the next helper's if this one was switched off there.
  function turnOff() {
    paused = true;
    release();
    settingsAsk.helper = steps[at].helper!;
  }
  $effect(() => {
    if (!paused || settingsAsk.helper !== null) return;
    untrack(() => {
      paused = false;
      steps = helperSteps();
      if (steps.length) show(Math.min(at, steps.length - 1));
      else finish();
    });
  });

  // What a helper's card held up is put away: the ⋯ on its row, the lit cells.
  function release() {
    meet.dots = null;
    if (lit) fileDrag.on = lit = false;
  }

  const frame = () => new Promise((r) => requestAnimationFrame(r));
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

  // The part can still move under a step (a preview loading, the top bar or the drawer changing, a panel scrolling):
  // its box is checked every frame and the ring and card follow it (issue #208). Watching only the page's size missed
  // moves that don't change it.
  $effect(() => {
    if (!playing) return;
    let last = '';
    let frame = requestAnimationFrame(function follow() {
      if (shown.length && box().width) {
        const r = box();
        // What the card keeps clear of counts too: Feedback's strip and sample box come in and settle after the outline.
        const near = [...document.querySelectorAll('[data-tour-clear], [data-tour-avoid]')].map((el) => {
          const b = el.getBoundingClientRect();
          return `${b.left} ${b.top} ${b.width} ${b.height}`;
        });
        const now = `${r.left} ${r.top} ${r.width} ${r.height} ${innerWidth} ${innerHeight} ${near.join(' ')}`;
        if (now !== last) {
          last = now;
          inView(); // it moved off screen (a picture above it came in): scroll to it again
          place();
        }
      }
      frame = requestAnimationFrame(follow);
    });
    return () => cancelAnimationFrame(frame);
  });

  // A helper's card (HP-9) rings the helper's sign itself, the first on the page.
  function find(step: Step | undefined): Element | null {
    return step ? document.querySelector(step.sign ?? `[data-tour="${step.target}"]`) : null;
  }

  // The part, with the pieces beside it marked data-tour-with (a row's flag and § sit outside its tools). A part marked
  // data-tour-pieces is ringed round only its pieces inside marked data-tour-piece (the top bar's buttons: the part
  // itself stretches across the bar's empty middle).
  function parts(step: Step | undefined): Element[] {
    const first = find(step);
    if (!first) return [];
    if (first.hasAttribute('data-tour-pieces')) {
      const pieces = [...first.querySelectorAll(':scope > [data-tour-piece]')];
      if (pieces.length) return [first, ...pieces]; // the part keeps tour-on; box() leaves it out
    }
    if (step!.sign) return [first];
    return [first, ...(first.parentElement?.querySelectorAll(`:scope > [data-tour-with="${step!.target}"]`) ?? [])];
  }

  // The box round all of the part's pieces.
  function box(): DOMRect {
    const pieces = shown.length > 1 ? shown.filter((el) => !el.hasAttribute('data-tour-pieces')) : shown;
    const all = pieces.map((el) => el.getBoundingClientRect());
    const x = Math.min(...all.map((r) => r.left));
    const y = Math.min(...all.map((r) => r.top));
    return new DOMRect(x, y, Math.max(...all.map((r) => r.right)) - x, Math.max(...all.map((r) => r.bottom)) - y);
  }

  // A step marked unfold opens the timeline's drawer; leaving it asks the drawer to fold again (it does only if the tour
  // opened it). Timeline.svelte listens for the 'tour-drawer' event.
  function drawer(open: boolean) {
    if (open === unfolded) return;
    unfolded = open;
    dispatchEvent(new CustomEvent('tour-drawer', { detail: open }));
  }

  // A step marked wiki shows the side panel's Wiki tab; leaving it asks the panel to go back as it was (Planning.svelte
  // listens for the 'tour-wiki' event).
  function wikiTab(open: boolean) {
    if (open === wikiShown) return;
    wikiShown = open;
    dispatchEvent(new CustomEvent('tour-wiki', { detail: open }));
  }

  let showing = 0; // the latest show(): an earlier one still waiting (the drawer sliding) stops when it wakes

  async function show(i: number, back = false) {
    const mine = ++showing;
    acting = null;
    for (const el of shown) el.classList.remove('tour-on');
    clearTimeout(glideTimer);
    glide = true;
    at = i;
    // A helper's card on another tab (TR-4: Join on History's timeline) shows that tab; the others are on Write.
    const page = meeting && steps[i] ? (steps[i].tab ?? 'write') : tab;
    if (page !== tab) {
      onTab(page);
      await tick();
      if (mine !== showing) return;
    }
    const opening = !!steps[i]?.unfold && !unfolded;
    drawer(!!steps[i]?.unfold);
    if (opening) await wait(200); // the drawer slides open (150 ms) before the step is measured
    if (mine !== showing) return; // a key pressed while it slid moved on: its step's parts mustn't be ringed
    if (!!steps[i]?.wiki !== wikiShown) {
      wikiTab(!!steps[i]?.wiki);
      await tick();
      if (steps[i]?.wiki) await wait(150); // the wiki's list of pages is read from the folder
      if (mine !== showing) return;
    }
    // The ? menu held open, or Feedback mode shown in use (issue #202): drawn before the step is measured.
    if (feedback.tour !== (steps[i]?.show ?? null)) {
      feedback.tour = steps[i]?.show ?? null;
      await tick();
      if (mine !== showing) return;
    }
    // A helper's card (HP-9) starts from the top of the page, where the first row's signs are clear of the column
    // heads (a sign further down, a link's pencil, is scrolled to below). The ⋯ is held on the first row, placed by
    // where the row is then; or every Images & files cell is lit as while a file is dragged over the page.
    if (steps[i]?.helper) scrollTo({ top: 0 });
    const row = steps[i]?.dots ? document.querySelector('[data-tour="row"]') : null;
    if (meet.dots !== row || lit !== !!steps[i]?.drop) {
      meet.dots = row;
      if (lit !== !!steps[i]?.drop) fileDrag.on = lit = !lit;
      await tick();
      if (mine !== showing) return;
    }
    // Feedback mode's outline is drawn a moment after the mode is shown (it finds a row on screen first).
    for (let tries = 0; tries < 10 && steps[i]?.show && !find(steps[i]); tries++) {
      await wait(20);
      if (mine !== showing) return;
    }
    // A part not on the page yet when its step comes is waited for up to 1 s (who was here is read from the folder);
    // one still missing (a hidden note) is left out, and the count drops by one (AR-10k).
    const until = performance.now() + (steps[i]?.tab ? 3000 : 1000); // another tab's screen may still be loading
    while (steps[i] && !steps[i].show && !find(steps[i]) && performance.now() < until) {
      await frame();
      if (mine !== showing) return;
    }
    if (steps[i] && !steps[i].show && !find(steps[i])) {
      steps.splice(i, 1);
      show(back && i > 0 ? i - 1 : Math.min(i, steps.length), back);
      return;
    }
    shown = parts(steps[i]);
    if (steps[i]?.helper) helpers.meet(steps[i].helper!); // met here, it doesn't introduce itself again later (HP-8)
    for (const el of shown) el.classList.add('tour-on'); // shows the parts that only show on hover, such as a row's tools
    inView();
    await tick();
    place();
    if (steps[i]?.demo && shown.length) acting = { demo: steps[i].demo!, part: shown[0] };
    clearTimeout(glideTimer);
    glideTimer = setTimeout(() => (glide = false), 250);
    nextEl?.focus();
  }

  // Scrolls the part into view if it is off screen. The top bar stays up over the page, and the timeline's drawer over
  // its foot: html's scroll padding is their height, so a part under either counts as off screen (a part in the bar
  // itself never scrolls).
  function inView() {
    if (!shown.length) return;
    const r = box();
    const pad = getComputedStyle(document.documentElement);
    const inBar = !!shown[0].closest('header') || getComputedStyle(shown[0]).position === 'sticky'; // the drawer never scrolls away
    const top = inBar ? 0 : parseFloat(pad.scrollPaddingTop) || 0;
    const bottom = innerHeight - (inBar ? 0 : parseFloat(pad.scrollPaddingBottom) || 0);
    if (r.top < top || r.bottom > bottom) shown[0].scrollIntoView({ block: r.height > (bottom - top) * 0.6 ? 'start' : 'nearest' });
    // The column heads stay up under the top bar too (marked data-tour-over): a row scrolled to the bar's foot had its
    // first line under them (Kiva's picture, 2026-12-19), so it goes down by what still covers it.
    if (inBar) return;
    const over = Math.max(top, ...[...document.querySelectorAll('[data-tour-over]')].filter((el) => !el.contains(shown[0]))
      .map((el) => el.getBoundingClientRect()).filter((b) => b.height && b.top < innerHeight / 2).map((b) => b.bottom));
    const now = box().top;
    if (now < over) scrollBy({ top: now - over - 4, behavior: 'instant' });
  }

  // Puts the ring round the part and the card beside it: below, above, right or left, whichever fits, else inside.
  function place() {
    if (!playing) return;
    const w = cardEl?.offsetWidth ?? 340;
    const h = cardEl?.offsetHeight ?? 180;
    if (!shown.length) {
      hole = null;
      card = { x: (innerWidth - w) / 2, y: (innerHeight - h) / 2 };
      return;
    }
    const r = box();
    // A part with no size yet (the side panel redrawing as it turns to the Wiki) keeps the ring where it was: its box
    // read as the page's corner, and the ring slid there and back between two steps (Kiva, 2026-12-19).
    if (!r.width && !r.height) return;
    // The ring stays inside the window, so all of it shows: the timeline's drawer touches the window's foot, and its
    // ring's lower edge was drawn off screen (issue #208).
    // Feedback mode's step lights its orange outline itself, edge to edge: a padded hole left a white band round it.
    const view = document.documentElement;
    const plain = steps[at]?.show === 'feedback';
    const pad = plain ? 0 : PAD, edge = plain ? 0 : RING; // no blue ring to keep in the window either
    const x1 = Math.max(r.left - pad, edge), y1 = Math.max(r.top - pad, edge);
    const x2 = Math.min(r.right + pad, view.clientWidth - edge), y2 = Math.min(r.bottom + pad, view.clientHeight - edge);
    hole = { x: x1, y: y1, w: Math.max(x2 - x1, 0), h: Math.max(y2 - y1, 0) };
    const fitX = (x: number) => Math.max(EDGE, Math.min(x, innerWidth - w - EDGE));
    // The card keeps above a part marked data-tour-clear (Feedback mode's strip at the window's foot, issue #328).
    const floor = Math.min(innerHeight - EDGE, ...[...document.querySelectorAll('[data-tour-clear]')].map((el) => el.getBoundingClientRect().top - GAP));
    const fitY = (y: number) => Math.max(EDGE, Math.min(y, floor - h));
    const below = r.bottom + PAD + GAP;
    const above = r.top - PAD - GAP - h;
    const right = r.right + PAD + GAP;
    const left = r.left - PAD - GAP - w;
    // The places that fit, in this order; one over a part marked data-tour-avoid (Feedback's sample box) is passed over.
    // A small part inside a row (the microphone, a helper's sign) keeps the card off the rest of its row: below the
    // microphone it covered the very line it was about.
    const row = shown[0].closest('[data-row]');
    const own = row && row !== shown[0] && !shown[0].contains(row) ? [row.getBoundingClientRect()] : [];
    const avoid = [...[...document.querySelectorAll('[data-tour-avoid]')].map((el) => el.getBoundingClientRect()), ...own];
    const clear = (c: { x: number; y: number }) => avoid.every((a) => c.x + w <= a.left || c.x >= a.right || c.y + h <= a.top || c.y >= a.bottom);
    const fits = [
      below + h <= floor && { x: fitX(r.left), y: below },
      above >= EDGE && { x: fitX(r.left), y: above },
      right + w <= innerWidth - EDGE && { x: right, y: fitY(r.top) },
      left >= EDGE && { x: left, y: fitY(r.top) },
    ].filter((c): c is { x: number; y: number } => !!c);
    // Nowhere beside the part is clear (a demo plays across the row its sign is in): under what is kept clear, or over it.
    const beyond = avoid.flatMap((a) => [a.bottom + GAP, a.top - GAP - h]).filter((y) => y >= EDGE && y + h <= floor).map((y) => ({ x: fitX(r.left), y }));
    const free = fits.find(clear) ?? beyond.find(clear);
    if (free) {
      card = free;
      // Under what a demo keeps clear, the card can still fall on a tall part's foot: the ring stops above it.
      if (free.y > hole.y + 80 && free.y < hole.y + hole.h) hole = { ...hole, h: free.y - GAP - hole.y };
      return;
    }
    // A part too tall to leave room beside it in a small window (a whole row): the ring takes its top only and the card
    // goes under that (Kiva's pick A, 2026-12-19); it used to sit on the part in the window's corner.
    const cut = floor - h - GAP;
    if (!fits.length && cut - hole.y >= 80) {
      hole = { ...hole, h: Math.min(hole.h, cut - hole.y) };
      return void (card = { x: fitX(r.left), y: hole.y + hole.h + GAP });
    }
    card = fits[0] ?? { x: innerWidth - w - EDGE, y: innerHeight - h - EDGE };
  }

  function next() {
    if (meeting && at >= steps.length - 1) toSettings();
    else if (at < steps.length) show(at + 1);
    else finish();
  }

  // Back on the first helper's card returns to the last card of the tour it was taken from, on that tour's tab.
  function back() {
    if (at > 0) return void show(at - 1, true);
    if (!meeting || !before) return;
    const { tab: was, steps: list } = before;
    release();
    before = null;
    meeting = false;
    steps = list;
    playing = was;
    onTab(was);
    show(list.length);
  }

  function finish() {
    showing++;
    if (playing) tourSeen(playing, part);
    drawer(false);
    wikiTab(false);
    feedback.tour = null;
    release();
    acting = null;
    before = null;
    if (meeting && tab !== 'write') onTab('write'); // the helpers part ends where it started (TR-4)
    meeting = meet.playing = false;
    for (const el of shown) el.classList.remove('tour-on');
    shown = [];
    playing = null;
    hole = null;
  }

  // Skip tour: stops this one, and no other tab plays its tour by itself.
  function skip() {
    skipTours();
    finish();
  }

  // The page doesn't scroll while the tour shows (Kiva: scrolling in the tour caused lots of issues): the tour scrolls
  // each step's part into view itself. Wheel, touch and the scroll keys are stopped; the card's buttons still work.
  const SCROLL_KEYS = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ']);
  // While a step shows its keys are on top (lib/keys.ts): the page under it doesn't scroll or play.
  function key(e: KeyboardEvent) {
    if (e.key === 'Escape') meeting ? finish() : skip(); // leaving the helpers part skips no tour
    else if (e.key === 'ArrowRight') next();
    else if (e.key === 'ArrowLeft') back();
    else if (!(SCROLL_KEYS.has(e.key) && !(e.key === ' ' && (e.target as Element | null)?.closest?.('button')))) return;
    e.preventDefault();
    return true;
  }
  $effect(() => {
    if (playing && !paused) return keys.on({ '*': key });
  });
  $effect(() => {
    if (!playing || paused) return;
    const stop = (e: Event) => e.preventDefault();
    addEventListener('wheel', stop, { passive: false, capture: true });
    addEventListener('touchmove', stop, { passive: false, capture: true });
    return () => {
      removeEventListener('wheel', stop, { capture: true });
      removeEventListener('touchmove', stop, { capture: true });
    };
  });
</script>


{#if playing && !paused}
  {@const end = at >= steps.length}
  <div class="tour">
    <!-- Catches clicks while a step shows, so a stray click doesn't lose the tour. The hole's shadow dims the rest. -->
    <div class="block" aria-hidden="true"></div>
    {#if hole}
      <div class="hole" class:glide class:plain={steps[at]?.show === 'feedback'} style:left="{hole.x}px" style:top="{hole.y}px" style:width="{hole.w}px" style:height="{hole.h}px"></div>
      {#if acting}{#key acting}<TourDemo bind:this={demoEl} demo={acting.demo} part={acting.part} moved="{hole.x} {hole.y} {hole.w} {hole.h}" />{/key}
      {:else if meeting && !steps[at]?.demo}{#key at}<Pointer x={hole.x + hole.w / 2} y={hole.y + hole.h / 2} />{/key}{/if}
    {:else}
      <div class="dim"></div>
    {/if}
    <div class="card" class:glide role="dialog" aria-label="Tour" bind:this={cardEl} style:left="{card.x}px" style:top="{card.y}px">
      <p class="count">{end ? `${TABS[playing]} tour` : `${meeting ? 'Helpers' : TABS[playing]} · ${at + 1} of ${steps.length}`}
        {#if acting && !prefersReducedMotion.current}<button class="again" onclick={() => demoEl?.again()} title="Show it again"><Icon of={IcRotateCw} /> Again</button>{/if}</p>
      <h2>{end ? 'Your turn' : steps[at].title}</h2>
      <p class="text">{end ? yourTurn(playing, part) : steps[at].text}</p>
      {#if !end && steps[at].peek === 'replies'}<RepliesPeek />{/if}
      <div class="buttons">
        {#if meeting && !end}<button class="skip link" onclick={turnOff}>Turn this helper off…</button>
        {:else if end}{#if part !== 3}<button class="skip link" onclick={toHelpers}>Meet the helpers</button>{/if}
        {:else}<button class="skip" onclick={skip}>Skip tour</button>{/if}
        {#if at > 0 || (meeting && before)}<button class="outline" onclick={back}>Back</button>{/if}
        <button class="go" bind:this={nextEl} onclick={next}>{end ? 'Start playing' : meeting && at === steps.length - 1 ? 'Finish' : 'Next'}</button>
      </div>
    </div>
  </div>
{/if}

<style>
  .tour { position: fixed; inset: 0; z-index: var(--z-tour); }
  .block { position: absolute; inset: 0; }
  .hole { position: absolute; border-radius: var(--radius-xl); box-shadow: 0 0 0 3px var(--accent), 0 0 0 9999px var(--ink-a55);
    pointer-events: none; }
  /* Feedback mode's step (issue #328): its orange outline is the only ring. */
  /* The blue ring goes see-through rather than away: a shadow list of another length made the ring grow to fill the
     window as it slid (Kiva saw a blue flash from the ? step to this one). Only the box slides. */
  .hole.plain { box-shadow: 0 0 0 3px transparent, 0 0 0 9999px var(--ink-a55); }
  .hole.glide { transition: left 0.2s ease, top 0.2s ease, width 0.2s ease, height 0.2s ease; }
  .dim { position: absolute; inset: 0; background: var(--ink-a55); }
  .card { position: absolute; box-sizing: border-box; width: min(340px, calc(100vw - 32px)); padding: 18px 18px 14px;
    border-radius: var(--radius-2xl); background: var(--white); box-shadow: var(--window-shadow); }
  .card.glide { transition: left 0.2s ease, top 0.2s ease; }
  .count { display: flex; align-items: baseline; margin: 0; font-size: var(--text-s); font-weight: 500; color: var(--muted); }
  .again { margin: -4px 0 -4px auto; padding: 0 4px; border: 0; background: none; color: var(--accent-dark); font: inherit; }
  .again:hover { text-decoration: underline; }
  h2 { margin: 6px 0; font-size: var(--text-2xl); font-weight: 600; }
  .text { margin: 0; font-size: var(--text-l); line-height: 1.5; color: var(--ink-2); }
  .buttons { display: flex; align-items: center; gap: 8px; margin-top: 14px; }
  .buttons .outline { min-height: 40px; padding: 0 14px; }
  .skip { margin-right: auto; min-height: 40px; padding: 0 4px; border: 0; background: none; color: var(--muted); font-weight: 500; font-size: var(--text-l); }
  .skip:hover { color: var(--ink); }
  .skip.link { color: var(--accent-dark); font-size: var(--text-m); }
  .buttons button { white-space: nowrap; } /* three on the last card: none wraps */
  .skip.link:hover { text-decoration: underline; }
  .go { margin-left: auto; min-height: 40px; padding: 0 16px; border: 0; border-radius: var(--radius-l); background: var(--ink); color: var(--white);
    font-size: var(--text-l); font-weight: 500; }
  .skip + .outline, .skip + .go { margin-left: 0; }
  @media (prefers-reduced-motion: reduce) { .hole.glide, .card.glide { transition: none; } }
</style>
