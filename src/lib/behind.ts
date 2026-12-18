import type { Attachment } from 'svelte/attachments';

// A window and the keyboard (IM-4): Window.svelte opens its <dialog> with `open`, not `showModal()`, so Feedback can
// still be used over it (screens/Window.md). So this does what a modal dialog would: the page behind is `inert` (Tab
// can't reach it), the window takes the focus, and closing gives the focus back to what had it. Feedback's parts
// (`data-feedback-ui`) and the app's one ⋯ button (`data-over-windows`, ActMenu) stay live, also when they appear
// while the window is open.
const LIVE = '[data-feedback-ui], [data-over-windows]';

// A window opened from a menu item: the item is gone when the window closes, so the focus goes back to the menu's
// button (the open one, `aria-expanded="true"`, as the click landed). Only the menu's own: the nearest one beside the
// menu the click was in. A click outside a menu, or in the right-click menu (it has no button, and sits at the page's
// top), takes none: any open thing on the page took it before, often the timeline's bar, and Enter then folded the
// drawer (KP-63).
let menuButton: HTMLElement | null = null;
function buttonOf(target: EventTarget | null): HTMLElement | null {
  const menu = target instanceof Element ? target.closest('[role="menu"], .menu') : null;
  for (let el = menu?.parentElement; menu && el && el !== document.body && el.id !== 'app'; el = el.parentElement) {
    const button = [...el.querySelectorAll<HTMLElement>('[aria-expanded="true"]')].find((b) => !menu.contains(b));
    if (button) return button;
  }
  return null;
}
// Read at the press too: the right-click menu's items act on the press's end, with no click, so the last click's
// button would stay.
for (const type of ['pointerdown', 'click']) addEventListener(type, (e) => (menuButton = buttonOf(e.target)), true);

export const behind: Attachment<HTMLElement> = (dialog) => {
  const opener = document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : null;
  const from = menuButton;
  const app = document.getElementById('app');
  const made = new Set<Element>();
  const quiet = (el: Element) => {
    if (el === dialog || el.contains(dialog) || el.matches(LIVE) || el.matches('script, style, link') || el.hasAttribute('inert')) return;
    el.setAttribute('inert', '');
    made.add(el);
  };
  for (const el of [...document.body.children, ...(app?.children ?? [])]) if (el !== app) quiet(el);
  // A toast, menu or notice the page adds meanwhile is behind the window too.
  const watch = new MutationObserver((changes) => changes.forEach((c) => c.addedNodes.forEach((n) => n instanceof Element && quiet(n))));
  if (app) watch.observe(app, { childList: true });

  // After the window's own parts have run their effects: one that focused a box itself keeps it. Otherwise the box
  // itself, not its first field: a field holding the focus would take Edit clip's keys (I, O, the arrows).
  const first = setTimeout(() => dialog.contains(document.activeElement) || dialog.querySelector<HTMLElement>('.window')?.focus({ preventScroll: true }));

  return () => {
    clearTimeout(first);
    watch.disconnect();
    for (const el of made) el.removeAttribute('inert');
    const lost = !document.activeElement || document.activeElement === document.body || dialog.contains(document.activeElement);
    const back = opener?.isConnected ? opener : from?.isConnected ? from : null;
    if (lost) back?.focus({ preventScroll: true });
  };
};
