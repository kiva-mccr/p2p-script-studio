# `src/lib/comealong.ts`

Comments follow their row through a join (HI-4d, the user's pick on a card: a comment shows in the branch it was
made in, and comes along, marked "from …", when a join takes its row into another branch). `followers` works out
which comments come along; `comeAlong` writes a `follow` note for each after a join and hands back the join's Undo
for them (an `unfollow` each). Which notes a branch shows is `notesIn` (lib/comments.ts).

- **Used by:** `screens/Editor.svelte` (`joinHere`). **Tests:** `tests/unit/comealong.test.ts`,
  `tests/e2e/branchreview.spec.ts`.

## Rules and pitfalls

- A cell was "taken" when the join changed it to exactly what a version of another branch has there (a Files cell
  by its names, as comments see it). A cell typed by hand to the same words counts too: nothing says otherwise.
- Only open comments and suggestions come along (on hold counts as open); a resolved one's story is over. A comment
  on a whole row has field `dialogue`, so it comes along only when the Dialogue cell is taken.
- A row's flag comes along when any of its cells is taken and the row is flagged in the source branch (an unflag
  stays put). In the branch joined into, the newest flag or unflag about the row decides, so an unflag there written
  after the flag still wins. **Tests** for this: `comealong.test.ts`, `branchreview.spec.ts` (flags).
- A comment that had itself come into the source branch comes along again, named from that branch.
- One the branch joined into already shows is left alone, so joining twice writes nothing twice.
- It reads all of History and the notes once per join, never while typing.
- The follow notes are written after the join's version: a join that fails writes none. If writing them fails the
  join stands and nothing comes along (the comment is still in its own branch).
- An Undo's `unfollow` is stamped at least a millisecond after its `follow`: in the same millisecond the two came
  in the order of their random ids (a test caught it).
