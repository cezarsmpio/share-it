import assert from 'node:assert/strict';
import { Window } from 'happy-dom';
import { beforeEach, describe, test } from 'node:test';
import { DEFAULT_WINDOW_SPECS, resolveWindowFeatures, share, ShareItError } from '../src/index.ts';
import { openShareUrlIn } from '../src/window.ts';

const window = new Window({ url: 'https://example.com/page' });

beforeEach(() => {
  Object.defineProperty(globalThis, 'window', {
    value: window,
    configurable: true,
    writable: true,
  });
});

describe('window features', () => {
  test('defaults to a 550 by 350 popup', () => {
    assert.deepEqual(DEFAULT_WINDOW_SPECS, { width: 550, height: 350 });
    assert.equal(resolveWindowFeatures(), 'width=550,height=350');
  });

  test('merges custom specs with defaults', () => {
    assert.equal(
      resolveWindowFeatures({ specs: { width: 720, left: 20 } }),
      'width=720,height=350,left=20',
    );
  });

  test('converts boolean features to yes and no', () => {
    assert.equal(
      resolveWindowFeatures({ specs: { resizable: false, menubar: true } }),
      'width=550,height=350,resizable=no,menubar=yes',
    );
  });

  test('newTab disables popup features', () => {
    assert.equal(resolveWindowFeatures({ newTab: true, specs: { width: 720 } }), '');
  });
});

describe('openShareUrlIn()', () => {
  test('opens in an explicit view', () => {
    const calls: unknown[][] = [];
    const view = {
      open: (...args: unknown[]) => {
        calls.push(args);
        return null;
      },
    } as unknown as Parameters<typeof openShareUrlIn>[0];

    const result = openShareUrlIn(view, 'https://example.com', { target: '_self' }, 'width=1');

    assert.equal(result, null);
    assert.deepEqual(calls, [['https://example.com', '_self', 'width=1']]);
  });

  test('falls back to the global window', () => {
    const calls: unknown[][] = [];
    window.open = ((...args: unknown[]) => {
      calls.push(args);
      return null;
    }) as unknown as typeof window.open;

    openShareUrlIn(undefined, 'https://example.com', { target: '_self' }, 'width=2');

    assert.deepEqual(calls, [['https://example.com', '_self', 'width=2']]);
  });
});

describe('share()', () => {
  test('opens the generated URL with configured window options', () => {
    const calls: unknown[][] = [];
    const marker = { id: 'window' };
    window.open = ((...args: unknown[]) => {
      calls.push(args);
      return marker;
    }) as unknown as typeof window.open;

    const result = share(
      'facebook',
      { url: 'https://example.com/post' },
      {
        target: '_self',
        specs: { width: 720 },
      },
    );

    assert.equal(result, marker);
    assert.deepEqual(calls, [
      [
        'https://www.facebook.com/sharer/sharer.php?u=https%3A%2F%2Fexample.com%2Fpost',
        '_self',
        'width=720,height=350',
      ],
    ]);
  });

  test('throws when no window is available', () => {
    Reflect.deleteProperty(globalThis, 'window');
    assert.throws(
      () => share('facebook', { url: 'https://example.com/post' }),
      (error: unknown) => error instanceof ShareItError && error.code === 'WINDOW_UNAVAILABLE',
    );
  });
});
