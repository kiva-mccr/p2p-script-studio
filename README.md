# P2P Script Studio

<img src="docs/logo.png" alt="P2P Script Studio logo" width="96" />

A free, minimalist website for writing, reviewing and producing educational video scripts. Each row is one shot:
what's said, what's on screen, and the pictures and files that go with it.

**[Open the website](https://p2p-script-studio.kivamccr.xyz/)** in Chrome or Edge on a desktop computer. No sign-in,
no install.

![Writing, reviewing and editing the big example: a line typed, a suggestion accepted, a comment, a new branch in History, the timeline playing, then Start over](docs/readme/demo.webp)

## Why use it

- **Your files stay yours.** Scripts live in your team's shared folder, never on a server.
- **Review built in.** Comments and suggestions that the writer accepts or rejects, each person's marked in their own colour; a resolved comment keeps how its words or row changed.
- **Every version kept.** See who changed what, branch, join and restore.
- **Ready for production.** Print, teleprompter, Fountain, Final Draft, subtitles, Resolve / Premiere and video.
- **Locked down.** It talks only to its own two addresses and sends them nothing; IT gets one page to check it.

| | |
|---|---|
| ![Comments beside the script](docs/readme/comments.webp) Comments beside the script | ![Review what changed](docs/readme/review.webp) Review what changed |
| ![History you can zoom and branch](docs/readme/history.webp) History you can zoom and branch | ![The storyboard timeline](docs/readme/timeline.webp) See the video before you film |

All pictures are from the big example, a made-up episode with NASA footage: Settings › Big example on the website.

## Going further

### Export and produce

Export / Share turns the script into a print or PDF (pick the columns, add notes), a teleprompter, Fountain or Final
Draft for screenplay programs (Fountain's file and its screenplay look scroll together, row by row), subtitles and YouTube captions, a Resolve / Premiere timeline, or the video itself, cut
from the storyboard timeline. Published video keeps the video's title, description, link and thumbnail with the
script (choose one of its pictures or upload one).

### Working with no internet

? › Download sealed gives the whole website as one file to open in Chrome or Edge. It reaches nothing but the folder
you pick, and ? › Update… swaps in a new version.

### A slow network drive

Pick a second folder on your own computer and the pictures, videos and takes you open are copied there, so only the
first visit waits on the drive. The scripts you open are kept there too: if the drive goes down you go on editing, and
your edits are sent when it is back ([docs/local-folder.md](docs/local-folder.md)).

### For IT

? › For IT is one page to send on: where the data goes, the two addresses it talks to, how to check the files it serves
against GitHub's signed build, and the Chrome and Edge policies IT can set. The same text is
[docs/for-it.md](docs/for-it.md); problems are reported privately as [SECURITY.md](SECURITY.md) says.

### Every feature

The full list, part by part, keys included: [docs/features.md](docs/features.md). What is being worked on, what
shipped, and charts of the website's size and speed: the
[roadmap](https://github.com/kiva-mccr/p2p-script-studio/tree/speed-readings).

## For developers

`npm ci`, `npm run dev`. Checks: `npm run check`, `npm test`, `npm run e2e`, `npm run knip`. The build, the sealed
file, the speech models, the sensors and the speed readings: [docs/developers.md](docs/developers.md). The moving
picture above is recorded by `scripts/readmedemo.ts`.

Licence: MIT.
