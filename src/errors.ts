export type ShareItErrorCode =
  | 'UNKNOWN_NETWORK'
  | 'MISSING_PARAM'
  | 'INVALID_PARAM'
  | 'NO_SHARE_ATTRIBUTE'
  | 'WINDOW_UNAVAILABLE'
  | 'DOM_UNAVAILABLE';

export class ShareItError extends Error {
  readonly code: ShareItErrorCode;

  constructor(code: ShareItErrorCode, message: string) {
    super(message);
    this.name = 'ShareItError';
    this.code = code;
  }
}
