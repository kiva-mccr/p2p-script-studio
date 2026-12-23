---
paths:
  - "src/screens/**"
  - "src/App.svelte"
  - "src/app.css"
  - "src/tokens.css"
---
# Screens

Rules for anything drawn on the page. Learnt from earlier steps: add a rule here when a step teaches one, and a test for it when a
look at the files can hold it (`tests/unit/rules.test.ts`).

- A box over the dimmed page is a `<Window>` (CR-8, screens/Window.md): never its own backdrop, ×, or Esc handling;
  `onewindow.test.ts` holds it.
- What floats sits in one order (LY-1, Kiva's pick 2026-12-14): a z-index of 7 or more is a `--z-…` layer from
  tokens.css, listed bottom to top (`rules.test.ts` holds it). A window and a file shown big are drawn at the page's
  top level (lib/tobody.md), so a bigger number is never the fix for a box caught under another layer.
- Small helpers are written once (CR-8 part 4): lengths with `clock` and subtitle times with `stamp` (lib/time.ts), HTML
  escaping with `escapeHtml` (lib/escape.ts; never the browser's old `escape()`), a menu's click-outside with
  `{@attach outside(...)}` (lib/outside.ts).
- Keys heard on the page go through `keys` (AR-6, lib/keys.md): a layer from an `$effect` (`keys.on`), returning
  `true` when it took the key; a menu registers only while open. Never a `svelte:window onkeydown` or a window
  `addEventListener('keydown')`: `rules.test.ts` fails one. A box's own `onkeydown` stays the box's.
- There is one Undo (`undo`, lib/undo.svelte.ts): offer through it, show it with `UndoMessage`, and a screen that offers
  calls `$effect(() => undo.listen())`. A toast for a script change takes back its Ctrl+Z step; never keep a copy.
- The Editor shows the script (CR-6): a job that reads, counts or keeps something for it is a class in its own file
  (`lib/playing.svelte.ts`, `notes.svelte.ts`, `tabnew.svelte.ts`), given the screen's values as getters, never one function.
- An open script's background looks run on the session's one clock (lib/session.svelte.md): a new one goes in its
  `check` or its `EVERY` table, never a `setInterval` in a screen (`session.test.ts` holds the Editor to none).
- Every box that scrolls gets `{@attach glide}` (UX-17, lib/glide.md); `glide.spec.ts` sweeps the tabs for a browser bar.
- In a script over 80 rows, Write's and Review's rows far from the screen are empty boxes that guess their height
  (CR-10, AR-1, lib/rowwindow.md); another screen that lists the script's rows uses the same window, never its own:
  code that needs a far row's fields calls `await draw(id)` first; a jump goes through `reveal` (lib/reveal.ts), never
  a bare `scrollIntoView`; a place is kept by row (lib/tabplace.ts).
  A long list of comment cards is windowed the same way (AR-1b, lib/cardwindow.md): code that looks for a card in
  the page calls `await drawCard(id)` first; a third long list uses `NearWindow` (lib/nearwindow.md), never its own.
  Quoted words are marked through `QuoteMarks` (lib/quotemarks.md), kept per cell, never found again on a key.
- Settings is fifteen sections in five groups by where a person looks (ST-1, `GROUPS` in screens/Settings.md: the order and the groups' names are the user's pick; You first, ME-1: screens/YouSettings.md; six list other screens' choices, AR-8b, screens/ScreenChoices.md: a choice a
  screen remembers gets a line there and is read through `choices` where the screen can be open behind the window,
  lib/choices.svelte.md; Big example, BX-2; Help and helpers, AR-7, where every helper has a switch and two working
  pictures, off and on: lib/helpers.svelte.md; a new helper is tried by the user in a working mock-up and agreed
  before it is built, the user's rule, 2026-12-10), each its own file (AP-76, screens/Settings.md): a new setting goes in its section's
  file under an `<h4>`; a new section is the user's call.
- Feedback's Cover is an allow-list (AP-65, lib/feedback.md): text showing the script's words, a comment, a file's name
  or a person's name goes in `data-hide`, else it shows in the picture; `cover.spec.ts` sweeps every screen. A new
  screen or panel gets a step there.
- History's lit dots change only through `light` (screens/History.md, HI-4b), and what a join offers, takes and makes
  is `lib/joining.ts`; a new thing to take (a row, a file) goes there with a test, never worked out in the screen.
- "The script as it is" in History is the newest version of the branch worked in (`mineAt`, HI-4c), never `versions[0]`:
  another branch may have saved since. A branch's name is the person's words: `data-hide`. A join is made only by
  `joinHere` in the Editor, in the branch it lands in; into another branch it waits (`land`) until that one is open.
- app.css's button classes (`primary`, `link`, `outline`, `round`, `dark`, `small`) carry a min-height and padding: a
  screen's own class of the same name inherits them (AS-12b: a 28 px round `.link` came out an ellipse). A new small
  button gets a name of its own, or is an `IconButton`, with `flex: none` and both sizes set.
- Colours, type sizes, corners and shadows come from `src/tokens.css` (AR-12, UI-1): a screen writes `var(--…)`,
  never a value, and a tint of one is `color-mix(in srgb, var(--accent) 22%, transparent)`. Reuse the token whose
  value you need; add one to tokens.css only for a value that is new. `rules.test.ts` fails a value written by hand.
- `problem(message, …)` only notes the error for Copy details; it shows nothing. Its message must also reach the page
  (a `failed` flag, `onNotice`, or the returned text in state), or a failure looks like nothing happened (FX-4: Save
  video and Save .zip went silently back to Save).
- A thing's actions are listed once (AR-7b, lib/acts.md): `{@attach acts(() => [...])}` on its element, each action
  the same call as its button, and the one right-click menu (screens/ActMenu.md) shows them. A new button on a row,
  a file, a timeline block or a comment card goes in its list too; a new kind of thing gets a list, never a menu of
  its own. The one kind of button menu allowed is `AddMenu` (AS-18, Kiva's pick 2026-12-14: the ways to add
  a file, which the thing's list holds too; screens/AddMenu.md).
- A thing that can be carried goes inside `Lift` (AR-7c, screens/Lift.md): a list item in a `SortBlock`, anything
  else as the library's `Draggable` with a `type`, made from the `Carrier` Lift hands over (`carrier.lib.Draggable`,
  null until the library is fetched: AR-7e); `@dnd-kit/*` is imported only in lib/carrylib.ts (types aside). Never a second drag of our own, the browser's `draggable`, or a
  second DragDropProvider's settings (the one exception: History's base-dot drag, older than Lift and kept as it was
  by AR-7d, and its picture in Settings, screens/JoinPicture.md): the hold, the ring, the sign and the policy-safe styles live in Lift. A grip is
  an element with class `grip`.
- A new screen says whether it is in the guided tour (TR-1, lib/tour.md): its note gets `- **Tour:** none.`, or the
  screen declares its card beside the part it rings (`tourStep`); `tour.test.ts` fails a screen that says neither.
- Keep screen files small: a new screen, panel or chunk of logic gets its own file rather than growing
  `Editor.svelte` or `Write.svelte`.
- No browser dialogs (confirm, alert, validation bubbles): messages and checks are shown in the page, in a `Notice`
  (AR-8, screens/Notice.md): a problem, a wait or heads-up (`note`), or a thing done, where it happens. Never a
  message style of a screen's own or a `role="alert"` written by hand (`rules.test.ts`).
- Every icon is Lucide's (UI-7, screens/Icon.md): `<Icon of={IcName} />`, or `IconButton` for an icon-only button,
  at the one line weight App.svelte sets. Never a hand-drawn `<svg>` icon or a typed character (× − ▶ ✓ ⋯ …) in its
  place; a picture that is not an icon is named in `rules.test.ts`.
- A new grey line that explains how a feature works gets `class="help"`, so Hide help text (AP-43) hides it
  (`src/lib/helptext.md`).
- Never read a size (offsetHeight, getBoundingClientRect, clientWidth) while a screen is being made: in an action or
  `$effect` it forces a layout of the half-built page (AR-10d: twice on opening the long script). Let a
  ResizeObserver's first call measure (it comes before the first frame is drawn), and take sizes from its entries.
- The contrast floor (IM-5, `tests/unit/contrast.test.ts`, colord's a11y plugin): words reach 4.5:1 on their ground,
  icons and marks 3:1, so nothing lighter than `--faint` colours a part on a light ground. A screen that draws light
  colours on a dark ground of its own goes in the test's `ON_DARK` list; a new text or mark token goes in its
  `WORDS` or `MARKS`.
- A box that should take the cursor when it appears uses `{@attach focusNow}` (lib/focusnow.ts), not `autofocus`:
  Svelte only honours `autofocus` when nothing has the focus, and the button that opened the box still has it.
- Module state shared between screens (a `lib/*.svelte.ts` object) never keeps a function made in a component after
  it closes: even an empty arrow made there keeps the whole component alive. Clear it with a function made in the
  module (RM-1, lib/flagsteps.md; `memory.spec` caught it).
