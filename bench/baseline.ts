/**
 * Frozen copy of the first v2 implementation. It exists so later benchmarks
 * can compare the optimized library against the real starting point.
 */
interface BaselineParams {
  url?: string;
  title?: string;
  text?: string;
  image?: string;
  via?: string;
  hashtags?: string | readonly string[];
  subject?: string;
  body?: string;
  instance?: string;
}

type Source =
  | Exclude<keyof BaselineParams, 'hashtags'>
  | ((params: BaselineParams) => string | undefined);

interface BaselineDefinition {
  url: string;
  query: ReadonlyArray<readonly [string, Source]>;
  requires?: string[];
  defaultInstance?: string;
}

function textWithUrl(params: BaselineParams): string | undefined {
  if (params.text) return params.text;
  const title = params.title?.trim();
  const url = params.url;
  if (title && url) return `${title} ${url}`;
  return title || url;
}

function textOnly(params: BaselineParams): string | undefined {
  return params.text || params.title?.trim();
}

function formatHashtags(params: BaselineParams): string | undefined {
  const value = params.hashtags;
  if (value === undefined) return undefined;

  const tags = (typeof value === 'string' ? value.split(',') : value)
    .map((tag) => tag.trim().replace(/^#+/, ''))
    .filter((tag) => tag.length > 0);

  return tags.length > 0 ? tags.join(',') : undefined;
}

const baselineNetworks: Record<string, BaselineDefinition> = {
  facebook: {
    url: 'https://www.facebook.com/sharer/sharer.php',
    query: [['u', 'url']],
    requires: ['url'],
  },
  x: {
    url: 'https://x.com/intent/post',
    query: [
      ['url', 'url'],
      ['text', textOnly],
      ['via', 'via'],
      ['hashtags', formatHashtags],
    ],
  },
  linkedin: {
    url: 'https://www.linkedin.com/sharing/share-offsite/',
    query: [['url', 'url']],
    requires: ['url'],
  },
  pinterest: {
    url: 'https://www.pinterest.com/pin/create/button/',
    query: [
      ['url', 'url'],
      ['media', 'image'],
      ['description', textOnly],
    ],
    requires: ['url'],
  },
  whatsapp: {
    url: 'https://wa.me/',
    query: [['text', textWithUrl]],
  },
  mastodon: {
    url: 'https://{instance}/share',
    query: [['text', textWithUrl]],
    defaultInstance: 'mastodon.social',
  },
  email: {
    url: 'mailto:',
    query: [
      ['subject', (params) => params.subject || params.title],
      ['body', (params) => params.body || textWithUrl(params)],
    ],
  },
};

function resolveInstance(
  definition: BaselineDefinition,
  instance: string | undefined,
): string {
  if (!definition.url.includes('{instance}')) return definition.url;

  const value = instance?.trim();
  if (!value) return definition.url.replace('{instance}', definition.defaultInstance ?? '');

  const parsed = new URL(value.includes('://') ? value : `https://${value}`);
  return definition.url.replace('{instance}', parsed.host);
}

export function baselineCreateShareUrl(
  network: string,
  params: BaselineParams = {},
): string {
  const definition = baselineNetworks[network];
  if (!definition) throw new Error(`Unknown baseline network: ${network}`);

  for (const required of definition.requires ?? []) {
    const value = params[required as keyof BaselineParams];
    if (value === undefined || value === '') throw new Error(`Missing ${required}`);
  }

  const search = new URLSearchParams();
  let entries = 0;

  for (const [key, source] of definition.query) {
    const value = typeof source === 'function' ? source(params) : params[source];
    if (value === undefined || value === '') continue;
    search.append(key, value);
    entries += 1;
  }

  if (entries === 0) throw new Error(`No shareable parameters for ${network}`);

  const base = resolveInstance(definition, params.instance);
  return `${base}${base.includes('?') ? '&' : '?'}${search.toString().replace(/\+/g, '%20')}`;
}
