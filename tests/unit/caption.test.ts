import { describe, expect, it } from 'vitest';
import { captionOf, dialogueShown, onScreenShown, sentences, withCaption } from '../../src/lib/caption';

// SB-23: the dialogue or the on-screen text over the timeline's preview, one setting kept in the script.
describe('captionOf / withCaption', () => {
  it('reads and writes the front matter line; Off is no line', () => {
    const front = 'title: Leaves\nshape: upright';
    expect(captionOf(front)).toBe('off');
    const on = withCaption(front, 'onscreen');
    expect(on).toBe('title: Leaves\nshape: upright\npreview text: on screen');
    expect(captionOf(on)).toBe('onscreen');
    expect(captionOf(withCaption(on, 'dialogue'))).toBe('dialogue');
    expect(withCaption(on, 'off')).toBe(front);
    expect(withCaption('preview text: dialogue', 'off')).toBeNull();
    expect(captionOf(withCaption(null, 'dialogue'))).toBe('dialogue');
  });
  it('an unknown value is Off', () => expect(captionOf('preview text: maybe')).toBe('off'));
});

describe('sentences', () => {
  it('splits on . ! ? (a closing quote allowed), by word place', () => {
    expect(sentences('One two. "Three!" Four five?')).toEqual([{ from: 0, to: 2 }, { from: 2, to: 3 }, { from: 3, to: 5 }]);
    expect(sentences('no stop at all')).toEqual([{ from: 0, to: 4 }]);
  });
});

describe('dialogueShown', () => {
  const d = 'Leaves catch light. They make **sugar** [@lima].';
  const times = [{ i: 0, start: 0, end: 0.4 }, { i: 1, start: 0.5, end: 0.9 }, { i: 2, start: 1, end: 1.4 }, { i: 3, start: 2, end: 2.3 }, { i: 5, start: 3, end: 3.5 }];
  it('without heard times: the whole dialogue, marks and citations out, nothing lit', () => {
    expect(dialogueShown(d, [], 1)).toEqual({ words: ['Leaves', 'catch', 'light.', 'They', 'make', 'sugar.'], lit: -1, said: 6 });
  });
  it('with them: the sentence being said, its word lit', () => {
    expect(dialogueShown(d, times, 0.6)).toEqual({ words: ['Leaves', 'catch', 'light.'], lit: 1, said: 1 });
    expect(dialogueShown(d, times, 3.2)).toEqual({ words: ['They', 'make', 'sugar.'], lit: 2, said: 2 });
  });
  it('between words, the last said sentence stays, nothing lit; before the first word, nothing said', () => {
    expect(dialogueShown(d, times, 1.7)).toEqual({ words: ['Leaves', 'catch', 'light.'], lit: -1, said: 3 });
    expect(dialogueShown(d, times, 2.6)).toEqual({ words: ['They', 'make', 'sugar.'], lit: -1, said: 1 });
    expect(dialogueShown(d, [{ i: 0, start: 0.5, end: 1 }], 0.1)).toEqual({ words: ['Leaves', 'catch', 'light.'], lit: -1, said: 0 });
  });
});

it('onScreenShown takes marks and citations out', () => {
  expect(onScreenShown('A **glucose** molecule [@lima],\nlabelled.')).toBe('A glucose molecule, labelled.');
});
