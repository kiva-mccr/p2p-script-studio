# `src/App.svelte`

The app's one page: finds the remembered folder (`lib/remember.ts`), shows the first-time screen if there is none,
then the screen the link names (`lib/route.ts`): the list for `#/`, a script for `#/<folder name>`.

Also the example to try (AP-33): opened in place of the folder, with an "Example ▾" tag in the top bars (RM-1, `screens/ExampleTag.svelte`: Take the
tour, Start over through an Undo bar, and Open your scripts folder).

Also the Download sealed page for `#download-sealed` (SE-10, website only), and in the sealed app `SealedLinks`.

- **Tests:** `tests/e2e/sealed.spec.ts`, `tests/e2e/app.spec.ts`, `tests/e2e/setup.spec.ts`, `tests/e2e/example.spec.ts`, `tests/e2e/newversion.spec.ts`.

## Rules and pitfalls

- IM-1: the Editor is fetched when a script opens (`{#await import()}`), not at start, so the list and Welcome show
  sooner (start download 497 → 214 kB brotlied, `.size-limit.json`). Meanwhile "Opening the script…"; a failed fetch
  says so (`unfetched`), and a tab left open across a deploy is offered a reload (lib/newversion.ts).
- Colours, type sizes, corners and shadows come from the tokens in `tokens.css` (UI-1), never written in a component.
- The link's `#/…` is never touched by the first-time screen, so a link still opens its script after set-up.
- GitHub, the live version and Feedback are in the ? menu of every top bar (`HelpMenu.svelte`, SB-5); nothing sits
  in the bottom corners any more (they floated over the script and the timeline's drawer). App only mounts
  `Feedback.svelte` once, so its strip and panel outlive the top bars.
- The editor is keyed by the script's path, so following a link to another script starts it fresh.
- A link ending in `?review` (a shared link, RV-10) opens the script on Review. The mark is taken out of the address
  with `history.replaceState` (no hashchange), so a reload after moving to Write stays in Write.
- See the example and Try it with an example go through `seeExample`: the big example once `bigReady()` (BX-16), else
  the small one. The tours call `tryExample` (the small one) themselves: their steps are on its script.
- The example is never saved as the remembered folder. Being in it is kept per tab (sessionStorage), so a reload
  stays in it; leaving it clears the link's `#/…`, since its script means nothing in the real folder.
- The picked folder is remembered (IndexedDB) before the list shows: saved after, a reload straight away found no
  folder (a flaky set-up test under load).
- The example's blue strip (issue #203) is gone (RM-1, Kiva's Go 2026-12-23): App sets `exampleBar`
  (`lib/examplebar.svelte.ts`) and the "Example ▾" tag in the script's and the list's top bar calls back into
  `tourAgain`, `restart` and `leaveExample`.
- Start over and its Undo close the example's screens first (`swapping`) and wait for their last saves (`closed()`,
  `lib/leaving.ts`) before swapping the folder: the Editor closed by the swap used to write its text into the copy
  Undo had just put back, so the edit was lost (a flaky example.spec test under load).
- Nothing shows while the remembered folder is looked for, so the look gives up after 5 s (`check-for` in tests) and
  the first-time screen says the folder couldn't be reached. Chrome on Fedora with the folder on a drive that wasn't
  connected never answered, and the page stayed blank until the site's data was cleared (2026-11-19).
- ME-1: `who.sit` tells lib/who.svelte.ts the folder that is open (the example's, in the example). A new name from
  Settings › You (`who.renamedTo`) or from "Is that you?" (screens/WhoAreYou.md) is kept, the open script saves
  (`saved()`), and the page loads again: nothing read under the old name is left on screen.
- For IT (`#for-it`) is fetched when its page opens (PF-23); a failed fetch shows the notice in its place.
