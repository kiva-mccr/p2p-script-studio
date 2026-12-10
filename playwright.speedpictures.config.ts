import { defineConfig } from '@playwright/test';
import speed from './playwright.speed.config';

// PB-17b's run (tests/speedpictures/README.md): the speed session's set-up, its own folder of tests.
export default defineConfig({ ...speed, testDir: 'tests/speedpictures' });
