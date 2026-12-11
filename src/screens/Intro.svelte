<script lang="ts">
  // A helper's first-time intro (HP-8, mock-up https://claude.ai/artifact/3BPw1VHVzixcNZxUEyqy1T): the first time a
  // helper's sign is on screen, and only if the helper has not been introduced already, the sign is ringed, a small
  // card says what it means, and a pointer shows where the gesture starts. It never blocks; it goes on "Got it" or
  // the moment the gesture is done. One at a time, and one per opening. One for the whole app, in App.svelte.
  // See Intro.md.
  import { untrack } from 'svelte';
  import { settingsAsk } from '../lib/help.svelte';
  import { helpers } from '../lib/helpers.svelte';
  import { INTROS, seen } from '../lib/intros';

  const EVERY = 700; // ms between looks for a sign, while any helper is still to be met
  const GAP = 12; // px between the sign and the card

  let showing = $state<(typeof INTROS)[number] | null>(null);
  let ring = $state<{ x: number; y: number; w: number; h: number } | null>(null);
  let card = $state({ x: 0, y: 0 });
  let cardEl = $state<HTMLElement>();
  let pointer = $state(false); // the pointer that shows the gesture, for a moment
  let spent = $state(false); // this opening has had its intro: the next waits for another script or visit
  let sign: Element | null = null;
  let didThen: object | null = null; // the last gesture before the card showed

  const waiting = $derived(INTROS.filter((i) => helpers.on(i.id) && !helpers.met(i.id)));
  // Not beside the welcome, a tour, a window, an open menu or Feedback mode: the intro waits its turn.
  const busy = () => document.hidden || !!helpers.welcome || !!document.querySelector('dialog[open], [role="dialog"], [role="menu"], [data-feedback-ui]');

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

  // The ring follows the sign while it is there (a scroll, a row growing); the card stays where it last was when the
  // sign goes (the ⋯ leaves with the pointer), so "Got it" can still be reached.
  $effect(() => {
    if (!showing || !cardEl) return;
    let frame = 0;
    const follow = () => {
      frame = requestAnimationFrame(follow);
      if (!sign?.isConnected || !seen(sign)) return void (ring = null);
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

  function glideIn(node: HTMLElement) {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!calm) node.animate([{ transform: 'translate(120px, 90px)' }, { transform: 'none' }], { duration: 900, easing: 'ease-out' });
    const timer = setTimeout(() => (pointer = false), 2400);
    return () => clearTimeout(timer);
  }
</script>

<svelte:window onhashchange={() => (spent = false)} />

{#if showing}
  {#if ring}
    <div class="ring" aria-hidden="true" style:left="{ring.x}px" style:top="{ring.y}px" style:width="{ring.w}px" style:height="{ring.h}px"></div>
    {#if pointer}
      <div class="pointer" aria-hidden="true" style:left="{ring.x + ring.w / 2}px" style:top="{ring.y + ring.h / 2}px" {@attach glideIn}>
        <svg viewBox="0 0 20 20" width="20" height="20"><path d="M3 2l12 7-5 1.5L8 16z" /></svg>
      </div>
    {/if}
  {/if}
  <section class="intro" aria-label={showing.title} bind:this={cardEl} style:left="{card.x}px" style:top="{card.y}px">
    <span class="kind">Helper · shown once</span>
    <strong>{showing.title}</strong>
    <p>{showing.text}</p>
    <div class="acts">
      <button class="link" onclick={() => ((settingsAsk.helper = showing!.id), end())}>Turn this helper off…</button>
      <button class="dark" onclick={end}>Got it</button>
    </div>
  </section>
{/if}

<style>
  /* Over the page, its bars and the timeline's drawer; under the windows (20) and the menus. */
  .ring { position: fixed; z-index: 9; box-sizing: border-box; border: 2.5px solid var(--accent); border-radius: 9px; pointer-events: none;
    box-shadow: 0 0 0 4px color-mix(in srgb, var(--accent) 22%, transparent); }
  .intro { position: fixed; z-index: 9; box-sizing: border-box; width: min(290px, calc(100vw - 16px)); display: flex; flex-direction: column; gap: 6px; padding: 14px 16px;
    border: 1px solid var(--line); border-radius: 12px; background: var(--ground); box-shadow: var(--lift-shadow); font-size: 14px; }
  .kind { font-size: 12px; color: var(--muted); }
  strong { font-size: 16px; font-weight: 600; }
  p { margin: 0; line-height: 1.45; }
  .acts { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px; margin-top: 6px; }
  .link { min-height: 0; padding: 2px 0; border: 0; background: none; color: var(--accent-dark); font-size: 13px; }
  .link:hover { text-decoration: underline; }
  .dark { min-height: 36px; padding: 0 14px; }
  .pointer { position: fixed; z-index: 9; width: 20px; height: 20px; pointer-events: none; }
  .pointer path { fill: var(--ink); stroke: var(--ground); stroke-width: 1.2; }
  .pointer::after { content: ''; position: absolute; left: -9px; top: -9px; width: 22px; height: 22px; box-sizing: border-box; border: 2px solid var(--accent); border-radius: 50%;
    opacity: 0; animation: tap 0.5s ease-out 0.9s 2; }
  @keyframes tap { from { opacity: 1; transform: scale(0.4); } to { opacity: 0; transform: scale(1.5); } }
  @media (prefers-reduced-motion: reduce) { .pointer::after { animation-delay: 0s; } }
</style>
