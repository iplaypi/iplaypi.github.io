# 草稿与转正

> 适用：写草稿、预览草稿、把 `source/_drafts/` 里的旧稿转正。
> 上游：`AGENTS.md` → 红线 6
> 配套：[`writing.md`](writing.md)（front-matter）、[`../ops/build-deploy.md`](../ops/build-deploy.md)（发布）
> 最后核对：2026-11-29

## 1. 机制

| 项 | 实际情况 |
| --- | --- |
| 目录 | `source/_drafts/`（Hexo 的 `draft` layout） |
| 分支 | `draft-<文章id>`（PR base 选 `source`） |
| 配置 | `_config.yml` 里 `render_drafts: false` |
| 新建 | `npx hexo new draft "标题"` |
| 预览 | `npx hexo server --draft -p 4000` |
| 发布 | `npx hexo publish draft <文件名>`，或手工 `git mv` 到 `_posts/` |
| 是否上线 | **绝不会**。CI 只跑 `hexo generate`（不带 `--draft`） |

草稿可以随时 commit / push 当云端备份（提交前缀 `draft:`），不会影响线上。

## 2. 渲染边界

- `render_drafts: false` **不要改**。
- CI 只执行 `npx hexo generate`，`source/_drafts/` 永远进不了 `public/`。
- 预览必须显式加 `--draft`，否则看不到草稿。
- 预览地址同样由 `id` 决定。id 写成日期串会生成
  `Tue Mar 10 2020 00:35:36 GMT+0800 (China Standard Time).html` 这种路径
  （2026-11 实测 27/28 篇草稿如此），所以**草稿阶段就要把 `id` 定成 10 位**。

## 3. 转正（发布草稿）

转正分支用 `post-<文章id>`。

### 方式 A：`npx hexo publish draft <文件名或唯一前缀>`

Hexo 3.9 的 `Post.prototype.publish` 实际行为（已读源码确认）：

1. 读取草稿后用 **scaffold 重新渲染 front-matter**，`id` 被 `{{ date }}` 覆盖成日期串 → **必须手工改回 10 位**；
2. `date` 保留草稿中的原值（符合「保留原写作日期」）；
3. 原草稿文件被 `unlink` 删除（在 git 里，可恢复）；
4. `categories` / `tags` / `keywords` 只有在草稿里已填写时才会被带入。

### 方式 B：手工移动（更可控，批量转正推荐）

```bash
git mv source/_drafts/<文件>.md source/_posts/<文件>.md
# 再编辑 front-matter 的 id / updated / categories / tags
```

手工方式不会重渲染 scaffold，front-matter 原样保留，只需补 `id` 与 `updated`。

### 转正后立即核对

```bash
sed -n '1,12p' source/_posts/<文件>.md
```

然后按 [`writing.md`](writing.md) 第 4 节跑自检，再按 [`../ops/build-deploy.md`](../ops/build-deploy.md) 发布。

## 4. 老稿转正的曝光补偿（强制）

保留旧 `date` 后，这篇文章在 `/`（`index_generator.order_by: -date`，每页 10 篇）、`/archives/`、
分类页、标签页、`/atom.xml`（只取最近 20 篇）都不会靠前；站内搜索和 sitemap 不受影响。

因此老稿转正**至少**做一项：

1. 正文开头加时间说明：`> 本文初稿写于 2017 年 10 月，2026 年 11 月整理后发布。`
2. 写一篇当天日期的「整理说明」文章，列出本批转正的老稿并加链接；
3. 从相关的新文章内链过去。

**一次转正 ≥ 3 篇时，第 2 项为必做**，否则首页看起来像停更。

## 5. 现有 28 篇草稿的处置原则

当前 `source/_drafts/` 共 28 篇（2016–2020），最后一次提交是 2021-07-07：

- 转正前先按 [`writing.md`](writing.md) 补全 `id` / `updated` / `categories` / `tags`；
- 正文少于 500 字符的 12 篇视为提纲，不单独发布，合并成一篇「早年零散踩坑记录」；
- 正文开头残留的 `2020010301`、`2019022801`、`大数据技术知识` 等，是当年预分配的 id / 分类，按规范落位后从正文删除；
- 标注「优化待整理」「发表在早期的时间点上。」的，先补完内容再发。

篇幅分布（2026-11 统计）：

| 档位 | 数量 | 示例 |
| --- | --- | --- |
| 较完整（>2000 字符） | 5 | es-hadoop 中文字段丢失（7KB）、HDFS BlockReaderFactory（6KB）、HDFS EOF（3.8KB） |
| 半成品（500–2000） | 11 | Docker too many links、ES 集群管理基础、DateTimeFormatter、SimpleDateFormat |
| 空壳/提纲（<500） | 12 | MySQL 窗口函数（106 字符）、Java BOM（219）、ItChat 头像拼字（217） |
