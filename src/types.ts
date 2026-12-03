/** Long-form network names supported by the library. */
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

/** Names kept as aliases for backwards compatibility. */
export type NetworkAlias = 'twitter';

/** Every name accepted by {@link createShareUrl} and friends. */
export type ShareNetworkName = NetworkName | NetworkAlias;

/** Parameters understood by one or more networks. */
export interface ShareParams {
  /** Absolute URL of the page being shared. */
  url?: string;
  /** Page title, used as the text when a network has no explicit text. */
  title?: string;
  /** Explicit sharing text. Takes precedence over the title. */
  text?: string;
  /** Absolute URL of the image to share. */
  image?: string;
  /** X/Twitter handle, without the leading `@`. */
  via?: string;
  /** Comma-separated string or list of hashtags. A leading `#` is optional. */
  hashtags?: string | readonly string[];
  /** Email subject. Falls back to the title. */
  subject?: string;
  /** Email body. Falls back to the text, title and URL. */
  body?: string;
  /** Mastodon instance host, for example `fosstodon.org`. */
  instance?: string;
}

/** Every parameter name understood by the library. */
export type ShareParamName = keyof ShareParams;

/** Parameter names that always hold a single string. */
export type StringShareParamName = Exclude<ShareParamName, 'hashtags'>;

/** A query value source: a parameter name or a small derivation function. */
export type QuerySource =
  | StringShareParamName
  | ((params: ShareParams) => string | undefined);

/** One query-string entry, preserving declaration order. */
export type QueryEntry = readonly [key: string, source: QuerySource];

/** Declarative description of a sharing network. */
export interface NetworkDefinition {
  readonly name: NetworkName;
  readonly label: string;
  /** Base URL. Mastodon uses the only supported template: `{instance}`. */
  readonly url: string;
  /** Attributes accepted as `data-share-<network>-<param>`. */
  readonly params: readonly (keyof ShareParams)[];
  /** Query-string entries appended to {@link url}. */
  readonly query: readonly QueryEntry[];
  /** Parameters without which the share URL is meaningless. */
  readonly requires?: readonly StringShareParamName[];
  /** Instance used when none is supplied. */
  readonly defaultInstance?: string;
}

/** Values accepted by `window.open`'s features argument. */
export type WindowSpecValue = string | number | boolean;

/** Popup features, for example `{ width: 720, height: 360 }`. */
export type WindowSpecs = Readonly<Record<string, WindowSpecValue>>;

/** Options shared by {@link share} and the {@link ShareIt} class. */
export interface ShareWindowOptions {
  /** Popup size and features. Merged with the defaults. */
  specs?: WindowSpecs;
  /** `window.open` target. Defaults to `_blank`. */
  target?: string;
  /** Open in a regular tab instead of a sized popup. */
  newTab?: boolean;
}

/** Element that can receive delegated click events. */
export type ShareRoot = Document | Element;

/** Options accepted by the {@link ShareIt} class. */
export interface ShareItOptions extends ShareWindowOptions {
  /** Root used by {@link ShareIt.init} when no root is passed explicitly. */
  root?: ShareRoot;
}

/** Fully resolved options stored by the {@link ShareIt} instance. */
export interface ResolvedShareItOptions extends ShareWindowOptions {
  specs: WindowSpecs;
  target: string;
  newTab: boolean;
  root?: ShareRoot;
}

/** Result of reading share attributes from an element. */
export interface ParsedShareParams {
  network: NetworkName;
  params: ShareParams;
}

/** Minimal Navigator surface used by the native sharing helpers. */
export type NativeShareNavigator = Pick<Navigator, 'share'> &
  Partial<Pick<Navigator, 'canShare'>>;
