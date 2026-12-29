<script lang="ts" module>
  import { opens } from '../lib/opening.svelte';
  import type { Column } from '../lib/printcolumns';
  // Print's choices: a Notes column on each row, Notes lines on every page (how many), the text size in %, the columns that
  // print (EX-16), the page turned sideways (EX-18), and the credits after the rows (AP-31).
  export type PrintChoices = { column: boolean; lines: number; scale: number; hidden: Column[]; landscape: boolean; credits: boolean;
    citeMarks: boolean; citeSources: boolean; names: boolean }; // names: file names under the files (EX-31, off at first) // citations (AP-8): the marks, and the Sources page at the end
  import type { StoryFrame } from '../lib/storyboard';
  import type { Show } from './Storyboard.svelte';
  // The storyboard to print (BD-1): its frames, the details under them and how many to a line.
  export type Board = { frames: StoryFrame[]; show: Show; per: number };
  export type Format = 'print' | 'storyboard' | 'fountain' | 'fdx' | 'voice' | 'edit' | 'video' | 'subtitles' | 'published';
</script>
<script lang="ts">
  // The export screen (EX-9, board 27): opened from Export / Share on one format, in place of the script. Formats
  // on the left; the format showing draws the real result in the middle and its settings and Print… or Save on the
  // right (AR-3: each in its own Export*.svelte, inside ExportFrame). Settings are remembered in this browser.
  import { keys } from '../lib/keys';
  import { ExportSession } from '../lib/exportsession.svelte';
  import { safeName } from '../lib/folder';
  import type { Script } from '../lib/script';
  import ExportEdit from './ExportEdit.svelte';
  import { publishedOn } from '../lib/published';
  import { VideoPage } from '../lib/videopage.svelte';
  import ExportPrint from './ExportPrint.svelte';
  import ExportPublished from './ExportPublished.svelte';
  import ExportScreenplay from './ExportScreenplay.svelte';
  import ExportStoryboard from './ExportStoryboard.svelte';
  import ExportSubtitles from './ExportSubtitles.svelte';
  import ExportVideo from './ExportVideo.svelte';
  import ExportVoice from './ExportVoice.svelte';
  import HelpMenu from './HelpMenu.svelte';

  // version: "r3", or "" for a draft (Editor's `version()`, which saved what was waiting).
  // missing: the script's files not in the folder (Editor's check), for what placeholders still need (#227).
  // published: the script's status is Published (YT-1). branch: the branch worked in, '' for script.md.
  let { script, dir, folder, title, version, start, missing = new Set(), published = false, branch = '', elsewhere = '', onPrint, onStoryboard, onBack, onPublish, onUnpublish }: {
    script: Script; dir: FileSystemDirectoryHandle; folder: string; title: string; version: string; start: Format; missing?: Set<string>;
    published?: boolean; branch?: string;
    elsewhere?: string; // the name of another branch the video was published from (YT-1c), '' when none
    onPrint: (choices: PrintChoices) => void; onStoryboard: (board: Board) => void; onBack: () => void;
    onPublish: (link: string) => Promise<boolean>; onUnpublish: () => Promise<boolean>;
  } = $props();
  opens('window: Export');

  const FORMATS: { id: Format; name: string }[] = [
    { id: 'print', name: 'Print / PDF' },
    { id: 'storyboard', name: 'Storyboard (print, PDF)' },
    { id: 'fountain', name: 'Fountain (.fountain)' },
    { id: 'fdx', name: 'Final Draft (.fdx)' },
    { id: 'voice', name: 'Voice-over (.mp3, .wav)' },
    { id: 'edit', name: 'Resolve / Premiere (.zip)' },
    { id: 'video', name: 'Video (.mp4)' },
    { id: 'subtitles', name: 'Subtitles (.srt, .vtt)' },
    { id: 'published', name: 'Published video' },
  ];
  // svelte-ignore state_referenced_locally (the screen opens on `start`; the list on the left changes it)
  let format = $state<Format>(start);
  const name = $derived(safeName(title) || 'script');
  // What outlives a change of format: the takes, the script laid out in time, the voice-over, a file being made.
  const session = new ExportSession(() => ({ dir, script, voiceShowing: format === 'voice' }));

  // The published video's page (YT-1, video.md): read as the screen opens, for the top bar's date; what is still
  // waiting to be saved goes as the screen closes.
  // svelte-ignore state_referenced_locally (the page lasts as long as the export screen)
  const page = new VideoPage(dir, folder);
  $effect(() => () => page.leave());
  const date = $derived(publishedOn(page.video.published));

  // Esc goes back to the script, unless typing in a box (lib/keys.ts).
  $effect(() => keys.on({ Escape: (e) => !(e.target as HTMLElement).closest?.('input, textarea') && (onBack(), true) }));
