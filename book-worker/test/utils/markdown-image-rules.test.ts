import { expect, it } from 'vitest';
import { parseHTML } from 'linkedom';
import { processMarkdownArticle, resolveMarkdownImageUrl } from '../../src/utils/markdown';

it.each([
  'initializerDelegation01',
  'initializerDelegation02',
  'twoPhaseInitialization01',
  'twoPhaseInitialization02',
  'initializersExample01',
  'initializersExample02',
  'initializersExample03',
  'chessBoard',
])('preserves the Swift Initialization image %s through Markdown import', (name) => {
  const path = `/latest/images/org.swift.tspl/${name}@2x.png`;
  const { content } = processMarkdownArticle(`MD:\n![](${path})`, 'Swift Initialization');
  const { document } = parseHTML(content);
  expect(document.querySelector('img')?.getAttribute('src')).toBe(`https://docs.swift.org${path}`);
});

it('uses the first rule that produces a valid absolute HTTP(S) URL', () => {
  const rules = [
    { pattern: /^\/other\//, replacement: 'https://unmatched.example/' },
    { pattern: /^\/images\//, replacement: 'file:///tmp/' },
    { pattern: /^\/images\/(.+)$/, replacement: 'https://first.example/assets/$1' },
    { pattern: /^\/images\/(.+)$/, replacement: 'https://second.example/$1' },
  ];

  expect(resolveMarkdownImageUrl('/images/diagram.png', rules)).toBe(
    'https://first.example/assets/diagram.png',
  );
});

it('declines a matching rule that produces a malformed HTTP URL', () => {
  expect(resolveMarkdownImageUrl('/images/diagram.png', [
    { pattern: /^\/images\/.*$/, replacement: 'https://[' },
  ])).toBeUndefined();
});

it('preserves absolute URLs and declines unknown paths and unsupported schemes', () => {
  const url = 'https://example.com/image.png?size=2';
  expect(resolveMarkdownImageUrl(url)).toBe(url);
  expect(resolveMarkdownImageUrl('/images/image.png')).toBeUndefined();
  expect(resolveMarkdownImageUrl('file:///tmp/image.png')).toBeUndefined();
});
