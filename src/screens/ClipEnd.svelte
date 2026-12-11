<script lang="ts">
  import { secs, type ClipEnd } from '../lib/timeline';

  // A video that ends before its turn does (Kiva, 2026-12-10, option A of the mock-up): a dashed line where it ends, a
  // white box like ClipBar's ("ends · 1.5 s early") just before it, and the rest of its turn hatched, where Play and
  // the video export hold its last frame. A picture only: clicks go through to the tile (the row).
  let { end, pct, number }: { end: ClipEnd; pct: (seconds: number) => number; number: number | undefined } = $props();
</script>

<span class="held" style:left="{pct(end.at)}%" style:width="{pct(end.end - end.at)}%" aria-hidden="true"></span>
<span class="line" style:left="{pct(end.at)}%" aria-hidden="true"></span>
<span class="box" role="img" aria-label="Row {number}’s clip ends {secs(end.early)} before its line" style:left="{pct(end.at)}%" style:max-width="calc({pct(end.at - end.from)}% - 8px)">
  <svg viewBox="0 0 14 14" aria-hidden="true"><path d="M2 7h6M10.5 3v8M6 4.5L8.5 7 6 9.5" /></svg><span class="words">ends · {secs(end.early)} early</span>
</span>

<style>
  .held { position: absolute; top: 1.5px; bottom: 1.5px; border-radius: 0 var(--radius-m) var(--radius-m) 0; background: var(--clip-hatch), var(--white-a25); z-index: 2; pointer-events: none; }
  .line { position: absolute; top: -3px; bottom: -3px; width: 0; margin-left: -1px; border-left: 2px dashed var(--flag-mark); z-index: 3; pointer-events: none; }
  .box { position: absolute; bottom: 8px; z-index: 3; display: flex; align-items: center; gap: 4px; height: 18px; box-sizing: border-box; padding: 0 6px; margin-left: -4px; border: 1px solid var(--line-strong); border-radius: var(--radius-s); background: var(--ground); color: var(--ink); font-size: var(--text-xs); line-height: 1; white-space: nowrap; overflow: hidden; transform: translateX(-100%); pointer-events: none; }
  .words { overflow: hidden; text-overflow: ellipsis; } /* a short clip keeps the icon, the words go first */
  svg { flex: none; width: 12px; height: 12px; fill: none; stroke: currentColor; stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; }
</style>
