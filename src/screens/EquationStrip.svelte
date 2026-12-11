<script lang="ts">
  import { COLOURS, SAMPLES, drawTex, loadKatex } from '../lib/equations';
  import { outside } from '../lib/outside';
  import MathField from './MathField.svelte';

  // Under a Write cell while it is typed in (EQ-1, mock-up https://claude.ai/artifact/Uh9UfwNrtLYA17e6Nes6C1). The
  // caret in an equation: MathLive's field to edit it ("Type equations visually" on), or a live preview of its code
  // (off); either way, colours for a term. Elsewhere: ∑ Equation, which offers samples ("Start equations from a
  // sample" on) or puts in an empty one (off).
  let { tex, visual, samples, focusField, onTex, onInsert, onColour, onLeave }: {
    tex: string | null; // the code of the equation the caret is in, or null
    visual: boolean; samples: boolean;
    focusField: boolean; // the MathLive field takes the focus once ready (a click on an equation, a new one)
    onTex: (tex: string) => void; // the field changed the equation
    onInsert: (tex: string) => void; // a new equation where the caret is ('' for an empty one)
    onColour: (hex: string) => void; // code mode: the selected part of the equation (or all of it) takes the colour
    onLeave: () => void; // back to the words after the equation
  } = $props();

  let menu = $state(false);
  let field = $state<MathField>();

  function preview(node: HTMLElement, code: string) {
    const draw = (c: string) => loadKatex().then((katex) => drawTex(katex, c, node)).catch(() => {});
    draw(code);
    return { update: draw };
  }

  function add() {
    if (samples) menu = !menu;
    else onInsert('');
  }
  function paint(hex: string) {
    if (visual) field?.paint(hex);
    else onColour(hex);
  }
  const keep = (e: MouseEvent) => e.preventDefault(); // the text box keeps the focus and its selection
</script>

<div class="strip" class:bare={tex === null} role="group" aria-label="Equation">
  {#if tex !== null}
    {#if visual}
      <MathField bind:this={field} {tex} label="Equation" oninput={onTex} onleave={onLeave} focus={focusField} />
    {:else}
      <div class="peek"><small class="help">The equation you are in</small><div class="math" data-hide use:preview={tex}></div></div>
    {/if}
    <div class="colours" role="group" aria-label="Colour a term">
      <small class="help">Colour {visual ? 'the selected part' : 'the selected code'}</small>
      {#each COLOURS as c (c.hex)}
        <button class="dot" style:background={c.hex} aria-label="Colour: {c.name}" title="{c.name} (again to take it off)" onmousedown={keep}
          onclick={() => paint(c.hex)}></button>
      {/each}
    </div>
  {:else}
    <span class="add" {@attach outside(() => (menu = false))}>
      <button class="btn" aria-haspopup={samples ? 'menu' : undefined} aria-expanded={samples ? menu : undefined} onmousedown={keep} onclick={add}>∑ Equation</button>
      {#if menu}
        <span class="menu" role="menu">
          {#each SAMPLES as s (s.name)}
            <button role="menuitem" onmousedown={keep} onclick={() => ((menu = false), onInsert(s.tex))}
              onkeydown={(e) => e.key === 'Escape' && (e.stopPropagation(), (menu = false))}>
              <span class="m" aria-hidden="true" use:preview={s.tex}></span>{s.name}</button>
          {/each}
        </span>
      {/if}
    </span>
  {/if}
</div>

<style>
  .strip { display: flex; flex-direction: column; align-items: flex-start; gap: 6px; padding: 8px 10px; border: 1px solid var(--line-strong);
    border-radius: var(--radius-xl); background: var(--ground); box-shadow: var(--pop-shadow); font-size: var(--text-l); line-height: 1.4; white-space: normal; }
  .bare { padding: 0; border: 0; background: none; box-shadow: none; }
  .bare .btn { min-height: 26px; padding: 0 8px; background: var(--ground); color: var(--muted); font-size: var(--text-s); }
  .peek { display: flex; flex-direction: column; gap: 2px; font-size: var(--text-4xl); max-width: 100%; overflow-x: auto; }
  small { font-size: var(--text-s); color: var(--muted); }
  .peek :global(.math.bad)::after { content: ' (' attr(data-why) ')'; display: inline-block; text-decoration: none; color: var(--danger); font-size: var(--text-m); }
  .colours { display: flex; align-items: center; gap: 6px; }
  .dot { width: 22px; height: 22px; padding: 0; border: 2px solid var(--ground); border-radius: var(--round); box-shadow: 0 0 0 1px var(--line-strong); }
  .dot:hover { box-shadow: 0 0 0 2px var(--ink); }
  .add { position: relative; }
  .btn { min-height: 32px; padding: 0 10px; border: 1px solid var(--line); border-radius: var(--radius-l); background: none; color: var(--ink); font-size: var(--text-m); }
  .btn:hover { color: var(--accent); }
  .menu { position: absolute; top: 38px; left: 0; z-index: 5; display: grid; grid-template-columns: 1fr 1fr; gap: 2px; width: 300px; padding: 6px;
    border: 1px solid var(--line-strong); border-radius: var(--radius-xl); background: var(--ground); box-shadow: var(--pop-shadow); }
  .menu button { display: flex; flex-direction: column; align-items: flex-start; gap: 2px; min-height: 44px; padding: 6px 8px; border: 0; border-radius: var(--radius-m);
    background: none; color: var(--ink); font-size: var(--text-m); text-align: left; }
  .menu button:hover, .menu button:focus-visible { background: color-mix(in srgb, var(--accent) 10%, transparent); }
  .m { font-size: var(--text-xl); }
</style>
