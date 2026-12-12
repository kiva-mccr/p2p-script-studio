<script lang="ts">
  // Placing your picture (ME-1b): the whole photo, dimmed outside the circle that is kept, with thirds lines. Drag to
  // move; the wheel, two fingers or the slider zoom. svelte-easy-crop does the moving (PlacePicture.md).
  import Cropper from 'svelte-easy-crop';
  import type { Area } from '../lib/portrait';

  let { photo, busy, onKeep, onClose }: { photo: string; busy: boolean; onKeep: (area: Area) => void; onClose: () => void } = $props();
  let crop = $state({ x: 0, y: 0 });
  let zoom = $state(1);
  let area = $state<Area | null>(null); // the circle's square, in the photo's own pixels
  const centre = () => ((crop = { x: 0, y: 0 }), (zoom = 1));
  let place = $state<HTMLElement>();
  $effect(() => place?.scrollIntoView({ block: 'nearest' })); // opened below the fold of Settings: brought into sight
</script>

<div class="place" bind:this={place}>
  <div class="stage" aria-label="Your photo: drag to move it, scroll to zoom">
    <Cropper image={photo} bind:crop bind:zoom aspect={1} cropShape="round" showGrid minZoom={1} maxZoom={4} oncropcomplete={(e) => (area = e.pixels)} />
  </div>
  <div class="tools">
    <label>Zoom <input type="range" min="1" max="4" step="0.01" bind:value={zoom} /></label>
    <button class="link" onclick={centre}>Centre again</button>
  </div>
  <p class="hint">Drag the photo to move it. Scroll to zoom.</p>
  <div class="ends">
    <button class="primary" disabled={!area || busy} onclick={() => area && onKeep(area)}>Keep it like this</button>
    <button class="outline" onclick={onClose}>Cancel</button>
  </div>
</div>

<style>
  .place { margin-top: 12px; max-width: 460px; }
  .stage { position: relative; height: 300px; border-radius: var(--radius-l); overflow: hidden; background: var(--ink); }
  .tools { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; margin-top: 10px; font-size: var(--text-m); }
  .tools label { display: flex; align-items: center; gap: 8px; }
  .tools input { width: 160px; }
  .ends { display: flex; gap: 10px; margin-top: 12px; }
  .ends button { min-height: 44px; padding: 0 14px; font-size: var(--text-l); }
</style>
