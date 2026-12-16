<script lang="ts">
  import { untrack } from 'svelte';
  import PersonDot from './PersonDot.svelte';
  import { commentLink } from '../lib/route';
  import { keep, recall } from '../lib/remember';
  import { ago } from '../lib/when';
  import type { Said } from '../lib/forme';
  import type { Entry } from '../lib/scriptlist.svelte';

  // The script list's scripts, as For me shows them; `folder`: the team's folder, whose replies are kept as seen.
  let { folder, scripts }: { folder: FileSystemDirectoryHandle; scripts: Entry[] } = $props();

  // Replies to you (CM-5, the user's pick A): above the scripts in For me, newest first, each opening its script at the
  // comment. Once opened, a reply leaves the list (kept in this browser by the newest note's id); answering or
  // resolving it ends it everywhere, as For me already does.
  const SEEN = `replies-seen:${untrack(() => folder.name)}`;
  let seenReplies = $state<string[]>(readSeen());
  function readSeen(): string[] {
    try {
      const kept = JSON.parse(recall(SEEN) || '[]');
      return Array.isArray(kept) ? kept : [];
    } catch {
      return []; // spoilt: every reply shows again
    }
  }
  const replies = $derived(scripts
    .flatMap((script) => (script.template ? [] : (script.counts?.mine.said ?? []).map((said) => ({ script, said }))))
    .filter(({ said }) => !seenReplies.includes(said.key))
    .sort((a, b) => b.said.when.localeCompare(a.said.when)));
  const FIELD = { dialogue: 'Dialogue', on_screen: 'On screen', files: 'Images and files' } as const;
  const placeOf = (said: Said) => (said.row ? `row ${said.row} · ${FIELD[said.field]}` : 'a row since deleted');
  function openReply(said: Said) {
    seenReplies = [...seenReplies, said.key].slice(-500);
    keep(SEEN, JSON.stringify(seenReplies));
  }
</script>

{#if replies.length}
  <section class="replies" aria-label="Replies to you">
    <h2>Replies to you · newest first</h2>
    {#each replies as { script, said } (said.key)}
      <a class="reply" href={commentLink(script.path, said.id)} onclick={() => openReply(said)}>
        <PersonDot name={said.who} />
        <span class="reply-words">
          <span><b data-hide>{said.who}</b> replied on <b data-hide>{script.title}</b> · {placeOf(said)}</span>
          {#if said.text}<span class="reply-text" data-hide>“{said.text}”</span>{/if}
        </span>
        <span class="reply-when">{ago(new Date(said.when).getTime())}</span>
      </a>
    {/each}
  </section>
{/if}

<style>
  .replies { display: flex; flex-direction: column; gap: 2px; margin-bottom: 18px; }
  .replies h2 { margin: 0 0 4px 12px; font-size: var(--text-m); font-weight: 600; color: var(--muted); }
  .reply { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 10px; align-items: start; padding: 10px 12px; border-radius: var(--radius-l); color: var(--ink); text-decoration: none; }
  .reply:hover { background: var(--tray); }
  .reply b { font-weight: 600; }
  .reply-words { display: flex; flex-direction: column; gap: 2px; font-size: var(--text-l); }
  .reply-text { font-size: var(--text-m); color: var(--ink-2); overflow-wrap: anywhere; }
  .reply-when { font-size: var(--text-s); color: var(--muted); white-space: nowrap; }
</style>
