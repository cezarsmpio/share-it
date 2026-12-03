import { ShareItError } from './errors.ts';
import { resolveNetwork } from './networks.ts';
import type {
  NetworkDefinition,
  ShareNetworkName,
  ShareParams,
} from './types.ts';

function missingParam(network: NetworkDefinition, param: string): ShareItError {
  return new ShareItError(
    'MISSING_PARAM',
    `"${param}" is required to share on ${network.label}`,
  );
}

/**
 * The shared page URL is embedded in links built for third-party platforms,
 * so only absolute http(s) URLs are accepted. This rejects schemes such as
 * `javascript:` or `data:` that could turn a share link into a phishing or
 * script-injection vector.
 */
function assertValidShareUrl(url: string | undefined): void {
  if (url === undefined) return;

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new ShareItError('INVALID_PARAM', `"url" must be an absolute http(s) URL: "${url}"`);
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new ShareItError('INVALID_PARAM', `"url" must use http or https: "${url}"`);
  }
}

/**
 * Mastodon instances are supplied by users, so only a host is accepted. This
 * keeps the generated URL on the expected host and prevents path injection.
 */
function resolveInstance(network: NetworkDefinition, instance: string | undefined): string {
  if (!network.url.includes('{instance}')) return network.url;

  const fallback = network.defaultInstance;
  if (instance === undefined) {
    if (!fallback) {
      throw new ShareItError('INVALID_PARAM', `${network.label} requires an instance`);
    }
    return network.url.replace('{instance}', fallback);
  }

  const value = instance.trim();
  if (!value) {
    throw new ShareItError('INVALID_PARAM', `${network.label} instance cannot be empty`);
  }

  let parsed: URL;
  try {
    parsed = new URL(value.includes('://') ? value : `https://${value}`);
  } catch {
    throw new ShareItError('INVALID_PARAM', `Invalid ${network.label} instance: "${instance}"`);
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new ShareItError('INVALID_PARAM', `Invalid ${network.label} instance protocol`);
  }
  if (parsed.pathname !== '/' || parsed.search || parsed.hash) {
    throw new ShareItError(
      'INVALID_PARAM',
      `${network.label} instance must be a host name without a path`,
    );
  }

  return network.url.replace('{instance}', parsed.host);
}

function buildQuery(network: NetworkDefinition, params: ShareParams): string {
  const parts: string[] = [];

  for (const [key, source] of network.query) {
    const value = typeof source === 'function' ? source(params) : params[source];
    if (value === undefined || value === '') continue;
    parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(value)}`);
  }

  if (parts.length === 0) {
    throw new ShareItError(
      'MISSING_PARAM',
      `No shareable parameters were provided for ${network.label}`,
    );
  }

  // encodeURIComponent emits %20 for spaces, which works in query strings and
  // in custom schemes such as mailto. URLSearchParams would emit "+".
  return parts.join('&');
}

/**
 * Build a share URL without touching the DOM.
 *
 * @example
 * createShareUrl('bluesky', { url: location.href, title: document.title });
 */
export function createShareUrl(network: ShareNetworkName, params: ShareParams = {}): string {
  const definition = resolveNetwork(network);
  if (!definition) {
    throw new ShareItError('UNKNOWN_NETWORK', `Unknown share network: "${network}"`);
  }

  for (const required of definition.requires ?? []) {
    const value = params[required];
    if (value === undefined || value === '') throw missingParam(definition, required);
  }
  assertValidShareUrl(params.url);

  const base = resolveInstance(definition, params.instance);
  const query = buildQuery(definition, params);
  return `${base}${base.includes('?') ? '&' : '?'}${query}`;
}
