<script lang="ts">
  // A file shown big in the asset browser (AS-16b, AS-17; Kiva's picks 2026-12-13: our own previews, not a lightbox
  // library, and "view should just view": nothing here ticks or adds). Over the page: the whole picture, a video or
  // sound that plays with sound, a PDF's page 1 or the first lines of a text or Word file; ← and → go to the file
  // before or after, × Space Esc or a press beside it closes.
  import ChevronLeft from '@lucide/svelte/icons/chevron-left';
  import ChevronRight from '@lucide/svelte/icons/chevron-right';
  import ExternalLink from '@lucide/svelte/icons/external-link';
  import X from '@lucide/svelte/icons/x';
  import { keys } from '../lib/keys';
  import { toBody } from '../lib/tobody';
  import { bigWordPage, makePreview, revokePreview, type Preview } from '../lib/preview';
  import { fileKind, kindName } from '../lib/filekinds';
  import IconButton from './IconButton.svelte';
  import MediaPlayer from './MediaPlayer.svelte';
  import SplatStill from './SplatStill.svelte';
  import WordPages from './WordPages.svelte';

  // `read`: the file itself, or null for a link or one that can't be read. `about`: the words after its name.
  // `canStep`: whether there is a file before (-1) or after (1).
  let { name, about, read, canStep, onOpen, onStep, onClose }: {
    name: string; about: string; read: () => Promise<File | null>; canStep: (by: number) => boolean;
    onOpen: () => void; onStep: (by: number) => void; onClose: () => void;
  } = $props();

  let preview = $state<Preview | null | 'none'>(null); // null: still being made; 'none': nothing to show
  // A Word file (EX-32): its page 1 made big, kept when its preview was first made, and the file for the later pages.
  let word = $state<{ file: File; url: string; pages: number } | null>(null);
  let box = $state<HTMLElement>();
  let sound = $state<HTMLMediaElement>();
  let filmBox = $state<HTMLElement>(); // a video and its bar: what goes full screen // a sound's element, played by the player bar
  $effect(() => {
    let gone = false, made: Preview | null = null, big = '';
    preview = null;
    word = null;
    void read().then(async (file) => {
      if (!file) return null;
      const kept = fileKind(name) === 'word' ? await bigWordPage(file) : null;
      const p = kept ? ({ kind: 'docx', ...kept } as const) : await makePreview(file, name);
      const page = p?.kind === 'docx' ? (kept ?? (await bigWordPage(file))) : null;
      return { p, page: page && { file, ...page } };
    }).catch(() => null).then((got) => {
      if (gone) return (revokePreview(got?.p), got?.page && URL.revokeObjectURL(got.page.url));
      made = got?.p ?? null;
      big = got?.page && (!made || !('url' in made) || got.page.url !== made.url) ? got.page.url : '';
      word = got?.page ?? null;
      preview = made ?? 'none';
    });
    return () => ((gone = true), revokePreview(made), big && URL.revokeObjectURL(big));
  });
  $effect(() => box?.focus()); // the view itself, so Space closes and the arrows flip
  // Esc closes only this (lib/keys.md: the newest layer hears it first), never the window or the screen under it.
  // In full screen (a video's bar, PX-3) Esc is the browser's, to leave it: the view stays open.
  $effect(() => keys.on({ Escape: () => (document.fullscreenElement ? true : (onClose(), true)) }));

  function key(e: KeyboardEvent) {
    const own = e.target instanceof HTMLMediaElement || (e.target as Element).closest?.('.player'); // a player and its bar
    if (own && (e.key === ' ' || e.key.startsWith('Arrow'))) return; // the player's own keys
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') onStep(e.key === 'ArrowLeft' ? -1 : 1);
    else if (e.key === ' ' && !(e.target instanceof HTMLButtonElement)) onClose();
    else return;
    e.preventDefault();
  }
</script>

