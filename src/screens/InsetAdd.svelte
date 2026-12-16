<script lang="ts">
  import FileUp from '@lucide/svelte/icons/upload';
  import FolderOpen from '@lucide/svelte/icons/folder-open';
  import IcPlus from '@lucide/svelte/icons/plus';
  import AddMenu from './AddMenu.svelte';

  // AS-22, AS-26: Add for the clips on top, at the playhead: Choose a file… or Reuse a file… (Kiva 2026-12-14). Shown
  // on the slim Inset line under the voice-over and in the open stack's corner (InsetStack.svelte); `what` tells them apart.
  // `busy`: true while its menu is open or the file picker it opened is up, so a place that shows it only for a while
  // (the open stack) stays open meanwhile: the menu is drawn on <body>, outside it, so leaving the place to reach the
  // menu doesn't mean the person is done.
  let { what, onAdd, onReuse, busy = $bindable(false) }: { what: string; onAdd: (file: File) => void; onReuse: () => void; busy?: boolean } = $props();

  let chooser = $state<HTMLInputElement>();
  let menu = $state(false), choosing = $state(false);
  $effect(() => { busy = menu || choosing; });
  function choose() {
    choosing = true;
    chooser?.click();
  }
  function chosen() {
    choosing = false;
    const file = chooser?.files?.[0];
    if (chooser) chooser.value = '';
    if (file) onAdd(file);
  }
</script>

<AddMenu small bind:open={menu} label="Add" icon={IcPlus} {what} head="Put a clip on top of the picture, at the playhead" ways={[
  { name: 'Choose a file…', icon: FileUp, run: choose },
  { name: 'Reuse a file…', icon: FolderOpen, run: onReuse },
]} />
<input type="file" accept="image/*,.mp4,.webm,.mov,.m4v" hidden bind:this={chooser} onchange={chosen} oncancel={() => (choosing = false)} />
