import { mount } from 'svelte';
import App from './App.svelte';
import '@fontsource-variable/inter'; // Inter from the app's own files (UI-2): the same face on every computer
import './tokens.css';
import './app.css';
import { applyHelp } from './lib/helptext';
import { applyHelpers } from './lib/helpers.svelte';
import { dropFormerNames } from './lib/formernames';
import { glidePage } from './lib/glide';
import { watchVersion } from './lib/newversion';

applyHelp();
applyHelpers();
glidePage();
watchVersion(import.meta.url); // a newer version going live while this tab is open (KP-11)
void dropFormerNames();

// Inter before the first picture (UI-2): swapped in after it, the face moved the page under the pointer (timeline.spec,
// RL-3a, failed half its runs). It comes from the site, so the wait is short; a slow or refused file waits 1.5 s at most.
const face = document.fonts.load('1em "Inter Variable"').catch(() => []);
void Promise.race([face, new Promise((done) => setTimeout(done, 1500))]).then(() => mount(App, { target: document.getElementById('app')! }));
