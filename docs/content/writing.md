# 文章写作规范

> 适用：新写文章、修改文章元数据、发布前自检。
> 上游：`AGENTS.md` → 红线 6、10
> 配套：[`taxonomy.md`](taxonomy.md)（标签/分类）、[`drafts.md`](drafts.md)（草稿与审核闸门）、[`../ops/build-deploy.md`](../ops/build-deploy.md)（发布）
> 最后核对：2026-11-30

## 1. 两条写作轨道

| 场景 | 命令 | 落盘目录 | 何时上线 |
| --- | --- | --- | --- |
| 一次写完、当天发 | `npx hexo new post "标题"` | `source/_posts/` | 合并到 `source` 后才上线 |
| 需要多天打磨 / 先攒素材 | `npx hexo new draft "标题"` | `source/_drafts/` | ❌ 草稿 PR 永不上线，须转正到 `_posts` 才上线 |

判据：**预计不能在一次提交内定稿的，一律先建 draft**，流程见 [`drafts.md`](drafts.md)。

**两条轨道都受审核闸门约束**：push 不等于上线。`_posts` 里的新文章同样是「尚未公开的文章」，必须先本地预览、取得用户明确确认，才可 commit / push / 开 PR。规则见 [`drafts.md`](drafts.md) 第 2 节。

```text
写 _posts → hexo server -p 4000 本地预览 → 用户明确确认 → commit/push post-<id> → PR → 合并后上线
```

生成文件后统一重命名为连字符风格，避免空格和 ASCII 冒号：

```bash
git mv "source/_posts/Elasticsearch 慢查询排查思路.md" \
       "source/_posts/Elasticsearch-慢查询排查思路.md"
```

## 2. front-matter 规范（核心）

```yaml
---
title: es-hadoop 读取中文字段丢失问题
id: 2017102301
date: 2017-10-23 19:30:07
updated: 2026-11-29 10:30:00
categories: 大数据技术知识
tags: [Elasticsearch, Hadoop]
keywords: es-hadoop,中文字段,Elasticsearch
---
```

| 字段 | 规则 |
| --- | --- |
| `date` | **保留原写作日期**：文章首次成文的时间。发布、搬家、补图、改错别字都不动；只有整篇重写才改。 |
| `id` | 必须是 **10 位纯数字**：`YYYYMMDD` + 两位当日序号（`01`、`02`…）。**日期部分必须与 `date` 同一天**。`id` 决定永久 URL `/<id>.html`，发布后不可更改。 |
| `updated` | **实际发布 / 实质修订时间**：转正当天设为当天，后续有内容级修改再更新。 |
| `categories` | 单值字符串（不是数组），且必须是 `_config.yml` 中 `category_map` 的 key。 |
| `tags` | YAML 数组，遵守 [`taxonomy.md`](taxonomy.md) 的大小写规范；同一条 `tags:` 内不得重复。 |
| `keywords` | 英文逗号分隔，通常与 tags 对齐。 |

三条硬约束：

1. `id` 必须是 10 位纯数字。`scaffolds/post.md` 与 `scaffolds/draft.md` 里的 `id: {{ date }}` 渲染出来是
   `2026-11-29 10:30:00` 这种日期串，**生成后必须手工改掉**。否则会生成
   `Tue Mar 10 2020 00:35:36 GMT+0800 (China Standard Time).html` 这类 URL。
2. `id` 的 `YYYYMMDD` 必须等于 `date` 的日期。老稿转正沿用当年预分配的 id（如 `2017102301`），**不要重新分配成今年的号**。
3. `id` 全站唯一；同一天多篇用 `01` / `02` 递增。

**为什么保留原写作日期**：

- `date` 的语义是「成文时间」，`updated` 是「维护时间」，两者不混用；
- 老稿的归档位置才符合史实；
- 主题当前 `post_meta.updated_at: false`，读者只看到 `date`；
- 代价是首页、归档、标签页、Atom 都不会给它好位置，必须做曝光补偿，见 [`drafts.md`](drafts.md) 第 5 节。

## 3. 正文结构

`<!-- more -->` **必须写**（现有 145/145 篇都有，首页摘要靠它截断）：

```markdown
一两句话说清背景和这篇解决什么问题。

<!-- more -->

# 背景 / 问题现象

# 原因分析

# 解决方案

# 验证结果

# 注意事项

# 参考资料
```

格式约定：

- 章节用 `#`，子节用 `##`；主题已开 TOC 自动编号，**不要手写目录**。
- 代码块必须标语言：```` ```bash ````、```` ```java ````、```` ```sql ````、```` ```json ````。
- 中英文之间加空格（`Doris 的 Stream Load`），与现有文风一致。
- 报错原文、日志用代码块或行内 code，不要贴成正文。

### 按文章类型选骨架

| 类型 | 章节 |
| --- | --- |
| 故障排查（最常用） | 问题现象 → 环境与版本 → 排查过程 → 根因分析 → 解决方案 → 验证结果 → 注意事项 → 参考资料 |
| 教程 / 实战 | 背景与目标 → 思路分析 → 环境准备 → 实现步骤 → 完整示例 → 常见问题 → 总结 → 参考资料 |
| 原理解析 | 一句话结论 → 背景知识 → 核心机制 → 源码/流程图 → 实践验证 → 适用边界 → 参考资料 |

篇幅参考：现有正文多在 1.5k–7k 字符；低于 500 字符基本等于提纲，不建议单独发布。

### 图片

`post_asset_folder: false`，**不支持文章同名资源目录**。现有图片全部走图床仓库：

```markdown
![描述](https://raw.githubusercontent.com/iplaypi/img-playpi/master/img/20261129-01.png)
```

- 先把图 push 到 `iplaypi/img-playpi` 的 `img/` 下，再引用 raw 链接。
- 不要用本地相对路径、临时 CDN、蓝湖链接。
- `source/images/` 只放站点公共资源（logo、favicon、收款码）。

## 4. 发布前自检

```bash
# 1) id 是 10 位、且与 date 同日（逐篇检查）
for f in source/_posts/*.md; do
  id=$(grep -m1 '^id:' "$f" | sed 's/id:[[:space:]]*//')
  dt=$(grep -m1 '^date:' "$f" | sed 's/date:[[:space:]]*//' | cut -c1-10 | tr -d '-')
  [ "${#id}" -eq 10 ] && [ "${id:0:8}" = "$dt" ] || echo "不规范: $f (id=$id date=$dt)"
done

# 2) id 查重
grep -h '^id:' source/_posts/*.md | sort | uniq -d

# 3) 标签大小写重复（脚本见 taxonomy.md，输出为空才合规）

# 4) 残留批注
grep -rnE '待整理|优化待整理|TODO|发表在早期' source/_posts/<你的文章>.md

# 5) 摘要分隔符必须存在（输出 1）
grep -c '<!-- more -->' source/_posts/<你的文章>.md
```

## 5. 发布

分支用 `post-<id>`（`<id>` 为 front-matter 里的 10 位 id），PR base 选 `source`。

发布前顺序固定：**第 4 节自检 → 本地预览 → 用户明确确认 → commit / push → 开 PR**。跳过确认直接 push，等同把未定稿内容公开到线上候选分支（规则见 [`drafts.md`](drafts.md) 第 2 节）。

合并后文章会自动出现在 `/guide/`，清单由 `scripts/guide-list.js` 在构建时生成，无需手工维护。
提交、推送、等 CI、验证产物、回滚，全部见 [`../ops/build-deploy.md`](../ops/build-deploy.md)。
