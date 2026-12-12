<script lang="ts">
  import { keys } from '../lib/keys';
  import type { Caption } from '../lib/caption';
  import { playback, rateText } from '../lib/speed.svelte';
  import type { Shape } from '../lib/timeline';
  import PreviewText from './PreviewText.svelte';
  import Speed from './Speed.svelte';
  import { outside } from '../lib/outside';

  // The timeline bar's View button (SB-24, mock-up agreed by the user, pick A): Speed, Text and Wide / Upright,
  // set once in a while, fold into one small panel. Closed, the button names whatever isn't at its usual setting.
  // shape is left out in Review (readOnly: no choices there); Speed only where something can play.
  let { canPlay, caption, onCaption, shape, onShape, onNotice }: {
    canPlay: boolean; caption: Caption; onCaption: (caption: Caption) => void;
    shape?: Shape; onShape?: (shape: Shape) => void; onNotice: (message: string) => void;
  } = $props();

  let open = $state(false);

  const changed = $derived([
    canPlay && playback.rate !== 1 ? rateText(playback.rate) : '',
    [caption.dialogue && 'Dialogue', caption.onScreen && 'On screen'].filter(Boolean).join(' + '),
    shape === 'upright' ? 'Upright' : '',
  ].filter(Boolean));

  // A click anywhere else (lib/outside.ts), or Esc, closes it (lib/keys.ts: a layer on top while it is open). Esc in the
  // speed's box is that box's.
  $effect(() => {
    if (open) return keys.on({ Escape: (e) => !(e.target instanceof HTMLInputElement && e.target.classList.contains('value')) && ((open = false), true) });
  });
</script>

<span class="view" {@attach outside(() => (open = false))}>
  <button class="open" class:on={open} aria-expanded={open} aria-label="View{changed.length ? `: ${changed.join(', ')}` : ''}"
    title="Speed, text on the preview{shape ? ' and the video’s shape' : ''}" onclick={() => (open = !open)}>
    <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24"><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12" /><circle cx="16" cy="6" r="2" /><circle cx="10" cy="12" r="2" /><circle cx="18" cy="18" r="2" /></svg>
    View{#each changed as what (what)}<span class="dot">{' · '}</span><b>{what}</b>{/each}
  </button>
  {#if open}
    <div class="panel" role="group" aria-label="View">
      {#if canPlay}<Speed {onNotice} />{/if}
      <PreviewText {caption} {onCaption} />
      {#if shape && onShape}
        <span class="segs" role="group" aria-label="Video shape" title="The shape of the preview, its collages and the exported video">
          <span class="lab">Shape</span>
          <button aria-pressed={shape === 'wide'} class:on={shape === 'wide'} onclick={() => onShape('wide')}>Wide</button>
          <button aria-pressed={shape === 'upright'} class:on={shape === 'upright'} onclick={() => onShape('upright')}>Upright</button>
        </span>
      {/if}
    </div>
  {/if}
</span>

<style>
  .view { position: relative; flex: none; }
  .open { display: inline-flex; align-items: center; gap: 0; min-height: 44px; padding: 0 6px; border: 0; border-radius: var(--radius-m); background: none; font-size: var(--text-m); color: var(--accent); cursor: pointer; white-space: nowrap; }
  .open.on { background: var(--accent-tint); font-weight: 600; }
  .open svg { flex: none; margin-right: 5px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; }
  .dot { white-space: pre; }
  /* The drawer sits at the bottom of the window, so the panel opens upwards, over the script. */
  .panel { position: absolute; right: 0; bottom: calc(100% + 4px); z-index: 6; display: flex; flex-direction: column; align-items: flex-start; gap: 12px;
    padding: 12px 16px; border: 1px solid var(--line-strong); border-radius: var(--radius-xl); background: var(--white); box-shadow: var(--pop-shadow); }
  .segs { display: inline-flex; gap: 2px; padding: 3px; border-radius: var(--radius-xl); background: var(--line); }
  .segs button { min-height: 28px; padding: 0 10px; border: 0; border-radius: var(--radius-l); background: none; font-size: var(--text-s); font-weight: 500; }
  .segs button.on { background: var(--white); box-shadow: var(--shadow-1); }
  .lab { align-self: center; padding: 0 4px 0 6px; font-size: var(--text-s); color: var(--muted); }
</style>
