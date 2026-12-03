export type NetworkName =
  | 'bluesky'
  | 'email'
  | 'facebook'
  | 'hackernews'
  | 'linkedin'
  | 'mastodon'
  | 'pinterest'
  | 'reddit'
  | 'telegram'
  | 'threads'
  | 'whatsapp'
  | 'x';

export type NetworkAlias = 'twitter';

export type ShareNetworkName = NetworkName | NetworkAlias;

export interface ShareParams {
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

export type ShareParamName = keyof ShareParams;

export type StringShareParamName = Exclude<ShareParamName, 'hashtags'>;

export type QuerySource = StringShareParamName | ((params: ShareParams) => string | undefined);

export type QueryEntry = readonly [key: string, source: QuerySource];

export interface NetworkDefinition {
  readonly name: NetworkName;
  readonly label: string;
  readonly url: string;
  readonly params: readonly (keyof ShareParams)[];
  readonly query: readonly QueryEntry[];
  readonly requires?: readonly StringShareParamName[];
  readonly defaultInstance?: string;
}

export type WindowSpecValue = string | number | boolean;

export type WindowSpecs = Readonly<Record<string, WindowSpecValue>>;

export interface ShareWindowOptions {
  specs?: WindowSpecs;
  target?: string;
  newTab?: boolean;
}

export type ShareRoot = Document | Element;

export interface ShareItOptions extends ShareWindowOptions {
  root?: ShareRoot;
}

export interface ResolvedShareItOptions extends ShareWindowOptions {
  specs: WindowSpecs;
  target: string;
  newTab: boolean;
  root?: ShareRoot;
}

export interface ParsedShareParams {
  network: NetworkName;
  params: ShareParams;
}

export type NativeShareNavigator = Pick<Navigator, 'share'> & Partial<Pick<Navigator, 'canShare'>>;
