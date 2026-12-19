<script lang="ts">
  import { focusNow } from '../lib/focusnow';
  import IcSquarePlay from '@lucide/svelte/icons/square-play';
  import Icon from './Icon.svelte';
  import IcMinus from '@lucide/svelte/icons/minus';
  import IcPlus from '@lucide/svelte/icons/plus';
  import Notice from './Notice.svelte';
  import { glide } from '../lib/glide';
  // Subtitles (CC-1, EX-5; mock-up agreed 2026-12-02): Export's middle for the Subtitles format. Drop the finished video:
  // it is heard here (Whisper, lib/hear.ts), lined up with the script (lib/subtitles.ts) and cut into subtitles to
  // check: each difference from the script is a chip with a button to swap it, times can be nudged, text typed over.
  // Or, with no video, the script's own words timed like the timeline (EX-5). The settings are Export's; this gives
  // Export the file to save (`out`).
  import { dbName } from '../appname';
  import { problem } from '../lib/problems';
  import { hearVideo, type Heard } from '../lib/hear';
  import { numbered, saidInTime, timedWords } from '../lib/exported';
  import type { Row, Script } from '../lib/script';
  import { dialogueWords, type TimeBlock, type Words } from '../lib/timeline';
  import { browserStore } from '../lib/versioncache';
  import MediaPlayer from './MediaPlayer.svelte';
  import PlayerBar from './PlayerBar.svelte';
  import { combine, cueText, cut, fromTimeline, speed, subtitleFile, textOf, toLines, type Cue, type How, type Piece, type Use } from '../lib/subtitles';

  // inTime: the script laid out in time and each row's length (Export's session), null until the takes are read.
  let { script, dir, how, inTime, out = $bindable(null) }: {
    script: Script; dir: FileSystemDirectoryHandle; how: How; out?: { text: string; count: number } | null;
    inTime: { blocks: TimeBlock[]; length: (row: Row) => { seconds: number; words?: Words | null } } | null;
  } = $props();

  // Kept in this browser (choice B), by script and video, so a video is heard once: what was heard, the chips
  // swapped, and the subtitles nudged or typed over (by which pieces they hold).
  type Kept = { heard: Heard; uses: Record<string, Use>; edits: Record<string, { text?: string; start?: number; end?: number }> };
  const store = browserStore<Kept>(dbName('subtitles'));

  let video = $state<File | null>(null);
  let url = $state('');
  let kept = $state<Kept | null>(null);
  let progress = $state<number | null>(null);
  let failed = $state(false);
  let over = $state(false); // a file dragged over the drop area
  let only = $state(false); // only subtitles with changes
  let editing = $state(-1);
  let current = $state(-1);
  let time = $state(0);
  let player = $state<HTMLMediaElement>();
  let watch = $state<HTMLElement>(); // the video, its subtitle and its bar: what goes full screen
  let picker = $state<HTMLInputElement>();
  let gone = false;
  $effect(() => () => {
    gone = true;
    if (url) URL.revokeObjectURL(url);
  });

  const FAILED = "The video couldn't be heard. Try an .mp4, .mov or .webm with sound; if it's on the shared drive, copy it to this computer first.";
  const keyOf = (f: File) => `${dir.name}/${f.name}/${f.size}`;

  async function pick(f: File | undefined) {
    if (!f || progress !== null) return;
    if (url) URL.revokeObjectURL(url);
    video = f;
    url = URL.createObjectURL(f);
    failed = false;
    kept = null;
    current = editing = -1;
    const key = keyOf(f);
    const known = (await store.recall([key])).get(key);
    if (known) return void (kept = known);
    progress = 0;
    try {
      const heard = await hearVideo(f, (done) => (progress = done), () => gone);
      if (gone) return;
      kept = { heard, uses: {}, edits: {} };
      void store.keep([[key, $state.snapshot(kept)]]);
    } catch (e) {
      problem(FAILED, 'hearing the video for subtitles', e);
      failed = true;
    } finally {
      progress = null;
    }
  }
  function save() {
    if (video && kept) void store.keep([[keyOf(video), $state.snapshot(kept)]]);
  }

  // The pieces: the video lined up with the script, or (EX-5) the script timed like the timeline.
  const timeline = $derived(inTime ? timedWords(saidInTime(script, inTime.blocks, inTime.length)) : null);
  const all = $derived(numbered(script));
  const fromVideo = $derived(how.from === 'video');
  const pieces = $derived.by((): Piece[] => {
    if (!fromVideo) return timeline ? fromTimeline(timeline) : [];
    if (!kept) return [];
    const said = all.map(({ row, n }) => ({ row: n, words: dialogueWords(row.dialogue) }));
    return combine(said, kept.heard, how.spell).map((p) => (p.kind === 'same' ? p : { ...p, use: kept!.uses[pieceKey(p)] ?? p.use }));
  });
  const pieceKey = (p: Piece) => (p.kind === 'same' ? '' : `${p.start}|${p.heard}|${p.script}`);
  const cueKey = (c: Cue) => `${c.from}-${c.to}`;
  const cues = $derived.by(() => {
    const edits = fromVideo ? (kept?.edits ?? {}) : {};
    return cut(pieces, how).map((c) => ({ ...c, ...edits[cueKey(c)] }));
  });
  const shown = $derived(cues.map((c) => ({ cue: c, text: cueText(pieces, c), lines: toLines(cueText(pieces, c), how) })));

  $effect(() => {
    out = shown.length ? { text: subtitleFile(shown.map((s) => ({ start: s.cue.start, end: s.cue.end, lines: s.lines })), how.file), count: shown.length } : null;
  });

  const changes = (c: Cue) => pieces.slice(c.from, c.to + 1).map((p, k) => ({ p, k: c.from + k })).filter(({ p }) => p.kind !== 'same');
  const fixes = $derived(pieces.filter((p) => p.kind === 'fix').length);
  const diffs = $derived(pieces.filter((p) => p.kind === 'diff').length);
  const changed = $derived(shown.filter((s) => s.cue.text !== undefined || changes(s.cue).length).length);

  function swap(k: number) {
    const p = pieces[k];
    if (!kept || p.kind === 'same') return;
    kept.uses[pieceKey(p)] = p.use === 'script' ? 'heard' : 'script';
    save();
  }
  function edit(c: Cue, change: { text?: string; start?: number; end?: number } | null) {
    if (!kept) return;
    const key = cueKey(c);
    if (change === null) delete kept.edits[key];
    else kept.edits[key] = { ...kept.edits[key], ...change };
    save();
  }
  function nudge(c: Cue, end: boolean, by: number) {
    const at = Math.max(0, Math.round(((end ? c.end : c.start) + by) * 10) / 10);
    if (end ? at <= c.start : at >= c.end) return;
    edit(c, end ? { end: at } : { start: at });
  }
  function play(i: number) {
    current = i;
    if (player && fromVideo) {
      player.currentTime = cues[i].start;
      void player.play().catch(() => {});
    }
  }
  const atTime = $derived(cues.findIndex((c) => time >= c.start && time < c.end));
  const total = $derived(Math.max(cues.at(-1)?.end ?? 0, player?.duration || 0, 1));

  // What a chip says (the words quoted are script or video words, hidden in Feedback's pictures), and its button.
  type Part = string | { words: string };
  function chip(p: Piece): { parts: Part[]; button: string; tone: 'tone-fix' | 'tone-said' } {
    const q = (words: string): Part[] => ['“', { words }, '”'];
    if (p.kind === 'same') return { parts: [], button: '', tone: 'tone-fix' };
    if (p.kind === 'fix') return p.use === 'script'
      ? { parts: ['heard ', ...q(p.heard), ', spelled as the script'], button: 'Use as heard', tone: 'tone-fix' }
      : { parts: ['as heard; the script spells it ', ...q(p.script)], button: "Use the script's", tone: 'tone-fix' };
    if (!p.heard) return p.use === 'heard'
      ? { parts: [...q(p.script), ' is in the script, not said'], button: 'Add it', tone: 'tone-said' }
      : { parts: [...q(p.script), ' added from the script'], button: 'Leave out', tone: 'tone-said' };
    if (!p.script) return p.use === 'heard'
      ? { parts: ['said, not in the script'], button: 'Leave out', tone: 'tone-said' }
      : { parts: [...q(p.heard), ' was said, not in the script; left out'], button: 'Keep', tone: 'tone-said' };
    return p.use === 'heard'
      ? { parts: ['said; the script has ', ...q(p.script)], button: "Use the script's", tone: 'tone-said' }
      : { parts: ["the script's words; said ", ...q(p.heard)], button: 'Use as said', tone: 'tone-said' };
  }
  // Which words of a subtitle to mark: the script's spelling of a misheard word, words kept as said. Matched by the
  // word itself, so a word marked once is marked wherever it is in that subtitle.
  function markOf(cue: Cue): Map<string, string> {
    const tags = new Map<string, string>();
    for (const p of pieces.slice(cue.from, cue.to + 1)) {
      if (p.kind === 'fix' && p.use === 'script') for (const w of p.script.split(' ')) tags.set(w, 'fix');
      if (p.kind === 'diff') for (const w of textOf(p).split(' ').filter(Boolean)) tags.set(w, 'said');
    }
    return tags;
  }
  // m:ss.t, to a tenth of a second.
  const exact = (s: number) => {
    const t = Math.round(s * 10);
    return `${Math.floor(t / 600)}:${String(Math.floor(t / 10) % 60).padStart(2, '0')}.${t % 10}`;
  };
