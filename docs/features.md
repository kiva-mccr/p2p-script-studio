# Every feature

The whole of P2P Script Studio, part by part. The [README](../README.md) is the short version.

- **Three columns:** dialogue, what's on screen, and images and files, one row per shot.
- **Your files stay yours:** scripts live in your team's shared folder, not on any server.
- **Locked down:** a Content Security Policy lets the browser run code only from this site and talk only to it
  and its own files site, which serves the speech models and the big example, pinned copies checked by their SHA-256. Links to other sites send no Referer,
  and a picture linked from another site isn't loaded: its link shows, with no preview. The site also sends the
  standard security headers (HTTPS only, never shown inside another site's frame), checked every day, and the
  browser checks the website's own files against a fingerprint made when they were built. The code is scanned by CodeQL,
  its libraries are checked for known vulnerabilities on every change, and the build tools are pinned to exact versions.
  Script files are treated as untrusted: tests try to sneak a script in through every part of one, and a page or SVG
  from the folder downloads rather than opening inside the website.
- **Every version kept:** see who changed what, and restore any earlier version.
- **Review:** comments and suggestions that writers accept or reject. The comments scroll on their own, with the new
  comment box and "Open · n" kept at the top, beside the script or under it. Click a card to go to its words in the
  script, or the highlighted words to go to their card. Comments, replies and reasons are typed the same way as the
  plan (formatted as you type, the line you are on showing its Markdown) and shown formatted. "What came
  before" in the comment box lists how the selected words, or the whole row, changed: by whom, when and why.
  Write and Review take turns: while a script is in review Write is locked, and a draft has Review locked; a click on
  the locked tab says why and points at Send back to writer or Send for review (the try-it examples never lock a tab this way). "Make a quick fix" opens Write for a typo
  during review: History names the save, and Review tags the row "Changed during review".
- **Production:** print, teleprompter, Fountain, Final Draft and subtitle exports, plus captions for YouTube.

Open it at **https://p2p-script-studio.kivamccr.xyz/** (Chrome or Edge on a desktop computer).

**Or download it sealed:** ? › Download sealed gives you the whole website as one file to open in Chrome or Edge, with no
install. It can reach nothing but the folder you pick: no internet, no other address (its links are copied instead of
opened, and Feedback is copied to pass on). For a new version, ? › Update… copies the download page's link (that download is named with its version, so it never replaces the website), takes the downloaded file and puts it in place of the old one (one Save or Allow in Chrome), then reopens. The page
lists five standard checks IT can run: its SHA-256 fingerprint, GitHub's signed build attestation, its security
policy, watching its network traffic, and a malware scan. The sealed file has the example too, kept inside the browser. For Follow my voice and
cuts timed from the take, pick "The app and the speech models" and add `speech-models.zip` once: the website offers it
on its first open, or later in its Settings. It's checked file by file and kept by the browser.

**A folder on this computer (optional):** after you pick the team's folder the website offers a second folder, on your
own computer. It is best when the team's folder is on a network drive: the pictures, videos and takes of a script you
open are copied there and read from there after, so only the first visit waits on the drive (a file changed on the
drive is noticed and copied again); the top bar says "Getting 3 new files…" while it copies. The scripts you open are kept there as well, with their comments and History: when the drive can't be reached they open from there, you go on editing, and your edits are sent by themselves when it is back (scripts you never opened here are grey till then; renaming or deleting files, joining branches, the wiki and the Published video page wait). If someone changed the same place meanwhile, opening the script asks which to keep. Your settings and keyboard shortcuts are kept there too (`settings.json`), so
Chrome and Edge share them. Skip it and everything works as before; choose, change or stop using it in ⋯ > Settings >
This computer, which also shows what the copies take, a limit (10 GB to start) and Clear. Pick an empty folder that
isn't synced. Nothing in it is shared with the team. What it holds: [docs/local-folder.md](local-folder.md).

**What's running:** each update publishes `sha256sums.txt`, the SHA-256 of every file the site serves, signed by
GitHub's build attestation, and a daily check compares the live files against it. How to check it yourself:
[docs/security.md](security.md#se-7-checking-what-the-site-serves).

**For IT:** ? › For IT is one page to read, print or send on: where the data goes, what the website asks permission for,
the two addresses it connects to, what the browser keeps, how to check it, the Chrome and Edge policies IT can set, and
the OWASP ASVS level 1 map. Its contents stay on the left as you scroll. The same text is
[docs/for-it.md](for-it.md), the full ASVS map is [docs/asvs.md](asvs.md), and problems are reported
privately as [SECURITY.md](../SECURITY.md) says.

**Licences:** ? › Licences lists every open-source piece the app is built with and each one's licence, on the website
and in the sealed file. The app itself is MIT.

Status: a first working version. What it does today:

- **First time:** type your name and choose your team's scripts folder ("Before you start" explains putting it on this
  computer, from a network drive or a synced folder such as OneDrive). The browser remembers both. New here? "Open the example" (a made-up script by several made-up people) under it (or See the example in the ? menu, from any screen) opens a
  made-up script (one file of each kind the website previews, a voice-over take on every row in two voices, a storyboard timeline with
  a hold, a placeholder, a clip that runs on under the next row and clips on top, one stitched to Ana's words, comments of each kind with one on hold, one
  resolved, one with a file and a suggestion with a reason, two flags (one "Needs a source"), an equation, a plan with
  tick boxes, credits with six made-up people's contacts, a small wiki (three pages, one in a folder with a
  picture, seven sources, a calculator and a major version) that rows cite (a source, a page, a picture's credit), an
  old photo no row uses, and a History with a send back, a suggestion two reviewers disagree on, and a line split off and joined back)
  to click around in first; your changes stay in this browser, Start over puts it back as new, and the – folds the
  offer to one line for good. Two more scripts beside it each show another part of the work: "Follow One Raindrop" (approved) is about the timeline,
  with a cut on a word, a hold, a clip played backwards and one on top, and "Why Is the Sky Blue?" is a published, upright Short.
  The guided tour comes in three parts, one on each script and named under it on the list: write and review, build the timeline, finish and publish.
  Inside a script, it shows each tab the first time you open it, the timeline
  included (its drawer opens for that step and folds again after), the side panel's Planning and Comments, the Wiki (its tab opens for that step), Assets' files no row uses, and Write's ends by opening the ? menu and showing
  Feedback mode in use, so everyone knows where to send what they think: Next (or →)
  moves on, Skip tour (or Esc) stops the tours on every tab, and Take the tour in the "Example ▾" tag's menu, beside the script's name, plays it again. A card that explains a gesture shows it:
  a ghost pointer acts it out once on a copy over the page (selecting words to comment, holding a row to move it, dragging a file
  to another row, the wheel zooming the timeline), never changing the script, and ↻ Again on the card plays it once more; with
  your computer set to reduce motion, the gesture's end is shown still instead. The tag is in the top bar, which stays at the top of the window as you scroll.
- **The big example:** a long episode with real NASA footage ("Where Does the Rain Go?", 31 rows, with two small plugins and a wiki tick list, "Try everything", of the tools to try on it) that uses every feature at once, for finding bugs in
  playback and the export, every figure cited to a real NASA, USGS or NOAA page and every NASA picture credited (26 sources in its wiki), including an interview where Ana asks two experts (several speakers, each with their own voice, name tag and clips on top), with the three small examples beside it: Settings › Big example gets it into the browser (about 45 MB), with its progress, then Open
  glows until clicked; Start over (with Undo) and Remove. Once it is in, See the example opens it instead of the small ones. In the sealed download, download `big-example.zip` from the repo's Releases ("Big example"), unzip it and
  open the **Water Cycle** folder (scripts/bigexample/build.md).
- **The list:** every script in the folder, its status, and who last edited it and when. The gear beside ? opens Settings, as ⋯ > Settings does in a script. Settings lists every choice the site remembers, including the ones made on other screens (Print, the teleprompter, Review, the side panels, this list, Assets: the same switches, kept in step), and Find a setting at its top finds one by a word. New script starts one; the arrow beside it starts one from a template, or makes a new template (templates sit at the bottom of the list).
  It opens fast on a network drive: your computer remembers each script's line, looks only at file names and dates,
  and reads again only the scripts that changed, the ones on screen first. A first visit reads each script's History
  only back to its latest send for review, not all of it. Each script also keeps a small summary of what the list
  shows, so a computer new to the folder shows its counts in seconds, while the script's files still match it.
- **Writing:** each row is dialogue, what's on screen, and its images and files. Click to type; hover a row to move,
  add or delete it. A row can also be carried to its new place: drag the ⠿ grip beside its number, or hold the mouse
  down on the row, anywhere outside its text boxes, until the ring is full, then move (Esc puts it back). The grip is faint on every row and the ring says "Hold to move" (a helper: Settings › Help and helpers). Add under Images & files (shown on the row's hover) opens the Add menu: Choose a file…, Reuse a file…, Paste a link, Describe what to find; the last two open one small box. Escape or a click outside closes it. Switch the "Add menu on a row" helper off for the plain grey + Add that unfolds the same ways in the cell. Keys: Tab goes to the next box (Shift+Tab back), Ctrl+Down and Ctrl+Up go straight to the row
  below or above (same column, past section titles), Ctrl+Enter adds a row below and Ctrl+Shift+Enter one above,
  Alt+Up and Alt+Down move the row, Ctrl+Shift+Backspace deletes it (Undo at the bottom puts it back; it stays 5 seconds, or until you carry on typing or clicking; delete several and each Undo brings back the one before). Ctrl+Z undoes
  any change to the script, in order (typing, Replace all, moves, deletes, pastes, the timeline, takes, flags), and Ctrl+Y or
  Ctrl+Shift+Z does it again; someone else's saves since stay. In Review and
  Write's Comments tab, Alt+N and Alt+P go to the next and previous open comment (replying and deciding stay clicks). Once the script has been sent for review, a bar at the top of Write's Comments says how many of this round's comments are resolved ("4 of 6 from this round resolved"; held ones and older ones don't count). While you type in a cell, a comment's quoted words stay marked there, faint, and the mark follows them as you type. A comment whose words you type over waits, faded, showing the old and new words, and is resolved when you leave the cell. Words copied from a row and pasted into a comment or reply become a link in the sentence: rest the pointer on them to see the row, click them to go there.
  ⋯ > Settings lists every key; click one to change it (kept in this browser), Reset puts it back. No key switches
  between Write, Review and History. Add section puts a new section right after the box you are typing in (or at the end); a section
  left with no title is removed once you click out of it. A row's § (hover it) turns it into a section heading right
  where it is, and a section's ¶ turns it back into a row. Paste a draft (from Word, say) into a Dialogue box and
  each paragraph gets its own row; Undo at the bottom puts it back. Taking a file out of a row with × has Undo too. Add a file (copied into the script's `assets` folder; a file already there, the same bytes or the same picture with other metadata, is used instead of a second copy), a link, or a note of something to find. A link can be given a name: it then shows the name and its site ("Chloroplast animation · vimeo.com"), the pencil beside it renames it, and resting on it shows the whole address; a link with no name shows its address without https://. A note of something to find is changed the same way: its pencil, a double-click or F2 opens it in a box, and Enter keeps the new words.
  "Reuse a file…" lists this script's own files first, then the files and links of every other script in the folder:
  tick one or several (Shift+click ticks a run) and they are added in that order (copied in from another script). A
  file's grip dragged up or down in its row changes the order. It opens at once with this script's files, the other
  scripts fill in as they are read, and a picture's thumbnail is made only when it comes into view. A video shows its first frame and length; move the pointer across it to skim through it. A PDF, TIFF or Word file shows its first page, a PowerPoint its first slide, a Keynote deck its saved slide, a web page how it looks (drawn with its scripts left out), a 3D splat its start view, a HEIC photo, Photoshop or Illustrator file its picture and a text file its first lines, each marked with its kind in a corner; any other file shows its kind's icon and name, and a video no browser can play (Apple ProRes) its length too. Chips above the tiles show only Pictures, Videos, Sound, Documents, Links or files Not in any row, and Find looks in a file's name and the words of the rows using it, forgiving a typo ("thnder" finds thunder.wav). Voice-over takes recorded in the site are never listed. The arrow keys move across the tiles, Enter ticks one, Ctrl+A ticks all shown, and a double-click (or Space, or the small arrows icon on a tile) shows the file big over the page: the whole picture, a video or sound playing, a PDF's first page, a Word file's pages (page 1 at once, the next ones as you scroll down); ← and → or the arrows at its sides go through the files, and ×, Esc or a click beside it closes it. The big view only shows: ticking and adding stay in the window. The two icons beside the chips switch to a list with each file's kind, length, pixels and file size; click a heading to sort by it, again to reverse. Right-click a file to see it big, tick it or open it. A sound shows its waveform and length; rest the pointer on it to hear it from that point, move along to jump, and move off to stop. Files can also be dragged from Explorer onto a row's
  Images & files: every row shows a dashed outline and "Drop here" while you drag, and the one under the pointer turns solid
  (Settings › Help and helpers switches the outlines and "Drop here" off; a drop works the same).
  A file in Images & files can be carried onto another row, which then uses the same file (no copy); carried out of
  the rows it comes off its row (a red bin shows before you let go, and Undo puts it back).
  A screen grab can be pasted straight in: click a row's Images & files and press Ctrl+V (saved as "pasted
  date time.png"). A file being added shows at once as a tile with its first frame and a bar while it copies; × stops it.
  The script list's Files button shows the files of every script, to browse; a click on one shows it big.
  Files show a small preview: a picture (also .tif, and a PDF's or Word file's first page as it looks, with its page count), a video that plays
  in place, a sound's player (the ▶ pill, its waveform as the bar with a handle to drag, its length and mute), or the first lines of a text, Markdown or CSV file (or of a Word file that can't be drawn, such as an old .doc). Other kinds
  (PowerPoint, zip…) show their kind and size. A file with a preview has no name below it: hovering the preview
  fades its name and × in over its bottom, so the row keeps its height. In Write the pictures and videos sit side by side as small tiles. Click a preview or a name to open the file. Review
  shows the same previews, each with its name over it on hover as in Write (a name can still be selected to comment
  on, and one a comment quotes stays shown), and the files with no preview as chips; and History shows them for the files a version put in or took out
  (taken out in grey). Previews are small copies
  (a video shows a still until you press ▶), made as their rows come near the screen; until then a grey box holds
  the place, so long scripts with big photos scroll smoothly. A picture's small copy, or a video's still, is kept in this browser (about
  20 KB, dropped after 30 days unused), and a script's are made in the background when it opens, so thumbnails
  in Write, Assets and "Reuse a file…" come without reading the photos from the shared folder again. Select text for bold, italic, underline,
  strikethrough, a link, an equation (LaTeX) or Clear (the toolbar shows just above the words, or below them at the
  top of the window); Ctrl+B, I, U and K work too.
  Equations: while you type in a Dialogue or On screen box, ∑ Equation just above it adds an empty one, and with the
  caret in an equation you edit it like a calculator, with a symbol keyboard (MathLive's ☰ menu inserts more), or, with
  "Type equations visually" off in Settings › Help and helpers, type its code and see it drawn as you go. Chemistry
  (`\ce{6CO2 + 6H2O -> C6H12O6 + 6O2}`) and units (`\pu{9.81 m/s^2}`) work everywhere; four colour dots colour a term;
  an equation that can't be read gets a red wavy line, and Review says why. The on-screen text over the timeline's
  preview and in the exported video draws equations the same way.
  **Spell check:** while you type in a Dialogue or On screen box, Planning, a comment or a wiki page, misspelled words get a red wavy line, and a click on
  one offers up to three fixes, Ignore, and Add to the script's words (kept in the script's folder, so nobody who
  opens it sees that word underlined again; not offered in the wiki, which is the whole team's). A right-click on one shows the same with Paste and Select all under it. It is our own (Harper), checked on this computer and never sent anywhere;
  equation code, citations and link addresses are left alone. British and American spellings both count as right;
  Settings › This computer › Spelling can pick just British, American, Australian or Canadian English.
  Once you change a Dialogue or On screen box, a small "▸ Before you started" under it shows the words as they were
  when you opened the script, to compare as you go; "Put it back" restores them (Undo at the bottom brings yours back).
  Other people's changes don't count as yours, and a box that was empty (a new row, say) has nothing to show.
  It saves on its own a moment after you stop typing. If the browser stops letting the website edit the folder (Chrome
  and Edge do this after a tab sits in the background a while), the status says so: click Allow editing and what
  you typed is saved. Choosing "Allow on every visit" in the browser's question keeps this from coming back. The ‹ beside a column heading folds that column away (say,
  to give the dialogue the whole width early on); › brings it back. The browser remembers which are folded.
- **Plugins:** a tool someone else wrote (one self-contained .html file, open source) runs inside the site without
  being rebuilt. Put its folder in `plugins/` beside the scripts, or drop its .html file on ⋯ › Plugins, which asks its
  name, licence and whether it wants a tab or a window. A plugin's .zip works too: its name, app and licence are
  read from it (plugin.json, the page's title, its LICENSE file), so you only check them and press Allow. Each person adds the plugins they want: the licence and source
  show first, then Allow, once per browser. It runs in a locked box (no folder, nothing loaded from the internet); if
  its files change, it isn't run until you agree again. A row's file opens in a plugin from its menu (Open in …), as if dropped on
  the app, and what the app downloads comes back as "Save as a new file" on that row, never over the original. Not in
  the downloaded file. A plugin that asks for it reads the open script's words and adds suggestions to Comments in
  its own name, to accept or reject. A plugin in a window goes full screen from the button beside its ✕ (Esc comes
  back). Details: docs/plugins.md.
- **Draw on a frame:** with a drawing plugin added (Sketch), the pencil on the timeline's preview takes the picture
  of that moment into the plugin. Draw on it, press its Save, then Add to a comment: the comment box opens on that row
  with the drawing attached and the time typed. The comment's Show 0:12 puts the playhead back on that moment.
- **Draw frame by frame:** opened from Write, Sketch has a strip of frames under the drawing: draw, press New frame
  or Copy frame, draw the next, press Play. Onion skin shows the frames before (red) and after (green) faintly, as
  many deep as you set. Colours and line width are one click away, and Polygon drags out a shape of any number of
  sides. Save keeps every frame in one picture that opens in Sketch again. Save clip makes the frames a see-through
  video: added to the row and used as a clip on top, the drawing moves over the row's picture, with no box around
  it, in the preview and in the exported video. Opened from Review, Sketch shows a short menu for a quick note instead.
- **Side panels on both sides:** Planning, Comments and the Wiki are tabs. Drag one out and drop it on the left half
  of the window (or right-click it: Move to the left side) and it docks there (folded if that side is folded, open if it is open), so two show at once with the script
  between them; with little room the script folds Images & files, then On screen, until a side is closed. ⤢ grows a
  panel to the middle of the window, over the script: grow one on each side and they meet. The tabs always read
  Planning, Comments, Wiki, and the layout is remembered in this browser.
- **Planning:** the Planning tab on the edge of Write and Review opens a panel beside the script for learning
  goals, an outline and notes. Bullets, numbered lists and tick boxes (click ☐ again to tick it), plus the same
  formatting as the cells (Ctrl+B, I, U, K). The plan stays formatted as you type, in Write and Review alike: only the line you are on shows its Markdown, and its tick boxes tick with one click. Enter carries a list on, and numbered lists renumber themselves when
  lines are added, removed or moved (in Dialogue and On screen too, for a list typed as `1. `). It is kept in `plan.md` beside the script, saves on its own and
  shows others' saves, but is not part of the script: no History versions and not in any export. The browser
  remembers whether it is open.
- **Comments in Write:** in Write the same panel has a second tab, Comments, so the writer works through review
  comments while rewriting: reply, resolve (Undo for 5 seconds, then it slides away into Resolved), and accept or reject suggestions. Rows
  with something open show a small blue speech bubble with the count under the row number, and the quoted words are
  marked yellow; click either to open that card, which flashes yellow (click the bubble again to unselect it), and click a card to go to its row. New comments are still started
  in Review. After a send back, Write opens on Comments with the reviewers' notes at the top, formatted, and the writer can tick their tick boxes. A file on a comment
  can go straight into the script: "Use in script" under it copies it into assets/ and adds it to that comment's row.
- **History's timeline moves like a map:** drag its empty space to move around, turn the wheel (or pinch) to zoom in
  where the pointer is, and − + Fit to step or see it all again. Zoomed in, the dots spread apart and labels that had
  no room show.
- **History:** the History tab at the top of a script, beside Write, Review and Assets. Every few minutes of editing is kept as a version: who, when
  and what changed, word for word: only the changed words are marked in the line, struck in red and new in green,
  and a line mostly rewritten shows before and after. Restore any version (Undo at the bottom goes back to what you had). Changes made outside the website (say, in Notepad) are noted. A send's note and the reviewers' notes show formatted, lists and all, as Write shows them.
  At the top, a timeline draws the newest versions: saves as dots on the working line (saves on the same rows share
  a dot; a new dot starts when another row is first changed), official versions as pills
  on the main line, a save made at the same time as another on a line of its own until it is merged. Click one to see what it changed.
  History opens where you are: the newest save of the line you work in has the yellow ring, even after a review. A
  branch split off an official version starts from its pill, as Split Off's preview shows.
  A save that only changed how the video looks (a video's cut, speed or crop, a row's storyboard timeline, the
  video's shape) is a small tick across the line instead of a dot: rest the pointer on it to see what it did, and
  the list names it the same way ("Cut the video in row 3"). Picked, it stays a bar, with the yellow ring.
  Click a dot to light it; the first one lit is the base. The ring is where you are: drag it onto another line's
  newest save and you work in that line (Write, Review and Assets show it; what you typed is saved first); drag it
  onto an older save and they show that save read-only, with Split Off from here and Go to newest. Only the ring
  moves, the dot stays. "You are here", with your dot, goes with it, and Back to my newest save returns. A click only
  looks, so looking round never loses your place; with dots lit for a join, dragging the ring moves the base. With more dots lit, the rows that differ are laid out below, each version's words side by side: click the cell
  you want, then Join Lines puts the taken cells into the script as a new version made from both (Undo takes it back).
  On the timeline the line you took from glides into yours and the new dot pops in first (no motion if your
  computer asks for less).
  Split Off starts a branch from an older version: light that one dot, press Split Off, name the branch, and you are
  in it. From the newest save, Split Off starts a new named pass (say "Pass 2"): the last pass stays as it was, one
  click on its name away. A branch keeps its own text, so two people can work in different branches at once without touching each
  other's; the script's own file stays the working line. The top bar names the branch you are in, and a click on
  another line's name on the timeline takes you into that one. Comments and flags stay in the branch they were made in, and come along when a join takes their row
  or when you Split Off a new branch (open ones only, marked "from …"); when a join closes a branch, its other open
  comments wait folded under Open in the branch joined into ("From closed Shorter cut · 1"), not counted; takes and
  files are shared by all branches.
  To rename an open branch, hover its name on the timeline and click the pencil: Enter keeps the new name, Esc puts
  the old one back, and Undo is offered.
  A branch split off by mistake, with nothing saved in it yet, has a bin beside the pencil: it goes, you are back on
  the line it came from, and Undo brings it back. The same goes for any version that changed nothing and is no status
  change (say, one published by hand a moment too soon): Delete this version, beside Restore, while nothing is built
  on it yet.
  Join Lines lands where the base is: at the newest version of a branch it joins onto that branch (and takes you
  there); at any older version it starts a new branch, which you name first. When you took cells from another
  branch's newest version, a tick box offers to close that branch at the join; Undo opens it again.
  One branch is out for review at a time. In another branch, the top bar says your own branch and state first ("Working
  line", "Draft"), then links to the one in review ("r2 is in review in Shorter cut"), and Send for review waits until that review is over. Review, in another branch, says where
  the review is and has a button that takes you into that branch to review it. The tab counts, "what's changed" and
  "since your last visit" count only the branch you are in. On History's timeline each official version says which
  branch it came from, and the line that is out says "in review". A new branch always starts as a draft.
  A comment or suggestion belongs to the branch it is made in and shows only there, so a note on one branch's
  wording never sits on another's. When Join Lines takes a cell from another branch, the open comments on that cell
  come along, each marked "from Shorter cut"; Undo sends them back. It is still one comment: a reply or a resolve
  shows wherever it does. Comments made before a script had branches belong to the working line.
  Publish official version names the script as it is now (w1, w2 …); History then shows those, with the small
  saves between them folded away until you open them. Send for review also makes one (r1, r2 …), named "Sent for
  review", unless nothing has changed since the newest (then it stays, say, r2, and no copy is made), and Approve
  makes one too (ap1, ap2 …). Each letter counts on its own; versions made before this keep their v1, v2 …. Comments
  show in History too: one line under the change they led to, so it is clear why a line changed; those nothing has
  changed for yet are one link at the bottom ("1 comment not acted on yet"), which opens them, with "Open in Review"
  while still open. A status change is one quiet line under the changes.
  A long History lists the newest 50 first; "Show 50 older" loads more, and after that older ones load as you
  scroll. Each History file is read once and remembered by the browser, so big histories stay quick: opening a script
  again opens only History files it hasn't seen (comments too), and only the versions on screen are looked at for comments.
  Saving a comment, a reply or a decision answers as soon as its file is written, without reading the comments again.
  Opening a script reads only its recent History (back to the latest send for review, and the review round before
  it), so a computer new to the folder opens a big script fast; the rest is read the first time History, Print or
  Send for review needs it. Older History is packed 100 versions to a file, so a big History is a few dozen files
  in the shared folder rather than thousands.
  Play this version, beside a version's name, opens a small player right of its
  changes and plays from the first row that changed. Then / Now switches between that version and the script as it
  is today, at the same row. Takes and replaced files are kept once, so an old version plays today's: a row whose
  words have changed since passes in silence with its old words over the picture. ✕ or Esc closes it.
- **Saved:** beside the script's name at the top, it says Editing… while what you typed waits to be saved (within 30
  seconds, or at once with Ctrl+S), then Saved. It's red when a save failed (after a few quiet tries), with the
  browser's reason: hover for all of it. What you typed is also kept in the browser until it's saved, so closing the
  page first doesn't lose it.
- **Still reading:** on a slow drive or VPN, whatever is still being read shows a small spinner where it will
  appear: "Opening the script…", "Reading comments…" (and a spinner for the Comments count), "Reading the take…" under
  each line, a spinner on Assets until missing files are checked, "Reading History…", "Reading the scripts…", the wiki
  and People. It shows only after half a second, so a fast folder looks the same. Buttons that write say so too until
  it's done ("Adding…", "Resolving…", "Sending…") and can't be pressed twice; Review and History turn on their tab
  while what you typed is saved first.
- **The top bar** of a script stays at the top of the window as you scroll.
- **Scroll bars** glide to where you drag them, as smoothly as the mouse wheel, on the page and in every panel that scrolls.
  Each tab keeps where you were: going to Review and back to Write lands where you left Write.
- **Learning mode** (Settings › Help and helpers, on to begin with): each time the website opens it works out which helper signs
  you still need. A sign fades once you have used what it points at three times, and returns if you then leave that
  unused for about two months. A helper you switch off stays off, and Settings says which signs it has faded. Kept
  in this browser only.
- **A helper's first time**: the first time one of the small grey signs shows, it is ringed and a small card says
  what it means, once. It blocks nothing and goes on Got it, or as soon as you do what it points at; "Turn this
  helper off…" opens Settings at that helper. One at a time, and at most one each time a script opens.
- **Meet the helpers**: every helper that is on, one card each, in the tour's own style: its sign ringed, what it
  means, and "Turn this helper off…" (Settings opens at that helper, and closing it returns to the card). It is a
  link on the last card of each tab's tour, a button on the welcome, in the ? menu and in Settings › Helpers, and it
  plays on whatever script is open. Joining is shown on History itself, and where replies show with a picture of the
  script list. It ends on Settings › Help and helpers. A helper met there does not introduce itself again. Take the
  tour is in the ? menu too: it opens the example.
- **The welcome**: the first time the website opens, a small card in the corner offers Take the tour, Meet the helpers and
  Turn helpers off; it blocks nothing and × closes it. With Learning mode on it returns after a long break (a week away when you
  are new, a month after a few weeks, never after months of use). Turn helpers off (also
  the first switch in Settings › Help and helpers) hides every sign at once and keeps each helper's own setting.
- **Export / Share** at the top right of a script shows the link and a preview of the Teams message, each with Copy, then Print, Storyboard, Fountain, Final Draft,
  Voice-over, Resolve / Premiere, Video, Subtitles and Published video, and Screen with an assistant…; **the ⋯ menu** holds Find and replace (in Write), Teleprompter, Credits, Plugins, Settings and Archive script. Settings is one page in sections with their names down the left, in groups by where you would look (You and This computer; The tabs; Play and record; Print and sources; Help and debugging, which holds the helpers, the keyboard shortcuts, the Speed sensors and the big example): click one to go there, and the list shows where you are. **Helpers** are the small signs for people new to the website, each with a tick box and two working pictures, off and on: today the pencils beside names you can edit (a branch in History, a link in Images & files), the ⠿ grip on a file with the rows that light up while you carry one, and the signs for joining versions in History (the filled dot grows under the pointer, with a note, a line that follows it and the other dots glowing). A double-click on such a name always edits it, pencil or not, and so does F2 while it has the keyboard; a single click still does its job a moment later. **Right-click** a row, a file, a timeline block or a comment for a small menu of what it can do, with the keys beside the actions that have one; Shift+right-click gives the browser's own menu, and text boxes always keep it (for Copy and Paste). A small **⋯** shows in the corner of whichever of those the pointer is on (just past the end of a file's line) and opens the same menu; it is a helper, so it can be switched off in Settings › Help and helpers, and the right-click stays. While you type in a row, a grey line under it lists **the row's keys** (a new row, move, row to row, delete); that is a helper too. Settings > Hide
  help text (off to start, kept in this browser) takes away the grey lines that explain how things work, for people
  who know the website.
- **Credits and contacts:** ⋯ › Credits lists who worked on the script, each with a short blurb on what they did on
  it. Add someone from the folder's people (Find narrows by name or role) or someone new by name. Each person's email
  and LinkedIn are kept once for the whole folder: change them from any script (Contact details) and every script
  shows the change. Each box there has a grey copy icon at its right end, and Write ↗ (a new email) or Open ↗ (the LinkedIn page). A new person's first blurb becomes their usual role, which fills in the blurb in the next script.
  The script list's People button shows everyone, how to reach them and the scripts that credit them; someone no
  script credits can be removed there. Print, Fountain, Final Draft and Copy for Teams carry the names and blurbs,
  never the contact details; a Credits switch in the export settings leaves them out.
- **Phone photos:** a photo added anywhere (Images and Files, the timeline, a comment, a source, your own picture)
  is kept exactly as it is whenever the browser can show it. An iPhone's HEIC photo, which browsers can't show, is
  saved as a JPEG of the same name, and a note says so. A JPEG saved as .jfif, or a picture whose name has no
  extension, still gets its preview: the app looks inside the file.
- **Your name, picture and colour:** Settings › You (⋯ › Settings, or the script list's cog) has your name, your
  picture and your colour: eight set colours, or Any colour for a picker. Choose a picture… centres a photo for you;
  Place it… shows the whole photo with thirds lines to drag and zoom (the wheel works). A photo straight from a phone works, an iPhone's HEIC
  included. Only a small copy is kept, in the team's folder. Everyone on the team sees them: your picture ringed by your colour, or your letter on it, sits
  beside your name on comments, in History, in People and in "Who has been here". Change your name and everything
  you wrote under the old one shows the new one and stays yours to edit; no old file is rewritten, and the page loads
  again to bring it in. A name someone else has, or had, can't be taken. On another computer that still has your old
  name, "Is that you?" asks once: one press takes the new name (or, for a second person with the same name, a
  different one is typed).
- **Speakers:** a script can have more than one voice. In ⋯ › Credits, give someone a short name under "Speaks as"
  ("Ana"); Write then names the speaker in small capitals above the dialogue where they start (never the narrator, and
  no one in a script with one voice); the name shows on any row on hover, and a click opens the speakers as a list (Narrator first);
  with the speaker selected, typing a first letter picks that speaker straight away. A helper that starts off (Settings › Help and helpers) adds a ▾
  after the name and "Type a letter to pick" atop the list.
  Rows with no speaker are the narrator's. Review and Print show the name over the dialogue, Fountain and Final Draft
  put each row under its speaker, and their settings list each speaker's rows and read time.
- **Export screen:** each export opens a screen in place of the script, with the formats on the left, a preview of
  the result in the middle (it follows the settings as you change them) and the settings on the right, with Print…
  or Save. Settings are remembered on this computer. Back to the script (or Esc) returns.
- **Print:** Print makes the three-column version for paper or a PDF ("Save as PDF" in the print window; if words can't be selected in the PDF, choose "Microsoft Print to PDF" instead of "Adobe PDF"). Add a
  blank Notes column on each row or Notes lines at the foot of every page (2 to 8 lines), and set the text size. Untick any of the three
  columns (for example to print the dialogue only); the others widen to fill the page, Dialogue first, then Notes.
- **Storyboard:** Export / Share > Storyboard… (or the timeline's Storyboard layout) prints (or saves as a PDF, landscape) one frame for every cut, numbered
  in time order and read left to right, line by line: the picture as the video shows it, and under it the ticked
  details (time and row, file names, length, the words said during it, On screen; file names are off at first). A video's
  frame carries a play mark and its length. S, M or L puts 5, 4 or 3 frames on a line. A collage where one place switches shows the others grey, the new one tagged New, and the switch in words.
  Print / PDF shows a picture for every file that has one (a video's first frame with a play mark and its length, a
  TIFF, a PDF's first page); File names, off at first, prints the names too. Pick Portrait or Landscape for the page: landscape gives the columns more room, and the print window opens already
  turned. The preview shows one page at the paper's shape; with Notes lines on, they take room at its foot and the rows
  scroll above them.
- **Fountain:** saves the script as a `.fountain` file for Trelby, Highland and other screenplay programs.
  Sections become scene headings, each row's dialogue is spoken by its speaker (NARRATOR when it has none), the On screen column is the action, and row
  numbers, notes and files are kept as Fountain notes. The title page carries the version and status. Settings: the
  narrator's name, sections as scene headings or Fountain sections, and row numbers and files as notes or left out.
- **Final Draft:** saves the script as an `.fdx` file for Final Draft, Fade In and WriterDuet, laid out the same
  way; the row number, its note and its files are a plain line above each row. Settings: the narrator's name,
  sections as scene headings or plain lines, and the row numbers and files line.
- **Resolve / Premiere:** saves the storyboard timeline as a `.zip` for DaVinci Resolve and Adobe Premiere Pro: one
  Final Cut Pro 7 XML timeline, which both import, and a media folder with copies of the pictures and videos, the
  takes as WAV, .svg pictures as PNG, grey cards for placeholders and rows with no pictures, and each collage drawn
  as one picture. V1 has the pictures, A1 the takes, with the timeline's timings (holds keep the picture longer), and
  a marker on each row carries its number, section and dialogue (and any link that isn't in the zip). Settings: frame
  size and frames per second (each with Custom, for your own: width × height, or any rate from 1 to 120; the info button beside Frame size lists the usual shapes, 16:9, 9:16, 1:1, 4:5 and 4:3, and a click fills Custom), collages as one picture or a track per picture (each scaled and moved to its place), markers, and the dialogue as captions
  (`.srt`). The preview draws the tracks roughly as the websites show them (a band per section, a thin pin per row's
  marker) and lists the zip's files, three or more numbered ones (take-1.wav … take-5.wav) folded to first ↓ last
  until clicked; − and + zoom it from 1× to 16×, scrolling sideways in its box, and a clip's
  name shows where it fits (hover gives it and its length). The zip carries "How to open.txt": in DaVinci Resolve,
  bring the media folder in first, then import the timeline (relink if it asks); clips on top keep their size and place.
- **Video:** saves the storyboard timeline as a video, made in the browser, faster than playing it: each row's
  pictures (videos play, in collages too; collages side by side, or stacked when upright, four in a 2×2 grid), holds and placeholders, with the takes as
  its sound, at the timeline's timings. ▶ on the preview plays it before saving, drawn as the file will be, with its sound, from
  the block picked (a heavy shot may skip frames; Stop or a click on a block ends it). MP4 where the computer can make it, else WebM (the page says so; each is tried on a few frames first, so a format the browser claims but can't make is passed over). If a video can't be made, the page says so, with details to copy; a clip the browser can't play (a phone's HEVC, say) is named in the page. Settings:
  720p or 1080p (wide or upright, as set on the timeline) or a size of your own, 24, 25, 29.97 or 30 frames a second
  or a rate of your own, text on the picture (the dialogue as subtitles at the foot, cut as Export › Subtitles cuts
  them, with the word being said lit if you like, and the On screen text at the top; both start as set under View on
  the timeline), rows with no take
  silent for their read time or left out, videos' own sound kept under the voice, and placeholders (and rows with no
  picture) saying what their row still has to find or film, from Assets. The preview shows any moment
  (click a clip; each clip has a tiny picture of itself); once made, the video plays there. Stop ends it early. The page stays usable while it is made.
- **Published video:** Export › Published video keeps what goes with the finished video beside the script: its title
  and description (each with a count of characters and a copy icon; chapters from the sections and the credits can be
  added at a click), a thumbnail chosen from the script's own pictures, and the video's link. The website uploads nothing
  and never signs in to a video site or reads from one: you save the video and the subtitles here (made as Export ›
  Video and Subtitles last were), upload them yourself, then paste the link back. What you type is saved for everyone
  as you type. Publish (once there is a link) moves the script to Published and marks that version in History;
  Unpublish puts it back to the status it had.
- **A published script is locked:** once published, the script stays as the video was made. Write says so in a
  blue strip, with "Open the Published video page" and "Unpublish to edit". You can still read, play, find, comment,
  flag and export; typing, the row tools, takes, clip edits and Send for review come back when anyone unpublishes
  it. Only the published branch is locked: in any other branch the top bar names it ("Published · Dec 10 · Working
  line") and you work as usual.
- **Archive a script:** ⋯ › Archive script puts a script you are done with away. It leaves All and For me on the
  list; the small archive-box icon at the right of All · For me · Published (shown once something is archived) lists
  the archived ones. An archived script opens read-only, with a grey bar and Unarchive, which puts back the status it
  had. History keeps both. Nothing is deleted.
- **Published videos on the list:** a published script's row shows the video's thumbnail, its title and the date it
  went up, with a Published chip. The Published view beside All and For me shows every published video as a grid,
  newest first; a click on a card opens its script. The small screen icon in a thumbnail's corner opens the video
  itself in a new tab.
- **Subtitles:** drop the finished video (.mp4, .mov, .webm) onto Export › Subtitles and it is heard on this computer
  by the same speech model as cuts on a word (nothing is uploaded). What was heard is lined up with the script's
  dialogue: the video decides what was said, the script how it's spelled. A word that sounds like the script's
  ("chlorophyl", "3") takes the script's spelling; reworded words and ad-libs stay as said; script words not said are
  left out. Each difference is a chip under its subtitle with a button to swap it. Subtitles are cut at up to 2 lines
  of 42 letters, 1 to 7 seconds, never across rows, split at a full stop or comma; one read faster than 17 letters a
  second says "fast". Click a time to play from it, nudge a start or end by a tenth of a second, or click the words to
  type over them. What was heard and the changes are kept in this browser, so the same video isn't heard again.
  With no video yet, "Timed from: the script's timeline" makes them from the script's words, timed like the timeline.
  Saves .srt (YouTube, Resolve, Premiere) or .vtt (web players).
- **Read time:** each section shows how long its dialogue takes to read aloud, and the top bar the whole script
  beside the save status ("Saved · 2:05"; with takes, "Saved · 0:14/2:05": recorded so far / the whole script, where
  rows with a take count their take). The speaking speed is set in
  ⋯ > Settings (150 words a minute to start, kept in this browser); once you have takes it offers their average speed.
  The script list shows each script's length: the read time, or the recorded voice-over's length once every row has a
  take. Beside it, once a script has a take, a mic with a ring round it fills as rows are recorded: a pale red gap for
  each row still to record, which rows on hover, and a whole green ring when every row is done.
- **Word count:** at the right of + Add row and + Add section in Write, the dialogue's words, live as you type.
  Equations ($…$) and the On screen and Files columns aren't counted.
- **Teleprompter:** reads the dialogue full screen, scrolling at the speaking speed (words a minute, the same as read time). Space starts
  and pauses, ↑ and ↓ change the speed, Esc leaves. It opens at the row your cursor was last in (else the top); ⤒ From the top
  goes back to the start. Mirror flips it for a teleprompter glass; On-screen cues show
  the On screen column small. Follow my voice listens through the microphone picked in Settings (the default
  stands in, and says so, when that one isn't plugged in) and keeps up with you as you read
  (Moonshine speech recognition runs in the browser, on the graphics card when there is one; the first time it
  downloads about 100 MB, and no sound leaves the computer). It moves smoothly at your pace and doesn't skip ahead on look-alike
  sentences, and never scrolls faster than the words a minute set for Start, so a misheard word can't race the text away. Its scroll bar moves through the script. Words
  grey out once said.
- **Links:** Export / Share shows the link and the Teams message as it will look, each with its Copy. Copy link gives a link straight to the script, for anyone with the same folder; it opens on Review. Copy link to this row, in a row's right-click menu (Write or Review), gives a link to that row: it opens Review with the row ringed until you click, and still finds the row after it moves. Copy for Teams copies a
  short message to paste into a Teams chat: the title as a link (which also opens on Review), status, version, rows, read-aloud time, who edited
  last, open comments and voice-over progress. It is a snapshot of when you copied it, and doesn't update.
- **Review:** Write · Review · History. Select any text, or double-click a word, and the comment box opens on it at once to
  comment or suggest a change (the words stay selected for copying and the first key typed goes into the box; a box
  left blank goes away on Esc or a click elsewhere and is never saved; a comment you've started stays on its words
  when you select others, folded to a line with Continue, and is kept on this computer until you send the script back
  or approve it; what you type is kept when you switch between the two or pick other
  words, until Cancel; a suggestion can carry a reason, "+ Add a reason", shown folded to one line on its card until
  clicked), or comment on a
  whole row; click a comment's yellow words to go to its card (when several share the words, all are lit and each click goes to the next); reply, resolve, reopen; accept or reject suggestions (accepting changes the script, Undo puts it
  back). Deleting a row resolves its comments ("Resolved when Sam deleted the row"), keeping the row's words on the
  card and, if reopened, the card where the row was; replacing the words a comment is on resolves it with the old and new words. Resolving a comment by hand keeps how its line changed since the comment was made, only the changed words marked ("Resolved by Kiva · the line changed: … running a ~~tiny~~ food factory"), or says the line didn't change.
  Undo brings them back open. What opens (the comment box, a reply box, On hold, Resolved, the review note, rows shown again) grows into
  place rather than jumping in, unless the computer is set to reduce motion. Put on hold shelves a comment or suggestion for later (here and in Write's Comments tab): after 5 seconds
  with Undo it slides into a folded "On hold" list, isn't counted as open, and comes back into the open list, marked
  "Back from hold", at the next Send for review or official version (Send for review says so); Take off hold brings
  it back sooner. Comments are listed in line order; Sort switches to newest first (Time) or to suggestions, then
  comments on words, then comments on a whole row (Type), remembered for Review and Write alike. While the script plays in Review, the comments
  follow it: the playing row's comments are lit and brought to the top of the list, in line order (a sort picked while
  playing is kept apart, for the next time you play); when it stops, the list goes back to the sort and place it had. Resolved is always
  newest resolved first, so what you resolved last is on top. Columns fold away
  with their ‹ as in Write, but Review keeps its own (all open until you fold them here); picking a comment on a
  folded column opens it. Edit or Delete what you wrote yourself while it is still open ("edited" shows after the time; Delete
  has Undo). Comments and replies can carry files: Attach file, drop files on the box, or paste a screenshot (up to
  50 MB each; bigger things go in the shared folder as a link). They show the same previews as Images & files, with the name
  and size under them; other files a chip; clicking opens one. They are kept in the script's `.studio/files/` and never deleted. The Write and Review tabs show what's new for you: Review, once it is sent for review, the rows changed since it was last sent back; Write, once it is sent back, the comments and suggestions from the review still open. Opening a tab clears its number, and it then counts only what comes later (your own never count). Send for review (in Write), with an optional note for the
  reviewers that they see at the top of Review, then Approve or Send back to writer (with an optional note for the
  writer, with bold, italic, lists and tick boxes, shown at the top of Comments in Write; each reviewer can "Add my note"
  without sending, and whoever sends it back sends them all; a long note scrolls inside the menu); each step (and the note)
  is noted in History, and the list shows the status. The top bar's status says how long it has been there ("In
  review · 2 days"); hover it for who and when. If comments, suggestions or missing files are still open,
  Approve first lists them (click one to go to it); "Approve anyway" still approves, and History notes how many were open.
  **For me:** the script list labels what waits for you: "Your review" (in review and someone else sent it; "Your review · Shorter cut" when it is a branch, and clicking the row opens that branch on Review), "2
  replies" (open comments you wrote in where someone else has the last word), "Sent back to you" and "2 to find"
  (missing shots given to you in Assets). The All · For
  me switch above the list shows only those scripts (remembered on your computer). There, "Replies to you" lists the newest replies first: who, which script and row, their first words; a click opens the script at that comment. Settings › Script list moves them to a tab of their own, Replies, or turns them off; the first time they show, a small card asks which (a helper, asked once).
  **Search every script:** the box beside the switch finds words in every script's name and its rows (Dialogue, On
  screen, Images & files), forgiving one typo per word. The list narrows to the scripts that say them, with the first
  three rows under each, the words marked; a row opens the script on Write at that row, with Find holding the words.
  **What's changed:** once a script has been sent back or approved, Review marks the rows changed since then (a blue
  bar and "Changed" or "New"; a removed row stays as one struck-through grey line), so a reviewer rereads only those.
  One strip above the script holds the note it was sent for review with, on one line ("more" reads it whole, Hide
  folds it away), and, when rows changed, how many: "Show edits" puts the old text struck through above the new
  (remembered on your computer), and "Only changed" folds the rest to one line. The first time Review opens, a small
  card on the script's words says that selecting any text comments on it or suggests a change (a helper, shown once).
- **Changed since you last looked:** open a script and the rows other people changed since you last opened it on
  this computer are marked the same way, with who changed each one ("3 changes since Tuesday by Ana and Jo"). Your
  own edits are never marked. ‹ › step through them, "Show the edits" shows the old words above the box (you can still
  type in the row, to fix a typo on the spot), ✓ under a mark clears that row, and Got it clears them all. The marks
  go when you leave the script. It shows in Write, and in Review unless Review has its own "What's changed" round.
  Nothing is written to the shared folder: your last visit is kept in this browser.
- **Find and replace:** Ctrl+F in Write or Review (or ⋯ › Find and replace) opens a bar above the script. It finds in section
  titles, Dialogue, On screen and the notes and link names in Images & files, never in file names or links, and marks
  every match (the one you're on darker, both stronger than a comment's yellow, so a match inside a commented quote shows). Enter and Shift+Enter step through; Match case and Whole words narrow it.
  Replace changes the match you're on and goes to the next; Replace all changes every one, with Undo at the bottom (Ctrl+Z works too). A
  replacement takes the capitals of the word it replaces (Glucose becomes Sugar). Esc closes the bar; Ctrl+F from
  inside it gives the browser's own find.
- **Citations:** select words (or a whole cell) and press Cite on the formatting bar: one picker searches the team's
  sources and wiki pages, or adds a new source (title, author, publisher, link, date, an excerpt as words or a
  picture, and a note). The source is kept once in the shared folder's `wiki/sources/`, so every script can reuse
  it. A small [1] marks the words; put the caret in it to see the source, change it or remove it, and click it in
  Review. Quote marks beside a file credit where a picture came from (a red X until credited, then a check).
  Settings › Citations sets, for the whole team, Numbers [1] or Author and year [Lima, 2023], and the Sources
  list's style (APA 7, MLA 9, Chicago or Plain). Print can show the marks and a Sources page; nothing else exports
  them, and they're never read aloud or counted. A "Needs a source" flag clears itself once its row cites
  something. Format: [docs/wiki.md](wiki.md).
- **Wiki:** the team's shared pages, sources and small calculators, in the shared folder's `wiki/` (one Markdown file
  per page). Open it from the Wiki tab beside Planning and Comments in Write (it can open wide), or the Wiki button on
  the script list. Search every page, make a page (any title, even with `/ : ? "`), edit it in place: the page stays
  formatted and the line you are on shows its Markdown, saved as you type, link pages with `[[Page]]`, show a picture or run a calculator with `![[file]]` on its own line. A calculator is an HTML file that
  runs in a locked box: no folder, no internet. A calculator's picture can go into the files: its own Download
  button, or Take a picture on its caption, shows "It made chart.png" with Save to the script's files or Save to the
  wiki's files; when that name is there already, Replace it (a new file that the rows or pages show instead; the old
  one is kept) or Keep both. A page's Add (by its title) chooses a file, reuses one, or builds a calculator: Build a calculator… gives a brief to paste into an assistant and a starter
  file. Each page and source lists the scripts and rows citing it; a row
  points at a page by citing it, and the card's "Open in the wiki" goes there. No History for every save: "Save as a
  major version" keeps one, and Versions can bring it back. Two helpers (Settings › Help and helpers) change these tools: the Add menu (off: a row of buttons) and a ⋯ by the title holding Versions and Save as a major version. The asset browser shows the wiki's files first. Never in
  Review, no comments.
- **Lessons:** the bookmark in a comment card's corner (Write's Comments tab and Review, open or done; also on its
  right-click menu) saves the comment as a lesson: type the lesson in one line, and a page in the wiki's Lessons folder
  keeps it with the row as it was, the comment, its replies and how it ended. The bookmark then shows a + and, in
  Write, opens the page. The wiki lists lessons in a group of their own, the newest three and Show all: a click unfolds the row
  and the comment there, and Open page shows it as the comment it came from (Edit page for its text). A page of rules
  counts too: "Count its list as lessons" in its ⋯ menu makes each line of its lists a lesson, with no comment behind
  it, there and in Screen with an assistant…. A lesson saved while its comment is still open fills in how it ended by itself later. Words copied from the script and pasted into a reply become a quote with a link to their row (Ctrl+Z makes them plain words).  Past lessons (the pre-screen): when a row shares words with a saved lesson, or with a suggestion that was
  accepted before in any script of the folder, Write's Comments tab shows one folded line under the comments, "Past
  lessons · 3 may apply". Open it for a card per match: the row, the lesson, the words it matched on and the script it
  came from. While the list is open those words are marked in the rows too, in blue with a dashed line, and the card you
  click is marked stronger; an assistant's note on a whole row gets a line at the row's edge. Open lesson shows its wiki page; Applies keeps the card, ticked, until
  the row is fixed, and Doesn't apply sets it aside for that row, for everyone (with Undo); each asks why, in one line you can skip. It
  matches by words alone, with no AI, and nothing leaves the folder, so some matches won't fit and a mistake made in
  other words is missed. For a closer read, Export / Share › Screen with an assistant… copies the script, the
  lessons, any wiki pages you add there (a style guide, wording rules: each rule counts as a lesson, and the pages are
  remembered for everyone) and a brief (the wiki page "Screening guide", if there is one) for you to paste into an assistant your
  workplace has approved; paste its answer back and its flags show as cards under Past lessons too.
  A note works like a comment: once it applies, Resolve it (it folds under Resolved, with Reopen; editing its words away resolves it by
  itself) or save it as a lesson with its bookmark. The next copy learns from them: saved lessons, suggestions you
  used, and what you said applies or doesn't in any script, with why (never who), so what didn't isn't raised again.
  Discard assistant's notes, at the top of the open list, clears them all for everyone (with Undo), ready for an updated answer.
  The same window's second tab, Update the rulebook, keeps the wiki page "Team rulebook": it copies the rulebook and
  every comment that ended since the last update, in every script (the row's words, the comment, how it ended and the
  replies; never who) and every lesson judged with a reason, for the assistant to suggest new rules and changes. Paste its answer back (one block is fine), tick the ones that
  are right (double-click a rule to reword it, pick its "Not when" or write your own, and hover over "from 3 comments" to see
  them) and Save: the page gets them, with how often each rule was raised and set aside, and screening checks
  against it from then on (with Undo). What you kept, reworded or left unticked (with why, if you say) is remembered:
  Improve how rules are written, folded at the bottom, copies those picks for the assistant to suggest better
  instructions, which you tick onto the wiki page "Rules for the rules", so the next suggested rules are nearer what you keep. The app sends
  nothing itself, the assistant may flag and offer a swap of 8 words at most, and nothing it says changes the
  script.
- **Flags:** flag a row to come back to it (the flag under its number, shown when you point at the row), with an
  optional note such as "Needs a source". Step through flagged rows with ‹ › in the top bar beside Play or on any flag's note ("2 of 4"), and Clear each one.
  Review shows them, the list counts them ("2 flagged"), and they are listed before Approve. A flag set in a branch
  stays in it until a join takes its row. Flags never change the
  script, never make a History version and never show in exports.
- **Voice-over:** the mic beside each row's dialogue records a take of that line (grey: none yet; blue: there is
  one). Play it back, see its length and words a minute, record again or delete it (both with Undo at the bottom:
  "Undo, keep the old take" puts back the take you had). A take says Outdated once its
  line changes; its × hides it when the take already says the edited line (words a minute then counts the new words,
  and the next edit shows Outdated again). The small file button under the mic (on the row's hover) uses a sound file
  instead (.wav, .mp3, .m4a or .webm): it is copied in as the row's take, cropped and timed like a recording, and its
  take says which file it came from ("from narration.mp3"). Takes are kept in the script's `voice/` folder, so everyone with the shared folder has them.
  If the shared folder won't take a new take (someone has it open, or it is syncing), it is tried again for a few
  seconds, then kept on the page and tried every 10 seconds until it goes in; the page says when it has.
  The top bar shows the takes' length and the whole script's length beside the save status ("0:14/2:05").
  Export > Voice-over joins every row's take, in row order, into one file for the edit: an .mp3 by default (made in
  the browser, about a tenth the size), or a .wav for full quality. Its preview plays the file with the site's own player (▶ and where it is, the whole file's waveform
  with a handle to drag or move with the arrow keys, a blue dot in it while paused, the length and mute) and lists the rows,
  each with its take's waveform; the row being heard lights up as it plays (click one to hear it from there).
  Settings add half a second between takes, or silence for rows with no take (as long as their read time).
  ⋯ > Settings picks the microphone takes are recorded with (remembered in this browser). The computer's own default
  is marked "(default)" and is used until you pick another. If the picked one is unplugged, the take is recorded with
  the default microphone and the page says so.
  Clicking the mic records at once: a red ring fills round it for a second, then it turns into ■, your cue to read
  (Esc while the ring fills throws the new take away). On the timeline the row grows smoothly from the cue, and the rows
  after it slide right without the rest changing size. While you read, a small bar beside "● Recording" shows the
  mic's level: grey too quiet, green good, red too loud. The mic records without the browser's automatic gain, which
  made takes start loud and fade. The silence before your first word and after your last, and the click of the
  mouse, are cropped off; hover a take's ▶ to see how much. Settings > Voice-over switches the clean-up: crop the
  silence, the browser's noise reduction, and evening out the loudness (every take at -16 LUFS, and the end of a take
  as loud as its start, moved at most 2x and slowly, pauses never raised; takes from before are measured again when the
  script opens). The recording itself is kept whole, so turning crop or loudness off brings it back.
