# share.it

> Modern sharing for the networks people actually use. TypeScript-first, zero
> dependencies, about 2.5 kB gzipped.

share.it turns any button or link into a share link for Facebook, X, LinkedIn,
Reddit, Pinterest, WhatsApp, Telegram, Bluesky, Threads, Mastodon, email, and
Hacker News.

- **TypeScript first** — written in TypeScript, shipped with declarations.
- **About 2.5 kB gzipped** — no dependencies, no runtime helpers.
- **Framework agnostic** — use the DOM class or the pure URL API with React,
  Vue, Svelte, Solid, Astro, or plain JavaScript.
- **One source of truth** — the same network registry powers the DOM binding and
  the standalone API.
- **Delegated clicks** — one listener handles every share button, including
  elements added after `init()`.
- **SSR safe** — importing the package and building URLs never touches the DOM.

## Install

```bash
npm install share.it
```

```bash
pnpm add share.it
# yarn add share.it
# bun add share.it
```

CDN (ES modules):

```html
<script type="module">
  import ShareIt from 'https://esm.sh/share.it@2';
  new ShareIt().init();
</script>
```

Bower support was removed in v2.

## Quick start

```ts
import ShareIt from 'share.it';

const share = new ShareIt({
  specs: { width: 720, height: 420 },
});

share.init();
```

Then put one share attribute on the element that should open the share window:

```html
<button data-share-x-url="https://example.com/article">
  Share on X
</button>

<button
  data-share-x-url="https://example.com/article"
  data-share-x-title="Read this article"
  data-share-x-via="cezarsmpio"
  data-share-x-hashtags="typescript,webdev"
>
  Share on X with details
</button>
```

No `data-share` marker is required. No `data-share-x` marker is required.
`data-share-x-url` alone is enough for X, and `data-share-facebook-url` alone is
enough for Facebook.

## Networks

| Network     | Key          | Accepted parameters                       |
| ----------- | ------------ | ----------------------------------------- |
| Facebook    | `facebook`   | `url`                                     |
| X           | `x`          | `url`, `title`, `text`, `via`, `hashtags` |
| LinkedIn    | `linkedin`   | `url`                                     |
| Reddit      | `reddit`     | `url`, `title`, `text`                    |
| Pinterest   | `pinterest`  | `url`, `title`, `text`, `image`           |
| WhatsApp    | `whatsapp`   | `url`, `title`, `text`                    |
| Telegram    | `telegram`   | `url`, `title`, `text`                    |
| Bluesky     | `bluesky`    | `url`, `title`, `text`                    |
| Threads     | `threads`    | `url`, `title`, `text`                    |
| Mastodon    | `mastodon`   | `instance`, `url`, `title`, `text`        |
| Email       | `email`      | `subject`, `body`, `url`, `title`, `text` |
| Hacker News | `hackernews` | `url`, `title`, `text`                    |

`twitter` remains available as an alias for `x`, including
`data-share-twitter-*` attributes. Mastodon defaults to `mastodon.social`.

### Removed networks

Google+ (the product no longer exists), Digg, StumbleUpon, Delicious, Evernote,
WordPress, Buffer, Tumblr, and Pocket were removed in v2.

### Network examples

```html
<!-- X -->
<button
  data-share-x-url="https://example.com/article"
  data-share-x-title="Read this article"
  data-share-x-via="cezarsmpio"
  data-share-x-hashtags="typescript,webdev"
>
  Share on X
</button>

<!-- LinkedIn -->
<button data-share-linkedin-url="https://example.com/article">
  Share on LinkedIn
</button>

<!-- Reddit -->
<button
  data-share-reddit-url="https://example.com/article"
  data-share-reddit-title="Read this article"
>
  Share on Reddit
</button>

<!-- Pinterest -->
<button
  data-share-pinterest-url="https://example.com/article"
  data-share-pinterest-image="https://example.com/cover.png"
  data-share-pinterest-title="Read this article"
>
  Save on Pinterest
</button>

<!-- WhatsApp -->
<button
  data-share-whatsapp-url="https://example.com/article"
  data-share-whatsapp-title="Read this article"
>
  Share on WhatsApp
</button>

<!-- Telegram -->
<button
  data-share-telegram-url="https://example.com/article"
  data-share-telegram-title="Read this article"
>
  Share on Telegram
</button>

<!-- Bluesky -->
<button
  data-share-bluesky-url="https://example.com/article"
  data-share-bluesky-title="Read this article"
>
  Share on Bluesky
</button>

<!-- Threads -->
<button
  data-share-threads-url="https://example.com/article"
  data-share-threads-title="Read this article"
>
  Share on Threads
</button>

<!-- Mastodon -->
<button
  data-share-mastodon-instance="fosstodon.org"
  data-share-mastodon-url="https://example.com/article"
  data-share-mastodon-title="Read this article"
>
  Share on Mastodon
</button>

<!-- Email -->
<button
  data-share-email-subject="Read this article"
  data-share-email-body="I thought you would like this: https://example.com/article"
>
  Share by email
</button>

<!-- Hacker News -->
<button
  data-share-hackernews-url="https://example.com/article"
  data-share-hackernews-title="Read this article"
>
  Submit to Hacker News
</button>
```

## Framework usage

The pure API is the integration point for component frameworks. It builds a URL
and never touches the DOM.

### React