</script>

{#if fromVideo && !video}
  <div class="drop" class:over role="region" aria-label="Drop the finished video"
    ondragover={(e) => (e.preventDefault(), (over = true))} ondragleave={() => (over = false)}
    ondrop={(e) => (e.preventDefault(), (over = false), pick(e.dataTransfer?.files[0]))}>
    <Icon of={IcSquarePlay} size={48} />
    <p class="big">Drop the finished video here</p>
    <p>or <button class="outline" onclick={() => picker?.click()}>Choose a video…</button></p>
    <p class="help">.mp4, .mov or .webm, as exported from Resolve or Premiere. It's heard on this computer and never uploaded; the script's dialogue is used to spell what's heard.</p>
  </div>
{:else if fromVideo && video}
  <p class="caption"><span data-hide>{video.name}</span>{kept ? ` · ${shown.length} subtitles from ${all.length} rows` : ''}
    {#if progress === null}<button class="link" onclick={() => picker?.click()}>Change video</button>{/if}</p>
  <div class="watch" bind:this={watch}>
  <div class="stage">
    <!-- svelte-ignore a11y_media_has_caption (the subtitles being made are drawn over it) -->
    <MediaPlayer {url} bare preload="metadata" bind:time onMedia={(m) => (player = m)} />
    {#if kept && atTime >= 0}<div class="sub" data-hide>{shown[atTime].lines.join('\n')}</div>{/if}
  </div>
  <div class="film-bar"><PlayerBar media={player} label={video.name} full={watch} /></div>
  </div>
  {#if progress !== null}
    <div class="bar" role="progressbar" aria-label="Hearing the video" aria-valuenow={Math.round(progress * 100)}><div style:width="{progress * 100}%"></div></div>
    <p class="caption">Hearing the video… {Math.round(progress * 100)}%. The first time on this computer the speech model downloads once (about 150 MB).</p>
  {:else if failed}
    <Notice details={FAILED}>{FAILED}</Notice>
  {/if}
{/if}
<input type="file" accept="video/*,.mp4,.mov,.webm,.m4v,.mkv" hidden bind:this={picker} onchange={(e) => pick(e.currentTarget.files?.[0])} />

{#if !fromVideo && !inTime}
  <Notice kind="note">Reading the takes…</Notice>
{:else if !fromVideo && !shown.length}
  <Notice>The script has no dialogue to make subtitles from yet.</Notice>
{:else if shown.length}
  {#if !fromVideo}<p class="caption">{shown.length} subtitles, timed like the timeline at the bottom of Write: from the takes, and by reading speed where a row has none.</p>{/if}
  <div class="strip" aria-hidden="true">
    {#each shown as s, i (i)}<i class:said={changes(s.cue).some(({ p }) => p.kind === 'diff')} class:on={i === current}
      style:left="{(s.cue.start / total) * 100}%" style:width="{((s.cue.end - s.cue.start) / total) * 100}%"></i>{/each}
    {#if fromVideo}<b style:left="{(time / total) * 100}%"></b>{/if}
  </div>
  {#if fromVideo}
    <div class="sums">
      <span><span class="fix">{fixes} {fixes === 1 ? 'spelling' : 'spellings'}</span> taken from the script</span>
      <span><span class="said">{diffs} {diffs === 1 ? 'difference' : 'differences'}</span> from the script, kept as said</span>
      <label><input type="checkbox" bind:checked={only} /> Only subtitles with changes ({changed})</label>
    </div>
  {/if}
  <ol {@attach glide} class="cues" aria-label="Subtitles">
    {#each shown as s, i (i)}
      {@const list = changes(s.cue)}
      {#if !only || list.length || s.cue.text !== undefined}
        {@const fast = speed(s.text, s.cue) > how.cps}
        <li class:on={i === current || i === atTime}>
          <span class="n">{i + 1}</span>
          <span class="times">
            <span class="at">{#if fromVideo}<button class="time" onclick={() => play(i)} aria-label="Play subtitle {i + 1}">{exact(s.cue.start)}</button>{:else}<span class="time">{exact(s.cue.start)}</span>{/if}
              {#if fromVideo}<span class="nudge"><button aria-label="Start earlier" onclick={() => nudge(s.cue, false, -0.1)}><Icon of={IcMinus} /></button><button aria-label="Start later" onclick={() => nudge(s.cue, false, 0.1)}><Icon of={IcPlus} /></button></span>{/if}</span>
            <span class="at"><span class="time">{exact(s.cue.end)}</span>
              {#if fromVideo}<span class="nudge"><button aria-label="End earlier" onclick={() => nudge(s.cue, true, -0.1)}><Icon of={IcMinus} /></button><button aria-label="End later" onclick={() => nudge(s.cue, true, 0.1)}><Icon of={IcPlus} /></button></span>{/if}</span>
          </span>
          <div class="body">
            {#if editing === i}
              <textarea {@attach glide} data-hide aria-label="Subtitle {i + 1}" rows={Math.max(2, s.lines.length)} {@attach focusNow} value={s.lines.join('\n')}
                onblur={(e) => { const v = e.currentTarget.value.trim(); if (v && v !== s.lines.join('\n')) edit(s.cue, { text: v }); editing = -1; }}
                onkeydown={(e) => e.key === 'Escape' && (e.stopPropagation(), (editing = -1))}></textarea>
            {:else}
              <button class="text" data-hide disabled={!fromVideo} title={fromVideo ? 'Click to type over it' : undefined} onclick={() => (editing = i)}>
                {#if s.cue.text !== undefined}{s.lines.join('\n')}{:else}{#each s.lines as line, l (l)}{l ? '\n' : ''}{@render marked(line, s.cue)}{/each}{/if}
              </button>
            {/if}
            {#if fast}<span class="fast">fast: {Math.round(speed(s.text, s.cue))} letters a second</span>{/if}
            <div class="chips">
              {#if s.cue.text !== undefined}
                <span class="chip tone-said">typed over <button onclick={() => edit(s.cue, { text: undefined })}>Go back</button></span>
              {:else}
                {#each list as { p, k } (k)}
                  {@const c = chip(p)}
                  <span class="chip {c.tone}"><span>{#each c.parts as part, n (n)}{#if typeof part === 'string'}{part}{:else}<span data-hide>{part.words}</span>{/if}{/each}</span>
                    <button onclick={() => swap(k)}>{c.button}</button></span>
                {/each}
              {/if}
            </div>
          </div>
        </li>
      {/if}
    {/each}
  </ol>
  {#if fromVideo}<p class="caption help">The video decides what was said; the script decides how it's spelled. Click a time to play from it, or the words to type over them.</p>{/if}
{/if}

{#snippet marked(line: string, cue: Cue)}
  <!-- The line's words, the ones that differ from the script marked: a spelling from the script underlined, words kept
       as said tinted. Words are found in the cue's pieces in order; a typed-over cue has no marks. -->
  {@const words = line.split(' ')}
  {@const tags = markOf(cue)}
  {#each words as w, j (j)}{j ? ' ' : ''}{#if tags.get(w)}<span class={tags.get(w)}>{w}</span>{:else}{w}{/if}{/each}
{/snippet}


<style>
  .drop { display: grid; justify-items: center; gap: 6px; padding: 48px 24px; border: 2px dashed var(--line-strong); border-radius: var(--radius-2xl); text-align: center; }
  .drop.over { border-color: var(--accent); background: var(--accent-tint); }
  .drop :global(svg) { color: var(--muted); }
  .drop p { margin: 0; }
  .drop .big { font-size: var(--text-4xl); font-weight: 600; }
  .drop .help { max-width: 52ch; font-size: var(--text-m); color: var(--muted); }
  .link { margin-left: 8px; padding: 0; border: 0; background: none; color: var(--accent); font-size: var(--text-m); }
  .stage { position: relative; background: var(--black); border-radius: var(--radius-l); overflow: hidden; }
  .film-bar { margin-top: 8px; }
  .stage :global(video) { display: block; width: 100%; max-height: 50vh; }
  .watch:fullscreen .sub { position: fixed; z-index: 1; bottom: 96px; font-size: var(--text-7xl); }
  .sub { position: absolute; left: 50%; bottom: 56px; transform: translateX(-50%); max-width: 92%; padding: 4px 10px; border-radius: var(--radius-s);
    background: var(--black-a78); color: var(--white); font-size: var(--text-3xl); line-height: 1.35; text-align: center; white-space: pre; pointer-events: none; }
  .bar { height: 8px; margin: 10px 0 6px; border-radius: var(--pill); background: var(--tray); overflow: hidden; }
  .bar div { height: 100%; background: var(--accent); transition: width 0.3s; }
  .strip { position: relative; height: 18px; margin: 10px 0; border-radius: var(--radius-s); background: var(--surface-sunken); }
  .strip i { position: absolute; top: 3px; bottom: 3px; border: 1px solid var(--accent); border-radius: var(--radius-s); background: var(--accent-tint); }
  .strip i.said { border-color: var(--flag-mark); background: var(--flag-tint); }
  .strip i.on { outline: 2px solid var(--ink); }
  .strip b { position: absolute; top: -3px; bottom: -3px; width: 2px; background: var(--ink); }
  .sums { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 16px; margin: 0 0 6px; font-size: var(--text-m); }
  .sums label { display: flex; align-items: center; gap: 6px; margin-left: auto; }
  .fix { text-decoration: underline dotted var(--accent) 2px; text-underline-offset: 3px; }
  .said { padding: 0 2px; border-radius: var(--radius-s); background: var(--flag-tint); color: var(--flag); }
  .cues { margin: 0; padding: 0; list-style: none; border-top: 1px solid var(--line); max-height: 60vh; overflow: auto; }
  .cues li { display: grid; grid-template-columns: 24px 104px minmax(0, 1fr); gap: 4px 10px; padding: 10px 6px; border-bottom: 1px solid var(--line); }
  .cues li.on { background: var(--surface-sunken); }
  .n { padding-top: 3px; font-size: var(--text-m); color: var(--muted); }
  .times { display: flex; flex-direction: column; align-items: flex-start; gap: 2px; font-size: var(--text-s); color: var(--muted); font-variant-numeric: tabular-nums; }
  .at { display: flex; align-items: center; gap: 6px; }
  span.time { color: var(--muted); }
  .time { min-width: 42px; padding: 0; text-align: left; border: 0; background: none; color: var(--accent); font-size: var(--text-s); font-variant-numeric: tabular-nums; }
  .nudge { display: flex; gap: 2px; opacity: 0.5; }
  li:hover .nudge, .nudge:focus-within { opacity: 1; }
  .nudge button { width: 22px; height: 20px; padding: 0; border: 1px solid var(--line); border-radius: var(--radius-s); background: var(--ground); color: var(--ink); font-size: var(--text-s); line-height: 1; }
  .body { min-width: 0; }
  .text { display: block; width: 100%; padding: 2px 4px; border: 1px solid transparent; border-radius: var(--radius-s); background: none; color: var(--ink);
    font: inherit; font-size: var(--text-l); line-height: 1.45; text-align: left; white-space: pre-line; }
  .text:not(:disabled):hover { border-color: var(--line); cursor: text; }
  .text:disabled { cursor: default; }
  textarea { box-sizing: border-box; width: 100%; padding: 2px 4px; border: 1px solid var(--accent); border-radius: var(--radius-s); font: inherit; font-size: var(--text-l); line-height: 1.45; }
  .fast { font-size: var(--text-s); color: var(--flag); }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 4px; }
  .chips:empty { display: none; }
  .chip { display: inline-flex; align-items: center; gap: 6px; padding: 2px 4px 2px 9px; border: 1px solid var(--line); border-radius: var(--pill); background: var(--ground); color: var(--ink); font-size: var(--text-s); text-decoration: none; }
  .chip.tone-fix { border-color: var(--accent-line); }
  .chip.tone-said { border-color: var(--flag-line); }
  .chip button { padding: 1px 8px; border: 0; border-radius: var(--pill); background: var(--tray); color: var(--accent); font-size: var(--text-s); }
</style>
