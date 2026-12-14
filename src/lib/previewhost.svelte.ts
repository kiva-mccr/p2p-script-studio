// What the timeline's preview shows (RL-3, out of Timeline.svelte): the shot of the moment, the one after it made ready
// under it, the text over it, and the videos to copy ahead. See previewhost.svelte.md.
import { untrack } from 'svelte';
import { dialogueShown, onScreenShown, type Caption } from './caption';
import { inSlot, type ClipEdit } from './clipedit';
import { plain } from './format';
import type { Row } from './script';
import { editOf } from './shown';
import { spokenTimes } from './spoken';
import { coveredAt, isVideo, turnOf, type TimeBlock } from './timeline';
import { want } from './videokeep.svelte';
import type { VoiceOver } from './voice.svelte';

// What it reads of the Timeline, as getters (each followed on its own): the blocks, the rows by id and their numbers,
// the playhead's block and seconds into it, a dragged time, the takes, the text switches, and whether the pictures are
// looked at (no videos are copied before).
type Stage = {
  blocks: TimeBlock[]; byId: Map<string, Row>; numbers: Map<string, number>; now: TimeBlock | undefined; into: number;
  drag: number | null; voice: VoiceOver; caption: Caption; looked: boolean;
};

// The picture(s) on screen: a sequence's shot of the moment, a collage's all, a hold the last one before it; `from`,
// the row whose Files hold them, for a video's edit (AS-5); `at`, how far into its shot the playhead is, so a video
// shows that moment (SB-25: the preview is there paused too, and its video must follow the playhead, not autoplay).
// `ats` (AS-12): a collage with a place whose pictures take turns gives each picture its own time instead, as its
// pictures change at different moments.
type OnScreen = { paths: string[]; card: string; tag: string; from?: string; at?: number; ats?: number[] };

const AHEAD = 3;

export class PreviewHost {
  #at: Stage;

  readonly onScreen = $derived.by((): OnScreen => {
    const { now, into } = this.#at;
    return now ? this.#shotOf(now, into) : { paths: [], card: '', tag: '' };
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
    const { paths, edits } = this.#unpack(key);
    return { paths, edits, at: at ?? undefined, ats: ats ?? undefined };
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
    return [...new Set([...this.showing.paths, ...next].filter(isVideo))].slice(0, AHEAD).join('\n');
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

  // A row's last shot from the top of the script: where a video running on (SB-20) or held after its row started.
  #lastShotStart(rowId: string) {
    const b = this.#at.blocks.find((x) => x.id === rowId);
    return b?.kind === 'row' && b.shots.length ? b.start + b.shots.at(-1)!.start : null;
  }
  #sinceShot(rowId: string, b: TimeBlock, t: number) {
    const s = this.#lastShotStart(rowId);
    return s === null ? undefined : Math.max(0, b.start + t - s);
  }
  // What block `b` shows `t` seconds into it.
  #shotOf(b: TimeBlock, t: number): OnScreen {
    const { blocks, numbers, byId } = this.#at;
    // SB-20: a video running on from an earlier row (or its row waiting for it) stays on screen.
    if (b.kind === 'hold' && b.clip) return { paths: [b.clip], card: '', tag: `Row ${numbers.get(b.after)} · clip plays on`, from: b.after, at: this.#sinceShot(b.after, b, t) };
    const covered = coveredAt(b, t);
    if (covered) return { paths: [covered.path], card: '', tag: `Row ${numbers.get(covered.from)} · clip runs on`, from: covered.from, at: this.#sinceShot(covered.from, b, t) };
    if (b.kind !== 'row') {
      if (b.kind === 'placeholder') return { paths: [], card: `Placeholder${b.label ? `: ${b.label}` : ''}`, tag: 'Placeholder' };
      const before = blocks.slice(0, blocks.indexOf(b)).findLast((x) => x.kind === 'row');
      // After a collage: each place's last picture, and (AS-12) with turns each one's own time since its turn began.
      const ends = before?.kind === 'row' && before.collage ? before.places.map((p) => p.at(-1)!) : null;
      const last = ends ? ends.map((x) => x.path) : before?.kind === 'row' ? before.shots.slice(-1).map((x) => x.path) : [];
      const ats = ends && before!.kind === 'row' && before!.places.some((p) => p.length > 1) ? ends.map((x) => Math.max(0, b.start + t - before!.start - x.start)) : undefined;
      return { paths: last, card: last.length ? '' : 'Hold', tag: 'Hold', from: before?.id, at: before ? this.#sinceShot(before.id, b, t) : undefined, ...(ats ? { ats } : {}) };
    }
    const n = numbers.get(b.id);
    if (!b.picks.length) return { paths: [], card: plain(byId.get(b.id)?.onScreen ?? '').trim() || `Row ${n}`, tag: `Row ${n}` };
    if (b.collage) {
      // Each place's picture of the moment (AS-12). A collage with turns says when each is (`ats`); one without is
      // handed the row's time (`at`, PB-24a), as every picture in it starts with the row: a clip in it that waited for
      // its file is put back on its row's time, as a plain clip is (MediaPlayer `catchUp`).
      const now = b.places.map((p) => p[Math.max(0, p.findLastIndex((x) => x.start <= t))]);
      const turning = b.places.some((p) => p.length > 1);
      return { paths: now.map((x) => x.path), card: '', tag: `Row ${n} · collage`, from: b.id, ...(turning ? { ats: now.map((x) => Math.max(0, t - x.start)) } : { at: t }) };
    }
    const i = Math.max(0, b.shots.findLastIndex((x) => x.start <= t));
    return { paths: [b.shots[i].path], card: '', tag: `Row ${n}${b.shots.length > 1 ? ` · ${i + 1} of ${b.shots.length}` : ''}`, from: b.id, at: Math.max(0, t - b.shots[i].start) };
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
    const row = shot.from ? this.#at.byId.get(shot.from) : undefined;
    const b = row ? this.#at.blocks.find((x) => x.kind === 'row' && x.id === row.id) : undefined;
    return JSON.stringify([shot.paths, shot.card, shot.tag, shot.paths.map((p) => (row ? inSlot(editOf(row, p), b && turnOf(b, p)) : null))]);
  }
  #unpack(key: string) {
    const [paths, card, tag, edits] = JSON.parse(key) as [string[], string, string, (ClipEdit | null)[]];
    return { paths, card, tag, edits: Object.fromEntries(paths.map((p, i) => [p, edits[i]])) as Record<string, ClipEdit | null> };
  }
}
