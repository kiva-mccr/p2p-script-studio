<script lang="ts">
  // Settings › You (ME-1): your name, and your colour: one of eight set ones or any colour. Both are kept in the
  // team's folder (lib/who.svelte.md), so everyone sees them. A new name loads the page again (the App does).
  import { portrait, Unread, working, type Area } from '../lib/portrait';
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

  // The photo chosen this visit, for placing: only its small square is ever kept (lib/portrait.md).
  // `copy`: the photo as read once into memory (lib/portrait.md); the file itself is never asked again.
  let photo = $state<{ copy: Blob; address: string } | null>(null);
  let placing = $state(false);
  let picker = $state<HTMLInputElement>();
  let unread = $state(''); // why the chosen file gave no picture, in words
  $effect(() => {
    const address = photo?.address;
    return () => void (address && URL.revokeObjectURL(address));
  });

  // What the file chooser shows: the kinds of picture this browser opens (the user, 2026-12-13: "when uploading only
  // display what it can deal with"), and an iPhone's HEIC, which is converted. What a file is comes from what is
  // inside it, so one with another ending still works.
  const OPENS = '.jpg,.jpeg,.jfif,.png,.webp,.gif,.bmp,.avif,.heic,.heif';
  const WHY = {
    heic: "That HEIC photo (an iPhone's own format) couldn't be converted. Export or share it as a JPEG and choose that.",
    gone: "That file couldn't be opened. If it is on a phone or still syncing, copy it to this computer first, then choose it again.",
    not: "That file couldn't be read as a picture.",
  };
  const said = (error: unknown) => WHY[error instanceof Unread ? error.why : 'not'];

  // A photo is kept at once, its middle square: placing it is there for whoever wants to.
  async function chosen(file: File | undefined) {
    if (!file) return;
    unread = '';
    placing = false;
    try {
      const copy = await working(file);
      const picture = await portrait(copy);
      photo = { copy, address: URL.createObjectURL(copy) };
      await keep({ picture });
    } catch (error) {
      unread = said(error);
    }
  }

  async function placed(area: Area) {
    if (!photo) return;
    unread = '';
    try {
      await keep({ picture: await portrait(photo.copy, area) });
      if (!problem) placing = false;
    } catch (error) {
      unread = said(error);
    }
  }

  async function keep(change: { name?: string; colour?: string; picture?: string }) {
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

<h4>Picture</h4>
<div class="colour">
  <PersonDot name={who.me} size="l" {colour} />
  <div class="set">
    <button class="outline any" disabled={busy} onclick={() => picker?.click()}>Choose a picture…</button>
    <input type="file" accept={OPENS} hidden aria-label="A photo of you" bind:this={picker} onchange={(e) => (chosen(e.currentTarget.files?.[0]), (e.currentTarget.value = ''))} />
    {#if photo && who.picture(who.me)}<button class="outline any" aria-expanded={placing} onclick={() => (placing = !placing)}>Place it…</button>{/if}
    {#if who.picture(who.me)}<button class="link" disabled={busy} onclick={() => ((photo = null), (placing = false), (unread = ''), keep({ picture: '' }))}>Remove</button>{/if}
  </div>
</div>
{#if unread}<Notice --notice-margin="10px 0 0">{unread}</Notice>{/if}
{#if placing && photo}
  {#await import('./PlacePicture.svelte')}
    <p class="hint">Opening your photo…</p>
  {:then { default: PlacePicture }}
    <PlacePicture photo={photo.address} {busy} onKeep={placed} onClose={() => (placing = false)} />
  {:catch}
    <Notice --notice-margin="10px 0 0">The placing view couldn't be fetched. Check the connection and press Place it again.</Notice>
  {/await}
{/if}
<p class="hint help">A new photo is centred for you. Only a small copy is kept, in the team's folder, and it takes your letter's place.</p>

<h4>Colour</h4>
<div class="colour">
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
<p class="hint help">Your colour sits behind your letter, or round your picture, wherever your name shows. Everyone on the team sees it.</p>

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
  .swatch + .any { margin-left: 4px; }
</style>
