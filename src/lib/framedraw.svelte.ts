// DR-2 (Kiva's picks 2026-12-18): the preview's pencil, out of Timeline.svelte. The picture of the moment, as the
// preview draws it, goes to a plugin (Sketch) as a file named by its row and the seconds into it; what the plugin
// makes of it can then go on a comment (PluginBox.svelte), which shows that moment again ("Show 0:12").
import { frameName, grabFrame } from './framegrab';
import { moments } from './moment.svelte';
import type { Player } from './play.svelte';
import { plugging } from './plugged.svelte';
import type { TimeBlock } from './timeline';

// What it reads of the Timeline, as getters (each followed on its own, as lib/playhead.svelte.ts).
type At = {
  blocks: TimeBlock[]; now: TimeBlock | undefined; into: number; time: number; numbers: Map<string, number>; upright: boolean;
  player: Player; canPlay: boolean; onNotice: (message: string) => void; showPreview: () => void;
};

/** Made while the Timeline is set up (its effect belongs to that screen). The answer is the pencil's doing: the
 * preview's picture (`screen`) copied and handed to `plugin`. */
export function frameDraw(at: At): (plugin: string, screen: HTMLElement) => Promise<void> {
  const rowStart = (id: string) => at.blocks.find((b) => b.kind === 'row' && b.id === id)?.start;
  // "Show 0:12" (lib/moment.svelte.ts): where the row starts now, and the playhead put that far into it, the preview
  // there to show it.
  $effect(() => {
    const mine = {
      startOf: rowStart,
      show: (row: string, into: number) => {
        // The player's own start for the row once it has a plan (made at its last start: a row before may have
        // changed length since), else the layout's: the same clock `cue` seeks in.
        const start = (at.player.started ? at.player.steps.find((s) => s.id === row)?.start : undefined) ?? rowStart(row);
        if (start === undefined || !at.canPlay) return;
        at.showPreview();
        void at.player.cue(Math.min(start + into, Math.max(0, at.player.started ? at.player.total - 0.01 : Infinity)));
      },
    };
    moments.at = mine;
    return () => void (moments.at === mine && (moments.at = null));
  });
  let busy = false; // one copy at a time: a second press would put the stage's size back under the first
  return async (plugin, screen) => {
    const b = at.now;
    if (!b || busy) return;
    busy = true;
    if (at.player.on) at.player.playPause();
    // A hold's or a placeholder's frame belongs to the row before it, as its comments do.
    // Its seconds are into the block, plus how far the block starts after its row (both from the one layout).
    const row = b.kind === 'row' ? b.id : b.after, n = at.numbers.get(row) ?? 0, time = at.time, into = at.into + b.start - (rowStart(row) ?? b.start);
    const picture = await grabFrame(screen, at.upright ? 720 : 1280).catch(() => null);
    busy = false;
    if (!picture) return at.onNotice("The frame couldn't be copied to draw on.");
    plugging.at?.handOver(plugin, new File([picture], frameName(n, into), { type: 'image/png' }), row, n, time);
  };
}