- **Play the script:** ▶ Play in the top bar, with or without takes, goes through the script line by line and plays
  each take in time, the next one made ready while the one before plays so rows follow on without a gap; the line being spoken is tinted and the page follows it, until you scroll yourself: then a
  "↓ Back to row 6" button under the top bar takes you back and follows again. A row with no take waits in silence
  for its read time; a row with no dialogue shows for its On screen words' reading time (200 words a minute, at
  least 3 s), 3 s for a picture or a video's own length, whichever is longest; a row with nothing in it is skipped. If the sound moves to another device (headphones in or out) and a take stops
  moving, it starts again by itself within about a second. If the browser stops the sound itself (Bluetooth
  headphones disconnecting), the script pauses there and a notice at the bottom says why; Play carries on. There is one player and one playhead: with the mouse on a row, its number becomes ▶ to play from
  there; a take's own ▶ plays just that take and waits at its end (the top bar says "Row 3 only"); click a line (not
  in its text) or the timeline's ruler to move the playhead there, playing or not. With the timeline folded, drag along its thin strip to move the playhead (the script follows, and a label says the time and row); a click on the bar still opens it, and ← → step a row at a time. ▶ always shows what a click does:
  paused, every ▶ for that place carries on. The word being said is lit light blue in Write and Review as it plays,
  from the times a speech model heard in the take (below); a take not heard yet lights nothing, never a guess. Space plays and pauses (from the top when stopped; on the timeline's blocks and playhead too), Esc pauses. There is no Stop: the playhead stays where you paused (Home on the timeline's playhead goes back to the start). Only
  one sound plays at a time: playing a file's preview pauses the script, and the other way round. It works the same
  in Review, where each line also shows its take to listen to, without the mic or delete.
