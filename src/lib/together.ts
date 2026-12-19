// Two boxes that scroll together, each at its own pace (Export > Fountain, Kiva 2026-12-19, mock-up
// https://claude.ai/artifact/RDTZCeNnd8bMdYwQgScZtT, pick "Row by row"). Each box marks where the same places start
// (`data-at="0"`, `"1"`, …, the same numbers in both); scrolling one puts the other at the same place, the same share
// of the way through it. No maintained library matches by place (syncscroll, scryll and coordiscroll only match how
// far down), so this is the way VS Code and Joplin line up a preview: marks and the sums between them.

/** Where the box's top is: the place it's in, and how far through that place (0 to 1). `at` is where each place
 *  starts, top to bottom; `end` is where the last one ends. Above the first place is place 0. */
export function placeOf(top: number, at: number[], end: number): { place: number; through: number } {
  let place = 0;
  while (place + 1 < at.length && at[place + 1] <= top) place++;
  const from = at[place] ?? 0;
  const to = place + 1 < at.length ? at[place + 1] : end;
  return { place, through: to > from ? Math.min(1, Math.max(0, (top - from) / (to - from))) : 0 };
}

/** The scroll that puts a box's top `through` of the way into `place`. */
export function topOf(place: number, through: number, at: number[], end: number): number {
  const from = at[place] ?? 0;
  const to = place + 1 < at.length ? at[place + 1] : end;
  return from + through * (to - from);
}

// Where each place starts in the box, in its scrolled content: place 0 is the top unless it's marked.
function marks(box: HTMLElement): number[] {
  const top = box.getBoundingClientRect().top + box.clientTop - box.scrollTop;
  const at: number[] = [0];
  for (const el of box.querySelectorAll<HTMLElement>('[data-at]')) at[Number(el.dataset.at)] = el.getBoundingClientRect().top - top;
  return filled(at);
}

/** A place with no mark (joined to the one before it) starts where the next marked one does, so the one before
 *  spans both and the unmarked one is empty. */
export function filled(at: (number | undefined)[]): number[] {
  const out = [...at];
  for (let i = out.length - 2; i > 0; i--) out[i] ??= out[i + 1];
  return out as number[];
}

/** Attach to the boxes' parent: its children with `data-together` scroll together. */
export function together(parent: HTMLElement): () => void {
  const boxes = [...parent.querySelectorAll<HTMLElement>(':scope > [data-together]')];
  // The scroll each box was last given, so the scroll event that setting fires isn't taken for the person's.
  const given = new Map<HTMLElement, number>();
  const follow = (src: HTMLElement) => {
    if (given.has(src)) {
      const was = given.get(src)!;
      given.delete(src);
      if (Math.abs(src.scrollTop - was) < 1) return;
    }
    const from = marks(src);
    const { place, through } = placeOf(src.scrollTop, from, src.scrollHeight);
    for (const dst of boxes) {
      if (dst === src) continue;
      const at = marks(dst);
      const want = topOf(Math.min(place, at.length - 1), place < at.length ? through : 1, at, dst.scrollHeight);
      if (Math.abs(dst.scrollTop - want) < 1) continue;
      dst.scrollTop = want;
      given.set(dst, dst.scrollTop); // as the browser kept it: rounded, and no further than the box goes
    }
  };
  const offs = boxes.map((box) => {
    const on = () => follow(box);
    box.addEventListener('scroll', on, { passive: true });
    return () => box.removeEventListener('scroll', on);
  });
  return () => offs.forEach((off) => off());
}
