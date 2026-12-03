import { bench, describe } from 'node:bench';
import { Window as HappyWindow } from 'happy-dom';
import ShareIt, { getShareUrl } from '../src/index.ts';

interface Fixture {
  view: Window & typeof globalThis;
  document: Document;
  target: Element;
  opens: () => number;
}

function createFixture(buttonCount: number): Fixture {
  const view = new HappyWindow({ url: 'https://example.com/news' }) as unknown as Window &
    typeof globalThis;
  const document = view.document;
  const cards = Math.ceil(buttonCount / 4);

  document.body.innerHTML = Array.from(
    { length: cards },
    (_, index) => `
      <article>
        <h2>Post ${index}</h2>
        <button data-share data-share-facebook-url="https://example.com/posts/${index}">Facebook</button>
        <button data-share data-share-x-url="https://example.com/posts/${index}" data-share-x-title="Post ${index}">X</button>
        <button data-share data-share-linkedin-url="https://example.com/posts/${index}">LinkedIn</button>
        <button data-share data-share-whatsapp-url="https://example.com/posts/${index}" data-share-whatsapp-title="Post ${index}">WhatsApp</button>
      </article>
    `,
  ).join('');

  let opens = 0;
  view.open = (() => {
    opens += 1;
    return null;
  }) as typeof view.open;

  const target = document.querySelector('[data-share-facebook-url]');
  if (!target) throw new Error('fixture did not create a share button');

  function openCount(): number {
    return opens;
  }

  return { view, document, target, opens: openCount };
}

function bindDirect(
  document: Document,
  selector: string,
  onClick: (element: Element) => void,
): () => void {
  const elements = Array.from(document.querySelectorAll(selector));
  function handleClick(event: Event): void {
    event.preventDefault();
    onClick(event.currentTarget as Element);
  }

  for (const element of elements) element.addEventListener('click', handleClick);

  return () => {
    for (const element of elements) element.removeEventListener('click', handleClick);
  };
}

function dispatchClick(fixture: Fixture, target: Element): void {
  target.dispatchEvent(
    new fixture.view.MouseEvent('click', { bubbles: true, cancelable: true }) as unknown as Event,
  );
}

describe('DOM binding', () => {
  const delegatedInit = createFixture(1000);
  bench('init 1,000 buttons / delegated', { samples: 25, warmup: 5 }, (context) => {
    const operations = 2_000;
    let initialized = 0;

    context.start();
    for (let index = 0; index < operations; index += 1) {
      const share = new ShareIt().init(delegatedInit.document);
      initialized += 1;
      share.destroy();
    }
    context.end(operations);

    if (initialized !== operations) throw new Error('all instances must initialize');
  });

  const directInit = createFixture(1000);
  bench('init 1,000 buttons / per-element listeners', { samples: 25, warmup: 5 }, (context) => {
    const operations = 50;
    const cleanups: Array<() => void> = [];

    context.start();
    for (let index = 0; index < operations; index += 1) {
      cleanups.push(bindDirect(directInit.document, '[data-share]', () => undefined));
    }
    context.end(operations);

    for (const cleanup of cleanups) cleanup();
    if (cleanups.length !== operations) throw new Error('all bindings must be created');
  });

  const delegatedClick = createFixture(1000);
  const delegated = new ShareIt().init(delegatedClick.document);
  bench('click / delegated', { samples: 25, warmup: 5 }, (context) => {
    const operations = 10_000;
    const before = delegatedClick.opens();

    context.start();
    for (let index = 0; index < operations; index += 1) {
      dispatchClick(delegatedClick, delegatedClick.target);
    }
    context.end(operations);

    if (delegatedClick.opens() - before !== operations) {
      throw new Error(`expected ${operations} opens, got ${delegatedClick.opens() - before}`);
    }
  });

  const directClick = createFixture(1000);
  bindDirect(directClick.document, '[data-share]', () => {
    directClick.view.open('', '_blank', '');
  });
  bench('click / per-element listener', { samples: 25, warmup: 5 }, (context) => {
    const operations = 10_000;
    const before = directClick.opens();

    context.start();
    for (let index = 0; index < operations; index += 1) {
      dispatchClick(directClick, directClick.target);
    }
    context.end(operations);

    if (directClick.opens() - before !== operations) {
      throw new Error(`expected ${operations} opens, got ${directClick.opens() - before}`);
    }
  });

  const parseFixture = createFixture(1000);
  bench('read attributes and build URL', { samples: 25, warmup: 5 }, (context) => {
    const operations = 20_000;
    let characters = 0;

    context.start();
    for (let index = 0; index < operations; index += 1) {
      characters += getShareUrl(parseFixture.target).length;
    }
    context.end(operations);

    if (characters <= 0) throw new Error('URL generation produced no output');
  });
});
