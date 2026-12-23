// Live Markdown in one box (LM-1, Kiva's pick B, mock-up https://claude.ai/artifact/CTZhEBTeBGanW7u5gwD6AU): the text
// is shown formatted, and only the lines the caret is on show their marks, so a change shows as it is typed.
// CodeMirror 6 (MIT) is the box and its Markdown language (@lezer/markdown, MIT) reads the text; this file only says how each mark looks.
// The marks are the app's own (lib/format.ts, lib/wikitext.ts): **bold**, *italic*, ~~strike~~, <u>underline</u>,
// [link](https://…), $equation$, # headings, lists and tick boxes, quotes, code, and the wiki's [[Page]] and
// ![[file]]. The text is untrusted (SE-3): it reaches the page only as text nodes, never as HTML.
import { markdownLanguage } from '@codemirror/lang-markdown';
import { syntaxTree } from '@codemirror/language';
import { Annotation, Compartment, EditorState, StateEffect, StateField, Transaction, type Extension, type Range, type Text } from '@codemirror/state';
import { Decoration, EditorView, ViewPlugin, WidgetType, keymap, placeholder as placeholderText, type DecorationSet, type ViewUpdate } from '@codemirror/view';
import { defaultKeymap, history, historyKeymap, isolateHistory } from '@codemirror/commands';
import { continueList, equationSpans, renumber, sameRow, tidyKey, toggle, unlist, type Mark } from './format';
import { plain } from './shown';
import { drawTex, loadKatex } from './equations';
import { spellChecked, type OnMiss } from './spellbox';
import { fileOf } from './wikilines'; // a file on a line of its own: the same reading as the drawn page's

