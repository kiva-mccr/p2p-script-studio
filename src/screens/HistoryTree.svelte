<script lang="ts">
  import { glide } from '../lib/glide';
  import { seriesOf, touched, type Version } from '../lib/history';
  import { parseScript, type Script } from '../lib/script';
  import { layout, MAIN, newest, rowsLabel, tree } from '../lib/tree';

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

  const SHOWN = 40;
  let width = $state(0);

  const oldestFirst = $derived([...versions].reverse());
  const whole = $derived(tree(oldestFirst));
  const cut = $derived(newest(whole, SHOWN));
  const drawn = $derived(layout(cut.tree, width));
  // A dot's place in `versions`.
  const at = (k: number) => versions.length - 1 - cut.start - k;
  const current = $derived(cut.tree.nodes.length - 1);

  // A version is written once, so its rows are read once.
  const read = new Map<string, Script>();
  function script(v: Version): Script {
    if (!read.has(v.id)) read.set(v.id, parseScript(v.text));
    return read.get(v.id)!;
  }
  // Under a dot: the rows it changed, against the save it was made from.
  const labels = $derived(cut.tree.nodes.map((x, k) => {
    const from = whole.nodes[cut.start + k].from;
    return x.kind === 'pill' || from < 0 ? '' : rowsLabel(touched(script(oldestFirst[from]), script(oldestFirst[cut.start + k])), drawn.short);
  }));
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
        {@const lit = at(k) === picked}
        {@const color = cut.tree.branches.find((b) => b.id === node.b)!.color}
        <button class="dot" class:lit aria-label="Version: {title(at(k))}" aria-current={lit ? 'true' : undefined}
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
      {#if at(current) !== picked}
        <span class="label committed" style:left="{drawn.dots[current].x - 40}px" style:top="{drawn.dots[current].y - 32}px"><span>committed</span></span>
      {/if}
    </div>
  </div>
  <p class="help">Each dot is a save and each pill an official version, oldest on the left. Click one to see what it changed.{cut.start
      ? ` The newest ${SHOWN} of ${versions.length.toLocaleString('en-US')} are drawn; older ones are in the list.`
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
