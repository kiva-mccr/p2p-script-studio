import { describe, expect, it } from 'vitest';
import { pageRule } from '../../src/lib/pagesheet';

describe('the printed page (Print, Storyboard)', () => {
  it('gives the size, margins, the footer and the page count', () => {
    const rule = pageRule('landscape', '10mm 10mm 14mm', 'Leaves · Draft · Storyboard');
    expect(rule).toContain('@page { size: landscape; margin: 10mm 10mm 14mm;');
    expect(rule).toContain('@bottom-left { content: "Leaves · Draft · Storyboard";');
    expect(rule).toContain('content: "Page " counter(page) " of " counter(pages);');
  });
  it('escapes a title that could end the CSS string', () => {
    expect(pageRule('portrait', '1mm', 'A "quote" \\ </style>')).toContain('content: "A \\"quote\\" \\\\ \\3C /style>";');
  });
});
