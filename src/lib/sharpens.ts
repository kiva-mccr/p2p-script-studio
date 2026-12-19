// DR-2: a canvas that can draw itself bigger than it is shown, for a copy of its picture (lib/framegrab.ts). The
// preview's stage (lib/shotstage.ts) puts its canvas here; the copier asks by canvas, so it never fetches the stage's
// own file (and Pixi with it).

/** By canvas: draws it sharp at `wide` px across, and answers with what puts its size back. */
export const sharpens = new WeakMap<HTMLCanvasElement, (wide: number) => Promise<() => void>>();
