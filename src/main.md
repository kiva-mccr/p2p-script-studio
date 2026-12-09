# `src/main.ts` and `src/app.css`

`main.ts` applies Hide help text (`lib/helptext.ts`, AP-43), drops saved data under the app's earlier names
(`lib/formernames.ts`, AP-70) and mounts `App.svelte`. `app.css` holds the page basics, the colour variables (`--ink`, `--muted`,
`--line`, `--accent`, …, taken from the mock-ups) and the buttons used everywhere: `.primary`, `.link`, `.outline`, `button.dark` and `.small` (a button or a
file-picking label), one each (CR-8 part 3).

## Rules and pitfalls

- A button kind is written once, here. A screen that needs it a little different overrides one property (Header's
  `.right .dark` padding), never copies the whole rule. `dark` is `button.dark` because HelpMenu's `tone` is also a
  class called `dark` on its box.
- `html` keeps the scrollbar's room (`scrollbar-gutter: stable`, asked by the user), so the top bar doesn't shift
  sideways when a tab is too short to scroll. Headless Chromium hides scrollbars, so `tests/e2e/scrollbar.spec.ts`
  turns them back on to measure it. Since UX-17 `glidePage` (lib/glide.ts) takes the browser's page bar away and keeps
  its room as `padding-right` on `html`, always, so the same holds.
- Colours a screen shares are variables here (`--added`, `--added-bg`, `--removed` since AR-12); a screen never copies
  one's value, and the count of hard-coded colours in the screens only goes down (`tests/unit/rules.test.ts`).
- `:root.help-off .help` hides help text (AP-43); see `lib/helptext.md` for what counts as help.
