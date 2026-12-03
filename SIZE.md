# Size reduction

The v2.0.0 bundle was reduced without changing the public API and without
slowing the measured hot paths.

## Bundle size

Measured from the tsdown build with `npm run size` (gzip level 9 and brotli).

| Artifact   |  Before |       After |  Reduction |
| ---------- | ------: | ----------: | ---------: |
| ESM raw    | 7.23 kB |     6.35 kB | **-12.2%** |
| ESM gzip   | 2.77 kB | **2.51 kB** |  **-9.4%** |
| ESM brotli | 2.42 kB |     2.16 kB | **-10.7%** |
| CJS raw    | 7.40 kB |     6.53 kB | **-11.8%** |
| CJS gzip   | 2.82 kB | **2.56 kB** |  **-9.2%** |
| CJS brotli | 2.45 kB |     2.19 kB | **-10.6%** |

`npm run size` output after the change:

```text
file                        raw       gzip     brotli
dist/index.js           6.35 kB    2.51 kB    2.16 kB
dist/index.cjs          6.53 kB    2.56 kB    2.19 kB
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

| Benchmark                   | Before size pass | After size pass |        Change |
| --------------------------- | ---------------: | --------------: | ------------: |
| Facebook URL                |      1.41M ops/s |     2.38M ops/s |      **+69%** |
| X URL                       |     460.1k ops/s |    623.3k ops/s |      **+35%** |
| Pinterest URL               |     608.7k ops/s |    906.4k ops/s |      **+49%** |
| Mastodon URL                |     561.8k ops/s |    694.0k ops/s |      **+24%** |
| Email URL                   |     746.5k ops/s |    989.1k ops/s |      **+32%** |
| Read attributes + build URL |     752.7k ops/s |     1.40M ops/s |      **+86%** |
| Click, delegated            |     135.6k ops/s |    158.2k ops/s |      **+17%** |
| Init, delegated             |      4.33M ops/s |     2.13M ops/s | within noise* |

\* The init benchmark has high variance and overlapping confidence intervals
(mean 3.03M before vs 2.49M after; runs range 2.1M–4.8M). Init code is still one `addEventListener`
call, and the per-element comparison remains ~1,000× slower. Raw output:
[`benchmarks/size-after-variants.txt`](benchmarks/size-after-variants.txt),
[`benchmarks/size-after-dom.txt`](benchmarks/size-after-dom.txt).

Tests remain green: 72 passing, with 100% line/function coverage and 90.30%
branch coverage.

## Reproduce

```bash
npm run build
npm run size
node --experimental-bench --bench --bench-isolation=none bench/variants.bench.ts
node --experimental-bench --bench --bench-isolation=none bench/scenarios.bench.ts
```
