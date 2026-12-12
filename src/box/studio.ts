// The box's half of the messages between a plugin and the site (PL-1c, lib/sandbox.md): Penpal (MIT), built into
// public/sandbox.html's own inline script when the site is built (lib/boxbuild.ts), because the box can load no file.
// It leaves one function on the box's window; the box's script calls it once a plugin has been handed over.
import { connect, WindowMessenger } from 'penpal';

type Site = { words(): Promise<unknown>; suggest(change: unknown): Promise<unknown> };

/** Connects to the site, which frames the box. `'*'`: the box has no origin of its own to name, and the site checks
 * every call itself. The answer is what plugins and adapters use as `studio`. */
(window as unknown as { studioBox: () => Site }).studioBox = () => {
  const site = connect<Site>({ messenger: new WindowMessenger({ remoteWindow: parent, allowedOrigins: ['*'] }), methods: {} }).promise;
  return { words: () => site.then((s) => s.words()), suggest: (change) => site.then((s) => s.suggest(change)) };
};
