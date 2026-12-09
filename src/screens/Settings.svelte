<script lang="ts">
  import { glide } from '../lib/glide';
  // Settings (AU-3), in sections (AP-76): a window in the page, opened from ⋯. The sections are one long page, each in
  // its own file, with their names as a list down the left: the list lights the section in view, and a click glides
  // to it. A choice takes effect at once. voiceWpm: the script's takes' speed together (0 with no takes).
  import { local } from '../lib/localfolder.svelte';
  import CiteSettings from './CiteSettings.svelte';
  import ComputerSettings from './ComputerSettings.svelte';
  import GeneralSettings from './GeneralSettings.svelte';
  import Shortcuts from './Shortcuts.svelte';
  import VoiceSettings from './VoiceSettings.svelte';

  // root: the picked folder, for the team's citation settings (AP-8); none outside a script.
  let { voiceWpm = 0, root, onClose }: { voiceWpm?: number; root?: FileSystemDirectoryHandle; onClose: () => void } = $props();

  const NAMES = { general: 'General', voice: 'Voice-over', citations: 'Citations', shortcuts: 'Keyboard shortcuts', computer: 'This computer' };
  type Id = keyof typeof NAMES;
  const ids = $derived((Object.keys(NAMES) as Id[]).filter((id) => id !== 'citations' || root));
  let at = $state<Id>('general');
  let body = $state<HTMLDivElement>();
  let done = $state<HTMLButtonElement>();
  let gliding = false; // on the way to a clicked section: the list keeps showing it, not the ones passed

  $effect(() => done?.focus({ preventScroll: true })); // without preventScroll the page behind scrolled to Done

  const part = (id: Id) => body!.querySelector<HTMLElement>(`#settings-${id}`)!;

  // The section in view: the last one whose heading has reached the top; at the very end, the last one (it may be
  // too short to reach the top).
  function place(): Id {
    const box = body!;
    if (box.scrollTop + box.clientHeight >= box.scrollHeight - 1) return ids[ids.length - 1];
    return ids.findLast((id) => part(id).offsetTop <= box.scrollTop + 40) ?? ids[0];
  }

  function go(id: Id) {
    const box = body!;
    const top = Math.min(part(id).offsetTop, box.scrollHeight - box.clientHeight);
    at = id;
    if (Math.abs(top - box.scrollTop) < 1) return;
    gliding = true;
    box.scrollTo({ top, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && !e.defaultPrevented && onClose()} />

<div {@attach glide} class="backdrop" role="presentation" onpointerdown={(e) => e.target === e.currentTarget && onClose()}>
  <div class="window" role="dialog" aria-modal="true" aria-labelledby="settings-title" tabindex="-1">
    <div class="top">
      <h2 id="settings-title">Settings</h2>
      <button class="close" aria-label="Close" onclick={onClose}>×</button>
    </div>
    <div class="mid">
      <nav aria-label="Sections">
        {#each ids as id (id)}
          <button aria-current={at === id ? 'true' : undefined} onclick={() => go(id)}>{NAMES[id]}{#if id === 'citations'}<small>team</small>{/if}</button>
        {/each}
      </nav>
      <div {@attach glide} class="body" bind:this={body} onscroll={() => !gliding && (at = place())} onscrollend={() => ((gliding = false), (at = place()))}>
        {#each ids as id (id)}
          <section id="settings-{id}">
            <h3>{NAMES[id]}</h3>
            {#if id === 'general'}<GeneralSettings {voiceWpm} />
            {:else if id === 'voice'}<VoiceSettings />
            {:else if id === 'citations'}<CiteSettings root={root!} />
            {:else if id === 'shortcuts'}<Shortcuts />
            {:else}<ComputerSettings team={root} />{/if}
          </section>
        {/each}
      </div>
    </div>
    <div class="foot">
      <span>{#if at === 'citations'}For the whole team, kept in the wiki.{:else if local.ok && local.folder}Kept on this computer, in <span data-hide>{local.folder.name}</span>.{:else}Kept in this browser only.{/if}</span>
      <button class="dark" bind:this={done} onclick={onClose}>Done</button>
    </div>
  </div>
</div>

<style>
  .backdrop { position: fixed; inset: 0; z-index: 20; display: flex; justify-content: center; align-items: flex-start;
    padding: 64px 16px; background: rgba(20, 20, 20, 0.25); overflow: auto; }
  .window { width: 100%; max-width: 740px; box-sizing: border-box; border-radius: 12px; background: var(--ground);
    box-shadow: 0 16px 48px rgba(0, 0, 0, 0.18); }
  .top { display: flex; align-items: center; padding: 8px 8px 8px 20px; border-bottom: 1px solid #eee; }
  h2 { flex: 1; margin: 0; font-size: 17px; font-weight: 600; }
  .close { min-width: 44px; min-height: 44px; border: 0; border-radius: 8px; background: none; color: var(--muted); font-size: 20px; }
  .close:hover { background: #f2f2f2; }
  .mid { display: flex; height: min(520px, 100vh - 264px); min-height: 240px; }
  nav { flex: none; width: 196px; box-sizing: border-box; padding: 12px 8px; border-right: 1px solid #eee; }
  nav button { width: 100%; min-height: 40px; padding: 0 12px; display: flex; align-items: center; gap: 8px; border: 0; border-radius: 8px;
    background: none; color: var(--ink); font-size: 14px; text-align: left; white-space: nowrap; }
  nav button:hover { background: #f5f5f5; }
  nav button[aria-current] { background: #f2f5fd; color: var(--accent); font-weight: 500; }
  nav small { margin-left: auto; font-size: 11px; font-weight: 400; color: var(--muted); }
  .body { position: relative; flex: 1; min-width: 0; padding: 20px; overflow: auto; }
  section + section { margin-top: 28px; padding-top: 24px; border-top: 1px solid var(--line); }
  h3 { margin: 0 0 14px; font-size: 16px; font-weight: 600; }
  /* A section's smaller headings (the sections' own files): a hairline above each but the first. */
  .body :global(h4) { margin: 24px 0 12px; padding-top: 20px; border-top: 1px solid #f0f0f0; font-size: 13px; font-weight: 600; color: var(--muted); }
  .body :global(h3 + h4) { margin-top: 0; padding-top: 0; border-top: 0; }
  .foot { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 14px 20px; border-top: 1px solid #eee;
    font-size: 12px; color: var(--muted); }
  .dark { min-height: 44px; padding: 0 18px; border: 0; border-radius: 8px; background: var(--ink); color: #fff; font-size: 14px; font-weight: 500; }
  .dark:hover { background: #333; }
  /* A narrow window: the list sits above, in a row. */
  @media (max-width: 640px) {
    .mid { display: block; height: auto; }
    nav { width: auto; display: flex; gap: 4px; padding: 8px 12px; border-right: 0; border-bottom: 1px solid #eee; overflow-x: auto; scrollbar-width: none; }
    nav button { width: auto; min-height: 36px; }
    nav small { display: none; }
    .body { height: min(440px, 100vh - 300px); min-height: 200px; }
  }
</style>
