# Size reduction

The v2.0.0 bundle was reduced without changing the public API and without
slowing the measured hot paths.

## Bundle size

Measured from the tsdown build with `npm run size` (gzip level 9 and brotli).

| Artifact | Before | After | Reduction |
| --- | ---: | ---: | ---: |
| ESM raw | 7.23 kB | 6.22 kB | **-14.0%** |
| ESM gzip | 2.77 kB | **2.45 kB** | **-11.6%** |
| ESM brotli | 2.42 kB | 2.11 kB | **-12.8%** |
| CJS raw | 7.40 kB | 6.40 kB | **-13.5%** |
| CJS gzip | 2.82 kB | **2.50 kB** | **-11.3%** |
| CJS brotli | 2.45 kB | 2.15 kB | **-12.2%** |

`npm run size` output after the change:

```text
file                        raw       gzip     brotli
dist/index.js           6.22 kB    2.45 kB    2.11 kB
dist/index.cjs          6.40 kB    2.50 kB    2.15 kB
```

## What was reduced

- Collapsed the legacy metadata maps into null-prototype lookup objects.
- Removed duplicate network aliases bookkeeping while keeping the same public
  `getNetworkAliases` behaviour.
- Inlined single-use helpers (`missingParam`, `getWindow`, `isElement`).
- Removed the redundant `includeUrl` branch from text composition.
- Reused the required-parameter guard instead of allocating `[]` on every URL.
- Removed an allocation in `getShareParams` and switched attribute loops to
  `for...of`.
- Shortened internal error strings while keeping every `ShareItError` code.
- Removed the now-unnecessary `data-share` selector/registry work from the
  shipped bundle.

No public export, signature, option, network name, or attribute contract was
removed or renamed.

## Performance guard

Benchmarks were rerun with `node:bench` after the size pass:

| Benchmark | Before size pass | After size pass | Change |
| --- | ---: | ---: | ---: |
| Facebook URL | 1.41M ops/s | 2.27M ops/s | **+61%** |
| X URL | 460.1k ops/s | 643.6k ops/s | **+40%** |
| Pinterest URL | 608.7k ops/s | 868.4k ops/s | **+43%** |
| Mastodon URL | 561.8k ops/s | 717.5k ops/s | **+28%** |
| Email URL | 746.5k ops/s | 1.00M ops/s | **+34%** |
| Read attributes + build URL | 752.7k ops/s | 1.45M ops/s | **+93%** |
| Click, delegated | 135.6k ops/s | 157.6k ops/s | **+16%** |
| Init, delegated | 4.33M ops/s | 3.29M ops/s | within noise* |

\* The init benchmark has high variance and overlapping confidence intervals
(mean 3.03M before vs 3.17M after). Init code is still one `addEventListener`
call, and the per-element comparison remains ~500× slower. Raw output:
[`benchmarks/size-after-variants.txt`](benchmarks/size-after-variants.txt),
[`benchmarks/size-after-dom.txt`](benchmarks/size-after-dom.txt).

Tests remain green: 68 passing, with 100% line/function coverage and 90.06%
branch coverage.

## Reproduce

```bash
npm run build
npm run size
node --experimental-bench --bench --bench-isolation=none bench/variants.bench.ts
node --experimental-bench --bench --bench-isolation=none bench/scenarios.bench.ts
```
