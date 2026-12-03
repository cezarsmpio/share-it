export { ShareIt as default, ShareIt } from './dom.ts';
export {
  findShareElement,
  getDocument,
  getShareNetwork,
  getShareParams,
  getShareUrl,
  readShareParams,
} from './dom.ts';
export { ShareItError, type ShareItErrorCode } from './errors.ts';
export { createShareUrl } from './url.ts';
export {
  getNetworkAliases,
  isShareNetwork,
  NETWORK_ALIASES,
  networks,
  networkNames,
  resolveNetwork,
} from './networks.ts';
export {
  canShareNatively,
  DEFAULT_WINDOW_SPECS,
  openShareUrl,
  resolveWindowFeatures,
  share,
  shareNatively,
} from './window.ts';
export type {
  NativeShareNavigator,
  NetworkAlias,
  NetworkDefinition,
  NetworkName,
  ParsedShareParams,
  QueryEntry,
  QuerySource,
  ResolvedShareItOptions,
  ShareItOptions,
  ShareNetworkName,
  ShareParamName,
  ShareParams,
  ShareRoot,
  ShareWindowOptions,
  StringShareParamName,
  WindowSpecValue,
  WindowSpecs,
} from './types.ts';
