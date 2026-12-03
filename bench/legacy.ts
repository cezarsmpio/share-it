const legacyNetworks: Record<string, { url: string; strings: string[] }> = {
  facebook: {
    url: 'http://www.facebook.com/sharer.php?s=100&u={url}',
    strings: ['url'],
  },
  x: {
    url: 'https://twitter.com/share?url={url}&text={title}&via={via}&hashtags={hashtags}',
    strings: ['title', 'url', 'via', 'hashtags'],
  },
  pinterest: {
    url: 'https://pinterest.com/pin/create/bookmarklet/?media={img}&url={url}&is_video={is-video}&description={title}',
    strings: ['img', 'url', 'is-video', 'title'],
  },
  linkedin: {
    url: 'https://www.linkedin.com/shareArticle?mini=true&url={url}&title={title}&summary={summary}&source={source}',
    strings: ['url', 'title', 'summary', 'source'],
  },
  whatsapp: {
    url: 'whatsapp://send?text={text}',
    strings: ['text'],
  },
};

function supplant(template: string, values: Record<string, string>): string {
  return template.replace(/{([^{}]*)}/g, (match, key: string) => {
    const value = values[key];
    return typeof value === 'string' ? value : match;
  });
}

export interface LegacyParams {
  url?: string;
  title?: string;
  text?: string;
  image?: string;
  via?: string;
  hashtags?: string;
  summary?: string;
  source?: string;
}

function legacyValue(key: string, params: LegacyParams): string | undefined {
  if (key === 'img') return params.image;
  if (key === 'text') return params.text ?? params.title;
  return params[key as keyof LegacyParams];
}

export function legacyBuildShareUrl(network: string, params: LegacyParams): string {
  const definition = legacyNetworks[network];
  if (!definition) throw new Error(`Unknown legacy network: ${network}`);

  const values: Record<string, string> = {};

  for (const key of definition.strings) {
    const value = legacyValue(key, params);
    if (typeof value === 'string') values[key] = value;
  }

  return encodeURI(supplant(definition.url, values));
}
