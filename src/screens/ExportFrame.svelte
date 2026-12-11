<script lang="ts">
  // The export screen's middle and right for one format (AR-3): its preview, and the Settings card with its settings,
  // "Remembered…" and the one button that prints or saves. Each format (Export*.svelte) fills it in.
  import type { Snippet } from 'svelte';

  let { preview, settings, after, action, ready = true, onSave, heading = 'Settings', remembered = true, wide = false, done }: {
    preview: Snippet; settings: Snippet;
    after?: Snippet; // under the button
    action: string; ready?: boolean; onSave: () => void;
    // Published video (YT-1) is a page to fill in, not settings: its own heading, nothing kept in this browser, a
    // wider card, and `done` in place of the button once it is published.
    heading?: string; remembered?: boolean; wide?: boolean; done?: Snippet;
  } = $props();
</script>

<section class="preview" aria-label="Preview">
  {@render preview()}
</section>

<aside aria-label={heading} class:wide>
  <div class="card">
    <h2>{heading}</h2>
    {@render settings()}
    {#if remembered}<p class="kept">Remembered on this computer for next time.</p>{/if}
    {#if done}{@render done()}{:else}<button class="primary" disabled={!ready} onclick={onSave}>{action}</button>{/if}
    {@render after?.()}
  </div>
</aside>

<style>
  /* What a format puts in is written in its own file, so these reach it with :global; :where keeps them weak, so a
     format's own rule for the same thing wins whatever order the files load in. */
  .preview { flex: 1 1 520px; min-width: 0; }
  .preview :global(:where(.caption)) { margin: 0 0 8px; font-size: var(--text-m); color: var(--muted); }
  .preview :global(:where(.message)) { margin: 0; padding: 16px; border: 1px solid var(--line); border-radius: var(--radius-xl); font-size: var(--text-l); }
  aside { flex: 0 1 300px; min-width: 260px; }
  aside.wide { flex-basis: 400px; }
  .card { display: flex; flex-direction: column; gap: 10px; padding: 16px 18px; border: 1px solid var(--line); border-radius: var(--radius-xl); font-size: var(--text-l); }
  h2 { margin: 0 0 2px; font-size: var(--text-l); font-weight: 600; }
  .card :global(:where(label)) { display: flex; align-items: center; gap: 8px; min-height: 32px; }
  .card :global(:where(.kept)) { margin: 2px 0 0; font-size: var(--text-s); color: var(--muted); }
  .card :global(:where(fieldset)) { display: flex; flex-direction: column; gap: 2px; margin: 0; padding: 0 0 10px; border: 0; border-bottom: 1px solid var(--line); }
  .card :global(:where(legend)) { padding: 0; margin-bottom: 4px; font-size: var(--text-s); color: var(--muted); }
  .card :global(:where(fieldset.plain)) { border-bottom: 0; padding-bottom: 0; }
  .primary { min-height: 44px; font-size: var(--text-l); }
  .primary:disabled { opacity: 0.5; cursor: default; }
</style>
