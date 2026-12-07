# PRD-025 Markdown 图片地址推断与占位

> 状态：已实现，Worker 回归验收通过

## 背景与目标

用户从网页复制 Markdown 时，图片可能只带 `/images/diagram.png` 这样的相对路径。粘贴导入只接收正文，原网页地址通常缺失。现有 Worker 在清洗 Markdown 时删除无法解析为绝对 HTTP(S) URL 的图片，阅读时看不到图片原本的位置。

导入时按已知站点的路径规则补全图片地址。无法补全时在原文位置显示图片占位，让读者知道这里有一张图。

## 图片处理规则

1. 保留已有的绝对 HTTP(S) 图片地址。
2. 对相对图片地址按顺序尝试规则。每条规则使用正则匹配原地址，替换模板可引用捕获组。采用第一条成功生成有效绝对 HTTP(S) URL 的规则。
3. 规则集中维护在 Worker 的 `book-worker/src/utils/markdown.ts` 中，以有类型的数组定义。首条规则覆盖 Swift 官方手册的图片路径。规则变更随 Worker 部署生效。
4. 没有有效结果时，在原位置显示「🖼 图片地址无法解析」。有非空 `alt` 时附上描述，并按纯文本处理。占位应保持可见，跳过分句、朗读和摘要提取。
5. 最终图片地址仍受 Markdown HTML 清洗规则约束。无效或不支持的地址使用占位，且不作为图片源输出。导入时无需请求图片即可完成地址推断。

Swift 官方手册规则示例：

```ts
{
  pattern: /^(\/latest\/images\/org\.swift\.tspl\/[^?#]+\.png)$/,
  replacement: 'https://docs.swift.org$1',
}
```

例如，`/latest/images/org.swift.tspl/initializerDelegation01@2x.png` 会补全为 `https://docs.swift.org/latest/images/org.swift.tspl/initializerDelegation01@2x.png`。

## 实施与验收

- [x] **定义规则模块**。加入 Swift 规则，验证捕获组替换及多条规则的优先顺序。
- [x] **接入 Markdown 导入**。在 Worker 生成正文 HTML 时补全图片地址或生成占位，沿用阅读器现有 HTML 渲染入口。
- [x] **回归验证**。完整导入用户提供的 Swift 官方手册《Initialization》Markdown，确认 8 张图片都按原顺序生成绝对 URL。自动化测试覆盖已有绝对地址、无匹配路径、替换结果无效、缺少 `alt` 和不支持的协议，并核对正文 HTML 中占位的位置、相邻句子 ID 和结构化摘要。

首版只修改 Worker。阅读器对远程图片加载失败的专门提示可作为后续增强。已生成的正文如需恢复图片或显示占位，需要用保存的 Markdown 原文重新生成。

## 相关需求

- [PRD-018 Markdown 前缀文章导入](./018-markdown-article-import.md)
- [PRD-024 Markdown 结构化摘要](./024-markdown-structural-summary.md)
