<script lang="ts">
  // Settings › Help and helpers, the two equation helpers (EQ-1, mock-up https://claude.ai/artifact/Uh9UfwNrtLYA17e6Nes6C1):
  // "Type equations visually" and "Start equations from a sample", each with a switch and two working pictures, Off
  // and On (the Helpers rule, screens/HelperSettings.md). Each picture is a real Write cell with made-up words kept
  // nowhere; a picture typed in goes back to its start a moment after it is left. A double-click on a picture's
  // ground, outside its cell, switches the helper to it.
  import { helpers, type Helper } from '../lib/helpers.svelte';
  import TextField from './TextField.svelte';

  const START: Record<string, string> = {
    'visual-equations': 'Speed is distance over time: $v = \\frac{d}{t}$. Water: $\\ce{2H2 + O2 -> 2H2O}$.',
    'equation-samples': 'Plants make sugar from light. ',
  };
  const HELP: { id: Helper; title: string; say: string; pics: [string, string] }[] = [
    { id: 'visual-equations', title: 'Type equations visually',
      say: 'On: you edit an equation like a calculator, with a symbol keyboard. Off: you type its code and see a live preview under it.',
      pics: ['Code, previewed. Click an equation.', 'Edit like a calculator. Click an equation.'] },
    { id: 'equation-samples', title: 'Start equations from a sample',
      say: '∑ Equation offers ready-made ones to edit, such as a fraction, a reaction or units. Off: it adds an empty one.',
      pics: ['Click the words, then ∑ Equation: an empty one.', 'Click the words, then ∑ Equation: pick a sample.'] },
  ];
  let texts = $state(HELP.map((h) => [START[h.id], START[h.id]]));
  const timers: Record<string, ReturnType<typeof setTimeout>> = {};

  // Each picture shows its own helper off or on, and the other helper as it is set.
  const kit = (id: Helper, on: boolean) => ({
    visual: id === 'visual-equations' ? on : helpers.switched('visual-equations'),
    samples: id === 'equation-samples' ? on : helpers.switched('equation-samples'),
  });
  function left(i: number, pic: number, e: FocusEvent) {
    if ((e.currentTarget as Element).contains(e.relatedTarget as Node)) return;
    clearTimeout(timers[`${i}${pic}`]);
    timers[`${i}${pic}`] = setTimeout(() => (texts[i][pic] = START[HELP[i].id]), 2500);
  }
  function pick(e: MouseEvent, id: Helper, on: boolean) {
    if (!(e.target as Element).closest('.cell')) helpers.set(id, on);
  }
</script>

{#each HELP as h, i (h.id)}
  <label class="check"><input type="checkbox" checked={helpers.switched(h.id)} disabled={!helpers.all} onchange={(e) => helpers.set(h.id, e.currentTarget.checked)} />
    <span>{h.title}<small>{h.say}</small></span></label>
  <div class="pics">
    {#each [0, 1] as pic (pic)}
      {@const cur = helpers.switched(h.id) === !!pic}
      <!-- svelte-ignore a11y_no_static_element_interactions -->
      <div class="pic" class:cur role="group" aria-label="{h.title} {pic ? 'on' : 'off'}: try it" ondblclick={(e) => pick(e, h.id, !!pic)}
        onfocusin={() => clearTimeout(timers[`${i}${pic}`])} onfocusout={(e) => left(i, pic, e)}>
        <span class="tag">{pic ? 'On' : 'Off'}{cur ? ' · in use' : ''}</span>
        <div class="cell"><TextField bind:value={texts[i][pic]} label="{h.title}, {pic ? 'on' : 'off'}: a sample cell" placeholder="Type here"
          oninput={() => {}} equations={kit(h.id, !!pic)} own={texts[i][pic] === START[h.id]} /></div>
        <span class="say help">{h.pics[pic]}</span>
      </div>
    {/each}
  </div>
{/each}

<style>
  .check { display: flex; gap: 10px; align-items: flex-start; margin: 22px 0 10px; font-size: var(--text-l); line-height: 1.4; cursor: pointer; }
  .check input { width: 18px; height: 18px; margin: 1px 0 0; flex: none; accent-color: var(--accent); }
  .check small { display: block; font-size: var(--text-m); color: var(--muted); }
  .check:has(input:disabled) { opacity: 0.5; cursor: default; }
  .pics { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 10px; margin-left: 28px; }
  .pic { display: flex; flex-direction: column; align-items: stretch; gap: 8px; min-height: 124px; box-sizing: border-box; padding: 10px;
    border: 1.5px solid var(--line); border-radius: var(--radius-xl); background: color-mix(in srgb, var(--line) 35%, var(--ground)); font-size: var(--text-m); }
  .pic.cur { border-color: var(--accent); }
  .tag { font-size: var(--text-xs); font-weight: 600; color: var(--muted); user-select: none; }
  .cur .tag { color: var(--accent); }
  .cell { padding: 6px 9px; border-radius: var(--radius-m); background: var(--ground); border: 1px solid var(--line); font-size: var(--text-l); }
  /* The strip under the cell takes room in the picture rather than floating out of it. */
  .cell :global(.pop.under), .cell :global(.pop.over) { position: static; margin-top: 8px; }
  .cell :global(.strip) { box-shadow: none; }
  .cell :global(math-field) { min-width: 0; }
  .cell :global(.menu) { position: static; width: auto; margin-top: 6px; box-shadow: none; }
  .say { margin-top: auto; font-size: var(--text-s); color: var(--muted); user-select: none; }
  @media (max-width: 640px) { .pics { grid-template-columns: 1fr; margin-left: 0; } }
</style>
