# 📈 项目活跃需求与进度 (Active PRDs)

本项目采用“需求驱动开发”模式。下表是当前正在进行的特性：

- [x] **PRD-001: Logto 极简集成** ([001-logto-auth.md](./001-logto-auth.md))
- [x] **PRD-002: 上传及管理图书** ([002-book-upload.md](./002-book-upload.md)) — 已支持 Modal 上传、R2 存储及删除管理
- [x] **PRD-003: EPUB 结构解析** ([003-epub-indexing.md](./003-epub-indexing.md)) — 已打通 R2 元数据提取与 TOC 索引生成
- [x] **PRD-004: 网页文章采集与 D1 存储** ([004-web-article-collection.md](./004-web-article-collection.md)) — 已支持自动抓取、R2 持久化与状态轮询
- [x] **PRD-005: 阅读器平行路由与拦截布局** ([005-reader-routing-overlay.md](./005-reader-routing-overlay.md)) — 已实现无损状态切换与 URL 自动同步
- [x] **PRD-006: 采集文章阅读渲染** ([006-render-article-reader.md](./006-render-article-reader.md)) — **[Phase 1]** 已实现内容拉取、安全清洗与前端自动填充
- [x] **PRD-007: AI 内容总结与滚动同步高亮** ([007-ai-summary-highlighting.md](./007-ai-summary-highlighting.md)) — 已实现高性能 Scrollspy、点击跳转锁及 Store 逻辑重构
- [x] **PRD-008: 逐句逐词朗读高亮** ([008-sentence-highlighting.md](./008-sentence-highlighting.md)) — 已实现双层联动高亮系统、TTS 接力朗读及键盘快捷键导航
- [x] **PRD-009: 朗读模式切换** ([009-speech-modes.md](./009-speech-modes.md)) — 已实现三种调度模式与跨闭包陈旧值修复
- [x] **PRD-010: MediaSession 系统级媒体控制** ([010-mediasession-integration.md](./010-mediasession-integration.md)) — 已实现静音保活与系统锁屏媒体控制
- [x] **PRD-011: 图书 EPUB 实时提取与渲染** ([011-render-book-reader.md](./011-render-book-reader.md)) — 已实现实时图片流代理、R2 异步回填与骨架屏优化
- [x] **PRD-012: 章节翻页导航** ([012-chapter-pager-navigation.md](./012-chapter-pager-navigation.md)) — 已实现在 Speecher 控制台深度集成的章节双向导航功能
- [x] **PRD-013: 多级 HTML 清洗与排版精美化** ([013-multi-stage-html-cleaning.md](./013-multi-stage-html-cleaning.md)) — 已实现四阶段清洗管道、智能引文朗读跳过及精准高亮补丁
- [x] **PRD-014: 摘要手动同步重刷新** ([014-manual-summary-regeneration.md](./014-manual-summary-regeneration.md)) — 已实现基于 R2 正文利旧的同步重刷机制
- [x] **PRD-015: 图片文本 OCR 提取** ([015-image-ocr-extraction.md](./015-image-ocr-extraction.md)) — 已完成
- [x] **PRD-016: 粘贴文本创建文章支持** ([016-article-text-upload.md](./016-article-text-upload.md)) — 已完成
- [x] **PRD-017: 通用 SpeechBox 组件** ([017-generic-speech-box.md](./017-generic-speech-box.md)) — 已完成首版
- [ ] **PRD-018: Markdown 前缀文章导入** ([018-markdown-article-import.md](./018-markdown-article-import.md)) — 待实现
- [ ] **PRD-019: 粘贴图片创建文章 MVP** ([019-article-image-ocr-upload.md](./019-article-image-ocr-upload.md)) — 待实现
- [ ] **PRD-020: 自定义总结管理** ([020-custom-summary-management.md](./020-custom-summary-management.md)) — 待规划
- [ ] **PRD-021: Demo 用户资源限制与功能隔离** ([021-demo-user-resource-guard.md](./021-demo-user-resource-guard.md)) — 待实现
- [x] **PRD-022: EPUB 句子级续读与句子定位** ([022-epub-summary-bookmark.md](./022-epub-summary-bookmark.md)) — 已完成
- [x] **PRD-023: 英文语音朗读** ([023-english-tts.md](./023-english-tts.md)) — 已完成首版
- [ ] **PRD-024: Markdown 结构化摘要** ([024-markdown-structural-summary.md](./024-markdown-structural-summary.md)) — 已实现，待浏览器验收
- [x] **PRD-025: Markdown 图片地址推断与占位** ([025-markdown-image-resolution.md](./025-markdown-image-resolution.md)) — 已实现，Worker 回归验收通过
- [ ] **PRD-026: AI 地图示意图片** ([026-ai-map-image.md](./026-ai-map-image.md)) — 待实现
- [ ] **PRD-027: 本地 Codex 摘要** ([027-local-codex-summary.md](./027-local-codex-summary.md)) — 首版已实现，待真实 Codex 端到端验收
---
*注：本文件由 Agent 动态维护，详细任务请点击 PRD 查看。*
