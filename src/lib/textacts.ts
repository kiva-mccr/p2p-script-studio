import type { Act } from './acts';

// UX-19: Cut, Copy, Paste and Select all for a text box (`field`) or words picked on the page (null). The field gets
// the focus and its selection back before each runs (the menu took them); Paste reads the clipboard, which Chrome and
// Edge ask leave for the first time; insertText keeps the box's own Undo and its input events.
export function textActs(field: HTMLElement | null): Act[] {
  const box = field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement ? field : null;
  const keep = box ? [box.selectionStart, box.selectionEnd] : null;
  const range = getSelection()?.rangeCount ? getSelection()!.getRangeAt(0).cloneRange() : null;
  const picked = box ? keep![0] !== keep![1] : !!range && !range.collapsed;
  const editable = !!field && !(box?.readOnly || box?.disabled) && !(box instanceof HTMLInputElement && /^(checkbox|radio|range|color|file|button|submit)$/.test(box.type));
  const back = () => {
    field?.focus();
    if (box && keep) box.setSelectionRange(keep[0], keep[1]);
    else if (range) getSelection()?.removeAllRanges(), getSelection()?.addRange(range);
  };
  const run = (command: string, text?: string) => () => (back(), document.execCommand(command, false, text));
  const paste = async () => {
    const text = await navigator.clipboard.readText().catch(() => null);
    if (text !== null) run('insertText', text)();
  };
  return [
    ...(editable && picked ? [{ name: 'Cut', key: 'Ctrl+X', run: run('cut') }] : []),
    ...(picked ? [{ name: 'Copy', key: 'Ctrl+C', run: run('copy') }] : []),
    ...(editable ? [{ name: 'Paste', key: 'Ctrl+V', run: () => void paste() }, { name: 'Select all', key: 'Ctrl+A', run: run('selectAll') }] : []),
  ];
}
