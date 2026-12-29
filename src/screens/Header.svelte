<script lang="ts" module>
  import { doubt, drive } from '../lib/drive.svelte';
  import { tourStep } from '../lib/tour';

  // This part's own cards in the guided tour (TR-1, lib/tour.md): the tour is made of what the screens declare.
  tourStep('write', 90, { target: 'actions', title: 'Play, share and export', text: 'Play the script, copy a link, print, or export. ⋯ has Find and replace, Teleprompter, Credits and Settings, where you can change the keyboard shortcuts or hide help text like this.' });
  tourStep('write', 230, { on: 3, target: 'actions', title: 'Export for what comes next', text: 'Export / Share makes what the others need: the timeline for Resolve or Premiere, an MP4, subtitles, a print or a storyboard. Copy the link to send someone the script itself.' });
  tourStep('review', 70, { target: 'actions', title: 'Approve or send back', text: 'When you are done, approve the script, or send it back to the writer with a note.' });
  tourStep('helpers', 95, { helper: 'replies-ask', target: 'list', peek: 'replies', title: 'Where replies to you show', text: 'On the script list (this button), For me lists replies to your comments, like this. The first time, a card asks where they should live; Settings › Script list changes it.' });

  // Something still open, listed before Approve (RV-5): a comment or suggestion (its id), or missing files (id '').
  // `who` sits between `head` and `after`, and `text` is the note's or the files' own words: both covered in Feedback's picture.
  export type Loose = { id: string; head: string; who?: string; after?: string; text: string; own?: boolean };
</script>

