import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { canShareNatively, shareNatively } from '../src/index.ts';

interface FakeNavigator {
  share: (data: ShareData) => Promise<void>;
  canShare?: (data?: ShareData) => boolean;
}

describe('native Web Share API', () => {
  test('reports availability', () => {
    assert.equal(canShareNatively(undefined), false);
    assert.equal(canShareNatively({} as unknown as FakeNavigator), false);
    assert.equal(canShareNatively({ share: () => Promise.resolve() }), true);
  });

  test('shares when available', async () => {
    const calls: ShareData[] = [];
    const navigator: FakeNavigator = {
      share: (data) => {
        calls.push(data);
        return Promise.resolve();
      },
    };

    assert.equal(await shareNatively({ title: 'Hi', url: 'https://example.com' }, navigator), true);
    assert.deepEqual(calls, [{ title: 'Hi', url: 'https://example.com' }]);
  });

  test('returns false when the platform cannot share the payload', async () => {
    let called = false;
    const navigator: FakeNavigator = {
      share: () => {
        called = true;
        return Promise.resolve();
      },
      canShare: () => false,
    };

    assert.equal(await shareNatively({ url: 'https://example.com' }, navigator), false);
    assert.equal(called, false);
  });

  test('returns false when the user cancels', async () => {
    const navigator: FakeNavigator = {
      share: () => {
        const error = new Error('cancelled');
        error.name = 'AbortError';
        return Promise.reject(error);
      },
    };

    assert.equal(await shareNatively({ url: 'https://example.com' }, navigator), false);
  });

  test('rethrows unexpected sharing errors', async () => {
    const navigator: FakeNavigator = {
      share: () => Promise.reject(new Error('boom')),
    };

    await assert.rejects(() => shareNatively({ url: 'https://example.com' }, navigator), /boom/);
  });

  test('returns false when there is no navigator', async () => {
    assert.equal(await shareNatively({ url: 'https://example.com' }, undefined), false);
  });
});
