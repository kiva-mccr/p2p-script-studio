// The one keyboard (AR-6): every key the app hears on the page goes through here, from one listener in each phase.
// A part of the app adds a layer of keys while it is on screen (`keys.on`, from an `$effect`, which takes it away),
// and the newest layer hears a key first: a handler that returns `true` took the key, and the layers under it never
// hear it, so Esc closes only the window on top. Anything else (nothing, `false`, a promise) passes it down, as before.
// Combos are read by tinykeys (MIT): "Ctrl+s", "Shift+Enter", "Escape", "Space"; "*" hears every key.
import { matchKeybindingPress, parseKeybinding, type KeybindingPress } from 'tinykeys';

/** A key's handler: `true` when it took the key, so the layers below don't hear it. */
export type Handler = (e: KeyboardEvent) => unknown;

export type LayerOptions = {
  /** Heard before the page's own boxes (the capture phase): for a part that must have a key before anything else. */
  capture?: boolean;
  /** Heard only while this box is on screen: a screen kept alive while hidden (Write behind another tab) is deaf. */
  within?: () => Element | null | undefined;
};

type Layer = { presses: [KeybindingPress | '*', Handler][]; capture: boolean; within?: LayerOptions['within'] };

const MODS = ['Shift', 'Control', 'Alt', 'Meta'];

// One written key as presses tinykeys can match. "Ctrl" stands for ⌘ too (as in lib/shortcuts), so it is two presses.
// A key written with no modifier hears it with any (the screens' own `e.key === 'Escape'` did), and Space is matched by
// its character as well as its place, so a key built in a test without a `code` still counts.
function presses(written: string): (KeybindingPress | '*')[] {
  if (written === '*') return ['*'];
  const spaced = written.replace(/(^|\+)Space$/, '$1(\\x20|Space)'); // tinykeys splits a sequence on spaces
  return (/(^|\+)Ctrl\+/.test(spaced) ? ['Control', 'Meta'].map((m) => spaced.replace(/(^|\+)Ctrl\+/, `$1${m}+`)) : [spaced])
    .map((w) => {
      const [[required, optional, key]] = parseKeybinding(w);
      return required.length ? [required, optional, key] : [[], MODS, key];
    });
}

const layers: Layer[] = [];
const watchers: { see: (e: KeyboardEvent) => void; capture: boolean }[] = [];
let listening = false;

function listen() {
  if (listening || typeof window === 'undefined') return;
  listening = true;
  window.addEventListener('keydown', (e) => hear(e, true), true);
  window.addEventListener('keydown', (e) => hear(e, false));
}

const shown = (layer: Layer) => {
  if (!layer.within) return true;
  const box = layer.within();
  return !!box?.isConnected && (box.checkVisibility?.() ?? true);
};

/** A key on the page, in one phase: the watchers see it, then the layers hear it, newest first, until one takes it. */
function hear(e: KeyboardEvent, capture: boolean) {
  for (const w of watchers.slice()) if (w.capture === capture) w.see(e);
  for (const layer of layers.slice().reverse()) {
    if (layer.capture !== capture || !layers.includes(layer) || !shown(layer)) continue;
    for (const [press, handle] of layer.presses) {
      if ((press === '*' || matchKeybindingPress(e, press)) && handle(e) === true) return;
    }
  }
}

export const keys = {
  /** Adds a layer of keys on top; returns how to take it away (an `$effect` returns it). */
  on(bindings: Record<string, Handler>, options: LayerOptions = {}): () => void {
    listen();
    const layer: Layer = {
      presses: Object.entries(bindings).flatMap(([written, handle]) => presses(written).map((p) => [p, handle] as [KeybindingPress | '*', Handler])),
      capture: !!options.capture,
      within: options.within,
    };
    layers.push(layer);
    return () => void (layers.includes(layer) && layers.splice(layers.indexOf(layer), 1));
  },

  /** Sees every key and never takes one (the person carried on typing, a scroll key): before the layers of its phase. */
  watch(see: (e: KeyboardEvent) => void, options: { capture?: boolean } = {}): () => void {
    listen();
    const watcher = { see, capture: !!options.capture };
    watchers.push(watcher);
    return () => void (watchers.includes(watcher) && watchers.splice(watchers.indexOf(watcher), 1));
  },
};
