# PRD-026 本地 Codex 摘要

> **状态：已完成**

## 背景与目标

本机开发时，希望通过已用 ChatGPT 账号登录的 Codex CLI 生成文章和 EPUB 章节摘要，并在原有阅读器里查看、定位和保存结果。线上继续使用 Gemini 和 Workers AI 回退。本机服务采用通用名称 `book-ai`，摘要是它的第一个接口。

## 用户流程

1. 启动本机 `book-ai` 和 Wrangler。在阅读器打开已加载正文的文章或 EPUB 章节，点击「生成摘要」。
2. 前端沿用 `POST /api/reader/summarize`，由 `book-worker` 读取正文并选择摘要服务。
3. 摘要生成成功后，在侧栏显示结果。点击摘要可跳到对应句子，刷新后仍可读取已保存的摘要。
4. 本机服务连接失败、Codex 执行失败或结果不合法时，界面显示错误，已保存的摘要保留。

## 本机与线上配置

| 场景 | 配置 | 摘要提供方 |
| --- | --- | --- |
| 本机开发 | 在 `book-worker/.dev.vars` 设置 `BOOK_AI_URL=http://127.0.0.1:3001` | Worker 请求本机 `book-ai`，由它调用 Codex CLI |
| 线上部署 | 保留 Wrangler 的 `AI` 绑定，不配置 `BOOK_AI_URL` | Gemini 优先，Workers AI 回退 |

本机在 `book-ai/` 执行 `npm run dev`，在 `book-worker/` 执行 `npm run dev -- --local`。Wrangler 的 `--local` 禁用 Cloudflare 远程绑定连接，Worker 仍可请求本机服务和抓取网页。线上保留原有部署配置。

`book-ai` 启动时会加载自己的 `book-ai/.env`（可选）。修改其中的 `BOOK_AI_MODEL` 后重启服务即可切换模型。启动环境中已有的同名变量优先。

## 服务接口与实现

- `book-ai` 使用 Hono 和 TypeScript，仅监听 `127.0.0.1:3001`。 `GET /` 返回 `{"status":"ok"}`。
- `POST /summarize` 接收 `{ title, content }`。Worker 将已有正文转换为带 `[s-ID]` 标记的文本，成功响应为 `{ summaries: [{ summary, start_sId }] }`。新增本机接口可复用 `BOOK_AI_URL`。
- 两条摘要路径共用 `book-worker/src/utils/prompts.mts` 中的规则。沿用标题式短语、最多 8 个字符、保留原文显式条目结构等要求。服务校验 JSON、摘要长度及句子 ID 是否存在于输入正文。
- `book-ai` 用只读沙箱运行 `codex exec`，从标准输入传入正文，并复用 CLI 已保存的登录状态。本机默认使用 `gpt-5.6-luna`，可用 `BOOK_AI_MODEL` 覆盖。使用 ChatGPT 账号登录时计入适用的 Codex 用量。
- Codex 子进程最多运行 180 秒，Worker 最多等 190 秒。成功结果沿用现有存储路径，文章摘要写入 D1，章节摘要写入 R2。
- 本次联调也把网页抓取超时统一到 190 秒。文章导入和手动生成摘要仍是独立请求。

## 验收标准

- [x] 使用模拟 CLI 验证请求校验、成功返回、CLI 缺失、认证失败、非法 JSON、超长摘要和无效句子 ID。
- [x] Worker 现有测试通过，包括未配置本机服务时的摘要路径。
- [x] 延长抓取超时后，用户确认微信文章可从本机界面导入。
- [ ] 启用 `--local` 后，从阅读器生成一篇短文章和一个 EPUB 章节的真实摘要。核对侧栏显示、点击定位及刷新后的持久化。
- [ ] 停止 `book-ai` 或模拟 Codex 超时，确认界面报错且旧摘要保留。
- [ ] 实测长正文耗时和输出质量，再决定如何沿用现有的长文分段策略。

## 关联需求

- [PRD-007 AI 内容总结与滚动同步高亮](./007-ai-summary-highlighting.md)
- [PRD-014 摘要手动同步重刷新](./014-manual-summary-regeneration.md)