- **Edit a video:** hover a video in a row and click ✎ Edit to cut it (drag the yellow ends or type the times; drag the yellow box itself, or ← → on it, to slide the cut along the video at the same length), change
  its speed (by the slider; by Length, typing how many seconds it should play in; or Fit the row, which plays the cut in
  its row's voice-over, or read time with no take, or its turn in a sequence, and follows when the take or the words
  change, at any speed from 0.05× to 1000×), mute it, play it backwards (smoothly, even sped up), or crop it: a rectangle, or Flatten, which straightens a board or screen
  filmed at an angle from its four corners. While placing a corner a magnifier shows it close up, − and +
  zoom the picture, and a rectangle snaps to halves, thirds and quarters, with guide lines while you drag (hold Alt to
  drag freely, Shift to keep the video's shape). ▶ plays it in place, round and round the cut, and every control works
  while it plays; Whole frame or Result picks what you see. Copy from another video takes the crop, speed, sound,
  direction or cut (tick which) from another edited video in the script. A slowed video in the exported file mixes its neighbouring frames, so it moves smoothly rather than in steps. Space plays, ← → step a frame, I and O set the cut. The video file is never changed; the edit is saved on its line in the
  script, and the tile, the timeline and the exports follow it. Reset brings back the whole video.
  Find a loop marks the video's best loops in green under the filmstrip (where the picture comes back to where it
  was), best on top; click one to cut there. With Repeat ("When the row is longer", or the "ends early" box on the
  timeline) a cut shorter than its row plays round and round until the row ends, instead of holding its last frame.
