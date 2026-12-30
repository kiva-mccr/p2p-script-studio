# Known gaps

Things built and tested here but never seen for real (real Windows, Chrome or Edge, microphones, camera files,
two computers, the shared drive, Resolve or Premiere). Confirm them when the user can. Read this when a summary must
say what was not verified, or before touching one of these features. The team now uses a Windows mapped network
drive (SMB) rather than OneDrive: where a line says "real OneDrive", read "the real shared folder".

- The folder on this computer (LF-1) in real Chrome/Edge: the user saw it work in their browser (2026-12-09): the
  second folder is asked for after the team's, and it is in Settings. After a restart Settings wanted Allow each
  time (the user, 2026-12-09); Welcome back now asks for both folders at once, and with no Welcome back the
  first click in the app asks; both unseen yet in a real browser. Still unseen: "Allow on every visit",
  and Chrome and Edge sharing one settings.json. Unseen too in the sealed file opened from disk.
- Copies on this computer (LF-1c) with a real network drive: that a second visit to a script reads its pictures,
  videos and takes from the local disk was only seen with two folders of the browser's private storage standing in.
  The gain over the VPN, real camera files of several GB, and what `resolve` costs on a mapped drive are unseen.
- The sealed file (SE-10) in real Chrome/Edge on Windows: only test Chromium opened it from disk. Picking a folder
  there (no picker in headless tests), whether it remembers the folder across openings, and the attestation (made only
  in the deploy) are unseen. Its speech workers with a real models zip (SE-5) are unseen; a wrong zip refused in Settings and the example in
  IndexedDB were seen with the file served from the test site (sealed.spec.ts), not opened from disk. The first-open
  offer (SE-11) was seen on a file:// open in test Chromium; whether real Chrome keeps "offered" across openings is unseen.
- The team now uses a Windows mapped network drive (SMB), not OneDrive. FX-2's change files, keeper and spinner with
  two real computers there are unseen (no SMB share here; others are simulated by writing change files in tests), nor
  conflicts, "… is editing" and the 5 s check for others' saves on the real drive (KP-4).
- Name the files one by one (AS-10) on the real network drive: the rename uses the browser's `move`, seen only in
  test Chromium's private folder; a teammate's app showing the renamed file is simulated, not seen on two computers.
- Follow my voice (EX-8, EX-12) with real Moonshine, WebGPU and a real microphone: since SE-5 the live site's models
  were seen loading and hearing (empty text) in headless Chromium with its made-up beep microphone, on WebAssembly;
  real speech and WebGPU are unseen. The following itself was tested with a fake; its speed limit (EX-13) only in unit tests on `move`. Whisper
  worked on the user's desktop; the user is to check Moonshine's speed and accuracy (fallback: Whisper on WebGPU).
  Didn't follow on a Pixel 8 in Chrome (issue #24, shelved).
- Fountain and Final Draft files opened in a real screenplay program: only the text and the XML were checked.
- Even out the loudness (AU-11) with a real voice and mic: the LUFS measure and the ride were only tuned on made-up
  tones; that auto gain off cures the user's fade, and the live level's zones (-30 / -6 dBFS) on a real mic, are unseen.
- Review's names over their pictures (RV-34) use CSS anchor positioning (Chrome and Edge 125 and later): seen only in
  test Chromium, not yet in the user's own Edge on Windows.
- Sound tiles in Reuse a file (AS-16d) on the real network drive and real Chrome/Edge: only made-up WAVs in test
  Chromium; how long a long music bed takes to draw, and hearing it on the pointer, were never tried for real.
- Kept waveforms (AR-5c) on real takes and the shared drive: only made-up tones were drawn; how quickly older takes get
  theirs on a script with many takes, and the bigger take notes (about 4 kB for 30 s) over the drive, are unseen.
- Voice-over takes (AU-1) and the joined WAV (EX-11) with a real microphone and real OneDrive: tests fake the
  recording (a WAV); decoding Chrome's real webm takes was never seen here.
- A double click on Stop, and Esc just after Stop (KP-27), with a real microphone: only a fake recorder that hears
  one stop (as MediaRecorder does) was clicked, in test Chromium.
- A sound file as a take (AU-10): only made-up WAVs and an ffmpeg .mp3 tone were picked in test Chromium; a real
  .m4a (test Chromium has no AAC) and real narration files picked in Windows are unseen.
- The voice-over .mp3 (EX-29) in real players and editors (Windows Media Player, Resolve, Premiere): only test
  Chromium decoded it back; its lit rows were only seen with the example's takes, nothing heard.
- A take started again after the sound moved to another device (PB-19): tested only with a take frozen on purpose
  and a made-up `devicechange`; a real headphone or speaker switch on Kiva's computer is unseen. Ask Kiva to plug in
  or switch a device while the script plays and say whether the take carries on within about a second.
- A clip in the timeline's preview waiting for its file (PB-24): reproduced only with bytes held back in test
  Chromium. On the work PC (Erissi, Edge, 2026-12-14) every "video: waiting" had 4 to 47 s of file loaded ahead, so
  there it is the graphics card or decoder, not the file, and the catch-up ("video: resync") was seen putting clips
  back. Still unseen: a clip truly waiting for the network drive's bytes (`ahead` near 0).
- The script pausing with a notice when the browser pauses a take itself (PB-27): tested only by pausing the take's
  element from the page. Whether Chrome or Edge really pause it when Bluetooth earbuds disconnect (the work PC's
  reading suggests so) is for Kiva's home PC: play, switch the earbuds off, and see whether the notice shows.
- The first take after Play standing still at its start (PB-15): seen only on Kiva's first computer; tested only
  with a take frozen on purpose for 400 ms. Whether the stall itself is gone there is for Kiva's next reading.
- Play the script (AU-2, AU-7, AU-9) with real takes: tests play the fake WAV takes, and nothing was heard here. Whether the
  shown time keeps up with real webm takes is unseen.
- Notes lines on every printed page (EX-15) in real Chrome/Edge printing to paper: only Chromium's PDF was seen here.
- Landscape print (EX-18) in real Chrome/Edge print windows and on paper: only Chromium's PDF (11 × 8.5 in) was seen here.
- Copy for Teams (EX-10) pasted into real Microsoft Teams: only the clipboard's HTML and text were checked here.
- Paste a draft (AP-13) from real Word: tests paste plain text with Windows line ends through the clipboard.
- Remembering the folder across visits (IndexedDB) and the "Welcome back" permission prompt, in real Chrome/Edge.
- Pick the microphone (AU-3, AU-5) with real microphones: tests fake the list and the recording; an unplugged mic and
  which mic real Chrome/Edge mark as default are unseen. Follow my voice on the picked mic (AR-5b): only a stand-in
  getUserMedia checked the id asked for and the fallback notice; a real second mic, echo cancellation and auto gain on
  it, are unseen.
- The planning panel (AP-24) with two real computers: saves at once are only simulated by writing plan.md in tests.
- Row links in comments (RL-1): the paste was tested with a made-up clipboard event; a real Ctrl+C from a row and
  Ctrl+V in Edge on Windows is untested.
- Files on comments (RV-11) dropped from real Explorer or pasted from a real screenshot tool, and big files over
  real OneDrive: tests pass files through the file input and a made-up paste.
- Files from other scripts (AS-1) over real OneDrive: a file that is only a placeholder ("online only") is unseen.
- The start cue and clean-up (AU-4) with a real voice and mic: the crop and loudness were only tuned on made-up tones,
  and Chrome's noise reduction switch was only seen being asked for.
- File previews (AP-19) of real camera .mp4/.mov, real Word, PDF and TIFF files: tests use made-up small ones.
- Comments in Write (RV-13) with real OneDrive: a send back by someone else is only simulated by writing its History
  entry in tests.
- Changed since you last looked (RV-15) with real OneDrive and two computers: others' versions are only simulated by
  writing History files in tests; computers whose clocks disagree are unseen.
- Try it with an example (AP-33) in real Chrome/Edge: private storage was only seen in test Chromium.
- Credits and contacts (AP-31) with two real computers and real OneDrive: combining credits saved at once is only
  unit-tested; whether screenplay apps show Fountain's "Credits:" title-page key is unseen.
