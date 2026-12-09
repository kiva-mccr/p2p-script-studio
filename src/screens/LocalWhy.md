# `src/screens/LocalWhy.svelte`

The two grey lines that say what the folder on this computer is for (LF-1), the same in the offer and in Settings.

- **Used by:** `screens/LocalOffer.svelte`, `screens/LocalSettings.svelte`. **Tests:** `tests/e2e/localfolder.spec.ts`.

## Rules and pitfalls

- Leads with the network drive (the user: "should say it's faster if connected to a network drive"), and says plainly
  that the speed comes with the copies of scripts (LF-1c), not yet. Change it as those steps land.
- The second line (which folder to make) is `help`; the first is not, or the offer would be an empty box.
