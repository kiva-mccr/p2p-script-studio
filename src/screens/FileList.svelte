<script lang="ts" module>
  import type { Facts } from '../lib/fileinfo';
  /** One file as the List view shows it. `place`: its tick's number from 1, 0 unticked, -1 when nothing can be ticked. */
  /** `from`: the script it is in, `own` when that is the app's words ("In this script", "Wiki"), not a script's title. */
  export type Line = { key: string; name: string; from: string; own: boolean; uses: string; kind: string; facts?: Partial<Facts>; place: number };
</script>

<script lang="ts">
  // The asset browser's List view (AS-16c, Kiva's picks 2026-12-13): every file on a line with its details as columns,
  // a heading sorts by it on a click and reverses on the next (TanStack Table). Till a heading is clicked, the grid's order.
  import { createTable, createSortedRowModel, rowSortingFeature, tableFeatures, type Row } from '@tanstack/svelte-table';
  import { bytesText } from '../lib/fileinfo';
  import { clock } from '../lib/time';
  import type { Snippet } from 'svelte';

  // `rowsOf` and `onJump` (the Assets tab, AS-37b): a last column of row numbers, each a button to that row.
  // `editing` and `edit`: the line with that key shows `edit` (a name box) in place of its name.
  let { lines, onClick, onDouble, onKey, actsOf, rowsOf, onJump, editing, edit }: {
    lines: Line[]; onClick: (key: string, e: MouseEvent) => void; onDouble: (key: string) => void;
    onKey: (key: string, e: KeyboardEvent) => void; actsOf: (key: string) => (node: Element) => () => void;
    rowsOf?: (key: string) => number[]; onJump?: (row: number) => void; editing?: string; edit?: Snippet<[string]>;
  } = $props();

  const features = tableFeatures({ rowSortingFeature, sortedRowModel: createSortedRowModel() });
  type R = Row<typeof features, Line>;
  const number = (a: R, b: R, id: string) => (a.getValue<number>(id) ?? 0) - (b.getValue<number>(id) ?? 0);
  const words = (a: R, b: R, id: string) => String(a.getValue(id)).localeCompare(String(b.getValue(id)), undefined, { numeric: true, sensitivity: 'base' });
  const columns = [
    { id: 'name', header: 'Name', accessorFn: (l: Line) => l.name, sortFn: words },
    { id: 'kind', header: 'Kind', accessorFn: (l: Line) => l.kind, sortFn: words },
    { id: 'length', header: 'Length', accessorFn: (l: Line) => l.facts?.seconds, sortFn: number },
    { id: 'pixels', header: 'Pixels', accessorFn: (l: Line) => (l.facts?.width && l.facts.height ? l.facts.width * l.facts.height : undefined), sortFn: number },
    { id: 'file', header: 'File', accessorFn: (l: Line) => l.facts?.bytes, sortFn: number },
  ].map((c) => ({ ...c, sortUndefined: 'last' as const, sortDescFirst: false }));

  const table = createTable({
    features,
    columns,
    enableSortingRemoval: false, // a second click reverses, never back to unsorted
    getRowId: (l: Line) => l.key,
    get data() {
      return lines;
    },
  });
  const sortName = (s: false | 'asc' | 'desc') => (s === 'asc' ? 'ascending' : s === 'desc' ? 'descending' : 'none');
</script>

<table class="list">
  <thead>
    <tr>
      {#each table.getHeaderGroups()[0].headers as header (header.id)}
        {@const sorted = header.column.getIsSorted()}
        <th class={header.id} aria-sort={sortName(sorted)}>
          <button onclick={header.column.getToggleSortingHandler()}>{header.column.columnDef.header}{#if sorted}<span aria-hidden="true">{sorted === 'asc' ? ' ▲' : ' ▼'}</span>{/if}</button>
        </th>
      {/each}
      {#if rowsOf}<th class="rows">Rows</th>{/if}
    </tr>
  </thead>
  <tbody>
    {#each table.getRowModel().rows as row (row.id)}
      {@const l = row.original}
      {@const f = l.facts}
      <tr class:on={l.place > 0} data-key={l.key} {@attach actsOf(l.key)}>
        <td class="name">
          {#if edit && editing === l.key}{@render edit(l.key)}{:else}
          <button class="tile" aria-pressed={l.place >= 0 ? l.place > 0 : undefined} onclick={(e) => onClick(l.key, e)} ondblclick={() => onDouble(l.key)} onkeydown={(e) => onKey(l.key, e)}>
            {#if l.place >= 0}<span class="tick" aria-hidden="true">{l.place || ''}</span>{/if}
            <span class="words"><span class="file" title={l.name} data-hide>{l.name}</span><span class="uses">{#if l.own}{l.from}{:else}<span data-hide>{l.from}</span>{/if}{l.from && l.uses ? ' · ' : ''}{l.uses}</span></span>
          </button>
          {/if}
        </td>
        <td>{l.kind}</td>
        <td class="n">{f?.seconds ? clock(f.seconds) : ''}</td>
        <td class="n">{f?.width && f.height ? `${f.width} × ${f.height}` : ''}</td>
        <td class="n">{f?.bytes !== undefined ? bytesText(f.bytes) : ''}</td>
        {#if rowsOf}<td class="rows">{#each rowsOf(l.key) as n (n)}<button class="jump" data-tour="assets-jump" onclick={() => onJump?.(n)}>Row {n}</button>{/each}</td>{/if}
      </tr>
    {/each}
  </tbody>
</table>

<style>
  .list { width: 100%; border-collapse: collapse; font-size: var(--text-m); color: var(--ink); }
  th { position: sticky; top: 0; z-index: 1; padding: 0; background: var(--ground); border-bottom: 1px solid var(--line); text-align: left; }
  th button { width: 100%; padding: 8px 10px; border: 0; background: none; font: inherit; font-size: var(--text-s); font-weight: 600;
    color: var(--muted); text-align: inherit; cursor: pointer; }
  th button:hover { color: var(--ink); }
  th.length, th.pixels, th.file { text-align: right; }
  td { padding: 0 10px; border-bottom: 1px solid var(--tray); white-space: nowrap; color: var(--ink-2); }
  th.rows { padding: 8px 10px; font-size: var(--text-s); font-weight: 600; color: var(--muted); }
  .jump { min-height: 28px; padding: 0 6px; border: 0; border-radius: var(--radius-m); background: none; color: var(--accent); font-size: var(--text-m); white-space: nowrap; }
  .jump:hover { background: var(--accent-tint); }
  td.n { text-align: right; font-variant-numeric: tabular-nums; }
  td.name { width: 100%; max-width: 0; padding: 0; }
  tr.on td { background: var(--accent-tint); }
  .tile { display: flex; align-items: center; gap: 10px; width: 100%; min-height: 44px; padding: 4px 10px; border: 0; background: none;
    font: inherit; color: var(--ink); text-align: left; cursor: pointer; }
  .tick { flex: none; display: flex; align-items: center; justify-content: center; width: 20px; height: 20px; box-sizing: border-box;
    border: 2px solid var(--line-strong); border-radius: var(--round); font-size: var(--text-xs); font-weight: 600; color: var(--ground); }
  tr.on .tick { border-color: var(--accent); background: var(--accent); }
  .words { display: flex; flex-direction: column; min-width: 0; }
  .file { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 500; }
  .uses { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: var(--text-s); color: var(--muted); }
</style>
