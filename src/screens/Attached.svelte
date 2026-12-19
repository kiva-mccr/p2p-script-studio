<script lang="ts">
  import Icon from './Icon.svelte';
  import IcCheck from '@lucide/svelte/icons/check';
  import IcFile from '@lucide/svelte/icons/file';
  import IcPlus from '@lucide/svelte/icons/plus';
  import Notice from './Notice.svelte';
  import { type Attachment } from '../lib/comments';
  import { clock, sizeText } from '../lib/time';
  import { frameMoment } from '../lib/framegrab';
  import { moments } from '../lib/moment.svelte';
  import IcPlay from '@lucide/svelte/icons/play';
  import { assetFile, isCopyOf } from '../lib/folder';
  import { openFile } from '../lib/openfile';
  import { makePreview, revokePreview, type Preview as Made } from '../lib/preview';
  import Preview from './Preview.svelte';

  // A comment's or reply's files on its card (RV-11, mock-up 25): a preview with the name and size under it (AP-19,
  // mock-up 41: pictures, PDF, video, sound, text), others as a chip with the size. Clicking opens one in a new tab.
  // use (Write only, RV-12): "Use in script" under each file copies it into the comment's row; row is that row's
  // number and Files lines, so a file already copied there shows "In row N" instead.
  // row (DR-2): the comment's row. A file that is a frame of the preview (named by its moment, lib/framegrab.ts) gets
  // "Show 0:12": the timeline's playhead goes to that moment of the row, wherever the row starts now.
  let { dir, files, use, row = '' }: {
    dir: FileSystemDirectoryHandle;
    files: Attachment[];
    row?: string;
    use?: { row: number; lines: string[]; add: (item: Attachment) => Promise<boolean> };
  } = $props();

  let problem = $state('');
  let previews = $state<Record<string, Made | null>>({});
  let copying = $state('');

  // A file counts as in the row when a line there has its copy's name and its size (another file of the same name
  // that was already in assets/ does not count).
  let inRow = $state<Record<string, boolean>>({});
  $effect(() => {
    if (!use) return;
    const items = files.map((f) => ({ ...f }));
    const lines = [...use.lines];
    let gone = false;
    (async () => {
      const next: Record<string, boolean> = {};
      for (const item of items)
        for (const line of lines.filter((l) => isCopyOf(l, item.name)))
          if ((await assetFile(dir, line))?.size === item.size) next[item.path] = true;
      if (!gone) inRow = next;
    })();
    return () => void (gone = true);
  });

  function momentOf(item: Attachment): { into: number; at: number } | null {
    const into = frameMoment(item.name), start = row ? moments.at?.startOf(row) : undefined;
    return into === null || start === undefined ? null : { into, at: start + into };
  }

  async function add(item: Attachment) {
    if (!use || copying) return;
    copying = item.path;
    if (await use.add(item)) inRow = { ...inRow, [item.path]: true };
    copying = '';
  }

  $effect(() => {
    const items = files.map((f) => ({ ...f }));
    let gone = false;
    const made: Made[] = [];
    (async () => {
      const next: Record<string, Made | null> = {};
      for (const item of items) {
        const file = await assetFile(dir, item.path);
        if (!file || gone) continue;
        const preview = await makePreview(file, item.name);
        if (gone) revokePreview(preview);
        else if (preview) made.push((next[item.path] = preview));
      }
      if (!gone) previews = next;
    })();
    return () => {
      gone = true;
      made.forEach(revokePreview);
    };
  });

  async function open(item: Attachment) {
    const file = await assetFile(dir, item.path);
    if (!file) return void (problem = `${item.name} isn't here yet. If it was just added, the shared folder may still be syncing.`);
    problem = '';
    openFile(file, item.name);
  }
</script>

<div class="attached">
  {#each files as item (item.path)}
    {@const preview = previews[item.path]}
    {#if preview}
      <div class="previewed">
        <Preview {preview} name={item.name} onOpen={() => open(item)} onFail={() => (previews = { ...previews, [item.path]: null })} />
        <button type="button" class="under" title="Open {item.name}" onclick={() => open(item)}><span data-hide>{item.name}</span> · {sizeText(item.size)}</button>
        {@render moment(item)}
        {@render using(item)}
      </div>
    {:else}
      <div class="previewed">
        <button type="button" class="chip" title="Open {item.name}" onclick={() => open(item)}>
          <Icon of={IcFile} size={14} />
          <span class="name" data-hide>{item.name}</span><span class="size">{sizeText(item.size)}</span>
        </button>
        {@render using(item)}
      </div>
    {/if}
  {/each}
</div>
{#if problem}<Notice>{problem}</Notice>{/if}

{#snippet moment(item: Attachment)}
  {@const m = momentOf(item)}
  {#if m}<button type="button" class="link small moment" onclick={() => moments.at?.show(row, m.into)}><Icon of={IcPlay} size={12} />Show {clock(m.at)}</button>{/if}
{/snippet}

{#snippet using(item: Attachment)}
  {#if use && inRow[item.path]}
    <span class="in-row">
      <Icon of={IcCheck} size={14} />
      In row {use.row}
    </span>
  {:else if use}
    <button type="button" class="use" aria-label="Use in script: {item.name}" disabled={copying === item.path} onclick={() => add(item)}>
      <Icon of={IcPlus} size={14} />
      Use in script
    </button>
  {/if}
{/snippet}

<style>
  .attached { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 8px; }
  button { font: inherit; cursor: pointer; }
  .previewed { display: flex; flex-direction: column; align-items: flex-start; gap: 4px; max-width: 260px; }
  .under { max-width: 100%; padding: 0; border: 0; background: none; color: var(--muted); font-size: var(--text-s); text-align: left;
    overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  .under:hover { color: var(--accent); }
  .chip { display: inline-flex; align-items: center; gap: 6px; max-width: 100%; min-height: 32px; padding: 0 10px;
    border: 1px solid var(--line); border-radius: var(--radius-2xl); background: var(--white); color: var(--ink); font-size: var(--text-m); }
  .chip:hover { border-color: var(--line-strong); }
  .chip :global(svg), .size { flex: none; color: var(--muted); }
  .name { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  .use { display: inline-flex; align-items: center; gap: 6px; min-height: 32px; padding: 0 10px; border: 1px solid var(--line-strong);
    border-radius: var(--radius-l); background: var(--white); color: var(--ink); font-size: var(--text-m); }
  .use:hover { border-color: var(--accent); color: var(--accent); }
  .moment { display: inline-flex; align-items: center; gap: 4px; }
  .in-row { display: inline-flex; align-items: center; gap: 6px; min-height: 32px; font-size: var(--text-m); color: var(--added); }
</style>
