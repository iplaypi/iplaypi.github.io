# 草稿与转正

> 适用：写草稿、预览草稿、把 `source/_drafts/` 里的旧稿转正。
> 上游：`AGENTS.md` → 红线 10（草稿审核闸门）
> 配套：[`writing.md`](writing.md)（front-matter）、[`../ops/build-deploy.md`](../ops/build-deploy.md)（发布）
> 最后核对：2026-11-30

## 1. 机制

| 项 | 实际情况 |
| --- | --- |
| 目录 | `source/_drafts/`（Hexo 的 `draft` layout） |
| 分支 | 确认前不建远程分支；确认后用 `draft-<文章id>`（PR base 选 `source`） |
| 配置 | `_config.yml` 里 `render_drafts: false` |
| 新建 | `npx hexo new draft "标题"` |
| 预览 | `npx hexo server --draft -p 4000` |
| 发布 | `npx hexo publish draft <文件名>`，或手工 `git mv` 到 `_posts/` |
| 是否上线 | **绝不会**。CI 只跑 `hexo generate`（不带 `--draft`） |

草稿默认**只存在本地工作区**。`source/_drafts/` 不会进 CI 产物，但只要 push 到公开仓库，任何人就能读取；因此审核前不 commit、不 push、不建 PR，也不得以「云端备份」为由推送草稿。

## 2. 人工审核闸门（强制）

> **适用范围**：仅文章草稿/未发布正文。更新 `AGENTS.md`、`docs/`、CI 配置等管理变更不走此闸门，按常规 PR 流程处理。

```text
本地草稿 → 本地预览 → 用户明确确认 → commit/push 草稿（draft-<id>）→ 合并草稿 PR
        → 转正（post-<id>，删除 _drafts 副本）→ 合并转正 PR
```

1. 新建或修改 `source/_drafts/` 后，先启动 `npx hexo server --draft -p 4000`，把预览地址和本次修改点交给用户。
2. 必须由用户明确表示「可以提交 / 没问题 / 发 PR」之类；沉默、只回复文章内容意见都不算确认。
3. 确认前：**不得 `git push`、不得创建远程分支、不得开 PR**；本地 commit 也先不做，保持工作区可改。
4. 用户确认后才 commit / push `draft-<id>` 并开 PR；Agent 仍不合并，由用户手动 Squash merge。
5. **确认后先提交草稿，把产出固定下来**：push 到 `draft-<id>`、产生远程提交，才算这次写作的交付凭证。不要跳过这一步直接转正，也不要只在本地改完就宣称完成。
6. **草稿 PR 合并之后才开转正 PR** `post-<id>`，且转正 PR 必须删除 `source/_drafts/` 下的同名文件，避免仓库长期留两份副本。做法见第 4 节「与草稿 PR 的衔接」。
7. 确认后若再改正文、标题或 front-matter，原确认失效，必须重新本地预览并再次确认。

> 原因：仓库和 `source` 分支都是公开的，未发布文章一旦 push 就等于公开。GitHub 不支持「公开仓库里单独隐藏某个分支」，详见 [`../ops/build-deploy.md`](../ops/build-deploy.md) 第 2 节。

## 3. 渲染边界

- `render_drafts: false` **不要改**。
- CI 只执行 `npx hexo generate`，`source/_drafts/` 永远进不了 `public/`。
- 预览必须显式加 `--draft`，否则看不到草稿。
- 预览地址同样由 `id` 决定。id 写成日期串会生成
  `Tue Mar 10 2020 00:35:36 GMT+0800 (China Standard Time).html` 这种路径
  （2026-11 实测 27/28 篇草稿如此），所以**草稿阶段就要把 `id` 定成 10 位**。

## 4. 转正（发布草稿）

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

转正同样受第 2 节闸门约束：先本地预览并取得用户确认，之后才 commit / push / 开 PR。然后按 [`writing.md`](writing.md) 第 4 节跑自检，再按 [`../ops/build-deploy.md`](../ops/build-deploy.md) 发布。

### 与草稿 PR 的衔接（必读）

草稿 PR 合并后，`source` 上已经有 `_drafts/<文件>.md`。此时直接开转正 PR 会踩两个坑：

1. 分支基于草稿 PR 之前的 `source`，diff 显示成「新增 `_posts` 文件」，看不出是转正；
2. 不删草稿，合并后仓库同时存在 `_drafts` 和 `_posts` 两份。

正确做法是先同步、再删除，让 git 识别成重命名（rename），diff 只剩 front-matter 的 `updated` 和转正说明：

```bash
git fetch origin source
git checkout post-<id>
git rebase origin/source                          # 跟上草稿 PR 的合并提交
git rm "source/_drafts/<文件>.md"                 # 删掉草稿副本
git commit --amend -m "post: <标题>（id <id>）"   # 并入转正提交
git push --force-with-lease origin post-<id>
```

预期结果：`git diff --name-status origin/source..HEAD` 输出一行 `R099`，例如

```text
R099  source/_drafts/ElasticSearch-自定义评分入门实践.md  source/_posts/ElasticSearch-自定义评分入门实践.md
```

> **反面案例（2026-11-30，id `2023030901`）**：草稿 PR #178 先合并，转正 PR #180 最初只基于草稿 PR 之前的 `source`，导致 PR 里看不到「转正」、草稿文件也没删；靠事后 `rebase + git rm` 才还原成一条干净的 `R099`。为避免跨两个 PR 反复修补，也可以按第 2 节第 6 条**先把草稿 PR 合并干净，再动转正**。

## 5. 老稿转正的曝光补偿（强制）

保留旧 `date` 后，这篇文章在 `/`（`index_generator.order_by: -date`，每页 10 篇）、`/archives/`、
分类页、标签页、`/atom.xml`（只取最近 20 篇）都不会靠前；站内搜索和 sitemap 不受影响。

因此老稿转正**至少**做一项：

1. 正文开头加时间说明：`> 本文初稿写于 2017 年 10 月，2026 年 11 月整理后发布。`
2. 写一篇当天日期的「整理说明」文章，列出本批转正的老稿并加链接；
3. 从相关的新文章内链过去。

**一次转正 ≥ 3 篇时，第 2 项为必做**，否则首页看起来像停更。

## 6. 现有 28 篇草稿的处置原则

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
