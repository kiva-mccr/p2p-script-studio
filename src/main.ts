import { mount } from 'svelte';
import App from './App.svelte';
import './app.css';
import { applyHelp } from './lib/helptext';
import { dropFormerNames } from './lib/formernames';

applyHelp();
void dropFormerNames();

mount(App, { target: document.getElementById('app')! });
