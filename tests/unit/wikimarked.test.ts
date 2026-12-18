import { describe, expect, it } from 'vitest';
import { embedsOf, pageChunks } from '../../src/lib/wikitext';

// SM-3: wiki pages read by marked, drawn by us. What marked adds, and that strangers' text stays text.
const pageHtml = (text: string) => pageChunks(text).map((c) => ('html' in c ? c.html : `[${c.file}]`)).join('\n');

describe('wiki pages read by marked (SM-3)', () => {
  it('draws nested lists, a numbered list from its own number, tables and rules', () => {
    expect(pageHtml('- a\n  - b\n    1. c')).toBe('<ul><li>a\n<ul><li>b\n<ol><li>c</li></ol></li></ul></li></ul>');
    expect(pageHtml('5. five\n6. six')).toBe('<ol start="5"><li>five</li><li>six</li></ol>');
    expect(pageHtml('| a | b |\n|---|:-:|\n| **1** | [[P]] |')).toBe('<table><thead><tr><th>a</th><th align="center">b</th></tr></thead>'
      + '<tbody><tr><td><strong>1</strong></td><td align="center"><a href="#" class="page" data-page="P">P</a></td></tr></tbody></table>');
    expect(pageHtml('a\n\n---\n\nb')).toBe('<p>a</p>\n<hr>\n<p>b</p>');
  });

  it('keeps HTML, link definitions and table cells as text (SE-3)', () => {
    const html = pageHtml('<script>alert(1)</script>\n\n<div onclick="x()">\n\n[x]: javascript:alert(1)\n\n[y][x]\n\n| <img src=x onerror=alert(1)> | [z](javascript:alert(1)) |\n|---|---|\n| <u>ok</u> | `<b>` |');
    expect(html).not.toMatch(/<script|<div|<img|href="javascript|<b>/i);
    expect(html).toContain('<p>[x]: javascript:alert(1)</p>');
    expect(html).toContain('<u>ok</u>'); // the field mark, as in a script's cell
  });

  it('ends a list or paragraph at a file on its own line, and never counts one in code', () => {
    expect(pageChunks('- item\n![[a.png]]\nafter')).toEqual([{ html: '<ul><li>item</li></ul>' }, { file: 'a.png', alt: '' }, { html: '<p>after</p>' }]);
    expect(embedsOf('```\n![[a.png]]\n```\n![[b.png]]')).toEqual(['b.png']);
  });

  it('shows a loose tick list without its [ ], indented words as words, and follows code fences as marked does', () => {
    expect(pageHtml('- [ ] one\n\n- [x] two')).toBe('<ul><li class="tick"><input type="checkbox" disabled aria-label="To do"> one</li>'
      + '<li class="tick"><input type="checkbox" disabled checked aria-label="Done"> two</li></ul>');
    expect(pageHtml('Some text\n\n    indented line here')).toBe('<p>Some text</p>\n<p>indented line here</p>');
    expect(embedsOf('````\n```\n![[c.png]]\n````\n~~~\n```\n~~~\n![[x.png]]\n    ```\n![[b.png]]')).toEqual(['x.png', 'b.png']);
  });
});