- Comments in History (RV-6) with real OneDrive: versions and comments from others are only simulated by writing
  their files in tests.
- History's timeline (HI-4a) on a real team's History: only made-up histories were drawn (a same-time save, a merge,
  70 versions, and 150 random ones in unit tests); how a real script's many small saves read as dots is unseen.
- Join Lines (HI-4b) with a second person: only one browser was used, with other people's versions written as
  files. Someone saving while a join is made is unseen (a join saves over the script as a restore does), and so is
  dragging the base's ring by touch.
- Branches (HI-4c, first part) on the real shared drive: one browser only. Two people in different branches at once,
  a branch folder arriving half-synced, and an older open copy of the app beside a branch are unseen. Each working
  copy has its own `status:`.
- Review on the main line (HI-4d, first part): one browser only. Two people sending two branches for review in the
  same few seconds both get through (each saw nothing out yet): the newer send is the one named, and the other
  branch stays "in review" on its own until it is sent back. A branch closed while it is out for review stops
  counting as out only when the script is opened again. The script list's For me lists a branch out for review
  (HI-4h), tested in one browser only.
- Comments per branch (HI-4d, second part): one browser only. An older open copy of the app does not know
  branches' comments: it shows every branch's comments on script.md until it is reloaded. History places
  a branch's comments on the versions of every branch, not only its own.
- A join onto another branch (HI-4c, second part) while someone is typing in that branch: a join saves over the
  branch's text as a restore does, so typing they had not saved to History yet is only in the version before. A
  branch closed while someone has it open: they keep working in it until they open the script again.
- History at scale (HI-3) on real OneDrive with "online only" files: only a made-up 2,000-version script in test
  Chromium was timed; a first visit on a new computer still reads every file.
- The tour's gesture demos (TR-2, 2026-12-12): seen in test Chromium at 1280 × 800 and 1920 × 1080, with reduced
  motion emulated. Not seen: Windows with "Animation effects" switched off for real (Chrome and Edge pass it on as
  reduced motion), a window so short that no second row shows (the drag card should then stay words only), or a
  script whose first row has a video as its first file (its copy loads the film again to show its first picture).
- The example's tour (AP-34) in real Chrome/Edge at other window sizes: only 1280 × 800 and 1920 × 1080 test Chromium
  were seen. Its takes are a made-up voice (Kokoro since AP-61); nothing was heard here, only lengths and loudness checked.
- Tab counts (RV-21) with two real computers: others' versions and comments are only simulated by writing their
  files in tests.
- Smooth scrolling (AP-39) with real camera photos and .mov files on a real computer: only made-up 4000 × 3000
  JPEGs and 4K webm in headless test Chromium were timed; real GPU raster and the user's screen are unseen.
- The script list's memory (AP-40) on the real network drive: only timed with a made-up 10 ms delay per folder call
  in test Chromium; whether SMB's file dates change as expected when another computer saves is unseen.
- Who was here (AP-37) with two real computers on the network drive: others' editing files are only written in
  tests; whether a closing tab (not leaving to the list) gets its "left" file written in time is unseen.
- The storyboard timeline (SB-1) with real takes and camera files: waveforms and the preview were only seen with
  the fake WAV take and made-up SVGs; cut-on-a-word timing without a heard take is an estimate, never checked against a
  real voice; the drawer (SB-4) and its preview on a small real screen are unseen.
- The row panel's picture line (AS-31b): carrying a picture into another place's box or onto "Drop here: own place"
  (and in or out of its Clips on top box, AS-31c) was only driven by the test browser's mouse; a real mouse on Windows, a touch screen and a very full row (a dozen
  pictures wrapping on a laptop) are unseen.
- Dragging along the folded timeline (SB-28) was only driven by the test browser's mouse: a real mouse or trackpad
  (how far a hand moves during a click, against the 4 px that makes a press a drag) and a long script are unseen.
- Cuts timed from the take (SB-8) and words lit (AU-14): Whisper ran here once, in Node on the live site's pinned files,
  on the example's made-up Kokoro takes (good timings); in the browser tests use a stand-in. A real human voice, WebGPU
  vs WebAssembly in real Chrome, and the 150 MB download now made by everyone who records are unseen.
- Hearing waits while playing (PB-16): seen with the stand-in only; whether the freezes in Kiva's readings go is
  for Kiva's next reading. The big example's build-time words were made here in Node (CPU) on its Kokoro takes.
- Resolve / Premiere export (EX-19): seen working in real Resolve (Kiva, 2026-12-17), insets at 4K, 1080p, 720p and
  portrait sized right after KP-67. Premiere was never seen. The subtitle steps (EX-35, File > Import > Subtitle in
  Resolve; drag the .srt to the Project panel then the timeline in Premiere) come from guides, never tried for real.
  Relative media paths may need one relink; the mp4 in the test isn't measured (test Chromium has no H.264), so a real camera video's scale and length in the XML are unseen.
  Your own rate and size (EX-26): an NTSC 23.976 timeline and a 1080 × 1350 sequence were only checked in the XML.
- The news folder (PF-15) on the real network drive: notes, their clean-up and the 2-minute full look were only seen
  in test Chromium with a made-up 10 ms delay; SMB listing a folder of a few hundred notes every 5 s is unmeasured.
- Check fast only with others (PF-16) with two real computers: others are only simulated by writing editing files.
- Away (PF-14) with two real computers on the network drive: the keeper handing over and rejoining as the newest was
  only seen with written files in tests; whether every real input device's movement reaches the page is unseen.
- Eight reads at once (PF-10) on the real network drive: only a made-up 10 ms delay per call was timed; how SMB
  takes bursts of up to ~32 reads (first visit to the list) is unseen.
- Recent History on open (PF-11) on the real network drive: only the made-up folder with a 10 ms delay was measured.
- History on a long History (AR-2): measured only in test Chromium in a cloud container on made-up scripts, never on a
  real laptop or a real script with a long History.
- The list's summary per script (PF-12) with two real computers: a summary matches only if both see the same file
  dates (script.md, takes); whether SMB gives every computer the same dates is unseen.
- History in chapters (PF-13) on the real network drive and with older app tabs open: packing and the 3-day removal
  were only seen in test Chromium (knobs `chapter-size`, `chapter-keep`); a chapter written while another computer
  reads History is unseen.
- Kept folders (PF-17) on the real network drive: a kept handle is trusted until a try in `patiently` fails; that a
  folder renamed or removed and made again on SMB behaves as in test Chromium (handles name a path) is unseen.
- The video export (SB-3) in real Chrome/Edge: only test Chromium's H.264 (software) and Opus were seen, read back
  with ffmpeg; real Chrome's AAC, hardware H.264, real camera .mov/.mp4 clips and a long script's memory are unseen. Since FX-4
  each format is tried on a few frames first; which one real Chrome lands on (MP4 with AAC or with Opus) is unseen.
- Feedback mode (AP-48) in real Chrome/Edge: the issue link was only caught in tests (no GitHub here); pasting the
  copied picture into a real GitHub issue and the `feedback` label (applied only for people who may label) are unseen.
- The policy (SE-1) in real Chrome/Edge with the real speech models: only a tiny ONNX session was seen loading the
  runtime from the app's own files; a real model download under the policy (from the files site since BX-9) is
  unseen in Edge on Windows.
- Dragging the playhead (SB-12) with a real take and a real mouse or touch screen: a take starting part way was only
  played as the fake WAV; nothing was heard here.
- Comments resolved by deleting a row or replacing words (RV-24) with two real computers: only one person's saves
  were seen; notes written while someone else's app reads comments are unseen.
- Dropping files onto a row (AP-52) from real Explorer: tests send made-up drag events; a real drag's outlines and
  dropping a folder or an Outlook attachment are unseen.
- Pasting a picture into a row (AP-54) from real Snipping Tool or Print Screen in Edge: tests put a PNG on test
  Chromium's clipboard and press a real Ctrl+V.
- Write ↗ on contacts (AP-55) with a real mail app on Windows: only the mailto link was checked.
- Notes from several reviewers (RV-28) with two real computers: others' notes are only simulated by writing their files
  in tests; two reviewers sending back at once is unseen.
- Speakers (AP-61) with two real computers: a speaker set while someone else edits is only merged in unit tests; an
  older app saving a script with `Speaker:` lines keeps them as a note (read, not run here).