<script lang="ts">
  import IcFolder from '@lucide/svelte/icons/folder';
  import Icon from './Icon.svelte';
  import IcLock from '@lucide/svelte/icons/lock';
  import type { Turn } from '../lib/turns';
  import IcEllipsis from '@lucide/svelte/icons/ellipsis';
  import Notice from './Notice.svelte';
  import { settingsAsk } from '../lib/help.svelte';
  import { keys } from '../lib/keys';
  import { glide } from '../lib/glide';
  import ExampleTag from './ExampleTag.svelte';
  import FlagSteps from './FlagSteps.svelte';
  import CopyDetails from './CopyDetails.svelte';
  import HelpMenu from './HelpMenu.svelte';
  import PlayIcon from './PlayIcon.svelte';
  import { playback, rateText } from '../lib/speed.svelte';
  import { SAVE_FAILED } from '../lib/saving.svelte';
  import type { Seen } from '../lib/editing';
  import type { Format } from './Export.svelte';
  import type { Shared } from '../lib/share';
  import { shareLink } from '../lib/route';
  import Settings from './Settings.svelte';
  import Presence from './Presence.svelte';
  import { WORKING, type Reviewed } from '../lib/branches';
  import type { StatusAge } from '../lib/statusage';
  import CopiesLine from './CopiesLine.svelte';
  import type { Snippet } from 'svelte';
  import { seriesOf } from '../lib/history';
  import Spin from './Spin.svelte';
  import { keepRoom } from '../lib/keeproom';
  import { outside } from '../lib/outside';
  import { tabMenu } from '../lib/tabgrid';
  import { linkWords } from '../lib/replyquote';

  type Mode = 'write' | 'review' | 'history' | 'assets';
  let { folder, root, title, branch = '', branched = false, reviewed = null, elsewhere = false, onElsewhere = () => {}, ready, locked = false, archive = '', onArchive = () => {}, outThere = null, mode, writeCount = 0, reviewCount = 0, loose, missingCount, filesChecked = true, going = '', voiceText, voiceWpm, play, editors, seen = [], folding = '', reviewStatus, stateAge = null, heldCount = 0, status, problem = '', onAllow, onLoose, onMode, onStatus, onFind, onPrompt, onCredits, onPlugins, onExport, onAssist, onShare, onPlay, nextVersion, backMenu, closed = '', onQuick = () => {}, under }: {
    folder: string; root?: FileSystemDirectoryHandle; title: string; branch?: string; reviewed?: Reviewed | null; elsewhere?: boolean;
    branched?: boolean; // the script has open named branches: the working line shows its name too (#780)
    ready: boolean; mode: Mode;
    onElsewhere?: () => void; // go into the branch out for review, on Review
    locked?: boolean; // this branch is the published one (YT-1c): no Send for review, no Credits
    archive?: 'archive' | 'unarchive' | ''; // ⋯'s last item (Kiva, 2026-12-17): none while an older save is looked at
    onArchive?: (on: boolean) => void;
    outThere?: { on: string; name: string; named: boolean } | null; // another branch is the published one: the pill names it
    writeCount?: number; reviewCount?: number; loose: Loose[]; missingCount: number; filesChecked?: boolean; going?: string; voiceText: string; voiceWpm: number; editors: string[]; reviewStatus: string;
    stateAge?: StatusAge | null; // how long it has been in that status, and who put it there (#230)
    heldCount?: number; // comments on hold (RV-19): Send for review says they come back
    // Play the script (AU-2): null when there is nothing to play here; time is '' until it has started.
    play: { time: string; on: boolean; only: number } | null; onPlay: () => void;
    status: keyof typeof statusText;
    seen?: Seen[]; // who else has been here, newest first: "Sam was here 12 min ago" when nobody is editing (AP-37)
    folding?: string; // whose changes are being folded in now: a small spinner beside "… is editing" (FX-2)
    problem?: string; // why the last save failed, in the browser's words ("Writing script.md: NoModificationAllowedError: …")
    onAllow: () => void; onLoose: (id: string) => void; onMode: (to: Mode) => void;
    onStatus: (to: 'draft' | 'in review' | 'approved', note: string, message?: string) => void; onPrompt: () => void;
    onFind: () => void; // ⋯ › Find and replace, in Write (AP-32)
    onCredits: () => void; // ⋯ › Credits (AP-31)
    onPlugins: () => void; // ⋯ › Plugins (PL-1a)
    onAssist: () => void; // Export / Share › Screen with an assistant (WL-2f)
    onExport: (to: Format) => void; onShare: () => Promise<Shared>;
    nextVersion: (series: 'r' | 'ap') => Promise<{ name: string; still: boolean }>; // what Send for review or Approve makes (RV-9, #240)
    under?: Snippet; // a bar of its own under the top bar, counted in --bar-h (an older save looked at, HI-12)
    backMenu: Snippet<[() => void]>; // Send back's menu (#248, SendBack.svelte), given a way to close it
    closed?: Turn | ''; // the tab the script's step closes (RF-1, lib/turns.ts): drawn locked, a click shows the cue
    onQuick?: () => void; // the cue's "Make a quick fix" (RF-1b): Write opened for a typo while in review
  } = $props();
  // The Export menu's items, each opening the export screen on its format (EX-9).
  const EXPORTS: [Format, string][] = [['print', 'Print…'], ['storyboard', 'Storyboard…'], ['fountain', 'Fountain (.fountain)'], ['fdx', 'Final Draft (.fdx)'],
    ['voice', 'Voice-over (.mp3, .wav)'], ['edit', 'Resolve / Premiere (.zip)'], ['video', 'Video (.mp4)'], ['subtitles', 'Subtitles (.srt, .vtt)'], ['published', 'Published video']];

  const statusText = { saved: 'Saved', waiting: 'Editing…', saving: 'Saving…', failed: SAVE_FAILED, conflict: 'Not saved',
    locked: 'Not saved: the browser needs your OK to edit the folder' };
  // A failed save names the browser's error, so it can be reported (the field test on a shared folder): the name in
  // the bar, all of it on hover.
  const errorName = $derived(problem.split(': ')[1] ?? '');
  const shownStatus = $derived(status === 'failed' && errorName ? `Couldn't save (${errorName}), trying again` : status === 'saved' && drive.away ? 'Saved on this computer' : statusText[status]);
  $effect(() => void (status === 'failed' && doubt())); // the drive may be down (LF-2b)
  const bad = $derived(status === 'failed' || status === 'conflict' || status === 'locked');
  // What was just copied, said in the menu for a moment before it closes.
  // This branch's own state, said first when another branch is in review (#780).
  const OWN: Record<string, string> = { draft: 'Draft', approved: 'Approved', published: 'Published', archived: 'Archived' };
  let copied = $state<'' | 'link' | 'teams' | 'failed'>('');
  // Two menus, to keep the bar short (asked by the user): Export / Share (the link and the Teams message with their Copy buttons, #234, then Print,
  // Fountain, Final Draft and later exports, each opening the export screen, EX-9) and ⋯ (Find and replace in Write, Teleprompter, Credits, Settings).
  // 'approve': what is still open, before approving (RV-5, mock-up 20). It warns and never blocks.
  // 'send': a note for the reviewers, before sending (RV-8, mock-up 26). Optional; kept while the page is open.
  // 'back': the notes for the writer, before sending back (RV-13, #248); they see them at the top of Comments in Write.
  // 'turn': the cue under a closed tab (RF-1): why it is closed, and the step that opens it.
  let menu = $state<'' | 'more' | 'export' | 'approve' | 'send' | 'back' | 'turn'>('');
  let moreButton = $state<HTMLButtonElement>(), shareButton = $state<HTMLButtonElement>();
  let sendNote = $state('');
  let sendMakes = $state<{ name: string; still: boolean } | null>(null); // shown in the send panel once known
  let approveMakes = $state(''); // "ap1": what Approve makes (#240), on its button's hover and in its panel
  let settings = $state(false); // the Settings window (AU-3), opened from ⋯
  $effect(() => void (settingsAsk.helper && (settings = true))); // or from a helper's intro (HP-8), at that helper

  // Approve at once when nothing is open; otherwise list what is (mock-up 20), and History says how much was left.
  function approve(anyway = false) {
    if (loose.length && !anyway) {
      if (menu !== 'approve') knowApprove();
      return void (menu = menu === 'approve' ? '' : 'approve');
    }
    menu = '';
    onStatus('approved', loose.length ? `Approved, ${loose.length} still open` : 'Approved');
  }
  function send() {
    menu = '';
    onStatus('in review', 'Sent for review', sendNote.trim());
    sendNote = '';
  }
  async function openSend() {
    if (menu === 'send') return void (menu = '');
    menu = 'send';
    sendMakes = null;
    sendMakes = await nextVersion('r').catch(() => null);
  }
  async function knowApprove() {
    approveMakes = (await nextVersion('ap').catch(() => null))?.name ?? '';
  }
  // A closed tab (RF-1) asks for the step that opens it: from the cue, that step's own panel, on the tab it lives on.
  const tab = (to: Mode) => (closed === to ? void (menu = menu === 'turn' ? '' : 'turn') : onMode(to));
  function step() {
    if (closed === 'write') {
      if (mode !== 'review') onMode('review');
      menu = 'back';
    } else {
      if (mode !== 'write') onMode('write');
      void openSend();
    }
  }

  // Export / Share shows the link and a preview of the Teams message (#234): the message is made as the menu opens
  // (lib/share.ts, already escaped), and made again when copied, so the copy is never older than the click.
  const link = $derived(menu === 'export' ? shareLink(location.href) : '');
  let preview = $state<Shared | null>(null);
  function openShare() {
    if (menu === 'export') return void (menu = '');
    menu = 'export';
    preview = null;
    onShare().then((s) => (preview = s), () => {});
  }
  async function copyLink() {
    await copy('link', () => navigator.clipboard.writeText(link));
  }

  // Copy for Teams (EX-10): the message as formatted text, and as plain text for apps that don't take formatting.
  // The clipboard is given promises, so the click still counts while the Editor saves and reads History.
  async function copyTeams() {
    const shared = onShare();
    const as = (type: string) => shared.then((s) => new Blob([type === 'text/html' ? s.html : s.text], { type }));
    await copy('teams', () => navigator.clipboard.write([new ClipboardItem({ 'text/html': as('text/html'), 'text/plain': as('text/plain') })]));
  }

  async function copy(what: 'link' | 'teams', write: () => Promise<void>) {
    try {
      await write();
      copied = what;
    } catch {
      copied = 'failed';
    }
    setTimeout(() => ((copied = ''), (menu = '')), copied === 'failed' ? 2500 : 1200);
  }

  // The bar's height, for the column headings, Find, the side panel and scrolling to sit under it (UX-4). In the
  // example the "Example ▾" tag sits in it (RM-1): the blue strip it sticks under went.
  let barHeight = $state(0);
  $effect(() => {
    document.documentElement.style.setProperty('--bar-h', `${barHeight}px`);
    return () => document.documentElement.style.removeProperty('--bar-h');
  });

  const roomy = keepRoom(() => mode); // the switch keeps its place between tabs (KP-115, lib/keeproom.md)
  // A click outside the open menu's box (lib/outside.ts), or Esc, closes it.
  const shut = (which: string) => outside(() => menu === which && (menu = ''));
  // Esc closes the open menu (lib/keys.ts: a layer on top while it is open), the focus back on its button (KP-82).
  $effect(() => {
    if (menu) return keys.on({ Escape: () => ((menu === 'more' ? moreButton : menu === 'export' ? shareButton : null)?.focus(), (menu = ''), true) });
  });
