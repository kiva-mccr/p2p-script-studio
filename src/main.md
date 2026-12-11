# `src/main.ts`, `src/tokens.css` and `src/app.css`

`main.ts` applies Hide help text (`lib/helptext.ts`, AP-43), drops saved data under the app's earlier names
(`lib/formernames.ts`, AP-70) and mounts `App.svelte`. `tokens.css` (loaded first, UI-1) holds every colour, type size, corner and shadow as a variable: the named
roles (`--ink`, `--muted`, `--line`, `--accent`, …) and then the rest by family; a new style is set there. `app.css`
holds the page basics and the buttons used everywhere: `.primary`, `.link`, `.outline`, `button.dark` and `.small` (a button or a
file-picking label), one each (CR-8 part 3).

## Rules and pitfalls

- A button kind is written once, here. A screen that needs it a little different overrides one property (Header's
  `.right .dark` padding), never copies the whole rule. `dark` is `button.dark` because HelpMenu's `tone` is also a
  class called `dark` on its box.
- `html` keeps the scrollbar's room (`scrollbar-gutter: stable`, asked by the user), so the top bar doesn't shift
  sideways when a tab is too short to scroll. Headless Chromium hides scrollbars, so `tests/e2e/scrollbar.spec.ts`
  turns them back on to measure it. Since UX-17 `glidePage` (lib/glide.ts) takes the browser's page bar away and keeps
  its room as `padding-right` on `html`, always, so the same holds.
- No screen, app.css, menu.css or lift.css writes a colour, type size, corner or shadow by hand: each is a token in
  tokens.css (UI-1; `tests/unit/rules.test.ts`). The family tokens kept the exact values the screens had, so near
  twins (`--grey-08` #f2f2f2 and `--grey-09` #f0f0f0) are still apart; a new style evens them out there.
- `:root.help-off .help` hides help text (AP-43); see `lib/helptext.md` for what counts as help.
