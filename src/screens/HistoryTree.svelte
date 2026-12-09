<script lang="ts">
  import { glide } from '../lib/glide';
  import { seriesOf, touched, type Version } from '../lib/history';
  import { parseScript, type Script } from '../lib/script';
  import { fold, layout, MAIN, newest, rowsLabel, tree } from '../lib/tree';

  let {
    versions,
    picked,
    title,
    onPick,
  }: {
    versions: Version[]; // newest first, as History has them
    picked: number;
    title: (i: number) => string;
    onPick: (i: number) => void;
  } = $props();

  const SHOWN = 40; // dots drawn
  const READ = 120; // versions looked at to make them: each one's rows are read
  let width = $state(0);

  const oldestFirst = $derived([...versions].reverse());
  const whole = $derived(tree(oldestFirst));
  const recent = $derived(newest(whole, READ));

  // A version is written once, so its rows are read once.
  const read = new Map<string, Script>();
  function script(v: Version): Script {
    if (!read.has(v.id)) read.set(v.id, parseScript(v.text));
    return read.get(v.id)!;
  }
  // The rows each save changed, against the save it was made from. Only plain edits fold into the dot before.
  const rows = $derived(recent.tree.nodes.map((x, k) => {
    const v = oldestFirst[recent.start + k];
    const from = whole.nodes[recent.start + k].from;
    return x.kind === 'pill' || from < 0 ? null : { ...touched(script(oldestFirst[from]), script(v)), folds: v.kind === 'edit' };
  }));
  const folded = $derived(fold(recent.tree, rows.map((r) => (r?.folds ? r.ids : null))));
  const cut = $derived(newest(folded.tree, SHOWN));
  const drawn = $derived(layout(cut.tree, width));
  // The saves a dot stands for, as places in `versions`, oldest first; a click picks the newest.
  const saves = $derived(folded.members.slice(cut.start).map((list) => list.map((m) => versions.length - 1 - recent.start - m)));
  const at = (k: number) => saves[k].at(-1)!;
  const current = $derived(cut.tree.nodes.length - 1);
  // Under a dot: the rows it first changed.
  const labels = $derived(folded.members.slice(cut.start).map((list) => rowsLabel(rows[list[0]]?.numbers ?? [], drawn.short)));
  const older = $derived(recent.start + cut.start > 0);
</script>

<section class="tree" aria-label="Timeline">
  <div class="scroll" bind:clientWidth={width} {@attach glide}>
    <div class="box" style:width="{drawn.width}px" style:height="{drawn.height}px">
      <svg viewBox="0 0 {drawn.width} {drawn.height}" width={drawn.width} height={drawn.height} aria-hidden="true">
        {#each drawn.lines as line, i (i)}
          <path d={line.d} fill="none" stroke={line.color} stroke-width={line.casing ? 7 : line.wide ? 4 : 2} />
        {/each}
      </svg>
      {#each drawn.names as { x, y, branch } (branch.id)}
        {@const who = branch.closed ? 'closed' : branch.who}
        <span class="name" class:main={branch.id === MAIN} style:left="{x}px" style:top="{y}px" style:color={branch.color}>
          <span class:mine={branch.id === cut.tree.mine} style:background={branch.id === cut.tree.mine ? branch.color : undefined}>{branch.name}</span>{#if who}{' · '}<span
              data-hide={who === branch.who && branch.id !== MAIN ? '' : undefined}>{who}</span>{/if}
        </span>
      {/each}
      {#each cut.tree.nodes as node, k (node.id)}
        {@const dot = drawn.dots[k]}
        {@const lit = saves[k].includes(picked)}
        {@const color = cut.tree.branches.find((b) => b.id === node.b)!.color}
        <button class="dot" class:lit aria-label="Version: {title(at(k))}{saves[k].length > 1 ? ` · ${saves[k].length} saves` : ''}" aria-current={lit ? 'true' : undefined}
          style:left="{dot.x - dot.half}px" style:top="{dot.y - 22}px" style:width="{dot.half * 2}px" style:--dot={color} onclick={() => onPick(at(k))}>
          {#if node.kind === 'pill'}
            <span class="version-tag {seriesOf(node.tag)}">{node.tag}</span>
          {:else}
            <span class="mark" class:ring={node.kind === 'ring'} class:tiny={dot.tiny && !lit}></span>
          {/if}
        </button>
        {#if labels[k] && (lit || !dot.quiet)}
          <span class="label" class:lit style:left="{dot.x - 40}px" style:top="{dot.y + 14}px"><span>{labels[k]}</span></span>
        {/if}
      {/each}
      {#if !saves[current].includes(picked)}
        <span class="label committed" style:left="{drawn.dots[current].x - 40}px" style:top="{drawn.dots[current].y - 32}px"><span>committed</span></span>
      {/if}
    </div>
  </div>
  <p class="help">Each dot is the saves that changed the same rows, and a new dot starts when another row is first changed. Pills are official versions. Click one to see what it changed.{older
      ? ' Older versions are in the list.'
      : ''}</p>
</section>

<style>
  .tree { margin-bottom: 28px; }
  .scroll { overflow-x: auto; border: 1px solid var(--line); border-radius: 10px; }
  .box { position: relative; }
  svg { position: absolute; left: 0; top: 0; pointer-events: none; }
  .name { position: absolute; font-size: 13px; font-weight: 600; white-space: nowrap; background: #fff; }
  .name.main { width: 100px; white-space: normal; line-height: 1.3; }
  .mine { padding: 2px 10px; border-radius: 999px; color: #fff; }
  .dot { position: absolute; display: flex; align-items: center; justify-content: center; height: 44px; min-height: 0; padding: 0; border: 0; border-radius: 50%; background: none; }
  .mark { width: 12px; height: 12px; border-radius: 50%; background: var(--dot); box-shadow: 0 0 0 3px #fff; }
  .mark.ring { box-sizing: border-box; width: 16px; height: 16px; border: 3px solid var(--dot); background: #fff; }
  .mark.tiny { width: 6px; height: 6px; box-shadow: 0 0 0 1px #fff; }
  .version-tag { box-shadow: 0 0 0 3px #fff; }
  /* The picked one: its line's colour ringed close, then the yellow ring. */
  .lit .mark, .lit .version-tag { box-shadow: 0 0 0 3px #fff, 0 0 0 5px var(--dot), 0 0 0 11px #ffd24d; }
  .label { position: absolute; width: 80px; text-align: center; font-size: 12px; line-height: 18px; color: var(--muted); pointer-events: none; }
  .label span { padding: 0 4px; background: #fff; }
  .label.lit { font-weight: 600; color: var(--ink); }
  .label.committed { font-size: 11px; line-height: 16px; font-weight: 600; }
  .label.committed span { padding: 1px 6px; border-radius: 999px; background: #141414; color: #fff; }
  .help { margin: 8px 0 0; font-size: 13px; color: var(--muted); }
</style>
