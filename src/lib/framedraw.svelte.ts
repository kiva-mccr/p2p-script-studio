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
  blocks: TimeBlock[]; now: TimeBlock | undefined; time: number; total: number; numbers: Map<string, number>; upright: boolean;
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
        const start = rowStart(row);
        if (start === undefined || !at.canPlay) return;
        at.showPreview();
        void at.player.cue(Math.min(start + into, Math.max(0, at.total - 0.01)));
      },
    };
    moments.at = mine;
    return () => void (moments.at === mine && (moments.at = null));
  });
  return async (plugin, screen) => {
    const b = at.now;
    if (!b) return;
    if (at.player.on) at.player.playPause();
    // A hold's or a placeholder's frame belongs to the row before it, as its comments do.
    const row = b.kind === 'row' ? b.id : b.after, n = at.numbers.get(row) ?? 0, time = at.time;
    const picture = await grabFrame(screen, at.upright ? 720 : 1280).catch(() => null);
    if (!picture) return at.onNotice("The frame couldn't be copied to draw on.");
    plugging.at?.handOver(plugin, new File([picture], frameName(n, time - (rowStart(row) ?? b.start)), { type: 'image/png' }), row, n, time);
  };
}
