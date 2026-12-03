import type {
  NetworkDefinition,
  NetworkName,
  ShareNetworkName,
  ShareParamName,
  ShareParams,
} from './types.ts';

function composeText(params: ShareParams, includeUrl: boolean): string | undefined {
  if (params.text) return params.text;

  const title = params.title;
  const url = includeUrl ? params.url : undefined;

  if (title && url) return `${title} ${url}`;
  return title || url || undefined;
}

function formatHashtags(value: string | readonly string[] | undefined): string | undefined {
  if (value === undefined) return undefined;

  const tags = typeof value === 'string' ? value.split(',') : value;
  const formatted: string[] = [];

  for (const tag of tags) {
    const clean = tag.trim().replace(/^#+/, '');
    if (clean) formatted.push(clean);
  }

  return formatted.length > 0 ? formatted.join(',') : undefined;
}

/**
 * Declarative registry of supported networks.
 *
 * Order matters only when an element carries attributes for more than one
 * network: the first attribute in the element's attribute list wins.
 */
export const networks = Object.freeze({
  facebook: {
    name: 'facebook',
    label: 'Facebook',
    url: 'https://www.facebook.com/sharer/sharer.php',
    params: ['url'],
    query: [['u', 'url']],
    requires: ['url'],
  },
  x: {
    name: 'x',
    label: 'X',
    url: 'https://x.com/intent/post',
    params: ['url', 'title', 'text', 'via', 'hashtags'],
    query: [
      ['url', 'url'],
      ['text', (params: ShareParams) => params.text || params.title],
      ['via', 'via'],
      ['hashtags', (params: ShareParams) => formatHashtags(params.hashtags)],
    ],
  },
  linkedin: {
    name: 'linkedin',
    label: 'LinkedIn',
    url: 'https://www.linkedin.com/sharing/share-offsite/',
    params: ['url'],
    query: [['url', 'url']],
    requires: ['url'],
  },
  reddit: {
    name: 'reddit',
    label: 'Reddit',
    url: 'https://www.reddit.com/submit',
    params: ['url', 'title', 'text'],
    query: [
      ['url', 'url'],
      ['title', (params: ShareParams) => params.title || params.text],
    ],
    requires: ['url'],
  },
  pinterest: {
    name: 'pinterest',
    label: 'Pinterest',
    url: 'https://www.pinterest.com/pin/create/button/',
    params: ['url', 'title', 'text', 'image'],
    query: [
      ['url', 'url'],
      ['media', 'image'],
      ['description', (params: ShareParams) => params.title || params.text],
    ],
    requires: ['url'],
  },
  whatsapp: {
    name: 'whatsapp',
    label: 'WhatsApp',
    url: 'https://wa.me/',
    params: ['url', 'title', 'text'],
    query: [['text', (params: ShareParams) => composeText(params, true)]],
  },
  telegram: {
    name: 'telegram',
    label: 'Telegram',
    url: 'https://t.me/share/url',
    params: ['url', 'title', 'text'],
    query: [
      ['url', 'url'],
      ['text', (params: ShareParams) => params.text || params.title],
    ],
  },
  bluesky: {
    name: 'bluesky',
    label: 'Bluesky',
    url: 'https://bsky.app/intent/compose',
    params: ['url', 'title', 'text'],
    query: [['text', (params: ShareParams) => composeText(params, true)]],
  },
  threads: {
    name: 'threads',
    label: 'Threads',
    url: 'https://www.threads.net/intent/post',
    params: ['url', 'title', 'text'],
    query: [['text', (params: ShareParams) => composeText(params, true)]],
  },
  mastodon: {
    name: 'mastodon',
    label: 'Mastodon',
    url: 'https://{instance}/share',
    params: ['instance', 'url', 'title', 'text'],
    query: [['text', (params: ShareParams) => composeText(params, true)]],
    defaultInstance: 'mastodon.social',
  },
  email: {
    name: 'email',
    label: 'Email',
    url: 'mailto:',
    params: ['url', 'title', 'text', 'subject', 'body'],
    query: [
      ['subject', (params: ShareParams) => params.subject || params.title],
      ['body', (params: ShareParams) => params.body || composeText(params, true)],
    ],
  },
  hackernews: {
    name: 'hackernews',
    label: 'Hacker News',
    url: 'https://news.ycombinator.com/submitlink',
    params: ['url', 'title', 'text'],
    query: [
      ['u', 'url'],
      ['t', (params: ShareParams) => params.title || params.text],
    ],
    requires: ['url'],
  },
} as const satisfies Record<NetworkName, NetworkDefinition>);

/** Canonical network names in registry order. */
export const networkNames: readonly NetworkName[] = Object.freeze(
  Object.keys(networks) as NetworkName[],
);

/** Networks renamed by a platform; old attribute names keep working. */
export const NETWORK_ALIASES = {
  twitter: 'x',
} as const satisfies Readonly<Record<string, NetworkName>>;

const aliasesByNetwork = new Map<NetworkName, readonly string[]>();
for (const [alias, network] of Object.entries(NETWORK_ALIASES)) {
  const aliases = aliasesByNetwork.get(network) ?? [];
  aliasesByNetwork.set(network, [...aliases, alias]);
}

const EMPTY_ALIASES: readonly string[] = Object.freeze([]);

/** Returns the aliases registered for a canonical network. */
export function getNetworkAliases(network: NetworkName): readonly string[] {
  return aliasesByNetwork.get(network) ?? EMPTY_ALIASES;
}

const networkLookup = new Map<string, NetworkDefinition>();
for (const name of networkNames) networkLookup.set(name, networks[name]);
for (const [alias, name] of Object.entries(NETWORK_ALIASES)) {
  networkLookup.set(alias, networks[name]);
}

/** Resolves a canonical name or alias to its definition. */
export function resolveNetwork(name: string): NetworkDefinition | undefined {
  return networkLookup.get(name.toLowerCase());
}

/** Type guard for canonical names and aliases. */
export function isShareNetwork(name: string): name is ShareNetworkName {
  return resolveNetwork(name) !== undefined;
}

/** Parsed meaning of one supported data attribute. */
export interface ShareAttributeInfo {
  readonly network: NetworkName;
  readonly param: ShareParamName;
  /** False for modifiers such as Mastodon's instance. */
  readonly identifies: boolean;
}

const shareAttributes = new Map<string, ShareAttributeInfo>();
for (const network of networkNames) {
  const definition = networks[network];
  for (const prefix of [network, ...getNetworkAliases(network)]) {
    for (const param of definition.params) {
      shareAttributes.set(`data-share-${prefix}-${param}`, {
        network,
        param,
        identifies: param !== 'instance',
      });
    }
  }
}

/** Looks up a data attribute without allocating. */
export function getShareAttribute(name: string): ShareAttributeInfo | undefined {
  return shareAttributes.get(name) ?? shareAttributes.get(name.toLowerCase());
}
