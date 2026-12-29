<script lang="ts">
  // Why a past lesson or an assistant's note applies, or doesn't (WL-7, Kiva's pick 2026-12-29: one line you can
  // skip), on its card under Past lessons. See LessonWhy.md.
  import { focusNow } from '../lib/focusnow';

  let { applies, why = $bindable(), onDone, onUndo }: { applies: boolean; why: string; onDone: () => void; onUndo: () => void } = $props();
  const id = $props.id();
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<form onclick={(e) => e.stopPropagation()} onsubmit={(e) => (e.preventDefault(), onDone())}>
  <label for={id}>{applies ? 'Applies.' : "Doesn't apply."} Why? <span class="quiet">(optional)</span></label>
  <input {id} bind:value={why} maxlength="200" autocomplete="off" data-hide {@attach focusNow} />
  <div>
    <button type="submit" class="primary small">Save</button>
    <button type="button" class="link" onclick={onUndo}>Undo</button>
  </div>
</form>

<style>
  form { display: flex; flex-direction: column; gap: 6px; margin-top: 4px; padding-top: 10px; border-top: 1px solid var(--line); cursor: auto; }
  .quiet { font-size: var(--text-s); color: var(--muted); }
  input { font: inherit; padding: 7px 10px; border: 1px solid var(--line-strong); border-radius: var(--radius-m); background: var(--white); }
  div { display: flex; align-items: center; gap: 12px; }
</style>
