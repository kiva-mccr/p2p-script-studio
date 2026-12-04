// The security headers the live site sends (SE-4). GitHub Pages can't send headers, so Cloudflare adds them, from a
// response header rule for p2p-script-studio.kivamccr.xyz; this list is the one to keep it to. The daily live check
// (scripts/livecheck.ts) fails when the live site sends anything else.

import { policy, SANDBOX_POLICY } from './csp.ts'; // with .ts: scripts/livecheck.ts runs in plain Node

export const SITE = 'https://p2p-script-studio.kivamccr.xyz/';

export const HEADERS: Record<string, string> = {
  // The same policy as the page's <meta> tag, plus what only a header can say: no site may show the app in a frame.
  'content-security-policy': `${policy()}; frame-ancestors 'none'`,
  'strict-transport-security': 'max-age=31536000', // this subdomain only, never the rest of kivamccr.xyz
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
  'referrer-policy': 'no-referrer',
  // Only the microphone (voice-over takes, Follow my voice), and only for the app itself.
  'permissions-policy': 'microphone=(self), camera=(), geolocation=(), payment=(), usb=(), serial=(), hid=(), midi=()',
  'cross-origin-opener-policy': 'same-origin',
  'cross-origin-resource-policy': 'same-origin',
};

// The wiki's locked box (AP-69, public/sandbox.html): the app frames it, so it gets its own policy (the team's
// calculators run inline script, but reach nothing) and may be framed by this site only. A second Cloudflare rule,
// for this path alone, sets these two over the site's.
export const SANDBOX_PAGE = 'sandbox.html';
export const SANDBOX_HEADERS: Record<string, string> = {
  ...HEADERS,
  'content-security-policy': `${policy(SANDBOX_POLICY)}; frame-ancestors 'self'`,
  'x-frame-options': 'SAMEORIGIN',
};

// Headers the site must not send. GitHub Pages sends `Access-Control-Allow-Origin: *`, which lets any site read the
// app's files with fetch; nothing needs that, so the Cloudflare rule removes it (a Medium finding in a ZAP scan, 2026-11-20).
export const ABSENT = ['access-control-allow-origin'];

/** What's wrong with a response's headers, one line each; none when they match. */
export function headerProblems(got: Headers, want: Record<string, string> = HEADERS): string[] {
  const wrong = Object.entries(want).flatMap(([name, want]) => {
    const value = got.get(name);
    if (value === null) return [`${name} is missing`];
    return value === want ? [] : [`${name} is "${value}", expected "${want}"`];
  });
  return [...wrong, ...ABSENT.filter((name) => got.has(name)).map((name) => `${name} is sent ("${got.get(name)}"), it shouldn't be`)];
}

/** Script tags in the page that aren't the app's own (a host or a proxy adding its own, such as an analytics beacon). */
export function strangerScripts(html: string): string[] {
  return [...html.matchAll(/<script\b[^>]*>/gi)].map((m) => m[0]).filter((tag) => !/\ssrc="\.\/assets\/[^"/]+\.js"/.test(tag));
}

/** The app's own scripts and stylesheets that have no integrity hash (SE-9): every one should. */
export function unhashed(html: string): string[] {
  return [...html.matchAll(/<(?:script|link)\b[^>]*\s(?:src|href)="\.\/assets\/[^"]+\.(?:js|css)"[^>]*>/gi)]
    .map((m) => m[0]).filter((tag) => !/\sintegrity="sha384-/.test(tag));
}
