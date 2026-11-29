# 标签与分类

> 适用：新增文章时选标签/分类，或治理历史标签。
> 上游：`AGENTS.md` → 红线 5
> 最后核对：2026-11-29

## 1. 为什么要管大小写

Hexo 用标签原文生成目录名，大小写不同会被当成两个标签，产生 `/tags/Java/` 与 `/tags/java/`
两个内容不同的页面（内容重复、SEO 分散、本地文件系统冲突）。2026-11 已统一过一次，不要回退。

## 2. 标签大小写清单（强制）

| 标签 | 说明 |
| --- | --- |
| `Aria2` `Elasticsearch` `GitHub` `Hexo` `Maven` `Yarn` `Shadowsocks` | 官方产品名 |
| `Java` `JVM` `HTTP` `SSL` `VPS` | 技术缩写 |
| `MapReduce` `Markdown` | 官方拼写 |
| `Serializable` | Java 接口名 |

同一条 `tags:` 数组内不得重复同一标签。

## 3. 检查脚本

在 `source` 分支执行：

```bash
grep -h -E '^tags:' source/_posts/*.md \
  | sed -E 's/^tags:[[:space:]]*//' | tr -d '[]' | tr ',' '\n' \
  | sed 's/^[[:space:]]*//; s/[[:space:]]*$//' | grep -v '^$' \
  | sort | uniq -c \
  | awk '{c=$1;$1="";sub(/^ /,"");k=tolower($0);n[k]=n[k]" | "$0}; END{for(k in n){split(n[k],a,"|");if(length(a)>2) print k": "n[k]}}'
```

输出为空即合规。

## 4. 分类（`category_map`）

`categories` 是**单值字符串**，且必须是下列 key 之一，否则 URL 会变成中文编码：

| 分类 | URL 段 |
| --- | --- |
| 基础技术知识 | `basic-technical-knowledge` |
| 大数据技术知识 | `big-data-technical-knowledge` |
| 知识改变生活 | `knowledge-for-life` |
| 菜谱 | `cookbook` |
| 建站 | `building` |
| 游玩 | `have-for-fun` |
| 踩坑系列 | `series-of-fixbug` |
| Linux 命令系列 | `series-of-linux-cmd` |
| Hadoop 从零基础到入门系列 | `series-of-hadoop` |
| Android 逆向系列 | `series-of-reverse-for-android` |
| ItChat 系列 | `series-of-itchat` |
| 随笔 | `essay` |
| 语言学习 | `language-learning` |
| 算法 | `algorithm` |
| 其它 | `others` |

> 历史遗留「大数据基础知识」不在映射表内（仅 1 篇），**不要再新增**这类近似分类。

## 5. 中文标签

新增中文标签前先看 `_config.yml` 的 `tag_map`：没有映射会生成 URL 编码的中文路径。
技术类标签尽量用英文，中文标签只在没有合适译名时使用，并同步补 `tag_map`。
