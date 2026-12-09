<script lang="ts">
  import type { Offer } from '../lib/undo.svelte';
  import BroomIcon from './BroomIcon.svelte';

  // What an Undo offer says, and its button (UX-1, lib/undo.svelte.ts). The box around it is the screen's own (the
  // script's toast, the People window), and carries `data-undo`. A name in it is covered in Feedback's picture.
  let { offer, onUndo }: { offer: Offer; onUndo: () => void } = $props();
</script>

<p>{#if offer.icon === 'broom'}<BroomIcon />{' '}{/if}{#if offer.name}<span data-hide>{offer.name}</span>{/if}{offer.what}</p>
<button class="outline" onclick={onUndo}>{offer.label ?? 'Undo'}</button>
