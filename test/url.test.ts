import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { createShareUrl, ShareItError, type ShareNetworkName } from '../src/index.ts';

const URL = 'https://example.com/post?a=1&b=2';
const ENCODED_URL = 'https%3A%2F%2Fexample.com%2Fpost%3Fa%3D1%26b%3D2';

describe('createShareUrl', () => {
  test('facebook shares a URL', () => {
    assert.equal(
      createShareUrl('facebook', { url: URL }),
      `https://www.facebook.com/sharer/sharer.php?u=${ENCODED_URL}`,
    );
  });

  test('x shares url, text, via and hashtags', () => {
    assert.equal(
      createShareUrl('x', {
        url: URL,
        title: 'Hello world',
        via: 'cezar',
        hashtags: 'js,typescript',
      }),
      `https://x.com/intent/post?url=${ENCODED_URL}&text=Hello%20world&via=cezar&hashtags=js%2Ctypescript`,
    );
  });

  test('x accepts hashtags as an array and normalises leading #', () => {
    assert.equal(
      createShareUrl('x', { url: URL, hashtags: ['#js', ' typescript '] }),
      `https://x.com/intent/post?url=${ENCODED_URL}&hashtags=js%2Ctypescript`,
    );
  });

  test('x falls back to the title for text', () => {
    assert.equal(
      createShareUrl('x', { url: URL, title: 'Read me' }),
      `https://x.com/intent/post?url=${ENCODED_URL}&text=Read%20me`,
    );
  });

  test('twitter is an alias for x', () => {
    assert.equal(createShareUrl('twitter', { url: URL }), createShareUrl('x', { url: URL }));
  });

  test('network names are case-insensitive', () => {
    assert.equal(
      createShareUrl('FACEBOOK' as ShareNetworkName, { url: URL }),
      createShareUrl('facebook', { url: URL }),
    );
  });

  test('linkedin shares a URL', () => {
    assert.equal(
      createShareUrl('linkedin', { url: URL }),
      `https://www.linkedin.com/sharing/share-offsite/?url=${ENCODED_URL}`,
    );
  });

  test('reddit shares url and title', () => {
    assert.equal(
      createShareUrl('reddit', { url: URL, title: 'Read me' }),
      `https://www.reddit.com/submit?url=${ENCODED_URL}&title=Read%20me`,
    );
  });

  test('pinterest maps image to media and title to description', () => {
    assert.equal(
      createShareUrl('pinterest', {
        url: URL,
        title: 'A pin',
        image: 'https://example.com/image.png',
      }),
      `https://www.pinterest.com/pin/create/button/?url=${ENCODED_URL}&media=https%3A%2F%2Fexample.com%2Fimage.png&description=A%20pin`,
    );
  });

  test('whatsapp composes text from title and URL', () => {
    assert.equal(
      createShareUrl('whatsapp', { url: URL, title: 'Read me' }),
      `https://wa.me/?text=Read%20me%20${ENCODED_URL}`,
    );
  });

  test('whatsapp prefers explicit text', () => {
    assert.equal(
      createShareUrl('whatsapp', { url: URL, text: 'Hi there' }),
      'https://wa.me/?text=Hi%20there',
    );
  });

  test('telegram shares url and text', () => {
    assert.equal(
      createShareUrl('telegram', { url: URL, title: 'Read me' }),
      `https://t.me/share/url?url=${ENCODED_URL}&text=Read%20me`,
    );
  });

  test('bluesky composes text from title and URL', () => {
    assert.equal(
      createShareUrl('bluesky', { url: URL, title: 'Read me' }),
      `https://bsky.app/intent/compose?text=Read%20me%20${ENCODED_URL}`,
    );
  });

  test('threads composes text from title and URL', () => {
    assert.equal(
      createShareUrl('threads', { url: URL, title: 'Read me' }),
      `https://www.threads.net/intent/post?text=Read%20me%20${ENCODED_URL}`,
    );
  });

  test('mastodon uses mastodon.social by default', () => {
    assert.equal(
      createShareUrl('mastodon', { url: URL, title: 'Read me' }),
      `https://mastodon.social/share?text=Read%20me%20${ENCODED_URL}`,
    );
  });

  test('mastodon accepts a custom instance with or without protocol', () => {
    assert.equal(
      createShareUrl('mastodon', { text: 'Hi', instance: 'fosstodon.org' }),
      'https://fosstodon.org/share?text=Hi',
    );
    assert.equal(
      createShareUrl('mastodon', { text: 'Hi', instance: 'https://fosstodon.org/' }),
      'https://fosstodon.org/share?text=Hi',
    );
  });

  test('email builds subject and body', () => {
    assert.equal(
      createShareUrl('email', { url: URL, title: 'Read me' }),
      `mailto:?subject=Read%20me&body=Read%20me%20${ENCODED_URL}`,
    );
  });

  test('email prefers explicit subject and body', () => {
    assert.equal(
      createShareUrl('email', { subject: 'Subject', body: 'Body' }),
      'mailto:?subject=Subject&body=Body',
    );
  });

  test('hackernews shares url and title', () => {
    assert.equal(
      createShareUrl('hackernews', { url: URL, title: 'Read me' }),
      `https://news.ycombinator.com/submitlink?u=${ENCODED_URL}&t=Read%20me`,
    );
  });

  test('encodes reserved characters in values', () => {
    assert.equal(
      createShareUrl('facebook', { url: 'https://example.com/?a=1&b=2#top' }),
      'https://www.facebook.com/sharer/sharer.php?u=https%3A%2F%2Fexample.com%2F%3Fa%3D1%26b%3D2%23top',
    );
    assert.equal(
      createShareUrl('x', { text: 'A & B' }),
      'https://x.com/intent/post?text=A%20%26%20B',
    );
  });

  test('encodes unicode values', () => {
    assert.equal(
      createShareUrl('whatsapp', { text: 'Olá 🚀' }),
      'https://wa.me/?text=Ol%C3%A1%20%F0%9F%9A%80',
    );
  });

  test('throws for an unknown network', () => {
    assert.throws(
      // @ts-expect-error myspace is deliberately unsupported
      () => createShareUrl('myspace', { url: URL }),
      (error: unknown) =>
        error instanceof ShareItError &&
        error.code === 'UNKNOWN_NETWORK' &&
        error.message.includes('myspace'),
    );
  });

  test('throws when a required parameter is missing', () => {
    assert.throws(
      () => createShareUrl('facebook', {}),
      (error: unknown) => error instanceof ShareItError && error.code === 'MISSING_PARAM',
    );
  });

  test('throws when no shareable value is provided', () => {
    assert.throws(
      () => createShareUrl('x', {}),
      (error: unknown) => error instanceof ShareItError && error.code === 'MISSING_PARAM',
    );
  });

  test('rejects a mastodon instance with a path', () => {
    assert.throws(
      () => createShareUrl('mastodon', { text: 'Hi', instance: 'https://evil.example/path' }),
      (error: unknown) => error instanceof ShareItError && error.code === 'INVALID_PARAM',
    );
  });

  test('rejects a mastodon instance that is not a valid URL', () => {
    assert.throws(
      () => createShareUrl('mastodon', { text: 'Hi', instance: 'http://[broken' }),
      (error: unknown) => error instanceof ShareItError && error.code === 'INVALID_PARAM',
    );
  });

  test('rejects a non-http mastodon instance protocol', () => {
    assert.throws(
      () => createShareUrl('mastodon', { text: 'Hi', instance: 'ftp://fosstodon.org' }),
      (error: unknown) => error instanceof ShareItError && error.code === 'INVALID_PARAM',
    );
  });

  test('rejects credentials in a mastodon instance', () => {
    assert.throws(
      () => createShareUrl('mastodon', { text: 'Hi', instance: 'https://user:pass@fosstodon.org' }),
      (error: unknown) => error instanceof ShareItError && error.code === 'INVALID_PARAM',
    );
  });

  test('rejects a malformed mastodon instance', () => {
    assert.throws(
      () => createShareUrl('mastodon', { text: 'Hi', instance: 'http://[invalid' }),
      (error: unknown) => error instanceof ShareItError && error.code === 'INVALID_PARAM',
    );
  });

  test('rejects an unsupported mastodon protocol', () => {
    assert.throws(
      () => createShareUrl('mastodon', { text: 'Hi', instance: 'ftp://example.com' }),
      (error: unknown) => error instanceof ShareItError && error.code === 'INVALID_PARAM',
    );
  });

  test('rejects an empty mastodon instance', () => {
    assert.throws(
      () => createShareUrl('mastodon', { text: 'Hi', instance: '   ' }),
      (error: unknown) => error instanceof ShareItError && error.code === 'INVALID_PARAM',
    );
  });
});
