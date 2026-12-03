import { describe, expect, it } from 'vitest';
import { APP_NAME, APP_SLUG, dbName, FORMER_SLUGS } from '../../src/appname';
import { isFormer } from '../../src/lib/formernames';
import { SEALED_FACTS, SEALED_FILE, updateFileName } from '../../src/lib/sealedfile';

// The app's name in one place (AP-70): everything named after it follows APP_NAME.
describe("the app's name", () => {
  it('makes the slug, the sealed file, its downloads and the database names', () => {
    expect(APP_NAME).toBe('P2P Script Studio');
    expect(APP_SLUG).toBe('p2p-script-studio');
    expect(SEALED_FILE).toBe('p2p-script-studio-sealed.html');
    expect(SEALED_FACTS).toBe('p2p-script-studio-sealed.json');
    expect(updateFileName({ pr: 400, at: '2026-12-03T09:00:00-05:00' })).toBe('p2p-script-studio-sealed-2026-12-03-pr400.html');
    expect(dbName()).toBe('p2p-script-studio');
    expect(dbName('history')).toBe('p2p-script-studio-history');
  });

  it("finds only earlier names' databases to remove", () => {
    expect(FORMER_SLUGS).toContain('script-studio');
    for (const name of ['script-studio', 'script-studio-history', 'script-studio-models']) expect(isFormer(name)).toBe(true);
    for (const name of [dbName(), dbName('history'), 'script-studio-sealed.html', 'my-script-studio', 'other-app', 'script-studio2'])
      expect(isFormer(name)).toBe(false);
  });
});
