import { describe, expect, it } from 'vitest';
import { authors, citeOrder, entry, keyFor, markFor, readSource, rowCites, search, uncite, writeSource, type Source } from '../../src/lib/cite';
import { clearMarks, toHtml } from '../../src/lib/format';
import { marks } from '../../src/lib/fountain';
import { runs } from '../../src/lib/fdx';
import { parseScript, readFileRef, timelineOnly } from '../../src/lib/script';
import { outdated } from '../../src/lib/voice.svelte';

const source = (s: Partial<Source>): Source => ({ key: 'k', title: '', author: '', publisher: '', link: '', date: '', excerpt: '', picture: '', note: '', body: '', ...s });
const lima = source({ key: 'how-leaves', title: 'How Leaves Make Food', author: 'Ana Lima', publisher: 'Green Science Press', date: '2023' });
const society = source({ key: 'sunlight', title: 'Sunlight and Plant Growth', publisher: 'Field Botany Society', date: '2021-04-12', link: 'https://example.com/sun' });

describe('citations in the text', () => {
  it('are left out of what is read, counted and exported', () => {
    const text = 'A tiny factory [@how-leaves]. It makes **sugar** [@sunlight].';
    expect(uncite(text)).toBe('A tiny factory. It makes **sugar**.');
    expect(clearMarks(text)).toBe('A tiny factory. It makes sugar.');
    expect(clearMarks(text, true)).toBe('A tiny factory [@how-leaves]. It makes sugar [@sunlight].');
    expect(marks(text)).toBe('A tiny factory. It makes **sugar**.');
    expect(runs(text)).not.toContain('@');
    expect(toHtml(text)).toBe('A tiny factory. It makes <strong>sugar</strong>.');
    expect(outdated({ text: 'A tiny factory.' } as never, 'A tiny factory [@how-leaves].')).toBe(false);
  });

  it('are drawn as their label says, against the word, the key escaped', () => {
    const label = (key: string) => (key === 'how-leaves' ? '[1]' : null);
    expect(toHtml('A factory [@how-leaves] and [@gone].', label)).toBe('A factory<sup class="cite" data-cite="how-leaves">[1]</sup> and.');
    expect(toHtml('**big [@how-leaves]**', label)).toBe('<strong>big<sup class="cite" data-cite="how-leaves">[1]</sup></strong>');
    expect(toHtml('x [@<b>"]', () => '[1]')).toContain('data-cite="&lt;b&gt;&quot;"');
  });

  it('are numbered in order of first use, files too, and a row that cites clears its flag', () => {
    const script = parseScript('## 1 <!-- id: aaaaa -->\nDialogue:\nOne [@b] two [@a] [@b].\n\nOn screen:\nx\n\nFiles:\n- assets/leaf.jpg [@c] (timeline)\n\n## 2 <!-- id: bbbbb -->\nDialogue:\nThree [@wiki/Style guide].\n');
    expect(citeOrder(script)).toEqual(['b', 'a', 'c', 'wiki/Style guide']);
    expect(citeOrder(script, (k) => !k.startsWith('wiki/'))).toEqual(['b', 'a', 'c']);
    expect(rowCites({ dialogue: 'x', onScreen: '', files: ['a.png [@c]'] })).toBe(true);
    expect(rowCites({ dialogue: 'x [link](https://a.b)', onScreen: '', files: [] })).toBe(false);
  });

  it('a credit on a file keeps the file and its timeline mark', () => {
    expect(readFileRef('assets/leaf.jpg [@okafor] (timeline)')).toEqual({ kind: 'path', label: 'leaf.jpg', target: 'assets/leaf.jpg' });
    expect(timelineOnly('assets/leaf.jpg [@okafor] (timeline)')).toBe(true);
    expect(readFileRef('[Clip](https://example.com/c) [@okafor]').target).toBe('https://example.com/c');
  });
});

