import { expect, it } from 'vitest';
import { extractMarkdownSummary, processMarkdownArticle } from '../../src/utils/markdown';

function summarize(markdown: string) {
  const { content } = processMarkdownArticle(markdown, '临时标题');
  return extractMarkdownSummary(content).summaries;
}

it('prefers explicit summary blocks and keeps nested list items separate', () => {
  expect(summarize(`MD:
# 文档标题

## 要点

开篇说明。

- 安装与配置
  1. 环境要求
     - 环境变量
  2. 配置文件
- 开始使用

## 正文

正文内容。
`)).toEqual([
    { summary: '开篇说明。', start_sId: 's-3', depth: 0 },
    { summary: '安装与配置', start_sId: 's-4', depth: 0 },
    { summary: '环境要求', start_sId: 's-5', depth: 1 },
    { summary: '环境变量', start_sId: 's-6', depth: 2 },
    { summary: '配置文件', start_sId: 's-7', depth: 1 },
    { summary: '开始使用', start_sId: 's-8', depth: 0 },
  ]);
});

it('falls back to headings and preserves their hierarchy across skipped levels', () => {
  expect(summarize(`MD:
# 文档标题
## TL;DR
## 安装与配置
#### 环境要求
### 配置文件
## 开始使用
`)).toEqual([
    { summary: '安装与配置', start_sId: 's-3', depth: 0 },
    { summary: '环境要求', start_sId: 's-4', depth: 1 },
    { summary: '配置文件', start_sId: 's-5', depth: 1 },
    { summary: '开始使用', start_sId: 's-6', depth: 0 },
  ]);
});

it('returns no entries for prose without a summary section or chapter headings', () => {
  expect(summarize('MD:\n# 文档标题\n\n第一段。\n\n第二段。')).toEqual([]);
});

it('skips an unanchored parent without borrowing its child sentence ID', () => {
  expect(extractMarkdownSummary(`
    <h2>摘要</h2>
    <ul>
      <li><img src="https://example.com/image.png">
        <ul><li><p><span class="sentence" id="s-7">子项</span></p></li></ul>
      </li>
    </ul>
    <h2>正文</h2>
    <p><span class="sentence" id="s-8">普通段落</span></p>
  `).summaries).toEqual([
    { summary: '子项', start_sId: 's-7', depth: 1 },
  ]);
});
