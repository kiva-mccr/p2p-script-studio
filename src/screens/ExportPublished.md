# `src/screens/ExportPublished.svelte`

Export › Published video (YT-1, the mock-up https://claude.ai/artifact/3hk5U9Nvq1PeymSyvmzU7N). Middle: the large
notice "Nothing here is uploaded for you", then how it will read (thumbnail, title, description, link, the subtitles
line). Right: the Saved line, Title and Description (each with a plain count and the grey copy icon), "Add chapters
from the sections", "Add the credits", the files to upload, the link (needed to publish) and Publish.

- **Used by:** `screens/Export.svelte`. **Tests:** `tests/e2e/published.spec.ts`, `cover.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- No site is named, no site's logo is drawn, nothing is uploaded or fetched (Kiva, 2026-12-10).
- The fields are `VideoPage`'s (lib/videopage.svelte.md), made by Export so the top bar reads the date.
- Publish is a manual move of the status to Published (from Draft, In review or Approved); nothing else here changes
  the status. It stays greyed until the link is an http(s) link. The Editor saves the status and writes History's
  entry (`onPublish`, `file.publishVideo`); only once that is saved is the date written to video.md. Unpublish puts
  back the status it had (`file.unpublishVideo`).
- The video is made with Export › Video's settings (`export-video`, lib/videomake.svelte.md), its text on the picture
  as the timeline's View. Subtitles are saved here only when Export › Subtitles last timed them from the timeline;
  from the finished video they need that video heard, so the row opens Subtitles instead.
- The thumbnail is a picture from the script's own files (`ThumbnailPick`), drawn by `Thumbnail`.
- The typed title, description, link and the thumbnail's name are the person's words: `data-hide`.
- `elsewhere` (YT-1c): another branch is the published one, so in place of Publish the page says where the video
  was made. One video.md per script: two branches published at once would leave one of them locked for good.
- While the drive is down everything that changes video.md is greyed, Publish and Unpublish too, and the line at the top
  says why (KP-119, Kiva's picks, mock-up https://claude.ai/artifact/VuoCiNN1BpKw2hvC74e71i). Copying and the files to
  upload still work. The drive's going and coming back closes the script; the Editor opens this page again after.
