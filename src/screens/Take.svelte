<script lang="ts">
  import Icon from './Icon.svelte';
  import IcX from '@lucide/svelte/icons/x';
  import { clock } from '../lib/time';
  import PlayIcon from './PlayIcon.svelte';
  import Spin from './Spin.svelte';
  import { span } from '../lib/cleanup.svelte';
  import { outdated, wpm, type Take } from '../lib/voice.svelte';
  import type { Note } from '../lib/spoken';

  // A row's take under its dialogue (AU-1): ▶ and its length, the bar, Outdated, words a minute, who and when.
  // sounding: it is playing (alone or in Play the script); at: how far, 0 to 1.
  // onCurrent and onDrop are Write's (hide Outdated, delete the take); Review leaves them out and only listens (AU-9).
  // note: the line under it on its words being timed (AU-14, lib/spoken.ts `timingNote`).
  let { take, dialogue, n, sounding, at, note = null, onPlay, onCurrent, onDrop }: {
    take: Take; dialogue: string; n: number; sounding: boolean; at: number; note?: Note | null; onPlay: () => void;
    onCurrent?: () => void; onDrop?: () => void;
  } = $props();

  const rate = $derived(wpm(take, dialogue));
  const part = $derived(span(take));
  const day = (ms: number) => new Date(ms).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
</script>

<div class="take">
  <button class="play" aria-label="{sounding ? 'Pause' : 'Play'} row {n}" onclick={onPlay}
    title={[part.cut ? `${clock(part.seconds)} after cropping ${part.cut} s of silence` : '', note?.help ? note.text : ''].filter(Boolean).join('. ') || undefined}>
    <PlayIcon pause={sounding} /> {clock(part.seconds)}
  </button>
  <span class="bar"><span style:width="{at * 100}%"></span></span>
  {#if outdated(take, dialogue)}<span class="old" title="The line has changed since this take">Outdated{#if onCurrent}<button
    aria-label="Row {n}'s take matches the line: hide Outdated" title="The take already says this: hide Outdated"
    onclick={onCurrent}><Icon of={IcX} /></button>{/if}</span>{/if}
  <!-- Words a minute, the sound file it came from (#228), who and when; the file and who are covered in Feedback's picture. -->
  <span class="about">{#if rate}{rate} wpm{/if}{#if take.file}{rate ? ' · ' : ''}from <span data-hide>{take.file}</span>{/if}{#if take.by}{rate || take.file ? ' · ' : ''}<span data-hide>{take.by}</span>{`, ${day(take.at)}`}{/if}</span>
  {#if onDrop}<button class="drop" aria-label="Delete the take of row {n}" title="Delete the take" onclick={onDrop}><Icon of={IcX} /></button>{/if}
  <!-- "Words timed from the take" is said in the play button's tooltip (RM-1), not on a line of its own; the
       wait and a failure still show. -->
  {#if note && !note.help}<span class="timing">{#if note.busy}<Spin />{/if}{note.text}</span>{/if}
</div>

<style>
  .take { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 6px 0 0; font-size: var(--text-m); color: var(--muted); }
  .old { display: inline-flex; align-items: center; gap: 2px; padding: 1px 8px; border-radius: var(--pill); background: var(--flag-tint);
    color: var(--warn-ink); font-size: var(--text-s); font-weight: 500; }
  .old:has(button) { padding-right: 2px; }
  .old button { min-width: 20px; min-height: 20px; padding: 0; border: 0; border-radius: var(--pill); background: none; color: inherit;
    font-size: var(--text-l); cursor: pointer; }
  .old button:hover { background: var(--flag-tint-strong); }
  .play { display: inline-flex; align-items: center; gap: 6px; min-height: 28px; padding: 0 10px; border: 1px solid var(--accent);
    border-radius: var(--pill); background: var(--accent-tint); color: var(--accent); font-size: var(--text-m); font-weight: 500; }
  .bar { flex: 0 1 72px; height: 4px; border-radius: var(--radius-s); background: var(--line); overflow: hidden; }
  .bar span { display: block; height: 100%; background: var(--accent); }
  .timing { --spin: var(--accent); flex-basis: 100%; display: flex; align-items: center; gap: 6px; font-size: var(--text-s); }
  .drop { min-height: 28px; padding: 0 6px; border: 0; background: none; color: var(--faint); font-size: var(--text-l); opacity: 0; }
  /* Seen while the mouse is on the row (Write's .row) or the button has the keyboard. */
  :global(.row:hover) .drop, .drop:focus-visible { opacity: 1; }
  .drop:hover { color: var(--danger); }
</style>
