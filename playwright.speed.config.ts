import { defineConfig } from '@playwright/test';
import base from './playwright.config';

// The speed session (tests/speed/README.md): the e2e set-up, its own folder, one test at a time so runs don't slow
// each other.
export default defineConfig({ ...base, testDir: 'tests/speed', workers: 1, fullyParallel: false, retries: 0 });
