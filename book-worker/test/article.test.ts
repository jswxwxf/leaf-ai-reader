import { parseHTML } from 'linkedom';
import { describe, expect, it, vi } from 'vitest';
import { crawlArticle } from '../src/article';
import { processArticle } from '../src/services/article-service';

describe('crawlArticle text replacements', () => {
  it('applies unscoped rules to visible article text across sources', async () => {
    const html = '<html><body><h1>NSString Reference</h1>'
      + '<p>Use NSString and NSArray. Continue.</p>'
      + '<p><code>NSFoundation</code></p><pre><code>let value: NSString</code></pre>'
      + '<img src="https://example.com/NSString.png"></body></html>';
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => new Response(html));
    try {
      const article = await crawlArticle('https://developer.apple.com/documentation/foundation/nsstring');
      const { document } = parseHTML(article.content);
      expect(article.title).toBe('NSString Reference');
      expect(Array.from(document.querySelectorAll('p .sentence'), node => node.textContent)).toEqual([
        'Use NS String and NS Array.',
        'Continue.',
      ]);
      expect(document.querySelector('p code')?.textContent).toBe('NS Foundation');
      expect(document.querySelector('pre code')?.textContent).toBe('let value: NSString');
      expect(document.querySelector('img')?.getAttribute('src')).toBe('https://example.com/NSString.png');

      const otherArticle = await crawlArticle('https://example.com/swift');
      expect(otherArticle.content).toContain('Use NS String and NS Array.');
    } finally {
      fetchMock.mockRestore();
    }
  });
});

describe('imported article text replacements', () => {
  it.each([
    ['Use NSArray in plain text.', 'Use NS Array in plain text.', false],
    ['raw: Swift notes', 'Use NS Array in organized text.', true],
  ])('applies replacements when importing %s', async (rawText, expected, usesAI) => {
    const run = vi.fn().mockResolvedValue({ response: 'Use NSArray in organized text.' });
    const put = vi.fn();
    const env = {
      AI: { run },
      LEAF_BOOK_DB: {
        prepare: () => ({
          bind: () => ({
            first: async () => ({ source_url: 'raw.txt', title: 'Swift' }),
            run: async () => ({}),
          }),
        }),
      },
      LEAF_BOOK_BUCKET: { get: async () => ({ text: async () => rawText }), put },
    } as unknown as Env;

    await processArticle(env, 'user', 'article');

    expect(run).toHaveBeenCalledTimes(usesAI ? 1 : 0);
    expect(put).toHaveBeenCalledWith(
      'articles/user/article/content.html',
      expect.stringContaining(expected),
      expect.anything(),
    );
  });
});
