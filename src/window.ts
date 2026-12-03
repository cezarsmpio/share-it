import { ShareItError } from './errors.ts';
import { createShareUrl } from './url.ts';
import type {
  NativeShareNavigator,
  ShareNetworkName,
  ShareParams,
  ShareWindowOptions,
  WindowSpecs,
} from './types.ts';

export const DEFAULT_TARGET = '_blank';

export const DEFAULT_WINDOW_SPECS: WindowSpecs = Object.freeze({
  width: 550,
  height: 350,
});

export function resolveWindowFeatures(options: ShareWindowOptions = {}): string {
  if (options.newTab) return '';

  return Object.entries({ ...DEFAULT_WINDOW_SPECS, ...options.specs })
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => {
      if (typeof value === 'boolean') return `${key}=${value ? 'yes' : 'no'}`;
      return `${key}=${value}`;
    })
    .join(',');
}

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
    options.target ?? DEFAULT_TARGET,
    features ?? resolveWindowFeatures(options),
  );
}

export function openShareUrlIn(
  view: Window | null | undefined,
  url: string,
  options: ShareWindowOptions = {},
  features?: string,
): Window | null {
  if (view) {
    return view.open(
      url,
      options.target ?? DEFAULT_TARGET,
      features ?? resolveWindowFeatures(options),
    );
  }

  return openShareUrl(url, options, features);
}

export function share(
  network: ShareNetworkName,
  params: ShareParams,
  options: ShareWindowOptions = {},
): Window | null {
  return openShareUrl(createShareUrl(network, params), options);
}

export function canShareNatively(
  navigatorLike: NativeShareNavigator | undefined = globalThis.navigator,
): boolean {
  return typeof navigatorLike?.share === 'function';
}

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
