import { expect, test } from 'vitest';
import { keepTyped, typedOf, type Typed } from '../../src/lib/typed';

// DK-3: a reply or edit being typed in a comment card is kept for the next card made for that comment.
test('what a card has open is there for the next card for that comment, until its boxes close', () => {
  const typed: Typed = { replying: true, reply: 'Half a thought', replyFiles: [], editing: '', edit: '', editKept: [], editFiles: [] };
  keepTyped('n1', typed);
  expect(typedOf('n2')).toBeUndefined();
  expect(typedOf('n1')).toBe(typed);
  keepTyped('n1', null);
  expect(typedOf('n1')).toBeUndefined();
});
