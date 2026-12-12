<script lang="ts">
  // Settings › You (ME-1): your name, and your colour: one of eight set ones or any colour. Both are kept in the
  // team's folder (lib/who.svelte.md), so everyone sees them. A new name loads the page again (the App does).
  import { COLOURS, who } from '../lib/who.svelte';
  import Notice from './Notice.svelte';
  import PersonDot from './PersonDot.svelte';

  let typed = $state(who.me);
  let problem = $state('');
  let busy = $state(false);
  let picking = $state(false); // the picker is open
  let trying = $state(''); // a colour under the picker's hand, not kept yet
  const colour = $derived(trying || who.colour(who.me));
  const changed = $derived(typed.trim().replace(/\s+/g, ' ') !== who.me);

  async function keep(change: { name?: string; colour?: string }) {
    problem = '';
    busy = true;
    try {
      await who.change(change);
    } catch {
      problem = "Couldn't save to the team's folder. Check the folder is reachable and try again.";
    }
    busy = false;
  }

  function rename(e: SubmitEvent) {
    e.preventDefault();
    if ((problem = who.refused(typed))) return;
    void keep({ name: typed });
  }

  // A drag in the picker can end anywhere on the page (the library follows the pointer over the whole window).
  $effect(() => {
    if (!picking) return;
    const up = () => void settle();
    window.addEventListener('pointerup', up);
    return () => window.removeEventListener('pointerup', up);
  });

  // The picker tells every move; the colour is kept once the hand lets go (a pointer up, a key up, a typed value).
  async function settle() {
    if (!trying || trying === who.colour(who.me)) return;
    await keep({ colour: trying });
    trying = '';
  }
</script>

<form class="name" novalidate onsubmit={rename}>
  <label for="you-name">Name</label>
  <div class="line">
    <input id="you-name" type="text" maxlength="40" autocomplete="off" data-hide bind:value={typed} />
    <button class="outline" disabled={!changed || busy}>Change name</button>
  </div>
</form>
{#if problem}<Notice --notice-margin="10px 0 0">{problem}</Notice>{/if}
<p class="hint help">What you wrote under your earlier name shows the new one and stays yours. The page loads again to bring it in.</p>

<h4>Colour</h4>
<div class="colour">
  <PersonDot name={who.me} size="l" {colour} />
  <div class="set" role="radiogroup" aria-label="Your colour">
    {#each COLOURS as name, i (name)}
      <button class="swatch" role="radio" aria-checked={colour === String(i + 1)} aria-label={name} title={name} disabled={busy}
        style:--fill="var(--person-{i + 1})" onclick={() => ((trying = ''), keep({ colour: String(i + 1) }))}></button>
    {/each}
    <button class="outline any" aria-expanded={picking} onclick={() => (picking = !picking)}>Any colour</button>
  </div>
</div>
{#if picking}
  <!-- svelte-ignore a11y_no_static_element_interactions (the picker's own controls take the keys; this only hears them let go) -->
  <div onkeyup={settle} onchange={settle}>
    {#await import('./ColourPicker.svelte')}
      <p class="hint">Opening the colours…</p>
    {:then { default: ColourPicker }}
      <ColourPicker hex={colour.startsWith('#') ? colour : '#2a5bd7'} onPick={(hex) => (trying = hex)} />
    {:catch}
      <Notice --notice-margin="10px 0 0">The colour picker couldn't be fetched. Check the connection and press Any colour again.</Notice>
    {/await}
  </div>
{/if}
<p class="hint help">Your colour sits behind your letter wherever your name shows. Everyone on the team sees it.</p>

<style>
  label { display: block; margin-bottom: 6px; font-size: var(--text-l); font-weight: 500; }
  .line { display: flex; flex-wrap: wrap; gap: 10px; }
  #you-name { flex: 1; min-width: 160px; max-width: 280px; min-height: 44px; box-sizing: border-box; padding: 0 12px; border: 1px solid var(--line-strong);
    border-radius: var(--radius-l); font: inherit; font-size: var(--text-l); }
  .line button, .any { min-height: 44px; padding: 0 14px; font-size: var(--text-l); }
  .line button:disabled { opacity: 0.4; cursor: default; }
  .colour { display: flex; flex-wrap: wrap; align-items: center; gap: 16px; }
  .set { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
  .swatch { width: 30px; height: 30px; padding: 0; border: 0; border-radius: var(--round); background: var(--fill); }
  .swatch[aria-checked='true'] { outline: 2px solid var(--fill); outline-offset: 2px; }
  .any { margin-left: 4px; }
</style>
