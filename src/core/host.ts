import { isWebUrl } from './url';

export function normalizeHost(value: string): string | null {
  // Only web addresses have an allowlist host; file:///… and other schemes have none.
  if (!value || /\s/.test(value) || /^[a-z][a-z\d+.-]*:\/\//i.test(value) && !/^https?:\/\//i.test(value)) return null;
  const candidate = /^https?:\/\//i.test(value) ? value : `https://${value}`;
  if (!isWebUrl(candidate)) return null;
  const host = new URL(candidate).hostname.replace(/\.$/, '').replace(/^www\./, '');
  return !host || host.startsWith('[') || host.includes(':') ? null : host;
}
