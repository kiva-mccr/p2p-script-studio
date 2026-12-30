import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// The project's standing rules that a look at the files can hold (the rebuild's Finish step). Each names its rule in
// .claude/CLAUDE.md or .claude/rules/. A rule with its own test elsewhere (one player, one window, one file reader,
// one Undo, one record store, the app's name, pinned actions) is not repeated here.
function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));
}
const all = walk('src').map((f) => f.replaceAll('\\', '/'));
const code = all.filter((f) => /\.(ts|svelte)$/.test(f) && !f.endsWith('.d.ts'));
const text = new Map(code.map((f) => [f, readFileSync(f, 'utf8')]));
// Without script comments (this only reads the files to look for words; nothing made here is shown), so a rule's own explanation ("not an AudioWorklet: …") doesn't break it.
const bare = (source: string) => source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
const using = (pattern: RegExp, allowed: string[] = []) => code.filter((f) => !allowed.includes(f) && pattern.test(bare(text.get(f)!)));

describe('standing rules', () => {
  it('every Claude session on this repo gets the PixiJS skills and the Svelte plugin (rules/media.md)', () => {
    const settings = JSON.parse(readFileSync('.claude/settings.json', 'utf8'));
    expect(settings.extraKnownMarketplaces['pixijs-skills'].source.repo).toBe('pixijs/pixijs-skills');
    expect(settings.extraKnownMarketplaces.svelte.source.repo).toBe('sveltejs/ai-tools');
    expect(settings.enabledPlugins).toMatchObject({ 'pixijs-skills@pixijs-skills': true, 'svelte@svelte': true });
  });

  it("the script screen's rarer windows are fetched through lib/lazy.ts, each with a {:catch} (IM-1, 2026-12-17 audit)", () => {
    const editor = text.get('src/screens/Editor.svelte')!;
    expect(editor).not.toMatch(/\{#await import\(/);
    const waits = editor.match(/\{#await \w+Screen\(\)[\s\S]*?\{\/await\}/g) ?? [];
    expect(waits.length).toBeGreaterThan(5);
    for (const w of waits) expect(w).toContain('{:catch}');
  });

  it('every code file has a note beside it (name.md), or is named in the heading of one', () => {
    const headings = all.filter((f) => f.endsWith('.md')).map((f) => readFileSync(f, 'utf8').split('\n', 1)[0]);
    const missing = code.filter((f) => {
      const base = f.replace(/\.(ts|svelte)$/, '');
      const beside = [base, base.replace(/\.svelte$/, ''), base.replace(/\.worker$/, '')].some((b) => existsSync(`${b}.md`));
      return !beside && !headings.some((h) => h.includes(f));
    });
    expect(missing, 'Write a short note beside each: its purpose, then "Rules and pitfalls"').toEqual([]);
  });

  it("the video export never takes its pictures from the preview's stage, which makes them smaller (PB-23, Kiva's rule)", () => {
    const stage = using(/['"][^'"]*\/shotstage['"]/);
    expect(stage.sort()).toEqual(['src/screens/PreviewShot.svelte', 'src/screens/Timeline.svelte']);
  });

  it('an old version is read through parseVersion, which mends repeated row ids (KP-30, rules/script-format.md)', () => {
    // Bare parseScript only in the parser, Write's own load (full giveIds), and reads of the front matter or assets.
    expect(using(/\bparseScript\(/).sort()).toEqual([
      'src/lib/folder.ts', 'src/lib/historycomments.ts', 'src/lib/saving.svelte.ts', 'src/lib/script.ts',
      'src/lib/scriptlist.svelte.ts', 'src/lib/shared.ts', 'src/lib/wiki.ts',
    ]);
  });

  it('an export never walks the script itself: rows and their numbers come from lib/exported.ts', () => {
    const exports = code.filter((f) => /\/(Export\w*\.svelte|Print\.svelte|Subtitles\.svelte|(fountain|fdx|editxml|videotext|voiceexport|voicejoin\.svelte|exportsession\.svelte)\.ts)$/.test(f));
    expect(exports.length).toBeGreaterThan(12);
    expect(exports.filter((f) => /script\.blocks|\brows\(/.test(bare(text.get(f)!)))).toEqual([]);
  });

  it('keys on the page are heard only through lib/keys.ts (AR-6): no listener of its own on the window or the document', () => {
    const own = code.filter((f) => f !== 'src/lib/keys.ts' && (
      /addEventListener\(\s*['"`]key(down|up|press)|\.onkey(down|up|press)\s*=|onkey(down|up|press)capture/.test(bare(text.get(f)!))
      || (bare(text.get(f)!).match(/<svelte:(window|document|body)\b[\s\S]*?\/>/g) ?? []).some((tag) => /\bonkey/.test(tag))));
    expect(own, 'add a layer with keys.on (or keys.watch to only see keys): lib/keys.md').toEqual([]);
  });

  it('a menu drawn by Bits UI says it is open (KP-124, lib/menus.md): a right-click then closes it before the next opens', () => {
    const drawn = [...text].filter(([, t]) => t.includes('<DropdownMenu.Root')).map(([f, t]) => [f, t.includes('return menuOpen(')]);
    expect(drawn.length).toBeGreaterThan(3);
    expect(drawn.filter(([, says]) => !says)).toEqual([]);
  });

  it('one right-click menu (AR-7b, lib/acts.md): a thing lists its actions, and only ActMenu hears a right-click', () => {
    // Feedback's picking holds the page's right-clicks back while it is on; it shows no menu.
    expect(using(/contextmenu/i, ['src/screens/ActMenu.svelte', 'src/screens/Feedback.svelte'])).toEqual([]);
    // The speaker list (AR-7d) is the one other Bits UI menu: it picks a value, it lists no actions.
    // IconButton (AS-17) takes only Bits UI's Tooltip: no menu. AddMenu (AS-18) is a button's menu of ways to add,
    // which the thing's own list (acts) also holds. SpellMenu (SP-1) picks a word's fix: a text box keeps the browser's
    // right-click menu, so it lists no actions.
    // RowLink (RL-1) takes only Bits UI's LinkPreview: a hover card showing a row, no menu. Planning (KP-79) takes only
    // its Toolbar: the list buttons over the box, no menu. PlayerBar takes only its Slider: the handle, no menu.
    // CommonPicks (EX-37) picks a value from the usual ones (a frame shape), as the speaker list does: no actions.
    expect(using(/from 'bits-ui'/, ['src/screens/PlayerBar.svelte', 'src/screens/ActMenu.svelte', 'src/screens/SpeakerList.svelte', 'src/screens/IconButton.svelte', 'src/screens/AddMenu.svelte', 'src/screens/SpellMenu.svelte', 'src/screens/RowLink.svelte', 'src/screens/Planning.svelte', 'src/screens/CommonPicks.svelte']), 'a menu of its own: give the thing a list (acts) instead').toEqual([]);
  });

  it('a box that should take the cursor uses {@attach focusNow}, never autofocus (KP-76, KP-83, lib/focusnow.md)', () => {
    // Svelte honours autofocus only when nothing has the focus, and the button that opened the box still has it.
    const svelte = code.filter((f) => f.endsWith('.svelte'));
    expect(svelte.filter((f) => /<(input|textarea|select|button)\b[^>]*\sautofocus(?=[\s/>])/.test(bare(text.get(f)!)))).toEqual([]);
  });

  it('no browser dialogs: messages and checks are shown in the page', () => {
    expect(using(/(^|[^.\w])(window\.)?(alert|confirm|prompt)\(/m)).toEqual([]);
  });

  it('a problem is shown only through Notice (AR-8, screens/Notice.md): no screen writes role="alert" itself', () => {
    expect(using(/role="alert"|role=\{[^}]*'alert'/, ['src/screens/Notice.svelte'])).toEqual([]);
  });

  it('no AudioWorklet: the page’s policy refuses a script made in the page (lib/listen.md)', () => {
    expect(using(/AudioWorklet|audioWorklet/)).toEqual([]);
  });

  it('a worker is made the one way the sealed file can build in (lib/sealed.md)', () => {
    const made = /new Worker\(/g;
    const right = /new Worker\(new URL\('\.\/[\w.]+\.worker\.ts', import\.meta\.url\), \{ type: 'module' \}\)/g;
    // preview.ts: pdf.js's own worker, handed over as a port in the sealed app only (lib/preview.md).
    const wrong = using(made, ['src/lib/preview.ts']).filter((f) => (bare(text.get(f)!).match(made) ?? []).length !== (bare(text.get(f)!).match(right) ?? []).length);
    expect(wrong).toEqual([]);
  });

  // Colours come from app.css's variables, never copied into a screen (App.md, rules/screens.md).
  const styles = code.filter((f) => f.startsWith('src/screens/') && f.endsWith('.svelte')).map((f) => {
    const s = text.get(f)!;
    return [f, s.slice(Math.max(0, s.indexOf('<style'))).replace(/\/\*[\s\S]*?\*\//g, '')] as const;
  }).filter(([, s]) => s.startsWith('<style'));

  it('a screen’s styles never copy a shared colour: they use its var(--…)', () => {
    const shared = [...readFileSync('src/tokens.css', 'utf8').matchAll(/^\s*(--[\w-]+):\s*(#[0-9a-f]{3,8})\b/gim)].map((m) => [m[1], m[2].toLowerCase()]);
    expect(shared.length).toBeGreaterThan(10);
    // The same value meaning something else: Teleprompter's light text on its dark bar, Presence's quiet ring.
    const apart = ['src/screens/Teleprompter.svelte', 'src/screens/Presence.svelte'];
    const copies = styles.filter(([f]) => !apart.includes(f)).flatMap(([f, s]) => shared.filter(([, hex]) => new RegExp(`${hex}\\b`, 'i').test(s)).map(([name, hex]) => `${f}: ${hex} is var(${name})`));
    expect(copies).toEqual([]);
  });

  // A new style is set in tokens.css (UI-1): a screen writes no colour, type size, corner or shadow of its own.
  it('the screens’ styles write no colour, size, corner or shadow by hand: they use tokens.css', () => {
    const own = [...styles, ...['src/app.css', 'src/menu.css', 'src/lift.css'].map((f) => [f, readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')] as const)];
    const found = own.flatMap(([f, s]) => [
      ...(s.match(/#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?)\(/gi) ?? []).map((v) => `${f}: colour ${v}`),
      ...(s.match(/font-size:\s*[\d.]+px/g) ?? []).map((v) => `${f}: ${v}`),
      ...(s.match(/border(?:-\w+)*-radius:[^;}]*\d+(?:px|%)/g) ?? []).map((v) => `${f}: ${v}`),
      ...(s.match(/box-shadow:[^;}]*\d+px\s+(?:rgb|#)/g) ?? []).map((v) => `${f}: ${v}`),
    ]);
    expect(found, 'Use a token from src/tokens.css (add one there for a value that is new)').toEqual([]);
  });

  // One order for what floats (Kiva's pick 2026-12-14): a layer over a screen's own few is a --z- token in tokens.css.
  it('a z-index of 7 or more is a layer from tokens.css (var(--z-…)), never a number by hand', () => {
    const own = [...styles, ...['src/app.css', 'src/menu.css', 'src/tip.css', 'src/lift.css'].map((f) => [f, readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')] as const)];
    const found = own.flatMap(([f, s]) => (s.match(/z-index:\s*(?:[7-9]|[1-9]\d+)\b/g) ?? []).map((v) => `${f}: ${v}`));
    expect(found, 'Use a layer from src/tokens.css (--z-…), in its place in the order').toEqual([]);
    const order = [...readFileSync('src/tokens.css', 'utf8').matchAll(/--z-[\w-]+:\s*(\d+)/g)].map((m) => Number(m[1]));
    expect(order.length).toBeGreaterThan(10);
    expect(order, 'tokens.css lists the layers bottom to top').toEqual([...order].sort((a, b) => a - b));
  });

  // UI-2: tokens.css holds roles, not shades: no family of near twins comes back, and no text under 11px.
  it('tokens.css holds roles, not shades (UI-2, the design system "P2P Script Studio")', () => {
    const tokens = readFileSync('src/tokens.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    expect(tokens.match(/--(?:grey|blue|green|yellow|orange|red)-\d+\s*:/g) ?? [], 'Use or add a role, never a shade by number').toEqual([]);
    const opaque = [...tokens.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})\b/gi)].filter(([, n]) => !/^(?:speaker-|white$|black$|on-dark$)/.test(n));
    const twins = opaque.filter(([, n, v], i) => opaque.findIndex(([, , w]) => w.toLowerCase() === v.toLowerCase()) !== i && n !== 'accent');
    expect(twins.map(([, n, v]) => `${n} ${v}`), 'Two roles with one value: use the first').toEqual([]);
    const sizes = [...tokens.matchAll(/--text-[\w-]+:\s*([\d.]+)px/g)].map((m) => Number(m[1]));
    expect(Math.min(...sizes)).toBeGreaterThanOrEqual(11);
  });

  it('the calculators’ frame never gets allow-same-origin (lib/sandbox.md)', () => {
    expect(using(/allow-same-origin/)).toEqual([]);
    expect(readFileSync('public/sandbox.html', 'utf8')).not.toContain('allow-same-origin');
  });

  // UI-7 (Kiva's pick, 2026-12-14): every icon is Lucide's, through Icon.svelte or Lucide's own component.
  it('no hand-drawn icon: a small <svg> in a screen is a picture named here, never an icon (screens/Icon.md)', () => {
    const pictures: Record<string, string> = {
      'src/screens/HelpMenu.svelte': "GitHub's own mark",
      'src/screens/Feedback.svelte': "the pointer in Feedback's demo",
      'src/screens/Pointer.svelte': 'the pointer the tour moves',
      'src/screens/TourDemo.svelte': 'the pointer the tour moves',
      'src/screens/MicRing.svelte': 'how much of the script is recorded',
      'src/screens/WriteRow.svelte': 'the ring that fills while a row records',
      'src/screens/EditClip.svelte': 'the crop drawn over the picture',
      'src/screens/BroomIcon.svelte': "Kiva's own broom (AS-3), at Lucide's line weight (2.5) until Kiva says otherwise",
    };
    const found = code.filter((f) => f.startsWith('src/screens/') && f.endsWith('.svelte')).flatMap((f) =>
      [...bare(text.get(f)!).matchAll(/<svg\b[^>]*viewBox="0 0 (\d+)/g)]
        .filter((m) => Number(m[1]) <= 32 && !pictures[f])
        .map((m) => `${f}: ${m[0]}`));
    expect(found, 'Use <Icon of={…} /> with a Lucide icon (screens/Icon.md), or name the picture above').toEqual([]);
  });
  it('no typed character stands in for an icon on a button or a mark (screens/Icon.md)', () => {
    const glyph = /<(?:button|span)\b[^>]*>\s*(?:[×✕−+↑↓‹›▾▸▶✓⠿⋯?]|\{[^}]*'[×✕−↑↓‹›▾▸▶✓⠿⋯]'[^}]*\})\s*<\/(?:button|span)>/;
    expect(code.filter((f) => f.startsWith('src/screens/')).filter((f) => glyph.test(bare(text.get(f)!)))).toEqual([]);
  });
  it('the import rules are held by dependency-cruiser, and Tests runs them (LK-1, rules/build-deploy.md)', () => {
    // Which file may import which (a worker and .svelte.ts, the carrying library, lib and screens, import loops) is in
    // .dependency-cruiser.cjs, not here: it follows the real imports, through .svelte files too.
    const rules = readFileSync('.dependency-cruiser.cjs', 'utf8');
    for (const name of ['lib-never-imports-a-screen', 'no-new-import-loop', 'worker-never-reaches-svelte-state', 'carrying-library-only-through-carrylib']) {
      expect(rules).toContain(`name: '${name}'`);
    }
    expect(rules.match(/severity: '(\w+)'/g)!.every((s) => s === "severity: 'error'")).toBe(true);
    expect(JSON.parse(readFileSync('package.json', 'utf8')).scripts.imports).toBe('depcruise src');
    expect(readFileSync('.github/workflows/tests.yml', 'utf8')).toContain('- run: npm run imports');
  });

  it('a fixed wait in an e2e test says why: a wait on what it waits for comes first (rules/tests.md, AR-9)', () => {
    const specs = walk('tests/e2e').filter((f) => f.endsWith('.ts'));
    const unexplained = specs.flatMap((f) => readFileSync(f, 'utf8').split('\n').flatMap((line, i) => (/waitForTimeout\(/.test(line) && !/\/\/ \S/.test(line) ? [`${f}:${i + 1}`] : [])));
    expect(unexplained, 'Wait for the thing itself (tests/e2e/folder.ts: readsDone, checkRounds, still), or say on the line what the time holds').toEqual([]);
  });

  // The shared round icon button look is for buttons only: as a bare .round it squashed Comments' round bar and
  // ClipEnd's stitch marks, which keep that name for their own (2026-12-18).
  it('app.css draws .round only on a button', () => {
    expect(readFileSync('src/app.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')).not.toMatch(/(?:^|[\s,{}])\.round\b/);
  });

  it('app.css holds the page still behind the same windows lib/held.ts knows (PW-1, lib/held.md)', async () => {
    const { WINDOWS } = await import('../../src/lib/held');
    expect(readFileSync('src/app.css', 'utf8')).toContain(`html:has(${WINDOWS}) { overflow: hidden; }`);
  });
});
