<script lang="ts">
  import IcCheck from '@lucide/svelte/icons/check';
  import Icon from './Icon.svelte';
  import LessonRow from './LessonRow.svelte';
  import NoteText from './NoteText.svelte';
  import PersonDot from './PersonDot.svelte';
  import WikiFile from './WikiFile.svelte';
  import { followPages } from '../lib/followpages';
  import { math } from '../lib/format';
  import { glideInside } from '../lib/glide';
  import { pageChunks } from '../lib/wikitext';
  import { dayIn, type LessonParts } from '../lib/lessonread';

  // A lesson's page as the comment it came from (WL-3, Kiva's pick 2026-12-28): the row with the commented words
  // marked, then the comment, its replies and how it ended as one card. Only shows: Edit page is WikiPage's.
  let { root, parts, onPage }: { root: FileSystemDirectoryHandle; parts: LessonParts; onPage: (path: string, heading?: string) => void } = $props();
  const on = $derived(parts.field === 'timeline' ? 'the timeline' : parts.quote || parts.field === 'Dialogue' ? '' : parts.field);
  const over = $derived(/^(Accepted|Resolved)/.test(parts.ended));
</script>

<div class="row"><LessonRow {parts} /></div>
<div class="card">
  <div class="who"><PersonDot name={parts.who} /> <strong data-hide>{parts.who}</strong>{#if on}<span class="quiet">on {on}</span>{/if}</div>
  {#if parts.replace !== null}
    <p>Replace “<span class="old" data-hide>{parts.quote}</span>” with “<span class="new" data-hide>{parts.replace}</span>”.</p>
  {/if}
  {#if parts.text}<NoteText text={parts.text} />{/if}
  {#if parts.files}<p class="quiet">Files: <span data-hide>{parts.files}</span></p>{/if}
  {#each parts.replies as r, i (i)}
    <div class="reply">
      <div class="who"><PersonDot name={r.who} size="s" /> <strong data-hide>{r.who}</strong></div>
      <!-- A reply is one line on the page: a quote it began with can't be told from its own words. -->
      <NoteText text={r.text.replace(/^(> ?)+/, '')} />
    </div>
  {/each}
  {#if parts.ended}<p class="ended" class:over>{#if over}<Icon of={IcCheck} size={14} />{/if}<span data-hide>{dayIn(parts.ended)}</span></p>{/if}
</div>
{#if parts.more}
  <div class="more" {@attach glideInside('pre')} {@attach followPages(onPage)} use:math={parts.more}>
    {#each pageChunks(parts.more) as c, i (i)}{#if 'html' in c}<div data-hide>{@html c.html}</div>{:else}<WikiFile {root} name={c.file} alt={c.alt} />{/if}{/each}
  </div>
{/if}

<style>
  .card { display: flex; flex-direction: column; gap: 10px; padding: 14px 16px; border: 1px solid var(--line); border-radius: var(--radius-xl); background: var(--white); }
  .row { display: flex; flex-direction: column; gap: 8px; margin: 8px 0 4px; }
  p { margin: 0; line-height: 1.5; overflow-wrap: anywhere; }
  .who { display: flex; align-items: center; gap: 8px; }
  .who strong { font-weight: 600; }
  .old { color: var(--removed); text-decoration: line-through; }
  .new { color: var(--accent); }
  .quiet { font-size: var(--text-m); color: var(--muted); }
  .reply { display: flex; flex-direction: column; gap: 4px; padding-left: 12px; border-left: 2px solid var(--line); }
  .ended { display: flex; align-items: center; gap: 6px; font-size: var(--text-m); color: var(--muted); }
  .more { line-height: 1.6; overflow-wrap: anywhere; }
  .more :global(a) { color: var(--accent); }
  .ended.over { color: var(--added); }
</style>
