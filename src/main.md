# `src/main.ts`, `src/tokens.css` and `src/app.css`

`main.ts` applies Hide help text (`lib/helptext.ts`, AP-43), drops saved data under the app's earlier names
(`lib/formernames.ts`, AP-70) and mounts `App.svelte`. Inter is loaded first from `@fontsource-variable/inter` (UI-2, pinned, SIL Open Font License), so every computer
sees the same face. `tokens.css` (UI-1, UI-2) holds every colour, type size, corner and shadow as a role
(`--ink`, `--surface`, `--tray`, `--accent-tint`, `--flag-tint`, …), the standard of the design system "P2P Script
Studio" (https://claude.ai/artifact/2uY4N9QarQZBZE4acQjfoD), whose README says where each one goes. `app.css`
holds the page basics and the buttons used everywhere: `.primary`, `.link`, `.outline`, `button.dark` and `.small` (a button or a
file-picking label), one each (CR-8 part 3).

## Rules and pitfalls

- The app is mounted once Inter is ready (`document.fonts.load`, 1.5 s at most; UI-2): swapped in after the first
  picture, the face moved the page under the pointer (timeline.spec's RL-3a test failed half its runs). A new web
  font is waited for the same way, never swapped in.

- A button kind is written once, here. A screen that needs it a little different overrides one property (Header's
  `.right .dark` padding), never copies the whole rule. `dark` is `button.dark` because HelpMenu's `tone` is also a
  class called `dark` on its box.
- `html` keeps the scrollbar's room (`scrollbar-gutter: stable`, asked by the user), so the top bar doesn't shift
  sideways when a tab is too short to scroll. Headless Chromium hides scrollbars, so `tests/e2e/scrollbar.spec.ts`
  turns them back on to measure it. Since UX-17 `glidePage` (lib/glide.ts) takes the browser's page bar away and keeps
  its room as `padding-right` on `html`, always, so the same holds.
- No screen, app.css, menu.css or lift.css writes a colour, type size, corner or shadow by hand: each is a token in
  tokens.css (UI-1; `tests/unit/rules.test.ts`). Since UI-2 they are roles, not shades: a new colour is a new role
  in the design system first, never a near twin (`rules.test.ts` holds tokens.css to the roles).
- `:root.help-off .help` hides help text (AP-43); see `lib/helptext.md` for what counts as help.
