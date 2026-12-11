import { describe, expect, it } from 'vitest';
import { captionOf, dialogueShown, onScreenShown, sentences, withCaption } from '../../src/lib/caption';

// SB-23: the dialogue and / or the on-screen text over the timeline's preview (SB-26: both), one setting kept in the script.
const NONE = { dialogue: false, onScreen: false };
describe('captionOf / withCaption', () => {
  it('reads and writes the front matter line; neither is no line', () => {
    const front = 'title: Leaves\nshape: upright';
    expect(captionOf(front)).toEqual(NONE);
    const on = withCaption(front, { dialogue: false, onScreen: true });
    expect(on).toBe('title: Leaves\nshape: upright\npreview text: on screen');
    expect(captionOf(on)).toEqual({ dialogue: false, onScreen: true });
    expect(captionOf(withCaption(on, { dialogue: true, onScreen: false }))).toEqual({ dialogue: true, onScreen: false });
    expect(withCaption(on, NONE)).toBe(front);
    expect(withCaption('preview text: dialogue', NONE)).toBeNull();
    expect(captionOf(withCaption(null, { dialogue: true, onScreen: false }))).toEqual({ dialogue: true, onScreen: false });
  });
  it('both at once (SB-26)', () => {
    const both = withCaption('title: Leaves', { dialogue: true, onScreen: true });
    expect(both).toBe('title: Leaves\npreview text: dialogue, on screen');
    expect(captionOf(both)).toEqual({ dialogue: true, onScreen: true });
    expect(captionOf('preview text: on screen,dialogue')).toEqual({ dialogue: true, onScreen: true });
  });
  it('an unknown value is neither', () => expect(captionOf('preview text: maybe')).toEqual(NONE));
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
  expect(onScreenShown('A **glucose** molecule [@lima],\nlabelled.')).toEqual([{ text: 'A glucose molecule, labelled.' }]);
  expect(onScreenShown('  ')).toEqual([]);
  expect(onScreenShown('$ $')).toEqual([]); // a blank equation shows no title at all
  // EQ-2: equations kept apart, even inside bold; a $ in a bold's words that toHtml doesn't read as one stays text.
  expect(onScreenShown('**Heat $\\Delta T$** then $\\ce{H2O}$, done')).toEqual([{ text: 'Heat ' }, { tex: '\\Delta T' }, { text: ' then ' }, { tex: '\\ce{H2O}' }, { text: ', done' }]);
});
