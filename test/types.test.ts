import assert from 'node:assert/strict';
import { test } from 'node:test';
import ShareIt, {
  createShareUrl,
  getShareParams,
  share,
  type NetworkName,
  type ShareItOptions,
  type ShareParams,
} from '../src/index.ts';

function typeChecks(element: Element): void {
  const network: NetworkName = 'x';
  const params: ShareParams = {
    url: 'https://example.com',
    title: 'Hello',
    hashtags: ['js', 'typescript'],
  };
  const options: ShareItOptions = {
    specs: { width: 720, resizable: false },
    target: '_blank',
    newTab: false,
  };
  const parsed = getShareParams(element);
  const parsedNetwork: NetworkName = parsed.network;
  const parsedParams: ShareParams = parsed.params;

  void network;
  void params;
  void options;
  void parsedNetwork;
  void parsedParams;

  // @ts-expect-error unknown networks are rejected by the type system
  createShareUrl('myspace', params);

  // @ts-expect-error hashtags must be a string or an array of strings
  createShareUrl('x', { hashtags: 123 });

  // @ts-expect-error target must be a string
  const badOptions: ShareItOptions = { target: 1 };
  void badOptions;

  // @ts-expect-error unknown networks are rejected when sharing
  share('myspace', params);
}

test('the public types stay closed and useful', () => {
  assert.equal(typeof typeChecks, 'function');
  assert.equal(typeof ShareIt, 'function');
  assert.throws(() => createShareUrl('myspace' as NetworkName, { url: 'https://example.com' }));
});
