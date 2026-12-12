<script lang="ts">
  import type { Clash, Side } from '../lib/merge';

  // Two saves made at the same time (mock-up 6). Each field both sides changed is shown side by side; the person
  // picks one per field, then saves the combined version.
  let {
    clashes,
    heading,
    mineLabel,
    theirsLabel,
    combined,
    name = '',
    onSave,
  }: {
    clashes: Clash[];
    heading: string; // "Sam and you both saved at the same time"
    mineLabel: string; // "Yours"
    theirsLabel: string; // "Sam's"
    combined: string; // "Also combined: row 2 (only Sam changed it)…", or empty
    name?: string; // "Sam", or the copy's file name: covered in Feedback's picture wherever it shows
    onSave: (picks: Record<string, Side>) => void;
  } = $props();

  let picks = $state<Record<string, Side>>({});
  const done = $derived(clashes.every((c) => picks[c.key]));
</script>

<div class="conflict">
  <div class="banner">
    <div>
      <h1>{@render named(heading)}</h1>
      <p>
        Rows only one of you changed are already combined. Pick whose version to keep for the
        {clashes.length === 1 ? 'one place' : `${clashes.length} places`} you both changed. Nothing is lost: both
        versions stay in History.
      </p>
    </div>
    <button class="primary" disabled={!done} onclick={() => onSave(picks)}>
      {done ? 'Save combined version' : clashes.length === 1 ? 'Pick one to save' : 'Pick each to save'}
    </button>
  </div>

  {#each clashes as clash (clash.key)}
    <section aria-label={clash.where}>
      <div class="where">{clash.where}</div>
      <div class="sides">
        {#each [['mine', mineLabel, clash.mine], ['theirs', theirsLabel, clash.theirs]] as [side, label, text] (side)}
          <button class="side" class:on={picks[clash.key] === side} aria-pressed={picks[clash.key] === side}
            onclick={() => (picks[clash.key] = side as Side)}>
            <span class="label"><span>{@render named(label)}</span><span class="tag">{picks[clash.key] === side ? 'Keeping this' : 'Keep this'}</span></span>
            <span class="text" data-hide>{text}</span>
          </button>
        {/each}
      </div>
    </section>
  {/each}

  {#if combined}<p class="also">{@render named(combined)}</p>{/if}
</div>


{#snippet named(text: string)}{#if name}{#each text.split(name) as piece, i (i)}{#if i}<span data-hide>{name}</span>{/if}{piece}{/each}{:else}{text}{/if}{/snippet}

<style>
  .conflict { display: flex; flex-direction: column; gap: 20px; }
  .banner { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 24px; padding: 16px 20px; border: 1px solid var(--flag-line);
    border-radius: var(--radius-xl); background: var(--flag-tint); }
  .banner > div { flex: 1 1 420px; display: flex; flex-direction: column; gap: 4px; }
  h1 { margin: 0; font-size: var(--text-4xl); font-weight: 600; }
  .banner p { margin: 0; font-size: var(--text-l); line-height: 1.5; color: var(--muted); }
  .primary:disabled { background: var(--accent-line); cursor: default; }
  section { border: 1px solid var(--line); border-radius: var(--radius-xl); overflow: hidden; }
  .where { padding: 10px 16px; font-size: var(--text-m); color: var(--muted); background: var(--surface); border-bottom: 1px solid var(--line); }
  .sides { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 16px; padding: 16px; }
  .side { display: flex; flex-direction: column; align-items: stretch; gap: 10px; padding: 14px 16px; border: 2px solid var(--line);
    border-radius: var(--radius-xl); background: var(--white); text-align: left; }
  .side:hover { border-color: var(--accent-line); }
  .side.on { border-color: var(--accent); background: var(--accent-tint); }
  .label { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: var(--text-m); font-weight: 600; color: var(--ink-2); }
  .tag { font-weight: 500; color: var(--muted); }
  .on .tag { color: var(--accent); }
  .text { font-size: var(--text-2xl); line-height: 1.55; color: var(--ink); white-space: pre-wrap; }
  .also { margin: 0; font-size: var(--text-l); color: var(--muted); }
</style>
