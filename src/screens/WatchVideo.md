# `src/screens/WatchVideo.svelte`

The icon that opens a published video (YT-1; icon C of the mock-up, Kiva's pick): a monitor on a stand showing a play
mark, in a dark rounded square in the thumbnail's top corner, on a published row and on each card of the Published
view. No words on it; its hover tip is "Watch the video". It opens the link in a new tab.

- **Used by:** `screens/List.svelte`. **Tests:** `tests/e2e/publishedlist.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- No site is named and no site's logo is drawn. Kiva turned down a full button ("too big") and a plain arrow ("not
  clear what you are going to").
- `link` must have been through `webLink` (lib/published.md): http(s) only. With no such link there is no icon.
- It sits beside the row's or card's own link, never inside it (a link in a link is not allowed): the list places it
  over the thumbnail with `.watch`.
