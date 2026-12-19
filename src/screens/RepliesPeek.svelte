<script lang="ts">
  import ListReplies from './ListReplies.svelte';
  import type { Replies, Waiting } from '../lib/replies.svelte';

  // A picture of the script list's replies, in Meet the helpers' card for them (TR-4): the tour can't open the list
  // (it leaves the script), so the card shows it, drawn by the list's own ListReplies. Made-up names, kept nowhere.
  const now = Date.now();
  const said = (id: string, who: string, title: string, text: string, hours: number, row: number) =>
    ({ script: { path: [title], title }, said: { id, key: id, who, text, when: new Date(now - hours * 3_600_000).toISOString(), row, field: 'dialogue' } }) as unknown as Waiting;
  const waiting = [said('p1', 'Mo', 'Rivers and Lakes', 'Shorter is better here, agreed.', 2, 3), said('p2', 'Lee', 'Seeds on the Move', 'I found a clip for this.', 26, 5)];
  const replies = { open() {} } as unknown as Replies;
</script>

<div class="peek" inert aria-hidden="true">
  <p class="tabs"><span>All</span><b>For me</b><span>Published</span></p>
  <ListReplies {replies} {waiting} />
</div>

<style>
  .peek { margin: 10px 0 2px; padding: 8px 4px 0; border: 1px solid var(--line); border-radius: var(--radius-l); zoom: 0.82; }
  .tabs { display: flex; gap: 14px; margin: 0 0 8px 12px; font-size: var(--text-m); color: var(--muted); }
  .tabs b { color: var(--ink); font-weight: 600; }
</style>
