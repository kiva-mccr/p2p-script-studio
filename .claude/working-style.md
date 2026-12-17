# How the user likes to work

Read this when starting a step and again when finishing one (CLAUDE.md keeps the short version). Most of it is
also in the project's instructions; this copy keeps it with the repo.

- One thread per feature. Each feature's mock-up is its own artifact (never a multi-board one), agreed before
  building; mock-ups for a round come first, then the features are built one at a time, each merged and checked live
  before the next starts. If the next is waiting on the user, move on to the one after.
- While checks run, do small work ahead on the next approved step (the user, 2026-12-09), unless it could get in the way
  of fixing what the checks find, usage is running low, or the step is high risk (then only read and plan).
- Use a well-kept open-source library for a piece of machinery when it removes our own code (the user, 2026-12-09);
  weigh its size and security (Tests runs `npm audit`), and say in the PR which was picked or why none fit.
- Before any new feature or system, research the libraries for it and show the user the options (the user,
  2026-12-09): free, open source and regularly released, or else an ironclad industry standard; check each one's
  licence and latest release on npm (a watermark, a "sustainable use" licence or GPL rules it out for this MIT app).
- Do not build unapproved steps; new ideas go into ROADMAP.md for the user to rank. Ask before changing a decision
  already settled (Decisions in ROADMAP.md).
- Finish a step with: tests passing, roadmap ticked, README updated in the same commit, `.claude/CHECKLIST.md` run
  through, and a short summary that says plainly what was verified and what was only simulated (unverified things go
  in docs/known-gaps.md).
- Every prompt, before finishing: tidy what was touched (dead code, stale comments, debug lines, scratch files).
- Last thing on every prompt: update CLAUDE.md, status.md or this file if anything important changed (Status, commands, conventions or
  preferences; a rule learnt goes in its `.claude/rules/` file), then commit and push with the rest. Finished steps go in the roadmap, not there.
  Keep CLAUDE.md short to save tokens.
- Save tokens: search ROADMAP.md (and docs/roadmap-done.md for done steps) by step ID instead of reading it whole; read a file's note before the file.
- Model: switch a thread to the model the coordinator names, without asking (the user, 2026-12-09).
- Fresh-eyes review (Kiva, 2026-12-11): a PR touching playback, saving, the folder, branches or the format gets a
  `/code-review high` before auto-merge, run by a fresh agent that sees only the diff and the notes (CHECKLIST.md §4);
  its findings are fixed in the PR or answered on it.
- Merging: the user lets Claude merge its own PRs once checks pass. Turn on auto-merge right after opening a PR
  (nothing wakes a thread when CI ends), then check the deploy and the live site.
