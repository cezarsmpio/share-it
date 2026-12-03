/** Machine-readable reasons a share operation can fail. */
export type ShareItErrorCode =
  | 'UNKNOWN_NETWORK'
  | 'MISSING_PARAM'
  | 'INVALID_PARAM'
  | 'NO_SHARE_ATTRIBUTE'
  | 'WINDOW_UNAVAILABLE'
  | 'DOM_UNAVAILABLE';

/**
 * Error thrown by share.it with a stable `code` for programmatic handling.
 */
export class ShareItError extends Error {
  readonly code: ShareItErrorCode;

  constructor(code: ShareItErrorCode, message: string) {
    super(message);
    this.name = 'ShareItError';
    this.code = code;
  }
}