```tsx
import { createShareUrl } from 'share.it';

export function ShareOnBluesky({ url, title }: { url: string; title: string }) {
  return (
    <a
      href={createShareUrl('bluesky', { url, title })}
      target="_blank"
      rel="noopener noreferrer"
    >
      Share on Bluesky
    </a>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { computed } from 'vue';
import { createShareUrl } from 'share.it';

const props = defineProps<{ url: string; title: string }>();
const href = computed(() => createShareUrl('x', props));
</script>

<template>
  <a :href="href" target="_blank" rel="noopener noreferrer">Share on X</a>
</template>
```

### Native share sheet

```ts
import { canShareNatively, shareNatively } from 'share.it';

if (canShareNatively()) {
  await shareNatively({
    title: document.title,
    text: 'Read this article',
    url: location.href,
  });
}
```

## API

### `new ShareIt(options?)`

```ts
interface ShareItOptions {
  specs?: Record<string, string | number | boolean>;
  target?: string;
  newTab?: boolean;
  root?: Document | Element;
}
```

| Option   | Default                         | Description                                      |
| -------- | ------------------------------- | ------------------------------------------------ |
| `specs`  | `{ width: 550, height: 350 }`   | Window features merged with the default size.    |
| `target` | `'_blank'`                      | `window.open` target.                            |
| `newTab` | `false`                         | Skip popup features and open a normal tab.       |
| `root`   | `document` when `init()` is run | Root for delegated clicks.                       |

Boolean feature values are converted to `yes` / `no`.

### Methods

| Method                  | Description                                                   |
| ----------------------- | ------------------------------------------------------------- |
| `init(root?)`           | Starts delegated clicks. Defaults to `root` then `document`.  |
| `destroy()`             | Removes the listener. Safe to call repeatedly.                |
| `getSpecs()`            | Returns the `window.open` feature string.                     |
| `getMediaUrl(element)`  | v1-compatible alias for `getShareUrl(element)`.               |

### Pure functions

| Function                                  | Description                                              |
| ----------------------------------------- | -------------------------------------------------------- |
| `createShareUrl(network, params?)`        | Builds a share URL without a DOM.                        |
| `getShareUrl(element)`                    | Builds a URL from an element's `data-share-*` attributes. |
| `getShareParams(element)`                 | Returns `{ network, params }` for an element.            |
| `getShareNetwork(element)`                | Returns the canonical network name or `null`.            |
| `share(network, params, options?)`        | Builds and opens a share URL.                             |
| `openShareUrl(url, options?, features?)`  | Opens an already-built URL.                              |
| `resolveWindowFeatures(options?)`         | Returns a `window.open` feature string.                  |
| `canShareNatively(navigator?)`            | Detects the Web Share API.                               |
| `shareNatively(data, navigator?)`         | Opens the native share sheet.                            |

### Registry and helpers

```ts
import {
  isShareNetwork,
  networks,
  networkNames,
  resolveNetwork,
  NETWORK_ALIASES,
} from 'share.it';
```

`networks` is the declarative registry. `networkNames` lists canonical names.
`NETWORK_ALIASES` currently contains `{ twitter: 'x' }`. Names are resolved
case-insensitively.

### Errors

```ts
import { ShareItError } from 'share.it';

try {
  createShareUrl('facebook', {});
} catch (error) {
  if (error instanceof ShareItError) {
    console.error(error.code); // MISSING_PARAM
  }
}
```

| Code                 | Meaning                                             |
| -------------------- | --------------------------------------------------- |
| `UNKNOWN_NETWORK`    | The network name is not registered.                 |
| `MISSING_PARAM`      | A required value is missing or the URL would be empty. |
| `INVALID_PARAM`      | A value is malformed, such as a Mastodon instance.  |
| `NO_SHARE_ATTRIBUTE` | The element has no supported `data-share-*` attribute. |
| `WINDOW_UNAVAILABLE` | `window.open` was called outside a browser.         |
| `DOM_UNAVAILABLE`    | `init()` was called without a document or root.     |

### TypeScript

All public types are exported:

```ts
import type {
  NetworkDefinition,
  NetworkName,
  ShareItOptions,
  ShareParams,
  ShareNetworkName,
  WindowSpecs,
} from 'share.it';
```

## Migration from v1

```html
<!-- v1 -->
<button data-share data-share-facebook data-share-facebook-url="https://example.com">
  Share
</button>

<!-- v2 -->
<button data-share-facebook-url="https://example.com">Share</button>
```

- The bare `data-share` marker and the `data-share-<network>` marker are gone.
  Only parameter attributes are read.
- Removed networks: Google+, Digg, StumbleUpon, Delicious, Evernote, WordPress,
  Buffer, Tumblr, Pocket.
- Added networks: Bluesky, Threads, Mastodon, Telegram, email, Hacker News.
- `twitter` still works as an alias for `x`.
- Bower support is gone.
- `ShareIt.init()` returns the instance; `destroy()` is new.
- `specs` is merged with the defaults instead of replacing them.
- The package ships ESM, CommonJS, source maps, and TypeScript declarations.
- Version 2.0.0.

## Browser support

The build targets ES2020. It works in every current evergreen browser. The
native Web Share helpers are optional and feature-detected.

## Development

Node.js 22.18+ is required for the native TypeScript test runner. Node.js 26.9+
is required for the `node:bench` benchmark runner.

```bash
npm install
npm run typecheck
npm test
npm run test:coverage
npm run build
npm run size
npm run bench
```

Benchmark results and methodology: [BENCHMARKS.md](BENCHMARKS.md).
Size reduction notes: [SIZE.md](SIZE.md).

## License

MIT.
