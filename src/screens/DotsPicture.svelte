<script lang="ts">
  // The working picture of the `dots` helper in Settings › Helpers (HP-1, mock-up
  // https://claude.ai/artifact/MhkcGstbeqCUbZvrvqb5Hq): a made-up row, file, timeline block and comment, each with a
  // real right-click menu, and the ⋯ on them (`on`) or not. Nothing here touches a script. See HelperSettings.md.
  import { acts } from '../lib/acts';

  let { on }: { on: boolean } = $props();
  let said = $state('');
  const START = $derived(on ? 'Rest the pointer on a thing: a ⋯ shows in its corner. Click it, or right-click.' : 'Nothing shows. Right-click a thing: the menu is still there.');
  const list = (what: string, names: string[]) => acts(() => names.map((name) => ({ name, run: () => (said = `“${name}” picked on ${what}. Nothing changes here.`) })));
</script>

<!-- `data-dots` tells the app's one menu (ActMenu) which way this picture is, whatever the switch says. -->
<div class="things" data-dots={on ? 'on' : 'off'}>
  <div class="thing row" {@attach list('the row', ['Play from here', 'Move up', 'Move down'])}><span class="num">2</span>It needs three simple ingredients.
    <span class="thing file" {@attach list('the file', ['Open', 'Rename', 'Remove'])}><span class="shot" aria-hidden="true"></span>leaf.jpg</span></div>
  <div class="track"><span class="blk"></span><span class="thing blk now" {@attach list('the timeline block', ['Play from here', 'Show row 2'])}>Row 2</span><span class="blk"></span></div>
  <div class="thing card" {@attach list('the comment', ['Reply', 'Resolve'])}><strong>A reviewer</strong> · row 2<br />Is “simple” the right word?</div>
</div>
<span class="say help" aria-live="polite">{said || START}</span>

<style>
  .things { display: flex; flex-direction: column; gap: 8px; align-self: stretch; }
  .row, .card { padding: 8px 34px 8px 8px; border: 1px solid var(--line); border-radius: var(--radius-l); background: var(--ground); line-height: 1.4; }
  .num { margin-right: 8px; font-size: var(--text-s); color: var(--muted); }
  .file { display: inline-flex; align-items: center; gap: 6px; margin-top: 6px; padding: 3px 34px 3px 4px; border: 1px solid var(--line); border-radius: var(--radius-m-plus); background: color-mix(in srgb, var(--line) 35%, var(--ground)); }
  .shot { width: 28px; height: 20px; border-radius: var(--radius-xs); background: linear-gradient(135deg, color-mix(in srgb, var(--accent) 55%, var(--ground)), var(--accent) 60%, var(--accent-dark)); }
  .track { display: flex; gap: 3px; }
  .blk { flex: 1; min-height: 30px; box-sizing: border-box; padding: 6px 8px; border-radius: var(--radius-s-plus); background: color-mix(in srgb, var(--accent) 22%, var(--ground)); font-size: var(--text-s); }
  .blk.now { flex: 2; background: color-mix(in srgb, var(--accent) 40%, var(--ground)); }
  .say { margin-top: auto; font-size: var(--text-s); color: var(--muted); }
</style>
