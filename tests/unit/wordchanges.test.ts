import { describe, expect, it } from 'vitest';
import { wordChanges } from '../../src/lib/wordchanges';

describe('wordChanges (UI-6)', () => {
  it('marks only the words that changed', () => {
    expect(wordChanges('Zoom in fast on the leaf.', 'Zoom in slowly on the leaf.')).toBe(
      'Zoom in <del>fast</del><ins>slowly</ins> on the leaf.',
    );
  });

  it('keeps formatting around a change, and escapes the words', () => {
    expect(wordChanges('**The leaf** turns light & water into sugar.', '**The leaf** turns light & air into sugar.')).toBe(
      '<strong>The leaf</strong> turns light &amp; <del>water</del><ins>air</ins> into sugar.',
    );
    expect(wordChanges('Say <b>hi</b> now', 'Say <b>hi</b> later')).toBe('Say &lt;b&gt;hi&lt;/b&gt; <del>now</del><ins>later</ins>');
  });

  it('shows before and after for a rewrite, a mark changed, an equation, a line break, or nothing on one side', () => {
    expect(wordChanges('Cells are tiny.', 'Every living thing is built from many cells.')).toBeNull();
    expect(wordChanges('The leaf is green.', 'The leaf is **green**.')).toBeNull();
    expect(wordChanges('It is $x+1$ here', 'It is $x+2$ here')).toBeNull();
    expect(wordChanges('One line here today', 'One line\nhere today')).toBeNull();
    expect(wordChanges('', 'New words')).toBeNull();
    expect(wordChanges('Same words', 'Same words')).toBeNull();
  });
});

describe('wordChanges around (CM-3)', () => {
  it('cuts the unchanged words to a few beside the change', () => {
    expect(wordChanges('Every leaf you have ever seen is running a tiny factory powered by bright sunlight all day.', 'Every leaf you have ever seen is running a food factory powered by bright sunlight all day.', 3)).toBe(
      '… is running a <del>tiny</del><ins>food</ins> factory powered by …',
    );
    expect(wordChanges('A tiny factory.', 'A food factory.', 3)).toBe('A <del>tiny</del><ins>food</ins> factory.');
  });
});
