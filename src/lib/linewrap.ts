// Where a wrapping line of boxes starts each new line (AS-31c, Kiva 2026-12-16 21:42Z: "only a ↳ at the start of each
// wrapped line"). Measured, never estimated: `lineStarts` takes the boxes' real tops (offsetTop) and gives the top of
// every line after the first; `wrapMarks` watches a box's children through a ResizeObserver (its first call comes
// before the first frame, so nothing is read while the screen is made) and hands those tops on. See linewrap.md.

// Each box starting lower than the one before it starts a new line (a little slack for boxes of other heights).
export function lineStarts(tops: number[]): number[] {
  const out: number[] = [];
  let line = tops[0] ?? 0;
  for (const top of tops.slice(1)) if (top > line + 4) out.push((line = top));
  return out;
}

// The tops of the line starts among `node`'s children marked `data-unit`, each time the node's size changes.
export const wrapMarks = (onMarks: (tops: number[]) => void) => (node: HTMLElement) => {
  let last = '';
  const seen = new ResizeObserver(() => {
    const tops = lineStarts([...node.querySelectorAll<HTMLElement>(':scope > [data-unit]')].map((u) => u.offsetTop));
    if (tops.join() !== last) onMarks(tops), (last = tops.join());
  });
  seen.observe(node, { box: 'border-box' }); // the gutter's padding changes no border box: no loop
  return () => seen.disconnect();
};
