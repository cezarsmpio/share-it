import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const expected =
  'https://www.facebook.com/sharer/sharer.php?u=https%3A%2F%2Fexample.com%2Fpost';

const esm = await import('../dist/index.js');
const require = createRequire(import.meta.url);
const cjs = require('../dist/index.cjs');

for (const [label, module] of [
  ['esm', esm],
  ['cjs', cjs],
]) {
  assert.equal(typeof module.default, 'function', `${label} default export`);
  assert.equal(typeof module.ShareIt, 'function', `${label} named class`);
  assert.equal(typeof module.createShareUrl, 'function', `${label} createShareUrl`);
  assert.equal(typeof module.share, 'function', `${label} share`);
  assert.equal(typeof module.shareNatively, 'function', `${label} shareNatively`);
  assert.equal(
    module.createShareUrl('facebook', { url: 'https://example.com/post' }),
    expected,
    `${label} URL output`,
  );
  assert.ok(module.networks.x, `${label} network registry`);
}

console.log('dist exports verified (ESM + CJS)');
