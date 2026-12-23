// Where the big example shows each entry of docs/features.md (BX-18d, Kiva 2026-12-19: "we need to actually use every
// feature"). build.test.ts holds this list against the built folder: an entry of features.md that isn't here, a name
// here that features.md no longer has, a feature that lost its place in the example, or a tool without its line on
// the wiki's "Try everything" page stops the example's build.

/** What must be in the built folder. `in`: the episode's script.md, the Short's, the episode's comments (their JSON
 * joined), or a folder under "Water Cycle/" whose files are counted (`has` then matches file names). */
type Proof = { in: 'script' | 'short' | 'comments' | `files:${string}`; has: RegExp; times: number };
export type Place =
  | { where: 'example'; shows: Proof[] } // in the example's own content
  | { where: 'tool' } // a tool you use on it: a bold line on wiki/Guides/Try everything.md
  | { where: 'app'; why: string }; // belongs to the website or the browser, not to a folder of scripts

const EPISODE = 'Episode 07 - How the Water Cycle Works';
const shows = (...proofs: [Proof['in'], RegExp, number][]): Place => ({ where: 'example', shows: proofs.map(([where, has, times]) => ({ in: where, has, times })) });
const TOOL: Place = { where: 'tool' };
const app = (why: string): Place => ({ where: 'app', why });
const SITE = app('the website itself');
const FIRST = app('a first visit to the website');

