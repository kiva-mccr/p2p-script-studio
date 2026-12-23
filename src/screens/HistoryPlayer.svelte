<script lang="ts">
  import { untrack } from 'svelte';
  import IcX from '@lucide/svelte/icons/x';
  import Icon from './Icon.svelte';
  import TimelinePreview from './TimelinePreview.svelte';
  import { captionOf } from '../lib/caption';
  import { clipSeconds, readClipLengths } from '../lib/cliplength.svelte';
  import { assetFile } from '../lib/folder';
  import { oldTakes } from '../lib/history';
  import { keys } from '../lib/keys';
  import { readLayers } from '../lib/layers';
  import { plan, Player } from '../lib/play.svelte';
  import { Playhead } from '../lib/playhead.svelte';
  import { PreviewHost } from '../lib/previewhost.svelte';
  import { speaking } from '../lib/readtime.svelte';
  import { giveIds, parseVersion, rows } from '../lib/script';
  import { insetsOf, layout, pictureFiles, shapeOf } from '../lib/timeline';
  import { kept } from '../lib/videokeep.svelte';
  import { readTakes, rowLength, type Take } from '../lib/voice.svelte';

  // HI-7 (Kiva's pick, 2026-12-23: Play button + side player): a version played beside its changes, through the
  // timeline's preview and a player of its own. `then` is the version picked, `now` the script as it is (left out
  // when they are the same: no switch); `from` its changed rows, in order: it starts on the first that plays. `hush`:
  // a window is over the script, so it pauses.
  let { dir, then, now, name, from, hush = false, onClose }: {
    dir: FileSystemDirectoryHandle; then: string; now?: string; name: string; from: string[]; hush?: boolean; onClose: () => void;
  } = $props();

  let which = $state<'then' | 'now'>('then');
  // Every row gets an id (a script written by hand has none, and rows, blocks and steps are all kept by id).
  const script = $derived(giveIds(parseVersion(which === 'now' && now !== undefined ? now : then)));
  // Takes are recorded over in place, one for each row: an old version plays today's. A row whose words have changed
  // since has no take that fits it, and passes in silence at reading pace (lib/history.ts `oldTakes`).
  let all = $state.raw<Record<string, Take>>({});
  const fit = $derived(which === 'then' && now !== undefined ? oldTakes(rows(script), rows(parseVersion(now)), all) : { takes: all, changed: new Set<string>() });
  const laid = $derived(layout(script, rowLength(fit.takes, speaking.wpm), clipSeconds));
  const byId = $derived(new Map(rows(script).map((r) => [r.id, r])));
  const numbers = $derived(new Map(rows(script).map((r, i) => [r.id, i + 1])));
  const insets = $derived(insetsOf(laid.blocks, byId, clipSeconds, laid.total));
  const upright = $derived(shapeOf(script.front) === 'upright');

  const player = new Player();
  const head = new Playhead({ get player() { return player; }, canPlay: true, get blocks() { return laid.blocks; }, get total() { return laid.total; }, get span() { return laid.total; }, hidden: false },
    { box: undefined, scrollTo: () => undefined });
  const host = new PreviewHost({ get blocks() { return laid.blocks; }, get byId() { return byId; }, get numbers() { return numbers; }, get now() { return head.now; }, get into() { return head.into; },
    drag: null, get voice() { return fit; }, get caption() { return { dialogue: true, onScreen: captionOf(script.front).onScreen }; }, looked: true, get insets() { return insets; }, get layers() { return readLayers(script.front); } });

  // From row `id` (else the top), playing or paused. The plan is made here, from this version, never the Editor's.
  function go(id: string | undefined, on: boolean, time?: number) {
    const steps = plan(script, fit.takes, speaking.wpm);
    return player.start(dir, steps, Math.max(0, steps.findIndex((s) => s.id === id)), fit.takes, { on, time });
  }
  const first = () => { const there = new Set(laid.blocks.map((b) => b.id)); return from.find((id) => there.has(id)); };
  const playPause = () => (player.started ? player.toggle() : void go(first(), true));
  // Then / Now: the same row in the other version, part way in as it was; a row that isn't there, the same time.
  function show(next: 'then' | 'now') {
    if (next === which) return;
    const { row, elapsed, on, started, time } = player;
    which = next;
    if (!started) return;
    // Never the step's very end: a row shorter in the other version would start the row after it.
    const step = plan(script, fit.takes, speaking.wpm).find((s) => s.id === row);
    void go(undefined, on, step ? step.start + Math.max(0, Math.min(elapsed, step.seconds - 0.05)) : time);
  }

  // The takes, the videos' lengths and the pictures are read as it opens; it plays once the takes and the lengths are
  // known (a plan made before a video's length is read would cut it at a picture's 3 s). Now's videos are read too,
  // so the switch finds them.
  $effect(() => {
    let gone = false;
    const lengths = readClipLengths(dir, parseVersion(then)).then(() => (now === undefined ? undefined : readClipLengths(dir, parseVersion(now)))).catch(() => {});
    void Promise.all([readTakes(dir).catch(() => ({})), lengths]).then(([takes]) => { if (!gone) (all = takes), void go(first(), true); });
    return () => ((gone = true), player.stop());
  });
  // A window over the script (the teleprompter, Export, Print) pauses it: Space and Esc are that window's then.
  $effect(() => { if (hush) untrack(() => player.pause()); });
  let urls = $state<Record<string, string>>({});
  const paths = $derived([...new Set(rows(script).flatMap((r) => pictureFiles(r).map((p) => p.path)))].join('\n'));
  $effect(() => {
    const list = paths ? paths.split('\n') : [], made: string[] = [];
    let gone = false;
    void (async () => {
      const next: Record<string, string> = {};
      for (const path of list) {
        const file = await assetFile(dir, path).catch(() => null);
        if (gone) return;
        if (file) made.push((next[path] = URL.createObjectURL(file))), (urls = { ...next });
      }
    })();
    return () => ((gone = true), made.forEach((u) => URL.revokeObjectURL(u)), (urls = {}));
  });

  // Esc closes it; Space plays and pauses, as on the timeline (not on a button or while typing).
  // Not under a window (`hush`): the keys are that window's.
  $effect(() => (hush ? undefined : keys.on({
    Escape: () => (onClose(), true),
    Space: (e) => {
      if ((e.target as HTMLElement).closest?.('button, a, input, textarea, select, [contenteditable], [role="dialog"]')) return;
      e.preventDefault();
      playPause();
      return true;
    },
  })));

  const total = $derived(player.started ? player.total : laid.total);
  const silent = $derived(!!head.now && head.now.kind === 'row' && fit.changed.has(head.now.id));
  const tag = $derived(`${which === 'then' ? name : 'Now'} · ${host.showing.tag || 'nothing to show'}${silent ? ' · words changed since, no take' : ''}`);
