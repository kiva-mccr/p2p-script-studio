// The words selected in one of Review's cells (RV-31): what a comment opened on a selection is about. A selection
// counts only when it starts and ends in that cell and has more than spaces in it.
export function selectedIn(cell: HTMLElement): { quote: string; range: Range } | null {
  const sel = window.getSelection();
  const quote = sel?.toString().trim();
  if (!sel || sel.isCollapsed || !quote || !sel.rangeCount || !cell.contains(sel.anchorNode) || !cell.contains(sel.focusNode)) return null;
  return { quote, range: sel.getRangeAt(0).cloneRange() };
}

// A key that types a letter, digit or sign into a box: a waiting comment box takes it (RV-31). Space is left out, as
// it plays and pauses the script, and so is any key held with Ctrl, ⌘ or Alt (shortcuts, copying).
export function typesText(e: KeyboardEvent): boolean {
  return e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.isComposing;
}