export const PLACES: Record<string, Place> = {
  'Three columns': shows(['script', /^Dialogue:$/gm, 31], ['script', /^On screen:$/gm, 31], ['script', /^Files:$/gm, 31]),
  'Writing': shows(['script', /^# \S/gm, 5], ['script', /^- \[[^\]]+\]\(https:/gm, 2]),
  'Speakers': shows(['script', /^Speaker: /gm, 4]),
  'Citations': shows(['script', /\[@[^\]\n]+\]/g, 30], ['script', /\[@wiki\//g, 2], ['files:wiki/sources', /\.md$/, 20]),
  'Wiki': shows(['files:wiki', /\.md$/, 2], ['files:wiki/Guides', /\.md$/, 2], ['files:wiki/assets', /\.html$/, 2]),
  'Lessons': shows(['files:wiki/Lessons', /\.md$/, 2]),
  'Flags': shows(['comments', /"kind": "flag"/g, 2]),
  'Planning': shows([`files:${EPISODE}`, /^plan\.md$/, 1]),
  'Review': shows(['comments', /"kind": "suggestion"/g, 4], ['comments', /"kind": "(accept|reject)"/g, 2], ['comments', /"kind": "hold"/g, 1]),
  'Comments in Write': shows(['comments', /"kind": "comment"/g, 6], ['comments', /"kind": "reply"/g, 4], ['comments', /"kind": "resolve"/g, 2]),
  'Draw on a frame': shows(['comments', /"name": "frame [\d.]+ s into row \d+\.png"/g, 2], ['files:plugins/sketch', /^sketch\.html$/, 1]),
  'Draw frame by frame': shows(['files:plugins/sketch', /^sketch\.html$/, 1]),
  'Plugins': shows(['files:plugins/plain-words', /^plugin\.json$/, 1], ['files:plugins/shot-list', /^plugin\.json$/, 1], ['files:plugins/sketch', /^plugin\.json$/, 1], ['comments', /\(plugin\)"/g, 1]),
  'Links': shows(['comments', /\]\(#row\/\w+\)/g, 2]),
  'Changed since you last looked': shows([`files:${EPISODE}/.studio/editing`, /\.json$/, 2]),
  'Two people': shows([`files:${EPISODE}/.studio/editing`, /\.json$/, 2]),
  'Every version kept': shows([`files:${EPISODE}/.studio/versions`, /./, 30]),
  'History': shows([`files:${EPISODE}/.studio/branches`, /./, 2]),
  'Voice-over': shows([`files:${EPISODE}/voice`, /\.webm$/, 28]),
  'Read time': shows(['script', /^Timeline: lasts \d/gm, 2]),
  'Word count': shows(['script', /^Dialogue:\n\S/gm, 28]),
  'Storyboard timeline': shows(['script', /^Timeline: /gm, 12], ['script', /hold \d/g, 2], ['script', /placeholder \d/g, 2]),
  'Edit a video': shows(['script', /\(edit: [^)]*\b\d:\d\d/g, 10], ['script', /×/g, 4], ['script', /muted/g, 2], ['script', /reversed/g, 2],
    ['script', /crop \d/g, 2], ['script', /repeats/g, 2], ['script', /fit (row|turn)/g, 3]),
  '3D captures (Gaussian splats)': shows(['script', /\.ply \(edit: view turn [^)]*moving to/g, 2], ['script', /upright x \d+°/g, 1]),
  'Turn and crop a picture': shows(['script', /\.jpg \(edit: turned (left|right)/g, 2], ['script', /\.jpg \(edit: crop /g, 1]),
  'Inset clips (clips on top)': shows(['script', /place on (top|bottom)/g, 8]),
  'Insets together, anywhere': shows(['script', /place on top at \d+% \d+% size \d+%/g, 1], ['script', /^layers: \[/gm, 1], ['script', /place shares at \d+%/g, 2]),
  'Stitches (SW-1)': shows(['script', / from "[^"]+"/g, 4]),
  'Ready-made stitches (SW-2)': shows(['script', /to row end|from halfway through its row|after end of /g, 3]),
  'Text on the preview': shows(['script', /^preview text: /gm, 1]),
  'Assets': shows(['script', /\(to (find|film)[:)]/g, 2]),
  'Credits and contacts': shows(['files:.studio/people', /\.json$/, 8], ['script', /^credits: \[/gm, 1]),
  'Your name, picture and colour': shows(['files:.studio/people', /\.json$/, 8]),
  'The list': shows(['files:', /^(Episode|Short|Template) /, 6]),
  'The big example': shows(['files:', /^CREDITS\.md$/, 1]),
  'Published video': shows(['files:Short - Where Does the Rain Go', /^video\.md$/, 1]),
  'A published script is locked': shows(['short', /^status: published$/gm, 1]),
  'Published videos on the list': shows(['short', /^shape: upright$/gm, 1]),
  'Archive a script': shows(['files:', /^Episode 0[12] /, 2]),

  'Production': TOOL, 'Side panels on both sides': TOOL, "History's timeline moves like a map": TOOL, 'Export / Share': TOOL, 'Export screen': TOOL,
  'Print': TOOL, 'Storyboard': TOOL, 'Fountain': TOOL, 'Final Draft': TOOL, 'Resolve / Premiere': TOOL, 'Video': TOOL, 'Subtitles': TOOL,
  'Teleprompter': TOOL, 'Find and replace': TOOL, 'Play the script': TOOL, 'Use as': TOOL, 'Several files at once': TOOL, 'Playback speed': TOOL,
  'Mute': TOOL, 'Phone photos': TOOL,

  'Your files stay yours': SITE, 'Locked down': SITE, 'Saved': SITE, 'Still reading': SITE, 'The top bar': SITE, 'Scroll bars': SITE,
  'When something goes wrong': SITE, 'Feedback': SITE, 'Or download it sealed': SITE, "What's running": SITE, 'For IT': SITE, 'Licences': SITE,
  'First time': FIRST, 'Learning mode': FIRST, "A helper's first time": FIRST, 'Meet the helpers': FIRST, 'The welcome': FIRST,
  'A folder on this computer (optional)': app('a folder on your own computer'),
};

/** The names features.md gives its entries: a bold start of a bullet or of a paragraph, without its colon. */
export const featureNames = (features: string): string[] =>
  [...new Set([...features.matchAll(/^(?:- )?\*\*([^*\n]+?):?\*\*/gm)].map((m) => m[1]))];