- The strip as the timeline's scroll bar (SB-18) with a real mouse, trackpad or touch screen in Edge: only test
  Chromium's mouse and keys were used.
- The 5 s give-up on the remembered folder (blank page on Fedora, 2026-11-19): the hang was only faked in tests
  (a permission check that never answers); which call hung on Kiva's Chrome is unseen.
- For IT (SE-8): the browser policies it lists (FileSystemRead/WriteAskForUrls, the guard settings, AudioCaptureAllowedUrls)
  were never set on a real managed Chrome or Edge here; printing it was only seen as test Chromium's page.
- Review's own comment scroll (RV-30) with a real trackpad or touch screen in Edge: only test Chromium's wheel was used.
- The box opening on a selection (RV-31) with a real mouse in Edge: Ctrl+C with the box open was only seen as the
  selection kept, not read from a real clipboard; the first typed key going into the box was seen in test Chromium.
- One player (AU-13) with real takes and a real mouse in Edge: a take alone, line clicks, the dragged playhead playing
  on and one sound at a time were only seen in test Chromium with the fake WAV takes; nothing was heard here.
- Update the sealed app (SE-13) in real Chrome/Edge on Windows: the Save and Open windows, Allow prompts, a remembered
  own file and remove() were faked with private storage in tests; writing over a file:// page's own file, the reload,
  Windows' "Unblock" and a real drop from Explorer are unseen.
- Subtitles from the video (CC-1): only a stand-in hearing a made-up webm was seen; a real video (an .mp4's AAC, which
  test Chromium can't decode) through real Whisper, the 30 s pieces' joins, a long video's memory and speed are unseen.
- Drafts kept (RV-32) in real Chrome/Edge: kept across a reload in test Chromium only; big files on a draft (written
  again on each keep) and a private window (nothing kept) are unseen.
- A clip longer than its row (SB-20) with real camera .mp4/.mov files in real Chrome/Edge: lengths were only read from
  test Chromium's recorded webm (no H.264 here, so the example's .mp4 stops at its row in tests); the preview playing on
  across rows was not seen playing, only its timing unit-tested.
- The plan's click to edit (AP-71) with a real mouse in Edge: the caret's place was only seen in test Chromium
  (`caretPositionFromPoint`), on plain words and bold; a click on an equation lands at the line's end.
