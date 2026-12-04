<script lang="ts">
  import { STYLES, type CiteSettings } from '../lib/cite';
  import { cites, saveSettings } from '../lib/sources.svelte';

  // Settings › Citations (AP-8, board 3): the mark in the text and the Sources list's style, for the whole team (kept
  // in the wiki, wiki/citations.json), so every script matches. Numbers and APA 7 unless the team changes them.
  let { root }: { root: FileSystemDirectoryHandle } = $props();
  let problem = $state('');

  async function set(change: Partial<CiteSettings>) {
    problem = '';
    try {
      await saveSettings(root, { ...cites.settings, ...change });
    } catch (err) {
      problem = `Couldn't save: ${(err as Error).message}`;
    }
  }
</script>

<h3 class="next">Citations</h3>
<fieldset>
  <legend>The mark in the text</legend>
  <label class="check"><input type="radio" name="cite-mark" checked={cites.settings.mark === 'number'} onchange={() => set({ mark: 'number' })} />
    <span>Numbers <span class="eg">[1]</span></span></label>
  <label class="check"><input type="radio" name="cite-mark" checked={cites.settings.mark === 'author-year'} onchange={() => set({ mark: 'author-year' })} />
    <span>Author and year <span class="eg">[Lima, 2023]</span></span></label>
</fieldset>
<label for="cite-style">How the Sources list is written</label>
<select id="cite-style" value={cites.settings.style} onchange={(e) => set({ style: e.currentTarget.value as CiteSettings['style'] })}>
  {#each STYLES as s (s.style)}<option value={s.style}>{s.name}</option>{/each}
</select>
<p class="hint help">For the whole team, kept in the wiki. Changing either rewrites nothing in the scripts.</p>
{#if problem}<p class="hint problem" role="alert">{problem}</p>{/if}

<style>
  h3 { margin: 24px 0 12px; font-size: 13px; font-weight: 600; color: var(--muted); }
  fieldset { margin: 0 0 12px; padding: 0; border: 0; }
  legend { margin-bottom: 8px; font-size: 14px; font-weight: 500; }
  label { display: block; margin-bottom: 6px; font-size: 14px; font-weight: 500; }
  .check { display: flex; gap: 10px; align-items: center; margin: 0 0 8px; font-weight: 400; cursor: pointer; }
  .check input { width: 18px; height: 18px; margin: 0; accent-color: var(--accent); }
  .eg { color: var(--accent); font-size: 13px; }
  select { width: 100%; min-height: 44px; padding: 0 10px; border: 1px solid #d0d0d0; border-radius: 8px; background: #fff; font: inherit; font-size: 14px; }
  .hint { margin: 8px 0 0; font-size: 13px; line-height: 1.5; color: var(--muted); }
  .problem { color: var(--danger); }
</style>
