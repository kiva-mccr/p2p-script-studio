<script lang="ts">
  import { type Field, type Thread } from '../lib/comments';
  import { mayUndo, wordings, type Wording } from '../lib/undoes';
  import { ago } from '../lib/when';
  import { plain } from '../lib/format';
  import type { Version } from '../lib/history';
  import Notice from './Notice.svelte';

  // A new comment on words that an earlier comment or suggestion brought in (#787, the user's picks): one warning box
  // saying whose change it may undo, with See it, and the line's earlier wordings of the selected words inside it;
  // a click on one turns the comment into a suggestion of those words. It never blocks Add comment.
  let {
    list,
    me,
    cell,
    row,
    field,
    quote,
    words = true,
    past,
    onSee,
    onPick,
  }: {
    list: Thread[]; // every comment thread of the script
    me: string; // "your comment" when it was this person's
    cell: string; // the cell as it reads now (plain)
    row: string;
    field: Field;
    quote: string;
    words?: boolean; // with the earlier wordings (a comment); without, the warning alone (a suggestion: it has Pick from before)
    past: () => Promise<Version[]>; // this line's versions, oldest first: read only once there is something to warn about
    onSee: (id: string) => void; // shows the earlier card
    onPick: (text: string) => void; // a wording picked: the comment becomes a suggestion of it
  } = $props();

  const hit = $derived(mayUndo(list, row, field, quote, plain)[0]);
  const day = (when: string) => (when ? ago(Date.parse(when)) : '');
  let found = $state<Wording[] | null>(null);
  $effect(() => {
    if (!hit || !words) return;
    const at = { row, field, cell, quote };
    found = null;
    past().catch(() => []).then((v) => {
      if (at.row === row && at.field === field && at.cell === cell && at.quote === quote) found = wordings(v, row, field, cell, quote, plain);
    });
  });
</script>

{#if hit}
  {@const c = hit.thread.comment}
  <Notice kind="note" small>
    <p>This may undo {#if c.who === me}your{:else}<span data-hide>{c.who}</span>’s{/if} {c.kind === 'suggestion' ? 'suggestion' : 'comment'} of {day(hit.thread.done ?? c.when)}: the line changed from “<span data-hide>{hit.from}</span>” to “<span data-hide>{hit.to}</span>” for it. <button class="see" type="button" onclick={() => onSee(c.id)}>See it</button></p>
    {#if words && found && found.length > 1}
      <p class="sub">Earlier wordings · click one to suggest it instead</p>
      <ul aria-label="Earlier wordings">
        {#each found as w (w.text)}
          <li><button type="button" disabled={w.now} onclick={() => onPick(w.text)}><span data-hide>{w.text}</span><span class="when">{#if w.now}now{:else}<span data-hide>{w.who}</span> · {day(w.when)}{/if}</span></button></li>
        {/each}
      </ul>
    {/if}
  </Notice>
{/if}

<style>
  .see { padding: 0; border: 0; background: none; color: var(--accent); font-size: inherit; text-decoration: underline; }
  .sub { margin-top: 6px !important; font-weight: 600; }
  ul { list-style: none; margin: 4px 0 2px; padding: 0; border: 1px solid var(--line); border-radius: var(--radius-l); overflow: hidden; }
  li + li button { border-top: 1px solid var(--line); }
  li button { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 8px; width: 100%; min-height: 44px; padding: 8px 10px; border: 0; background: var(--white); color: var(--ink); text-align: left; font: inherit; font-size: var(--text-m); }
  li button:hover:not(:disabled) { background: var(--accent-tint); }
  li button:disabled { color: var(--muted); }
  .when { font-size: var(--text-s); color: var(--muted); }
</style>
