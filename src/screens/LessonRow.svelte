<script lang="ts">
  import { math, toHtml } from '../lib/format';
  import { marksIn, type LessonParts } from '../lib/lessonread';

  // What the row said when its lesson was saved (WL-3), the commented words marked. `short`: only the part the comment
  // was on, cut to a few lines, for the wiki's list. See LessonRow.md.
  let { parts, short = false }: { parts: LessonParts; short?: boolean } = $props();
  const fields = $derived.by(() => {
    if (!short) return parts.row;
    return [parts.row.find((f) => f.name === parts.field) ?? parts.row.find((f) => f.name !== 'Speaker') ?? parts.row[0]].filter(Boolean);
  });
</script>

{#each fields as f (f.name)}
  {@const marks = f.name === parts.field || f.name === 'As it was' ? marksIn(f.text, parts.quote) : null}
  <div>
    <p class="name">{fields.length === 1 ? (f.name === 'As it was' ? 'The row was' : 'The row said') : f.name}</p>
    {#if marks}<p class="said" class:short data-hide use:math={marks.join('')}>{@html toHtml(marks[0])}<mark>{@html toHtml(marks[1])}</mark>{@html toHtml(marks[2])}</p>
    {:else}<p class="said" class:short data-hide use:math={f.text}>{@html toHtml(f.text)}</p>{/if}
  </div>
{/each}

<style>
  .name { margin: 0 0 2px; font-size: var(--text-s); color: var(--muted); }
  .said { margin: 0; line-height: 1.5; overflow-wrap: anywhere; }
  .short { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 4; line-clamp: 4; overflow: hidden; }
  mark { background: var(--comment); color: inherit; border-bottom: 2px solid var(--comment-line); }
</style>
