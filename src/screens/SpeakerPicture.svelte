<script lang="ts">
  // The working picture of the `speaker-list` helper in Settings › Helpers (HP-5, mock-up
  // https://claude.ai/artifact/PERw4q16tqUZ22KbGf56jv): three made-up rows whose speaker opens the app's own list
  // (lib/speakerlist.md), and takes a first letter. `on`: a ▾ on each speaker and "Type a letter to pick" atop the
  // list. Nothing here touches a script. See HelperSettings.md.
  import { byLetter, shown, speakerList } from '../lib/speakerlist.svelte';

  let { on }: { on: boolean } = $props();

  const CAST = ['', 'Mira', 'Tomas', 'Bea'];
  const TINTS = ['var(--muted)', 'var(--accent)', 'var(--flag)', 'color-mix(in srgb, var(--accent) 45%, var(--flag))'];
  const LINES = ['Where does a river begin?', 'High up, as snow.', 'It follows the valley to the coast.'];
  let who = $state(['Mira', 'Tomas', '']);
  let said = $state('');

  function set(i: number, name: string) {
    who[i] = name;
    said = `Row ${i + 1} is now read by ${shown(name)}.`;
  }
  function choose(e: MouseEvent, i: number) {
    const chip = e.currentTarget as HTMLElement;
    if (!speakerList.open({ chip, names: CAST, tints: TINTS, current: who[i], pick: (name) => set(i, name), hint: on }))
      set(i, CAST[(CAST.indexOf(who[i]) + 1) % CAST.length]);
  }
  function key(e: KeyboardEvent, i: number) {
    if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey || e.key === ' ') return;
    const name = byLetter(CAST, who[i], e.key);
    if (name === null) return;
    e.preventDefault();
    e.stopPropagation();
    set(i, name);
  }
</script>

<div class="rows">
  {#each LINES as line, i (line)}
    <div class="line"><span class="n">{i + 1}</span><span>
      <button class="chip" aria-label="Speaker, row {i + 1}: {shown(who[i])}. Click to change" aria-haspopup="menu" onclick={(e) => choose(e, i)} onkeydown={(e) => key(e, i)}>
        <span class="initial" aria-hidden="true" style:background={TINTS[CAST.indexOf(who[i])]}>{shown(who[i])[0]}</span>{shown(who[i])}{#if on}<span class="opens" aria-hidden="true">▾</span>{/if}
      </button><br />{line}</span></div>
  {/each}
</div>
<span class="say help" aria-live="polite">{said || (on
  ? 'The ▾ says the speaker opens. Click one, or Tab to it and type m, t, b or n.'
  : 'Click a speaker, or Tab to one and type m, t, b or n. It works, unannounced.')}</span>

<style>
  .rows { align-self: stretch; border: 1px solid var(--line); border-radius: var(--radius-l); background: var(--ground); }
  .line { display: grid; grid-template-columns: 22px minmax(0, 1fr); gap: 6px; padding: 8px; font-size: var(--text-l); line-height: 1.5; }
  .line:not(:first-child) { border-top: 1px solid var(--line); }
  .n { font-size: var(--text-s); line-height: 28px; color: var(--muted); text-align: right; }
  .chip { display: inline-flex; align-items: center; gap: 6px; min-height: 28px; margin-bottom: 2px; padding: 0 10px 0 4px; border: 1px solid var(--line); border-radius: var(--pill);
    background: var(--ground); color: var(--ink); font-size: var(--text-m); }
  .chip:hover { border-color: var(--line-strong); }
  .initial { flex: none; display: inline-flex; align-items: center; justify-content: center; width: 20px; height: 20px; border-radius: var(--round); color: var(--ground); font-size: var(--text-2xs); font-weight: 600; }
  .opens { margin-left: -1px; font-size: var(--text-2xs); color: var(--muted); }
  .say { margin-top: auto; font-size: var(--text-s); color: var(--muted); }
</style>
