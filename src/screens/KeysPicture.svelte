<script lang="ts">
  // The working picture of the `row-keys` helper in Settings › Help and helpers (HP-2, mock-up
  // https://claude.ai/artifact/LfgNAAZNgrdxLf43ZBxMox): three made-up rows to type in, where the row keys really add,
  // move, go to and delete a row, with the grey line of keys under the row that has the cursor (`on`) or without.
  // Nothing here touches a script. See HelperSettings.md.
  import { tick } from 'svelte';
  import { shortcuts, type Action } from '../lib/shortcuts.svelte';
  import RowKeys from './RowKeys.svelte';

  let { on }: { on: boolean } = $props();
  const START = ['The river starts in the hills.', 'It runs past the old mill.', 'Then it reaches the sea.'];
  let rows = $state(START.map((text, id) => ({ id, text })));
  let next = START.length;
  let said = $state('');
  let list: HTMLElement;
  const KEYS: Action[] = ['addBelow', 'moveUp', 'moveDown', 'rowUp', 'rowDown', 'deleteRow'];

  async function key(e: KeyboardEvent, i: number) {
    const action = shortcuts.match(e, KEYS);
    if (!action) return;
    e.preventDefault();
    e.stopPropagation();
    let to = i;
    if (action === 'addBelow') (rows.splice(i + 1, 0, { id: next++, text: '' }), (to = i + 1), (said = 'A new row, under this one.'));
    else if (action === 'deleteRow') {
      if (rows.length === 1) return void (said = 'The last row stays, so there is something to try.');
      rows.splice(i, 1);
      to = Math.min(i, rows.length - 1);
      said = 'Row deleted.';
    } else {
      to = i + (action === 'moveUp' || action === 'rowUp' ? -1 : 1);
      if (to < 0 || to >= rows.length) return void (said = `It is already at the ${to < 0 ? 'top' : 'bottom'}.`);
      if (action === 'moveUp' || action === 'moveDown') ([rows[i], rows[to]] = [rows[to], rows[i]]), (said = `Row moved ${to < i ? 'up' : 'down'}.`);
      else said = `Cursor in row ${to + 1}.`;
    }
    await tick();
    list.querySelectorAll('textarea')[to]?.focus();
  }
</script>

<div class="rows" class:on bind:this={list}>
  {#each rows as row, i (row.id)}
    <!-- A made-up row is the app's own words until it is typed in: covered from then on (Feedback's Cover). -->
    <div class="line"><span class="n">{i + 1}</span><textarea rows="1" aria-label="Row {i + 1}, {on ? 'keys shown' : 'no keys shown'}" bind:value={row.text}
        data-hide={START.includes(row.text) ? undefined : ''} onkeydown={(e) => key(e, i)}></textarea><div class="keys"><RowKeys /></div></div>
  {/each}
</div>
<span class="say help" aria-live="polite">{said || (on ? 'Click into a row: its keys show under it. Then try them.' : 'Click into a row and try the row keys. They work, with nothing to tell you.')}</span>

<style>
  .rows { align-self: stretch; min-width: 0; overflow: hidden; border: 1px solid var(--line); border-radius: var(--radius-l); background: var(--ground); }
  .line { display: grid; grid-template-columns: 22px minmax(0, 1fr); padding: 6px 8px 22px 4px; }
  .line + .line { border-top: 1px solid var(--line); }
  .n { padding-top: 3px; font-size: var(--text-s); color: var(--muted); text-align: right; padding-right: 6px; }
  textarea { min-height: 0; padding: 2px 4px; border: 0; border-radius: var(--radius-s); background: none; color: var(--ink); font: inherit; resize: none; field-sizing: content; user-select: text; }
  textarea:focus-visible { outline: 2px solid var(--accent); }
  /* As in Write: no height of its own, in the row's bottom space, only under the row with the cursor, and only in the On picture. */
  .keys { grid-column: 2; height: 0; }
  .keys :global(.row-keys) { gap: 3px 9px; }
  .on .line:has(textarea:focus) :global(.row-keys) { display: flex !important; transform: translateY(3px); }
  .rows:not(.on) :global(.row-keys) { display: none !important; }
  .say { margin-top: auto; font-size: var(--text-s); color: var(--muted); }
</style>
