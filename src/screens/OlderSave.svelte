<script lang="ts">
  import { listBranches, WORKING } from '../lib/branches';
  import type { Version } from '../lib/history';
  import { at } from '../lib/when';

  // The bar over Write, Review and Assets while an older save is looked at (the History ring is you, 2026-12-17).
  let { dir, version, worked, onSplit, onBack, onGo }: {
    dir: FileSystemDirectoryHandle;
    version: Version; // the older save looked at
    worked: string; // the line worked in: '' is script.md
    onSplit: () => void; // Split Off from here, in History
    onBack: () => void; // to the newest save of the line worked in
    onGo: (branch: string) => void; // into another open line, at its newest save
  } = $props();

  const line = $derived(version.branch ?? '');
  let name = $state('');
  $effect(() => {
    const [b, d] = [line, dir];
    if (!b) return void (name = WORKING);
    listBranches(d).then((all) => (name = all.find((x) => x.id === b)?.name ?? 'Branch'), () => {});
  });

  // Go to newest: that line's newest save, worked in, when it is open; a closed line's, the line worked in.
  // Read before `onBack`: that ends this bar, and its props with it.
  async function newest() {
    const [b, here, go] = [line, worked, onGo];
    const open = !b || (await listBranches(dir).catch(() => [])).some((x) => x.id === b && !x.closed);
    onBack();
    if (open && b !== here) go(b);
  }
</script>

<div class="older" role="note">
  <span><b>An older save of <span data-hide={line ? '' : undefined}>{name}</span>.</b> Read-only, so nothing newer is lost.
    <span class="help">Saved by <span data-hide>{version.who}</span>, {at(Date.parse(version.when))}.</span></span>
  <span class="acts">
    <button class="primary" onclick={onSplit}>Split Off from here</button>
    <button class="outline" onclick={newest}>Go to newest</button>
  </span>
</div>

<style>
  /* Amber, as the mock-up (https://claude.ai/artifact/2bg557ydwQABomdJaFmQLA), like the quick-fix bar. */
  .older { display: flex; align-items: center; gap: 8px 24px; flex-wrap: wrap; margin-top: 2px; padding: 8px 16px; border-radius: var(--radius-l);
    border: 1px solid var(--flag-line); background: var(--flag-tint); color: var(--flag); font-size: var(--text-m); line-height: 1.5; }
  .older > span:first-child { flex: 1; min-width: 280px; }
  .acts { display: flex; gap: 8px; }
</style>
