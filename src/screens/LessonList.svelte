<script lang="ts">
  import IcBookmark from '@lucide/svelte/icons/bookmark';
  import Icon from './Icon.svelte';
  import NoteText from './NoteText.svelte';
  import LessonRow from './LessonRow.svelte';
  import { lessonFrom, readLesson } from '../lib/lessonread';
  import { grow } from '../lib/slide';
  import { ago } from '../lib/when';
  import type { Page } from '../lib/wiki';

  // The wiki list's Lessons (WL-3, Kiva's picks 2026-12-28): the newest three, Show all for the rest, and a click
  // unfolds one where it is. See LessonList.md.
  let { lessons, rules, every, onPage }: { lessons: Page[]; rules: { id: string; text: string; page: string; path: string }[]; every: boolean; onPage: (path: string) => void } = $props();
  const FIRST = 3;
  let all = $state(false);
  let open = $state('');

  type Item = { id: string; title: string; from: string; rest: string; page: Page | null; path: string };
  const items = $derived<Item[]>([
    ...lessons.map((p) => {
      const { script, rest } = lessonFrom(p.text);
      return { id: p.path, title: p.title, from: script, rest: script || rest ? rest : ago(p.edited), page: p, path: p.path };
    }),
    ...rules.map((r) => ({ id: r.id, title: r.text, from: r.page, rest: '', page: null, path: r.path })),
  ]);
  const shown = $derived(every || all ? items : items.slice(0, FIRST));
</script>

<h3>Lessons · {items.length}</h3>
<ul>
  {#each shown as item (item.id)}
    <li>
      <button class="lesson" aria-expanded={open === item.id} onclick={() => (open = open === item.id ? '' : item.id)}>
        <span class="mark"><Icon of={IcBookmark} size={14} /></span>
        <span class="words"><span data-hide>{item.title}</span><span class="from"><span data-hide>{item.from}</span>{item.rest}</span></span>
      </button>
      {#if open === item.id}
        {@const parts = item.page && readLesson(item.page.text)}
        <div class="more" in:grow>
          {#if parts}
            <LessonRow {parts} short />
            <div>
              <p class="quiet"><span data-hide>{parts.who}</span> {parts.replace === null ? 'commented' : 'suggested'}{parts.field === 'timeline' ? ' on the timeline' : ''}</p>
              {#if parts.replace !== null}<p class="said" data-hide>“{parts.quote}” → “{parts.replace}”</p>{/if}
              {#if parts.text}<div class="said"><NoteText text={parts.text} /></div>{/if}
            </div>
          {:else if !item.page}
            <p class="quiet">A line on the page <span data-hide>{item.from}</span>.</p>
          {/if}
          <button class="open" onclick={() => onPage(item.path)}>Open page</button>
        </div>
      {/if}
    </li>
  {/each}
</ul>
{#if !every && items.length > FIRST}
  <button class="open" aria-expanded={all} onclick={() => (all = !all)}>{all ? 'Show fewer' : `Show all ${items.length}`}</button>
{/if}

<style>
  h3 { margin: 10px 0 0; font-size: var(--text-s); font-weight: 600; letter-spacing: 0.04em; text-transform: uppercase; color: var(--muted); }
  ul { list-style: none; margin: 0; padding: 0; }
  .lesson { display: flex; align-items: flex-start; gap: 8px; width: 100%; min-height: 38px; padding: 7px 8px; border: 0; border-radius: var(--radius-m);
    background: none; text-align: left; font: inherit; color: var(--ink); }
  .lesson:hover { background: var(--accent-tint); }
  .mark { flex: none; margin-top: 1px; color: var(--accent); }
  .words { min-width: 0; overflow-wrap: anywhere; }
  .from { display: block; margin-top: 2px; font-size: var(--text-s); color: var(--muted); }
  .more { display: flex; flex-direction: column; gap: 8px; margin: 0 8px 8px 30px; padding: 10px 12px; border: 1px solid var(--line); border-radius: var(--radius-l);
    background: var(--white); font-size: var(--text-m); }
  .quiet { margin: 0; font-size: var(--text-s); color: var(--muted); }
  .said { margin: 2px 0 0; line-height: 1.5; overflow-wrap: anywhere; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 4;
    line-clamp: 4; overflow: hidden; }
  .open { align-self: flex-start; min-height: 32px; padding: 0 8px; border: 0; background: none; font: inherit; color: var(--accent); cursor: pointer; }
  .more .open { padding: 0; }
</style>
