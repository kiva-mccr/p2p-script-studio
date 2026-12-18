# `src/screens/Window.svelte`

The one window (CR-8): a box over the dimmed page, on the browser's own `<dialog>`, with its title bar and ×. It
closes with ×, Esc or a press on the dimmed page around it. The window gives its title as the `top` snippet (its own
`<h2 id={labelledby}>` and anything beside it), its width, and its body.

- **Used by:** `screens/Settings.svelte`, `People.svelte`, `Credits.svelte`, `SharedFiles.svelte`,
  `WikiWindow.svelte`, `SealedUpdate.svelte`, `EditClip.svelte`, `Plugins.svelte`, `PluginWindow.svelte`. **Tests:** `tests/unit/onewindow.test.ts` (no other
  screen draws its own), and each window's own spec (settings, credits, shared, wiki, clipedit, sealedupdate), `popupplace.spec` (on screen
  when opened far down the page).
- **Tour:** none.

## Rules and pitfalls

- The dialog is `position: fixed` (AP-36, Kiva 2026-11-13): a window opened far down a long script sits on the
  screen, 64 px (`gap`) under its top, never down the whole page. `popupplace.spec` holds that.
- The page behind stands still while a window is open (PW-1, Kiva's pick 2026-12-14): app.css and lib/held.md; only
  the window's own lists scroll.
- It is drawn at the page's top level (`{@attach toBody}`, lib/tobody.md, LY-1, Kiva's pick 2026-12-14), inside a
  `display: contents` wrapper that stays where it was opened: opened in the timeline's drawer it sat in the drawer's
  layer, under the big preview and the top bar. Its layer is `--z-window` (tokens.css). A parent's styles don't reach
  it there, and its events don't pass through the parents it was opened in.
- The `<dialog>` is opened with `open`, not `showModal()`: a modal dialog sits in the browser's top layer and makes
  the rest of the page inert, and Feedback (its panel and outline live outside the window) must draw over a window
  and be used while one is open. So the backdrop, Esc and the press outside are this file's, as before, and the
  keyboard (the page behind inert, the focus in and back) is lib/behind.ts's (IM-4).
- Esc is a layer of lib/keys.ts, so it closes only the window on top (AR-6); a menu opened in it closes first.
- Esc closes unless `escape(e)` says no: by default a key another part marked handled (the Microphone list closes
  only itself). The wiki skips Esc in its text boxes; Edit clip handles Esc itself (`escape={() => false}`), as it
  closes its copy list first.
- `canClose` false (the sealed app's update while it works) greys × and ignores Esc and the press outside.
- The `<h2>` is in the window's own file (its id, and anything beside it), but its size and weight are set here, the
  same for every window (CR-8 part 3).
- The dimmed page scrolls (`glide`) only on a very short screen; tests reach it as `dialog`. Feedback names a part
  inside a window by the window's title (`dialog, [role="dialog"]` in lib/feedback.ts), and the dimmed page itself as
  "dialog".
- Attributes the window doesn't know (a `data-` mark, `onpointerdown`) go on the box, `.window`.
