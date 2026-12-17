<script lang="ts">
  import { opens } from '../lib/opening.svelte';
  // Export > Storyboard (BD-1, Kiva's picks 2026-12-16): one frame per cut, drawn from the session's layout of the
  // script in time through the video's own plan (lib/storyboard.ts), and the details under each frame as ticked.
  // Print… hands the frames to the Editor, which mounts Storyboard.svelte at the top level for the print window.
  import { stillToFind } from '../lib/assets';
  import { clipSeconds } from '../lib/cliplength.svelte';
  import { glide } from '../lib/glide';
  import { kept } from '../lib/exportkept.svelte';
  import type { ExportSession } from '../lib/exportsession.svelte';
  import type { Script } from '../lib/script';
  import { storyFrames, type StoryFrame } from '../lib/storyboard';
  import ExportFrame from './ExportFrame.svelte';
  import Notice from './Notice.svelte';
  import Storyboard, { type Show } from './Storyboard.svelte';

  // missing: the script's files not in the folder (the Editor's check), for what a card still has to find (#227).
  let { session, script, dir, title, version, missing, onPrint }: {
    session: ExportSession; script: Script; dir: FileSystemDirectoryHandle; title: string; version: string; missing: Set<string>;
    onPrint: (board: { frames: StoryFrame[]; show: Show; per: number }) => void;
  } = $props();
  opens('export: Storyboard', () => !!frames);
  // svelte-ignore state_referenced_locally (the session lasts as long as the export screen)
  session.needTakes();

  // Kiva's defaults: Time and row, Length and Words ticked, File names and On screen not (2026-12-17: "hide the
  // filenames"); four frames to a line (M). `file` was one tick for both (BD-1); a kept `file` is no longer read.
  const how = kept('export-storyboard', { time: true, names: false, length: true, words: true, screen: false, size: 'm' as 's' | 'm' | 'l' });
  const SIZES = [{ id: 's', name: 'S', per: 5 }, { id: 'm', name: 'M', per: 4 }, { id: 'l', name: 'L', per: 3 }] as const;
  const per = $derived(SIZES.find((s) => s.id === how.size)?.per ?? 4);
  const show = $derived<Show>({ time: how.time, names: how.names, length: how.length, words: how.words, screen: how.screen });
  const frames = $derived(session.laid && session.length ? storyFrames(script, session.laid, session.length, clipSeconds, (row) => stillToFind(row, missing)) : null);
  const DETAILS = [{ id: 'time', name: 'Time and row' }, { id: 'names', name: 'File names' }, { id: 'length', name: 'Length' }, { id: 'words', name: 'Words' }, { id: 'screen', name: 'On screen' }] as const;
</script>

<ExportFrame action="Print…" ready={!!frames?.length} onSave={() => frames && onPrint({ frames, show: $state.snapshot(show), per })}>
  {#snippet preview()}
    {#if !frames}
      <Notice kind="note">Reading the takes…</Notice>
    {:else if !frames.length}
      <p class="message">Nothing is on the timeline yet: a row shows once it has words or a picture.</p>
    {:else}
      <p class="caption">One frame for every cut, as the video shows it, printed landscape. Print… opens the browser's print window, where "Save as PDF" makes the PDF.</p>
      <div class="page" {@attach glide}>
        <!-- A new key draws the pictures again for the new frames. -->
        {#key frames}<Storyboard {frames} {dir} {title} {version} {show} {per} onScreen />{/key}
      </div>
    {/if}
  {/snippet}
  {#snippet settings()}
    <fieldset>
      <legend>Under each frame</legend>
      {#each DETAILS as d (d.id)}
        <label><input type="checkbox" bind:checked={how[d.id]} /> {d.name}</label>
      {/each}
    </fieldset>
    <fieldset class="plain">
      <legend>Frame size</legend>
      <div class="sizes">
        {#each SIZES as s (s.id)}
          <label><input type="radio" name="storysize" checked={how.size === s.id} onchange={() => (how.size = s.id)} /> <span title="{s.per} frames to a line">{s.name}</span></label>
        {/each}
      </div>
      <p class="kept help">S, M and L put 5, 4 and 3 frames on a line.</p>
    </fieldset>
  {/snippet}
</ExportFrame>

<style>
  .page { max-height: 75vh; overflow: auto; padding: 16px; border: 1px solid var(--line); background: var(--white); box-shadow: var(--pop-shadow); }
  .sizes { display: flex; gap: 8px; }
  .sizes label { flex: 1; min-height: 44px; padding: 0 8px; border: 1.5px solid var(--line-strong); border-radius: var(--radius-l); cursor: pointer; font-weight: 600; }
  .sizes label:has(input:checked) { border-color: var(--accent); background: var(--accent-tint); }
  .sizes input { margin: 0; }
</style>
