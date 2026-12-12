// Puts the box's half of the plugin messages (src/box/studio.ts, Penpal) inside sandbox.html (PL-1c): the locked box
// can load no file, so its script must be inline. A Vite plugin: the built site's sandbox.html and the dev server's
// both carry it, in place of the mark in public/sandbox.html.
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { build, type Plugin } from 'vite';

export const BOX_MARK = '/*STUDIO_BOX*/';

// Built once for each state of the file: the dev server asks for the page on every plugin opened.
let made: { at: string; script: Promise<string> } | null = null;
function boxScript(root: string): Promise<string> {
  const at = `${root}:${statSync(resolve(root, 'src/box/studio.ts')).mtimeMs}`;
  if (made?.at !== at) made = { at, script: buildBox(root) };
  return made.script;
}

/** The box's script as one self-running piece, safe inside a <script> tag. */
async function buildBox(root: string): Promise<string> {
  const built = await build({
    configFile: false, root, logLevel: 'silent',
    build: { write: false, minify: true, lib: { entry: resolve(root, 'src/box/studio.ts'), formats: ['iife'], name: 'studioBoxBuilt' } },
  });
  const [out] = Array.isArray(built) ? built : [built];
  const code = 'output' in out ? out.output.find((o) => o.type === 'chunk')?.code : undefined;
  if (!code) throw new Error('src/box/studio.ts built to nothing');
  return code.replace(/<\/script/gi, '<\\/script');
}

/** sandbox.html with the script in place of its mark. */
export async function withBox(html: string, root: string): Promise<string> {
  if (!html.includes(BOX_MARK)) throw new Error(`public/sandbox.html has no ${BOX_MARK} mark`);
  const script = await boxScript(root);
  return html.replace(BOX_MARK, () => script);
}

export function box(): Plugin {
  let root = process.cwd();
  let out = 'dist';
  let building = false;
  return {
    name: 'studio-box',
    configResolved(config) {
      root = config.root;
      building = config.command === 'build';
      out = resolve(config.root, config.build.outDir);
    },
    // The dev server serves public/ as it is: this page is answered here instead.
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (req.url?.split('?')[0] !== '/sandbox.html') return next();
        try {
          res.setHeader('Content-Type', 'text/html');
          res.end(await withBox(readFileSync(resolve(root, 'public/sandbox.html'), 'utf8'), root));
        } catch (e) {
          next(e);
        }
      });
    },
    // The build copies public/ into the site: the copy is rewritten.
    // Only a build: the dev server and the unit tests call this too, when they close.
    async closeBundle() {
      const file = resolve(out, 'sandbox.html');
      if (!building || !existsSync(file)) return;
      writeFileSync(file, await withBox(readFileSync(file, 'utf8'), root));
    },
  };
}
