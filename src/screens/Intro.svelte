<script lang="ts">
  // A helper's first-time intro (HP-8, mock-up https://claude.ai/artifact/3BPw1VHVzixcNZxUEyqy1T): the first time a
  // helper's sign is on screen, and only if the helper has not been introduced already, the sign is ringed, a small
  // card says what it means, and a pointer shows where the gesture starts. It never blocks; it goes on "Got it" or
  // the moment the gesture is done. One at a time, and one per opening. One for the whole app, in App.svelte.
  // See Intro.md.
  import { untrack } from 'svelte';
  import { choices } from '../lib/choices.svelte';
  import { settingsAsk } from '../lib/help.svelte';
  import { helpers } from '../lib/helpers.svelte';
  import { INTROS, seen } from '../lib/intros';
  import Pointer from './Pointer.svelte';

  const EVERY = 700; // ms between looks for a sign, while any helper is still to be met
  const GAP = 12; // px between the sign and the card
  const QUIET = 1500; // ms the pointer and the keys must have been still before a card shows (KP-114)
  const GRACE = 1500; // ms a card stays once its sign is off screen, unless the pointer is on it (KP-113)

  let showing = $state<(typeof INTROS)[number] | null>(null);
  let ring = $state<{ x: number; y: number; w: number; h: number } | null>(null);
  let card = $state({ x: 0, y: 0 });
  let cardEl = $state<HTMLElement>();
  let pointer = $state(false); // the pointer that shows the gesture, for a moment
  let spent = $state(false); // this opening has had its intro: the next waits for another script or visit
  let sign: Element | null = null;
  let didThen: object | null = null; // the last gesture before the card showed
  let stirred = 0; // when the pointer last moved or a key was pressed
  let held = false; // the pointer is on the card: it stays while Got it is reached for

  const waiting = $derived(INTROS.filter((i) => helpers.on(i.id) && !helpers.met(i.id)));
  // Not beside the welcome, a tour, a window, an open menu or Feedback mode: the intro waits its turn.
  // Nor while the pointer moves or the person types (KP-114): it waits for a still moment.
  const busy = () => document.hidden || !!helpers.welcome || performance.now() - stirred < QUIET || !!document.querySelector('dialog[open], [role="dialog"], [role="menu"], [data-feedback-ui]');
  $effect(() => {
    const stir = () => void (stirred = performance.now());
    const on = ['pointermove', 'pointerdown', 'keydown', 'wheel'] as const;
    for (const e of on) addEventListener(e, stir, { capture: true, passive: true });
    return () => on.forEach((e) => removeEventListener(e, stir, { capture: true }));
  });

  function look() {
    if (busy()) return;
    for (const intro of waiting) {
      const el = [...document.querySelectorAll(intro.sign)].find((el) => !el.closest('.pic') && seen(el));
      if (!el) continue;
      sign = el;
      didThen = helpers.did;
      showing = intro;
      pointer = true;
      helpers.meet(intro.id); // once per person, even if the page is closed before "Got it"
      return;
    }
  }

  function end() {
    held = false;
    showing = null;
    ring = null;
    sign = null;
    spent = true;
  }

  $effect(() => {
    if (!waiting.length || showing || spent) return;
    const timer = setInterval(look, EVERY);
    return () => clearInterval(timer);
  });

  // The ring follows the sign while it is there (a scroll, a row growing). The card leaves with its sign (KP-113: it
  // stayed, over the Export page too), GRACE after it went (the ⋯ leaves with the pointer on its way to Got it), and
  // never while the pointer is on the card.
  $effect(() => {
    if (!showing || !cardEl) return;
    let frame = 0;
    let gone = 0; // when the sign went off screen
    const follow = () => {
      // A tour began while it showed (Meet the helpers, Take the tour): the tour says it all, so the intro goes.
      if (document.querySelector('.tour')) return end();
      frame = requestAnimationFrame(follow);
      if (!sign?.isConnected || !seen(sign)) {
        ring = null;
        gone ||= performance.now();
        if (!held && performance.now() - gone > GRACE) end();
        return;
      }
      gone = 0;
      const box = sign.getBoundingClientRect();
      const pad = 4;
      ring = { x: box.left - pad, y: box.top - pad, w: box.width + pad * 2, h: box.height + pad * 2 };
      const mine = cardEl!.getBoundingClientRect();
      const under = box.bottom + GAP;
      const over = box.top - GAP - mine.height;
      const y = under + mine.height <= innerHeight - 8 || over < 8 ? under : over;
      const x = Math.max(8, Math.min(box.left + box.width / 2 - mine.width / 2, innerWidth - mine.width - 8));
      if (x !== card.x || y !== card.y) card = { x, y };
    };
    follow();
    return () => cancelAnimationFrame(frame);
  });

  // The gesture done by hand, or the helper switched off: the intro has nothing left to say.
  $effect(() => {
    const did = helpers.did;
    const off = showing && !helpers.on(showing.id);
    untrack(() => {
      if (showing && (off || (did && did !== didThen && did.id === showing.id))) end();
    });
  });
