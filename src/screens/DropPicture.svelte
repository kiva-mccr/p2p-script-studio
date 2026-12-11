<script lang="ts">
  // The working picture of the `drop-cells` helper in Settings › Helpers (HP-3, mock-up
  // https://claude.ai/artifact/M5DjuuiRZKNx7BZwSnspCs): three made-up rows and a made-up file to drag onto one, with
  // every cell outlined and saying "Drop here" while it is dragged (`on`) or with only the cell under the pointer shown.
  // A real file dragged over Settings lights the On picture too; only its name is shown. Nothing touches a script.
  import { fileDrag } from '../lib/filedrag.svelte';

  let { on }: { on: boolean } = $props();
  const NAME = 'harbour.jpg';
  let has = $state<string[][]>([[], [], []]); // each row's files
  let mine = $state(false); // the made-up file is being dragged
  let over = $state<number | null>(null);
  let said = $state('');
  const dragging = $derived(mine || fileDrag.on);
  const ours = (e: DragEvent) => mine || !!e.dataTransfer?.types.includes('Files');

  function start(e: DragEvent) {
    mine = true;
    e.dataTransfer!.setData('text/plain', NAME);
    e.dataTransfer!.effectAllowed = 'copy';
  }
  function at(e: DragEvent, n: number) {
    if (!ours(e)) return;
    e.preventDefault(); // this cell takes it
    e.dataTransfer!.dropEffect = 'copy';
    over = n;
  }
  function drop(e: DragEvent, n: number) {
    if (!ours(e)) return;
    e.preventDefault();
    const name = mine ? NAME : (e.dataTransfer?.files[0]?.name ?? 'file');
    if (has[n].length > 2) has[n] = [];
    has[n].push(name);
    said = `${mine ? NAME : 'Your file'} added to row ${n + 1}. Only its name is kept, and only here.`;
    mine = false;
    over = null;
  }
  // A drag that ends anywhere else, or leaves the page.
  $effect(() => {
    if (!dragging) over = null;
  });
</script>

<span class="desk">On your computer: <span class="tile" draggable="true" role="img" aria-label="A made-up file to drag" ondragstart={start} ondragend={() => ((mine = false), (over = null))}><span class="shot" aria-hidden="true"></span>{NAME}</span></span>
<div class="rows" class:lit={on && dragging}>
  {#each has as files, n (n)}
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div class="line"><span class="n">{n + 1}</span>
      <div class="cell" class:over={dragging && over === n} ondragover={(e) => at(e, n)} ondragleave={() => over === n && (over = null)} ondrop={(e) => drop(e, n)}>
        {#each files as name, i (i)}<span class="tile"><span class="shot" aria-hidden="true"></span><span data-hide={name === NAME ? undefined : ''}>{name}</span></span>{/each}
        <span class="add">+ Add</span><span class="here">Drop here</span>
      </div></div>
  {/each}
</div>
<span class="say help" aria-live="polite">{said || (on ? 'Start dragging the file: every row lights and says “Drop here”.' : 'Drag the file onto a row. It works, but nothing invites you.')}</span>

<style>
  .desk { display: inline-flex; align-items: center; gap: 8px; font-size: var(--text-s); color: var(--muted); }
  .tile { display: inline-flex; align-items: center; gap: 6px; padding: 3px 8px 3px 3px; border: 1px solid var(--line); border-radius: var(--radius-m-plus); background: var(--ground); color: var(--ink); font-size: var(--text-m); }
  .desk .tile { cursor: grab; }
  .shot { width: 28px; height: 20px; border-radius: var(--radius-xs); background: linear-gradient(135deg, color-mix(in srgb, var(--accent) 55%, var(--ground)), var(--accent) 60%, var(--accent-dark)); }
  .rows { align-self: stretch; border: 1px solid var(--line); border-radius: var(--radius-l); background: var(--ground); }
  .line { display: grid; grid-template-columns: 22px minmax(0, 1fr); align-items: start; padding: 6px 8px 6px 4px; }
  .line + .line { border-top: 1px solid var(--line); }
  .n { padding-top: 6px; font-size: var(--text-s); color: var(--muted); text-align: right; padding-right: 6px; }
  .cell { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 6px; min-height: 34px; box-sizing: border-box; padding: 3px 6px; border: 1.5px solid transparent; border-radius: var(--radius-m-plus); }
  .add { font-size: var(--text-m); color: var(--muted); }
  .here { display: none; font-size: var(--text-s); font-weight: 500; color: var(--accent); }
  .lit .cell { border-style: dashed; border-color: color-mix(in srgb, var(--accent) 55%, var(--ground)); background: color-mix(in srgb, var(--accent) 8%, var(--ground)); }
  .lit .here { display: inline; }
  .lit .add { display: none; }
  .cell.over { border-style: solid; border-color: var(--accent); }
  .say { margin-top: auto; font-size: var(--text-s); color: var(--muted); }
</style>
