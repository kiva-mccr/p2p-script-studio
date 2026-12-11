import { mount } from 'svelte';
import App from './App.svelte';
import './tokens.css';
import './app.css';
import { applyHelp } from './lib/helptext';
import { applyHelpers } from './lib/helpers.svelte';
import { dropFormerNames } from './lib/formernames';
import { glidePage } from './lib/glide';

applyHelp();
applyHelpers();
glidePage();
void dropFormerNames();

mount(App, { target: document.getElementById('app')! });