- Citations (AP-8) with two real computers on the network drive: a source saved by one shows on the other only when
  its picker opens again (re-read then); two people saving the same source at once is unseen; real Snipping Tool
  pictures pasted as excerpts and the Sources page on paper (only Chromium's print preview) are unseen.
- The wiki (AP-69) with two real computers on the network drive: a page saved by both at once is combined only as
  simulated (plan.md's rule); the list re-reads only on opening or going back. Calculators were seen only with
  made-up HTML in test Chromium; real vibe-coded files (CDN libraries won't load) and the live sandbox headers in real
  Chrome/Edge are unseen until the user tries them.
- The timeline's small copies (PF-19) with real camera photos in Chrome/Edge: only made-up 4000 × 3000 JPEGs in headless
  test Chromium were measured (decoding), where dropped frames were too noisy to compare.
- Files no row uses (AS-3) on the real network drive: `FileSystemHandle.move` was only seen in test Chromium's private
  storage; whether real Chrome/Edge move on an SMB drive (else a copy and delete, slow for big videos) is unseen.
- No duplicate files (AS-4) with real camera JPEGs and Lightroom exports: only made-up PNGs and byte-built JPEG
  segments were compared; a real photo whose metadata differs by more than 1 MB is treated as a new file.
- Saving a comment sooner (PF-20) over Kiva's VPN: only counted folder listings in test Chromium; the real wait is unseen.
- A take kept and tried again (FX-3): Kiva's NoModificationAllowedError on Chrome/Linux was only faked in tests; its real
  cause (a file open elsewhere, or permissions) is unconfirmed.
- Playback speed (AU-15) with a real voice: since AR-5 the browser changes a take's speed itself (an `<audio>` with
  its pitch kept); only a fake WAV take's timing was seen in test Chromium, and how a voice sounds at 0.25× to 4× is unheard.
- Voice-over's export on long scripts (AR-3a): timed only in test Chromium on a made-up 300-take script; not on a real
  laptop, real webm takes or the shared drive.
- Takes in the one player (AR-5): timed and tested in test Chromium on made-up WAVs and on webm recordings made there
  from noise. Never tried: takes recorded by an older Chrome (no length in the file, so a seek to the crop's start may
  be slow or land off), mp3 and m4a takes brought in as files, a gain over 1 and the ride by ear, and the crop's ends
  by ear (they land within about 10 ms now, not on the sample).
- Loading signs (AP-75) on the real VPN and network drive: only reads held back on purpose in test Chromium were seen;
  how often they show for real (over half a second) is unseen.
- Gliding scroll bars (UX-17) with a real mouse in Edge on Windows: only test Chromium's mouse was used; the feel of
  the glide, the bar's width on a real screen (measured from the browser's) and a touch screen are unseen.
- The View panel (SB-24) with a real mouse in Edge: only test Chromium's clicks opened and closed it.
- Editing a video (AS-5) with real camera .mp4/.mov files in Chrome/Edge: only recorded webm clips were seen here (test
  Chromium has no H.264). Reversed clips (PB-12, decoded ahead) with long HD or 4K camera files, the CPU flatten's speed in a long video export, and the
  XML's Time Remap, in point and Crop filter in real Resolve or Premiere are unseen.
- Sliding the cut (AS-8) with a real mouse or touch screen in Edge: only test Chromium's mouse and keys were used.
- Dragging a picture tile between rows (2026-12-07) with a real mouse in Chrome/Edge: headless test Chromium's drag
  carries no file, so the real drag's .webp file was made up in the test.
- Kept picture copies (PF-21) over Kiva's VPN: only a 10 ms delay per call in test Chromium was measured; whether the
  harsh, pixelated look Kiva saw in the asset browser is gone is unseen (headless Chromium drew both alike).
- Videos kept in memory (PF-22) over Kiva's VPN with real camera files: only small recorded webm clips were copied in
  test Chromium; the wait, memory use near the cap and a long script's many big videos are unseen. Since CR-5 only
  the video at the playhead and the next two are copied: whether that is far enough ahead while playing over the VPN
  (a copy must finish before its shot starts) is unseen. Small picture copies now wait for a second without a key or
  click (CR-5): the feel of that on a slow laptop is unseen.
- A collage on its own tracks (AS-9) in real Premiere: Scale and Center are now written as Resolve reads them
  against the picture fitted to the frame (KP-67); Premiere may need "Scale to frame size".
- Text on the exported video (EX-30) in real Chrome/Edge: only test Chromium's canvas was seen; how burned-in subtitles
  read on a real camera .mp4 at 720p, and lit words with a real heard voice, are unseen.
- Allow editing (AP-25) after Chrome really takes back access: tests fake the lost OK; how long Chrome waits is unseen.
- Fields a copy doesn't know (CR-1): a newer copy of the app sharing a folder with this one was only made up in unit
  tests (two more fields); copies from before CR-1 still drop a newer field that comes to them in a change file.
- A Files line's option from a newer copy (CR-1, part 2) was only made up in unit tests; copies from before it read
  such a line as a file that is missing.
- Comment cards drawn only near the list's view (AR-1b): measured and tested in test Chromium on made-up scripts
  (221 and 60 cards); never seen on a real laptop or with a real script's comments. The figures are in perf/ar-1b.
- Sensors across the app (AR-11): seen only in headless Chromium here and on the live site's start. "play: drift",
  "video: drift", "freeze" (long-animation-frame) and "memory" were never read on a real computer, the network drive or
  Edge on Windows; "speech: …" never ran (the models can't run in Claude's container); "memory" every 30 s has no test.
- PB-1 (on-time cuts in the timeline's preview): measured only in the test browser, with the processor slowed 4× and
  the example's small files. Not seen: Edge on Windows, big photos and long HD videos from the network drive, and
  whether the blurry first frame Kiva saw is gone.
- PB-4: Edge's picture-in-picture button and the big preview's jerky resize were never seen here (no Edge; the test
  browser resized smoothly before the change too). Kiva to check both in Edge.
- PB-7 (collage videos move in the export; undecodable videos named): HEVC never decodes in the test browser, so
  whether a phone clip plays on Kiva's computer, or is named as one that won't, is for Kiva to see.
- PB-2 (no gap between rows, two `<audio>` taking turns): measured only in the test browser with made-up takes; never
  heard with real takes from the network drive, nor in Edge.
- PB-11 (the playing preview drawn by Pixi.js on a WebGL canvas): seen only with the test browser's software WebGL
  and small made-up clips. For Kiva to see: that photos and videos no longer show pixelated first, a 4K or phone
  video in the small and big preview, cuts and the blend on a real graphics card, and Edge.
- PB-17 (picture sensors): Kiva read them on their own computer (2026-12-10) and what they flagged matched what
  Kiva saw; read in Edge on the work PC too (2026-12-14). Still unseen: whether faint movement in real footage is
  missed at 16 × 9 cells (PB-22).
- PB-23 (a video handed to the graphics card at the size shown): 4 times faster in the test browser, whose graphics
  card is the processor. Read on the work PC (Erissi, 2026-12-14, hardware accelerated on its Intel graphics): no
  better there (KP-41). Never read on a PC with a
  real graphics card (there it should cost nothing: the smaller copy is made on the card).
- PB-17d (readings on a budget): the work PC's reading (Erissi, 2026-12-14) puts a reading at 9 to 40 ms on heavy
  shots (0.4 to 3 ms on light ones), so there the budget reads only about 8 drawings a second on heavy rows: the
  sensor can't tell a heavy row's pace above that (KP-41). The test browser's readings cost 0.7 ms.
- The big example's interview (BX-14, 2026-12-18) was seen only in the test browser from a local build (rows 15 to 18,
  both clips on top over row 17's forest); not on Windows, not played through in Chrome or Edge, not exported.
- The big example (BX-1, 2026-12-09) was checked only by the app's own parser (19 rows, every named file there) and
  by looking at frames: it was never opened in a browser here, and its zip from the workflow was not seen before it
  merged. Its takes' words are left for the app to hear.
- Settings › Big example (BX-2, 2026-12-09) was tested with made-up files routed in the test browser; the
  download (150 MB then, about 45 MB since BX-24) into real Chrome's private storage, and the deploy step that puts the
  release beside the site, are seen only on the live site.
- Smooth tab switching (TS-1): Write kept while another tab is shown was measured in test Chromium with the processor
  slowed 4×, not on a real work laptop; how much memory a kept 1,000-row Write holds on a real machine is unseen.
- Feedback's picture (AR-10a): a part taller than the window drawn only where it shows, and one copy for both
  pictures, were seen only in test Chromium on the made-up 240-row script; Edge on Windows and a real script are unseen.
- Feedback's outline in a scrolled box (KP-59, issues #846, #849) was checked in Chromium on Linux only, not in Chrome on
  Windows where Kiva saw it.
- Drawing on Feedback's picture (AP-78) was tried with a mouse in Chromium on Linux only: not with a touchpad, a pen or in Edge on Windows.
- Feedback's picture of the comments beside the script (issue #779) came out blank in Edge on Windows; never blank in
  Chromium here. Now a scrolled panel is pictured where it is scrolled to, and a blank picture is drawn again once,
  then refused. Whether Edge now draws it is unseen.
- The timeline preview's first cut (AR-10l): measured only in test Chromium with software WebGL, where starting Pixi
  slows the photo's decoding beside it; on a real graphics card both are likely quicker. The renderer started ahead
  in a quiet moment was seen only with a 1.5 s pause per tour step added by hand (the speed run clicks too fast for one).
- PB-13 (an undecodable video no longer asked to play every frame): seen with random bytes and HEVC in test
  Chromium; not which of Kiva's files on that collage row Chrome couldn't decode, nor a new speed reading after it.
- BX-9 (the files site): the app fetching the speech models and the big example from https://p2p-files.kivamccr.xyz/
  was tested with the test browser's routes only; Follow my voice and cuts on a word on the live site, after the
  move, wait on Kiva's computer.
- The export asking for the graphics card (PB-6): test Chromium has no card, so the card's failure and fallback were
  faked; whether Chrome or Edge on Kiva's computer takes the card, and how much faster the export is, are unseen.
- The published video (YT-1a): the page, Publish and Unpublish were tried by one person in test Chromium. Two people
  typing on the page at once (each keeps the fields they changed) is held by a unit test only, never seen on two
  computers; someone else's change shows only when the page is opened again or at your next save. Saving video.md
  on the Windows network drive is unseen.
- The published video on the list (YT-1b): seen in test Chromium with made-up scripts.
- The lock on a published script (YT-1c): seen by one person in test Chromium. It is a lock in the page, not in the
  folder: a copy of the app from before YT-1c, an edit of script.md by hand, or a page open on another computer
  that has not yet seen the new status (up to its next check) can still change a published script. Two computers,
  one publishing while the other types, were never seen. Anyone can Unpublish.
- The playback guard (RL-2, 2026-12-11, playguard.spec): its ceilings come from CI's runner (no graphics card) and
  made-up 720p clips, not real footage on a real card. It does not catch PB-18 coming back: undone, that stand no
  longer showed in the test browser (pictures.spec's PB-18 test checks the frame is asked for instead).
- Claude's plugins (2026-12-11): the PixiJS and Svelte plugins installed and enabled from `.claude/settings.json` by
  the plugin command, but a new cloud session picking them up on its own was not seen.
- A paused video in the preview copied on 7 frames instead of 30 after a load or a seek (AR-1c, 2026-12-11): seen
  only in the test browser, with made-up 720p clips. That it never stays black on a slow real computer (the reason
  for copying more than once) was held by the test only, with the browser's frame callback switched off.
- Video stills, the Edit window's filmstrip and the export's video pictures read by Mediabunny (RL-1, 2026-12-11):
  seen only in the test browser (WebM and the example's .mp4). Real camera files on the work PC in Edge (H.264, HEVC
  from a phone, a turned phone video) were not tried; one WebCodecs can't decode falls back to the old seek.
- The Edit window measured (AR-4, 2026-12-11): only in the test browser, with no graphics card, on the big example's
  4K clip and its reversed raindrop. The filmstrip's stills now come from a worker (freezes while it fills, slowed 4×:
  12 to 2-6). On a real graphics card drawing a frame is cheap, so the freezes may never have shown there; and in the
  worker the strip may fill later than it did on the page. Kiva opening Edit on the 4K clip with the sensors on says.
- Double-click to edit a name (AR-7a, 2026-12-11): seen only in the test browser. Not seen: a link opening in a
  new tab after the 260 ms wait in real Chrome or Edge with a pop-up blocker on, and how the wait feels with a slow
  double-click (Windows allows 500 ms: a slow one opens the link, then edits).
- Equation helpers (EQ-1, 2026-12-11): seen only in the test browser. Not seen: MathLive's symbol keyboard and its
  menu in Edge on Windows, typing in its field with a real keyboard (the tests set its value), and how the strip under
  a cell sits over the row below on a small laptop screen.
- The equation box (EQ-3, 2026-12-14): seen only in the test browser. Not seen: the ☰ menu closing on a real touch
  tap, and the script scrolling up above MathLive's keyboard in Edge on Windows (on a touch screen it opens by itself).
- Right-click menus (AR-7b, 2026-12-11): seen only in the test browser. Not seen: Shift+right-click giving the
  browser's menu in real Chrome and Edge on Windows (a test can only see that the page left the click alone), and
  the keyboard's menu key.
- Stills after a deploy (CR-12, 2026-12-11) and the "New version" notice (KP-11, 2026-12-11): a tab left open across
  a real GitHub Pages deploy was never tried; the tests make the old build's files 404 by hand, and the tab coming
  back into view is a made-up event; Pages' CDN holding the old entry file (hence the check's `?v=`) was reasoned, not
  seen. A take whose restart is refused was also made up (a rejected play()), and so was
  one that never settles (a play() that never answers, given up on after 2 s): whether 2 s is enough for a real
  device switch on Windows was never seen.
- Carrying rows and files (AR-7c, 2026-12-11): seen only in the test browser, with a mouse. Not seen: a real hand's
  hold (450 ms) and how the ring feels, the page scrolling at its edges while a row is carried through a long script
  (rows far from the screen are empty boxes until near), a touch screen or a pen, and a film's tile carried by its
  name strip.
- The speaker list, wheel zoom and join signs (AR-7d, 2026-12-11): seen only in the test browser, with a mouse. Not
  seen: a real mouse wheel's feel (how the 400 ms pass-through and three steps a second feel), a trackpad's pinch
  (Ctrl+wheel: it zooms braked too) and two-finger sideways swipe, Edge on Windows, and the speaker list with a
  screen reader.
- Equations in the exported video (EQ-2, 2026-12-11): seen in the test browser's preview and export frames on Linux.
  Not seen: a full export in Chrome or Edge on Windows (KaTeX's fonts inlined into the picture there), and how a very
  tall equation (a matrix) looks over a real video.
- The ⋯ helper and the keys under the row (HP-1, HP-2, 2026-12-11): seen in the test browser on Linux with a mouse. Not seen: on Windows in Chrome or
  Edge, with a pen or a trackpad, and how it feels on a real, long script while scrolling with the wheel.
- A helper's first-time intro (HP-8, 2026-12-11): seen for the ⋯, the row's keys, the wheel's words and the row's grip in the test browser. Not seen one by one: the file grip, the pencils, the speaker's ▾ and History's join sign (the same card on another selector), or any of it on a touch screen.
- The welcome (HP-7, 2026-12-11): seen in the test browser at 1280 px. Not seen: over a real folder's script with unsaved typing when Take the tour is clicked (it closes the script as See the example does), on a small window, or the return after a real week away (the tests write the days).
- Learning mode (HP-6, 2026-12-11): the days are written by the tests; nobody has yet used the app for real across days, weeks or a two-month gap. Fading was seen for the ⋯ and the row keys; the other helpers' counts are one line each, not each seen.
- The speaker's ▾ and the wheel words (HP-5, 2026-12-11): seen in the test browser at 1280 and 1920 px wide. Not seen: the timeline's line on a narrower window with every control showing (the words are cut with … there), or on Windows.
- "Hold to move" and the faint row grip (HP-4, 2026-12-11): seen in the test browser with a mouse. Not seen: a finger or pen hold on Windows, and
  whether the words sit clear of a finger.
- "Drop here" on every row (HP-3, 2026-12-11): tests send made-up drag events, and the Settings picture was dragged with the
  test browser's mouse. Not seen: a real file dragged from Explorer over a long script, or over the Settings picture.
- Docking the side panels (DK-1, 2026-12-11): seen in the test browser with a mouse at 1280, 1500 and 1600 px wide. Not seen: a finger or pen carrying a tab on Windows, or a very narrow window with a panel grown on each side.
- History's timeline zoom (HI-6, 2026-12-11): seen in the test browser with a mouse wheel and mouse drags. Not seen: a
  trackpad's pinch and two-finger pan, a touch screen, or Edge on Windows.
- Saving a lesson (WL-1, 2026-12-11): seen in the test browser on a made-up folder. Not seen: two computers saving a lesson from the same comment at once on the network drive (each writes its own page; the bookmark shows the one read last), or a lesson saved on one computer showing on another before its comments list is opened again.
- Live Markdown on wiki pages (LM-1, 2026-12-11): seen in the test browser with a mouse and keyboard. Not seen: Edge on
  Windows with its spell check and IME, a wiki page edited on two computers at once, or a very long page.
- Wiki tables as a grid (LM-4, 2026-12-23): seen in the test browser with a mouse and keyboard at 1280 px. Not seen:
  Edge on Windows, a touch screen dragging a row or column, a very wide table in a narrow panel, or a table typed in
  on two computers at once (the lined-up columns change every row of it).
- Live Markdown in the plan and comment boxes (LM-2, LM-3, 2026-12-11): seen in the test browser only. Not seen: Edge on
  Windows, a screen reader in the box, or two people typing in one plan at once.
- AS-12 (a sequence inside a collage), part 1: tested in the test browser with coloured pictures and one made-up
  clip. Not seen: Kiva's real clips (4K, HEVC, slowed or reversed) taking turns beside another video, where each cut
  inside a place starts a second player for the video that carries on; the picture sensors' reading of such a row.
  A hold after such a row (each picture timed from its own turn) has no test.
  Parts 2 and 3 (the exports): seen in the test browser's video preview with coloured pictures, and in the plan's
  unit tests. Not seen: such a collage in Resolve or Premiere (a track per place, or a PNG per stretch), or a real clip
  carried on over a cut in the made video (its frames were not read back).
- Reuse a file, several at once (AS-11): ticking, Shift+click runs and dragging a file within its row were seen only
  in test Chromium with the mouse; a copy failing part-way on the real drive is unseen (and see KP-13).
- Video previews in Reuse a file (AS-15, 2026-12-11): stills, length and skimming seen only with small made-up clips;
  real 4K, HEVC and .mov files on the network drive are unseen (KP-6).
- Branches (HI-4i to HI-4k, DK-2): flags following a joined row, Split Off from a dot or the newest save, and a tab
  taking on its new side's state were seen only in tests on one computer (KP-4).
- The files site's Publish started by each Deploy (KP-8, 2026-12-11): a real deploy with `FILES_PUBLISH_TOKEN` set,
  and the wait for a new pin, are unseen until the next pin.
- The carrying library fetched after the start (AR-7e): a first carry on the work PC's network, and a tab left open
  across a real deploy, are unseen; only test Chromium with the file held back or refused.
- AR-8 (2026-12-12): the one look for messages and the Settings list with Find a setting were seen only in the test
  browser on Linux. Not seen: Edge on Windows, the sealed file's own messages (the link note, the update window), and
  the print, review and assets choices travelling through `settings.json` in a real folder on this computer.
- Turning and cropping a picture (AS-6): never tried with a real phone photo whose file says it is on its side (the
  browser turns such a photo upright itself; tests use a plain BMP), nor a big camera photo on the work PC. The zip's
  `name-edited.png` never opened in real Resolve or Premiere.
- Recording a row while the take before is still being saved (KP-26, 2026-12-12): seen only on the test browser's
  made-up folder, where a save takes milliseconds. Not seen: the work PC's network drive, where saves are slow enough
  to overlap for real, nor stopped takes' saves going one after another there.
- A skim's stills (AS-14a, AS-14b, 2026-12-12): timed only in test Chromium on the 13-script set; the first moment's
  0.3 to 0.6 s on the work PC's network drive with real 4K and HEVC clips is unseen (KP-6).
- A half-typed reply carried to the other side (DK-3, 2026-12-11): seen only in the test browser with a mouse. Not
  seen: Edge on Windows with its spell check, or an IME holding a word mid-composition when the tab moves.
- Plugins (PL-1a, 2026-12-12): seen only in test Chromium with a made-up app. Not seen: a real open-source app
  someone else published (many load libraries from a CDN, which the locked box refuses, or need bundling into one
  file), a big one (tens of MB posted to the frame), Edge on Windows, the network drive, and two people adding the
  same plugin. The locked box's WebRTC gap (KP-31) was seen to exist in test Chromium (a peer connection gathered a
  candidate inside the box); no real leak was attempted.
  In the box pop-ups and `alert`/`confirm` do nothing (its Download is caught since PL-1b); an app that
  relies on them looks broken until then. A folder that can't be read lists as "no plugins" rather than saying why.
- A plugin from one zip (PL-3, 2026-12-18): seen only in test Chromium with made-up zips built by fflate. Not seen: a
  real GitHub "Download ZIP" or a zip made by Windows' "Send to › Compressed folder" (other zip makers, Unicode
  names), a big zip near 50 MB, Edge on Windows, the network drive.
