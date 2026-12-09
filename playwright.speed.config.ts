import { defineConfig } from '@playwright/test';
import base from './playwright.config';

// The speed session (tests/speed/README.md): the e2e set-up, its own folder, one test at a time so runs don't slow
// each other. With SPEED_MAIN_DIR, main's build (made there beforehand) is served on 4174 too, with the same
// settings stored for that address.
const main = process.env.SPEED_MAIN_DIR;
const origins = base.use!.storageState as { cookies: []; origins: { origin: string; localStorage: { name: string; value: string }[] }[] };
export default defineConfig({
  ...base,
  testDir: 'tests/speed',
  workers: 1,
  fullyParallel: false,
  retries: 0,
  use: { ...base.use, storageState: { cookies: [], origins: [...origins.origins, ...(main ? [{ ...origins.origins[0], origin: 'http://localhost:4174' }] : [])] } },
  webServer: [base.webServer as { command: string; port: number }, ...(main ? [{ command: 'npm run preview -- --port 4174 --strictPort', cwd: main, port: 4174, reuseExistingServer: false }] : [])],
});
