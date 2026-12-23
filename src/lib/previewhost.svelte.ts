// What the timeline's preview shows (RL-3, out of Timeline.svelte): the shot of the moment, the one after it made ready
// under it, the text over it, and the videos to copy ahead. See previewhost.svelte.md.
import { untrack } from 'svelte';
import { dialogueShown, onScreenShown, type Caption } from './caption';
import type { ClipEdit } from './clipedit';
import type { Box } from './collage';
import { editsOf, insetKey, insetsAt, insetsSoon, shotOf, type InsetNow, type OnScreen } from './onscreen';
import type { Row } from './script';
import { editOf } from './shown';
import { topEdit } from './stitched';
import { spokenTimes } from './spoken';
import { coveredAt, type InsetClip, type TimeBlock } from './timeline';
import { isVideo } from './filekinds';
import { want } from './videokeep.svelte';
import type { VoiceOver } from './voice.svelte';

// What it reads of the Timeline, as getters (each followed on its own): the blocks, the rows by id and their numbers,
// the playhead's block and seconds into it, a dragged time, the takes, the text switches, and whether the pictures are
// looked at (no videos are copied before).
type Stage = {
  blocks: TimeBlock[]; byId: Map<string, Row>; numbers: Map<string, number>; now: TimeBlock | undefined; into: number;
  drag: number | null; voice: Pick<VoiceOver, 'takes'>; caption: Caption; looked: boolean; insets: InsetClip[]; layers: string[];
};

const AHEAD = 3;

export class PreviewHost {
  #at: Stage;

