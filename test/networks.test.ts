import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  getNetworkAliases,
  isShareNetwork,
  NETWORK_ALIASES,
  networks,
  networkNames,
  resolveNetwork,
  type NetworkDefinition,
} from '../src/index.ts';

const REMOVED_NETWORKS = [
  'google',
  'googleplus',
  'digg',
  'su',
  'stumbleupon',
  'delicious',
  'evernote',
  'wp',
  'wordpress',
  'buffer',
  'tumblr',
  'pocket',
];

describe('network registry', () => {
  test('contains the 2026 sharing networks', () => {
    assert.deepEqual([...networkNames].sort(), [
      'bluesky',
      'email',
      'facebook',
      'hackernews',
      'linkedin',
      'mastodon',
      'pinterest',
      'reddit',
      'telegram',
      'threads',
      'whatsapp',
      'x',
    ]);
  });

  test('drops networks that no longer exist or lost share support', () => {
    for (const name of REMOVED_NETWORKS) {
      assert.equal(name in networks, false, `${name} should not be registered`);
    }
  });

  test('every definition is internally consistent', () => {
    for (const [name, value] of Object.entries(networks)) {
      const definition = value as NetworkDefinition;
      assert.equal(definition.name, name);
      assert.ok(definition.label.length > 0);
      assert.match(definition.url, /^(https?:\/\/|mailto:)/);
      assert.ok(definition.params.length > 0);
      assert.equal(new Set(definition.params).size, definition.params.length);

      const queryKeys = definition.query.map(([key]) => key);
      assert.equal(new Set(queryKeys).size, queryKeys.length, `${name} has duplicate query keys`);

      for (const [key, source] of definition.query) {
        assert.ok(key.length > 0);
        if (typeof source === 'string') {
          assert.ok(
            (definition.params as readonly string[]).includes(source),
            `${name}.${key} reads unknown param`,
          );
        }
      }

      for (const required of definition.requires ?? []) {
        assert.ok(definition.params.includes(required), `${name} requires unknown param`);
      }
    }
  });

  test('only mastodon uses an instance template', () => {
    for (const [name, value] of Object.entries(networks)) {
      const definition = value as NetworkDefinition;
      assert.equal(
        definition.url.includes('{instance}'),
        name === 'mastodon',
        `${name} instance template mismatch`,
      );
    }
  });

  test('keeps every alias resolvable and discoverable', () => {
    for (const [alias, network] of Object.entries(NETWORK_ALIASES)) {
      assert.equal(resolveNetwork(alias)?.name, network);
      assert.equal(getNetworkAliases(network).includes(alias), true);
    }
  });

  test('recognises canonical names and aliases', () => {
    assert.equal(isShareNetwork('x'), true);
    assert.equal(isShareNetwork('twitter'), true);
    assert.equal(isShareNetwork('TWITTER'), true);
    assert.equal(isShareNetwork('facebook'), true);
    assert.equal(isShareNetwork('google'), false);
    assert.equal(isShareNetwork(''), false);
  });
});