const LINK = /\[\[([^\]\n|#]+)(?:#([^\]\n|]+))?(?:\|([^\]\n]+))?\]\]/g;
const UNDERLINE = /<u>(.+?)<\/u>/g;

/** A file the wiki shows on a line of its own (a picture, a calculator), drawn by the page. */
export type FileView = (name: string, alt: string) => { dom: HTMLElement; destroy: () => void };

export type LiveOptions = {
  label: string;
  placeholder?: string;
  readonly?: boolean;
  /** Draws `![[name]]` (wiki pages only). */
  file?: FileView;
  /** Follows `[[Page]]` (wiki pages only). */
  onPage?: (page: string, heading?: string) => void;
  /** A first `# Title` line that only repeats the title shown above the box is hidden, until the caret goes to it. */
  title?: string;
  /** Typing only: never a text put in with `setText`. */
  onChange: (text: string) => void;
  onFocus?: () => void;
  onEscape?: () => void;
  /** Our spell check (SP-1b, lib/spellbox.ts): a click on an underlined word. Without it the browser's own check. */
  onMiss?: OnMiss;
  /** Pasted text the box may put in as something else (CM-7: words from the script, as a quote of their row). It
   *  goes in as pasted first, then as given, two steps for Ctrl+Z: one Undo leaves the plain words. */
  onPaste?: (text: string) => string | null;
  /** Tables as a grid you type into (LM-4, lib/livetables.ts; wiki pages only), fetched with the box. It is handed
   *  the spell check for the small editor in a cell. */
  tables?: (cell: Extension) => Extension;
};

// The lines any caret or selection is on, while the box has the focus: there the marks show.
function activeLines(view: EditorView): Set<number> {
  const lines = new Set<number>();
  if (!view.hasFocus) return lines;
  for (const r of view.state.selection.ranges) {
    const a = view.state.doc.lineAt(r.from).number;
    const b = view.state.doc.lineAt(r.to).number;
    for (let n = a; n <= b; n++) lines.add(n);
  }
  return lines;
}

class Bullet extends WidgetType {
  eq() { return true; }
  toDOM() {
    const s = document.createElement('span');
    s.className = 'md-bullet';
    s.textContent = '•';
    return s;
  }
}

class Tick extends WidgetType {
  constructor(readonly done: boolean, readonly at: number, readonly readonly: boolean, readonly words: string) { super(); }
  eq(o: Tick) { return o.done === this.done && o.at === this.at && o.readonly === this.readonly && o.words === this.words; }
  toDOM(view: EditorView) {
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.className = 'md-tick';
    box.checked = this.done;
    box.disabled = this.readonly;
    box.setAttribute('aria-label', this.words || (this.done ? 'Done' : 'To do')); // named by its words, as NoteText's were
    box.addEventListener('mousedown', (e) => e.preventDefault()); // the caret stays where it was
    box.addEventListener('click', (e) => {
      e.preventDefault();
      view.dispatch({ changes: { from: this.at + 1, to: this.at + 2, insert: this.done ? ' ' : 'x' } });
    });
    return box;
  }
  ignoreEvent() { return true; }
}

class PageLink extends WidgetType {
  constructor(readonly words: string, readonly page: string, readonly heading: string | undefined, readonly go?: LiveOptions['onPage']) { super(); }
  eq(o: PageLink) { return o.words === this.words && o.page === this.page && o.heading === this.heading; }
  toDOM() {
    const a = document.createElement('a');
    a.href = '#';
    a.className = 'md-page';
    a.textContent = this.words;
    a.dataset.page = this.page;
    if (this.heading) a.dataset.heading = this.heading;
    a.addEventListener('mousedown', (e) => e.preventDefault());
    a.addEventListener('click', (e) => (e.preventDefault(), this.go?.(this.page, this.heading)));
    return a;
  }
  ignoreEvent() { return true; }
}

class WebLink extends WidgetType {
  constructor(readonly words: string, readonly url: string) { super(); }
  eq(o: WebLink) { return o.words === this.words && o.url === this.url; }
  toDOM() {
    const a = document.createElement('a');
    a.className = 'md-link';
    a.textContent = this.words;
    if (/^https?:\/\//i.test(this.url)) ((a.href = this.url), (a.target = '_blank'), (a.rel = 'noopener'));
    a.addEventListener('mousedown', (e) => e.preventDefault());
    return a;
  }
  ignoreEvent() { return true; }
}

class Equation extends WidgetType {
  constructor(readonly tex: string) { super(); }
  eq(o: Equation) { return o.tex === this.tex; }
  toDOM() {
    const s = document.createElement('span');
    s.className = 'md-math math';
    s.dataset.tex = this.tex;
    s.textContent = this.tex;
    loadKatex().then((k) => drawTex(k, this.tex, s), () => {});
    return s;
  }
}

// What each drawn file's box holds, by its element: CodeMirror keeps an element when a new widget equals the old one,
// and calls `destroy` on the newer widget, so the element is the only thing that knows what to take away.
const drawnFiles = new WeakMap<HTMLElement, ReturnType<FileView>>();

class FileWidget extends WidgetType {
  constructor(readonly name: string, readonly alt: string, readonly view: FileView) { super(); }
  eq(o: FileWidget) { return o.name === this.name && o.alt === this.alt; }
  toDOM() {
    const made = this.view(this.name, this.alt);
    const box = document.createElement('div');
    drawnFiles.set(box, made);
    box.className = 'md-file';
    box.dataset.drawn = ''; // not typed words: Feedback's cover goes by what WikiFile marks inside (lib/feedback.ts)
    box.append(made.dom);
    return box;
  }
  destroy(box: HTMLElement) { drawnFiles.get(box)?.destroy(); }
  ignoreEvent() { return true; }
}

const hide = Decoration.replace({});
const mark = (cls: string, tagName?: string) => Decoration.mark({ class: cls, tagName });

// One line's own marks the tree doesn't read: [[Page]] links, equations, underline. Their stretches are kept, so the
// tree's marks inside them (a `*` in an equation) are left alone.
function lineMarks(text: string, from: number, active: boolean, o: LiveOptions, out: Range<Decoration>[], taken: [number, number][]) {
  for (const m of text.matchAll(LINK)) {
    if (m.index > 0 && text[m.index - 1] === '!') continue;
    const a = from + m.index;
    const b = a + m[0].length;
    if (taken.some(([x, y]) => a < y && b > x)) continue;
    taken.push([a, b]);
    const page = m[1].trim();
    const words = m[3]?.trim() || (m[2] ? `${page} › ${m[2].trim()}` : page);
    out.push(active ? mark('md-page').range(a, b) : Decoration.replace({ widget: new PageLink(words, page, m[2]?.trim(), o.onPage) }).range(a, b));
  }
  for (const q of equationSpans(text)) {
    const a = from + q.start - 1;
    const b = from + q.end + 1;
    if (taken.some(([x, y]) => a < y && b > x)) continue;
    taken.push([a, b]);
    out.push(active ? mark('md-tex').range(a, b) : Decoration.replace({ widget: new Equation(text.slice(q.start, q.end)) }).range(a, b));
  }
  for (const m of text.matchAll(UNDERLINE)) {
    const a = from + m.index;
    const b = a + m[0].length;
    if (taken.some(([x, y]) => a < y && b > x)) continue;
    out.push(mark('md-u', 'u').range(a + 3, b - 4));
    if (!active) out.push(hide.range(a, a + 3), hide.range(b - 4, b));
  }
}

function build(view: EditorView, o: LiveOptions): DecorationSet {
  const doc = view.state.doc;
  const active = activeLines(view);
  const out: Range<Decoration>[] = [];
  const lines = new Map<number, { cls: string[]; attrs: Record<string, string> }>();
  const line = (n: number) => {
    let l = lines.get(n);
    if (!l) lines.set(n, (l = { cls: [], attrs: {} }));
    return l;
  };
  for (const { from, to } of view.visibleRanges) {
    const taken: [number, number][] = [];
    // Code is shown as written: no equations, links or files are drawn inside it (a `$HOME` in a shell line).
    syntaxTree(view.state).iterate({
      from, to,
      enter: (node) => {
        if (/^(FencedCode|CodeBlock|InlineCode)$/.test(node.name)) return void taken.push([node.from, node.to]);
      },
    });
    const code = taken.slice();
    for (let n = doc.lineAt(from).number; n <= doc.lineAt(to).number; n++) {
      const l = doc.line(n);
      const on = active.has(n);
      const inCode = code.some(([x, y]) => l.from < y && l.to > x);
      const file = o.file && !inCode && fileOf(l.text);
      if (file) {
        taken.push([l.from, l.to]);
        if (!on) {
          out.push(Decoration.replace({ widget: new FileWidget(file.file, file.alt, o.file!) }).range(l.from, l.to));
          continue;
        }
      }
      line(n).attrs['data-hide'] = ''; // the script's words: covered in Feedback's picture (AP-65)
      lineMarks(l.text, l.from, on, o, out, taken);
    }
    const inside = (a: number, b: number) => taken.slice(code.length).some(([x, y]) => a >= x && b <= y);
    syntaxTree(view.state).iterate({
      from, to,
      enter: (node) => {
        const name = node.name;
        const n = doc.lineAt(node.from).number;
        const on = active.has(n);
        if (inside(node.from, node.to)) return false;
        const h = /^ATXHeading(\d)$/.exec(name);
        if (h) {
          const l = line(n);
          l.cls.push('md-h', `md-h${h[1]}`);
          l.attrs['data-heading'] = doc.sliceString(node.from, node.to).replace(/^#+\s*/, '').replace(/\s*#*\s*$/, '');
          l.attrs.role = 'heading';
          l.attrs['aria-level'] = String(Math.min(+h[1] + 1, 6)); // one level down, as lib/wikitext.ts draws them
        } else if (name === 'HeaderMark') {
          if (!on) out.push(hide.range(node.from, Math.min(node.to + 1, doc.lineAt(node.from).to)));
        } else if (name === 'Emphasis') out.push(mark('md-em', 'em').range(node.from, node.to));
        else if (name === 'StrongEmphasis') out.push(mark('md-strong', 'strong').range(node.from, node.to));
        else if (name === 'Strikethrough') out.push(mark('md-strike', 's').range(node.from, node.to));
        else if (name === 'InlineCode') out.push(mark('md-code', 'code').range(node.from, node.to));
        else if ((name === 'EmphasisMark' || name === 'StrikethroughMark' || name === 'CodeMark') && !on && node.to > node.from) {
          if (doc.lineAt(node.to).number === n && !/^FencedCode$/.test(node.node.parent?.name ?? '')) out.push(hide.range(node.from, node.to));
        } else if (name === 'Link') {
          const url = node.node.getChild('URL');
          const marks = node.node.getChildren('LinkMark');
          const words = marks.length >= 2 ? doc.sliceString(marks[0].to, marks[1].from) : '';
          // A link over two lines keeps its marks: a plugin may not hide a line break.
          if (!on && url && words && doc.lineAt(node.to).number === n) {
            out.push(Decoration.replace({ widget: new WebLink(words, doc.sliceString(url.from, url.to)) }).range(node.from, node.to));
            return false;
          }
          out.push(mark('md-link').range(node.from, node.to));
          return false;
        } else if (name === 'FencedCode') {
          for (let k = n; k <= doc.lineAt(node.to).number; k++) line(k).cls.push('md-pre');
        } else if (name === 'Blockquote') {
          for (let k = n; k <= doc.lineAt(node.to).number; k++) line(k).cls.push('md-quote');
        } else if (name === 'QuoteMark' && !on) {
          out.push(hide.range(node.from, Math.min(node.to + (doc.sliceString(node.to, node.to + 1) === ' ' ? 1 : 0), doc.lineAt(node.from).to)));
        } else if (name === 'ListMark' && !on) {
          const sign = doc.sliceString(node.from, node.to);
          const task = node.node.nextSibling?.name === 'Task';
          if (/^[-*+]$/.test(sign) && !task) out.push(Decoration.replace({ widget: new Bullet() }).range(node.from, node.to));
          else if (task) out.push(hide.range(node.from, Math.min(node.to + 1, doc.lineAt(node.from).to)));
        } else if (name === 'TaskMarker' && !on) {
          const done = /x/i.test(doc.sliceString(node.from, node.to));
          const words = plain(doc.sliceString(node.to, doc.lineAt(node.to).to)).trim();
          out.push(Decoration.replace({ widget: new Tick(done, node.from, !!o.readonly, words) }).range(node.from, node.to));
          if (done) line(n).cls.push('md-done');
        }
      },
    });
  }
  for (const [n, l] of lines) {
    const at = doc.line(n).from;
    out.push(Decoration.line({ class: l.cls.join(' ') || undefined, attributes: l.attrs }).range(at));
  }
  return Decoration.set(out, true);
}

function marks(o: LiveOptions) {
  return ViewPlugin.fromClass(class {
    decorations: DecorationSet;
    constructor(view: EditorView) { this.decorations = build(view, o); }
    update(u: ViewUpdate) {
      if (u.docChanged || u.viewportChanged || u.selectionSet || u.focusChanged) this.decorations = build(u.view, o);
    }
  }, { decorations: (p) => p.decorations });
}

// The first `# Title` line, when it only repeats the title shown above, and a front matter block before it (WL-1): a
// block decoration, so it has to be a field.
// It shows while the focused box's caret is on it. The title comes in through a compartment, so a renamed page's
// new first line hides too (`setTitle`).
const focusIs = StateEffect.define<boolean>();
const titled = new Compartment();
const isTitleLine = (text: string, title: string) => {
  const m = /^\s*#\s+(.+?)\s*#*\s*$/.exec(text);
  return !!m && !!title && m[1].trim().toLowerCase() === title.trim().toLowerCase();
};
// Where the text shown starts (0: all of it): past a front matter block (a lesson's facts, WL-1, docs/wiki.md) and
// the blank lines after it, and past a first `# Title` line that repeats the title. Never the whole text.
function headEnd(state: EditorState, title: string): number {
  const doc = state.doc;
  let at = 1;
  if (doc.line(1).text === '---') {
    let close = 0;
    for (let i = 2; i <= doc.lines && !close; i++) if (doc.line(i).text === '---') close = i;
    if (close) for (at = close + 1; at <= doc.lines && !doc.line(at).text.trim(); at++);
  }
  if (at < doc.lines && isTitleLine(doc.line(at).text, title)) at++;
  return at > 1 && at <= doc.lines ? doc.line(at).from : 0;
}
function titleLine(title: string): Extension {
  const hidden = (state: EditorState, focused: boolean) => {
    const end = headEnd(state, title);
    if (!end) return Decoration.none;
    if (focused && state.selection.ranges.some((r) => r.from < end)) return Decoration.none;
    return Decoration.set([Decoration.replace({ block: true }).range(0, end)]);
  };
  const field = StateField.define<{ focused: boolean; d: DecorationSet }>({
    create: (s) => ({ focused: false, d: hidden(s, false) }),
    update: (v, tr) => {
      const focused = tr.effects.reduce((f, e) => (e.is(focusIs) ? e.value : f), v.focused);
      return tr.docChanged || tr.selection || focused !== v.focused ? { focused, d: hidden(tr.state, focused) } : v;
    },
    provide: (f) => EditorView.decorations.from(f, (v) => v.d),
  });
  return [field, EditorView.focusChangeEffect.of((_s, focusing) => focusIs.of(focusing))];
}

/** A new title for the box's hidden first line (the page renamed). */
export function setTitle(view: EditorView, title: string) {
  view.dispatch({ effects: titled.reconfigure(title ? titleLine(title) : []) });
}

const look = EditorView.theme({
  '&': { fontSize: '14px', color: 'var(--ink)' },
  '&.cm-focused': { outline: 'none' },
  '.cm-scroller': { fontFamily: 'inherit', lineHeight: '1.6', overflow: 'visible' },
  '.cm-content': { padding: '6px 0', caretColor: 'var(--ink)' },
  '.cm-line': { padding: '0 2px' },
  '.cm-placeholder': { color: 'var(--muted)' },
  '.md-h': { fontWeight: '600' },
  '.md-h1': { fontSize: '19px', paddingTop: '10px' },
  '.md-h2': { fontSize: '17px', paddingTop: '8px' },
  '.md-h3, .md-h4, .md-h5, .md-h6': { fontSize: '15px', paddingTop: '6px' },
  '.md-strong': { fontWeight: '700' },
  '.md-em': { fontStyle: 'italic' },
  '.md-strike': { textDecoration: 'line-through' },
  '.md-u': { textDecoration: 'underline' },
  '.md-code, .md-pre': { fontFamily: 'ui-monospace, Menlo, Consolas, monospace', fontSize: '12.5px' },
  '.md-pre': { background: 'color-mix(in srgb, var(--line) 50%, transparent)' },
  '.md-quote': { borderLeft: '3px solid var(--line-strong)', paddingLeft: '10px', color: 'var(--muted)' },
  '.md-link, .md-page': { color: 'var(--accent)', textDecoration: 'underline', cursor: 'pointer' },
  '.md-tex': { fontFamily: 'ui-monospace, Menlo, Consolas, monospace', fontSize: '12.5px' },
  '.md-bullet': { display: 'inline-block', width: '1em', color: 'var(--muted)' },
  '.md-tick': { margin: '0 6px 0 0', verticalAlign: '-2px', cursor: 'pointer' },
  '.md-done': { color: 'var(--muted)' },
  '.md-file': { display: 'block', margin: '6px 0' },
});

// CodeMirror's styles (style-mod) go in a `<style>` tag, which the page's policy refuses (SE-1, lib/csp.md), unless the
// root has no head: then they go in a constructed sheet the document adopts, which the policy allows. So the first
// box is made while `document.head` reads as nothing; style-mod keeps that choice for the document from then on.
// An empty box, made and dropped at once, makes that choice, so nothing else (KaTeX's loader, a mounted WikiFile)
// runs while the head is hidden.
let adopted = false;
function adoptStyles() {
  if (adopted) return;
  adopted = true;
  Object.defineProperty(document, 'head', { get: () => null, configurable: true });
  try {
    new EditorView({ state: EditorState.create() }).destroy();
  } finally {
    delete (document as { head?: unknown }).head; // the prototype's getter again
  }
}

/** A change made by a button or key on the text and its selection (lists, Bold): one Ctrl+Z step, typed. */
export function change(view: EditorView, make: (text: string, start: number, end: number) => { text: string; start: number; end: number }) {
  const { from, to } = view.state.selection.main;
  const r = make(view.state.doc.toString(), from, to);
  view.dispatch({ changes: diff(view.state.doc.toString(), r.text), selection: { anchor: r.start, head: r.end }, userEvent: 'input', scrollIntoView: true });
}

function listKey(view: EditorView, act: (text: string, at: number) => { text: string; at: number } | null): boolean {
  const { from, to } = view.state.selection.main;
  if (view.state.readOnly || from !== to) return false;
  const r = act(view.state.doc.toString(), from);
  if (!r) return false;
  change(view, () => ({ text: r.text, start: r.at, end: r.at }));
  return true;
}

const FORMAT_KEYS: [string, Mark][] = [['Mod-b', 'bold'], ['Mod-i', 'italic'], ['Mod-u', 'underline'], ['Mod-k', 'link']];

// A change put in from outside (`setText`): not a step for Ctrl+Z, and not typing.
const outside = Annotation.define<boolean>();

// The table library lining up or mending a table by itself, after any change or click (LM-4): typing only when the
// change before it was, or a page would be saved when nobody typed (someone else's save merged in, a click on a page
// opened). Otherwise it is saved with the next typing. Its own mark for these is private, so it is told by what
// changed: only spaces, dashes and blank lines in tables.
const tidied = (t: Transaction) => !t.docChanged || (!t.isUserEvent('input') && !t.isUserEvent('delete') && tidyKey(t.startState.doc.toString()) === tidyKey(t.newDoc.toString()));

// Numbered lists count again after every change typed (AP-29, lib/format.ts's `renumber`), in the same step, so one
// Ctrl+Z takes back the change and its numbers. Never after an undo or redo, nor a text from outside.
const counted = EditorState.transactionFilter.of((tr) => {
  if (!tr.docChanged || tr.isUserEvent('undo') || tr.isUserEvent('redo') || tr.annotation(outside)) return tr;
  const text = tr.newDoc.toString();
  const next = renumber(text);
  return next === text ? tr : [tr, { changes: diff(text, next), sequential: true }];
});

// A paste the box turns into something else (`onPaste`): the words as pasted, then what they become, each its own
// Ctrl+Z step, so Undo turns it back into the plain words.
function pasted(e: ClipboardEvent, v: EditorView, turn: (text: string) => string | null): boolean {
  const text = e.clipboardData?.getData('text/plain') ?? '';
  const next = text ? turn(text) : null;
  if (next === null || v.state.readOnly) return false;
  e.preventDefault();
  const { from, to } = v.state.selection.main;
  v.dispatch({ changes: { from, to, insert: text }, selection: { anchor: from + text.length }, annotations: [isolateHistory.of('full'), Transaction.userEvent.of('input.paste')] });
  v.dispatch({ changes: { from, to: from + text.length, insert: next }, selection: { anchor: from + next.length }, annotations: isolateHistory.of('full') });
  return true;
}

/** Makes the box in `parent`, holding `text`. */
export function liveBox(parent: HTMLElement, text: string, o: LiveOptions): EditorView {
  adoptStyles();
  const state = EditorState.create({ doc: text });
  // The caret starts after a hidden title line, so Tab into the box never types into it.
  const start = o.title ? headEnd(state, o.title) : 0;
  let typed = false; // the last change was typed here, not put in from outside
  const view = new EditorView({
    parent,
    state: EditorState.create({
      doc: text,
      selection: { anchor: start },
      extensions: [
        history(),
        keymap.of([
          // Lists as in every field of the app (AP-29, lib/format.ts): Enter carries a list on or splits its line, an
          // empty item ends it; Backspace just after a mark takes it off.
          { key: 'Enter', run: (v) => listKey(v, continueList) },
          { key: 'Backspace', run: (v) => listKey(v, unlist) },
          { key: 'Escape', run: () => (o.onEscape ? (o.onEscape(), true) : false) },
          // Ctrl+B, I, U and K as in Write's cells (lib/format.ts's marks).
          ...FORMAT_KEYS.map(([key, m]) => ({ key, run: (v: EditorView) => (o.readonly ? false : (change(v, (t, a, b) => toggle(t, a, b, m)), true)) })),
          ...historyKeymap,
          ...defaultKeymap,
        ]),
        markdownLanguage.extension, // CommonMark with GitHub's strikethrough and tick boxes
        EditorView.lineWrapping,
        EditorState.readOnly.of(!!o.readonly),
        EditorView.editable.of(!o.readonly),
        EditorView.contentAttributes.of({ 'aria-label': o.label, 'aria-multiline': 'true', role: 'textbox', ...(o.onMiss ? {} : { spellcheck: 'true' }) }),
        o.onMiss && !o.readonly ? spellChecked(o.onMiss) : [],
        o.placeholder ? placeholderText(o.placeholder) : [],
        titled.of(o.title ? titleLine(o.title) : []),
        counted,
        o.tables ? o.tables(o.onMiss && !o.readonly ? spellChecked(o.onMiss) : EditorView.contentAttributes.of({ spellcheck: 'true' })) : [],
        marks(o),
        look,
        o.onPaste ? EditorView.domEventHandlers({ paste: (e, v) => pasted(e, v, o.onPaste!) }) : [],
        EditorView.updateListener.of((u) => {
          if (!u.docChanged) return;
          if (u.transactions.some((t) => t.annotation(outside))) typed = false;
          else if (!o.tables || !u.transactions.every(tidied)) ((typed = true), o.onChange(u.state.doc.toString()));
          else if (typed) o.onChange(u.state.doc.toString()); // lined up after typing: part of it
        }),
      ],
    }),
  });
  // The focus coming into the box from outside, also straight into a table cell's own small editor (LM-4), whose
  // events CodeMirror's own handlers never see (they are the widget's).
  view.dom.addEventListener('focusin', (e) => void (view.dom.contains(e.relatedTarget as Node | null) || o.onFocus?.()));
  return view;
}

// A table row that only differs from one in the box by how it is lined up keeps the box's (LM-4): a change from
// outside then never runs through a table the grid has lined up (its cell editor broke the row in two, seen in a test).
function keptRows(now: string, text: string): string {
  const rows = new Map(now.split('\n').filter((l) => /^\s*\|/.test(l)).map((l) => [sameRow(l), l]));
  return rows.size ? text.split('\n').map((l) => rows.get(sameRow(l)) ?? l).join('\n') : text;
}

/** Puts `text` in the box (someone else's save, a version brought back), changing only the stretch that differs. */
export function setText(view: EditorView, text: string) {
  const doc: Text = view.state.doc;
  const now = doc.toString();
  text = keptRows(now, text);
  if (now === text) return;
  view.dispatch({
    changes: diff(now, text),
    annotations: [outside.of(true), Transaction.addToHistory.of(false)],
  });
}

/** Scrolls the box's heading named `heading` (any case) to the top of the view. */
export function toHeading(view: EditorView, heading: string) {
  const want = heading.toLowerCase();
  const doc = view.state.doc;
  for (let n = 1; n <= doc.lines; n++) {
    const m = /^#{1,6}\s+(.+?)\s*#*\s*$/.exec(doc.line(n).text);
    if (m && m[1].toLowerCase() === want) return void view.dispatch({ effects: EditorView.scrollIntoView(doc.line(n).from, { y: 'start' }) });
  }
}

// The one stretch that differs between two texts, as a change (so the caret and the rest of the box stay put).
function diff(now: string, text: string) {
  let a = 0;
  while (a < now.length && a < text.length && now[a] === text[a]) a++;
  let b = 0;
  while (b < now.length - a && b < text.length - a && now[now.length - 1 - b] === text[text.length - 1 - b]) b++;
  return { from: a, to: now.length - b, insert: text.slice(a, text.length - b) };
}