- **3D captures (Gaussian splats):** put a .spz, .sog, .ply, .splat or .ksplat file in a row like a picture. Its tile
  shows it from the front with a 3D tag; click it (or ✎ Edit) to look around (drag, the arrow keys, − / + or the
  wheel) and press Start: use this view: the tile, the timeline, the preview and the exports then show the row from
  there. Press End: use this view from another place (or pick Turn around it, Push in or Rise over it) and the camera
  glides from the start to the end over the row's time, played in the window (▶ and a scrubber), the preview and the
  saved video (drawn frame by frame, at the video's own shape). Captured on its side or upside down? Turn it over
  (Tip forward, Roll sideways, Spin round: a quarter turn each) until it stands up.
  The view is saved on its line; the file itself is never changed. Drawn by Spark, fetched only when a script has one.
- **Turn and crop a picture:** hover a photo in a row and click ✎ Edit: ↺ Left and ↻ Right turn a photo saved on its
  side, and Crop keeps a rectangle of it or flattens a board or screen photographed at an angle, with the same
  handles, magnifier and zoom as a video's (a small picture has Edit picture on its right-click menu). The photo itself
  is never changed; the edit is saved on its line, and the tile, the timeline, the video export and the Resolve /
  Premiere zip (as `name-edited.png`) show it. Copy from another picture takes the turn or crop (tick which) from
  another edited picture in the script. Replace (From this computer… or Reuse a file…) puts a newer version in the
  picture's place on its row, its turn, crop, credit and timing kept; the old file stays in the folder, Undo puts it
  back, and other rows using the old file are named with "Replace it there too".
- **Inset clips (clips on top):** clips that play in a small box over the picture (picture-in-picture), each from
  where you put it for its own length, across rows. They lie on the timeline's pictures as thin strips, along the
  top of a tile for a place high in the picture and along the bottom for one low; click a strip (or tap it) and
  they open upward, one line for each place, named ("Top left · small", "Placed by hand", the name kept at the
  timeline's left edge as it scrolls), with the playhead running
  up through them; they stay open while you work (playhead, zoom, View, the panel) and close on Esc, Close, a row's
  tile or a click outside the timeline, and nothing under the pointer moves as they open. Closed, a "Now"
  badge by the playhead picks a clip on show; pointing at a clip outlines its box on the preview. Add (on the slim Inset
  line under the voice-over, or in the open stack's corner) puts a new picture or clip, or reuses one (Reuse a file), at the
  playhead, and a file dragged in from your computer lands on the line under the pointer; drag a clip along its line
  or onto another one (its place changes), either end to trim it (no two clips overlap in one line). The lines are
  layers: the top one shows in front, in the preview, the video and the Resolve / Premiere zip; pick a line up and
  drag it higher or lower (or choose it and use ↑ ↓), so boxes that overlap in the picture each stay reachable on
  their own line; click it to pick one of nine spots and a size (S, M, L, Full), time it (its start and end, SW-2), or open its Edit window (cut, speed, crop). A dragged clip snaps to row starts, where a clip running on ends, the playhead and other insets (Alt drags freely); an inset waits for a clip running on under its row, as the row's own pictures do. It plays without
  its sound, and shows in the preview, the video and the Resolve / Premiere zip (on a track of its own).
- **Stitches (SW-1):** a clip on top's start or end can hold on to a spoken word, a row's start or end, or another
  clip's start or end, and follows it when the script changes. Open the clips on top, click an end, then click what
  it holds on to (the words and row edges light up), or drag the end and drop it on one; the clip's panel says what
  each end holds on to, with Let go, and Keeps its speed or Fits (a video plays faster or slower to fill the time).
  Dragging a stitched end, or double-clicking it, lets go; Ctrl+Z brings it back. A thread runs from each stitched
  end to what it holds on to; a stitch that loses its word stays where it was, flagged red, as does a clip a stitch
  carries past the script's end. Any stitched end can be given a gap in the panel ("0.5 s before" or after what it
  holds on to), and a row where nothing is said offers its middle ("halfway through row 3") to stitch to (SW-4).
- **Ready-made stitches (SW-2):** a clip on top's panel times it in one list. Its start: With its row, After the clip
  running on, a delay, or Stitch to…. Its end: Its own length (with its speed), Stop at the row's end, Fit its turn,
  Exactly… (a length), or Stitch to…. A row's own clip that is longer than its row: Stop at the row's end, Run on
  under the next row, or The row waits for it. Stop, Waits and Fit its turn are drawn on the timeline as stitches.
- **Insets together, anywhere:** inset clips in different places show at the same time (one top left, one bottom
  right), and clips one after another in the same place take turns there. Drag a clip on top's box, or a collage
  place (numbered and coloured, "1 · river.mp4"), on the preview to put it anywhere; click one to pick it (its panel
  opens) and size it by a corner (the opposite corner stays) or the dot in its middle (it grows or shrinks around the
  middle). Boxes snap to a quarter, a third, half, two thirds, three quarters and the whole frame, to the edges, the
  margin, thirds, the middle and each other, with a yellow line; hold Alt to place exactly. Fit its turn fills the gap
  until the next clip in its place, across rows, unless the clip stops at its row's end (with no next clip, it
  ends with its row).
- **Use as:** swap a clip between the row's pictures and the clips on top without adding it again. Use as on a clip on
  top's panel, or on the picked picture's bar in a row's panel, or "Use as: …" on a right-click of the clip (its strip,
  its picture in the row's line, its box on the preview): its own place in the collage, joined to a place (it plays
  in turn there), or a clip on top (from its turn, for its turn, stopping at the row's end; or the whole place as one
  line). It stays where it showed on screen, and the other places keep theirs. One Ctrl+Z undoes it.
