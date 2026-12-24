import { describe, expect, it } from 'vitest';
import katex from 'katex';
import 'katex/contrib/mhchem';
import { escapeHtml } from '../../src/lib/escape';
import { showLists, toHtml } from '../../src/lib/format';
import { parseScript, readFileRef, type Row } from '../../src/lib/script';
import { share, type Facts } from '../../src/lib/share';
import { opensAs } from '../../src/lib/filekinds';
import { toFdx } from '../../src/lib/fdx';
import { layout } from '../../src/lib/timeline';
import { EDIT, plan, toXml } from '../../src/lib/editxml';
import { entry, readSource, STYLES } from '../../src/lib/cite';
import { wordChanges } from '../../src/lib/wordchanges';
import { pageChunks } from '../../src/lib/wikitext';

// SE-3: anything in a script file is untrusted. These try to sneak a script, a javascript: link or an onerror
// attribute through every place script text becomes HTML or another document (OWASP ASVS V5, output encoding).

const IMG = '<img src=x onerror="window.pwned=1">';
const ATTACKS = [
  '<script>window.pwned=1</script>',
  IMG,
  `<u>${IMG}</u>`,
  `**${IMG}**`,
  `~~${IMG}~~`,
  `*${IMG}*`,
  `<u onmouseover="window.pwned=1">x</u>`,
  `[x](javascript:window.pwned=1)`,
  `[x](JaVaScRiPt:window.pwned=1)`,
  `[x](data:text/html,<script>window.pwned=1</script>)`,
  `[x](https://a.example/"onmouseover="window.pwned=1)`,
  `[x](https://a.example/'onmouseover='window.pwned=1)`,
  `[${IMG}](https://a.example/)`,
  `$"><img src=x onerror=window.pwned=1>$`,
  `<svg onload="window.pwned=1">`,
  `&lt;img src=x onerror=1&gt;`,
];

