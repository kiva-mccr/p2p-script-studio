import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';

// tally.csv's lines (scripts/tally.md): Speed's save job adds one a merge, for the roadmap's charts.
const { HEADER, csvRow } = createRequire(import.meta.url)('../../scripts/tally.cjs') as {
  HEADER: string;
  csvRow: (m: object, message: string, date?: string) => string;
};
const m = { commit: 'abc1234', files: 317, lines: 30066, functions: 5217, sensors: 87, tokensK: { code: 400, notes: 258, all: 658 } };

describe('tally.csv', () => {
  it('a merge is one line under the header: its PR from the message, the title last and quoted', () => {
    expect(HEADER.split(',')).toHaveLength(9);
    expect(csvRow(m, 'AR-15: zip on fflate, 80 lines fewer (#604)\n\nBody text', '2026-12-11')).toBe(
      '2026-12-11,abc1234,604,317,30066,5217,658,87,"AR-15: zip on fflate, 80 lines fewer"');
  });

  it('a quote in the title is doubled, and a commit with no PR leaves the PR empty', () => {
    expect(csvRow(m, 'Say "hi"', '2026-12-11')).toBe('2026-12-11,abc1234,,317,30066,5217,658,87,"Say ""hi"""');
  });
});
