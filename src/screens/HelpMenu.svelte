<script lang="ts" module>
  import { tourStep } from '../lib/tour';

  // This part's own cards in the guided tour (TR-1, lib/tour.md): the tour is made of what the screens declare.
  tourStep('write', 100, { target: 'help', title: 'Tell us what you think', text: '? holds Feedback… and the app\'s version. Anything odd, missing or confusing, or an idea: we want to hear it, from everyone who uses the app.', show: 'menu' });
</script>

<script lang="ts">
  import Icon from './Icon.svelte';
  import IcQuestionMark from '@lucide/svelte/icons/question-mark';
  import { keys } from '../lib/keys';
  import { example, feedback, tours, update } from '../lib/help.svelte';
  import { REPO, versionLabel, versionTip, type Version } from '../lib/version';
  import { outside } from '../lib/outside';
  import { tabMenu } from '../lib/tabgrid';

  // The ? at the right end of every top bar (SB-5, board 77): Feedback, GitHub and the live version, which used to
  // float in the bottom corners and got in the way of the timeline's drawer. On the website, Download sealed (SE-10);
  // the sealed app itself has no GitHub link and its version is plain text (it opens no website), and has Update… (SE-13). For IT (SE-8) on both.
  // On every screen (issue #219): main where it's a screen's own (the list, the first screen), dim where it sits behind
  // a script's buttons (a touch dimmer until hovered), dark on the Teleprompter's black, where it opens upwards.
  let { tone = 'main' }: { tone?: 'main' | 'dim' | 'dark' } = $props();
  const version: Version | null = __VERSION__; // set at build time (vite.config.ts)

  let open = $state(false);
  let button = $state<HTMLButtonElement>();
  const shown = $derived(open || feedback.tour === 'menu'); // the tour's ? step holds it open (issue #202)

  // Esc closes the menu (lib/keys.ts: a layer on top while it is open).
  $effect(() => {
    if (open) return keys.on({ Escape: () => (button?.focus(), (open = false), true) });
  });
</script>


<span class="help-menu {tone}" {@attach outside(() => (open = false))}>
  <button class="q round" data-tour="help" aria-label="Help and version" title="Feedback, GitHub and the version" aria-haspopup="menu" aria-expanded={shown} bind:this={button} onclick={() => (open = !open)}><Icon of={IcQuestionMark} size={16} /></button>
  {#if shown}
    <!-- ↑ ↓ go through it (KP-82, lib/tabgrid.ts); the first item takes the focus unless the tour holds it open. -->
    <div class="list" role="menu" data-tour-with="help" aria-label="Help and version" {@attach tabMenu(open)}>
      <button role="menuitem" onclick={() => ((open = false), feedback.asked++)}>Feedback…</button>
      <button role="menuitem" onclick={() => ((open = false), tours.tour++)}>Take the tour</button>
      <button role="menuitem" onclick={() => ((open = false), tours.helpers++)}>Meet the helpers</button>
      {#if !example.open}<button role="menuitem" onclick={() => ((open = false), example.asked++)}>See the example</button>{/if}
      {#if __SEALED__}
        <a role="menuitem" href="#for-it" onclick={() => (open = false)}>For IT</a>
        <a role="menuitem" href="#licences" onclick={() => (open = false)}>Licences</a>
        <button role="menuitem" onclick={() => ((open = false), update.asked++)}>Update…</button>
        <hr />
        <span class="version" title={versionTip(version)}>Version: {versionLabel(version)} · sealed</span>
      {:else}
        <a role="menuitem" href={REPO} target="_blank" rel="noopener" onclick={() => (open = false)}>
          <!-- GitHub's own mark (issue #232), in place of ↗. -->
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" /></svg>GitHub
        </a>
        <a role="menuitem" href="#download-sealed" onclick={() => (open = false)}>Download sealed</a>
        <a role="menuitem" href="#for-it" onclick={() => (open = false)}>For IT</a>
        <a role="menuitem" href="#licences" onclick={() => (open = false)}>Licences</a>
        <hr />
        <a role="menuitem" class="version" href={version ? `${REPO}/pull/${version.pr}` : REPO} title={versionTip(version)} target="_blank" rel="noopener"
          onclick={() => (open = false)}>Version: {versionLabel(version)} ↗</a>
      {/if}
    </div>
  {/if}
</span>

<style>
  .help-menu { position: relative; flex: none; }
  .q { font-size: var(--text-l); font-weight: 600; }
  /* `dim` once greyed the ? until hovered; Kiva, 2026-12-14: the same ink as the ⋯ beside it (UI-7). */
  .dim .q:not(:hover, [aria-expanded='true']) { border-color: var(--line); }
  .dark .q { border-color: var(--muted); background: none; color: var(--faint); }
  .dark .q:hover, .dark .q[aria-expanded='true'] { border-color: var(--faint); color: var(--tray); }
  .dark .list { top: auto; bottom: calc(100% + 8px); }
  .list { position: absolute; z-index: var(--z-pop); top: calc(100% + 8px); right: 0; width: 220px; padding: 6px; box-sizing: border-box; border: 1px solid var(--line);
    border-radius: var(--radius-xl); background: var(--white); box-shadow: var(--pop-shadow); display: flex; flex-direction: column; }
  .list button, .list a { display: flex; align-items: center; min-height: 40px; padding: 0 10px; border: 0; border-radius: var(--radius-m); background: none;
    font: inherit; font-size: var(--text-l); color: var(--ink); text-align: left; text-decoration: none; cursor: pointer; gap: 8px; }
  .list button:hover, .list a:hover { background: var(--surface-sunken); }
  .list .version { min-height: 36px; font-size: var(--text-s); color: var(--muted); }
  span.version { display: flex; align-items: center; padding: 0 10px; }
  hr { height: 1px; margin: 4px; border: 0; background: var(--tray); }
</style>
