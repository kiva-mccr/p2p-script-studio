import { mount } from 'svelte';
import App from './App.svelte';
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

mount(App, { target: document.getElementById('app')! });