  readonly onScreen = $derived.by((): OnScreen => {
    const { now, into } = this.#at;
    return now ? this.#shotOf(now, into) : { paths: [], card: '', tag: '' };
  });
  // AS-22, AS-25: the inset clips of the moment, one for each place in use (lib/onscreen.ts `insetsAt`), and how far
  // into each the playhead is.
  readonly insets = $derived.by(() => {
    const { now, into, insets, byId, layers } = this.#at;
    return now && insets.length ? insetsAt(insets, byId, now.start + into, layers) : [];
  });
  // Inset cuts (2026-12-17): the inset clips due within a second and a half, made ready under the preview (hidden,
  // on their first frame) so each cuts in on time. As one key, so the list is new only when a clip comes or goes, and
  // not while the playhead is dragged.
  #comingKey = $derived.by(() => {
    const { now, into, insets, byId, drag } = this.#at;
    return now && drag === null && insets.length ? insetsSoon(insets, byId, now.start + into).map((i) => insetKey(i.clip)).join('\n') : '';
  });
  readonly coming = $derived.by((): InsetNow[] => {
    const keys = this.#comingKey ? this.#comingKey.split('\n') : [];
    const { insets, byId } = this.#at; // a new list only when the script changes, not every frame
    return keys.flatMap((k) => {
      const clip = insets.find((c) => insetKey(c) === k), row = clip && byId.get(clip.id);
      return clip ? [{ clip, at: 0, edit: row ? topEdit(row, clip) : null }] : [];
    });
  });
  // The inset videos on show and the next to start after the playhead, as one key: not a new list every frame.
  #insetSoon = $derived.by(() => {
    const { now, into, insets } = this.#at;
    const t = now ? now.start + into : 0;
    const next = insets.find((c) => c.start > t && c.video)?.path;
    return [...this.insets.map((i) => i.clip.path), next].filter((p): p is string => !!p && isVideo(p)).join('\n');
  });
  // Only a change of what's shown (or of its edit) gives the preview new pictures, not every tick of the clock.
  #showingKey = $derived(this.#describe(this.onScreen));
  readonly showing = $derived(this.#unpack(this.#showingKey));
  // PB-1: the shot after this one, made ready under it (decoded, a video at its first frame), so its cut shows on the
  // frame it is due and every picture in it cuts together. Not while the playhead is dragged.
  #upcomingKey = $derived.by(() => {
    const { now, into, drag } = this.#at;
    const cut = now && drag === null ? this.#nextCut(now, into) : null;
    if (!cut) return '';
    const shot = this.#shotOf(cut.b, cut.t);
    return JSON.stringify([this.#describe(shot), shot.at ?? null, shot.ats ?? null]);
  });
  readonly upcoming = $derived.by(() => {
    if (!this.#upcomingKey) return null;
    const [key, at, ats] = JSON.parse(this.#upcomingKey) as [string, number | null, number[] | null];
    const { paths, edits, boxes } = this.#unpack(key);
    return { paths, edits, boxes, at: at ?? undefined, ats: ats ?? undefined };
  });
  // The text over the preview (SB-23): the row being said's dialogue (the sentence of the word heard, lit, when its take
  // has heard times) and / or its on-screen text (SB-26: both can show); none on a hold or placeholder, nor On screen
  // where the card already shows it. Read every frame (`frame`), as the script's lit word (AU-14): the player's 100 ms
  // tick skipped short words, more so on a busy computer.
  #nowRow = $derived.by(() => {
    const { now, byId } = this.#at;
    return now?.kind === 'row' ? byId.get(now.id) : undefined;
  });
  readonly words = $derived.by(() => {
    const { caption, now, voice, into } = this.#at, nowRow = this.#nowRow;
    if (!caption.dialogue || !nowRow || now?.kind !== 'row') return null;
    const take = voice.takes[now.id];
    const shown = dialogueShown(nowRow.dialogue, take ? spokenTimes(nowRow.dialogue, take) : [], into);
    return shown.words.length ? shown : null;
  });
  // The on-screen text's parts (EQ-2), made again only when its words change, not every frame: each equation in it is
  // drawn by KaTeX, which drew again on every new array.
  #titleText = $derived.by(() => {
    const { caption, now } = this.#at, nowRow = this.#nowRow;
    return caption.onScreen && nowRow && now?.kind === 'row' && now.picks.length ? nowRow.onScreen : '';
  });
  readonly title = $derived(onScreenShown(this.#titleText));
  // The videos about to be needed (CR-5): the one on show and the next ones in the script, copied into memory ahead of
  // the playhead. Nothing while the drawer is folded with no preview on show: a script only typed in copies none.
  #soon = $derived.by(() => {
    const { looked, now, blocks } = this.#at;
    if (!looked) return '';
    const from = Math.max(0, now ? blocks.indexOf(now) : 0);
    const next = blocks.slice(from).flatMap((b) => (b.kind === 'row' ? b.picks : []));
    // AS-22: the inset videos on show and next after the playhead are copied ahead too.
    const insets = this.#insetSoon ? this.#insetSoon.split('\n') : [];
    // The clips on top coming next go after the next shots: they must not push the next row's video out (KP-66 review).
    return [...new Set([...this.showing.paths, ...insets, ...next, ...this.coming.map((i) => i.clip.path)].filter(isVideo))].slice(0, AHEAD).join('\n');
  });
  // The reversed clips coming next: the rest of this row's sequence and the next two rows' (the snowplough, 2026-12-11): opened early, so their
  // decoding starts a shot sooner than the next shot's own (lib/backwards.ts `early`). Each with where it starts:
  // the end of its cut, -1 for the file's end.
  #backKey = $derived.by(() => {
    const { looked, now, into, blocks, byId } = this.#at;
    const from = now ? blocks.indexOf(now) : -1;
    if (!looked || from < 0) return '';
    const out: string[] = [];
    const add = (rowId: string, paths: string[]) => {
      const row = byId.get(rowId);
      for (const p of row ? paths.filter(isVideo) : []) {
        const edit = editOf(row!, p);
        if (edit?.reversed) out.push(JSON.stringify([p, edit.to ?? -1]));
      }
    };
    // The rest of this row's sequence, then the next two rows with pictures (holds and placeholders show none).
    if (now!.kind === 'row' && !now!.collage) add(now!.id, now!.shots.filter((x) => x.start > into).map((x) => x.path));
    for (const b of blocks.slice(from + 1).filter((x) => x.kind === 'row' && x.picks.length).slice(0, 2)) if (b.kind === 'row') add(b.id, b.picks);
    return [...new Set(out)].join('\n');
  });
  readonly backSoon = $derived(this.#backKey ? this.#backKey.split('\n').map((x) => {
    const [path, to] = JSON.parse(x) as [string, number];
    return { path, at: to < 0 ? Infinity : to };
  }) : []);

  // Made while the Timeline is being set up: its effect ends with it.
  constructor(at: Stage) {
    this.#at = at;
    $effect(() => {
      const list = this.#soon ? this.#soon.split('\n') : [];
      untrack(() => want(list)); // it reads and sets `kept`: tracked, this effect would run itself again
    });
  }

  // What block `b` shows `t` seconds into it (lib/onscreen.ts, shared with the video export's test).
  #shotOf(b: TimeBlock, t: number): OnScreen {
    return shotOf(this.#at, b, t);
  }
  // Where the next cut after `t` seconds into `b` falls: the block, and seconds into it.
  #nextCut(b: TimeBlock, t: number): { b: TimeBlock; t: number } | null {
    const { blocks } = this.#at;
    // Covered wholly by an earlier row's clip: no cut until the block after (its own pictures never show).
    const whole = !!coveredAt(b, b.seconds);
    if (b.covered && t < b.covered.seconds && !whole && !(b.kind === 'hold' && b.clip)) return { b, t: b.covered.seconds };
    if (b.kind === 'row' && !whole) {
      // A collage's next cut is the first in any of its places (AS-12).
      const starts = (b.collage ? b.places.flat() : b.shots).map((x) => x.start).filter((s) => s > t);
      if (starts.length) return { b, t: Math.min(...starts) };
    }
    const after = blocks[blocks.indexOf(b) + 1];
    return after ? { b: after, t: 0 } : null;
  }
  // A shot's pictures, card, tag and each file's edit (a video's, or a picture's turn and crop, AS-6): what makes it a new layer in the preview.
  // A clip fitted to its turn (AS-20) is handed that turn's seconds, from its row's block.
  #describe(shot: OnScreen) {
    return JSON.stringify([shot.paths, shot.card, shot.tag, editsOf(this.#at, shot), shot.boxes ?? null]);
  }
  #unpack(key: string) {
    const [paths, card, tag, edits, boxes] = JSON.parse(key) as [string[], string, string, (ClipEdit | null)[], Box[] | null];
    return { paths, card, tag, edits: Object.fromEntries(paths.map((p, i) => [p, edits[i]])) as Record<string, ClipEdit | null>, boxes: boxes ?? undefined };
  }
}
