<script lang="ts">
  import { opens } from '../lib/opening.svelte';
  import type { LessonKit } from '../lib/lessons.svelte';
  import Spin from './Spin.svelte';
  import Window from './Window.svelte';

  // "Save as a lesson" (WL-1, the mock-up agreed by Kiva 2026-12-11): the lesson in one line, needed before Save, and
  // what else is saved with it. The page itself is lib/lessons.ts.
  let { kit, onClose }: { kit: LessonKit; onClose: () => void } = $props();
  opens('window: Save as a lesson');

  let lesson = $state('');
  let busy = $state(false);
  let failed = $state(false);

  async function save(e: SubmitEvent) {
    e.preventDefault();
    if (!lesson.trim() || busy) return;
    busy = true;
    failed = !(await kit.save(lesson.trim()));
    busy = false;
    if (!failed) onClose();
  }
</script>

<Window labelledby="lesson-title" width={480} canClose={!busy} {onClose} data-lesson-save>
  {#snippet top()}<h2 id="lesson-title">Save as a lesson</h2>{/snippet}
  <form class="body" onsubmit={save}>
    <label for="lesson-line">The lesson, in one line</label>
    <!-- svelte-ignore a11y_autofocus -->
    <input id="lesson-line" bind:value={lesson} maxlength="200" autocomplete="off" autofocus oninput={() => (failed = false)} />
    <div class="carries">
      Saved with it, as a page in the wiki's Lessons:
      <ul>{#each kit.carries as [before, who, after], i (i)}<li>{before}{#if who}<span data-hide>{who}</span>{/if}{after}</li>{/each}</ul>
    </div>
    {#if failed}<p class="failed" role="alert">The lesson couldn't be saved. Check the folder is still open, then try again.</p>{/if}
    <div class="actions">
      <button type="button" class="link" onclick={onClose} disabled={busy}>Cancel</button>
      <button type="submit" class="primary" disabled={!lesson.trim() || busy} class:busy>{#if busy}<Spin />Saving…{:else}Save{/if}</button>
    </div>
  </form>
</Window>

<style>
  .body { display: flex; flex-direction: column; gap: 8px; padding: 16px 20px 20px; }
  label { font-size: var(--text-m); color: var(--muted); }
  input { font: inherit; font-size: var(--text-xl); padding: 9px 11px; border: 1px solid var(--line-strong); border-radius: var(--radius-l); }
  .carries { margin-top: 4px; padding: 8px 12px; border-radius: var(--radius-l); background: color-mix(in srgb, var(--line) 50%, transparent); font-size: var(--text-m); color: var(--muted); }
  ul { margin: 4px 0 0; padding-left: 18px; }
  .failed { margin: 0; font-size: var(--text-m); color: var(--danger); }
  .actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 4px; }
</style>