- Drawing on a frame of the preview (DR-2, 2026-12-18): seen only in test Chromium, with a made-up drawing plugin and
  with the real Sketch on a photo row. Not seen: a frame of a real video part way through (the copy is the same
  drawing the preview makes, but only a photo and a card of words were looked at), a clip on top or a splat in the
  frame, a flattened clip on top (it is copied by its outer box, not flattened), an upright video (Sketch's pane is
  16:9, so the frame sits in the middle of it), a computer with no WebGL, Edge on Windows, a real stylus. The words
  over the preview and a clip on top's white edge are not in the picture, on purpose.
- Sketch's Save clip and see-through clips on top (DR-3b, 2026-12-23): seen only in test Chromium (its software VP9
  encoder and decoder). The clip was read back with ffmpeg (three frames, each drawing in its place, see-through
  around it); the preview and Export › Video's preview and Play were read by their colours with a small made-up
  clip. Not seen: the saved MP4 opened in a player with a see-through clip in it (it is drawn by the same code as
  Play), Edge on Windows and its hardware encoder, a long film (hundreds of frames), text and filled shapes in a clip, a see-through clip slowed down (its frames are mixed by their shares), cropped or flattened; the black box may show
  for a moment the first time a paused preview lands on a clip not yet read. Known: a
  see-through clip played backwards gets a black ground (lib/backwards.ts); its tile in a row and in Assets shows it
  on black; the Storyboard page and the Resolve / Premiere zip treat it as any video; the clip is always 16:9.
