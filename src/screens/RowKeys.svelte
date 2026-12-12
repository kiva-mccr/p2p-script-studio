<script lang="ts" module>
  import { tourStep } from '../lib/tour';

  // This part's own cards in the guided tour (TR-1, lib/tour.md): the tour is made of what the screens declare.
  tourStep('helpers', 30, { helper: 'row-keys', sign: '[data-row] .row-keys', title: 'Keys for the row you are in', text: 'A grey line under the row with the cursor lists its keys: add a row, move it, go row to row, delete.' });
</script>

<script lang="ts">
  // The keys under the row being typed in (HP-2, the `row-keys` helper; mock-up
  // https://claude.ai/artifact/LfgNAAZNgrdxLf43ZBxMox): one grey line of the four that do most of the work on a row,
  // read from the shortcuts so a changed key shows changed. Shown by its row (`.row-keys` in app.css), never by itself.
  import { shortcuts, show } from '../lib/shortcuts.svelte';
</script>

<!-- Not read out: the keys are listed in Settings › Keyboard shortcuts, and a line that follows the cursor would be said at every row. -->
<p class="row-keys" aria-hidden="true">
  <span><kbd>{show(shortcuts.key('addBelow'))}</kbd> new row</span>
  <span><kbd>{shortcuts.both('moveUp', 'moveDown')}</kbd> move</span>
  <span><kbd>{shortcuts.both('rowUp', 'rowDown')}</kbd> row to row</span>
  <span><kbd>{show(shortcuts.key('deleteRow')).replace('Backspace', '⌫')}</kbd> delete</span>
</p>
