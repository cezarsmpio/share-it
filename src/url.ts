import { ShareItError } from './errors.ts';
import { resolveNetwork } from './networks.ts';
import type {
  NetworkDefinition,
  ShareNetworkName,
  ShareParams,
} from './types.ts';

/**
 * Mastodon instances are supplied by users, so only a host is accepted. This
 * keeps the generated URL on the expected host and prevents path injection.
 */
function invalidInstance(network: NetworkDefinition): never {
  throw new ShareItError('INVALID_PARAM', `Invalid ${network.label} instance`);
}

function resolveInstance(network: NetworkDefinition, instance: string | undefined): string {
  const fallback = network.defaultInstance;
  if (!fallback) return network.url;
  if (instance === undefined) return network.url.replace('{instance}', fallback);

  const value = instance.trim();
  if (!value) {
    invalidInstance(network);
  }

  let parsed: URL;
  try {
    parsed = new URL(value.includes('://') ? value : `https://${value}`);
  } catch {
    invalidInstance(network);
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    invalidInstance(network);
  }
  if (parsed.pathname !== '/' || parsed.search || parsed.hash) {
    invalidInstance(network);
  }

  return network.url.replace('{instance}', parsed.host);
}

function buildQuery(network: NetworkDefinition, params: ShareParams): string {
  let query = '';

  for (const [key, source] of network.query) {
    const value = typeof source === 'function' ? source(params) : params[source];
    if (value === undefined || value === '') continue;
    query += `${query ? '&' : ''}${key}=${encodeURIComponent(value)}`;
  }

  if (!query) {
    throw new ShareItError('MISSING_PARAM', `No parameters for ${network.label}`);
  }

  // encodeURIComponent emits %20 for spaces, which works in query strings and
  // in custom schemes such as mailto. URLSearchParams would emit "+".
  return query;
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
    throw new ShareItError('UNKNOWN_NETWORK', `Unknown network "${network}"`);
  }

  if (definition.requires) {
    for (const required of definition.requires) {
      const value = params[required];
      if (value === undefined || value === '') {
        throw new ShareItError(
          'MISSING_PARAM',
          `Missing "${required}" for ${definition.label}`,
        );
      }
    }
  }

  const base = resolveInstance(definition, params.instance);
  return `${base}?${buildQuery(definition, params)}`;
}
