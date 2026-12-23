<script lang="ts">
  import { onDestroy } from 'svelte';
  import { assetFile } from '../lib/folder';
  import { near } from '../lib/near';
  import { openFile } from '../lib/openfile';
  import { makePreview, revokePreview, type Preview as Made } from '../lib/preview';
  import type { ShownFile } from '../lib/shown';
  import { inSlot } from '../lib/clipedit';
  import { thumbKey } from '../lib/thumbs';
  import Preview from './Preview.svelte';

  // Read-only previews of a row's files, as Write shows them (120 px, AP-19), for Review's Images & files column and
  // History's changes (Kiva's picks, 2026-12-10). Only files in the folder with a preview show; the names stay as
  // text beside it (Review's cell can still be quoted). gone: files taken out, drawn grey.
  // Review (2026-12-14) lays each name over its own picture: `anchor` names a picture's box for CSS anchor positioning,
  // `pictured` is the files shown as a picture (with whether it is a video), `onPoint` the one under the mouse.
  let { dir, files, gone = false, anchor, pictured = $bindable([]), onPoint, fitTo = () => null }: {
    dir: FileSystemDirectoryHandle;
    files: ShownFile[];
    gone?: boolean;
    anchor?: (path: string) => string;
    pictured?: { path: string; video: boolean }[];
    onPoint?: (path: string | null) => void;
    fitTo?: (path: string) => { seconds: number } | null; // a clip's turn in its row, for one fitted to it (AS-20)
  } = $props();

  // A path listed twice previews once (KP-90): pictures are keyed by path here.
  const refs = $derived(files.filter((f, i) => f.ref.kind === 'path' && files.findIndex((g) => g.ref.kind === 'path' && g.ref.target === f.ref.target) === i));
  let shown = $state(false);
  let previews = $state<Record<string, Made | null>>({});
  // Kept by path while their line is here, so a new line makes only its own (as FilesCell's `made`).
  const made = new Map<string, Made | null>();
  let stopped = false;
  $effect(() => {
    const paths = refs.map((f) => f.ref.target);
    if (!shown) return;
    for (const [path, preview] of made) if (!paths.includes(path)) (revokePreview(preview), made.delete(path));
    void fill(paths);
  });
  async function fill(paths: string[]) {
    for (const path of paths) {
      if (stopped) return; // left (the script closed): no new shared pictures after forgetMade
      if (made.has(path)) continue;
      made.set(path, null);
      const file = await assetFile(dir, path);
      const preview = file ? await makePreview(file, path, thumbKey(dir.name, path)) : null;
      if (stopped || made.get(path) !== null || !paths.includes(path)) revokePreview(preview);
      else (made.set(path, preview), (previews = { ...previews, [path]: preview }));
    }
  }
  onDestroy(() => {
    stopped = true;
    made.forEach(revokePreview);
    made.clear();
  });

  $effect(() => {
    pictured = refs.flatMap(({ ref }) => {
      const preview = previews[ref.target];
      return preview && preview.kind !== 'audio' ? [{ path: ref.target, video: preview.kind === 'video' }] : [];
    });
  });

  const some = $derived(refs.some(({ ref }) => previews[ref.target] && previews[ref.target]!.kind !== 'audio'));

  async function open(path: string, name: string) {
    const file = await assetFile(dir, path);
    if (file) openFile(file, name);
  }
</script>

<!-- A sound keeps its name only: its slim player would sit apart from the name it belongs to. -->
<div class="previews" class:gone class:some use:near={() => (shown = true)}>
  {#each refs as { ref, edit } (ref.target)}
    {@const preview = previews[ref.target]}
    {#if preview && preview.kind !== 'audio'}
      <!-- svelte-ignore a11y_no_static_element_interactions -->
      <div class="tile" class:named={!!anchor} style:anchor-name={anchor?.(ref.target)} onpointerenter={() => onPoint?.(ref.target)} onpointerleave={() => onPoint?.(null)}>
        <Preview {preview} name={ref.label} edit={preview.kind === 'video' ? inSlot(edit, fitTo(ref.target)?.seconds) : null} onOpen={() => open(ref.target, ref.label)}
          onFail={() => (previews = { ...previews, [ref.target]: null })} />
      </div>
    {/if}
  {/each}
</div>

<style>
  .previews { display: flex; flex-wrap: wrap; gap: 6px; }
  .tile { display: flex; max-width: 100%; }
  /* With its name over it (Review), wide and tall enough for the name, as in Write: a tiny picture sits in the middle. */
  .named { align-items: center; justify-content: center; min-width: 120px; min-height: 48px; }
  .some { margin-bottom: 8px; }
  .gone { opacity: 0.45; filter: grayscale(1); }
</style>
