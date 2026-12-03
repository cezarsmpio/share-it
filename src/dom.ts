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
  DEFAULT_WINDOW_SPECS,
  openShareUrlIn,
  resolveWindowFeatures,
} from './window.ts';

/** Returns the current document or throws a clear SSR error. */
export function getDocument(): Document {
  if (typeof document === 'undefined') {
    throw new ShareItError(
      'DOM_UNAVAILABLE',
      'ShareIt.init() requires a DOM. Call createShareUrl() during server rendering instead.',
    );
  }
  return document;
}

/** Finds the first supported network referenced by the element's attributes. */
export function getShareNetwork(element: Element): NetworkName | null {
  const attributes = element.attributes;

  for (let index = 0; index < attributes.length; index += 1) {
    const attribute = attributes.item(index);
    if (!attribute) continue;

    const info = getShareAttribute(attribute.name);
    if (info?.identifies) return info.network;
  }

  return null;
}

interface CollectedShare {
  network: NetworkName | null;
  params: Record<string, string>;
}

/**
 * Reads supported share attributes in one pass. When `network` is supplied,
 * attributes for other networks are ignored, which lets callers that already
 * know the network skip detection.
 */
function collectShareAttributes(element: Element, network?: NetworkName): CollectedShare {
  const attributes = element.attributes;
  const params: Record<string, string> = {};
  let detected = network ?? null;
  let pendingInstance: string | undefined;

  for (let index = 0; index < attributes.length; index += 1) {
    const attribute = attributes.item(index);
    if (!attribute) continue;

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

/** Reads all `data-share-<network>-*` attributes for a network. */
export function readShareParams(element: Element, network: NetworkName): ShareParams {
  return collectShareAttributes(element, network).params as ShareParams;
}

/** Reads the network and parameters from an element in one pass. */
export function getShareParams(element: Element): ParsedShareParams {
  const collected = collectShareAttributes(element);
  if (!collected.network) {
    throw new ShareItError(
      'NO_SHARE_ATTRIBUTE',
      'Element has no data-share-<network>-<param> attribute',
    );
  }
  return { network: collected.network, params: collected.params as ShareParams };
}

/** Builds a share URL from an element's data attributes. */
export function getShareUrl(element: Element): string {
  const { network, params } = getShareParams(element);
  return createShareUrl(network, params);
}

function isElement(target: EventTarget | null): target is Element {
  return target !== null && (target as Node).nodeType === 1;
}

/** Finds the nearest share element between a click target and the root. */
export function findShareElement(
  target: EventTarget | null,
  root: ShareRoot,
): Element | null {
  let element = isElement(target) ? target : null;

  while (element) {
    if (getShareNetwork(element)) return element;
    if (element === root) break;
    element = element.parentElement;
  }

  return null;
}

/**
 * Binds delegated click handling for every `data-share-*` element under a root.
 *
 * The constructor is DOM-free, so the class can be imported and instantiated
 * during server rendering. Call {@link init} in the browser.
 */
export class ShareIt {
  readonly options: ResolvedShareItOptions;

  private root: ShareRoot | undefined;
  private readonly listener: (event: Event) => void;
  private features: string | undefined;

  constructor(options: ShareItOptions = {}) {
    this.options = {
      specs: { ...DEFAULT_WINDOW_SPECS, ...options.specs },
      target: options.target ?? '_blank',
      newTab: options.newTab ?? false,
      root: options.root,
    };
    this.listener = (event) => this.handleClick(event);
  }

  /**
   * Starts listening for share clicks.
   *
   * @param root Element or document to delegate from. Defaults to
   * {@link ShareItOptions.root}, then `document`.
   */
  init(root?: ShareRoot): this {
    this.destroy();
    const target = root ?? this.options.root ?? getDocument();
    target.addEventListener('click', this.listener);
    this.root = target;
    return this;
  }

  /** Removes the delegated listener. Safe to call more than once. */
  destroy(): this {
    if (this.root) {
      this.root.removeEventListener('click', this.listener);
      this.root = undefined;
    }
    return this;
  }

  /** Returns the popup feature string used by this instance. */
  getSpecs(): string {
    return (this.features ??= resolveWindowFeatures(this.options));
  }

  /** Backwards-compatible name for {@link getShareUrl}. */
  getMediaUrl(element: Element): string {
    return getShareUrl(element);
  }

  private handleClick(event: Event): void {
    if (!this.root) return;

    const element = findShareElement(event.target, this.root);
    if (!element) return;

    event.preventDefault();
    openShareUrlIn(
      element.ownerDocument.defaultView,
      getShareUrl(element),
      this.options,
      this.getSpecs(),
    );
  }
}
