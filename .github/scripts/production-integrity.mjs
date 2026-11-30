// Verifies that the public site serves only what the Vite build emits, as seen through the edge.
// Usage: node production-integrity.mjs [base-url]
import { setTimeout as sleep } from 'node:timers/promises';

const base = new URL(process.argv[2] ?? 'https://hcioffi.dev/');
const ATTEMPTS = 3;
const RETRY_DELAY_MS = 20_000;
const TIMEOUT_MS = 15_000;

// Retries cover transport failures and 5xx answers only, so a deploy restart does not raise an
// alarm. Anything the server returns successfully is judged on the first attempt.
async function fetchPage(url) {
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(url, {
        redirect: 'manual',
        headers: { 'cache-control': 'no-cache', 'user-agent': 'production-integrity-monitor' },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (response.status >= 500 && attempt < ATTEMPTS) {
        throw new Error(`HTTP ${response.status}`);
      }
      return {
        status: response.status,
        contentType: response.headers.get('content-type') ?? '',
        body: await response.text(),
      };
    } catch (error) {
      if (attempt >= ATTEMPTS) throw error;
      console.log(`Attempt ${attempt} for ${url} failed (${error.message}); retrying.`);
      await sleep(RETRY_DELAY_MS);
    }
  }
}

function attribute(attributes, name) {
  const match = attributes.match(new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i'));
  return match ? (match[1] ?? match[2] ?? match[3]) : null;
}

function isBuildAsset(reference) {
  const url = new URL(reference, base);
  return url.origin === base.origin && url.pathname.startsWith('/assets/');
}

function inspectDocument(html) {
  const violations = [];

  const scriptTags = [...html.matchAll(/<script\b([^>]*)>/gi)];
  if (scriptTags.length !== 1) {
    violations.push(`expected exactly one entry script, found ${scriptTags.length}`);
  }
  for (const [, attributes] of scriptTags) {
    const src = attribute(attributes, 'src');
    if (!src) violations.push('inline <script> without a src attribute');
    else if (!isBuildAsset(src)) violations.push(`script outside /assets/: ${src}`);
  }
  for (const [, body] of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script\s*>/gi)) {
    if (body.trim()) violations.push('<script> element with inline content');
  }

  for (const [, attributes] of html.matchAll(/<link\b([^>]*)>/gi)) {
    const rel = (attribute(attributes, 'rel') ?? '').toLowerCase();
    if (!/\b(stylesheet|modulepreload|preload)\b/.test(rel)) continue;
    const href = attribute(attributes, 'href');
    if (!href || !isBuildAsset(href)) violations.push(`${rel} outside /assets/: ${href}`);
  }

  // The build emits no inline event handlers, so any on* attribute is an inline script.
  for (const [handler] of html.matchAll(/<[a-z][^>]*\son[a-z]+\s*=/gi)) {
    violations.push(`inline event handler: ${handler.slice(0, 80)}`);
  }

  return violations;
}

async function main() {
  const violations = [];

  const root = await fetchPage(base);
  if (root.status !== 200) violations.push(`${base.href} answered HTTP ${root.status}`);
  if (!root.contentType.startsWith('text/html')) violations.push(`${base.href} answered ${root.contentType}`);
  violations.push(...inspectDocument(root.body));

  // An unknown path must reach the SPA fallback unchanged. Any other answer means a layer
  // between the reader and the origin serves routes of its own.
  const probe = new URL(`/integrity-probe-${Date.now()}`, base);
  const fallback = await fetchPage(probe);
  if (fallback.status !== 200) violations.push(`${probe.pathname} answered HTTP ${fallback.status}`);
  if (!fallback.contentType.startsWith('text/html')) violations.push(`${probe.pathname} answered ${fallback.contentType}`);
  if (fallback.body !== root.body) violations.push(`${probe.pathname} differs from the document served at /`);

  console.log(`Checked ${base.href}: ${root.body.length} bytes, fallback probe ${probe.pathname}.`);
  if (violations.length) {
    for (const violation of violations) console.log(`::error::${violation}`);
    process.exit(1);
  }
  console.log('Production integrity check passed.');
}

main().catch((error) => {
  console.log(`::error::Integrity check could not complete: ${error.message}`);
  process.exit(1);
});
