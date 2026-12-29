# `src/screens/Assistant.svelte`

"Screen with an assistant" (WL-2f, Kiva's Go 2026-12-28; mock-up https://claude.ai/artifact/HevxzPWTSBoRy3JRYdpp5h):
a window from Export / Share with two steps. 1 Copy: what is copied is listed, then the script, the lessons and the
brief go to the clipboard for the person to paste into an assistant their workplace has approved. 2 Paste the
answer: it is read as it is typed or pasted, and Add the notes keeps its flags for the Comments tab's Past lessons.

Between the two, Wiki pages to check against (WL-2g): `AssistantPages.svelte`. A second tab, Update the rulebook
(WL-6): `AssistantBook.svelte`.

- **Used by:** `screens/Editor.svelte` (from `Header`'s Export / Share menu). **Tests:** `tests/e2e/prescreen.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- The app sends nothing: the only way out is the Copy button, and the window says what it copies and that the
  assistant must be one the workplace has approved. The roadmap's guardrail was reworded for this step; ask before
  adding any way out that isn't a person's own copy.
- The answer is never drawn as markup, and nothing here or on the cards writes to the script (lib/assist.md).
- Speakers' names are left out unless ticked; the tick shows only when a row names a speaker.
- Adding offers Undo (the file is removed) and bumps `screened` (lib/pastlessons.svelte.ts), so an open Comments tab
  reads the folder again at once.
- One window with both steps, not two menu items: fewer things in the menu (Kiva: small and simple).
- Add the notes waits for the lessons to be read (a lesson's code would name nothing), and Copied goes back to Copy
  when the names tick changes. Not offered on an older save (the Editor says so): its rows aren't the script's now.
- The rules of every wiki page are known at the paste, not only the picked ones': an answer still names its rule after
  the picks change. The picked ones come first, for a rule that is on two pages. If the wiki can't be read the window says
  so, and the brief is still read on its own. The wiki's pages are read once, as the window opens.
- The brief is found as `wiki/Screening guide.md` or as + New page names it, `wiki/screening-guide.md`.
- What was set aside with "Doesn't apply" goes with the copy and is listed in the window (WL-5, lib/notelearn.md).
- The row numbers of the last Copy are kept by the script's folder names while the page is open (`copiedAt`): its handle is
  a new one each time it opens. After a reload, today's numbers count.
