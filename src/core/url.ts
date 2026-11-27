/** A web page: http or https with a host. Sign-in, search and allowlist rules apply only to these. */
export function isWebUrl(value: unknown): value is string {
  if (typeof value !== 'string' || !value || /\s/.test(value)) return false;
  try {
    const url = new URL(value);
    return (url.protocol === 'http:' || url.protocol === 'https:') && Boolean(url.hostname);
  } catch { return false; }
}

/** A local file on this computer (file:///…), without a network host (R-102). */
export function isLocalFileUrl(value: unknown): value is string {
  if (typeof value !== 'string' || !value || /\s/.test(value)) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'file:' && !url.hostname && url.pathname.length > 1;
  } catch { return false; }
}

export function isOpenableUrl(value: unknown): value is string {
  return isWebUrl(value) || isLocalFileUrl(value);
}

// A pasted absolute path ("/Users/a/b c.html") or file URL opens the local file (R-102).
function normalizeFileInput(input: string): string | null {
  if (/^file:\/\//i.test(input)) return isLocalFileUrl(input) ? new URL(input).href : null;
  if (!input.startsWith('/') || input.startsWith('//')) return null;
  const url = new URL('file:///');
  url.pathname = input;
  return isLocalFileUrl(url.href) ? url.href : null;
}

export function normalizeUserUrl(value: string): string | null {
  const input = value.trim();
  if (!input) return null;
  if (/^file:/i.test(input) || input.startsWith('/')) return normalizeFileInput(input);
  if (/\s/.test(input)) return null;
  const hasHttpScheme = /^https?:\/\//i.test(input);
  const looksLikeHostWithPort = /^(?:localhost|127\.0\.0\.1|[^/:?#]+\.[^/:?#]+):\d+(?:[/?#]|$)/i.test(input);
  if (!hasHttpScheme && /^[a-z][a-z\d+.-]*:/i.test(input) && !looksLikeHostWithPort) return null;
  const local = /^(?:localhost|127\.0\.0\.1)(?::\d+)?(?:[/?#]|$)/i.test(input);
  const candidate = hasHttpScheme ? input : `${local ? 'http' : 'https'}://${input}`;
  if (!isWebUrl(candidate)) return null;
  const url = new URL(candidate);
  // Without a scheme, a single word such as "muse" is a typo or a search term, not an intranet host.
  if (!hasHttpScheme && !url.hostname.includes('.') && !local) return null;
  return url.href;
}

/** Short name for a page without a title: the host, or the file name of a local file. */
export function urlLabel(value: string): string {
  try {
    const url = new URL(value);
    if (url.protocol !== 'file:') return url.hostname;
    return decodeURIComponent(url.pathname.split('/').filter(Boolean).pop() ?? url.pathname);
  } catch { return value; }
}

export function lacksDomain(value: string): boolean {
  const input = value.trim();
  return /^[^\s/:?#.]+(?:[/?#]|$)/.test(input) && !/^localhost(?:[/?#]|$)/i.test(input);
}