- **Several files at once:** click each file you want in Reuse a file (no Shift needed), or pick several from the
  computer. They join what the row is: a sequence takes them in turn, a collage gives each its own place, and an empty
  row or a row of one picture becomes a collage. "Add as" beside Add in Reuse a file can make them a sequence, a
  collage or clips on top instead. Several added to the clips on top start at the playhead, each in its own corner.
- **Playback speed:** the timeline bar's View button opens a Speed slider that stops at 0.25×, 0.5×, 0.75×, 1×, 1.25×, 1.5×, 2×, 3×
  and 4×; double-click the value to type any speed from 0.25 to 4. Everything that plays follows it: takes (the
  voice keeps its pitch), rows with no take, the lit words, the playhead and the preview's video clips. Away from 1×, a small
  bubble beside the timeline's length says how long the script takes to watch at that speed ("0:13 at 2.00×"). The times
  shown stay the script's own. When it isn't 1×, the top bar's Play shows the speed too. Exports and the
  teleprompter don't change. This browser remembers it.
- **Mute:** the speaker on the timeline preview's bar, before ▶, turns the script's sound off while it plays (the
  takes; the clips in the preview are always silent there); the clock, the lit words and the pictures play on. It
  turns red while muted, and this browser remembers it. Exports and file previews keep their sound.
