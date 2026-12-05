import { parseHTML } from 'linkedom';
import { describe, expect, it, vi } from 'vitest';
import { crawlArticle } from '../src/article';
import { processArticle } from '../src/services/article-service';
import { processSummary } from '../src/services/summary-service';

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

describe('Markdown article summaries', () => {
  it.each([
    {
      name: 'nested headings',
      rawText: 'MD:\n# 指南\n## 安装\n#### 环境要求',
      summaries: [
        { summary: '安装', start_sId: 's-2', depth: 0 },
        { summary: '环境要求', start_sId: 's-3', depth: 1 },
      ],
    },
    {
      name: 'unstructured prose',
      rawText: 'MD:\n# 指南\n\n正文。',
      summaries: [],
    },
  ])('saves the extracted result without AI on import for $name', async ({ rawText, summaries }) => {
    const contentKey = 'articles/user/article/content.html';
    const objects = new Map([['articles/user/article/raw.txt', rawText]]);
    const get = vi.fn(async (key: string) => {
      const content = objects.get(key);
      return content === undefined ? null : { text: async () => content };
    });
    const put = vi.fn(async (key: string, content: string) => {
      objects.set(key, content);
    });
    const runAI = vi.fn();
    const saveImport = vi.fn();
    const env = {
      AI: { run: runAI },
      LEAF_BOOK_BUCKET: { get, put },
      LEAF_BOOK_DB: {
        prepare: () => ({
          bind: (...params: unknown[]) => ({
            first: async () => ({ title: '临时标题', source_url: 'raw.txt' }),
            run: async () => {
              expect(objects.has(contentKey)).toBe(true);
              saveImport(...params);
            },
          }),
        }),
      },
    } as unknown as Env;

    await processArticle(env, 'user', 'article');
    expect(saveImport).toHaveBeenCalledWith(
      '指南', contentKey, JSON.stringify({ summaries }), 'Markdown', 'article'
    );

    expect(runAI).not.toHaveBeenCalled();
  });

  it('uses AI when the user manually generates a summary for prose', async () => {
    const contentKey = 'articles/user/article/content.html';
    const summaries = [{ summary: '安装流程', start_sId: 's-2' }];
    const runAI = vi.fn().mockResolvedValue({ response: { summaries } });
    const saveSummary = vi.fn();
    const get = vi.fn(async () => ({
      text: async () => '<p><span class="sentence" id="s-2">先安装依赖，再启动应用。</span></p>',
    }));
    const env = {
      AI: { run: runAI },
      LEAF_BOOK_BUCKET: { get },
      LEAF_BOOK_DB: {
        prepare: () => ({
          bind: (...params: unknown[]) => ({
            first: async () => ({ title: '指南', source: 'Markdown' }),
            run: async () => saveSummary(...params),
          }),
        }),
      },
    } as unknown as Env;

    await expect(processSummary(env, 'user', 'article', 'article')).resolves.toEqual({
      success: true,
      summary: { summaries },
    });
    expect(get.mock.calls).toEqual([[contentKey]]);
    expect(saveSummary).toHaveBeenCalledWith(JSON.stringify({ summaries }), 'article');
    expect(runAI).toHaveBeenCalledTimes(1);
  });
});
