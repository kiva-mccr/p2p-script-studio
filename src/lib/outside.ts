import type { Attachment } from 'svelte/attachments';

// A press anywhere outside closes it (CR-8 part 4): `{@attach outside(() => (open = false))}` on a menu's box (its
// button and its list). `also`: other boxes that count as inside (a menu drawn apart from its button).
export function outside(close: () => void, ...also: (() => Element | null | undefined)[]): Attachment<Element> {
  return (node) => {
    const away = (e: PointerEvent) => {
      const at = e.target as Node;
      if (!node.contains(at) && !also.some((box) => box()?.contains(at))) close();
    };
    window.addEventListener('pointerdown', away);
    return () => window.removeEventListener('pointerdown', away);
  };
}