- Sketch's two menus, frames and onion skin (DR-3a, 2026-12-23): seen only in test Chromium, drawn with a made-up
  mouse. Not seen: a real stylus drawing frame after frame, a long film (hundreds of frames, or heavy frames: every
  frame is in the one saved PNG), a frame drawn over a real video's still, Edge on Windows, a small window (the strip
  scrolls sideways). Known: Undo does not reach back into another frame; a saved film opened in plain Excalidraw
  shows the one frame, the others in it unseen; Excalidraw's own toolbar can't take a button, so Polygon sits at the
  top right.
- Sketch, the drawing plugin, and full screen for plugin windows (DR-1, 2026-12-18): seen only in test Chromium,
  locally and on the live site, with a pen made up through Chromium's own input (pressure rising along a line). Not
  seen: a real stylus or tablet (Wacom, Surface pen), touch, Edge on Windows, the network drive, a big photo handed
  in, Esc leaving full screen (only the button was tested; the browser handles Esc itself). A test presses Esc in
  full screen and the window stays, but headless Chromium never leaves full screen on Esc as a real one does.
- UI-2's Inter (2026-12-12): seen only in test Chromium on Linux. Unseen in Edge on Windows (where Segoe UI showed
  before), in print, and in the sealed file opened from disk (it carries every subset, about 0.3 MB more).
