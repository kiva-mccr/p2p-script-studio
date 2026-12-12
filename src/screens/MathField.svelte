<script lang="ts" module>
  // MathLive (MIT), loaded only the first time a field is shown: the "Type equations visually" helper is on and the
  // caret is in an equation (EQ-1). Its fonts are KaTeX's, already on the page; no sounds.
  let loading: Promise<unknown> | null = null;
  function loadMathLive() {
    loading ??= (async () => {
      const [{ MathfieldElement }] = await Promise.all([import('mathlive'), import('katex/dist/katex.min.css')]);
      MathfieldElement.fontsDirectory = null;
      MathfieldElement.soundsDirectory = null;
      return customElements.whenDefined('math-field');
    })();
    loading.catch(() => (loading = null)); // tried again next time
    return loading;
  }
</script>

<script lang="ts">
  import Notice from './Notice.svelte';
  import type { MathfieldElement } from 'mathlive';

  // One equation as MathLive's field, with its symbol keyboard: `tex` in, `oninput` with the new LaTeX out.
  let { tex, label, oninput, onleave, focus = false }: {
    tex: string; label: string; oninput: (tex: string) => void;
    onleave: () => void; // Esc or Enter: back to the words after the equation
    focus?: boolean; // take the focus once ready
  } = $props();

  let field = $state<MathfieldElement>();
  let ready = $state(false);
  let failed = $state(false);
  loadMathLive().then(() => (ready = true), () => (failed = true));

  // The value is set only once the element is defined (before that it is a plain element and keeps nothing), and
  // never while it is typed in: it is what was typed.
  $effect(() => {
    if (!ready || !field) return;
    if (field.value !== tex && document.activeElement !== field) field.value = tex;
  });
  $effect(() => {
    if (ready && field && focus) field.focus();
  });

  function keydown(e: KeyboardEvent) {
    if (e.key !== 'Escape' && e.key !== 'Enter') return;
    e.preventDefault();
    e.stopPropagation();
    onleave();
  }

  // The colour buttons: the selection in the field (or all of it) takes the colour, as \textcolor.
  export function paint(hex: string) {
    if (!field) return;
    if (field.selectionIsCollapsed) field.executeCommand('selectAll');
    field.applyStyle({ color: hex }, { operation: 'toggle' });
    oninput(field.value);
  }
</script>

{#if ready}
  <!-- svelte-ignore a11y_interactive_supports_focus (MathLive makes it focusable itself) -->
  <math-field bind:this={field} role="textbox" aria-label={label} data-hide oninput={() => field && oninput(field.value)} onkeydown={keydown}></math-field>
{:else if failed}
  <Notice small>The equation editor didn't load. Reload the page, or type the code here in the box above.</Notice>
{:else}
  <span class="wait">Loading the equation editor…</span>
{/if}

<style>
  math-field { display: block; min-width: 220px; padding: 4px 6px; font-size: var(--text-5xl); border: 1px solid var(--line-strong); border-radius: var(--radius-m); background: var(--ground); }
  math-field:focus-within { border-color: var(--accent); outline: none; }
  .wait { font-size: var(--text-m); color: var(--muted); }
</style>
