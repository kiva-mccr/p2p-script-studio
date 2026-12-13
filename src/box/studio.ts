// The box's half of the messages between a plugin and the site (PL-1c, lib/sandbox.md): Penpal (MIT), built into
// public/sandbox.html's own inline script when the site is built (lib/boxbuild.ts), because the box can load no file.
// It leaves one function on the box's window; the box's script calls it once a plugin has been handed over.
import { domToBlob } from 'modern-screenshot';
import { connect, WindowMessenger } from 'penpal';

type Site = { words(): Promise<unknown>; suggest(change: unknown): Promise<unknown> };

/** Connects to the site, which frames the box. `'*'`: the box has no origin of its own to name, and the site checks
 * every call itself. The answer is what plugins and adapters use as `studio`. */
(window as unknown as { studioBox: () => Site }).studioBox = () => {
  const site = connect<Site>({ messenger: new WindowMessenger({ remoteWindow: parent, allowedOrigins: ['*'] }), methods: {} }).promise;
  return { words: () => site.then((s) => s.words()), suggest: (change) => site.then((s) => s.suggest(change)) };
};

/** A picture of the page in the box as it stands (WK-1, Take a picture): the site can't see into the box, so the box
 * draws itself (modern-screenshot, MIT) and hands the PNG over. Twice the size, for a sharp picture on a row.
 * The library works out an element's usual styles in a blank frame of its own, which a page with no origin can't
 * reach into (it throws); handed a frame with no window it copies every style instead, which a small page can bear. */
const NO_FRAME = { contentWindow: null, remove() {} } as unknown as HTMLIFrameElement;
// `sandbox` is the library's own working value, read from what it is given but not among its typed options.
const AS_IT_STANDS = { scale: 2, backgroundColor: '#fff', font: false as const, type: 'image/png', sandbox: NO_FRAME };
(window as unknown as { studioSnap: () => Promise<Blob> }).studioSnap = () => domToBlob(document.documentElement, AS_IT_STANDS);
