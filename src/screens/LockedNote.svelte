<script lang="ts" module>
  import { tourStep } from '../lib/tour';

  // Part 3's cards in the guided tour (BX-24c, lib/tour.md): the tour is made of what the screens declare.
  tourStep('write', 210, { on: 3, target: 'locked', title: 'Why a published script is locked', text: 'The video is out, so its script stays as the video was made. Unpublish to edit opens it again; every version is in History either way.' });
  tourStep('write', 220, { on: 3, target: 'published-page', title: 'The Published video page', text: 'The video\'s title, link, description and thumbnail, ready to copy to the site you post on. It can still be changed while the script is locked.' });
</script>

<script lang="ts">
  // The blue note over a published script's Write and Review: why nothing can be typed, and the two ways on.
  let { onPage, onUnpublish }: { onPage: () => void; onUnpublish: () => void } = $props();
</script>

<div class="locked" role="note" data-tour="locked">
  <span><b>Published, so the script is locked.</b> It stays as the video was made. The Published video page can still be changed.</span>
  <span class="acts">
    <button class="link" data-tour="published-page" onclick={onPage}>Open the Published video page</button>
    <button class="link" onclick={onUnpublish}>Unpublish to edit</button>
  </span>
</div>

<style>
  .locked { display: flex; align-items: center; gap: 12px 24px; flex-wrap: wrap; margin-bottom: 16px; padding: 10px 16px; border-radius: var(--radius-l);
    background: color-mix(in srgb, var(--accent) 8%, var(--ground)); color: var(--accent); font-size: var(--text-l); line-height: 1.5; }
  .locked > span:first-child { flex: 1; min-width: 280px; }
  .acts { display: flex; gap: 20px; }
  .link { border: 0; padding: 0; background: none; color: var(--accent); font-weight: 500; text-decoration: underline; }
</style>
