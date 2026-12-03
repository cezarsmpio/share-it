import { bench, describe } from 'node:bench';
import { baselineCreateShareUrl } from './baseline.ts';
import { legacyBuildShareUrl } from './legacy.ts';
import { createShareUrl } from '../src/index.ts';

const URL = 'https://example.com/2026/12/building-fast-share-links';
const TITLE = 'Building fast share links in 2026';
const IMAGE = 'https://example.com/2026/12/share-links.png';

const facebook = { url: URL };
const x = { url: URL, title: TITLE, via: 'cezar', hashtags: 'typescript,webperf' };
const pinterest = { url: URL, title: TITLE, image: IMAGE };
const mastodon = { url: URL, title: TITLE, instance: 'fosstodon.org' };
const email = { url: URL, title: TITLE };

function measureBuild(name: string, build: () => string, operations = 5_000): void {
  bench(name, { samples: 25, warmup: 5 }, (context) => {
    let characters = 0;

    context.start();
    for (let index = 0; index < operations; index += 1) {
      characters += build().length;
    }
    context.end(operations);

    if (characters <= 0) throw new Error(`${name} produced no output`);
  });
}

describe('URL builder variants', () => {
  measureBuild('facebook / legacy', () => legacyBuildShareUrl('facebook', facebook));
  measureBuild('facebook / v2 baseline', () => baselineCreateShareUrl('facebook', facebook));
  measureBuild('facebook / v2 current', () => createShareUrl('facebook', facebook));

  measureBuild('x / legacy', () => legacyBuildShareUrl('x', x));
  measureBuild('x / v2 baseline', () => baselineCreateShareUrl('x', x));
  measureBuild('x / v2 current', () => createShareUrl('x', x));

  measureBuild('pinterest / legacy', () => legacyBuildShareUrl('pinterest', pinterest));
  measureBuild('pinterest / v2 baseline', () =>
    baselineCreateShareUrl('pinterest', pinterest),
  );
  measureBuild('pinterest / v2 current', () => createShareUrl('pinterest', pinterest));

  measureBuild('mastodon / v2 baseline', () => baselineCreateShareUrl('mastodon', mastodon));
  measureBuild('mastodon / v2 current', () => createShareUrl('mastodon', mastodon));

  measureBuild('email / v2 baseline', () => baselineCreateShareUrl('email', email));
  measureBuild('email / v2 current', () => createShareUrl('email', email));
});
