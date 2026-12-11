# `src/lib/learning.ts`

Learning mode's sums (HP-6, the user's numbers): which helpers' signs have faded, from how often each one's gesture
was used. `learnt` reads what was kept, `opened` notes an open, `used` a gesture, `faded` lists the signs to hide.

- **Used by:** `lib/helpers.svelte.ts` (which keeps it, and counts). **Tests:** `tests/unit/learning.test.ts`.

## Rules and pitfalls

- The welcome's return (`welcomeBack`, HP-7), the user's numbers: 7 days away for someone in their first week of
  use, 30 days after a few weeks, never after months. "Months" is 60 days of use or more (Claude's reading of the
  mock-up's three steps); how long someone has used the app is from the first day opened to the last.
  Asked before the open is noted, so on the next open the same day it is no longer a return.
- The user's numbers: a sign fades after 3 uses of its gesture (`USES`) and returns after about two months unused
  (`UNUSED`, 60 days). Ask before changing them.
- Worked out when the app opens, never while it is used: a sign does not vanish under the pointer on its third use;
  it is gone the next time the app opens.
- A sign that returns starts again from nothing: the gesture is forgotten in `opened`, so one use does not fade it.
- A day is a whole day since 1970 in UTC: no clock time is kept, and tests write the days they need.
- Pure: no storage and no clock in here.
