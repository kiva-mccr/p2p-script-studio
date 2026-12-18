<script lang="ts">
  // A Word file's pages in the big view (EX-32; Kiva's pick 2026-12-18: "page 1 loaded instantly", then the rest as you
  // scroll): page 1 is the picture kept when its preview was made; each later page is drawn in the locked box
  // (lib/wordpage.ts) when its place scrolls into view. The file is drawn there once, when the first later page is
  // wanted, and the box goes when the view closes.
  import { onDestroy } from 'svelte';
  import { glide } from '../lib/glide';
  import { bigPicture } from '../lib/preview';
  import type { WordPages } from '../lib/wordpage';

  let { file, first, pages }: { file: File; first: string; pages: number } = $props();

  let urls = $state<Record<number, string | null>>({}); // a later page's picture; null: it couldn't be drawn
  let word: Promise<WordPages | null> | null = null;
  let gone = false;
  // Until page 1's picture is in, the places below it sit at the top of the view and would all look near: none
  // is watched before then (page 2 was drawn on opening, under load).
  let shown = $state(false);

  async function draw(n: number) {
    word ??= import('../lib/wordpage').then((m) => m.openWord(file)).catch(() => null);
    const opened = await word;
    const png = await opened?.page(n);
    const url = png ? URL.createObjectURL(await bigPicture(png).catch(() => png)) : null;
    if (gone) return url && URL.revokeObjectURL(url);
    urls = { ...urls, [n]: url };
  }

  // Each later page's place asks for its picture once, when it comes near the bottom of the view.
  function near(n: number) {
    return (place: HTMLElement) => {
      const watch = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        watch.disconnect();
        void draw(n);
      }, { rootMargin: '0px 0px 200px 0px' });
      watch.observe(place);
      return () => watch.disconnect();
    };
  }

  onDestroy(() => {
    gone = true;
    void word?.then((w) => w?.close());
    Object.values(urls).forEach((url) => url && URL.revokeObjectURL(url));
  });
</script>

<div class="pages" data-hide {@attach glide}>
  <img class="page" src={first} alt="Page 1" onload={() => (shown = true)} onerror={() => (shown = true)} />
  {#each { length: pages - 1 }, i (i)}
    {@const n = i + 2}
    {#if urls[n]}
      <img class="page" src={urls[n]} alt="Page {n}" />
    {:else}
      <div class="page wait" {@attach shown && near(n)}>{urls[n] === null ? `Page ${n} can't be shown here` : `Page ${n}…`}</div>
    {/if}
  {/each}
</div>

<style>
  .pages { display: flex; flex-direction: column; align-items: center; gap: 16px; width: 100%; max-height: 100%; overflow: auto; }
  .page { display: block; width: min(100%, 820px); border-radius: var(--radius-s); background: var(--white); }
  .wait { display: flex; align-items: center; justify-content: center; aspect-ratio: 8.5 / 11; flex: none; color: var(--muted); font-size: var(--text-l); }
</style>
