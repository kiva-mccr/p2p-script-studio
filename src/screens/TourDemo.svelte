<script lang="ts">
  import { untrack } from 'svelte';
  import { cubicInOut } from 'svelte/easing';
  import { prefersReducedMotion, Tween } from 'svelte/motion';
  import { fade } from 'svelte/transition';
  import type { Demo } from '../lib/tour';
  import { planDemo, type Scene } from '../lib/tourdemo';

  // A tour card's gesture, acted out (TR-2): a ghost pointer shows it once on a copy drawn over the page, never on the
  // script. demo: which gesture; part: the part the card rings; moved: changes when that part moves, and the demo
  // starts over from where it is now. With reduced motion nothing moves: the end is shown still.
  let { demo, part, moved }: { demo: Demo; part: Element; moved: string } = $props();

  let scene = $state.raw<Scene | null>(null);
  let ghost = $state(false); // the pointer shows
  let pressed = $state(false);
  let lifted = $state(false); // the gesture itself has begun
  let done = $state(false); // its end shows
  const at = new Tween({ x: 0, y: 0 }, { easing: cubicInOut }); // the pointer
  const filled = new Tween(0); // the hold's ring
  const along = new Tween(0, { easing: cubicInOut }); // how far the gesture is, 0 to 1
  let run = 0; // the latest play: an earlier one stops when it wakes

  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
  const quick = $derived(prefersReducedMotion.current ? 0 : 150);

  /** Plays the gesture again from the start (the card's ↻ Again). */
  export function again() {
    play(0);
  }

  async function play(first: number) {
    const mine = ++run;
    const still = prefersReducedMotion.current;
    ghost = pressed = lifted = done = false;
    filled.set(0, { duration: 0 });
    along.set(0, { duration: 0 });
    // Measured at once, so the card moves clear of it as it comes; and again when it plays, should a picture have come in.
    scene = planDemo(demo, part);
    if (!scene) return;
    if (still) {
      filled.set(1, { duration: 0 });
      along.set(1, { duration: 0 });
      lifted = done = true;
      return;
    }
    await wait(first);
    if (mine !== run) return;
    const now = (scene = planDemo(demo, part));
    if (!now) return;
    at.set(now.from, { duration: 0 });
    ghost = true;
    await at.set(now.press, { duration: 500 });
    if (mine !== run) return;
    pressed = !now.zoom; // the wheel turns: nothing is pressed
    await (now.ring ? filled.set(1, { duration: 600 }) : wait(150));
    if (mine !== run) return;
    lifted = true;
    at.set(now.end, { duration: now.ms });
    await along.set(1, { duration: now.ms });
    if (mine !== run) return;
    pressed = false;
    done = true;
    await wait(900);
    if (mine === run) ghost = false;
  }

  $effect(() => {
    void moved;
    untrack(() => play(450));
    return () => void run++;
  });

  // A picture that comes into the part after its copy was made (the timeline's stills, just unfolded) is copied too,
  // once the gesture has ended; while it plays, the copy is left alone.
  $effect(() => {
    const source = scene?.source;
    if (!source) return;
    const look = new MutationObserver(() => {
      if (done) scene = planDemo(demo, part) ?? scene;
    });
    look.observe(source, { childList: true, subtree: true, attributeFilter: ['src'] });
    return () => look.disconnect();
  });

  const holds = (node: HTMLElement) => (el: HTMLElement) => void el.replaceChildren(node);
  const px = (n: number) => `${n}px`;
</script>

