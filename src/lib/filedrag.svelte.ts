// Files dragged in from Explorer (#262, board 81): `fileDrag.on` is true while files are over the page, so every row's
// Images & files shows a dashed outline; `fileDrag.at` is the element under the pointer, so the cell holding it turns
// solid (FilesCell.svelte). Anywhere else, the drop is refused, so a stray drop never opens the file in place of the app.
export const fileDrag = $state<{ on: boolean; at: Element | null }>({ on: false, at: null });

// A preview dragged from a row's Images & files (2026-12-07): its row and its line, set by FilesCell on dragstart.
// Chrome drags a picture as a file (the preview's small .webp), which a drop would copy in as a new file; instead the
// row that has it refuses the drop and another row adds the same line (no copy).
export const tileDrag = $state<{ from: { row: number; line: string } | null }>({ from: null });

// dragenter and dragleave come in pairs as the pointer crosses elements; at 0 the drag has left the window (or was
// cancelled with Esc, which sends a dragleave too). No timer: dragover isn't sent while the pointer is still, and a
// timer that ran out then made the outlines blink (fixed 2026-12-04).
let depth = 0;
const carries = (e: DragEvent) => !!tileDrag.from || !!e.dataTransfer?.types.includes('Files');

// Any other picture the app made (a blob: or data: preview: the timeline, Assets, Reuse a file…) isn't dragged at
// all: dropped on a row it would be copied in as a .webp duplicate of a file the script already has.
function start(e: DragEvent) {
  const at = e.target;
  if (!tileDrag.from && at instanceof HTMLImageElement && /^(blob|data):/.test(at.src)) e.preventDefault();
}

function enter(e: DragEvent) {
  if (!carries(e)) return;
  depth++;
  e.preventDefault(); // the drag is taken here, so Chrome sends dragover to the page and never its own drop
  fileDrag.on = true;
  if (fileDrag.at !== e.target) fileDrag.at = e.target as Element;
}

function leave(e: DragEvent) {
  if (!carries(e)) return;
  depth = Math.max(0, depth - 1);
  if (!depth) done();
}

function over(e: DragEvent) {
  if (!carries(e)) return;
  fileDrag.on = true;
  if (fileDrag.at !== e.target) fileDrag.at = e.target as Element;
  if (!e.defaultPrevented) {
    e.preventDefault(); // a drop target took it already (a row, a comment's files); elsewhere, refuse it
    e.dataTransfer!.dropEffect = 'none';
  }
}

// A drop that no target took (beside a row, or a fast drop before any dragover) is refused here too, never opened in
// a tab of its own (seen 2026-12-04).
function dropped(e: DragEvent) {
  if (carries(e) && !e.defaultPrevented) e.preventDefault();
  done();
}

function done() {
  depth = 0;
  if (tileDrag.from) tileDrag.from = null;
  if (fileDrag.on) fileDrag.on = false;
  if (fileDrag.at) fileDrag.at = null;
}

if (typeof window !== 'undefined') {
  window.addEventListener('dragstart', start);
  window.addEventListener('dragenter', enter);
  window.addEventListener('dragleave', leave);
  window.addEventListener('dragover', over);
  window.addEventListener('drop', dropped);
  window.addEventListener('dragend', done);
  // No mouse moves during a drag: one means it's over, if an element taken away mid-drag kept its dragleave.
  window.addEventListener('mousemove', () => fileDrag.on && done());
}