// What would make a tag or an attribute in HTML: an unescaped < or a quote that ends an attribute early.
function safe(html: string): void {
  const tags = [...html.matchAll(/<([a-z]+)([^>]*)>/gi)];
  for (const [tag, name, attrs] of tags) {
    expect(['strong', 'em', 'u', 's', 'a', 'span', 'del', 'ins'], tag).toContain(name.toLowerCase());
    expect(attrs.replace(/="[^"]*"/g, '=""'), tag).not.toMatch(/\son[a-z]+=/i); // only what's outside the quotes counts
    if (name === 'a') expect(attrs, tag).toMatch(/^ href="https?:\/\/[^"]*" target="_blank" rel="noopener"$/);
    if (name === 'span') expect(attrs, tag).toMatch(/^ class="math" data-tex="[^"]*"$/);
  }
}

describe('formatting (toHtml)', () => {
  for (const attack of ATTACKS) {
    it(`keeps ${attack} as text`, () => {
      safe(toHtml(attack));
      safe(toHtml(showLists(`- [ ] ${attack}\n- ${attack}`)));
      safe(wordChanges(`One ${attack} two three four`, `One ${attack} two three five`) ?? ''); // History's word marks (UI-6)
      safe(wordChanges('One two three four five six', `One two three four five ${attack}`) ?? '');
      safe(wordChanges(`One two three four five six ${attack} seven`, `One two three four five eight ${attack} seven`, 4) ?? ''); // a resolved comment's line or row (CM-3, CM-12)
    });
  }
  it('makes only http(s) links', () => {
    expect(toHtml('[x](javascript:alert(1))')).toBe('[x](javascript:alert(1))');
    expect(toHtml('[x](https://a.example/"x)')).toContain('href="https://a.example/&quot;x"');
  });
});

describe('wiki pages (SM-3: marked reads the blocks, our code draws them)', () => {
  const BLOCKS = ['h2', 'h3', 'h4', 'h5', 'h6', 'p', 'br', 'ul', 'ol', 'li', 'input', 'blockquote', 'pre', 'code', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'hr'];
  for (const attack of ATTACKS) {
    it(`keeps ${attack} as text in every block`, () => {
      const page = `# ${attack}\n\n${attack}\n\n- ${attack}\n  - [x] ${attack}\n    1. ${attack}\n\n> ${attack}\n>\n> - ${attack}\n\n| ${attack} | b |\n|---|:-:|\n| ${attack} | [[${attack}|${attack}]] |\n\n\`\`\`\n${attack}\n\`\`\`\n\n[d]: ${attack}`;
      for (const c of pageChunks(page)) {
        if (!('html' in c)) continue;
        for (const [tag, name, attrs] of c.html.matchAll(/<([a-z0-9]+)([^>]*)>/gi)) {
          if (BLOCKS.includes(name)) expect(attrs.replace(/="[^"]*"/g, '=""'), tag).not.toMatch(/\son[a-z]+=|\s(src|href|style)=/i);
          else if (name === 'a' && attrs.startsWith(' href="#" class="page"')) expect(attrs.replace(/="[^"]*"/g, '=""'), tag).toBe(' href="" class="" data-page=""');
          else safe(tag);
        }
      }
    });
  }
  it('shows a page nested thousands deep as lines, without running out of stack', () => {
    for (const deep of ['>'.repeat(3000) + ' x', '- '.repeat(3000) + 'x', Array.from({ length: 2000 }, (_, i) => ' '.repeat(2 * i) + '- x').join('\n')]) {
      expect(() => pageChunks(deep)).not.toThrow();
    }
  });
});

describe('citations (AP-8): a tag in the text, and a source file from the wiki', () => {
  it('a tag\'s key is kept as text in its mark', () => {
    for (const attack of ATTACKS) safe(toHtml(`x [@${attack}]`, () => '[1]').replace(/<sup class="cite" data-cite="[^"]*">[^<]*<\/sup>/g, ''));
  });
  it('a source\'s fields are escaped in every style, and only an http(s) link is a link', () => {
    for (const attack of ATTACKS) {
      const s = readSource('k', `---\ntitle: ${attack}\nauthor: ${attack}\npublisher: ${attack}\ndate: ${attack}\nlink: ${attack}\n---\n`);
      for (const { style } of STYLES) safe(entry(s, style).replace(/<\/?i>/g, ''));
    }
    expect(entry(readSource('k', '---\nlink: javascript:alert(1)\n---\n'), 'plain')).not.toContain('<a');
  });
});

describe('equations (KaTeX with mhchem, as renderMath runs it: one it can\'t read is kept as text, lib/equations.ts)', () => {
  const render = (tex: string) => {
    try {
      return katex.renderToString(tex, { throwOnError: true });
    } catch {
      return escapeHtml(tex);
    }
  };
  it('refuses commands that make links, pictures or attributes', () => {
    for (const tex of ['\\href{javascript:window.pwned=1}{x}', '\\url{javascript:window.pwned=1}', '\\includegraphics{https://a.example/x.png}',
      '\\htmlData{onerror=window.pwned=1}{x}', '\\htmlId{x}{y}', '\\htmlClass{x}{y}', '\\htmlStyle{color:red}{y}',
      '\\ce{\\href{javascript:window.pwned=1}{x}}', '\\pu{\\htmlId{x}{y}}']) {
      const html = render(tex);
      expect(html, tex).not.toMatch(/<a |<img |href=|src=|data-onerror|id="x"|class="x"/); // shown as red text instead
    }
  });
  it('keeps < and quotes in an equation as text', () => {
    expect(render('x<y "><img src=x onerror=1>')).not.toContain('<img');
  });
});

describe('files column (readFileRef)', () => {
  it('only http(s) addresses are links; any other scheme is words', () => {
    for (const line of ['[x](javascript:window.pwned=1)', '[x](JAVASCRIPT:window.pwned=1)', '[x](data:text/html,<script>1</script>)',
      '[x](vbscript:msgbox)', '[x](file:///C:/Windows/evil.exe)', 'javascript:window.pwned=1']) {
      expect(readFileRef(line).kind, line).toBe('words');
    }
    expect(readFileRef('[Clip](HTTPS://a.example/clip.mp4)')).toEqual({ kind: 'link', label: 'Clip', target: 'HTTPS://a.example/clip.mp4' });
  });
});

describe('opening a file (openFile)', () => {
  it('opens pictures, PDFs, text, video and sound in a tab with a fixed type; pages and SVG download', () => {
    expect(opensAs('assets/leaf.JPG')).toBe('image/jpeg');
    expect(opensAs('notes.md')).toBe('text/plain;charset=utf-8');
    for (const name of ['evil.html', 'evil.htm', 'evil.svg', 'evil.xml', 'evil.xhtml', 'evil.mht', 'evil.js', 'evil', 'evil.png.html']) {
      expect(opensAs(name), name).toBeNull();
    }
  });
});

describe('Copy for Teams (share)', () => {
  const facts: Facts = { title: IMG, link: 'https://a.example/#/x', status: IMG, version: IMG, who: IMG, when: 1, open: 0, voice: 0 };
  it('escapes everything that came from the script, the status and version too', () => {
    const script = parseScript(`---\ncredits: [{"id": "p1", "name": "${IMG.replace(/"/g, '\\"')}", "role": "x"}]\n---\n\n## 1\nDialogue: Hi\n`);
    const { html } = share(facts, script);
    expect(html).not.toMatch(/<img|<script/);
    expect([...html.matchAll(/<([a-z]+)/g)].map((m) => m[1]).filter((t) => !['p', 'a', 'b', 'br'].includes(t))).toEqual([]);
  });
});

describe('exports', () => {
  const source = `---\ntitle: ${IMG}\ncredits: [{"id": "p1", "name": "Eve", "role": "x", "as": "Eve ]]> <x/>"}]\n---\n\n# ${IMG}\n\n## 1 <!-- id: aaaaa -->\nSpeaker: Eve ]]> <x/>\nDialogue:\n${ATTACKS.join('\n')}\n\nOn screen:\n${IMG}\n\nFiles:\n- assets/${IMG}.png\n- [${IMG}](https://a.example/x.mp4)\n`;
  const script = parseScript(source);
  it('Final Draft (.fdx) escapes every text', () => {
    const xml = toFdx(script, IMG, IMG, IMG);
    expect(xml).not.toMatch(/<img|<script|<svg|<x\/>|<u/);
  });
  it('Resolve / Premiere (FCP7 XML) escapes names and markers', () => {
    const laid = layout(script, (row: Row) => ({ seconds: 3, take: row.id === 'aaaaa' }));
    const xml = toXml(plan(script, laid, EDIT), IMG, EDIT);
    expect(xml).not.toMatch(/<img|<script|<svg|<x\/>/);
  });
});
