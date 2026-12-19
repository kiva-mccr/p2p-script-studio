<script lang="ts">
  import { untrack } from 'svelte';
  import { opens } from '../lib/opening.svelte';
  import { glide } from '../lib/glide';
  // Settings (AU-3), in sections (AP-76): a window in the page, opened from ⋯. The sections are one long page, each in
  // its own file, with their names as a list down the left, in groups (ST-1): the list lights the section in view,
  // and a click glides to it. A choice takes effect at once. voiceWpm: the script's takes' speed together (0 with no takes).
  import { local } from '../lib/localfolder.svelte';
  import { settingsAsk } from '../lib/help.svelte';
  import BigSettings from './BigSettings.svelte';
  import CiteSettings from './CiteSettings.svelte';
  import ComputerSettings from './ComputerSettings.svelte';
    import HelperSettings from './HelperSettings.svelte';
  import ScreenChoices, { SCREENS } from './ScreenChoices.svelte';
  import SensorSettings from './SensorSettings.svelte';
  import Shortcuts from './Shortcuts.svelte';
  import SpeedSettings from './SpeedSettings.svelte';
  import TimelineSettings from './TimelineSettings.svelte';
  import VoiceSettings from './VoiceSettings.svelte';
  import YouSettings from './YouSettings.svelte';
  import Notice from './Notice.svelte';
  import Window from './Window.svelte';

  // root: the picked folder, for the team's citation settings (AP-8); none outside a script.
  let { voiceWpm = 0, root, onClose }: { voiceWpm?: number; root?: FileSystemDirectoryHandle; onClose: () => void } = $props();
  opens('window: Settings');

  const NAMES = { you: 'You', computer: 'This computer', voice: 'Voice-over', speed: 'Speaking speed', timeline: 'Timeline', citations: 'Citations', helpers: 'Help and helpers', shortcuts: 'Keyboard shortcuts', sensors: 'Speed sensors', big: 'Big example', ...SCREENS };
  type Id = keyof typeof NAMES;
  // The list's order, in groups by where a person looks (ST-1, the user's pick after a blind test): what is theirs,
  // then a script's top bar from left to right. The first group has no name.
  const GROUPS: [name: string, ids: Id[]][] = [
    ['', ['you', 'computer']],
    ['The tabs', ['list', 'sides', 'review', 'assets']],
    ['Play and record', ['voice', 'speed', 'prompter', 'timeline']],
    ['Print and sources', ['print', 'citations']],
    ['Help and debugging', ['helpers', 'shortcuts', 'sensors', 'big']], // sensors moved from This computer (ST-2)
  ];
  const every = $derived(GROUPS.flatMap(([, ids]) => ids).filter((id) => (id !== 'citations' && id !== 'you') || root));
  // Each group's name, on the first of its sections that shows.
  const heads = $derived(new Map(GROUPS.flatMap(([name, ids]) => { const first = ids.find((id) => every.includes(id)); return name && first ? [[first, name] as const] : []; })));
  // Find a setting (AR-8b): the sections, and inside one the parts under each small heading, that hold the words.
  let sought = $state('');
  let found = $state<Id[] | null>(null); // null: nothing sought, every section shows
  const ids = $derived(found ?? every);
  $effect(() => {
    const words = sought.trim().toLowerCase();
    const hits: Id[] = [];
    for (const id of every) {
      const parts: Element[][] = [[]]; // a section's children, a new part at each small heading
      for (const el of part(id).children) {
        if (el.tagName === 'H3') continue;
        if (el.tagName === 'H4') parts.push([]);
        parts.at(-1)!.push(el);
      }
      const whole = !words || NAMES[id].toLowerCase().includes(words);
      let any = whole;
      for (const els of parts) {
        const has = whole || els.some((el) => (el.textContent ?? '').toLowerCase().includes(words));
        for (const el of els) el.classList.toggle('unsought', !has);
        any ||= has && els.length > 0;
      }
      part(id).classList.toggle('unsought', !any);
      if (any) hits.push(id);
    }
    found = words ? hits : null;
    if (words) body!.scrollTop = 0;
  });
  let at = $state<Id>(settingsAsk.helper ? 'helpers' : untrack(() => every[0]));
  let body = $state<HTMLDivElement>();
  let done = $state<HTMLButtonElement>();
  let gliding = false; // on the way to a clicked section: the list keeps showing it, not the ones passed

  $effect(() => done?.focus({ preventScroll: true })); // without preventScroll the page behind scrolled to Done

  const UNDER = 72; // a section's heading stops this far down, clear of Find a setting, which stays at the top
  const part = (id: Id) => body!.querySelector<HTMLElement>(`#settings-${id}`)!;

  // The section in view: the last one whose heading has reached the top; at the very end, the last one (it may be
  // too short to reach the top).
  function place(): Id {
    const box = body!;
    if (box.scrollTop + box.clientHeight >= box.scrollHeight - 1) return ids[ids.length - 1];
    return ids.findLast((id) => part(id).offsetTop <= box.scrollTop + UNDER + 8) ?? ids[0];
  }

  function go(id: Id) {
    const box = body!;
    const top = Math.max(0, Math.min(part(id).offsetTop - UNDER, box.scrollHeight - box.clientHeight));
    at = id;
    if (Math.abs(top - box.scrollTop) < 1) return;
    gliding = true;
    box.scrollTo({ top, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
</script>

<Window labelledby="settings-title" width={740} {onClose}>
  {#snippet top()}
      <h2 id="settings-title">Settings</h2>
  {/snippet}
    <div class="mid">
      <nav {@attach glide} aria-label="Sections">
        {#each ids as id (id)}
          {#if !found && heads.has(id)}<span class="group">{heads.get(id)}</span>{/if}
          <button aria-current={at === id ? 'true' : undefined} onclick={() => go(id)}>{NAMES[id]}{#if id === 'citations'}<small>team</small>{/if}</button>
        {/each}
      </nav>
      <div {@attach glide} class="body" bind:this={body} onscroll={() => !gliding && (at = place())} onscrollend={() => ((gliding = false), (at = place()))}>
        <input class="find" type="search" placeholder="Find a setting" aria-label="Find a setting" bind:value={sought} />
        {#if found && !found.length}<Notice kind="note">No setting has that word.</Notice>{/if}
        {#each every as id (id)}
          {#if !found && heads.has(id)}<p class="band">{heads.get(id)}</p>{/if}
          <section id="settings-{id}" class:led={!found && heads.has(id)}>
            <h3>{NAMES[id]}</h3>
            {#if id === 'you'}<YouSettings />
            {:else if id === 'speed'}<SpeedSettings {voiceWpm} />
            {:else if id === 'timeline'}<TimelineSettings />
            {:else if id === 'voice'}<VoiceSettings />
            {:else if id === 'citations'}<CiteSettings root={root!} />
            {:else if id === 'shortcuts'}<Shortcuts />
            {:else if id === 'helpers'}<HelperSettings {onClose} />
            {:else if id === 'computer'}<ComputerSettings team={root} />
            {:else if id === 'sensors'}<SensorSettings />
            {:else if id === 'big'}<BigSettings />
            {:else}<ScreenChoices of={id} />{/if}
          </section>
        {/each}
      </div>
    </div>
    <div class="foot">
      <span>{#if at === 'citations'}For the whole team, kept in the wiki.{:else if at === 'you'}For the whole team to see, kept in the shared folder.{:else if local.ok && local.folder}Kept on this computer, in <span data-hide>{local.folder.name}</span>.{:else}Kept in this browser only.{/if}</span>
      <button class="dark" bind:this={done} onclick={onClose}>Done</button>
    </div>
</Window>

<style>
  /* The grey line under a setting, the same in every section (CR-8 part 3). */
  .body :global(.hint) { margin: 8px 0 0; font-size: var(--text-m); line-height: 1.5; color: var(--muted); }
  .mid { display: flex; height: min(520px, 100vh - 264px); min-height: 240px; }
  nav { flex: none; width: 196px; box-sizing: border-box; padding: 12px 8px; border-right: 1px solid var(--tray); overflow-y: auto; }
  nav button { width: 100%; min-height: 40px; padding: 0 12px; display: flex; align-items: center; gap: 8px; border: 0; border-radius: var(--radius-l);
    background: none; color: var(--ink); font-size: var(--text-l); text-align: left; white-space: nowrap; }
  nav button:hover { background: var(--surface-sunken); }
  nav button[aria-current] { background: var(--accent-tint); color: var(--accent); font-weight: 500; }
  /* A group's name, over its sections in the list and in the page (ST-1). */
  .group, .band { font-size: var(--text-xs); font-weight: 600; letter-spacing: 0.04em; text-transform: uppercase; color: var(--muted); }
  .group { display: block; margin: 14px 12px 4px; }
  .band { margin: 30px 0 14px; padding-bottom: 6px; border-bottom: 1px solid var(--line-strong); }
  section.led { margin-top: 0; padding-top: 0; border-top: 0; }
  nav small { margin-left: auto; font-size: var(--text-xs); font-weight: 400; color: var(--muted); }
  .body { position: relative; flex: 1; min-width: 0; padding: 20px; overflow: auto; }
  .find { position: sticky; top: 0; z-index: 1; background: var(--ground); box-shadow: 0 -26px 0 var(--ground); width: 100%; min-height: 40px; box-sizing: border-box; margin: 0 0 20px; padding: 0 12px; border: 1px solid var(--line-strong); border-radius: var(--radius-l); font: inherit; font-size: var(--text-l); }
  .body :global(.unsought) { display: none !important; }
  section { scroll-margin-top: 72px; }
  section ~ section { margin-top: 28px; padding-top: 24px; border-top: 1px solid var(--line); }
  .body:has(.find:not(:placeholder-shown)) section { margin-top: 0; padding-top: 0; border-top: 0; margin-bottom: 24px; }
  h3 { margin: 0 0 14px; font-size: var(--text-2xl); font-weight: 600; }
  /* A section's smaller headings (the sections' own files): a hairline above each but the first. */
  .body :global(h4) { margin: 24px 0 12px; padding-top: 20px; border-top: 1px solid var(--tray); font-size: var(--text-m); font-weight: 600; color: var(--muted); }
  .body :global(h3 + h4) { margin-top: 0; padding-top: 0; border-top: 0; }
  .foot { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 14px 20px; border-top: 1px solid var(--tray);
    font-size: var(--text-s); color: var(--muted); }
  /* A narrow window: the list sits above, in a row. */
  @media (max-width: 640px) {
    .mid { display: block; height: auto; }
    nav { width: auto; display: flex; gap: 4px; padding: 8px 12px; border-right: 0; border-bottom: 1px solid var(--tray); overflow-x: auto; scrollbar-width: none; }
    nav button { width: auto; min-height: 36px; }
    nav small, .group { display: none; }
    .body { height: min(440px, 100vh - 300px); min-height: 200px; }
  }
</style>
