// Equations as pictures for a canvas (EQ-2): the exported video's on-screen title draws `$…$` as Review shows it, by
// KaTeX (with mhchem's \ce and \pu, and \textcolor) drawn to a canvas with modern-screenshot, both already in the app.
// An equation KaTeX can't read, or a picture that can't be made, is left out of the map: the caller draws `plainTex`.
import { loadKatex } from './equations';

export type TexPicture = { pic: HTMLCanvasElement; width: number; height: number }; // its size to draw at, px
const SHARP = 2; // drawn at twice its size, so it stays sharp when the frame scales it
const made = new Map<string, Promise<TexPicture | null>>(); // by size and code, for the whole visit
let fonts: Promise<string> | null = null;

// KaTeX's @font-face rules with each font's .woff2 inlined, for the picture (an SVG drawn as an image can't fetch).
// Ours, not modern-screenshot's own: it reads the rules through a <style> tag the page's policy refuses (lib/csp.ts).
function katexFonts(): Promise<string> {
  fonts ??= (async () => {
    const faces: { rule: CSSFontFaceRule; base: string }[] = [];
    for (const sheet of document.styleSheets) {
      let rules: CSSRule[];
      try {
        rules = [...sheet.cssRules];
      } catch {
        continue; // another site's sheet
      }
      for (const rule of rules) {
        if (rule instanceof CSSFontFaceRule && /KaTeX_/.test(rule.style.getPropertyValue('font-family'))) faces.push({ rule, base: sheet.href ?? location.href });
      }
    }
    const css = await Promise.all(faces.map(async ({ rule, base }) => {
      const src = rule.style.getPropertyValue('src');
      if (/^\s*url\(["']?data:/.test(src)) return rule.cssText; // inlined by the build already (the sealed file)
      const url = src.match(/url\(["']?([^"')]+\.woff2)["']?\)/)?.[1];
      if (!url) return '';
      const res = await fetch(new URL(url, base));
      if (!res.ok) throw new Error(`KaTeX's font ${url}: ${res.status}`); // not kept: tried again next time
      const blob = await res.blob();
      const data = await new Promise<string>((done, fail) => {
        const read = new FileReader();
        read.onload = () => done(read.result as string);
        read.onerror = () => fail(read.error);
        read.readAsDataURL(blob);
      });
      return rule.cssText.replace(/src:[^;]+;/, `src: url("${data}") format("woff2");`);
    }));
    return css.join('\n');
  })();
  fonts.catch(() => (fonts = null));
  return fonts;
}

// One picture: KaTeX's HTML in a box off the screen (styles need the page), drawn at `size` px text, dark on light.
async function picture(tex: string, size: number): Promise<TexPicture | null> {
  const away = document.createElement('div');
  away.setAttribute('aria-hidden', 'true');
  away.style.cssText = 'position: fixed; left: -10000px; top: 0; pointer-events: none;';
  const spot = document.createElement('span');
  spot.style.cssText = `display: inline-block; font-size: ${size}px; line-height: 1.2; color: #111111; white-space: nowrap; padding: 0 1px;`;
  away.append(spot);
  document.body.append(away);
  try {
    // A load that fails (KaTeX's or modern-screenshot's chunk after a deploy, the fonts) throws: not kept, tried again.
    const [katex, { domToCanvas }, cssText] = await Promise.all([loadKatex(), import('modern-screenshot'), katexFonts()]);
    try {
      katex.render(tex, spot, { throwOnError: true });
    } catch {
      return null; // KaTeX can't read it: kept, drawn as plain text
    }
    const pic = await domToCanvas(spot, { scale: SHARP, font: { cssText } });
    return { pic, width: pic.width / SHARP, height: pic.height / SHARP };
  } finally {
    away.remove();
  }
}

// Pictures of `texs` at `size` px (the title's text size); kept for the next frame, the preview and the next export.
export async function texPictures(texs: string[], size: number): Promise<Map<string, TexPicture>> {
  const out = new Map<string, TexPicture>();
  for (const tex of new Set(texs)) {
    const key = `${size}|${tex}`;
    if (!made.has(key)) made.set(key, picture(tex, size));
    const pic = await made.get(key)!.catch(() => (made.delete(key), null));
    if (pic) out.set(tex, pic);
  }
  return out;
}
