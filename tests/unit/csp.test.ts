import { describe, expect, it } from 'vitest';
import { FILES_SITE } from '../../src/lib/filesite';
import { csp, cspTags, policy, POLICY } from '../../src/lib/csp';

describe('the Content Security Policy (SE-1)', () => {
  it('starts from nothing and lets scripts come only from this site', () => {
    expect(POLICY['default-src']).toEqual(["'none'"]);
    expect(POLICY['script-src']).toEqual(["'self'", "'wasm-unsafe-eval'"]);
    expect(POLICY['object-src']).toEqual(["'none'"]);
    expect(POLICY['base-uri']).toEqual(["'none'"]);
    expect(POLICY['form-action']).toEqual(["'none'"]);
  });

  it('never allows inline scripts, eval or any other site but the files site, and that only to download (BX-9)', () => {
    const text = policy();
    expect(text).not.toContain("'unsafe-eval'");
    expect(POLICY['script-src']).not.toContain("'unsafe-inline'");
    expect([...text.matchAll(/https?:[^\s;]*/g)].map((m) => m[0])).toEqual([FILES_SITE.slice(0, -1)]);
    expect(POLICY['connect-src']).toContain(FILES_SITE.slice(0, -1));
  });

  it('goes into the built page right after the charset, with no Referer', () => {
    const plugin = csp();
    expect(plugin.apply).toBe('build');
    const html = '<head>\n    <meta charset="utf-8" />\n    <title>x</title>';
    const out = (plugin.transformIndexHtml as (h: string) => string)(html);
    expect(out).toContain(`<meta charset="utf-8" />\n    ${cspTags()}`);
    expect(out).toContain('<meta name="referrer" content="no-referrer" />');
  });
});

describe('sandbox.html (AP-69)', () => {
  it('carries the sandbox policy, which reaches no network', async () => {
    const { readFileSync } = await import('node:fs');
    const { SANDBOX_POLICY, policy } = await import('../../src/lib/csp');
    expect(readFileSync('public/sandbox.html', 'utf8')).toContain(`content="${policy(SANDBOX_POLICY)}"`);
    expect(SANDBOX_POLICY['connect-src']).toBeUndefined();
    expect(SANDBOX_POLICY['default-src']).toEqual(["'none'"]);
  });

  it('loads no file: framed with no origin, the site\'s Cross-Origin-Resource-Policy would refuse it', async () => {
    const { readFileSync } = await import('node:fs');
    expect(readFileSync('public/sandbox.html', 'utf8')).not.toMatch(/\s(src|href)=/);
  });
});
