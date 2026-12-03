import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import ShareIt, { createShareUrl, ShareItError } from '../src/index.ts';

describe('server-side rendering safety', () => {
  test('importing and constructing the library does not touch the DOM', () => {
    assert.equal(typeof globalThis.document, 'undefined');
    const share = new ShareIt({ specs: { width: 600 } });
    assert.equal(share.getSpecs(), 'width=600,height=350');
    assert.doesNotThrow(() => share.destroy());
  });

  test('URL generation works without a DOM', () => {
    assert.equal(
      createShareUrl('facebook', { url: 'https://example.com' }),
      'https://www.facebook.com/sharer/sharer.php?u=https%3A%2F%2Fexample.com',
    );
  });

  test('init explains that a DOM is required', () => {
    assert.throws(
      () => new ShareIt().init(),
      (error: unknown) => error instanceof ShareItError && error.code === 'DOM_UNAVAILABLE',
    );
  });
});