</script>

<aside class="side" class:upright aria-label="Player">
  <div class="bar">
    {#if now !== undefined}
      <span class="which" role="group" aria-label="Which version plays">
        <button aria-pressed={which === 'then'} title="This version, as it was" onclick={() => show('then')}>Then</button>
        <button aria-pressed={which === 'now'} title="The script as it is now" onclick={() => show('now')}>Now</button>
      </span>
    {:else}
      <span class="only">The script as it is now</span>
    {/if}
    <button class="x" aria-label="Close the player" title="Close (Esc)" onclick={onClose}><Icon of={IcX} /></button>
  </div>
  {#if head.now}
    <TimelinePreview insets={host.insets} coming={host.coming} paths={host.showing.paths} edits={host.showing.edits} boxes={host.showing.boxes} at={host.onScreen.at} ats={host.onScreen.ats} next={host.upcoming} urls={{ ...urls, ...kept.urls }} card={host.showing.card} placeholder={head.now.kind === 'placeholder'} {tag} said={host.words} title={host.title}
      time={head.headTime} {total} on={player.on} onPlay={playPause} {upright} docked drawer={0} end={() => 0} big={false} filling onClose={onClose} />
    <div class="played" aria-hidden="true"><span style:width="{total ? Math.min(100, (head.headTime / total) * 100) : 0}%"></span></div>
  {:else}
    <p class="none">Nothing in this version plays: its rows have no words, takes or pictures.</p>
  {/if}
</aside>

<style>
  /* Right of the changes, in view while they scroll; the preview fills it (it is the timeline's docked one). */
  .side { flex: 0 1 320px; min-width: 220px; position: sticky; top: calc(var(--bar-h, 0px) + 12px); border-radius: var(--radius-xl); overflow: hidden; background: var(--ink); }
  .side.upright { flex-basis: 200px; min-width: 160px; }
  .side :global(.preview.docked) { width: 100%; border-radius: 0; }
  .bar { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 6px 8px; color: var(--line-strong); font-size: var(--text-s); }
  .which { display: inline-flex; padding: 2px; border-radius: var(--pill); background: var(--ink-2); }
  .which button { flex: none; min-width: 48px; height: 24px; padding: 0 10px; border: 0; border-radius: var(--pill); background: none; color: var(--tray); font-size: var(--text-s); }
  .which button[aria-pressed='true'] { background: var(--white); color: var(--ink); font-weight: 600; }
  .x { flex: none; display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 26px; padding: 0; border: 1px solid var(--muted); border-radius: var(--radius-m); background: none; color: var(--tray); }
  .played { height: 3px; background: var(--ink-2); }
  .played span { display: block; height: 100%; background: var(--white); }
  .none { margin: 0; padding: 12px; color: var(--line-strong); font-size: var(--text-m); }
</style>
