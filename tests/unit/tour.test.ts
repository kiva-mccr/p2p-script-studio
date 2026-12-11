import { expect, test } from 'vitest';
import { INTROS } from '../../src/lib/intros';
import { MEET } from '../../src/lib/tour';

// HP-9 (lib/tour.md): Meet the helpers has a card for every helper that introduces itself, so a new helper with a
// sign can't be left out of it; and one helper never has two cards.
test('every helper with an intro has a card in Meet the helpers, once', () => {
  const met = MEET.map((step) => step.helper);
  for (const intro of INTROS) expect(met, intro.id).toContain(intro.id);
  expect(new Set(met).size).toBe(met.length);
  for (const step of MEET) expect(!!step.sign !== !!step.target, `${step.helper}: a sign or a marked part`).toBe(true);
});
