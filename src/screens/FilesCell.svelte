<script lang="ts" module>
  import { tourStep } from '../lib/tour';

  // This part's own cards in the guided tour (TR-1, lib/tour.md): the tour is made of what the screens declare.
  tourStep('write', 30, { target: 'files', title: 'Pictures and files', text: 'Drop a file here, paste a link, note something still to find, or pick a file from another script. Click one to preview it; ✎ Edit on a video cuts, speeds up or crops it.' });
  tourStep('helpers', 10, { helper: 'pencils', sign: '.pencil', title: 'A pencil means you can rename', text: 'Double-click any name with a pencil beside it to edit it. The pencil is only the sign: double-click works without it.' });
  tourStep('helpers', 50, { helper: 'grip', sign: '.file-grip', demo: 'drag', title: 'Drag a file to another row', text: 'The grip on a file says it can be dragged to another row to use it there too. The rows that can take it light up.' });
  tourStep('helpers', 60, { helper: 'drop-cells', target: 'files', drop: true, demo: 'drop', title: 'Drop files on a row', text: 'Drag a file from your computer over the page: every Images & files cell lights with “Drop here”. Let go on one and the file is in that row.' });
</script>

<script lang="ts">
  import { focusNow } from '../lib/focusnow';
  import IcPencil from '@lucide/svelte/icons/pencil';
  import Icon from './Icon.svelte';
  import IcGripVertical from '@lucide/svelte/icons/grip-vertical';
  import IcX from '@lucide/svelte/icons/x';
  import IcPlus from '@lucide/svelte/icons/plus';
  import IcUpload from '@lucide/svelte/icons/upload';
  import IcFolder from '@lucide/svelte/icons/folder-open';
  import IcLink from '@lucide/svelte/icons/link';
  import IcSearch from '@lucide/svelte/icons/search';
  import AddMenu from './AddMenu.svelte';
  import Notice from './Notice.svelte';
  import { onDestroy, untrack } from 'svelte';
  import { citedIn, type CiteKit } from '../lib/cite';
  import CitePicker from './CitePicker.svelte';
  import CiteCard from './CiteCard.svelte';
  import { problem } from '../lib/problems';
  import Preview from './Preview.svelte';
  import { iconOf } from './FileTile.svelte';
  import SharedFiles from './SharedFiles.svelte';
  import EditClip from './EditClip.svelte';
  import EditSplat from './EditSplat.svelte';
  import { inSlot, readEdit, withEdit, type ClipEdit } from '../lib/clipedit';
  import { addAsset, assetFile } from '../lib/folder';
  import { usable } from '../lib/usable';
  import { openFile } from '../lib/openfile';
  import { makePreview, revokePreview, type Preview as Made } from '../lib/preview';
  import { fileKind, kindName, unnamed } from '../lib/filekinds';
  import { thumbKey } from '../lib/thumbs';
  import { sizeText } from '../lib/time';
  import { readFileRef, timelineOnly, withLine } from '../lib/script';
  import { linkSite, namedLink, namedWords, setFileOption, shortLink } from '../lib/fileline';
  import { near } from '../lib/near';
  import { fileDrag } from '../lib/filedrag.svelte';
  import { handsOf, lift, slotTo } from '../lib/lift.svelte';
  import { helpers } from '../lib/helpers.svelte';
  import { pastedName } from '../lib/pasted';
  import { click, double } from '../lib/clicks';
  import { acts } from '../lib/acts';
  import { plugging } from '../lib/plugged.svelte';
  import { addAsForLines, addedAs, type AddAs } from '../lib/addas';
  import type { Row } from '../lib/script';
  import { Replacer, sharedRows } from '../lib/replace.svelte';

  // files: the row's Files lines. root and here: the picked folder and this script's folder name, for "Reuse a
  // file…" (AS-1, #262); row: the row's number. onChange: called with the new list. onNotice: a message for the page.
  // came: a line just added from a comment's files (RV-12), and whose: "From Sam's comment" under its chip.
  let {
    files,
    came = null,
    dir,
    root,
    here,
    row,
    id = '',
    onChange,
    onRemoved = () => {},
    onNotice,
    cite,
    locked = false,
    fitTo = () => null,
    whole,
    onTimelineFile,
  }: {
    files: string[];
    came?: { line: string; from: string } | null;
    dir: FileSystemDirectoryHandle;
    root: FileSystemDirectoryHandle;
    here: string;
    row: number;
    id?: string;
    onChange: (files: string[], line?: string) => void; // `line`: the row's Timeline line changed with them
    whole?: Row; // the row itself: files added join what it is (lib/addas.md), its Timeline line changed with them
    onRemoved?: (label: string, before: string[]) => void; // a line taken out with ×, and the list before (Undo, UX-10)
    onNotice: (message: string) => void;
    cite?: CiteKit; // a picture's credit (AP-8): a citation after the file's line
    locked?: boolean; // a published script (YT-1c): files open and show their credit, none is added, edited or removed
    fitTo?: (path: string) => { seconds: number; what: string } | null; // a clip's turn in the row, for one fitted to it (AS-20)
    onTimelineFile?: (path: string) => void; // a file only for the timeline, clicked on its strip: the timeline opens in Full on it (TL-4)
  } = $props();

  // Credits (AP-8): quotes beside a file's × (an X until credited, a check after) cite where it came from; a credited file shows "Credit [3]", which opens its card.
  let crediting = $state<{ i: number; pick: boolean } | null>(null);
  const creditOf = (line: string) => citedIn(line)[0] ?? '';
  function setCredit(i: number, key: string | null) {
    crediting = null;
    const next = setFileOption(files[i], 'credit', key);
    onChange(files.map((l, j) => (j === i ? next : l)));
  }

  // A video's edit (AS-5), or a picture's turn and crop (AS-6): ✎ Edit on its tile opens the window; what it hands
  // back is written on the file's line. A GIF (it moves), a TIFF and a PDF have none; nor has a file whose name says no
  // kind (FT-1: previewed from inside it, but the timeline goes by the name).
  let editing = $state<number | null>(null);
  const editable = (p: Made, path: string) => !unnamed(path) && (p.kind === 'video' || p.kind === 'splat' || (p.kind === 'image' && !/\.gif$/i.test(path)));
  // A picture's tile under SMALL px wide has no ✎ Edit over it (it would cover the picture, and a carry can't start on
  // a button): its right-click menu still has Edit picture.
  const SMALL = 110;
  let wide = $state<Record<string, number>>({}); // each picture's width as shown, by path
  function edited(i: number, edit: ClipEdit) {
    editing = null;
    replace.done = null;
    replace.cancel();
    const next = withEdit(files[i], edit);
    if (next !== files[i]) onChange(files.map((l, j) => (j === i ? next : l)));
  }

  // Replace (AS-33, lib/replace.svelte.md): a newer version of a picture takes the old one's place on this row, its
  // edit, credit and timing kept; the Edit window opens again on it with a note (Undo, the other rows using the old file).
  let replacePicker = $state<HTMLInputElement>();
  let swapping = $state(false); // Reuse a file open for Replace
  const replace = new Replacer({ files: () => files, whole: () => whole, editing: () => editing, rows: sharedRows(), dir: () => dir,
    onChange: (f, l) => onChange(f, l), onNotice: (m) => onNotice(m),
    shown: async (path, file) => void (made.has(path) || keep(path, await makePreview(file, path, thumbKey(dir.name, path)), file.size)) });
  function replaceFrom(i: number, way: 'choose' | 'reuse', edit: ClipEdit) {
    replace.start(i, edit);
    if (way === 'choose') replacePicker?.click();
    else swapping = true;
  }

  // AS-19 (Kiva's pick A, 2026-12-16): + Add is the Add dropdown (AddMenu, as in Assets); Paste a link and Describe
  // what to find open one small box in the cell, which knows a link from words as it always did.
  // With the `row-add` helper off (Kiva 2026-12-17: "Maybe as a helper??") it is the grey + Add that unfolds the old
  // form instead: Choose a file…, Reuse a file…, and one box for a link or words ('all').
  let adding = $state<false | 'link' | 'words' | 'all'>(false);
  let browsing = $state(false);
  // The add menu closes on Escape from any of its controls and on a click outside it (#263); while "Reuse a
  // file…" is open, clicks land in that box and its own Escape closes only it. Feedback's own panel leaves it open,
  // so a note can be written about it.
  let form = $state<HTMLFormElement>();
  let addLine = $state<HTMLElement>();
  const away = (e: PointerEvent) => {
    const at = e.target as Element;
    if (adding && !browsing && !form?.contains(at) && !at.closest?.('[data-feedback-ui]')) adding = false;
    if (renaming && !renameForm?.contains(at) && !at.closest?.('[data-feedback-ui]')) renaming = null;
  };
  function escape(e: KeyboardEvent) {
    if (e.key !== 'Escape') return;
    e.stopPropagation();
    adding = false;
    requestAnimationFrame(() => addLine?.querySelector('button')?.focus());
  }
  // The lines last added from another script, and that script's title, shown under each chip.
  let copied = $state<{ line: string; from: string }[]>([]);
  // Previews of files in the script's folder, by path (AP-19), and the size of each found file, named on chips with
  // no preview. Linked images use their link.
  let previews = $state<Record<string, Made | null>>({});
  let sizes = $state<Record<string, number>>({});
  // AP-39: previews are made once the cell comes near the screen (`near`); until a file's is tried, a grey box of
  // about its size holds the place (`.stand-in`), so the row doesn't jump when it comes.
  let shown = $state(false);
  let tried = $state<Set<string>>(new Set());

  // Each file's preview is made once and kept while its line is in the row: a new line makes only its own, so the
  // others don't blink or load again (2026-12-04). A copy just made hands over the preview it made from the picked file.
  const made = new Map<string, Made | null>();
  let wanted = new Set<string>();
  const again = new Set<string>();
  $effect(() => {
    const paths = files.map(readFileRef).filter((ref) => ref.kind === 'path').map((ref) => ref.target);
    if (!shown) return;
    wanted = new Set(paths);
    for (const [path, preview] of made) if (!wanted.has(path)) (revokePreview(preview), made.delete(path));
    // A file that wasn't there is looked for again whenever the row's files change (it may have synced since).
    untrack(() => paths.forEach((path) => tried.has(path) && !made.has(path) && again.add(path)));
    void untrack(fill);
  });
  onDestroy(() => {
    copies.forEach((copy) => copy.stop.abort()); // left mid-copy: the half-written file is taken away
    copies.forEach((copy) => revokePreview(copy.preview));
    wanted = new Set();
    made.forEach(revokePreview);
    made.clear();
  });
  let filling = false;
  async function fill() {
    if (filling) return;
    filling = true;
    try {
      const next = () => [...wanted].find((p) => !made.has(p) && (!tried.has(p) || again.has(p)));
      for (let path; (path = next()); ) {
        again.delete(path);
        const file = await assetFile(dir, path);
        const preview = file ? await makePreview(file, path, thumbKey(dir.name, path)) : null;
        if (!wanted.has(path) || made.has(path)) revokePreview(preview);
        else keep(path, file ? preview : undefined, file?.size);
      }
    } finally {
      filling = false;
    }
  }
  // undefined: the file isn't there (yet), so only its chip shows; null: no preview after all, so its chip says its
  // kind and size.
  function keep(path: string, preview: Made | null | undefined, size: number | undefined) {
    if (preview !== undefined) made.set(path, preview);
    previews = { ...previews, [path]: preview ?? null };
    if (size !== undefined) sizes = { ...sizes, [path]: size };
    tried = new Set([...tried, path]);
  }

  // A video or sound the browser can't play after all: back to a chip with its kind and size.
  function failed(path: string) {
    previews = { ...previews, [path]: null };
  }

  // Files added only for the storyboard timeline (SB-1) are small thumbnails in one line under the row's own (TL-4,
  // Kiva's pick B 2026-12-21): as many as fit the cell's width, then "+3". `room`: the strip's width for thumbnails.
  const onTimeline = $derived(files.map((line, i) => ({ line, i })).filter(({ line }) => timelineOnly(line)));
  let room = $state(0);
  const THUMB = 34; // a thumbnail (30 px) and its gap
  const fit = $derived(room >= onTimeline.length * THUMB ? onTimeline.length : Math.max(0, Math.floor((room - 30) / THUMB)));

  let typed = $state('');
  // AP-23: a link gets a name. Typing or pasting a link opens a name box under it (a paste moves the focus there);
  // the pencil on a link's chip opens the same two boxes, filled in, in place of the chip.
  let naming = $state('');
  let nameBox = $state<HTMLInputElement>();
  const isLink = (text: string) => /^https?:\/\/\S+$/i.test(text.trim());
  function linkPasted(e: ClipboardEvent) {
    if (isLink(e.clipboardData?.getData('text') ?? '')) requestAnimationFrame(() => nameBox?.focus());
  }
  // A placeholder (plain words, "Drone shot (to find)") is edited the same way, in one box (`words`).
  let renaming = $state<{ i: number; link: string; name: string; words?: boolean } | null>(null);
  // A click on a link opens it, after the wait for a second click: a double-click renames it (AR-7, lib/clicks.md).
  // With Ctrl, Shift, Alt or the middle button the browser opens it its own way.
  function openLink(e: MouseEvent, link: string) {
    if (e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    click(e, () => window.open(link, '_blank', 'noopener,noreferrer'));
  }
  let renameForm = $state<HTMLFormElement>();
  // A locked script's link keeps its name (YT-1c): no way in, where Save would have silently kept the old one.
  const renameIf = (i: number) => !locked && rename(i);
  function rename(i: number) {
    const ref = readFileRef(files[i]);
    renaming = ref.kind === 'words' ? { i, link: '', name: ref.label, words: true } : { i, link: ref.target, name: ref.label === ref.target ? '' : ref.label };
  }
  function renamed(event: SubmitEvent) {
    event.preventDefault();
    if (!renaming) return;
    const { i, link, name, words } = renaming;
    renaming = null;
    const next = words ? namedWords(files[i], name) : namedLink(files[i], name, link);
    if (next !== files[i]) onChange(files.map((l, j) => (j === i ? next : l)));
  }
  function removeAt(i: number, label: string) {
    const before = [...files];
    onChange(files.filter((_, j) => j !== i));
    onRemoved(label, before);
  }
  // What a file can do (AR-7b, lib/acts.md): its right-click menu, each the same call as its button.
  const fileActs = (i: number) => () => {
    const ref = readFileRef(files[i]);
    const credited = !!creditOf(files[i]);
    return [
      ref.kind === 'path' && { name: 'Open', run: () => void openAsset(ref.target) },
      ref.kind === 'link' && { name: 'Open the link', run: () => void window.open(ref.target, '_blank', 'noopener,noreferrer') },
      ref.kind === 'path' && previews[ref.target] && editable(previews[ref.target]!, ref.target) && !locked && { name: { video: 'Edit clip', splat: 'Edit view' }[previews[ref.target]!.kind as string] ?? 'Edit picture', run: () => (editing = i) },
      ...(ref.kind === 'path' ? (plugging.at?.all ?? []).map((p) => ({ name: `Open in ${p.name}`, run: () => void handTo(p.id, ref.target) })) : []),
      ref.kind === 'link' && !locked && { name: 'Rename', run: () => rename(i) },
      ref.kind === 'words' && !locked && { name: 'Edit', run: () => rename(i) },
      !!cite && ref.kind !== 'words' && (!locked || credited) && { name: credited ? 'See its credit' : 'Add a credit', run: () => (crediting = { i, pick: !credited }) },
      '-' as const,
      !locked && { name: 'Remove', run: () => removeAt(i, ref.label), danger: true },
    ];
  };
  let picker: HTMLInputElement;

  // Open in a plugin (PL-1b): the file is handed to it as if dropped on it; what it makes can come back to this row.
  async function handTo(plugin: string, path: string) {
    const file = await assetFile(dir, path);
    if (!file) return onNotice(`${path} isn't in the script's folder. If someone just added it, the shared folder may still be syncing.`);
    plugging.at?.handOver(plugin, file, id, row);
  }

  async function openAsset(path: string) {
    const file = await assetFile(dir, path);
    if (!file) {
      onNotice(`${path} isn't in the script's folder. If someone just added it, the shared folder may still be syncing.`);
      return;
    }
    openFile(file, path);
  }

  function picked() {
    const chosen = Array.from(picker.files ?? []);
    picker.value = '';
    addFiles(chosen);
  }

  // Files dropped from Explorer (#262): while files are over the page every cell has a dashed outline
  // (`fileDrag`), and this one turns solid under the pointer; dropped, they are copied in as Choose a file… does.
  let cell = $state<HTMLElement>();
  const hover = $derived(fileDrag.on && !!fileDrag.at && !!cell?.contains(fileDrag.at));
  // The `drop-cells` helper (HP-3): while files are over the page every cell is outlined and says "Drop here". Off,
  // only the cell under the pointer shows (solid, "Drop to add to row 7"), and a drop works the same.
  const invites = $derived(fileDrag.on && helpers.on('drop-cells'));
  const carriesFiles = (e: DragEvent) => !!e.dataTransfer?.types.includes('Files');
  function dragover(e: DragEvent) {
    if (locked || !carriesFiles(e)) return;
    e.preventDefault();
    e.dataTransfer!.dropEffect = 'copy';
  }
  function dropped(e: DragEvent) {
    if (locked || !carriesFiles(e)) return;
    e.preventDefault();
    helpers.used('drop-cells');
    addFiles(Array.from(e.dataTransfer!.files));
  }

  // A file of this row can be carried (AR-7c, Lift.md): to another row, which then uses it too (Write adds the same
  // line, never a copy), or out of the rows, which takes it off this one. The browser's own drag of a picture or a
  // link is refused, or Chrome would hand the preview over as a new file (2026-12-07). Outside Write there is nothing
  // to carry to, and no manager.
  // The library comes a moment after the screen (AR-7e): each file is made a thing to carry then.
  const hands = handsOf();
  const carry = (line: string, i: number) => (node: HTMLElement) => {
    const carrier = hands?.now;
    if (!carrier || locked || !id) return;
    const stop = (e: DragEvent) => e.preventDefault();
    node.addEventListener('dragstart', stop);
    const thing = new carrier.lib.Draggable({ id: `file ${id} ${i} ${line}`, element: node, type: 'file', data: { row: id, line, i, label: readFileRef(line).label } }, carrier.manager);
    return () => (node.removeEventListener('dragstart', stop), thing.destroy());
  };
  // The `grip` helper: while a file is carried, every other row shows it would take it, and the one under it says so.
  const takes = $derived(!!lift.file && lift.file.row !== id && !locked && helpers.on('grip'));
  // A file carried over its own row changes the order (2026-12-11): the gap nearest the pointer, between the middles
  // of the other files, is where it lands, and a blue line shows it. The carried file and the library's stand-in for it
  // (both `data-file-i` of the carried one) are left out. The pointer is followed in the capture phase (Lift.md).
  const ordering = $derived(!!lift.file && lift.file.row === id && lift.over === id && !locked);
  $effect(() => {
    if (!ordering || !cell) return;
    const from = lift.file!.i;
    const follow = (e: PointerEvent) => {
      let slot = files.length;
      for (const el of cell!.querySelectorAll<HTMLElement>('[data-file-i]')) {
        const i = Number(el.dataset.fileI);
        if (i === from) continue;
        const box = el.getBoundingClientRect();
        if (e.clientY < box.top + box.height / 2) { slot = i; break; }
      }
      lift.slot = slot;
    };
    window.addEventListener('pointermove', follow, true);
    // Effects run after the put-down is handled, so Write has read the slot by then.
    return () => (window.removeEventListener('pointermove', follow, true), (lift.slot = null));
  });
  const slotShown = $derived(ordering && lift.slot !== null && slotTo(lift.file!.i, lift.slot) !== null ? lift.slot : -1);
  const taking = $derived(takes && lift.over === id);

  // A screen grab pasted with Ctrl+V while the cell (or anything in it) has the focus (#304): only pictures are
  // taken, named "pasted 2026-11-18 21-14.png" (a grab is always called image.png); text pastes as usual.
  function pasted(e: ClipboardEvent) {
    const pictures = Array.from(e.clipboardData?.files ?? []).filter((file) => file.type.startsWith('image/'));
    if (!pictures.length || locked) return;
    e.preventDefault();
    addFiles(pictures.map((file) => new File([file], pastedName(file, new Date()), { type: file.type })));
  }

  // Files being copied into the script's folder: each shows a tile at once (with its still or picture, made from the
  // picked file, not the copy), a bar while it copies, and × to stop. Its line joins the row once the copy is whole.
  type Copy = { id: number; file: File; done: number; preview?: Made | null; error?: string; stop: AbortController; as: AddAs };
  let copies = $state<Copy[]>([]);
  let copyId = 0;
  let line = Promise.resolve(); // one copy at a time, in the order chosen
  const copyOf = (id: number) => copies.find((c) => c.id === id);

  // Files added join what the row is, decided once for them all (Kiva 2026-12-16, lib/addas.md): each as it lands.
  // Only new pictures count (lib/addas.md): a chosen file's line is taken as its name in assets/ until it is copied.
  const asNow = (lines: string[]): AddAs => (whole ? addAsForLines({ ...whole, files }, lines) : 'sequence');
  // `told`: a notice already given for these files (a HEIC saved as a JPEG), kept in front of one this adds.
  function join(lines: string[], as: AddAs, told = '') {
    if (!whole) return onChange(lines.reduce((list, l) => withLine(list, l), files));
    const out = addedAs({ ...whole, files }, lines, as);
    onChange(out.files, out.line === whole.timeline ? undefined : out.line);
    if (out.said) onNotice(told ? `${told} ${out.said}` : out.said);
  }
  function addFiles(chosen: File[]) {
    if (!chosen.length) return;
    adding = false;
    const as = asNow(chosen.map((f) => `assets/${f.name}`));
    for (const file of chosen) {
      const id = ++copyId;
      copies.push({ id, file, done: 0, stop: new AbortController(), as });
      if (fileKind(file.name)) preview(id, file);
      line = line.then(() => copyIn(id));
    }
  }

  // A copy's tile gets its picture, made from the picked file.
  function preview(id: number, file: File) {
    void makePreview(file).then((preview) => {
      const copy = copyOf(id);
      if (copy) copy.preview = preview;
      else revokePreview(preview);
    });
  }

  // Each file is first taken as every browser shows it (lib/usable.md): itself, or a JPEG for a phone's HEIC, said
  // in a note. One at a time, in this line: a batch of phone photos converted at once would take all the memory.
  async function copyIn(id: number) {
    const copy = copyOf(id);
    if (!copy) return; // stopped while it waited
    try {
      const { file, said } = await usable(copy.file);
      if (said) onNotice(said);
      if (copy.stop.signal.aborted) return;
      if (file !== copy.file) {
        copy.file = file;
        preview(id, file);
      }
      const path = await addAsset(dir, file, { signal: copy.stop.signal, onProgress: (done) => (copy.done = done) });
      if (copy.preview !== undefined && !made.has(path)) keep(path, copy.preview, file.size);
      copies = copies.filter((c) => c.id !== id);
      join([path], copy.as, said);
    } catch (e) {
      if (copy.stop.signal.aborted) return;
      copy.error = problem("Couldn't copy it into the script's folder.", 'copying a file into the script', e);
    }
  }

  function stopCopy(id: number) {
    const copy = copyOf(id);
    if (!copy) return;
    copy.stop.abort();
    if (copy.preview) revokePreview(copy.preview);
    copies = copies.filter((c) => c.id !== id);
  }

  function copyAgain(id: number) {
    const copy = copyOf(id);
    if (!copy) return;
    [copy.error, copy.done, copy.stop] = [undefined, 0, new AbortController()];
    line = line.then(() => copyIn(id));
  }

  // The picture a copy's tile shows while it copies: a video's still, a picture, a PDF's page.
  const tilePicture = (p: Made | null | undefined) =>
    p?.kind === 'video' ? p.still : p && 'url' in p && p.kind !== 'audio' && p.kind !== 'splat' ? p.url : '';

  // One or more files from Reuse a file, in the order picked; this script's own ones were not copied (no "from").
  function addShared(added: { line: string; from: string }[], as?: AddAs) {
    join(added.map((a) => a.line), as ?? asNow(added.map((a) => a.line)));
    copied = added.filter((a) => a.from);
    adding = false; // the window closes itself once every file is in (KP-13)
  }

  function addTyped(event: SubmitEvent) {
    event.preventDefault();
    const line = isLink(typed) ? namedLink(typed, naming) : typed.trim();
    if (line) onChange([...files, line]);
    typed = naming = '';
    adding = false;
  }
</script>

<svelte:window onpointerdown={(e) => (away(e), crediting && !(e.target as Element).closest?.('.credit-pop, .credit, .credit-add') && (crediting = null))} />

{#snippet credit(label: string, i: number)}
  {#if cite && readFileRef(files[i]).kind !== 'words' && (!locked || creditOf(files[i]))}
    {@const done = !!creditOf(files[i])}
    <!-- Solid quotes (the user's pick, replacing ©): a red X while the file has no credit, a blue check once it has. -->
    <button class="remove credit-add" class:done aria-label={done ? `Credit for ${label}` : `Add a credit for ${label}`}
      title={done ? 'Credited: see its source' : 'No credit yet: cite where this came from'}
      onclick={() => (crediting = { i, pick: !done })}>
      <svg width="18" height="18" viewBox="-1 -1 27 27" aria-hidden="true">
        <path d="M5 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z" fill="currentColor" /><path transform="translate(11 0)" d="M5 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z" fill="currentColor" />
        {#if done}
          <circle class="badge check" cx="19" cy="19" r="6" /><path d="M16.3 19.1l1.9 1.9 3.5-3.6" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
        {:else}
          <circle class="badge x" cx="19" cy="19" r="6" /><path d="M16.8 16.8l4.4 4.4M21.2 16.8l-4.4 4.4" stroke="#fff" stroke-width="1.8" stroke-linecap="round" />
        {/if}
      </svg>
    </button>
  {/if}
{/snippet}
<!-- The `grip` helper (AR-7c, the user's pick 8C): a sign that the file can be carried. It drags at once. -->
{#snippet grip()}
  {#if hands && !locked}<span class="grip file-grip" title="Drag up or down to change the order, or to another row to use it there too" ><Icon of={IcGripVertical} /></span>{/if}
{/snippet}
{#snippet remove(label: string, i: number)}
  {#if !locked}<button class="remove" aria-label="Remove {label}" onclick={() => removeAt(i, label)}><Icon of={IcX} /></button>{/if}
{/snippet}

<!-- tabindex: a click on the cell gives it the focus, so Ctrl+V lands here (#304). -->
<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_static_element_interactions -->
<div class="files" class:target={invites || takes} class:drop-over={hover || taking} data-tour="files" use:near={() => (shown = true)} tabindex="0"
  role="group" aria-label="Images and files, row {row}" bind:this={cell} ondragover={dragover} ondrop={dropped} onpaste={pasted}>
  {#if hover}<span class="drop-here">Drop to add to row {row}</span>{:else if taking}<span class="drop-here">Drop to use it here too</span>{:else if invites && !locked}<span class="drop-here all">Drop here</span>{/if}
  {#each files as line, i (i + line)}
    {#if !timelineOnly(line)}
    {@const ref = readFileRef(line)}
    {@const preview = ref.kind === 'path' ? previews[ref.target] : null}
    {@const waiting = ref.kind === 'path' && !!fileKind(ref.target) && !tried.has(ref.target)}
    {#if preview && preview.kind !== 'audio'}
      <!-- #209: a file with a preview has no chip; its name and × fade in over the bottom of the preview on hover or
           focus, so the row's height never changes. A sound's slim player keeps its chip (a name over it would hide it). -->
      <!-- svelte-ignore a11y_no_static_element_interactions -->
      {#if slotShown === i}<span class="slot" aria-hidden="true"></span>{/if}
      <span class="shot" data-file-i={i} {@attach carry(line, i)} {@attach acts(fileActs(i))}>
        {@render grip()}
        <Preview {preview} name={ref.label} edit={editable(preview, ref.target) ? inSlot(readEdit(line), fitTo(ref.target)?.seconds) : null} onWidth={(px) => (wide[ref.target] = px)} onOpen={() => (preview.kind === 'splat' ? !locked && (editing = i) : openAsset(ref.target))} onFail={() => failed(ref.target)} />
        <span class="over">
          {#if editable(preview, ref.target) && !locked && (preview.kind === 'video' || preview.kind === 'splat' || (wide[ref.target] ?? 0) >= SMALL)}
            <button class="edit" aria-label="Edit {ref.label}" title={{ video: 'Cut, speed, sound, direction and crop', splat: 'Choose where the camera looks from' }[preview.kind as string] ?? 'Turn and crop'} onclick={() => (editing = i)}>
              <Icon of={IcPencil} size={12} />Edit</button>
          {/if}
          {@render credit(ref.label, i)}
          <span class="name" title={ref.target} data-hide>{ref.label}</span>
          {@render remove(ref.label, i)}
        </span>
        {#if editing === i && preview.kind === 'video'}
          <EditClip name={ref.label} path={ref.target} url={preview.url} {row} start={readEdit(line)} fit={fitTo(ref.target)} onDone={(edit) => edited(i, edit)} {onNotice} />
        {:else if editing === i && preview.kind === 'splat'}
          <EditSplat name={ref.label} url={preview.url} {row} start={readEdit(line)} seconds={fitTo(ref.target)?.seconds ?? null} onDone={(edit) => edited(i, edit)} />
        {:else if editing === i && editable(preview, ref.target)}
          <EditClip name={ref.label} path={ref.target} url="" picture={() => assetFile(dir, ref.target)} {row} start={readEdit(line)} onDone={(edit) => edited(i, edit)} {onNotice}
            onReplace={whole ? (way, edit) => replaceFrom(i, way, edit) : undefined} replaced={replace.note(i)} />
        {/if}
      </span>
    {:else}
    {#if preview}
      <Preview {preview} name={ref.label} onOpen={() => openAsset(ref.target)} onFail={() => failed(ref.target)} />
    {:else if waiting}
      <span class="stand-in {fileKind(ref.target)}" aria-hidden="true"></span>
    {/if}
    {#if renaming?.i === i && renaming.words}
      <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
      <form class="add-form" bind:this={renameForm} onsubmit={renamed}
        onkeydown={(e) => e.key === 'Escape' && (e.stopPropagation(), (renaming = null))}>
        <span class="name-line">
          <input bind:value={renaming.name} aria-label="Placeholder" {@attach focusNow} />
          <button class="put">Save</button>
        </span>
        <span class="help drop-hint">Describe it, then Enter</span>
      </form>
    {:else if renaming?.i === i}
      <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
      <form class="add-form" bind:this={renameForm} onsubmit={renamed}
        onkeydown={(e) => e.key === 'Escape' && (e.stopPropagation(), (renaming = null))}>
        <input bind:value={renaming.link} aria-label="Link" />
        <span class="name-line">
          <input bind:value={renaming.name} placeholder="Name" aria-label="Name for the link" {@attach focusNow} />
          <button class="put">Save</button>
        </span>
        <span class="help drop-hint">Name it (optional), then Enter</span>
      </form>
    {:else if !waiting || fileKind(ref.target) === 'audio'}
    {#if slotShown === i}<span class="slot" aria-hidden="true"></span>{/if}
    <span class="chip" data-file-i={i} {@attach carry(line, i)} {@attach acts(fileActs(i))}>
      {@render grip()}
      {#if ref.kind === 'link'}
        <!-- AP-23: the name and the site it goes to (a link with no name: its address, site first); the whole address on hover. -->
        {@const named = ref.label !== ref.target}
        <a href={ref.target} target="_blank" rel="noopener noreferrer" title={ref.target} class:named
          onclick={(e) => openLink(e, ref.target)} ondblclick={(e) => double(e, () => renameIf(i))} onkeydown={(e) => e.key === 'F2' && renameIf(i)}><span data-hide>{named ? ref.label : shortLink(ref.target)}</span></a>
        {#if named}<span class="site">· <span data-hide>{linkSite(ref.target)}</span></span>{/if}
        {#if !locked}<button class="remove rename pencil" aria-label="Rename {ref.label}" title="Rename the link" onclick={() => rename(i)}>
          <Icon of={IcPencil} size={13} />
        </button>{/if}
      {:else if ref.kind === 'path'}
        <button class="open" title={ref.target} onclick={() => openAsset(ref.target)}><span data-hide>{ref.label}</span>{#if sizes[ref.target] !== undefined && !previews[ref.target]}<span class="kind">{` · ${kindName(ref.target)}, ${sizeText(sizes[ref.target])}`}</span>{/if}</button>
      {:else}
        <!-- A placeholder's words: double-click or F2 edits them, as the pencil does (the same box as a link's name). -->
        <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_static_element_interactions -->
        <span class="words" tabindex={locked ? undefined : 0}
          ondblclick={() => !locked && (helpers.used('pencils'), rename(i))} onkeydown={(e) => e.key === 'F2' && renameIf(i)}><span data-hide>{ref.label}</span></span>
        {#if !locked}<button class="remove rename pencil" aria-label="Edit {ref.label}" title="Edit the placeholder" onclick={() => rename(i)}>
          <Icon of={IcPencil} size={13} />
        </button>{/if}
      {/if}
      {@render credit(ref.label, i)}
      {@render remove(ref.label, i)}
    </span>
    {/if}
    {/if}
    {#if cite && creditOf(line)}
      <button class="credit" onclick={() => (crediting = { i, pick: false })}>Credit <span class="mark">{cite.label(creditOf(line)) ?? '[?]'}</span></button>
    {/if}
    {#if cite && crediting?.i === i}
      <!-- svelte-ignore a11y_no_static_element_interactions -->
      <div class="credit-pop" onkeydown={(e) => e.key === 'Escape' && (e.stopPropagation(), (crediting = null))}>
        {#if crediting.pick}
          <CitePicker root={cite.root} onPick={(key) => setCredit(i, key)} onClose={() => (crediting = null)} />
        {:else}
          {@const key = creditOf(line)}
          <CiteCard {key} label={cite.label(key) ?? '[?]'} found={cite.find(key)} root={cite.root}
            onChange={locked ? undefined : () => (crediting = { i, pick: true })} onRemove={locked ? undefined : () => setCredit(i, null)} />
        {/if}
      </div>
    {/if}
    {@const copy = copied.find((c) => c.line === line)}
    {#if copy}<span class="copied">Copied from <span data-hide>{copy.from}</span></span>
    {:else if came?.line === line}<span class="copied">From {came.from}</span>{/if}
    {/if}
  {/each}
  {#if slotShown === files.length}<span class="slot" aria-hidden="true"></span>{/if}
  {#if onTimeline.length}
    <!-- TL-4: the timeline's own files, one fixed line, so the row's height never changes; a click opens Full on one. -->
    <!-- data-dots off: a ⋯ beside a 30 px thumbnail would cover the next one; right-click still gives its menu. -->
    <div class="strip" role="list" aria-label="Only on the timeline, row {row}" data-dots="off">
      <span class="said">Timeline</span>
      <span class="thumbs" bind:clientWidth={room}>
        {#each onTimeline.slice(0, fit) as { line, i } (i + line)}
          {@const ref = readFileRef(line)}
          {@const preview = ref.kind === 'path' ? previews[ref.target] : null}
          {@const picture = tilePicture(preview)}
          {@const Kind = iconOf(ref.target)}
          <span class="thumb" role="listitem" data-file-i={i} {@attach carry(line, i)} {@attach acts(fileActs(i))}>
            <button class="see" title={ref.target} aria-label="Show {ref.label} on the timeline" onclick={() => onTimelineFile?.(ref.target)}>
              {#if picture}<img src={picture} alt="" draggable="false" />
              {:else if ref.kind === 'path' && fileKind(ref.target) && !tried.has(ref.target)}<span class="stand-in-small" aria-hidden="true"></span>
              {:else}<Kind size={14} strokeWidth={1.6} aria-hidden="true" />{/if}
            </button>
            {@render remove(ref.label, i)}
          </span>
        {/each}
        {#if fit < onTimeline.length}
          {@const rest = onTimeline.slice(fit)}
          <button class="more" title={rest.map(({ line }) => readFileRef(line).label).join(', ')} aria-label="{rest.length} more only on the timeline"
            onclick={() => onTimelineFile?.(readFileRef(rest[0].line).target)}>+{rest.length}</button>
        {/if}
      </span>
    </div>
  {/if}

  {#each copies as copy (copy.id)}
    {@const picture = tilePicture(copy.preview)}
    <span class="copying" class:failed={copy.error} role="status" aria-label="Copying {copy.file.name}">
      {#if picture && !copy.error}<img src={picture} alt="" />{/if}
      {#if copy.error}
        <span class="say"><Notice small>{copy.error}</Notice></span>
        <button class="again" onclick={() => copyAgain(copy.id)}>Try again</button>
      {:else}
        <span class="bar"><i style="width: {copy.file.size ? (100 * copy.done) / copy.file.size : 0}%"></i></span>
        <span class="say"><span data-hide>{copy.file.name}</span> · {copy.done ? `Copying · ${sizeText(copy.done)} of ${sizeText(copy.file.size)}` : 'Copying…'}</span>
      {/if}
      <button class="remove" aria-label="{copy.error ? 'Remove' : 'Stop copying'} {copy.file.name}" onclick={() => stopCopy(copy.id)}><Icon of={IcX} /></button>
    </span>
  {/each}

  {#if locked}
    <!-- Published (YT-1c): nothing is added. -->
  {:else if adding}
    <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
    <form class="add-form" bind:this={form} onsubmit={addTyped} onkeydown={escape}>
      {#if adding === 'all'}
        <span class="ways">
          <button type="button" class="choose" onclick={() => picker.click()}>Choose a file…</button>
          <button type="button" class="choose" onclick={() => (browsing = true)}>Reuse a file…</button>
        </span>
      {/if}
      <input bind:value={typed} placeholder={adding === 'all' ? 'or paste a link, or describe it' : adding === 'link' ? 'Paste a link' : 'Describe what to find'} aria-label="Link or description" {@attach focusNow} onpaste={linkPasted} />
      {#if isLink(typed)}
        <span class="name-line">
          <input bind:this={nameBox} bind:value={naming} placeholder="Name" aria-label="Name for the link" />
          <button class="put">Add</button>
        </span>
        <span class="help drop-hint">Name it (optional), then Enter</span>
      {:else if adding !== 'all'}
        <span class="help drop-hint">Enter to add, Esc to leave</span>
      {/if}
      {#if adding === 'all'}<span class="help drop-hint">or drop a file here, or paste a picture</span>{/if}
    </form>
  {:else if !helpers.on('row-add')}
    <span class="add-line" bind:this={addLine}>
      <button class="add" onclick={() => (adding = 'all')}>+ Add</button>
      <span class="help paste-hint">or paste a picture (Ctrl+V)</span>
    </span>
  {:else}
    <span class="add-line" bind:this={addLine}>
      <AddMenu label="Add" icon={IcPlus} head="Add to row {row}'s images and files" what="to row {row}'s files" align="start" ways={[
        { name: 'Choose a file…', icon: IcUpload, run: () => picker.click() },
        { name: 'Reuse a file…', icon: IcFolder, run: () => (browsing = true) },
        { name: 'Paste a link', icon: IcLink, run: () => (adding = 'link') },
        { name: 'Describe what to find', icon: IcSearch, run: () => (adding = 'words') },
      ]} />
      <span class="help paste-hint">or drop a file, or paste a picture</span>
    </span>
  {/if}
  <input type="file" multiple hidden bind:this={picker} onchange={picked} />
  <input type="file" accept="image/*" hidden bind:this={replacePicker} data-replace-picker
    onchange={() => { const file = replacePicker?.files?.[0]; if (replacePicker) replacePicker.value = ''; void replace.chosen(file); }} />
  {#if swapping}<SharedFiles {root} {here} {dir} {row} one onAdd={(added) => ((swapping = false), void replace.reused(added))} onClose={() => (swapping = false)} />{/if}
  {#if browsing}<SharedFiles {root} {here} {dir} {row} addAs={whole ? asNow : undefined} onAdd={addShared} onClose={() => (browsing = false)} />{/if}
</div>

<style>
  .credit { padding: 0; border: 0; background: none; font: inherit; font-size: var(--text-s); color: var(--muted); cursor: pointer; }
  .credit .mark { color: var(--accent); font-weight: 600; }
  .credit-pop { position: relative; z-index: 4; }
  .files { position: relative; display: flex; flex-direction: column; align-items: flex-start; gap: 6px; border-radius: var(--radius-m); }
  /* #262: dashed while files are over the page, solid under the pointer (the user's note on board 81). */
  .files.target { outline: 2px dashed var(--accent-line); outline-offset: 4px; }
  .files.drop-over { outline: 2px solid var(--accent); }
  .drop-here { position: absolute; inset: -4px; z-index: 2; display: flex; align-items: center; justify-content: center;
    padding: 8px; border-radius: var(--radius-l); background: var(--mist-a94); color: var(--accent); font-size: var(--text-m);
    font-weight: 500; text-align: center; pointer-events: none; }
  .drop-here.all { opacity: 0.9; } /* a little of the cell shows through; no new colour (rules.test.ts) */
  .drop-hint { font-size: var(--text-s); color: var(--muted); }
  .stand-in { display: block; width: 160px; max-width: 100%; height: 120px; border-radius: var(--radius-m); background: var(--tray); }
  .stand-in.video { width: 213px; }
  .stand-in.pdf { width: 86px; height: 112px; border-radius: var(--radius-s); }
  .stand-in.audio { width: 220px; height: 42px; border-radius: var(--radius-2xl); }
  .stand-in.text, .stand-in.word { width: 260px; height: 92px; }
  /* A file being copied in: a tile the size of a video's preview, its still dimmed under a bar (mock-up, 2026-12-04). */
  .copying { position: relative; display: block; width: 213px; max-width: 100%; height: 120px; overflow: hidden;
    border-radius: var(--radius-m); background: var(--tray); }
  .copying img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; opacity: 0.45; }
  .copying .bar { position: absolute; left: 10px; right: 10px; bottom: 30px; height: 5px; overflow: hidden;
    border-radius: var(--radius-s); background: var(--black-a15); }
  .copying .bar i { display: block; height: 100%; border-radius: var(--radius-s); background: var(--accent); transition: width 0.25s linear; }
  .copying .say { position: absolute; left: 10px; right: 30px; bottom: 7px; overflow: hidden; font-size: var(--text-s);
    color: var(--ink); text-overflow: ellipsis; white-space: nowrap; }
  .copying .remove { position: absolute; right: 0; bottom: 0; opacity: 1; }
  .copying.failed { background: var(--danger-tint); }
  .copying.failed .say { bottom: 36px; right: 10px; color: var(--danger); white-space: normal; }
  .copying .again { position: absolute; left: 10px; bottom: 8px; padding: 2px 8px; border: 1px solid var(--line-strong);
    border-radius: var(--radius-m); background: var(--white); font-size: var(--text-s); }
  @media (prefers-reduced-motion: reduce) { .copying .bar i { transition: none; } }
  .file-grip { color: var(--muted); font-size: var(--text-l); line-height: 1; cursor: grab; opacity: 0; touch-action: none; user-select: none; }
  .chip .file-grip { padding: 0 0 0 6px; margin-right: -4px; }
  .shot .file-grip { position: absolute; top: 4px; left: 4px; z-index: 2; padding: 3px 2px; border-radius: var(--radius-s); background: color-mix(in srgb, var(--ground) 90%, transparent); }
  .chip:hover .file-grip, .shot:hover .file-grip { opacity: 1; }
  .file-grip :global(svg) { margin-inline: -4px; pointer-events: none; } /* as narrow as the ⠿ it replaced (UI-7) */
  .chip { display: inline-flex; align-items: center; max-width: 100%; border-radius: var(--radius-m); background: var(--surface-sunken); font-size: var(--text-m); }
  .chip > a, .open, .words { padding: 6px 4px 6px 10px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--ink); }
  .chip > a { text-decoration: underline; text-decoration-color: var(--line-strong); }
  .open { border: 0; background: none; font-size: var(--text-m); text-align: left; }
  .open:hover, .chip > a:hover { color: var(--accent); }
  .kind, .site { color: var(--muted); }
  /* In a narrow column the site gives way before the name (the whole address is on hover). The name's shrink stays 1:
     under 1, flexbox hands out only that share of the overflow, and the chip's buttons spilled out of it (site crawl). */
  .site { flex: 0 10000 auto; min-width: 0; margin-right: 2px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .rename { display: inline-flex; padding: 4px 3px 4px 6px; }
  .name-line { display: flex; gap: 6px; }
  .name-line input { flex: 1; min-width: 0; }
  .put { flex: none; padding: 5px 12px; border: 0; border-radius: var(--radius-m); background: var(--ink); color: var(--ground); font-size: var(--text-m); }
  .words { color: var(--muted); font-style: italic; }
  .remove { border: 0; background: none; color: var(--muted); padding: 4px 8px; font-size: var(--text-l); opacity: 0; }
  .chip:hover .remove, .remove:focus-visible { opacity: 1; }
  .remove:hover { color: var(--danger); }
  /* #209: the name over the preview's bottom, faded in on hover or focus; clicks on the name reach the preview. */
  /* At least wide and tall enough for a name: a tiny picture sits in the middle. */
  .shot { position: relative; display: flex; align-items: center; justify-content: center; width: fit-content;
    max-width: 100%; min-width: 120px; min-height: 48px; }
  .over { position: absolute; left: 0; right: 0; bottom: 0; display: flex; align-items: center; gap: 4px;
    padding: 18px 2px 4px 8px; border-radius: 0 0 var(--radius-m) var(--radius-m); background: linear-gradient(transparent, var(--black-a65));
    color: var(--white); font-size: var(--text-s); line-height: 1.3; opacity: 0; transition: opacity 0.15s; pointer-events: none; }
  .shot:hover .over, .shot:focus-within .over { opacity: 1; }
  .over .name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .over .remove { color: var(--white); opacity: 1; pointer-events: auto; }
  .over .edit { display: inline-flex; align-items: center; gap: 3px; flex: none; padding: 2px 6px; border: 0; border-radius: var(--radius-s);
    background: var(--white-a18); color: var(--white); font-size: var(--text-s); pointer-events: none; }
  .shot:hover .over .edit, .shot:focus-within .over .edit { pointer-events: auto; }
  .over .edit:hover { background: var(--white-a32); }
  /* The credit quotes (AP-8) only take clicks while the strip shows, at its left, so a small preview's middle still
     opens it. On a chip they always show, so a file still needing a credit is seen without hovering. */
  .credit-add { display: inline-flex; padding: 3px; opacity: 1; }
  .credit-add:hover { color: var(--ink); }
  .credit-add .badge { stroke: var(--surface-sunken); stroke-width: 2; }
  .credit-add .x { fill: var(--danger); }
  .credit-add .check { fill: var(--accent); }
  .over .credit-add:hover { color: var(--white); }
  .over .credit-add .badge { stroke: var(--ink-2); }
  .over .credit-add { pointer-events: none; }
  .shot:hover .over .credit-add, .shot:focus-within .over .credit-add { pointer-events: auto; }
  .over .remove:hover { color: var(--danger-tint); }
  /* A video being played has its controls at the bottom: the name goes to the top instead. */
  .shot:has(:global(video)) .over { top: 0; bottom: auto; padding: 4px 2px 18px 8px; border-radius: var(--radius-m) var(--radius-m) 0 0;
    background: linear-gradient(var(--black-a65), transparent); }
  .files:focus { outline: 1px solid var(--line-strong); outline-offset: 4px; }
  /* The hint never takes a second line: in a narrow column it is cut short, so rows don't grow (#304). */
  .add-line { display: flex; align-items: center; gap: 6px; max-width: 100%; }
  /* The Add button (AS-19) shows on the row's hover or focus, as + Add did, so a script isn't a column of buttons. */
  .add-line :global(.add-button), .add, .paste-hint { opacity: 0; }
  /* The plain + Add (the `row-add` helper off): a grey link, as before AS-19. */
  .add { flex: none; border: 0; background: none; padding: 4px 0; color: var(--muted); font-size: var(--text-m); white-space: nowrap; }
  .add:focus-visible, :global(.row:hover) .add, :global(.row:focus-within) .add { opacity: 1; }
  .add:hover { color: var(--accent); }
  /* As tall as + Add was, so no row grows (the tour's drag card needs the next row's cell in view at 800 px). */
  .add-line :global(.add-button) { min-height: 24px; padding: 0 8px; }
  .paste-hint { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: var(--text-s); color: var(--muted); }
  .add-line :global(.add-button[data-state='open']), :global(.row:hover) .add-line :is(:global(.add-button), .paste-hint),
    :global(.row:focus-within) .add-line :is(:global(.add-button), .paste-hint) { opacity: 1; }
  .add-form { display: flex; flex-direction: column; gap: 6px; width: 100%; }
  .ways { display: flex; flex-wrap: wrap; gap: 6px; }
  .choose { border: 1px solid var(--line-strong); border-radius: var(--radius-m); background: var(--white); padding: 5px 10px; font-size: var(--text-m); }
  .copied { font-size: var(--text-s); color: var(--muted); }
  /* Where a file carried over its own row would land: a blue line that takes no room (the gaps either side cancel). */
  .slot { align-self: stretch; height: 3px; margin: -7.5px 0; border-radius: var(--radius-s); background: var(--accent); pointer-events: none; }
  /* TL-4: one fixed line of 30 × 22 thumbnails; × shows on hover or focus. */
  .strip { display: flex; align-items: center; gap: 6px; align-self: stretch; height: 22px; min-width: 0; }
  .said { font-size: var(--text-xs); color: var(--muted); }
  .thumbs { display: flex; align-items: center; gap: 4px; flex: 1; min-width: 0; height: 22px; }
  .thumb { position: relative; flex: none; width: 30px; height: 22px; }
  .thumb .see { display: grid; place-items: center; width: 30px; height: 22px; padding: 0; border: 1px solid var(--line); border-radius: var(--radius-s); background: var(--tray); color: var(--muted); overflow: hidden; cursor: pointer; }
  .thumb .see:hover, .thumb .see:focus-visible { border-color: var(--accent); }
  .thumb img { width: 100%; height: 100%; object-fit: cover; }
  .stand-in-small { width: 100%; height: 100%; background: var(--line); }
  .thumb .remove { position: absolute; top: -6px; right: -6px; width: 16px; height: 16px; padding: 0; opacity: 0; background: var(--ground); border-radius: var(--round); font-size: var(--text-s); }
  .thumb:hover :global(.remove), .thumb:focus-within .remove { opacity: 1; }
  .more { flex: none; padding: 0 6px; height: 22px; border: 0; border-radius: var(--radius-xl); background: var(--tray); font-size: var(--text-xs); color: var(--muted); }
  .more:hover { background: var(--line); color: var(--ink); }
  .add-form input { font: inherit; font-size: var(--text-m); padding: 6px 8px; border: 1px solid var(--line-strong); border-radius: var(--radius-m); }
</style>
