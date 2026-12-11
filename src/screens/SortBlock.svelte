<script lang="ts">
  // One thing in a list that can be carried to another place in it (AR-7c, Lift.md): it draws nothing itself, and
  // hands `place` to whichever element is the thing, so a row and the empty box of a far row are the same thing.
  import type { Snippet } from 'svelte';
  import { createSortable } from '@dnd-kit/svelte/sortable';
  import { pointerIntersection } from '@dnd-kit/collision';

  let { id, index, off = false, children }: { id: string; index: number; off?: boolean; children: Snippet<[(node: HTMLElement) => () => void, boolean]> } = $props();

  // Read through getters: the library follows them as the list changes.
  const sort = createSortable({
    get id() { return id; },
    get index() { return index; },
    get disabled() { return off; },
    type: 'row',
    accept: ['row', 'file'],
    // Where the pointer is, never where the carried thing's box reaches: a big picture held above the rows is out of them.
    collisionDetector: pointerIntersection,
  });
</script>

{@render children(sort.attach, sort.isDragSource)}
