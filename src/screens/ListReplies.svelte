<script lang="ts">
  import PersonDot from './PersonDot.svelte';
  import { commentLink } from '../lib/route';
  import { linkWords } from '../lib/replyquote';
  import { ago } from '../lib/when';
  import type { Said } from '../lib/forme';
  import type { Replies, Waiting } from '../lib/replies.svelte';

  // Replies to you (CM-5, the user's pick A): in For me above the scripts, or alone in the list's Replies tab (the
  // `list-replies` choice), newest first, each opening its script at the comment. Once opened, a reply leaves the
  // list (lib/replies.svelte.ts); answering or resolving it ends it everywhere, as For me already does.
  // `alone`: the Replies tab, which says so when there are none.
  let { replies, waiting, alone = false }: { replies: Replies; waiting: Waiting[]; alone?: boolean } = $props();

  const FIELD = { dialogue: 'Dialogue', on_screen: 'On screen', files: 'Images and files' } as const;
  const placeOf = (said: Said) => (said.row ? `row ${said.row} · ${FIELD[said.field]}` : 'a row since deleted');
</script>

{#if waiting.length}
  <section class="replies" aria-label="Replies to you">
    <h2>Replies to you · newest first</h2>
    {#each waiting as { script, said } (said.key)}
      <a class="reply" href={commentLink(script.path, said.id)} onclick={() => replies.open(said)}>
        <PersonDot name={said.who} />
        <span class="reply-words">
          <span><b data-hide>{said.who}</b> replied on <b data-hide>{script.title}</b> · {placeOf(said)}</span>
          {#if said.text}<span class="reply-text" data-hide>“{linkWords(said.text)}”</span>{/if}
        </span>
        <span class="reply-when">{ago(new Date(said.when).getTime())}</span>
      </a>
    {/each}
  </section>
{:else if alone}
  <p class="none">No new replies. Older ones are in each script's Comments.</p>
{/if}

<style>
  .replies { display: flex; flex-direction: column; gap: 2px; margin-bottom: 18px; }
  .replies h2 { margin: 0 0 4px 12px; font-size: var(--text-m); font-weight: 600; color: var(--muted); }
  .reply { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 10px; align-items: start; padding: 10px 12px; border-radius: var(--radius-l); color: var(--ink); text-decoration: none; }
  .reply:hover { background: var(--tray); }
  .reply b { font-weight: 600; }
  .reply-words { display: flex; flex-direction: column; gap: 2px; font-size: var(--text-l); }
  .reply-text { font-size: var(--text-m); color: var(--ink-2); overflow-wrap: anywhere; }
  .none { margin: 8px 12px 18px; color: var(--muted); }
  .reply-when { font-size: var(--text-s); color: var(--muted); white-space: nowrap; }
</style>
