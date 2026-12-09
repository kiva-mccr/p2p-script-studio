import { describe, expect, it } from 'vitest';
import { escapeHtml } from '../../src/lib/escape';
import { clock, hex, stamp, two } from '../../src/lib/time';

// CR-8 part 4: one of each small helper.
describe('time and bytes as text', () => {
  it('writes seconds as a clock, with hours past an hour', () => {
    expect(clock(102)).toBe('1:42');
    expect(clock(5.4)).toBe('0:05');
    expect(clock(42.4)).toBe('0:42');
    expect(clock(725)).toBe('12:05');
    expect(clock(3723)).toBe('1:02:03');
    expect(clock(-3)).toBe('0:00');
    expect(clock(NaN)).toBe('');
    expect(clock(Infinity)).toBe('');
  });

  it("writes a subtitle file's time", () => {
    expect(stamp(62.345, ',')).toBe('00:01:02,345');
    expect(stamp(3723.5, '.')).toBe('01:02:03.500');
    expect(stamp(-1, ',')).toBe('00:00:00,000');
  });

  it('pads to two digits and writes bytes as hex', () => {
    expect([two(7), two(12)]).toEqual(['07', '12']);
    expect(hex(new Uint8Array([0, 15, 255]))).toBe('000fff');
    expect(hex(new Uint8Array([171]).buffer)).toBe('ab');
  });
});

describe('escaping', () => {
  it('turns markup into plain text', () => {
    expect(escapeHtml('<a href="x">Tom & Jerry</a>')).toBe('&lt;a href=&quot;x&quot;&gt;Tom &amp; Jerry&lt;/a&gt;');
  });
});

describe('one escaper', () => {
  it("is the only one, and the browser's old URL escape() is never called by mistake", async () => {
    const { readdirSync, readFileSync } = await import('node:fs');
    const files = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? files(`${dir}/${f.name}`) : [`${dir}/${f.name}`]));
    const bad = files('src').filter((f) => {
      if (!/\.(ts|svelte)$/.test(f) || f.endsWith('lib/escape.ts')) return false;
      const text = readFileSync(f, 'utf8');
      const own = /function escape\b|\bescape\s*(=|\?:|:)/.test(text); // a key handler or a prop of its own name
      return text.includes("replace(/&/g, '&amp;')") || (!own && /(?<![.\w])escape(\(|\))/.test(text));
    });
    expect(bad, 'escape text for HTML with escapeHtml (lib/escape.ts)').toEqual([]);
  });
});