describe('marks', () => {
  const find = (key: string) => [lima, society].find((s) => s.key === key);
  it('numbers, or author and year; a key not in the wiki is [?]', () => {
    const order = ['sunlight', 'how-leaves'];
    expect(markFor('how-leaves', order, { mark: 'number', style: 'apa' }, find)).toBe('[2]');
    expect(markFor('how-leaves', order, { mark: 'author-year', style: 'apa' }, find)).toBe('[Lima, 2023]');
    expect(markFor('sunlight', order, { mark: 'author-year', style: 'apa' }, find)).toBe('[Field Botany Society, 2021]');
    expect(markFor('gone', order, { mark: 'number', style: 'apa' }, find)).toBe('[?]');
    const two = source({ author: 'Ana Lima and Sam Okafor', date: '2020' });
    expect(markFor('k', ['k'], { mark: 'author-year', style: 'apa' }, () => two)).toBe('[Lima and Okafor, 2020]');
    const many = source({ author: 'Lima, Ana; Okafor, Sam; Diaz, Rosa' });
    expect(markFor('k', ['k'], { mark: 'author-year', style: 'apa' }, () => many)).toBe('[Lima et al., n.d.]');
  });
});

describe('the Sources list', () => {
  it('writes each style', () => {
    expect(entry(lima, 'apa')).toBe('Lima, A. (2023). <i>How Leaves Make Food</i>. Green Science Press.');
    expect(entry(society, 'apa')).toBe('Field Botany Society. (2021). <i>Sunlight and Plant Growth</i>. <a href="https://example.com/sun" target="_blank" rel="noopener">https://example.com/sun</a>');
    expect(entry(lima, 'mla')).toBe('Lima, Ana. <i>How Leaves Make Food</i>. Green Science Press, 2023.');
    expect(entry(lima, 'chicago')).toBe('Lima, Ana. 2023. <i>How Leaves Make Food</i>. Green Science Press.');
    expect(entry(lima, 'plain')).toBe('Ana Lima, <i>How Leaves Make Food</i>, Green Science Press, 2023.');
    expect(entry(source({ title: '<script>', link: 'javascript:alert(1)' }), 'plain')).toBe('<i>&lt;script&gt;</i>, javascript:alert(1).');
  });
  it('reads people\'s names either way round', () => {
    expect(authors('Ana Lima and Sam Okafor')).toEqual([{ first: 'Ana', last: 'Lima' }, { first: 'Sam', last: 'Okafor' }]);
    expect(authors('Lima, Ana; Okafor, Sam')).toEqual([{ first: 'Ana', last: 'Lima' }, { first: 'Sam', last: 'Okafor' }]);
  });
});

describe('a source\'s file', () => {
  it('reads back what it writes, and keeps the page\'s own notes', () => {
    const s = { ...lima, link: 'https://example.com/l', excerpt: 'Each leaf\nis a factory.', note: 'p. 3', body: '## Why we trust it\n\nPeer reviewed.' };
    const text = writeSource(s);
    expect(text).toBe('---\ntitle: How Leaves Make Food\nauthor: Ana Lima\npublisher: Green Science Press\nlink: https://example.com/l\ndate: 2023\nnote: p. 3\n---\n\n> Each leaf\n> is a factory.\n\n## Why we trust it\n\nPeer reviewed.\n');
    expect(readSource('how-leaves', text)).toEqual(s);
  });
  it('gets a key from its title, never one used', () => {
    expect(keyFor('How Leaves Make Food!', new Set())).toBe('how-leaves-make-food');
    expect(keyFor('How Leaves Make Food', new Set(['how-leaves-make-food']))).toBe('how-leaves-make-food-2');
    expect(keyFor('???', new Set())).toBe('source');
  });
  it('is found by any of its words', () => {
    expect(search([lima, society], 'lima food').map((s) => s.key)).toEqual(['how-leaves']);
    expect(search([lima, society], '').length).toBe(2);
  });
});