</script>


<header>
  <nav class="crumbs" aria-label="Breadcrumb">
    <a href="#/"><span data-hide>{folder}</span></a>
    <span aria-hidden="true">/</span>
    <button class="title" onclick={onBack}><span data-hide>{title}</span></button>
    <span aria-hidden="true">/</span>
    <span class="here">Export</span>
  </nav>
  {#if published || elsewhere}<span class="stand on">Published{date ? ` · ${date}` : ''}{#if elsewhere}{' · '}<span data-hide>{elsewhere}</span>{/if}</span>
  {:else if format === 'published'}<span class="stand">Not published yet</span>{/if}
  <button class="outline" onclick={onBack}>Back to the script</button>
  <HelpMenu tone="dim" />
</header>

<div class="export">
  <nav class="formats" aria-label="Export as">
    <span class="group">Export as</span>
    {#each FORMATS as f (f.id)}
      <button aria-pressed={format === f.id} onclick={() => (format = f.id)}>{f.name}</button>
    {/each}
  </nav>

  {#if format === 'print'}
    <ExportPrint {script} {dir} {title} {version} {onPrint} />
  {:else if format === 'storyboard'}
    <ExportStoryboard {session} {script} {dir} {title} {version} {missing} onPrint={onStoryboard} />
  {:else if format === 'fountain' || format === 'fdx'}
    {#key format}<ExportScreenplay {script} kind={format} {title} {name} {version} />{/key}
  {:else if format === 'voice'}
    <ExportVoice {session} {script} {name} />
  {:else if format === 'edit'}
    <ExportEdit {session} {script} {dir} {title} {name} />
  {:else if format === 'video'}
    <ExportVideo {session} {script} {dir} {name} {missing} />
  {:else if format === 'published'}
    <ExportPublished {page} {session} {script} {dir} {name} {missing} {published} {branch} {elsewhere} {onPublish} {onUnpublish} onSubtitles={() => (format = 'subtitles')} />
  {:else}
    <ExportSubtitles {session} {script} {dir} {name} />
  {/if}
</div>

<style>
  header { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 16px; padding: 10px 24px; border-bottom: 1px solid var(--line); }
  .crumbs { display: flex; align-items: center; gap: 6px; flex: 1 1 280px; min-width: 0; font-size: var(--text-l); }
  .crumbs a, .crumbs .title { display: inline-flex; align-items: center; min-height: 44px; padding: 0 4px; border: 0; background: none;
    color: var(--muted); text-decoration: none; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .crumbs a:hover, .crumbs .title:hover { color: var(--accent); }
  .crumbs span[aria-hidden] { color: var(--faint); }
  .here { font-size: var(--text-l); font-weight: 600; }
  .stand { padding: 4px 10px; border-radius: var(--pill); background: color-mix(in srgb, var(--ink) 6%, var(--ground)); color: var(--muted); font-size: var(--text-m); font-weight: 500; white-space: nowrap; }
  .stand.on { background: color-mix(in srgb, var(--accent) 9%, var(--ground)); color: var(--accent-dark); }
  .export { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 24px; max-width: 1400px; margin: 0 auto; padding: 24px 24px 64px; }
  .formats { flex: 0 0 200px; display: flex; flex-direction: column; gap: 2px; padding: 6px; border: 1px solid var(--line); border-radius: var(--radius-xl); }
  .group { margin: 4px 10px; font-size: var(--text-s); color: var(--muted); }
  .formats button { min-height: 44px; padding: 0 12px; border: 0; border-radius: var(--radius-m); background: none; text-align: left; font-size: var(--text-l); color: var(--ink); }
  .formats button:hover { background: var(--surface-sunken); }
  .formats button[aria-pressed='true'] { background: var(--tray); font-weight: 600; }
</style>
