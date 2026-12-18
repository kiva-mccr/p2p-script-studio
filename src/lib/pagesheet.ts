// The printed page's size, margins and footer (Print, Storyboard): a stylesheet made in code, because the Content
// Security Policy (SE-1) refuses <style> tags. The footer is drawn by the browser on every page (@page margin boxes),
// so it is a CSS string: its quotes, backslashes and "<" are escaped.
const cssString = (text: string) => text.replace(/[\\"]/g, '\\$&').replace(/</g, '\\3C ');

const FONT = "font: 8pt 'Inter Variable', Inter, system-ui, sans-serif; color: var(--faint);";

export const pageRule = (size: string, margin: string, footer: string) => `@page { size: ${size}; margin: ${margin};
      @bottom-left { content: "${cssString(footer)}"; ${FONT} }
      @bottom-right { content: "Page " counter(page) " of " counter(pages); ${FONT} } }`;

/** Adopts the page's sheet; the function returned takes it away (an `$effect`'s clean-up). */
export function pageSheet(size: string, margin: string, footer: string): () => void {
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(pageRule(size, margin, footer));
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
  return () => (document.adoptedStyleSheets = document.adoptedStyleSheets.filter((s) => s !== sheet));
}