- **Text on the preview:** View on the timeline's bar also has two Text switches, Dialogue and On screen, in Write and Review;
  either, both or neither can be on. Dialogue lays the playing row's dialogue over the foot of the preview like a
  subtitle; On screen puts its On screen words at the top, like a title. Dialogue shows the sentence
  being said with its word lit when the take's words are timed, else the whole line. It is kept in the script
  (`preview text:`), so everyone sees the same; exports don't change.
- **Storyboard timeline:** a drawer at the bottom of the screen in Write and Review, across the whole width of the window (in Review up to the comments), the script laid out in time:
  sections, then each row with its pictures (every image or video in its Files, one after another, or side by side as
  a collage; photos show as small copies, so it scrolls smoothly with many of them; a video shows a still from its start (kept, so folding the timeline or coming back doesn't make it again); a row with none shows its On screen words, or else a small crossed-out
  picture), then the voice-over as a waveform (a row with no take gets its read time, a row with no dialogue "no words" and its placeholder length; click a row's voice-over box to set its length by hand: − and + in half seconds, a double-click on the number to type one, or the blue edge at the row's end to drag; on a row with a take or a read time it is an override with a small amber warning ("5 s of silence after the take", "Cuts the last 1 s of the take"), and the row's panel offers "Back to its take" or, on a silent row, "Use 4 s for every silent row", kept in the script; a pencil helper shows on hover in place of the length; the row being recorded shows red and grows as you speak, pushing the rows after it right). Click its bar, or Fold at its far right, to fold or
  unfold it, playing or not; folded, it is one slim bar with a thin strip of the blocks; open, the strip is the timeline's scroll bar,
  under the tracks: grey sections above the blue rows, a box around the part in view and the picked row lit. Click it,
  drag its box or use ◀ ▶ at its ends to scroll the timeline, and the script follows to the row in the middle; a section's name and length stay
  at the left while any of it is in view. It starts folded, and this
  browser remembers it for every script. Folded, scrolling down again once you're at the end of the script slides it
  open, and scrolling up folds it again (opened with its bar, it stays open). Open, it is only as tall as its tracks and one line under them (at most half the screen on a short window), and the script's last row
  always clears it. Playing or not it looks the same: the playhead, the preview and the picked block's panel stay put, and only the playhead moves. Hover a block for its dialogue (its length is a hover on the timeline's total too); click it to move the playhead to its start (playing, it plays on from there), bring its row into view, light it up, and pick its
  pictures, switch Sequence or Collage (the row's pictures are one line, each place a box in its colour: click the grey chain between two boxes and the second place plays after the first in the same place, sharing the row's time or cut on a word, in the exported video and Resolve / Premiere too; the chain inside a box splits it again; drag a picture onto another to change the order, into a box to join that place, or onto "Drop here: own place"; click a picture to pick it, and the bar under the line says what it is, keeps it in or out of the timeline and has its Use as; at the end of the line, after a divider, the Clips on top box: drag a picture in to put it on top for its turn, a place's name to put the whole place on top, or a clip out into a place to bring it back; a wrapped line starts with ↳; each place has a number and colour; under Where, Size and Arrange, a place's spot card (click another
  place to swap them), its position and size by hand (S M L Full or a number), ready-made layouts (eight for two places, five for three)
  and layouts saved for everyone in the folder (× to delete, Undo to bring back); the order is the row's Files order), or add a picture just for the timeline (Files shows those
  minimised, "+1 for the timeline"). A Hold (the last picture stays, in silence) or a Placeholder (a shot still to
  come, with its length) can follow any row; it shows as a bar between the rows too: click it to change it, ✕ to
  remove it (with Undo). A video longer than its row (the row's last picture) stops at the row's end, marked by a
  stitch's dashed purple thread. It shows on the video's own tile: its ▶ grows into a bar finished by a white box saying what it does
  ("cut", "under next" or "waits", with its length). Click the bar (or use the row's panel) to choose: "Run on under
  the next row" lets it play on while the voice-over carries on, the next row's pictures starting when it ends, drawn
  as a faded tail of the video joined to its own tile in one outline; "The row waits for it" holds the row in silence
  until the clip ends (the tile grows). A video shorter than its turn is marked where it ends: a dashed line and "ends · 1.5 s early", with the rest of its turn hatched, where its last frame holds. Play, the preview and both exports keep the same timing. In a sequence, click a word of the dialogue to start the next picture just before it (cut on a word): a blue line
  with the picture's number marks the cut, and with every cut used a click
  moves the nearest one. With a take, the cuts fall where the words are really said: a speech model (Whisper, in the
  browser, about 150 MB downloaded once per computer) hears each take once, in Write, right after it is recorded (and any
  take never heard when the script opens), and keeps the word timings with the take, so no other computer hears it again
  ("Words timed from the take" in its ▶ tooltip); until then, and for rows with no take, they are estimated. The row's panel says which.
  A playhead runs along it as the script plays (along the strip when folded), and a small preview shows the
  picture at the playhead, cutting from one to the next without a flicker, on the frame it is due, with a one-frame blend (the next picture
  is made ready under the one on show, so every picture in a collage or sequence cuts together). Its pictures are drawn on one canvas by the graphics card (Pixi.js): a photo at the size shown, a video scaled smoothly, so neither shows rough first; without WebGL they are the page's own pictures. It sits inside the open drawer, right of the
  tracks (there playing or not), or above the folded drawer's right end while playing. ⤢ makes it big, floating over the script: drag its bar to move it and its
  corner to resize it (or use the arrow keys on its ⠿ and its corner), and this browser keeps it where you left it,
  always between the top bar and the drawer. ✕ closes it until you click Show preview in the drawer's bar; this browser
  remembers whether it is closed, small or big, for every script. While the timeline is open the video at the playhead and the next two are copied into memory in the background (a thin bar
  on a video's block while it copies), so the preview plays them without waiting on the shared folder; Settings >
  Timeline sets how much memory they may use (1500 MB to start, 0 for none: past it they play from the folder). Drag the playhead's red dot, or press anywhere on the ruler, to jump: it pauses while you hold it,
  the tracks scroll when you reach their edge, and it plays from where you let go (← and → on the dot jump 5 s). While
  playing, the tracks keep the playhead in view, unless you've just scrolled them yourself. A long timeline opens zoomed in, as far as it takes for its rows to be read and no further out than its first 12 rows; − and + zoom, and so does the mouse wheel over the tracks, one step at a time and
  round the pointer (Shift+wheel scrolls them sideways; a wheel already scrolling the page carries on past the timeline); small grey words beside − + say so (a helper: Settings › Help and helpers). View holds what's set
  once in a while (Speed, Text, Wide / Upright) in a small panel; closed, it names anything not at its usual setting
  ("View · 1.50× · Upright"). Wide / Upright sets the video's
  shape for everyone (kept in the script): the preview turns upright and collages stack their pictures one above the
  other, here and in the exports. A collage of four is a 2×2 grid, wide or upright.
  Review shows the same timeline, read only: click a block to comment on its row ("row 2, on the timeline"). Kept in the row's `Timeline:` line in script.md.
  **Full:** the switch beside View (Drawer · Full · Storyboard) makes the timeline fill the window, with a bigger
  preview beside the tracks; its ⤢ grows it into a big one above them (kept for next time in this browser, ⤡ or Esc
  makes it small). The ` key (under Esc) steps through the three when you're not typing, and Esc goes back to the drawer. All three are the same timeline: the playhead, playing,
  zoom and the picked block carry over, and back in the drawer the script shows the playhead's row.
  In Full, small or grown, the lines for the clips on top are always there, above the tiles, with Add: picking a clip
  moves nothing on the screen, and Esc lets the clip go first, then goes back to the drawer.
  The drawer itself only follows along, so the script keeps most of the window: a picked block gets one line there
  (what it is, how many clips sit on top, Play from here, "Change it in Full"), and everything that changes a row's
  pictures, a hold, a placeholder or a clip on top is in Full. A clip on top picked in the drawer
  (its strip, by click or Enter, or its box on the preview) stays picked there: the line names it ("Clip on top ·
  leaf.jpg") and "Change it in Full" opens Full with it picked; Esc or a click on a tile lets it go.
  **Storyboard:** the switch's third choice shows the storyboard (as Export / Share's, with the same ticks, S/M/L and
  Print…) filling the window from side to side, however wide, the frame under the playhead outlined. A click on a frame moves the playhead there; a
  double click (or Enter) goes to it: back to the drawer, its row picked in the script. The ` key steps through all three.
- **Assets:** the Assets tab is an asset browser: every file and link in the script once, as a tile with its
  picture (a video skims under the pointer and shows its length, a sound shows its waveform) and the rows that use
  it. What needs doing is a band on top: files missing from the folder, then shots still to find or film. The two
  icons switch between tiles and a list with each file's kind, length, pixels, size and its row's words (a heading
  sorts); Order puts the tiles in one grid or row by row under the section names. The same Find and kind chips as
  Reuse a file narrow it, and "Needs doing" leaves only the band. A click on a file shows it big, as in Reuse a
  file, with ← and → through the files; an icon there opens it in a new tab. The arrow keys move across the tiles,
  Space shows one big. F2 on a file, or Rename on its right-click menu, renames it in the folder and in every row
  that uses it (Ctrl+Z takes it back). This script / Every script at the top switches to every script's files (and
  the wiki's), this script's first, as the script list's Files shows them: a click shows a file big, a script's
  name opens that script.
  Each shot still to find or film can be given to one or more people: + Who picks from the folder's people (Credits)
  or takes a name typed in, × takes someone off. Saved in the script's Files line (`(to find: Ana, Sam)`), so it
  saves, merges and shows in History like any edit.
  Quick-add: Add on a shot still to find chooses a file, reuses one from any script, or takes a link, and puts it in
  every row that has the note, in its place; a chosen file is named after the note ("Drone shot of a river.mp4").
  Find it… on a missing file copies a file in under the missing name, so the rows stay as they are. A file dropped
  on either does the same. Undo or Ctrl+Z takes it back.
  In the list, under each file, the start of its row's words (its dialogue, or its On screen words), so
  you can tell what it is for. The tab and the script list show how many files are missing. A row number goes to that row.
  At the bottom, "Not used in any row" lists the files in the script's assets/ that no row names, all ticked, with
  their size and the last version that used them; the broom button moves the ticked ones into the script's removed/
  folder (Undo for a few seconds; empty removed/ in Explorer when you're sure). A moved file that a row names again
  goes back to assets/ by itself.
  When some files still have a camera's name (IMG_, DSC, PXL_, Screenshot, long numbers), "Name files one by one · 3"
  shows each in turn, large, with its row's words and a box for its new name (Back, Skip, Rename and next; Enter
  renames and moves on). A rename changes the file in assets/ and every row that names it, as one change that Undo
  or Ctrl+Z takes back.
- **Two people:** the top of a script says who else is editing it, with a small spinner while their changes come in.
  When nobody else is, it says who was last here ("Sam · 12 min ago"), with an amber ring
  when Sam's computer went quiet without leaving (asleep, or off the drive), so their last typing may not be in yet.
  Click it to see everyone who opened the script in the last 30 days.
  Each person saves only their own small change files, so two computers never write the same file; their changes
  appear on their own, row by row, and only a place you both changed is shown side by side for you to pick. Works
  on a network drive, OneDrive or any shared folder. To keep the drive quiet, every save, comment or take also
  leaves a tiny note in one shared "what's new" folder (`.studio/news/`): an open script and the list look there
  every few seconds (an open script every 5 seconds while someone else is in it, every 30 when you're alone, so
  someone who just opened it shows up to 30 seconds later) and open a script's files only when it has news, with a full look every 2 minutes for edits
  made outside the website, and the website remembers where each folder is for the visit rather than asking the drive again.
  Someone else's new take can take up to 30 seconds to show. A script left open with nobody at the computer for 2 minutes (no mouse, key or scroll)
  stops looking altogether, and catches up the moment you move; the others see you as "last seen". Each open script
  tells the others it is still open once a minute, so a laptop closed without leaving shows as editing for up to 3
  minutes.
  Where it does read many files (History, comments, takes, Save .zip's media), it reads eight at a time, so a slow
  drive keeps you waiting far less.
- **When something goes wrong:** the message says so in plain words, where it happened, with a small grey copy icon after it.
  Every message has the same look: a box with a red edge for a problem, grey for a heads-up, green for a thing done. The icon
  copies the details for whoever is fixing it: what the website was doing, the browser's own error, the folder's name,
  the page, the live version, the browser and the time (plain text, ready to paste into Teams or an email). Hints
  such as "Give it a name first." have no icon.
- **Feedback:** Feedback… in the ? menu at the right end of the top bar. Click it, then click the part of the screen
  that's giving you trouble or could be better (it gets an orange outline), and write a short note. To reach
  something in a menu or dropdown, press Use the page on the small Feedback strip in the bottom-left corner (or U) and open it, then press Pick (or U) and click the item. While paused the strip is grey and every click, Shift+click and scroll bar works as usual; while picking, a click on a scroll bar picks it. Open on GitHub
  opens a new issue with your note and where the part is filled in, and copies a picture of the part to paste in
  (Ctrl+V); you sign in to GitHub and press Submit there. GitHub is public, so the script's words, its pictures and people's names
  are covered with solid grey boxes in the picture, and its name is left out, unless you untick or tick them. Only those are
  covered: everything the website itself says (buttons, headings, times, dates, counts, help lines) stays readable. The picture shows the part's row as it looks, with a chosen row's blue. To point at the exact spot, click the picture to put a blue ring on it, or drag to draw (circle something, draw an arrow); Undo and Clear take marks off, and the copied picture has them. No GitHub account? Copy instead copies the same text for
  Teams or an email.

Needs Chrome or Edge on a desktop computer. The ? at the right end of the top bar, on every screen (a touch dimmer
in a script; at the bottom right in the Teleprompter), has Feedback…, See the example, the link to the code on GitHub and the live version, "Version: PR #62" for
example: after a refresh it tells you whether a new version is live, hovering shows what that version added and when,
and clicking opens it on GitHub. A tab left open while a new version goes live says so and offers Reload, which
saves first (KP-11a).
