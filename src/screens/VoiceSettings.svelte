<script lang="ts">
  // Settings › Voice-over (AU-3; the mic list AU-5, board 33; the clean-up of takes AU-4), and in the sealed app
  // Speech models (SE-5, `SealedModels.svelte`).
  import { cleaning, setCleaning } from '../lib/cleanup.svelte';
  import { chooseMic, chosenMic, listMics, type Mic } from '../lib/mic';
  import SealedModels from './SealedModels.svelte';

  let mics = $state<Mic[]>([]);
  let mic = $state(chosenMic());
  let listed = $state(false);
  let listOpen = $state(false);
  let active = $state(0);
  let field = $state<HTMLButtonElement>();

  void listMics().then((found) => ((mics = found), (listed = true)));

  // The rows of the Microphone list (AU-5, board 33): the computer's default mic is marked "(default)" and picking it
  // follows the default (''), whichever mic that is then. With no names yet (or no default found) one row stands for
  // it. The picked mic stays in the list while it is unplugged (or hidden), so it still shows as picked.
  type Row = { value: string; name: string; tag: string };
  const rows = $derived.by((): Row[] => {
    const list: Row[] = mics.map((m) => ({ value: m.isDefault ? '' : m.id, name: m.name, tag: m.isDefault ? '(default)' : '' }));
    if (!mics.some((m) => m.isDefault)) list.unshift({ value: '', name: "Computer's microphone", tag: '(default)' });
    if (mic.id && !mics.some((m) => m.id === mic.id))
      list.push({ value: mic.id, name: mic.name || 'The microphone picked before', tag: mics.length ? '(unplugged)' : '' });
    return list;
  });
  // A mic picked before it became the default shows on the default row until another row is picked.
  const picked = $derived(Math.max(0, rows.findIndex((r) => r.value === mic.id || (r.value === '' && mics.some((m) => m.isDefault && m.id === mic.id)))));

  function pick(row: Row) {
    mic = { id: row.value, name: row.value ? row.name : '' };
    chooseMic(mic);
    close();
  }

  function open() {
    active = picked;
    listOpen = true;
  }

  function close() {
    listOpen = false;
    field?.focus();
  }

  // The list works like the browser's own drop-down: arrows move, Enter or Space picks, Esc or Tab closes.
  function onKey(e: KeyboardEvent) {
    if (!listOpen) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) (e.preventDefault(), open());
      return;
    }
    if (e.key === 'Escape') (e.preventDefault(), e.stopPropagation(), close());
    else if (e.key === 'Tab') listOpen = false;
    else if (e.key === 'ArrowDown') (e.preventDefault(), (active = Math.min(rows.length - 1, active + 1)));
    else if (e.key === 'ArrowUp') (e.preventDefault(), (active = Math.max(0, active - 1)));
    else if (e.key === 'Home') (e.preventDefault(), (active = 0));
    else if (e.key === 'End') (e.preventDefault(), (active = rows.length - 1));
    else if (e.key === 'Enter' || e.key === ' ') (e.preventDefault(), pick(rows[active]));
  }
</script>

<label for="mic">Microphone</label>
<div class="picker" onfocusout={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && (listOpen = false)}>
  <button id="mic" class="field" bind:this={field} role="combobox" aria-haspopup="listbox" aria-expanded={listOpen}
    aria-controls="mics" aria-activedescendant={listOpen ? `mic-${active}` : undefined}
    onclick={() => (listOpen ? close() : open())} onkeydown={onKey}>
    <span class="name">{rows[picked]?.name}</span> <span class="tag">{rows[picked]?.tag}</span>
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"
      stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
  </button>
  {#if listOpen}
    <ul id="mics" class="list" role="listbox" aria-label="Microphone">
      {#each rows as row, i (row.value)}
        <!-- svelte-ignore a11y_click_events_have_key_events (the keys are on the field, as in a browser's drop-down) -->
        <li id="mic-{i}" role="option" aria-selected={i === picked} class:active={i === active}
          onpointerenter={() => (active = i)} onpointerdown={(e) => e.preventDefault()} onclick={() => pick(row)}>
          <span class="tick" aria-hidden="true">{i === picked ? '✓' : ''}</span><span class="name">{row.name}</span> <span class="tag">{row.tag}</span>
        </li>
      {/each}
    </ul>
  {/if}
</div>
<p class="hint" class:help={!listed || mics.length > 0}>
  {#if listed && !mics.length}
    The names of your microphones show once Chrome may use the mic: record a take, or allow it in the address bar.
  {:else}
    Used for every take you record. (default) is the mic set in the computer's sound settings.
  {/if}
</p>
<p class="group">Clean up each take</p>
<label class="check"><input type="checkbox" checked={cleaning.crop} onchange={(e) => setCleaning({ crop: e.currentTarget.checked })} />
  <span>Crop the silence at the start and end<small class="help">Keeps a quarter second either side, and drops the click of the mouse.</small></span></label>
<label class="check"><input type="checkbox" checked={cleaning.noise} onchange={(e) => setCleaning({ noise: e.currentTarget.checked })} />
  <span>Reduce background noise<small class="help">Edge's and Chrome's own noise reduction. A good mic in a quiet room may sound better without it.</small></span></label>
<label class="check"><input type="checkbox" checked={cleaning.level} onchange={(e) => setCleaning({ level: e.currentTarget.checked })} />
  <span>Even out the loudness<small class="help">Every take as loud as the next, and the end of a take as loud as its start. Pauses aren't raised.</small></span></label>
<p class="hint help">The recording itself is kept whole, so turning these off later brings it all back.</p>
{#if __SEALED__}<SealedModels />{/if}

<style>
  label { display: block; margin-bottom: 6px; font-size: var(--text-l); font-weight: 500; }
  .picker { position: relative; }
  .field { width: 100%; min-height: 44px; padding: 0 12px; display: flex; align-items: center; gap: 10px; border: 1px solid var(--line-strong);
    border-radius: var(--radius-l); background: var(--white); color: var(--ink); font: inherit; font-size: var(--text-l); text-align: left; }
  .field[aria-expanded='true'] { border-color: var(--accent); }
  .field svg { flex: none; color: var(--muted); }
  .name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .tag { flex: none; font-size: var(--text-m); color: var(--muted); }
  .list { position: absolute; left: 0; right: 0; top: calc(100% + 4px); z-index: 1; margin: 0; padding: 6px; list-style: none;
    border: 1px solid var(--line); border-radius: var(--radius-xl); background: var(--white); box-shadow: var(--pop-shadow); }
  .list li { min-height: 40px; padding: 0 12px; display: flex; align-items: center; gap: 10px; border-radius: var(--radius-m); font-size: var(--text-l); cursor: pointer; }
  .list li.active { background: var(--accent-tint); }
  .tick { width: 14px; flex: none; color: var(--accent); }
  .group { margin: 20px 0 8px; font-size: var(--text-l); font-weight: 500; }
  .check { display: flex; gap: 10px; align-items: flex-start; margin: 0 0 10px; font-weight: 400; line-height: 1.4; cursor: pointer; }
  .check input { width: 18px; height: 18px; margin: 1px 0 0; flex: none; accent-color: var(--accent); }
  .check small { display: block; font-size: var(--text-m); color: var(--muted); }
</style>
