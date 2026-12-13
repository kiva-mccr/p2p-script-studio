<script lang="ts">
  // A file looked at big in the asset browser (AS-16b, Kiva's picks 2026-12-13: Space opens it big, in our own
  // previews, not a lightbox library): over the page, the whole picture, a video or sound that plays with sound, a
  // PDF's page 1 or the first lines of a text or Word file; ← and → go to the file before or after.
  import { kindName, makePreview, revokePreview, type Preview } from '../lib/preview';
  import MediaPlayer from './MediaPlayer.svelte';

  // `read`: the file itself, or null for a link or one that can't be read. `about`: the line under it.
  let { name, about, read, ticked, canTick, onTick, onOpen, onStep, onClose }: {
    name: string; about: string; read: () => Promise<File | null>; ticked: boolean; canTick: boolean;
    onTick: () => void; onOpen: () => void; onStep: (by: number) => void; onClose: () => void;
  } = $props();

  let preview = $state<Preview | null | 'none'>(null); // null: still being made; 'none': nothing to show
  let box = $state<HTMLElement>();
  $effect(() => {
    let gone = false, made: Preview | null = null;
    preview = null;
    void read().then((file) => (file ? makePreview(file, name) : null)).catch(() => null).then((p) => {
      if (gone) return revokePreview(p);
      made = p;
      preview = p ?? 'none';
    });
    return () => ((gone = true), revokePreview(made));
  });
  $effect(() => box?.focus()); // the look itself, so Enter ticks and Space closes

  function key(e: KeyboardEvent) {
    if (e.target instanceof HTMLMediaElement && (e.key === ' ' || e.key.startsWith('Arrow'))) return; // the player's own keys
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') onStep(e.key === 'ArrowLeft' ? -1 : 1);
    else if (e.key === ' ') onClose();
    else if (e.key === 'Enter' && canTick && e.target === e.currentTarget) onTick();
    else return;
    e.preventDefault();
  }
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions (its keys: ← → flip, Space closes) -->
<div class="look" role="dialog" aria-label="Look at {name}" tabindex="-1" bind:this={box} onkeydown={key}>
  <div class="big">
    {#if preview === null}
      <span class="wait">Opening…</span>
    {:else if preview === 'none'}
      <span class="kind">{kindName(name)}</span>
    {:else if preview.kind === 'image' || preview.kind === 'tif'}
      <img src={preview.url} alt="" />
    {:else if preview.kind === 'pdf'}
      <img class="page" src={preview.url} alt="" />
    {:else if preview.kind === 'video'}
      <MediaPlayer url={preview.url} poster={preview.still} controls autoplay label={name} />
    {:else if preview.kind === 'audio'}
      <MediaPlayer url={preview.url} kind="audio" controls autoplay label={name} />
    {:else if preview.kind === 'text' || preview.kind === 'word'}
      <div class="text" data-hide>{#each preview.lines as line, i (i)}<p>{line}</p>{/each}{#if preview.more}<p>…</p>{/if}</div>
    {/if}
  </div>
  <p class="cap"><span data-hide>{name}</span> · {about}{#if preview && preview !== 'none' && preview.kind === 'pdf'}{` · page 1 of ${preview.pages}`}{/if}</p>
  <div class="nav">
    <button onclick={() => onStep(-1)}>← Previous</button>
    {#if canTick}<button onclick={onTick}>{ticked ? 'Untick' : 'Tick'}</button>{/if}
    <button onclick={onOpen}>Open in a new tab</button>
    <button onclick={onClose}>Close · Space</button>
    <button onclick={() => onStep(1)}>Next →</button>
  </div>
</div>

<style>
  .look { position: fixed; inset: 0; z-index: 3; display: flex; flex-direction: column; align-items: center; justify-content: center;
    gap: 12px; padding: 20px; background: var(--ink-a90); color: var(--ground); outline: none; }
  .big { display: flex; align-items: center; justify-content: center; width: 100%; height: min(60vh, 520px); min-height: 0; }
  .big img, .big :global(video) { max-width: 100%; max-height: 100%; border-radius: var(--radius-l); object-fit: contain; background: var(--ink); }
  .big .page { background: var(--white); }
  .big :global(audio) { width: min(520px, 100%); }
  .text { max-width: 640px; max-height: 100%; overflow: auto; padding: 16px 20px; border-radius: var(--radius-l); background: var(--white); color: var(--ink);
    font-size: var(--text-m); }
  .text p { margin: 0 0 6px; }
  .kind, .wait { font-size: var(--text-6xl); font-weight: 600; opacity: 0.8; }
  .cap { margin: 0; font-size: var(--text-m); text-align: center; }
  .nav { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; }
  .nav button { min-height: 36px; padding: 0 14px; border: 0; border-radius: var(--radius-m); background: var(--ink-2); color: var(--ground);
    font: inherit; font-size: var(--text-m); cursor: pointer; }
  .nav button:hover { background: var(--ink-a72); }
</style>