{#if scene}
  {@const { keep, words, box, copy, zoom, press, end } = scene}
  {@const far = along.current}
  <div class="demo" data-demo={demo} data-done={done} aria-hidden="true" inert>
    <!-- The card keeps clear of where the gesture plays (Tour.svelte's place). -->
    <span class="keep" data-tour-avoid style:left={px(keep.x)} style:top={px(keep.y)} style:width={px(keep.w)} style:height={px(keep.h)}></span>
    {#if words}<span class="words" style:left={px(words.x)} style:top={px(words.y)} style:width={px(words.w * far)} style:height={px(words.h)}></span>{/if}
    {#if box && done}
      <div class="box" transition:fade={{ duration: quick }} style:left={px(box.x)} style:top={px(box.y)} style:width={px(box.w)} style:height={px(box.h)}>
        <span class="tabs"><b>Comment</b><span>Suggest a change</span></span>
        <span class="quote" data-hide>{scene.quote}</span>
        <span class="field"></span>
      </div>
    {/if}
    {#if scene.lit && lifted && !done}
      {#each scene.lit as cell (cell.y)}<span class="lit" transition:fade={{ duration: quick }} style:left={px(cell.x)} style:top={px(cell.y)} style:width={px(cell.w)} style:height={px(cell.h)}></span>{/each}
    {/if}
    {#if zoom && lifted}
      <div class="window" style:left={px(zoom.box.x)} style:top={px(zoom.box.y)} style:width={px(zoom.box.w)} style:height={px(zoom.box.h)}>
        <div class="tracks" style:left={px(-zoom.left)} style:transform-origin="{press.x - zoom.box.x + zoom.left}px 0" style:transform="scaleX({1 + 0.6 * far})" {@attach holds(zoom.node)}></div>
      </div>
      {#if !done}<span class="chip" transition:fade={{ duration: quick }} style:left={px(press.x + 22)} style:top={px(press.y - 26)}>Wheel ↑</span>{/if}
    {/if}
    {#if copy && lifted}
      <!-- The copy is carried from where the pointer pressed it, growing small on the way (a file). -->
      <div class="copy" style:left={px(copy.box.x)} style:top={px(copy.box.y)} style:width={px(copy.box.w)} style:height={px(copy.box.h)}
        style:transform-origin="{press.x - copy.box.x}px {press.y - copy.box.y}px"
        style:transform="translate({(end.x - press.x) * far}px, {(end.y - press.y) * far}px) scale({1 + (copy.small - 1) * Math.min(1, far * 3)})" {@attach holds(copy.node)}></div>
    {/if}
    {#if scene.ring && pressed && !lifted}<span class="ring" style:left={px(press.x)} style:top={px(press.y)} style:--filled="{filled.current * 100}%"></span>{/if}
    {#if ghost}
      <svg class="ghost" class:pressed transition:fade={{ duration: quick }} style:left={px(at.current.x)} style:top={px(at.current.y)} viewBox="0 0 20 20" width="24" height="24"><path d="M3 2l12 7-5 1.5L8 16z" /></svg>
    {/if}
  </div>
{/if}

<style>
  .demo { position: fixed; inset: 0; pointer-events: none; }
  .demo > * { position: fixed; }
  .words { border-radius: var(--radius-s); background: color-mix(in srgb, var(--accent) 30%, transparent); }
  .box { box-sizing: border-box; display: flex; flex-direction: column; gap: 8px; padding: 10px; border: 1px solid var(--accent); border-radius: var(--radius-xl);
    background: var(--ground); box-shadow: var(--pop-shadow); font-size: var(--text-m); color: var(--muted); }
  .tabs { display: flex; gap: 12px; white-space: nowrap; }
  .tabs b { color: var(--ink); font-weight: 600; }
  .quote { padding-left: 8px; border-left: 3px solid var(--accent); color: var(--ink); overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  .field { flex: 1; border: 1px solid var(--line); border-radius: var(--radius-m); }
  .lit { box-sizing: border-box; border: 2px dashed var(--accent); border-radius: var(--radius-l); background: color-mix(in srgb, var(--accent) 12%, transparent); }
  .copy { overflow: hidden; border-radius: var(--radius-l); background: var(--ground); box-shadow: var(--lift-shadow); }
  .window { overflow: hidden; background: var(--ground); }
  .tracks { position: absolute; top: 0; }
  .chip { padding: 2px 8px; border-radius: var(--pill); background: var(--ink); color: var(--ground); font-size: var(--text-s); font-weight: 600; white-space: nowrap; }
  /* The ring a held press fills (Lift.svelte's, filled here by the demo). */
  .ring { width: 34px; height: 34px; margin: -17px 0 0 -17px; border-radius: var(--round);
    background: conic-gradient(var(--accent) var(--filled), transparent 0); mask: radial-gradient(circle, transparent 11px, black 12px); }
  .ghost { overflow: visible; margin: -2px 0 0 -3px; filter: drop-shadow(var(--mark-shadow)); }
  .ghost path { fill: var(--ink); stroke: var(--ground); stroke-width: 1.2; }
  .ghost.pressed path { fill: var(--accent); }
</style>
