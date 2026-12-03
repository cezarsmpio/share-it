# Benchmarks

All measurements use Node's built-in [`node:bench`](https://nodejs.org/api/bench.html)
runner. No external benchmark framework is involved.

## Environment

| Item      | Value                              |
| --------- | ---------------------------------- |
| Node.js   | v26.13.1                           |
| OS        | Linux x64                          |
| Runner    | `node:bench`, 25 samples, 5 warmup |
| Isolation | `--bench-isolation=none`           |

The container this was captured in is shared and reports `noisy` / `skewed` for
some benchmarks. Use the medians and the direction of the change, not the
absolute numbers.

Raw output:

- [`benchmarks/baseline-variants.txt`](benchmarks/baseline-variants.txt)
- [`benchmarks/final-variants.txt`](benchmarks/final-variants.txt)
- [`benchmarks/final-dom.txt`](benchmarks/final-dom.txt)
- [`benchmarks/click-variants.txt`](benchmarks/click-variants.txt)

## URL building: baseline vs optimized

`bench/variants.bench.ts` compares three implementations with 10,000 operations
per sample:

1. `legacy` — the v1 regular-expression template + `encodeURI`.
2. `v2 baseline` — the first v2 implementation, frozen in `bench/baseline.ts`.
   It uses `URLSearchParams`.
3. `v2 current` — the shipped implementation.

Median operations per second:

| Network   | v2 baseline | v2 current | Improvement |
| --------- | ----------- | ---------- | ----------- |
| Facebook  | 1.08M       | 1.41M      | **1.31x**   |
| X         | 390.5k      | 460.1k     | **1.18x**   |
| Pinterest | 436.2k      | 608.7k     | **1.40x**   |
| Mastodon  | 371.9k      | 561.8k     | **1.51x**   |
| Email     | 395.0k      | 746.5k     | **1.89x**   |

The v1 implementation is comparable on the simplest network (Facebook) and
slower on multi-parameter networks. It is not a safe reference because it
encodes whole URLs with `encodeURI` instead of encoding each query value.

### What changed

- **Hand-rolled query encoding.** `URLSearchParams` allocates, encodes spaces as
  `+`, and needs a `.replace()` pass for `mailto:` and share links. Direct
  `encodeURIComponent` plus array joining is both faster and correct.
- **Precomputed network lookup.** `resolveNetwork()` uses a `Map` built once at
  module load instead of lowercasing and probing an object on every call.
- **Precomputed attribute lookup.** Every `data-share-<network>-<param>` name
  maps to `{ network, param, identifies }` once. Parsing an element no longer
  walks the registry.
- **Single-pass element parsing.** `getShareParams()` now scans
  `element.attributes` once instead of running a detection pass and then one
  `getAttribute()` per parameter.
- **Cached popup features.** The feature string is computed lazily on the first
  `getSpecs()` call and reused.

## DOM scenarios

`bench/scenarios.bench.ts` builds a page with **1,000 share buttons** and
exercises the real click path through happy-dom.

| Benchmark                                     | Baseline     | Optimized    | Change   |
| --------------------------------------------- | ------------ | ------------ | -------- |
| Init, delegated (one listener)                | 3.47M ops/s  | 4.33M ops/s  | ~1.25x   |
| Init, per-element listeners (1,000 listeners) | 4.33k ops/s  | 4.31k ops/s  | parity   |
| Click, delegated                              | 106.5k ops/s | 135.6k ops/s | **+27%** |
| Click, per-element listener                   | 201.0k ops/s | 204.9k ops/s | parity   |
| Read attributes + build URL                   | 418.1k ops/s | 752.7k ops/s | **+80%** |

### The delegation trade-off

Delegation is intentionally **O(1) at init** and does a small ancestor lookup on
click. On a 1,000-button page:

- Per-element init: ~4.31k pages/s → **~232 µs** to bind.
- Delegated init: ~4.33M pages/s → **~0.23 µs** to bind.
- Per-element click: ~205k clicks/s → **~4.9 µs**.
- Delegated click: ~136k clicks/s → **~7.4 µs**.

Delegation pays back its extra lookup after roughly **90 clicks on the same
page**. A normal reader clicks a share button once, so delegated binding wins
decisively on page load and also handles buttons added after `init()`. Direct
listeners remain slightly faster per click; the trade is documented and
intentional.

## Size-reduction pass

A later pass reduced the package from **2.77 kB to 2.51 kB gzip** while making
the hot paths faster. See [SIZE.md](SIZE.md) for the complete before/after
table, the reductions applied, and the benchmark guard. Raw results:
[`benchmarks/size-after-variants.txt`](benchmarks/size-after-variants.txt) and
[`benchmarks/size-after-dom.txt`](benchmarks/size-after-dom.txt).

## Reproduce

```bash
node --experimental-bench --bench --bench-isolation=none bench/variants.bench.ts
node --experimental-bench --bench --bench-isolation=none bench/scenarios.bench.ts
node --experimental-bench --bench --bench-isolation=none bench/click-variants.bench.ts
```

Or use the package scripts:

```bash
npm run bench:variants
npm run bench:dom
npm run bench:click
npm run bench
```