<!-- At the page's top level, over its window (lib/tobody.md). -->
<div class="at-top">
<!-- svelte-ignore a11y_no_noninteractive_element_interactions, a11y_click_events_have_key_events (its keys: ← → flip, Space and Esc close; a press beside the file closes too) -->
<div class="look" role="dialog" aria-modal="true" aria-label="{name} shown big" tabindex="-1" bind:this={box} {@attach toBody} onkeydown={key}
  onclick={(e) => (e.target === e.currentTarget || (e.target as Element).classList.contains('big')) && onClose()}>
  <p class="cap"><b data-hide>{name}</b>{about ? ` · ${about}` : ''}{#if preview && preview !== 'none' && (preview.kind === 'pdf' || preview.kind === 'slides')}{` · ${preview.kind === 'pdf' ? 'page' : 'slide'} 1${preview.pages ? ` of ${preview.pages}` : ''}`}{:else if word}{` · ${word.pages} ${word.pages === 1 ? 'page' : 'pages'}`}{/if}</p>
  <IconButton class="look-btn ext" icon={ExternalLink} label="Open in a new tab" onclick={onOpen} />
  <IconButton class="look-btn close" icon={X} label="Close" keyName="Esc" onclick={onClose} />
  {#if canStep(-1)}<IconButton class="look-btn prev" icon={ChevronLeft} label="Previous" keyName="←" side="top" onclick={() => onStep(-1)} />{/if}
  {#if canStep(1)}<IconButton class="look-btn next" icon={ChevronRight} label="Next" keyName="→" side="top" onclick={() => onStep(1)} />{/if}
  <div class="big">
    {#if preview === null}
      <span class="wait">Opening…</span>
    {:else if preview === 'none'}
      <span class="kind">{kindName(name)}</span>
    {:else if preview.kind === 'image' || preview.kind === 'tif' || preview.kind === 'page'}
      <img src={preview.url} alt="" />
    {:else if word}
      {#key word}<WordPages file={word.file} first={word.url} pages={word.pages} />{/key}
    {:else if preview.kind === 'pdf' || preview.kind === 'docx' || preview.kind === 'slides'}
      <img class="page" src={preview.url} alt="" />
    {:else if preview.kind === 'video'}
      <div class="film" bind:this={filmBox}>
        <MediaPlayer url={preview.url} poster={preview.still} bare autoplay label={name} onMedia={(m) => (sound = m)} />
        <div class="sound">{#await import('./PlayerBar.svelte') then { default: PlayerBar }}<PlayerBar media={sound} label={name} full={filmBox} />{/await}</div>
      </div>
    {:else if preview.kind === 'splat'}
      <span class="splat"><SplatStill fill url={preview.url} {name} width={960} height={540} /></span>
    {:else if preview.kind === 'audio'}
      <MediaPlayer url={preview.url} kind="audio" onMedia={(m) => (sound = m)} />
      <div class="sound">{#await import('./PlayerBar.svelte') then { default: PlayerBar }}<PlayerBar media={sound} label={name} wave={preview.url} autoplay />{:catch}<span class="kind">{kindName(name)}</span>{/await}</div>
    {:else if preview.kind === 'text' || preview.kind === 'word'}
      <div class="text" data-hide>{#each preview.lines as line, i (i)}<p>{line}</p>{/each}{#if preview.more}<p>…</p>{/if}</div>
    {/if}
  </div>
</div>
</div>

<style>
  .at-top { display: contents; }
  .look { position: fixed; inset: 0; z-index: var(--z-look); display: flex; align-items: center; justify-content: center;
    padding: 64px 68px 28px; background: var(--ink-a90); color: var(--ground); outline: none; }
  .big { display: flex; align-items: center; justify-content: center; width: 100%; height: 100%; min-height: 0; }
  .splat { width: min(100%, 960px); aspect-ratio: 16 / 9; border-radius: var(--radius-l); overflow: hidden; }
  .big img, .big :global(video) { max-width: 100%; max-height: 100%; border-radius: var(--radius-l); object-fit: contain; background: var(--ink); }
  .big .page { background: var(--white); }
  .film { display: flex; flex-direction: column; align-items: center; gap: 12px; min-width: min(420px, 100%); max-width: 100%; min-height: 0; }
  .film :global(video) { max-height: calc(100vh - 180px); }
  .film .sound { width: 100%; }
  .sound { width: min(520px, 100%); box-sizing: border-box; padding: 12px 16px; border-radius: var(--radius-xl); background: var(--ground); }
  .text { max-width: 640px; max-height: 100%; overflow: auto; padding: 16px 20px; border-radius: var(--radius-l); background: var(--white); color: var(--ink);
    font-size: var(--text-m); }
  .text p { margin: 0 0 6px; }
  .kind, .wait { font-size: var(--text-6xl); font-weight: 600; opacity: 0.8; }
  .cap { position: absolute; top: 22px; left: 24px; right: 128px; margin: 0; font-size: var(--text-l); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .cap b { font-weight: 600; }
  .look :global(.look-btn) { position: absolute; width: 40px; height: 40px; border: 0; border-radius: var(--round); background: var(--ink-2); color: var(--ground); }
  .look :global(.look-btn:hover) { background: var(--ink-a72); }
  .look :global(.close) { top: 12px; right: 16px; }
  .look :global(.ext) { top: 12px; right: 64px; }
  .look :global(.prev), .look :global(.next) { top: 50%; margin-top: -20px; }
  .look :global(.prev) { left: 14px; }
  .look :global(.next) { right: 14px; }
</style>
