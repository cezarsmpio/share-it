import { ShareItError } from './errors.ts';
import { getShareAttribute, networks } from './networks.ts';
import type {
  NetworkName,
  ParsedShareParams,
  ResolvedShareItOptions,
  ShareItOptions,
  ShareParamName,
  ShareParams,
  ShareRoot,
} from './types.ts';
import { createShareUrl } from './url.ts';
import {
  DEFAULT_TARGET,
  DEFAULT_WINDOW_SPECS,
  openShareUrlIn,
  resolveWindowFeatures,
} from './window.ts';

export function getDocument(): Document {
  if (typeof document === 'undefined') {
    throw new ShareItError('DOM_UNAVAILABLE', 'DOM unavailable');
  }
  return document;
}

export function getShareNetwork(element: Element): NetworkName | null {
  for (const attribute of element.attributes) {
    const info = getShareAttribute(attribute.name);
    if (info?.identifies) return info.network;
  }

  return null;
}

interface CollectedShare {
  network: NetworkName | null;
  params: Record<string, string>;
}

function collectShareAttributes(element: Element, network?: NetworkName): CollectedShare {
  const params: Record<string, string> = {};
  let detected = network ?? null;
  // Mastodon's instance modifier can appear before the identifying attribute.
  let pendingInstance: string | undefined;

  for (const attribute of element.attributes) {
    const info = getShareAttribute(attribute.name);
    if (!info) continue;

    if (detected === null) {
      if (!info.identifies) {
        if (info.param === 'instance') pendingInstance = attribute.value;
        continue;
      }
      detected = info.network;
      if (pendingInstance !== undefined && detected === 'mastodon') {
        params.instance = pendingInstance;
      }
    }

    if (info.network !== detected) continue;
    if (params[info.param] === undefined) params[info.param] = attribute.value;
  }

  return { network: detected, params };
}

export function readShareParams(element: Element, network: NetworkName): ShareParams {
  return collectShareAttributes(element, network).params as ShareParams;
}

export function getShareParams(element: Element): ParsedShareParams {
  const collected = collectShareAttributes(element);
  if (!collected.network) {
    throw new ShareItError('NO_SHARE_ATTRIBUTE', 'No share attributes found');
  }
  return collected as ParsedShareParams;
}

export function getShareUrl(element: Element): string {
  const { network, params } = getShareParams(element);
  return createShareUrl(network, params);
}

export function findShareElement(target: EventTarget | null, root: ShareRoot): Element | null {
  let element = target && (target as Node).nodeType === 1 ? (target as Element) : null;

  while (element) {
    if (getShareNetwork(element)) return element;
    if (element === root) break;
    element = element.parentElement;
  }

  return null;
}

export class ShareIt {
  readonly options: ResolvedShareItOptions;

  private root: ShareRoot | undefined;
  private readonly listener: (event: Event) => void;
  private features: string | undefined;

  constructor(options: ShareItOptions = {}) {
    this.options = {
      specs: { ...DEFAULT_WINDOW_SPECS, ...options.specs },
      target: options.target ?? DEFAULT_TARGET,
      newTab: options.newTab ?? false,
      root: options.root,
    };
    this.listener = this.handleClick.bind(this);
  }

  init(root?: ShareRoot): this {
    if (this.root) this.destroy();
    const target = root ?? this.options.root ?? getDocument();
    target.addEventListener('click', this.listener);
    this.root = target;
    return this;
  }

  destroy(): this {
    if (this.root) {
      this.root.removeEventListener('click', this.listener);
      this.root = undefined;
    }
    return this;
  }

  getSpecs(): string {
    if (this.features !== undefined) return this.features;

    this.features = resolveWindowFeatures(this.options);
    return this.features;
  }

  getMediaUrl(element: Element): string {
    return getShareUrl(element);
  }

  private handleClick(event: Event): void {
    if (!this.root) return;

    const element = findShareElement(event.target, this.root);
    if (!element) return;

    event.preventDefault();

    const url = getShareUrl(element);
    const view = element.ownerDocument.defaultView;

    openShareUrlIn(view, url, this.options, this.getSpecs());
  }
}
