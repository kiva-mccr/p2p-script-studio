# Checklist for every round of progress

Run through this before handing a round over.

## 1. Code
- [ ] Each code file touched: its note (`name.md`) is still true; a rule changed or a bug fixed is in its
      "Rules and pitfalls".
- [ ] Nothing written twice: a third copy of the same few lines becomes a helper.
- [ ] Anything that can fail for a user shows a plain-language message (no raw errors).
- [ ] No script content, assets or secrets added to the repo.

## 2. Tests
- [ ] The new behaviour has a test, and the full suite passes. Never hand over a red test; if a test had to
      change, say why.

## 3. Looks (UI rounds)
- [ ] The look was agreed from a mock-up before building.
- [ ] Screenshots of every changed screen, plus odd states (empty, long text, error, conflict).
- [ ] Checked at a laptop size and a large monitor; nothing clipped; still minimal (guardrails in ROADMAP.md).

## 4. Fresh-eyes review (PRs touching playback, saving, the folder, branches or the format)
- [ ] Before auto-merge, with the PR's branch checked out and nothing else on it (the skill reviews the branch against
      main, so an older commit pulls in everything merged since): a fresh agent (the Agent tool, `general-purpose`)
      runs `/code-review high` and sees only the diff, the files' notes, `.claude/CLAUDE.md` and `.claude/rules/`;
      never the builder's reasoning, the commit messages, the PR text or the project files.
- [ ] Each finding is fixed in the PR or answered in the PR's description ("Fresh-eyes review: fixed …, answered …").

## 5. Docs and hand-over
- [ ] ROADMAP.md: step ticked `[x]` with what was actually built and what the user picked. Then move it to docs/roadmap-done.md under the same heading.
- [ ] README.md: any feature a user sees, in plain words.
- [ ] `.claude/status.md` current, a rule learnt in its `.claude/rules/` file, `.claude/CLAUDE.md` only if a command or hard rule changed; anything left unverified added to docs/known-gaps.md.
- [ ] Summary to the user: what changed, what was verified and how, what was NOT verified (and why), the next step.

## 6. On the user's machine (ask them; Claude cannot check these)
- [ ] The real shared folder (the network drive), two people editing, the app in Edge on Windows.