- A file in and out of a plugin (PL-1b, 2026-12-12): seen only in test Chromium with made-up tools (a drop zone, a
  file box; a blob link clicked, a data link sent a click as FileSaver.js does, a link in the page). Not seen: a real
  published app (one that reads the drop from `dataTransfer.items`, wants a real pointer place, or saves through the
  save picker won't work), a photo of tens of MB, Edge on Windows.
  A plugin can offer a file with a program's ending (`.exe`, `.lnk`, `.html`): the whole name shows before Save and
  the site never runs it, but it would sit in the shared folder. The row number on the offer is the one at hand-over
  (rows added above since aren't counted; the file still lands on the right row).
- A plugin reading the words and suggesting (PL-1c, 2026-12-12): seen only in test Chromium with a made-up app and
  adapter. Not seen: a real published app worked by an adapter, Edge on Windows, a long script (hundreds of rows in
  one message), two people running the same plugin on one script (each can add its 30 suggestions). A plugin's
  suggestions are files in `.studio/comments/` written without a click, in its name; rejecting them is by hand, one
  at a time. Leaving the Plugins tab for Comments ends the app (it starts again on coming back).
  An adapter runs before an app's module or deferred scripts: never tried with a real bundled app.
- Phone photos in every upload (FT-2): seen only with a made-up HEIC in test Chromium. Unseen: a real iPhone HEIC
  (a large one, a Live Photo, one with depth data), a HEIC dragged in from Windows Explorer or pasted, Edge, and how
  long a 48-megapixel HEIC takes to convert. A HEIC already in a script's folder from before stays one.
- The first real plugin (PL-2, 2026-12-13): a 4.5 MB photo editor made as a Claude artifact, unchanged, with a
  12-line adapter for its Save. Seen in test Chromium, locally and on the live site: a row's JPG handed in, edited
  (WebGL2), its export caught and saved as a new file on the row. Not seen: Edge or Chrome on Windows, the network
  drive, a photo of tens of MB, camera RAW (without its WebAssembly reader, which the box can't load as files, it
  shows only the camera's preview JPEG).
- Pictures in Credits (ME-3): seen only with made-up pictures in test Chromium. Not seen: a second computer showing a
  helper's picture, or someone choosing their own in the same moment a helper adds one on the real shared drive.
- Your picture (ME-1b): seen only with a made-up picture in test Chromium. The user's phone .jpg "loaded but wouldn't save" (2026-12-13); it was
  not reproduced here (photos up to 108 megapixels read fine in test Chromium), so the fix (read once, by what is
  inside) waits on the user trying that photo again. Unseen: a real phone photo (its EXIF turn), a real iPhone HEIC
  (a made-up one converts in the test), a file chosen straight from a phone or a syncing folder, two fingers on a
  touch screen, Edge, and a team of many pictures on the shared drive (each person's file grows by
  about 5 KB a change).
- Your name and colour (ME-1a) on the real shared drive and a second computer: seen only in test Chromium with its
  stand-in folder. Unseen: a teammate's computer showing the new name and colour (it reads the people when the folder
  opens, so an open script shows them on its next open), "Is that you?" on a real second computer, the colour picker
  in Edge, and the sealed file. Known and left: a script's credits and its `authors` line keep the earlier name until
  the credit is added again or that person next saves; a second person who types a renamed person's earlier name
  writes under that person's name until they answer "Is that you?" (closing it asks again on the next load). A new
  name is refused when someone wrote under it in a script read this visit; someone who only wrote in a script not
  opened this visit, with no file among the people, is not seen, and taking their name would join the two.
- A calculator's picture into the files (WK-1, 2026-12-13): seen only in test Chromium with made-up calculators and
  the example's. Unseen: Take a picture in real Chrome and Edge on Windows (the box draws itself with
  modern-screenshot, handed a frame with no window: lib/sandbox.md), and on a large calculator (every style of every
  part is copied, so thousands of parts may take seconds). Not in a picture: a video's frame, a WebGL canvas that
  doesn't keep its drawing, what shows only on hover. Replace on the real shared drive with two people in the same
  script or page at once: the swap is an ordinary save, tried only on one computer. A calculator built by an
  assistant from the brief: the brief was written from the box's rules, not yet tried on a real assistant's output.
- SB-29 (a long clip stops by default): a copy of the app still open from before the change reads a row with no clip
  choice as running on, so for a teammate who hasn't reloaded, "Stop at the row's end" saved by the new app shows as
  running on until they Reload. Older History versions that relied on running on now play and export as cuts. Only
  reasoned about; not seen on two computers.
- Quick-add in Assets (AS-18, 2026-12-14): a real drag from Explorer onto a note or a missing file, and the real file picker,
  in Chrome or Edge on Windows, were only simulated (tests hand the files over); a big video copied over the real
  shared drive was not timed.
- Fit the row (AS-20, 2026-12-14): a fitted clip's Time Remap was checked in the export's XML only, never opened in
  real Resolve or Premiere; the speed following a real re-recorded take was tested with stand-in lengths. Copies of the
  app from before AS-20 don't know `fit row`: they play the clip at 1× and drop it when its edit is next saved.
- Row lengths set by hand (SB-30, 2026-12-14): an overridden take (cut short, or with silence after it) was checked in
  Play and the export's timing in tests only, never opened in real Resolve or Premiere; the drag edge was tried with a
  simulated mouse, not a real one on Windows. Copies of the app from before SB-30 ignore `lasts` and `silent rows`
  until they Reload. The Scripts list's length for a script doesn't count hand-set lengths or the silent-row default.
- Our spell check (SP-1a and SP-1b, 2026-12-14): seen only in test Chromium on Linux, never in Edge on Windows, where Edge's
  own checker ("Microsoft Editor") might still draw over our boxes if it ignores `spellcheck="false"`. Harper's first
  download (about 8 MB) was never timed on the work PC, and two people adding words to one script at once was never tried.
  A right-click on a misspelled word (KP-124, 2026-12-30) was seen in test Chromium only: Windows opens a menu as the
  button comes up, Linux as it goes down.
- The MP4 matching the timeline (KP-37, 2026-12-14): checked by a unit test against the preview's own function and a
  test-Chromium MP4 read back; not watched side by side in Edge on Windows with Kiva's scripts. A clip Edge can't
  decode is still drawn still (named on the page). The Resolve / Premiere zip's in-point for a covered clip was
  checked in the XML only.
- Deleting a version or an empty branch (HI-9, 2026-12-14): checked in test Chromium on a pretend folder. Not seen on
  the Windows network drive, where removing a version file another computer has open may be refused (the page then
  says it couldn't be deleted), nor with a second person watching History while it goes.
- The inset clips stacked on the Pictures track (AS-26, way A): seen only in test Chromium with a mouse and a test
  touch screen (a tap); never on a real touch screen, nor in Edge on Windows, nor with a drawer so full that it
  scrolls on a small laptop screen (the tiles are held still by moving the drawer's scroll while the stack opens).
- Several insets at once (AS-25): the MP4 and the Resolve / Premiere XML with more than one inset track (a track for
  each place) are held by unit tests only; no real file was exported and watched, nor opened in either app. A place
  set by hand was dragged in Chromium with a mouse only (no touch screen, no Edge on Windows).
- The inset track (AS-22): its video track in the Resolve / Premiere XML (scaled and moved into its corner, as a stacked
  collage's picture) was never opened in either app. An older copy of the app reads an inset clip's file as one more
  picture in its row's sequence (it keeps the `inset` part as typed). The preview shows an inset picture without its
  turn or crop (the video and the zip draw them). Seen only in test Chromium, not yet with real clips on the work PC.
- Uncapped clip speed (AS-24, 2026-12-14): past 16× or under 1/16× the preview steps a paused video by seeks, seen
  only on a small test webm in test Chromium. How smooth a real 4K camera file looks stepped at 40× on the work PC,
  how long the MP4 export takes decoding every frame of a long cut at 100×+, and Resolve / Premiere's Time Remap past
  400% are unseen.
- The page held still behind windows (PW-1, 2026-12-14): seen only with test Chromium's wheel. A real mouse wheel and
  a touchpad's two-finger scroll in Edge on Windows, over Reuse a file's list and the dimmed page, are unseen.
- Which window sits on top (LY-1, 2026-12-14): windows and the big view drawn at the page's top level, and the big
  preview kept clear of side panels, seen only in test Chromium at 1280 × 800. Unseen in real Edge on the work PC, on a
  very narrow window with both sides open (the preview's room can shrink to its smallest), and with the Feedback
  panel open over a window.
- KP-43 (2026-12-15): Ctrl+Z straight after a take shows was seen to undo it only with slow reads simulated in test
  Chromium; unseen on the real shared drive in Edge on Windows.
- Preview drag and handles (AS-30d, 2026-12-16): clips on top and collage places dragged, picked, sized by corner and
  middle handles and snapped, seen only in test Chromium with a mouse at 1280 and 1440 wide. Unseen: Edge on Windows, a
  touch screen or pen, a high-DPI screen, and the small docked preview (its handles are tiny). Resolve / Premiere
  placing a box at S/M/L/Full is unchanged code (a box set by hand), not opened in either.
- The `place` word (AS-30e, 2026-12-16): a copy of the app from before it, still open on another computer, keeps a
  `place …` part as text it doesn't know, so that row shows no collage places, cuts or clips on top there until the
  page is reloaded. Seen only in tests; two computers on the shared drive not tried.
- Steady drawer and the clips on top closing only when asked (KP-55, 2026-12-16): tiles measured still frame by frame
  in test Chromium at 1280 × 720 and 1600 × 900 only. Unseen: Edge on Windows with display scaling, a slow work PC
  (the drawer's growth and a short page's pin settle a frame apart there too), a touch screen.
- The drawer that only follows along (TL-2c, 2026-12-21): its height, the one line and the jump to Full were seen in
  test Chromium on Linux only (1280 × 800 and 1600 × 900). Unseen: Edge on Windows with display scaling, a small
  real laptop screen, a touch screen (a tap on a clip on top's strip opening Full).
- Use as (AS-31a): the right-click on a box on the big preview was only checked in code, not by a test or by hand; the swap was seen only in test Chromium on Linux, never on the work PC.
- Several files at once (AS-32): seen only in test Chromium on Linux; the Windows file picker with several files picked
  and Reuse a file on the real shared drive not tried.
- Duplicate comments (CM-9, issue #778): the cause found (a write that reports a failure after the file landed, then
  a retry) is from reading the code; the real script's `.studio/comments` was never seen, and the failing close was
  only simulated. If duplicates come back, that folder (zipped) would show another cause.
- The storyboard (BD-1) printed only in test Chromium (page.pdf and a replaced window.print): never seen in Edge's real
  print window or saved as a PDF on Windows, nor with a long script (many video frames decoded before the window opens).
- The timeline's Storyboard layout (BD-2) was seen only in test Chromium: never a long script's board (dozens of videos
  decoded one after another) on the work PC, a double click with a touchpad, or Edge's print window from it.
- The timeline's Full and Big preview (TL-1) were seen only in test Chromium at 1280–1440 px: not in Edge on Windows
  with its scaling, on a small laptop screen, with a non-US keyboard (the ` key is read by its place, under Esc), or
  on a touch screen.
- Full's ⤢ (TL-3, Big preview made Full's grown preview) was seen only in test Chromium at 1280–1440 px, like TL-1.
- A screen or window whose file fails to fetch (lib/lazy.ts, the 2026-12-17 audit) closes and says so: covered by unit
  tests only; a real dropped connection or a deploy mid-session was never seen.
- Stitches (SW-1a, 2026-12-17): a copy of the app from before them keeps a stitched clip's part whole as text it
  doesn't know, so that clip shows nowhere there until reloaded. A clip that keeps its speed and runs out before its
  end stitch holds its last frame in the preview and the MP4 (checked in code, not by eye); in the Resolve / Premiere
  XML it simply ends early. A fitted clip's speed in Resolve and Premiere was only checked in the XML's numbers.
  Word times are estimates until a row's take is heard, so a stitched clip moves when the row is first recorded.
- Stitching on the timeline (SW-1b, 2026-12-17): clicks, drags onto a word or a row's edge, double-click and Ctrl+Z
  seen only in test Chromium on Linux at 1280 px; not in Edge on Windows, on a touch screen, or with a long script
  zoomed out (words then thin out to row edges and clip ends). A video's speed when fitted was not watched by eye.
- IM-3 row links: a link pasted in Teams and opened from there (a new tab or the open one, in Edge) was not tried; tests open it in the same tab.
- KP-82 menus (2026-12-18): the top bar's ⋯ and ? as `role="menu"` with ↑ ↓, and Export / Share as a dialog, were heard by no real screen reader (NVDA, Narrator); only their roles and keys are tested in test Chromium.
- Gaussian splats (GS-1, 2026-12-18): seen only with a made-up splat of 3,000 points (two coloured balls) in test
  Chromium on Linux with no graphics card (drawn by the processor, a few pictures a second). Never seen: a real
  captured splat (.spz from a phone app, World Labs, Polycam), a 20–300 MB file on the shared drive (it is read
  whole into memory), speed on a real graphics card, Edge on Windows, or .sog, .splat and .ksplat files (only .ply was
  tried; Spark reads them all). Many real captures are upside down in their own file; GS-4's Turn it over was tried
  only on the made-up splat turned half a turn (never on a real capture). GS-3: the saved video's moves were checked by their frames' sizes
  in the file (moving frames ~4 kB, held ones ~60 B), never watched; the Export page's still preview and the
  storyboard still show the start view at 16:9, and a splat in a collage stays still in the video.
- KP-89 (2026-12-19): Kiva's own capture (a 10 MB .ply of 43,000 splats with colour by direction) now draws in the
  Edit window, tile, preview and the saved video in test Chromium (its MP4 frames were looked at), but the fix was not
  yet seen on Kiva's computer (Lydia, Chrome, a real graphics card). Reading the file takes ~0.2 s; the wait is the
  drawing, timed only without a graphics card.
- Search every script (IM-2) on the real network drive with a full folder: the first word typed reads every script.md
  (four at a time); only made-up folders of three scripts were tried. How long that first look takes there is unknown.
- Word pages (EX-32): drawn only from made-up Word files and the example's glucose-notes.docx in test Chromium on
  Linux, where Word's fonts aren't installed (a stand-in font draws them). Real Word files from the team (pictures,
  tables, headers, many pages), Edge on Windows with Office's fonts, and the speed of a first preview on the work PC
  are unseen.
- Repeat (AS-21) in real DaVinci Resolve and Premiere: only the XML (the clip placed again per round) was checked.
  Find a loop was timed only on made-up test clips: how long a long 4K video takes on the work PC is not known.
- The player bar (PX-1, PX-2, 2026-12-19): seen only in test Chromium with made-up WAVs and short WebM clips;
  full screen (PX-3) seen only in headless Chromium: not on a real screen, a second monitor or Edge; not heard, not tried on Edge,
  Windows or with a long music bed on the shared drive (the waveform reads the whole file first).
- Play in Export › Video's preview (EX-36, 2026-12-19): drawn live, seen only with the small example in test
  Chromium (no H.264 decoding there); how often a long 4K script skips frames on the work PC, and its sound in Edge, unseen.
- The Assets tab as an asset browser (AS-37b, 2026-12-19): seen only in headless Chromium with the example's small
  files. Not seen: real photos, long videos (the skim) and sound (the waveform) in the tab on Windows in Chrome and
  Edge, a script with hundreds of files, and the tiles' width on a small laptop screen.
- Each person's comment colours (ME-2) in Edge on Windows and with real people's picks: only test Chromium drew the
  marks (the stylesheet made for them, under the site's policy), with three made-up people.
- Upload a thumbnail (YT-2) on Windows: the file picker and a picture dropped from Explorer onto Choose the thumbnail
  were only seen in test Chromium (a made-up picture set on the hidden input, a made-up drop).
- The three small examples (BX-24, 2026-12-29): seen only in test Chromium. Follow One Raindrop and Why Is the Sky Blue?
  were not played through with sound in Chrome or Edge on Windows. The big example's lighter footage (960 px wide) was
  compared in stills only, not watched playing.

- Shared pictures (TS-4, 2026-12-21): seen only in test Chromium with small made-up pictures; how much faster switching
  feels over the real shared drive, and memory use on a script with hundreds of pictures, were not checked.

- Thumbnails for every asset (AS-38a, 2026-12-21): a ProRes .mov was a 16×16 one made with ffmpeg; a real camera's
  ProRes or HEVC .mov on Windows (where Chrome may decode HEVC), and a PDF in Reuse a file on the shared drive, were not seen.
- PowerPoint and web page thumbnails (AS-38b, 2026-12-21): seen with the example's small deck and made-up pages in
  test Chromium; real decks (charts are left blank, fonts are the computer's own), long pages, and a splat tile on a
  real graphics card were not seen.
- HEIC, Photoshop, Keynote, Illustrator thumbnails (AS-38c, 2026-12-21): seen with a made-up HEIC, a tiny PSD written
  by ag-psd, a zip standing in for a Keynote file and a bare PDF named .ai; real files from an iPhone, Photoshop,
  Keynote and Illustrator were not seen.
- A real Keynote or PowerPoint deck's saved picture read in place (KP-99, `zipPart`, 2026-12-23) on the network drive,
  and a deck over 4 GB (zip64, not read): only small made-up zips in tests.
- History's player (HI-7, 2026-12-23): seen in tests with made-up takes and the small example on the live site; not
  with real takes on the network drive, nor an old version whose videos have since been replaced or deleted.
- Write folding columns beside one open panel (KP-111, 2026-12-23) with Windows' 17 px scroll bar: the width is read
  without it (`clientWidth`), but only seen in headless Chromium, whose scroll bars take no room.
- Screen with an assistant (WL-2f, 2026-12-28): seen in the test browser with a made-up answer typed by hand, and on
  the live site's example. Not seen: a real assistant's answer (whether it keeps to the asked lines, quotes the
  row's words exactly and names lessons by their codes), a script long enough to pass an assistant's limit, or an
  answer pasted on one computer showing on another (the newest goes by each computer's own clock, so one running
  behind could lose to an older answer).
- Learning from an assistant's notes (WL-5, 2026-12-28): seen in the test browser with made-up notes. Not seen: whether a
  real assistant leaves alone what was set aside, or goes quiet on things that matter; a note resolved on one computer
  folding on another; the first read of every script's set-aside notes on the network drive (not timed).
- Applies, Doesn't apply and why (WL-7, 2026-12-29): seen in the test browser with made-up lessons. Not seen: what a
  real assistant does with the reasons, two computers answering the same card, the shared drive.
- The team rulebook (WL-6, 2026-12-29): seen in the test browser with a made-up answer typed by hand; in the experiments
  a stand-in assistant wrote good rules from made-up comments. Not seen: a real work assistant's answer to the copy,
  the first read of every script's comments on the network drive (not timed), two people updating it at once.
- Rewording a suggested rule, its "Not when" and the comments' popup (WL-9, 2026-12-30): seen in the test browser only. Not
  seen: Edge on Windows, whose dropdown is drawn by Windows; whether the five common exceptions are the team's.
- An answer pasted as one block (WL-8, 2026-12-30): seen with made-up answers. Not seen: a real assistant's block, which
  may run its entries together in a way not thought of.
- Rules for the rules (WL-10, 2026-12-30): seen in the test browser with made-up picks and a made-up answer. Not seen: a
  real assistant's instructions, whether they lead to rules people keep more often, two people updating them at once.
- Working while the drive is down (LF-2b, LF-2c, 2026-12-28): seen in the test browser with a folder made to fail. Not
  seen: a real network drive going (Windows may hang for a while before it says so), whether Edge asks for its OK to the
  folder again after an outage or when it opens during one (the first screen may then ask for a folder it can't open),
  two tabs or two computers coming back at once, and two people naming an official version alike ("r3") meanwhile.
- The Published video page locked while the drive is down (KP-119, 2026-12-29): seen in the test browser with a folder made
  to fail. Not seen: a real network drive going while someone types there (a drive that hangs is asked after 8 s), and two
  computers changing the same title around an outage.
- Scripts kept on this computer (LF-2a, 2026-12-28): seen in the test browser only. Not seen: how long the first copy of
  a script with a long History takes on the network drive, and whether it slows the opening it follows.
- Discard assistant's notes (WL-4, 2026-12-28): seen in the test browser. Not seen: notes discarded on one computer
  going from another's open list; an Undo the drive refuses (as with every Undo of a `.studio/` file, nothing says so).
- The wiki's Lessons (WL-3, 2026-12-28): seen in the test browser with made-up lessons. Not seen: Kiva's own lessons on
  the shared drive (one changed by hand shows as text), a real page of 20 rules.
- The words Past lessons' cards are about marked in the rows (WL-2e, 2026-12-28): seen in the test browser with made-up
  notes. Not seen: how often a real assistant's quoted words can be found (one that quotes part of a word marks nothing).
- Wiki pages in Screen with an assistant (WL-2g, 2026-12-28): seen in the test browser with made-up rules. Not seen: how
  well a real assistant keeps to a long list of rules, or skips the ones it can't judge from words; a page picked on
  one computer showing on another.
- The pre-screen (WL-2a, 2026-12-25): seen in the test browser on made-up folders and on the live site's example. Not
  seen: how well matching by words does on the real lessons and scripts (too many matches, or too few), the first
  read of every script's comments on the network drive (once per computer, one script at a time, not timed), or a
  match set aside on one computer disappearing on another.
- Sending after an outage, as fixed by the audit of 2026-12-28: seen in unit tests with a folder in memory. Not seen: a
  video of over 5 minutes' upload on the real drive (the browser's own check before it closes the file gets twice the time
  the writing took), or Edge taking back its OK to the folder on this computer during an outage.
- What came before (CM-14, 2026-12-29): seen in the test browser with made-up versions and comments. Not seen: a script
  with months of History on the shared drive (how long the first opening takes, how well the reasons match).
