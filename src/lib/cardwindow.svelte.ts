// Only the comment cards near the list's view are in the page (AR-1b; 221 open cards were 3,400 of Review's 4,300
// elements). In a list of more than `cards-window-from` cards (40), a card's slot more than 1,000 px from the view
// holds an empty box of the height the card last had (150 px until drawn once). The window is the rows' own
// (lib/nearwindow.svelte.ts). Review's list and Write's Comments tab each make one with `cardWindow()`.
import { onDestroy } from 'svelte';
import { knob } from './knobs';
import { NearWindow } from './nearwindow.svelte';

const shown = new Set<NearWindow>();

// A card with a box open (reply, edit), a button being written, a reason unfolded or the cursor in it stays drawn:
// what it holds is the card's own and would be lost.
const held = (el: Element) => el.matches(':focus-within') || !!el.querySelector('form, .busy, [aria-expanded="true"], [role="dialog"]');

/** A list's window, for the life of the screen that calls it: `cardsAre` tells it the cards, a slot carries
 *  `data-card` and `{@attach cards.near}` and draws a box while `cards.isFar(id)`. */
export function cardWindow(): NearWindow {
  const cards = new NearWindow({ attr: 'card', near: 1000, guess: 150, first: 12, inBox: true, held });
  shown.add(cards);
  onDestroy(() => shown.delete(cards));
  return cards;
}

/** Every card the list can show, in the order shown. */
export const cardsAre = (cards: NearWindow, ids: string[]): void => cards.know(ids, knob('cards-window-from', 40));

/** Draws a card now, in whichever list shows it, if it is a box: before code looks for the card in the page. */
export async function drawCard(id: string): Promise<void> {
  await Promise.all([...shown].map((cards) => cards.draw(id)));
}
