// The example's text and the addresses of its files (docs/example/), in one piece loaded only when the example is made
// (BX-24): in example.ts itself they were part of every start.
const files = import.meta.glob(['../../docs/example/*/script.md', '../../docs/example/*/plan.md', '../../docs/example/*/video.md'], { query: '?raw', import: 'default', eager: true });
// The drawings and other made-up files (one of each kind the app previews, an old photo no row uses for AS-3, and a
// 6 s clip that runs on past row 1's take, SB-20), and the voice-over takes (AU-1).
export const assets = import.meta.glob(['../../docs/example/*/assets/*', '../../docs/example/*/voice/*', '!../../docs/example/wiki/**'], { query: '?url', import: 'default', eager: true });
// The team's wiki (AP-69): three pages (one in a folder, titled with characters a file name can't hold, AP-73), a
// picture, seven sources and a calculator, in the folder's wiki/.
export const wikiFiles = import.meta.glob('../../docs/example/wiki/**/*', { query: '?raw', import: 'default', eager: true });
export const raw = (script: string, name: string) => Object.entries(files).find(([path]) => path.endsWith(`/${script}/${name}`))![1] as string;
