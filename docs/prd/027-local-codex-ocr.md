# PRD-027 本地 Codex 图片 OCR

> **状态：已完成**

## 背景与目标

阅读器支持识别 EPUB 插图和网页文章图片中的文字。本机开发时可以让现有的 `book-ai` 服务调用 Codex CLI 转录图片，识别结果继续参与阅读器的分句、朗读和高亮。

## 用户流程

1. 在阅读器里点击图片旁的「识别文字」。
2. 识别成功后，文字按原文阅读顺序显示在图片下方，并可逐句朗读。
3. 识别失败时，请求返回错误，按钮恢复可用。本地请求失败后直接结束。

## 配置

| 场景 | 配置 | 识别服务 |
| --- | --- | --- |
| 本机开发 | 在 `book-worker/.dev.vars` 设置 `BOOK_AI_URL=http://127.0.0.1:3001`，启动 `book-ai` 和本地 Worker | Codex CLI，复用本机登录 |
| 线上部署 | 不配置 `BOOK_AI_URL` | 现有 Gemini OCR |

`book-ai` 默认使用已验证可用的 `gpt-5.6-luna`。可通过启动环境或可选的 `book-ai/.env` 设置 `BOOK_AI_MODEL`。启动环境中的同名变量优先。

## 服务接口与实现

- 阅读器沿用 `POST /api/reader/ocr`。EPUB 图片传 `bookId` 和 `path`，网页图片传 `url`。API 校验 OCR 使用权限后交给 Worker。
- Worker 复用现有取图逻辑读取 R2 资源或下载网页图片。启用本地服务时，使用 `application/octet-stream` 将图片字节发送到 `book-ai` 的 `POST /ocr`，成功响应为 `{ text }`。
- `book-ai` 将图片写入独立临时目录，通过 `codex exec --image` 附加图片。Codex 登录会向远端模型发起识别请求。调用结束后清理临时目录，成功和失败均执行。
- OCR 与摘要共用 Codex 进程调用。CLI 最长运行 180 秒，Worker 最多等待 190 秒。本地识别出错时，Worker 直接返回错误，无 Gemini 回退。
- Worker 复用 `splitSentences`，对阅读器返回 `{ text, sentences }`。阅读器沿用现有的结果插入、朗读和高亮逻辑。

## 验证记录

- [x] 用真实 Codex 调用测试 `POST /ocr`，返回 HTTP 200 并准确转录测试图片中的 `LEAF OCR 4827`。
- [x] Worker 现有 79 项测试全部通过。
- [x] 验证本地 Worker 的 `BOOK_AI_URL` 指向 `book-ai`，前端、Worker 和 `book-ai` 均已监听。
- [ ] 在浏览器分别用 EPUB 插图和网页图片走完整流程，核对文字展示、分句朗读和失败后按钮恢复。

## 关联需求

- [PRD-015 图片文本 OCR 提取](./015-image-ocr-extraction.md)
- [PRD-026 本地 Codex 摘要](./026-local-codex-summary.md)
