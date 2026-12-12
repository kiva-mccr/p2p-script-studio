<script lang="ts">
  // One thing in a list that can be carried to another place in it (AR-7c, Lift.md): it draws nothing itself, and
  // hands `place` to whichever element is the thing, so a row and the empty box of a far row are the same thing.
  // The library's own Sortable, made once it is fetched (AR-7e), the way its Svelte adapter made it.
  import { untrack, type Snippet } from 'svelte';
  import type { Sortable } from '@dnd-kit/dom/sortable';
  import { handsOf } from '../lib/lift.svelte';

  let { id, index, off = false, children }: { id: string; index: number; off?: boolean; children: Snippet<[(node: HTMLElement) => () => void, boolean]> } = $props();

  const hands = handsOf()!;
  let sort = $state.raw<Sortable | null>(null);
  let carried = $state(false);
  $effect(() => {
    const now = hands.now;
    if (!now) return;
    const { lib, manager } = now;
    const made = untrack(() => new lib.Sortable({
      id, index, disabled: off,
      type: 'row',
      accept: ['row', 'file'],
      // Where the pointer is, never where the carried thing's box reaches: a big picture held above the rows is out of them.
      collisionDetector: lib.pointerIntersection,
      // The library's own reordering moves elements under Svelte's list, which breaks it: the rows make room by
      // Write's onOver instead (as the adapter does).
      plugins: (all) => all.filter((p) => p !== lib.OptimisticSortingPlugin),
      transition: lib.resolveSortableTransition(undefined),
      register: false,
    }, manager));
    const unregister = made.register();
    const watching = lib.effect(() => void (carried = made.isDragSource));
    sort = made;
    return () => {
      watching();
      unregister?.();
      sort = null;
      carried = false;
    };
  });
  $effect(() => {
    if (!sort) return;
    sort.id = id;
    sort.disabled = off;
  });
  $effect.pre(() => {
    if (sort) sort.index = index;
  });
  // A thing whose place changed while nothing is carried is measured again.
  $effect(() => {
    void index;
    if (sort?.manager?.dragOperation.status.idle && sort.transition?.idle) sort.refreshShape();
  });

  // Not let go while it is carried and still on the page: the list may move it meanwhile.
  function place(node: HTMLElement) {
    const now = sort;
    if (!now) return () => {};
    now.element = node;
    return () => {
      if (now.element?.isConnected && !now.manager?.dragOperation.status.idle) return;
      now.element = undefined;
    };
  }
</script>

{@render children(place, carried)}
