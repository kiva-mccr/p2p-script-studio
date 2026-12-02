// A click on a comment's highlighted words goes to its card (RV-29, the user's mock-up, 2026-12-02).

// Whether the point (a mouse event's clientX, clientY) is on the range's words.
export function onWords(range: Range, x: number, y: number): boolean {
  for (const r of range.getClientRects()) if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return true;
  return false;
}

// The card to go to among those whose words were clicked: the one after the card being read, round and round, so
// a click again on words that two comments share goes to the other; else the first.
export function nextOf(ids: string[], on: string): string {
  return ids[(ids.indexOf(on) + 1) % ids.length] ?? '';
}

// The card gone to fills with the picked words' yellow for a moment, so the eye finds it; none with less motion.
export function flash(card: Element | null | undefined) {
  if (!card || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  card.animate([{ background: '#ffe38a' }, { background: '#ffe38a', offset: 0.35 }, {}], { duration: 900, easing: 'ease-out' });
}
