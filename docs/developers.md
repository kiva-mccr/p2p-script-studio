# For developers

The website's name is set once, in `src/appname.ts`: the tab title, the text, the sealed file's name and the browser's
saved data all follow it.

`npm ci`, then `npm run dev`. Checks: `npm run check`, `npm test`, `npm run e2e`,
`npm run knip` (dead code: unused files, exports and unlisted packages fail Tests). `npm run build` makes the website in
`dist/`, then the sealed file beside it (`vite build --mode sealed`, `src/lib/sealed.ts`). The speech models
pinned in `src/lib/models.lock.json` are served from the files site, p2p-files.kivamccr.xyz (BX-9, `src/lib/filesite.ts`),
and their zip is a release asset (`scripts/models.ts`; a new pin: run "Pin the speech models" in Actions, commit what
it prints; the deploy starts the files repo's Publish and waits for the new pin, KP-8). The live site's security headers
(added by Cloudflare) are checked daily against `src/lib/headers.ts`: `node --experimental-strip-types scripts/livecheck.ts`.
Supply chain (SE-2, docs/security.md): Actions are pinned to commit hashes (a test checks), Dependabot proposes updates
monthly, CodeQL (GitHub's Default setup) and OpenSSF Scorecard (Actions) scan the repo, and Tests fails on `npm audit --omit=dev`.

Sensors (`src/lib/sense.ts`): timers built into the website's functions and actions, off until turned on, for that page only (a reload turns them off), in
Settings > Help and debugging > Speed sensors (Download saves the readings as a .csv) or in the browser's console with `sensors.on()`. `console.table(sensors.summary())` lists what ran and how long it took, and
`copy(sensors.csv())` copies every reading with its conditions as a table. Readings hold names and numbers, never a
script's words. Every screen, tab, panel and window records how long it took to show, every file read and folder
listing is timed, and scrolling, dragging and any frame that freezes the page over 50 ms are recorded too. A second
switch there, "Watch the picture while it plays", watches the timeline's preview itself: a picture that stands still
while its video plays, a black one, how long a cut took to change the picture, and a video's pace go in the same table. Playing
records each take starting, the gap from row to row, and how far the sound and the timeline's video drift from the
script's clock; exports, speech, waveforms, Find, the copies on this computer and the page's memory are timed too.

Speed readings (`npm run speed`, tests/speed/README.md): the Speed workflow plays one fixed session on a made-up
240-row script with the sensors on, three times at full speed and three with the processor slowed 4×, on every pull
request and merge to main. A pull request also builds main and runs both in turn on the same machine, with a table of
each sensor in the run's summary; each merge keeps its
numbers on the `speed-readings` branch (`commits/<sha>.json`, `latest.json`, and a line a merge in `index.csv`).
