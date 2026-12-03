import { ShareItError } from './errors.ts';
import { createShareUrl } from './url.ts';
import type {
  NativeShareNavigator,
  ShareNetworkName,
  ShareParams,
  ShareWindowOptions,
  WindowSpecs,
} from './types.ts';

/** Default popup dimensions. */
export const DEFAULT_WINDOW_SPECS: WindowSpecs = Object.freeze({
  width: 550,
  height: 350,
});

/**
 * Turn window options into the feature string expected by `window.open`.
 * `newTab` deliberately disables features so the browser uses a normal tab.
 */
export function resolveWindowFeatures(options: ShareWindowOptions = {}): string {
  if (options.newTab) return '';

  return Object.entries({ ...DEFAULT_WINDOW_SPECS, ...options.specs })
    .map(([key, value]) => `${key}=${typeof value === 'boolean' ? (value ? 'yes' : 'no') : value}`)
    .join(',');
}

/** Opens an already-built share URL in the current window. */
export function openShareUrl(
  url: string,
  options: ShareWindowOptions = {},
  features?: string,
): Window | null {
  if (typeof window === 'undefined') {
    throw new ShareItError('WINDOW_UNAVAILABLE', 'Window unavailable');
  }
  return window.open(
    url,
    options.target ?? '_blank',
    features ?? resolveWindowFeatures(options),
  );
}

/** @internal Opens a share URL in a specific window, if one is available. */
export function openShareUrlIn(
  view: Window | null | undefined,
  url: string,
  options: ShareWindowOptions = {},
  features?: string,
): Window | null {
  return view
    ? view.open(
        url,
        options.target ?? '_blank',
        features ?? resolveWindowFeatures(options),
      )
    : openShareUrl(url, options, features);
}

/**
 * Builds and opens a share URL in one call.
 *
 * @returns The popup returned by `window.open`, or `null` if it was blocked.
 */
export function share(
  network: ShareNetworkName,
  params: ShareParams,
  options: ShareWindowOptions = {},
): Window | null {
  return openShareUrl(createShareUrl(network, params), options);
}

/** Whether the browser exposes the Web Share API. */
export function canShareNatively(
  navigatorLike: NativeShareNavigator | undefined = globalThis.navigator,
): boolean {
  return typeof navigatorLike?.share === 'function';
}

/**
 * Opens the operating system share sheet when available.
 *
 * Returns `false` when native sharing is unavailable, unsupported for the
 * payload, or cancelled by the user. Other errors are rethrown.
 */
export async function shareNatively(
  data: ShareData,
  navigatorLike: NativeShareNavigator | undefined = globalThis.navigator,
): Promise<boolean> {
  if (!navigatorLike || typeof navigatorLike.share !== 'function') return false;
  if (navigatorLike.canShare && !navigatorLike.canShare(data)) return false;

  try {
    await navigatorLike.share(data);
    return true;
  } catch (error) {
    if ((error as Error)?.name === 'AbortError') return false;
    throw error;
  }
}
