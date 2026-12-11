<script lang="ts">
  import { CELLS, pieces, type JoinRow, type Offer } from '../lib/joining';

  let {
    rows,
    labels,
    chosen,
    onTake,
  }: {
    rows: JoinRow[]; // the base's rows, with what each lit version offers
    labels: { who: string; what: string }[]; // the lit versions: who saved each and what it is called, the base first
    chosen: (row: string, cell: string) => string | undefined; // the text taken for a cell, if one is
    onTake: (row: string, cell: string, offer: Offer | null) => void; // null: back to the base's own
  } = $props();

  const differing = $derived(rows.filter((r) => r.differs));
  const numbers = $derived(differing.map((r) => r.n));
</script>

<section class="join" aria-label="Rows to join">
  {#if differing.length}
    <p class="meta help">{numbers.length === 1 ? 'Row' : 'Rows'} {numbers.join(', ')} {numbers.length === 1 ? 'differs' : 'differ'}. Each version is laid out: click the one you want, column by column.
      Green is what a version adds to the base, struck red is what it drops. The solid outline is what the join will use.</p>
  {:else}
    <p class="meta">These dots hold nothing that differs from the base.</p>
  {/if}
  {#each differing as row (row.id)}
    <div class="row" role="group" aria-label="Row {row.n}">
      <span class="n">{row.n}</span>
      {#each CELLS as [cell, name] (cell)}
        {@const list = row.cells[cell]}
        {@const now = chosen(row.id, cell)}
        <div class="cell">
          {#each list as offer, k (k)}
            {@const on = k === 0 ? now === undefined : now === offer.text}
            {#if list.length === 1}
              <div class="one" data-hide>{offer.text}</div>
            {:else}
              <button class="offer" aria-pressed={on} aria-label="Take {name} of row {row.n} from {offer.from.map((s) => `${labels[s].who} · ${labels[s].what}`).join(', ')}" onclick={() => onTake(row.id, cell, k ? offer : null)}>
                <span class="from">{#each offer.from as s, j (s)}{j ? ', ' : ''}{#if s}<span data-hide>{labels[s].who}</span>{` · ${labels[s].what}`}{:else}base{/if}{/each}</span>
                <span class="text" data-hide>{#if k}{#each pieces(list[0].text, offer.text, cell === 'files' ? '\n' : ' ') as piece, j (j)}<span class={piece.is}>{piece.text}</span>{' '}{/each}{:else}{offer.text}{/if}</span>
              </button>
            {/if}
          {/each}
        </div>
      {/each}
    </div>
  {/each}
</section>

<style>
  .join { flex: 999 1 560px; min-width: 0; display: flex; flex-direction: column; gap: 8px; }
  .meta { margin: 0 0 8px; font-size: var(--text-m); color: var(--muted); line-height: 1.5; }
  .row { display: grid; grid-template-columns: 32px minmax(0, 5fr) minmax(0, 4fr) minmax(0, 3fr); gap: 4px 8px; align-items: start; padding: 8px; border: 1px solid var(--line-strong); border-radius: var(--radius-xl); }
  .n { padding-top: 10px; font-size: var(--text-m); color: var(--muted); text-align: center; }
  .cell { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
  .one { padding: 8px 10px; font-size: var(--text-xl); line-height: 1.5; white-space: pre-wrap; overflow-wrap: anywhere; color: var(--muted); }
  .offer { display: flex; flex-direction: column; gap: 4px; width: 100%; min-height: 44px; padding: 8px 10px; border: 1px dashed var(--grey-36); border-radius: var(--radius-l); background: var(--white); text-align: left; }
  .offer[aria-pressed='true'] { padding: 7px 9px; border: 2px solid var(--accent); background: var(--blue-04); }
  .from { font-size: var(--text-s); font-weight: 600; color: var(--muted); }
  .text { font-size: var(--text-xl); line-height: 1.5; color: var(--ink); white-space: pre-wrap; overflow-wrap: anywhere; }
  .added { color: var(--added); background: var(--added-bg); border-radius: var(--radius-xs); }
  .dropped { color: var(--removed); text-decoration: line-through; }
</style>
