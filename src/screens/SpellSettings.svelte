<script lang="ts">
  // Settings › This computer › Spelling (SP-1): which English our spell check reads (lib/spell.svelte.md). British
  // unless set: the app's own words are British ("colour").
  import { DIALECTS, SPELLING } from '../lib/spell';
  import { keep, recall } from '../lib/remember';

  let dialect = $state(recall(SPELLING) || 'british');
</script>

<h4>Spelling</h4>
<label for="spelling">The spell check reads</label>
<select id="spelling" value={dialect} onchange={(e) => keep(SPELLING, (dialect = e.currentTarget.value))}>
  {#each DIALECTS as [id, name] (id)}<option value={id}>{name} English</option>{/each}
</select>
<p class="help">Words are checked on this computer, never sent anywhere. A click on an underlined word offers fixes.</p>

<style>
  label { display: block; margin-bottom: 6px; font-size: var(--text-l); font-weight: 500; }
  select { width: 100%; min-height: 44px; padding: 0 10px; border: 1px solid var(--line-strong); border-radius: var(--radius-l); background: var(--white); font: inherit; font-size: var(--text-l); }
  .help { margin: 6px 0 0; font-size: var(--text-m); color: var(--muted); }
</style>
