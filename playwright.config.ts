import { defineConfig, devices } from '@playwright/test';
import { INTROS } from './src/lib/intros';

// The port the built app is served on: 4173, or `E2E_PORT` so two checkouts on one machine can run at once.
const PORT = Number(process.env.E2E_PORT) || 4173;

export default defineConfig({
  testDir: 'tests/e2e',
  // The example's guided tour (AP-34) covers the page, so tests start with it skipped; tour.spec.ts turns it back on.
  // The first-open welcome (HP-7) is answered too; welcome.spec.ts brings it back. Every helper has introduced itself
  // (HP-8), or a card would sit over the page; intro.spec.ts starts without.
  // Typing is saved 1.5 s after it starts instead of 30 s (FX-2), and a script with nobody else in it is checked every
  // 5 s instead of 30 s (PF-16), so tests don't wait.
  use: {
    baseURL: `http://localhost:${PORT}/`,
    trace: 'off',
    storageState: { cookies: [], origins: [{ origin: `http://localhost:${PORT}`, localStorage: [{ name: 'tour-skipped', value: 'yes' }, { name: 'welcome-seen', value: 'yes' }, { name: 'helpers-met', value: INTROS.map((i) => i.id).join(' ') }, { name: 'local-folder', value: 'skipped' }, { name: 'save-every', value: '1500' }, { name: 'alone-every', value: '5000' }, { name: 'undo-for', value: '30000' }, { name: 'take-turns', value: '0' }] }] },
  },
  // Picture comparison (screens.spec.ts, CR-9): pictures in tests/screens/, made on GitHub's runner.
  snapshotPathTemplate: 'tests/screens/{arg}{ext}',
  expect: { toHaveScreenshot: { animations: 'disabled', caret: 'hide', maxDiffPixelRatio: 0.002 } },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: { command: `npm run build && npm run preview -- --port ${PORT} --strictPort`, port: PORT, reuseExistingServer: false },
});
