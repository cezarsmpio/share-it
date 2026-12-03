import { bench, describe } from 'node:bench';
import { Window as HappyWindow } from 'happy-dom';
import type { ShareRoot } from '../src/index.ts';
import {
  createShareUrl,
  findShareElement,
  getShareNetwork,
  getShareUrl,
  readShareParams,
} from '../src/index.ts';
import { networks } from '../src/index.ts';

const SHARE_SELECTOR = Object.entries(networks)
  .flatMap(([network, definition]) =>
    definition.params
      .filter((param) => param !== 'instance')
      .map((param) => `[data-share-${network}-${param}]`),
  )
  .join(',');

const view = new HappyWindow({ url: 'https://example.com/news' }) as unknown as Window &
  typeof globalThis;
const document = view.document;

document.body.innerHTML = `
  <article>
    <button data-share-facebook-url="https://example.com/posts/1">
      <span><strong id="target">Facebook</strong></span>
    </button>
  </article>
`;
const target = document.querySelector('#target') as unknown as Element;

function manualWalk(root: ShareRoot): string | undefined {
  let element: Element | null = target;
  while (element) {
    const network = getShareNetwork(element);
    if (network) {
      return createShareUrl(network, readShareParams(element, network));
    }
    if (element === root) break;
    element = element.parentElement;
  }
  return undefined;
}

function closestWithLookup(root: ShareRoot): string | undefined {
  const element = target.closest(SHARE_SELECTOR);
  if (!element || !root.contains(element)) return undefined;
  const network = getShareNetwork(element);
  return network ? createShareUrl(network, readShareParams(element, network)) : undefined;
}

function currentHandler(root: ShareRoot): string | undefined {
  const element = findShareElement(target, root);
  return element ? getShareUrl(element) : undefined;
}

function measure(name: string, run: (root: ShareRoot) => string | undefined): void {
  bench(name, { samples: 25, warmup: 5 }, (context) => {
    const operations = 20_000;
    let characters = 0;

    context.start();
    for (let index = 0; index < operations; index += 1) {
      characters += run(document)?.length ?? 0;
    }
    context.end(operations);

    if (characters <= 0) throw new Error(`${name} produced no output`);
  });
}

describe('share lookup variants', () => {
  measure('manual walk + read', manualWalk);
  measure('closest selector + read', closestWithLookup);
  measure('current findShareElement + getShareUrl', currentHandler);
});
