import assert from 'node:assert/strict';
import { Window } from 'happy-dom';
import { afterEach, beforeEach, describe, test } from 'node:test';
import ShareIt, {
  getShareNetwork,
  getShareParams,
  getShareUrl,
  readShareParams,
  ShareItError,
} from '../src/index.ts';

const window = new Window({ url: 'https://example.com/page' });
const document = window.document as unknown as Document;

interface OpenCall {
  url: string;
  target: string | undefined;
  features: string | undefined;
}

let opened: OpenCall[];
let instances: ShareIt[];

function mount(options?: ConstructorParameters<typeof ShareIt>[0]): ShareIt {
  const instance = new ShareIt(options);
  instances.push(instance);
  return instance;
}

function click(element: Element): boolean {
  return element.dispatchEvent(
    new window.MouseEvent('click', { bubbles: true, cancelable: true }) as unknown as MouseEvent,
  );
}

function button(html: string): HTMLButtonElement {
  document.body.innerHTML = html;
  const element = document.querySelector('button');
  assert.ok(element instanceof window.HTMLButtonElement);
  return element;
}

beforeEach(() => {
  opened = [];
  instances = [];
  document.body.innerHTML = '';
  window.open = ((url?: string | URL, target?: string, features?: string) => {
    opened.push({ url: String(url), target, features });
    return null;
  }) as typeof window.open;
});

afterEach(() => {
  for (const instance of instances) instance.destroy();
});

