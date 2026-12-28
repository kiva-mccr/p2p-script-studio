<script lang="ts">
  // The bookmark in a card's corner (WL-1, Kiva's pick): a plain one saves the card as a lesson, one with a + is saved
  // and opens it (Write). On comments and on an assistant's notes (WL-5). See LessonMark.md.
  import IcBookmark from '@lucide/svelte/icons/bookmark';
  import Icon from './Icon.svelte';
  import { asking, askLesson, type LessonKit } from '../lib/lessons.svelte';

  let { kit, id }: { kit: LessonKit; id: string } = $props();
  const label = $derived(kit.saved ? (kit.open ? 'Saved as a lesson: open it' : 'Saved as a lesson in the wiki') : 'Save as a lesson');
  function press(e: MouseEvent) {
    e.stopPropagation(); // never a click on the card
    if (!kit.saved) askLesson(kit, id);
    else kit.open?.();
  }
</script>

<button class="bookmark" class:saved={!!kit.saved} aria-label={label} title={label} aria-expanded={kit.saved ? undefined : !!asking.kit && asking.id === id}
  aria-disabled={!!kit.saved && !kit.open} onclick={press}>
  <Icon of={IcBookmark} size={16} on={!!kit.saved} />
</button>

<style>
  .bookmark { display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; margin: -6px 0; padding: 0;
    border: 0; border-radius: var(--radius-m); background: none; color: var(--muted); cursor: pointer; }
  .bookmark:hover { background: color-mix(in srgb, var(--muted) 12%, transparent); color: var(--ink); }
  .bookmark.saved { color: var(--accent); }
  .bookmark[aria-disabled='true'] { cursor: default; }
  .bookmark[aria-disabled='true']:hover { background: none; }
</style>