</script>


<header bind:offsetHeight={barHeight}>
  <nav class="crumbs" class:locked={ready && status === 'locked'} aria-label="Breadcrumb">
    <!-- A folder icon back to the list (mock-up 30, the user's pick): it leaves room for the length beside Saved. -->
    <a href="#/" class="back" data-tour="list" aria-label="Back to {folder}" title="Back to {folder}">
      <Icon of={IcFolder} size={20} />
    </a>
    <!-- The name, and under it one grey line of what is true of the script: its state, Saved and its length (UI-3,
         board C of the top bar mock-up, Kiva's pick 2026-12-12; the state was a green pill on the right). -->
    <div class="named">
      <div class="line">
        <span class="title" title={title} data-hide>{title}</span>
        <!-- The branch worked in (HI-4c): picked on History's timeline. The working line is named too once there are
             branches (#780, Kiva's pick A: your branch first). -->
        <ExampleTag />
        {#if branch || branched}<span class="branch" title="The branch you are working in. History's timeline changes it."><span data-hide={branch ? '' : undefined}>{branch || WORKING}</span></span>{/if}
      </div>
      {#if ready}
        <div class="sub">
          <!-- Another branch is in review (HI-4d): this branch's own state comes first, and that one is a link after
               the length (#780, Kiva's pick A). -->
          {#if elsewhere && reviewed}<span class="state" title={stateAge?.title}><span class="dot" class:approved={reviewStatus === 'approved'} class:published={reviewStatus === 'published'}></span><span>{OWN[reviewStatus] ?? 'Draft'}</span></span>
          {:else if reviewStatus === 'approved' || (reviewStatus === 'in review' && mode !== 'review')}<span class="state" title={stateAge?.title}><span class="dot" class:review={reviewStatus !== 'approved'} class:approved={reviewStatus === 'approved'}></span><span>{reviewStatus === 'approved' ? 'Approved' : 'In review'}</span>{#if stateAge && (reviewStatus === 'approved' || stateAge.age !== 'just now')}<span class="age words">{reviewStatus !== 'approved' ? `for ${stateAge.age}` : stateAge.age === 'just now' ? 'just now' : `${stateAge.age} ago`}</span>{/if}</span>
          {:else if reviewStatus === 'published'}<span class="state" title={stateAge?.title}><span class="dot published"></span><span>Published</span>{#if stateAge}<span class="age">{stateAge.age}</span>{/if}</span>
          {:else if reviewStatus === 'archived'}<span class="state" title={stateAge?.title}><span class="dot archived"></span><span>Archived</span>{#if stateAge}<span class="age">{stateAge.age}</span>{/if}</span>{/if}
          <!-- Right after this branch's state, so a narrow window clips the length first (fresh-eyes review). -->
          {#if elsewhere && reviewed}<button class="link elsewhere" title="One branch is reviewed at a time. This takes you to it, on Review." onclick={onElsewhere}><span>{reviewed.version || 'A version'} is in review in <span data-hide={reviewed.branch ? '' : undefined}>{reviewed.name}</span></span></button>{/if}
          <!-- Another branch is the published one (YT-1c): named here; that branch is locked, this one is not. -->
          {#if outThere}<span class="state" title="The video was made from that branch, which is locked. This one can be edited."><span class="dot published"></span><span>Published{outThere.on ? ` · ${outThere.on}` : ''}{' · '}<span data-hide={outThere.named ? '' : undefined}>{outThere.name}</span></span></span>{/if}
          <!-- Saved, where Word and Google Docs put it (AP-16, the user's pick): it is about the script, not an action. -->
          <span class="status" class:bad role="status" data-tour="saved" title={status === 'failed' ? problem : undefined}>{shownStatus}</span>{#if status === 'failed'}<CopyDetails message={SAVE_FAILED} />{/if}
          <!-- The length follows Saved (mock-up 30, A), and steps aside for a red message. -->
          {#if voiceText && !bad}<span class="voice" title={voiceText.includes('/') ? 'Voice-over recorded so far, of the whole script (takes, plus read time for the rest)' : 'Read time of the whole script'}>{voiceText.includes('/') ? `${voiceText.replace('/', ' of ')} recorded` : `${voiceText} read time`}</span>{/if}
          {#if !bad}<CopiesLine />{/if}
        </div>
      {/if}
    </div>
    <!-- The browser took back its OK to edit the folder: only a click can ask again (mock-up 18, option A). -->
    {#if ready && status === 'locked'}<button class="allow" onclick={onAllow}>Allow editing</button>{/if}
  </nav>
  {#if ready}
    <nav class="modes" aria-label="Mode" {@attach shut('turn')}>
      <button aria-current={mode === 'write' ? 'page' : undefined} aria-disabled={closed === 'write' || undefined} class:closed={closed === 'write'} onclick={() => tab('write')}>
        Write{#if closed === 'write'}<Icon of={IcLock} size={14} />{/if}{#if writeCount}<span class="count" title="Comments and suggestions from the review, new to you" aria-label="{writeCount} new">{writeCount}</span>{/if}
      </button>
      <button aria-current={mode === 'review' ? 'page' : undefined} aria-disabled={closed === 'review' || undefined} class:closed={closed === 'review'} onclick={() => tab('review')}>
        Review{#if closed === 'review'}<Icon of={IcLock} size={14} />{/if}{#if going === 'review'}{@render opening()}{/if}{#if reviewCount}<span class="count" title="Rows changed since it was sent back, new to you" aria-label="{reviewCount} new">{reviewCount}</span>{/if}
      </button>
      <button data-tour="history-tab" aria-current={mode === 'history' ? 'page' : undefined} onclick={() => onMode('history')}>History{#if going === 'history'}{@render opening()}{/if}</button>
      <button aria-current={mode === 'assets' ? 'page' : undefined} onclick={() => onMode('assets')}>
        Assets{#if missingCount}<span class="count bad" aria-label="{missingCount} missing">{missingCount}</span>{:else if !filesChecked}<span class="checking" title="Checking for missing files"><Spin after={500} /></span>{/if}
      </button>
      {#if menu === 'turn' && closed}
        <div class="menu cue" role="region" aria-label="{closed === 'write' ? 'Write' : 'Review'} is closed">
          {#if closed === 'write'}
            <p>Write is closed while this is in review, so the version reviewed stays the version.</p>
            <p><b>Send back to writer</b> to keep writing.</p>
            <p>Just a typo? <button class="quickfix" onclick={() => ((menu = ''), onQuick())}>Make a quick fix</button></p>
          {:else}
            <p>Review opens once this is sent for review, so the reviewers read a version that holds still.</p>
            <p><b>Send for review</b> when it is ready.</p>
          {/if}
          <div class="actions"><button class="outline small" onclick={step}>{closed === 'write' ? 'Send back to writer…' : 'Send for review…'}</button></div>
        </div>
      {/if}
    </nav>
    {#snippet opening()}<span class="checking" title="Saving first, then opening it"><Spin after={500} /></span>{/snippet}
    <!-- The tour rings only its buttons (data-tour-piece), not who was here, the state or ?, nor the space before them. -->
    <div class="right" data-tour="actions" data-tour-pieces {@attach roomy}>
      <span class="room" aria-hidden="true"></span>
      <Presence {editors} {folding} {seen} />
      {#if reviewStatus === 'in review' && mode === 'review'}
        <span class="more" {@attach shut('back')} data-tour-piece>
          <button class="outline" class:pulse={menu === 'turn'} aria-label="Send back to writer" aria-expanded={menu === 'back'} onclick={() => (menu = menu === 'back' ? '' : 'back')}>Send back</button>
          {#if menu === 'back'}
            <div class="menu approve-menu" role="region" aria-label="Send back to writer">
              {@render backMenu(() => (menu = ''))}
            </div>
          {/if}
        </span>
        <span class="more" {@attach shut('approve')} data-tour-piece>
          <button class="dark" aria-expanded={loose.length ? menu === 'approve' : undefined} onclick={() => approve()}
            onpointerenter={knowApprove} onfocus={knowApprove} title={approveMakes ? `It becomes ${approveMakes} in History.` : undefined}>Approve</button>
          {#if menu === 'approve'}
            <div class="menu approve-menu" role="region" aria-label="Still open">
              <p class="lead">{loose.length} {loose.length === 1 ? 'thing is' : 'things are'} still open</p>
              <div {@attach glide} class="loose">
                {#each loose as item (item.id)}
                  <button onclick={() => ((menu = ''), onLoose(item.id))}><b>{item.head}{#if item.who}{' · '}<span data-hide>{item.who}</span>{/if}{item.after ?? ''}</b><span>{#if item.own}<span data-hide>{linkWords(item.text)}</span>{:else}{item.text}{/if}</span></button>
                {/each}
              </div>
              <p class="quiet help">You can still approve. They stay open in Review.</p>
              {#if approveMakes}
                <p class="makes"><span class="version-tag ap">{approveMakes}</span>It becomes {approveMakes} in History.</p>
              {/if}
              <div class="actions">
                <button class="outline" onclick={() => (menu = '')}>Keep reviewing</button>
                <button class="dark" onclick={() => approve(true)}>Approve anyway</button>
              </div>
            </div>
          {/if}
        </span>
      {:else if reviewStatus !== 'in review' && mode === 'write' && !locked}
        <span class="more" {@attach shut('send')} data-tour-piece>
          <button class="outline" class:pulse={menu === 'turn'} aria-expanded={menu === 'send'} disabled={elsewhere} title={elsewhere ? 'Another branch is in review. One is reviewed at a time.' : undefined} onclick={openSend}>Send for review</button>
          {#if menu === 'send'}
            <div class="menu approve-menu" role="region" aria-label="Send for review">
              <label class="lead" for="send-note">A note for the reviewers</label>
              <textarea {@attach glide} id="send-note" rows="4" bind:value={sendNote} {@attach (el) => el.focus()} placeholder="What should they look at? (optional)"></textarea>
              {#if sendMakes}
                <p class="makes"><span class="version-tag {seriesOf(sendMakes.name)}">{sendMakes.name}</span>{sendMakes.still ? `Still ${sendMakes.name}: nothing has changed since it.` : `It becomes ${sendMakes.name} in History.`}</p>
              {/if}
              {#if heldCount}
                <p class="held">{heldCount === 1 ? 'The comment on hold comes' : `The ${heldCount} comments on hold come`} back into the open list for the reviewers.</p>
              {/if}
              <div class="actions">
                <button class="outline" onclick={() => (menu = '')}>Cancel</button>
                <button class="dark" onclick={send}>Send for review</button>
              </div>
            </div>
          {/if}
        </span>
      {/if}
      {#if mode === 'write'}<FlagSteps />{/if}
      {#if play}
        <button data-tour-piece class="outline play" class:started={play.time} onclick={onPlay}
          aria-label={!play.time ? 'Play the script' : play.on ? 'Pause the script' : 'Carry on playing the script'}>
          <PlayIcon pause={play.on} /> {play.time || 'Play'}{#if play.only}<span class="only">Row {play.only} only</span>{/if}{#if playback.shown !== 1}<span class="rate" title="Playback speed, set on the timeline">{rateText(playback.shown)}</span>{/if}
        </button>
      {/if}
      <span class="more" {@attach shut('export')} data-tour-piece>
        <button class="outline" aria-haspopup="dialog" aria-expanded={menu === 'export'} bind:this={shareButton} onclick={openShare}>Export / Share</button>
        {#if menu === 'export'}
          <div class="menu share-menu" role="dialog" aria-label="Export and share">
            <!-- The link itself and the Teams message as it will look (#234, board 87), each with its Copy. -->
            <div class="share">
              <span class="label">Link</span>
              <div class="link-row">
                <input readonly value={link} aria-label="Link to this script" onfocus={(e) => e.currentTarget.select()} />
                <button class="outline small" aria-label={copied === 'link' ? 'Link copied' : 'Copy link'} onclick={copyLink}>{copied === 'link' ? 'Copied' : 'Copy'}</button>
              </div>
              <span class="help">Opens this script on Review, for anyone who has the shared folder.</span>
            </div>
            <div class="share">
              <span class="label">Teams message</span>
              <!-- inert: its links are only a picture of the message, not to be followed or tabbed to here. -->
              <div class="teams" aria-label="How it looks in Teams" inert>
                {#if preview}<div>{@html preview.shown}</div>{:else}<p class="waiting">…</p>{/if}
              </div>
              <button class="outline small teams-copy" onclick={copyTeams}>{copied === 'teams' ? 'Copied, paste it in Teams' : 'Copy for Teams'}</button>
            </div>
            {#if copied === 'failed'}<Notice small --notice-margin="4px 12px">Couldn't copy. Try again.</Notice>{/if}
            <span class="group rule">Export</span>
            {#each EXPORTS as [to, name] (to)}<button onclick={() => ((menu = ''), onExport(to))}>{name}</button>{/each}
            <span class="group rule">Pre-screen</span>
            <button onclick={() => ((menu = ''), onAssist())}>Screen with an assistant…</button>
          </div>
        {/if}
      </span>
      <span class="more" {@attach shut('more')} data-tour-piece>
        <button class="round dots" aria-label="More" title="More" aria-haspopup="menu" aria-expanded={menu === 'more'} bind:this={moreButton} onclick={() => (menu = menu === 'more' ? '' : 'more')}><Icon of={IcEllipsis} /></button>
        {#if menu === 'more'}
          <div class="menu" role="menu" aria-label="More" {@attach tabMenu(true)}>
            {#if mode === 'write'}<button role="menuitem" onclick={() => ((menu = ''), onFind())}>Find and replace</button>{/if}
            <button role="menuitem" onclick={() => ((menu = ''), onPrompt())}>Teleprompter</button>
            {#if !locked}<button role="menuitem" onclick={() => ((menu = ''), onCredits())}>Credits</button>{/if}
            <button role="menuitem" onclick={() => ((menu = ''), onPlugins())}>Plugins</button>
            <button role="menuitem" onclick={() => ((menu = ''), (settings = true))}>Settings</button>
            {#if archive}<span class="sep" role="separator"></span><button role="menuitem" onclick={() => ((menu = ''), onArchive(archive === 'archive'))}>{archive === 'archive' ? 'Archive script' : 'Unarchive'}</button>{/if}
          </div>
        {/if}
      </span>
      <HelpMenu tone="dim" />
    </div>
  {/if}
  {#if under}<div class="under">{@render under()}</div>{/if}
</header>

{#if settings}<Settings {voiceWpm} {root} onClose={() => ((settings = false), (settingsAsk.helper = null))} />{/if}

<style>
  header { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; padding: 10px 20px; border-bottom: 1px solid var(--line); }
  /* The bar stays at the top of the window (UX-4, board 75); its height is --bar-h, for what sticks under it. */
  .under { flex-basis: 100%; }
  header { position: sticky; top: 0; z-index: var(--z-bar); background: var(--ground); } /* over the timeline drawer (z 4) and its preview */
  /* An open menu is over the toasts and helper cards (z 10, 11): it can't leave the bar's layer, so the bar rises with it. */
  header:has(.menu) { z-index: var(--z-pop); }
  /* html's scroll-padding-top counts the bar's own place as hidden, so focusing a button in it (Tab, a click)
     scrolled the page to "show" it. Each thing in the bar counts as drawn one bar lower: always in view. */
  header :global(*) { scroll-margin: calc(-1 * var(--bar-h, 0px)) 0 var(--bar-h, 0px); }
  .crumbs { display: flex; align-items: center; gap: 6px; flex: 1 1 260px; min-width: 0; } /* below that the bar wraps */
  /* The long "Not saved" and Allow editing don't fit beside the tabs: the bar wraps instead of hiding them. */
  .crumbs.locked { flex: 1 0 auto; max-width: 100%; }
  .back { display: inline-flex; flex: none; align-items: center; justify-content: center; width: 44px; height: 44px; margin-left: -10px;
    border-radius: var(--radius-l); color: var(--muted); }
  .back:hover { background: var(--tray); color: var(--accent); }
  .branch { flex: none; max-width: 160px; padding: 1px 9px; border: 1px solid var(--line-strong); border-radius: var(--pill); font-size: var(--text-s); font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .named { display: flex; flex-direction: column; min-width: 0; }
  .line { display: flex; align-items: center; gap: 6px; min-width: 0; }
  .title { font-size: var(--text-l); font-weight: 600; line-height: 1.3; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  /* One grey line under the name (UI-3): what is true of the script, each fact after a middle dot. */
  .sub { display: flex; align-items: center; min-width: 0; font-size: var(--text-s); line-height: 1.3; color: var(--muted); white-space: nowrap; overflow: hidden; }
  .sub > :global(* + *)::before { content: ' · '; white-space: pre; color: var(--muted); }
  /* The title side and the buttons side grow alike, so the tabs sit in the middle of the window (#188, the user's
     pick); a side with more in it than its half pushes them over; it wraps whole onto a line of its own (fit-content) before its buttons wrap. */
  .right { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 4px; flex: 1 1 260px; min-width: fit-content; margin-left: auto; }
  .right > * { white-space: nowrap; }
  .room { flex: none; margin-right: -4px; } /* KP-115: the room kept for the widest tab's buttons; no gap of its own */
  .right :global(.outline), .right .dark { padding: 0 12px; } /* narrower than elsewhere: the bar is one line at 1280 */
  .modes { display: flex; gap: 2px; padding: 3px; border-radius: var(--radius-xl); background: var(--tray); }
  .modes button { min-height: 40px; padding: 0 8px; border: 0; border-radius: var(--radius-l); background: none; color: var(--muted); font-size: var(--text-l); font-weight: 500; }
  .modes button[aria-current] { background: var(--ground); box-shadow: var(--shadow-1); color: var(--ink); }
  /* A tab the script's step closes (RF-1): greyed, with a lock; a click shows the cue under the tabs and the button
     that opens it pulses twice. */
  .modes { position: relative; }
  .modes button.closed { display: inline-flex; align-items: center; gap: 4px; color: var(--faint); }
  .cue { left: 0; right: auto; width: 320px; gap: 8px; padding: 14px; white-space: normal; font-size: var(--text-m); }
  .cue p { margin: 0; }
  .modes .cue button { min-height: 36px; padding: 0 12px; border: 1px solid var(--line-strong); background: var(--ground); color: var(--ink); font-size: var(--text-m); } /* inside the tabs' box: not a tab */
  .modes .cue button:hover { border-color: var(--accent); }
  .modes .cue .quickfix { min-height: 0; padding: 0; border: 0; background: none; color: var(--accent); text-decoration: underline; }
  .pulse { animation: pulse 1.2s ease 2; }
  @keyframes pulse { from { box-shadow: 0 0 0 0 color-mix(in srgb, var(--accent) 55%, transparent); } to { box-shadow: 0 0 0 10px transparent; } }
  @media (prefers-reduced-motion: reduce) { .pulse { animation: none; outline: 2px solid var(--accent); } }
  .count { display: inline-block; min-width: 20px; margin-left: 6px; padding: 1px 6px; box-sizing: border-box; border-radius: var(--radius-xl);
    background: var(--accent); color: var(--white); font-size: var(--text-s); text-align: center; }
  .checking { --spin: var(--accent); margin-left: 6px; color: var(--muted); }
  .count.bad { background: var(--danger); }
  .state { display: inline-flex; align-items: center; white-space: nowrap; }
  .state .dot { margin-right: 6px; }
  .sub .elsewhere { min-height: 0; padding: 0; font: inherit; color: inherit; }
  .sub .elsewhere > span { text-decoration: underline; text-underline-offset: 2px; }
  .sub .elsewhere:hover { color: var(--ink); }
  .dot { flex: none; display: inline-block; width: 7px; height: 7px; border-radius: var(--round); background: var(--faint); }
  .dot.review { background: var(--status-review); }
  .dot.approved { background: var(--status-approved); }
  .dot.published { background: var(--accent); }
  .dot.archived { border-radius: 0; background: var(--faint); } /* square, as on the list */
  .sep { display: block; height: 1px; margin: 4px 0; background: var(--line); }
  /* How long (#230): "· 2 days", the "· " drawn here so the text is just the time. It goes first when the bar is narrow. */
  .age { font-weight: 400; }
  .age::before { content: ' · '; white-space: pre; } .age.words::before { content: ' '; } /* "In review for 5 weeks" (KP-78) */
  @media (max-width: 1180px) { .age { display: none; } }
  /* The speed's badge on Play (AU-15) takes about the age's room, so the age goes sooner while it shows. */
  .status, .voice { flex: none; white-space: nowrap; font-variant-numeric: tabular-nums; } /* the dot before each is drawn, so the text stays just the words */
  .status.bad { color: var(--danger); }
  .allow { flex: none; min-height: 36px; margin-left: 4px; padding: 0 14px; border: 0; border-radius: var(--radius-l); background: var(--ink); color: var(--white); font-size: var(--text-m); font-weight: 500; white-space: nowrap; }
  .play { display: inline-flex; align-items: center; gap: 8px; font-variant-numeric: tabular-nums; }
  /* A take played on its own (AU-13). */
  .only { font-size: var(--text-s); font-weight: 600; }
  /* The speed when it isn't 1× (AU-15): it waits while the timeline's slider is held. */
  .rate { padding: 1px 6px; border-radius: var(--radius-xl); background: var(--accent); color: var(--white); font-size: var(--text-s); font-weight: 600; }
  .play.started { border-color: var(--accent); background: var(--accent-tint); color: var(--accent); }
  .more { position: relative; }
  /* ⋯ is round like ? beside it (UI-5, Kiva's pick 2026-12-13): the two icon buttons share a shape, the words keep theirs. */
  .dots { font-size: var(--text-4xl); line-height: 1; }
  .menu { position: absolute; z-index: 6; top: calc(100% + 6px); right: 0; display: flex; flex-direction: column; align-items: stretch;
    min-width: 220px; padding: 6px; border: 1px solid var(--line); border-radius: var(--radius-xl); background: var(--ground);
    box-shadow: var(--pop-shadow); font-size: var(--text-l); }
  .menu > button:not(.dark) { min-height: 36px; padding: 0 10px; border: 0; border-radius: var(--radius-m); background: none; color: var(--ink);
    font-size: var(--text-l); text-align: left; }
  .menu > button:not(.dark):hover { background: var(--tray); }
  .group { margin: 4px 12px 2px; font-size: var(--text-s); color: var(--muted); }
  .group.rule { margin-top: 6px; padding-top: 8px; border-top: 1px solid var(--line); }
  .failed { padding: 4px 12px; font-size: var(--text-m); color: var(--danger); }
  .share-menu > * { flex-shrink: 0; } .share-menu :global(*) { scroll-margin: 0; } /* Share (#234): link, Teams message, exports; KP-110 holds it to the window (Header.md) */
  .share-menu { width: 360px; max-width: calc(100vw - 32px); max-height: calc(100dvh - var(--bar-h, 0px) - 32px); overflow-y: auto; overscroll-behavior: contain; white-space: normal; }
  .share { display: flex; flex-direction: column; gap: 6px; padding: 6px 12px; }
  .share .label { font-size: var(--text-s); font-weight: 600; color: var(--muted); }
  .share .help { font-size: var(--text-s); color: var(--muted); }
  .link-row { display: flex; gap: 6px; }
  .link-row input { flex: 1; min-width: 0; min-height: 32px; padding: 0 8px; border: 1px solid var(--line); border-radius: var(--radius-m);
    background: var(--surface); font: 12px ui-monospace, Menlo, monospace; color: var(--ink-2); }
  .small { min-height: 32px; padding: 0 10px; font-size: var(--text-m); }
  .teams-copy { align-self: flex-start; }
  /* A small picture of the message in Teams: its lavender and its purple links. */
  .teams { padding: 10px; border: 1px solid var(--accent-tint-strong); border-radius: var(--radius-m); background: var(--accent-tint); font-size: var(--text-m); line-height: 1.5;
    overflow-wrap: anywhere; }
  .teams :global(p) { margin: 0; }
  .teams :global(a) { color: var(--accent-dark); }
  .teams .waiting { color: var(--muted); }
  /* A long note scrolls the menu, which stays inside the window under the bar (#789). */
  .approve-menu { width: 380px; gap: 12px; padding: 16px; white-space: normal; max-height: calc(100dvh - var(--bar-h, 0px) - 32px); overflow-y: auto; }
  .approve-menu p { margin: 0; }
  .lead { font-weight: 600; }
  .approve-menu textarea { box-sizing: border-box; width: 100%; min-height: 96px; padding: 10px 12px; border: 1px solid var(--line-strong);
    border-radius: var(--radius-l); font: inherit; font-size: var(--text-l); line-height: 1.5; resize: vertical; }
  .quiet { font-size: var(--text-m); color: var(--muted); }
  .makes { display: flex; align-items: center; gap: 8px; margin: 0; font-size: var(--text-m); }
  .held { margin: 0; padding: 8px 10px; border-radius: var(--radius-l); background: var(--flag-tint); font-size: var(--text-m); line-height: 1.45; color: var(--ink-2); }
  .loose { display: flex; flex-direction: column; gap: 2px; max-height: 280px; overflow-y: auto; }
  .loose button { display: flex; flex-direction: column; justify-content: center; min-height: 44px; padding: 4px 8px; border: 0; border-radius: var(--radius-m);
    background: none; color: var(--ink); font-size: var(--text-m); text-align: left; }
  .loose button:hover { background: var(--tray); }
  .loose b { font-weight: 600; }
  .loose span { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--muted); }
  .actions { display: flex; justify-content: flex-end; gap: 8px; }
</style>