describe('DOM binding', () => {
  test('does not require a bare data-share attribute', () => {
    const fb = button(
      '<button data-share-facebook-url="https://example.com/post">Share</button>',
    );
    mount().init(document);

    assert.equal(getShareNetwork(fb), 'facebook');
    assert.equal(click(fb), false);
    assert.deepEqual(opened, [
      {
        url: 'https://www.facebook.com/sharer/sharer.php?u=https%3A%2F%2Fexample.com%2Fpost',
        target: '_blank',
        features: 'width=550,height=350',
      },
    ]);
  });

  test('opens x with all configured attributes', () => {
    const post = button(`
      <button
        data-share-x-url="https://example.com/post"
        data-share-x-title="Hello world"
        data-share-x-via="cezar"
        data-share-x-hashtags="js,typescript"
      >Share on X</button>
    `);
    mount().init(document);
    click(post);

    assert.equal(
      opened[0]?.url,
      'https://x.com/intent/post?url=https%3A%2F%2Fexample.com%2Fpost&text=Hello%20world&via=cezar&hashtags=js%2Ctypescript',
    );
  });

  test('reads the twitter alias attributes', () => {
    const twitter = button(
      '<button data-share-twitter-url="https://example.com/post">Share</button>',
    );
    assert.equal(getShareNetwork(twitter), 'x');
    assert.equal(
      getShareUrl(twitter),
      'https://x.com/intent/post?url=https%3A%2F%2Fexample.com%2Fpost',
    );
  });

  test('merges custom specs with the defaults', () => {
    const fb = button(
      '<button data-share-facebook-url="https://example.com/post">Share</button>',
    );
    mount({
      specs: { width: 720, left: 20, resizable: false },
      target: '_self',
    }).init(document);
    click(fb);

    assert.equal(opened[0]?.target, '_self');
    assert.equal(opened[0]?.features, 'width=720,height=350,left=20,resizable=no');
  });

  test('newTab opens without popup features', () => {
    const fb = button(
      '<button data-share-facebook-url="https://example.com/post">Share</button>',
    );
    mount({ newTab: true }).init(document);
    click(fb);

    assert.equal(opened[0]?.features, '');
  });

  test('delegates clicks from nested elements', () => {
    const wrapper = button(`
      <button data-share-linkedin-url="https://example.com/post">
        <span><strong id="label">Share</strong></span>
      </button>
    `);
    const label = document.querySelector('#label');
    assert.ok(label);
    mount().init(document);
    click(label);

    assert.equal(
      opened[0]?.url,
      'https://www.linkedin.com/sharing/share-offsite/?url=https%3A%2F%2Fexample.com%2Fpost',
    );
    assert.equal(opened.length, 1);
    assert.equal(wrapper.getAttribute('data-share-linkedin-url'), 'https://example.com/post');
  });

  test('ignores elements without share attributes', () => {
    const plain = button('<button>Just a button</button>');
    mount().init(document);

    assert.equal(click(plain), true);
    assert.equal(opened.length, 0);
  });

  test('handles elements added after init', () => {
    mount().init(document);
    const later = button(
      '<button data-share-reddit-url="https://example.com/post" data-share-reddit-title="Read">Share</button>',
    );
    click(later);

    assert.equal(
      opened[0]?.url,
      'https://www.reddit.com/submit?url=https%3A%2F%2Fexample.com%2Fpost&title=Read',
    );
  });

  test('destroy removes the listener and a new init does not double-open', () => {
    const fb = button(
      '<button data-share-facebook-url="https://example.com/post">Share</button>',
    );
    const share = mount().init(document);
    share.destroy();
    click(fb);
    assert.equal(opened.length, 0);

    share.init(document);
    click(fb);
    assert.equal(opened.length, 1);
  });

  test('scopes the listener to the provided root', () => {
    document.body.innerHTML = `
      <div id="inside"><button data-share-facebook-url="https://example.com/a">A</button></div>
      <div id="outside"><button data-share-facebook-url="https://example.com/b">B</button></div>
    `;
    const inside = document.querySelector('#inside');
    const outsideButton = document.querySelector('#outside button');
    assert.ok(inside);
    assert.ok(outsideButton);

    mount({ root: inside }).init();
    click(outsideButton);
    assert.equal(opened.length, 0);

    const insideButton = document.querySelector('#inside button');
    assert.ok(insideButton);
    click(insideButton);
    assert.equal(opened.length, 1);
  });

  test('supports mastodon instance attributes', () => {
    const mastodon = button(`
      <button
        data-share-mastodon-instance="fosstodon.org"
        data-share-mastodon-text="Hello fediverse"
      >Share</button>
    `);
    mount().init(document);
    click(mastodon);

    assert.equal(opened[0]?.url, 'https://fosstodon.org/share?text=Hello%20fediverse');
  });

  test('getShareParams returns the network and parsed attributes', () => {
    const element = button(`
      <button
        data-share-x-url="https://example.com/post"
        data-share-x-title="Hello"
        data-share-x-via="cezar"
      >Share</button>
    `);

    assert.deepEqual(getShareParams(element), {
      network: 'x',
      params: {
        url: 'https://example.com/post',
        title: 'Hello',
        via: 'cezar',
      },
    });
  });

  test('getShareUrl throws for an element without share attributes', () => {
    const plain = button('<button>Nothing</button>');
    assert.equal(getShareNetwork(plain), null);
    assert.throws(
      () => getShareUrl(plain),
      (error: unknown) => error instanceof ShareItError && error.code === 'NO_SHARE_ATTRIBUTE',
    );
  });

  test('readShareParams reads a known network directly', () => {
    const element = button(
      '<button data-share-x-url="https://example.com/post" data-share-x-title="Hello">Share</button>',
    );

    assert.deepEqual(readShareParams(element, 'x'), {
      url: 'https://example.com/post',
      title: 'Hello',
    });
  });

  test('init defaults to the global document', () => {
    const fb = button(
      '<button data-share-facebook-url="https://example.com/post">Share</button>',
    );
    Object.defineProperty(globalThis, 'document', {
      value: document,
      configurable: true,
      writable: true,
    });

    try {
      mount().init();
      click(fb);
      assert.equal(opened.length, 1);
    } finally {
      Reflect.deleteProperty(globalThis, 'document');
    }
  });

  test('ignores attributes for removed networks', () => {
    const element = button(
      '<button data-share-google-url="https://example.com/post">Share</button>',
    );

    assert.equal(getShareNetwork(element), null);
    assert.equal(click(element), true);
    assert.equal(opened.length, 0);
  });

  test('the instance method keeps the v1 getMediaUrl name', () => {
    const fb = button(
      '<button data-share-facebook-url="https://example.com/post">Share</button>',
    );
    const share = mount();
    assert.equal(
      share.getMediaUrl(fb),
      'https://www.facebook.com/sharer/sharer.php?u=https%3A%2F%2Fexample.com%2Fpost',
    );
    assert.equal(share.getSpecs(), 'width=550,height=350');
  });
});
