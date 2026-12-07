// The look shared by the Privacy and Terms pages: a cream sheet under a band of flat colour stripes. System fonts only,
// so opening a page never calls another company's server.

export const escapeHtml = (text: string) => text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** How to reach the operator: the set address, or the store's support tab until one is set. */
export function reachLine(contact?: string): string {
  return contact
    ? `email <a href="mailto:${escapeHtml(contact)}">${escapeHtml(contact)}</a>`
    : 'use the Support tab on the extension\'s Chrome Web Store page';
}

export const UPDATED = '1 December 2026';

export function page(title: string, body: string): string {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<style>
  :root { color-scheme: light; --ink: #121212; --cream: #f6f3ec; --muted: #4a4741; --line: #ddd7c9; }
  * { box-sizing: border-box; }
  body { margin: 0; background: var(--cream); color: var(--ink); font: 17px/1.6 ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; }
  .stripes { display: flex; height: 14px; }
  .stripes span { flex: 1; }
  main { max-width: 42rem; margin: 0 auto; padding: 2.5rem 1.25rem 4rem; }
  h1 { font-size: 2.1rem; line-height: 1.1; letter-spacing: -0.02em; margin: 0 0 .4rem; }
  h2 { font-size: 1.2rem; letter-spacing: -0.01em; margin: 2.2rem 0 .5rem; padding-top: 1rem; border-top: 2px solid var(--ink); }
  p, li { margin: .5rem 0; }
  ul { padding-left: 1.2rem; }
  .meta { color: var(--muted); font-size: .95rem; margin: 0 0 1.5rem; }
  .short { background: #fff; border: 2px solid var(--ink); border-radius: 16px; padding: .6rem 1.2rem; margin: 1.2rem 0; }
  a { color: #1d36c9; }
  a:focus-visible { outline: 3px solid var(--ink); outline-offset: 2px; }
  nav { font-size: .95rem; margin-bottom: 1.5rem; }
  footer { margin-top: 3rem; color: var(--muted); font-size: .9rem; }
</style></head><body>
<div class="stripes" aria-hidden="true"><span style="background:#ffe04a"></span><span style="background:#ff6a3d"></span><span style="background:#2d4bff"></span><span style="background:#ffb4d2"></span><span style="background:#7bc67e"></span></div>
<main>
<nav><a href="/privacy">Privacy</a> &nbsp;·&nbsp; <a href="/terms">Terms</a></nav>
${body}
<footer>Subtitle Learning is not made, endorsed or sponsored by Netflix, Amazon (Prime Video), Bell Media (Crave) or Google (YouTube). Those names belong to their owners.</footer>
</main></body></html>`;
}
