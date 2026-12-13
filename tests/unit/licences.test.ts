import { describe, expect, it } from 'vitest';
import { allowed, licencesText } from '../../src/lib/licences';

// The licences list (LI-1, lib/licences.md): which licences may ship, and the text's shape.
describe('licences', () => {
  it('lets permissive, LGPL and MPL pieces ship, and stops GPL, AGPL and unlicensed ones', () => {
    for (const ok of ['MIT', 'ISC', 'Apache-2.0', 'BSD-3-Clause', '(MIT AND Zlib)', 'MPL-2.0', 'OFL-1.1', 'LGPL-3.0', 'LGPL-2.0-or-later'])
      expect(allowed(ok), ok).toBe(true);
    for (const no of ['GPL-3.0', 'GPL-2.0-only', 'AGPL-3.0-or-later', '(MIT OR GPL-3.0) AND GPL-2.0', '', null]) expect(allowed(no), String(no)).toBe(false);
  });

  it('lists each piece by name with its licence, source and text, after the heading', () => {
    const text = licencesText([
      { name: 'zed', version: '1.0.0', licence: 'MIT', source: 'https://example.org/zed', text: 'MIT text\n' },
      { name: 'alpha', version: '', licence: 'ISC', source: '', text: 'ISC text' },
    ]);
    expect(text).toMatch(/^.+ is open source under the MIT licence/);
    expect(text).toContain('these open-source pieces (2)');
    expect(text.indexOf('alpha\nLicence: ISC\n\nISC text')).toBeLessThan(text.indexOf('zed 1.0.0\nLicence: MIT\nSource: https://example.org/zed\n\nMIT text'));
  });
});
