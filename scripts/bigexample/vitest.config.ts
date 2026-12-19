// Runs build.test.ts only (by hand, BX-1): it writes the big example's folder, and is no test of the app.
// Svelte's plugin is here for the app's files that keep state (`.svelte.ts`), which lessons and the video page import.
import { defineConfig } from 'vitest/config';
import { svelte } from '@sveltejs/vite-plugin-svelte';

export default defineConfig({ plugins: [svelte()], test: { include: ['scripts/bigexample/build.test.ts'], testTimeout: 300_000 } });