</script>

<svelte:window onhashchange={() => (spent = false)} />

{#if showing}
  {#if ring}
    <div class="ring" aria-hidden="true" style:left="{ring.x}px" style:top="{ring.y}px" style:width="{ring.w}px" style:height="{ring.h}px"></div>
    {#if pointer}
      <Pointer x={ring.x + ring.w / 2} y={ring.y + ring.h / 2} onDone={() => (pointer = false)} />
    {/if}
  {/if}
  <section class="intro" aria-label={showing.title} bind:this={cardEl} onpointerenter={() => (held = true)} onpointerleave={() => (held = false)} style:left="{card.x}px" style:top="{card.y}px">
    <span class="kind">Helper · shown once</span>
    <strong>{showing.title}</strong>
    <p>{showing.text}</p>
    {#if showing.choose}
      {@const choose = showing.choose}
      <div class="acts choose" role="group" aria-label={showing.title}>
        {#each choose.options as [value, label] (value)}
          <button class={value === choices.get(choose.key) ? 'dark' : ''} onclick={() => (choices.set(choose.key, value), end())}>{label}</button>
        {/each}
      </div>
    {:else}
    <div class="acts">
      <button class="link" onclick={() => ((settingsAsk.helper = showing!.id), end())}>Turn this helper off…</button>
      <button class="dark" onclick={end}>Got it</button>
    </div>
    {/if}
  </section>
{/if}

<style>
  /* Over the page, its bars and the timeline's drawer; under the windows (20) and the menus. */
  .ring { position: fixed; z-index: var(--z-helper); box-sizing: border-box; border: 2.5px solid var(--accent); border-radius: var(--radius-l); pointer-events: none;
    box-shadow: 0 0 0 4px color-mix(in srgb, var(--accent) 22%, transparent); }
  .intro { position: fixed; z-index: var(--z-helper); box-sizing: border-box; width: min(290px, calc(100vw - 16px)); display: flex; flex-direction: column; gap: 6px; padding: 14px 16px;
    border: 1px solid var(--line); border-radius: var(--radius-2xl); background: var(--ground); box-shadow: var(--lift-shadow); font-size: var(--text-l); }
  .kind { font-size: var(--text-s); color: var(--muted); }
  strong { font-size: var(--text-2xl); font-weight: 600; }
  p { margin: 0; line-height: 1.45; }
  .acts { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px; margin-top: 6px; }
  .link { min-height: 0; padding: 2px 0; border: 0; background: none; color: var(--accent-dark); font-size: var(--text-m); }
  .link:hover { text-decoration: underline; }
  .dark, .choose button { min-height: 36px; padding: 0 14px; }
  .choose { justify-content: flex-start; }
</style>
