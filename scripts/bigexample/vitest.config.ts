// Runs build.test.ts only (by hand, BX-1): it writes the big example's folder, and is no test of the app.
import { defineConfig } from 'vitest/config';

export default defineConfig({ test: { include: ['scripts/bigexample/build.test.ts'], testTimeout: 300_000 } });
