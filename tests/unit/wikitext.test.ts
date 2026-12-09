import { describe, expect, it } from 'vitest';
import { embedsOf, linksOf, pageChunks, searchText, titleOf, withoutTitle } from '../../src/lib/wikitext';
import { badTitle, citeTarget, newPageName, pageOf, readVersionName, shownPath, versionName } from '../../src/lib/wiki';

// The wiki (AP-69): a page's Markdown as HTML, its links and files; titles and version names.

// The page as one string of HTML, files as their names, to check what pageChunks makes.
const pageHtml = (text: string) => pageChunks(text).map((c) => ('html' in c ? c.html : `[${c.file}]`)).join('\n');

describe('pageHtml', () => {
  it('shows headings, paragraphs, lists, tick boxes, quotes and code', () => {
    const html = pageHtml('## Numbers\n\nSpell out\none to nine.\n\n- a\n- [x] done\n\n1. first\n\n> quoted\n\n```\n<b>raw</b>\n```\n');
    expect(html).toContain('<h3 data-heading="Numbers">Numbers</h3>');
    expect(html).toContain('<p>Spell out<br>one to nine.</p>');
    expect(html).toContain('<ul><li>a</li><li class="tick"><input type="checkbox" disabled checked aria-label="Done"> done</li></ul>');
    expect(html).toContain('<ol><li>first</li></ol>');
    expect(html).toContain('<blockquote>quoted</blockquote>');
    expect(html).toContain('<pre><code>&#60;b&#62;raw&#60;/b&#62;</code></pre>');
  });

  it('links pages with [[ ]], by title, heading or other words', () => {
    expect(pageHtml('See [[Style guide]].')).toContain('<a href="#" class="page" data-page="Style guide">Style guide</a>');
    expect(pageHtml('[[Style guide#Numbers]]')).toContain('data-page="Style guide" data-heading="Numbers">Style guide › Numbers</a>');
    expect(pageHtml('[[Glossary|the glossary]]')).toContain('>the glossary</a>');
    expect(linksOf('[[A]] and [[B#x]] and [[A|again]]')).toEqual(['A', 'B']);
  });

  it('escapes everything a page says (SE-3)', () => {
    const html = pageHtml('<img src=x onerror=alert(1)> [[<script>]] [x](javascript:alert(1)) # <b>');
    expect(html).not.toMatch(/<img|<script|href="javascript/);
    expect(pageHtml('# <script>alert(1)</script>')).not.toContain('<script>');
  });

  it('takes files on a line of their own out as pieces, names only', () => {
    expect(pageChunks('Intro\n\n![[calc.html]]\n\n![A leaf](assets/leaf.png)\n\nEnd')).toEqual([
      { html: '<p>Intro</p>' }, { file: 'calc.html', alt: '' }, { file: 'leaf.png', alt: 'A leaf' }, { html: '<p>End</p>' },
    ]);
    expect(embedsOf('![[../secret.html]]\n![[ok.html]]')).toEqual(['ok.html']); // never a path
  });

  it('reads search words and a repeated title', () => {
    expect(searchText('# Hi **there**').trim()).toBe('hi there');
    expect(withoutTitle('# Glossary\n\nWords', 'glossary')).toBe('Words');
    expect(withoutTitle('# Other\n\nWords', 'Glossary')).toBe('# Other\n\nWords');
  });
});

describe('wiki files', () => {
  it('names a page file with a short slug and reads its title from its heading', () => {
    expect(newPageName('Pros/cons: "A" or B?', [])).toBe('pros-cons-a-or-b');
    expect(newPageName('Pros/cons: A or B', ['Pros-cons-a-or-b'])).toBe('pros-cons-a-or-b-2');
    expect(newPageName('???', [])).toBe('page');
    expect(titleOf('# Pros/cons: "A" or B?\n\nText', 'pros-cons-a-or-b')).toBe('Pros/cons: "A" or B?');
    expect(titleOf('Just text', 'Style guide')).toBe('Style guide');
    expect(shownPath({ path: 'Guides/pros-cons', title: 'Pros/cons?' })).toBe('Guides/Pros/cons?');
  });

  it('checks a new title', () => {
    expect(badTitle(' ', [])).toBe('Give the page a title.');
    expect(badTitle('a/b: "c" * d? <e> | f\\g', [])).toBe('');
    expect(badTitle('a/b?', ['A/B?'])).toMatch(/already/);
    expect(badTitle('.hidden', [])).toBe('');
    expect(badTitle('style guide', ['Style guide'])).toMatch(/already/);
    expect(badTitle('How to record', ['Style guide'])).toBe('');
  });

  it('names versions so they sort and read back', () => {
    const name = versionName(new Date('2026-12-04T03:05:09.123Z'), 'Sam: the writer');
    expect(name).toBe('2026-12-04T03-05-09Z Sam  the writer.md'.replace('  ', ' '));
    expect(readVersionName(name)).toEqual({ name, when: new Date('2026-12-04T03:05:09Z'), who: 'Sam the writer' });
    expect(readVersionName('notes.md')).toBeNull();
  });

  it('knows a page from a source by its key', () => {
    expect(pageOf('wiki/Style guide#Numbers')).toBe('Style guide');
    expect(pageOf('how-leaves')).toBeNull();
    expect(citeTarget('wiki/Style guide#Numbers')).toBe('wiki/Style guide');
    expect(citeTarget('how-leaves')).toBe('how-leaves');
  });
});
