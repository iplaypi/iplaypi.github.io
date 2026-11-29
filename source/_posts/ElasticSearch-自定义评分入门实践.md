---
title: ElasticSearch 自定义评分入门实践
id: 2023030901
date: 2023-03-09 21:30:00
updated: 2026-11-30 00:36:34
categories: 大数据技术知识
tags: [Elasticsearch, function_score, ranking]
keywords: Elasticsearch,function_score,自定义评分,相关性排序
---


> 本文初稿写于 2023 年 3 月，2026 年 11 月整理后发布。

业务搜索里，Elasticsearch 自带的评分能回答「这段文本有多相关」，但回答不了「哪条内容更值得优先展示」。同一个关键词下，国家级站点的报道和普通站点的转载，相关分可能差不多；互动量高的内容，也不会因为「更受关注」而获得额外权重。

本文记录一次自定义评分查询的落地实践：先拆解 ES 的基础评分，再用 `function_score` 叠加站点等级、内容类型、互动量等业务信号，最后用 `explain` 接口核对每一分的来源。文中的索引名、站点和文档示例均做了脱敏，权重数值仅用于说明结构。


<!-- more -->


# 背景


只依赖 `match_phrase` 的相关性排序，会碰到两个问题：

1. 高权重站点的内容不一定排在前面，业务上希望「更可信的来源」优先；
2. 互动量、内容类型（PGC/UGC）这些信号没有参与排序。

于是我们在基础相关性之上，增加一层可控的自定义评分，目标有三个：

- 不破坏原有相关性，自定义分只做微调；
- 能按网站分类（新闻、问答、微博、小红书、微信）配置不同权重；
- 可解释，每一分的来源能用 `explain` 对上。


# 整体思路


最终评分可以概括为一个乘法：

```
最终评分 = ES 基础评分 × 自定义评分
```

- **ES 基础评分**：查询块命中的 TF、IDF、boost 汇总；
- **自定义评分**：多个评分函数的加权求和，整体控制在 `0.35 ~ 2.65` 之间；
- 两者相乘对应 `boost_mode: multiply`，函数之间相加对应 `score_mode: sum`。

这样设计的好处是：自定义分只在「已经相关」的结果里做排序微调，不会把完全不相关的文档顶上来。


# ES 基础评分是怎么算的


ES 5.x 起默认的相似度算法是 BM25，核心仍然是 TF-IDF 的变体。理解这两项，才能知道后面的自定义分该给多大。


## TF（词频）


```
tfNorm = (freq * (k1 + 1))
       / (freq + k1 * (1 - b + b * fieldLength / avgFieldLength))
```

- `freq`：分词 term 在当前文档字段中出现的次数；
- `fieldLength`：当前字段的长度；
- `avgFieldLength`：所在分片内该字段的平均长度；
- `k1`：默认 `1.2`，控制词频饱和速度；
- `b`：默认 `0.75`，控制字段长度的影响程度。

词频不是越高越好，`k1` 会让它逐步饱和；字段越长，单个 term 的权重会被稀释，这就是 `b` 的作用。


## IDF（逆文档频率）


```
idf = log(1 + (docCount - docFreq + 0.5) / (docFreq + 0.5))
```

- `docCount`：数据所在分片的文档数；
- `docFreq`：包含该 term 的文档数。

注意这是**分片级统计**，不是全索引统计。分片数变化、数据量变化都会让同一个词的分值产生小幅波动。


## boost


`boost` 是查询块的系数，作用在 TF × IDF 之后：

- `must` 里的关键词查询块设为 `2`；
- `should` 里的查询块设为 `1`。

它影响的是「这一块查询命中后，能贡献多少基础分」，不改变是否命中。


# 自定义评分的设计


## 设计原则


自定义评分由若干条规则累加而成，每条规则都做成一个 `function`：

- **固定底分**：每个网站分类有一个固定分，只要数据属于该分类就一定拿到；
- **增量项**：站点等级、内容类型（PGC）、互动量/点赞数，按命中情况加分；
- **总量可控**：整体区间控制在 `0.35 ~ 2.65`，避免盖过基础相关性；
- **分类差异**：新闻分类整体目标分值更高，其它分类接近 1 分。

## 示例权重


下面是一版示例配置，线上会按业务目标调整：

| 网站分类 | 固定分 | 站点 / 类型 | 互动 / 点赞 | 说明 |
| --- | --- | --- | --- | --- |
| 新闻 | 1.05 | 国家级 `1.4`、地方级 `0.7` | 互动量 `0.2`（log2p） | 目标区间 1.05 ~ 2.65 |
| 问答 | 0.35 | 知乎站点 `0.35`、PGC `0.2` | 点赞 `0.1`（log2p） | 目标 1 分 |
| 微博 | 0.35 | PGC `0.5` | 点赞 `0.15`（log2p） | 目标 1 分 |
| 小红书 | 0.35 | PGC `0.5` | 点赞 `0.15`（log2p） | 目标 1 分 |
| 微信 | 0.35 | PGC `0.5` | 点赞 `0.15`（log2p） | 目标 1 分 |

固定分是必得项，其余按实际命中累加。比如一篇国家级站点的新闻，固定分 1.05 + 站点分 1.4，已经接近 2.45；再叠加互动量，才会逼近区间上限。


## 互动量为什么要用 log2p


互动量的长尾非常明显：大多数内容是个位数，少数爆款能到几万。如果直接相乘，头部内容会把分数拉到不可控的量级。

`field_value_factor` 提供了 `modifier`，其中 `log2p` 表示对 `value + 2` 取以 2 为底的对数，能把长尾压平：

```json
{
  "filter": { "match_all": {} },
  "weight": 0.2,
  "field_value_factor": {
    "field": "interaction_cnt",
    "factor": 0.00001,
    "missing": 0,
    "modifier": "log2p"
  }
}
```

- `factor` 用来控制整体量级，示例里取 `0.00001`；
- `missing: 0` 处理没有该字段的文档；
- `weight` 再乘一次，决定这一项在总分里的占比。


# 查询实现


## function_score 结构


下面是一个裁剪过的查询示例，只保留和评分相关的部分。示例用 `site_level` 代替线上真实的站点名单，实际会按站点清单做 `terms` 过滤：

```json
{
  "size": 3,
  "query": {
    "function_score": {
      "query": {
        "bool": {
          "must": [
            {
              "range": {
                "publish_timestamp": {
                  "from": "20230307000000",
                  "to": "20230407000000",
                  "format": "yyyyMMddHHmmss",
                  "time_zone": "+08:00"
                }
              }
            },
            { "terms": { "sentiment": ["1", "0", "-1"] } },
            { "terms": { "site_id": ["3"] } },
            { "range": { "content_len": { "from": 500, "to": 15000 } } },
            {
              "bool": {
                "should": [
                  { "match_phrase": { "content": { "query": "示例品牌", "boost": 2.0 } } },
                  { "match_phrase": { "title": { "query": "示例品牌", "boost": 2.0 } } }
                ],
                "minimum_should_match": 1
              }
            }
          ],
          "should": [
            { "match": { "content": { "query": "示例品牌发布会", "boost": 1.0 } } }
          ]
        }
      },
      "functions": [
        {
          "filter": { "term": { "site_id": "3" } },
          "weight": 0.7
        },
        {
          "filter": { "match_all": {} },
          "weight": 0.2,
          "field_value_factor": {
            "field": "interaction_cnt",
            "factor": 0.00001,
            "missing": 0,
            "modifier": "log2p"
          }
        },
        {
          "filter": { "terms": { "site_level": ["national"] } },
          "weight": 1.4
        },
        {
          "filter": { "terms": { "site_level": ["local"] } },
          "weight": 0.7
        }
      ],
      "score_mode": "sum",
      "boost_mode": "multiply"
    }
  }
}
```

## 关键参数


| 参数 | 取值 | 作用 |
| --- | --- | --- |
| `score_mode` | `sum` | 多个 function 的分数相加，得到自定义总分 |
| `boost_mode` | `multiply` | 自定义总分与 ES 基础分相乘 |
| `max_boost` | 默认 `FLT_MAX` | 限制函数分上限，需要时显式设置 |
| `weight` | 浮点数 | 直接乘在函数分上，不会被归一化 |

`weight` 和查询里的 `boost` 不是一回事：`boost` 会被 ES 归一化，`weight` 不会，所以业务权重更适合放在 `weight` 里。


# 查询语句拆解


## must 语句块


必须满足的条件，既过滤数据，也直接产生 ES 基础分：

- **发表时间**：`range` 指定时间范围，格式 `yyyyMMddHHmmss`，时区 `+08:00`；
- **情感**：`terms` 指定 `1/0/-1`，按需调整；
- **网站分类**：`terms` 指定 `site_id`，例如新闻、问答；
- **正文长度**：`range` 限制在 `500 ~ 15000`，过滤掉过短和超长文本；
- **关键词**：`match_phrase` 同时匹配 `content` 和 `title`，多字段用 `should` 包一层并指定 `minimum_should_match=1`，外层 boost 设为 `2`。

## should 语句块


可选满足的条件，命中就加分：

- 关键词的 `match_phrase` 查询，boost 设为 `1`；
- 在没有 `must` 条件时，`minimum_should_match` 取「关键词个数 / 2 向上取整」，避免只命中一个无关词就返回。

## must_not 语句块


过滤条件，命中即排除，**不返回也不参与评分**：

- 垃圾站点、垃圾作者；
- 营销广告，`is_ad = 1`；
- 敏感词，匹配 `content` 和 `title`。

## 附加语句：低分兜底


为了在结果很少时多返回一些「弱相关」数据，额外加了一层 `match` 查询：

- 把关键词去掉表达式符号后再匹配一次；
- boost 设为 `0.01 × 1 / 字符个数`；
- 与 `match_phrase` 同级放在 `should` 里。

例如关键词文本有 8 个字符，boost 就是 `0.00125`：

```json
{
  "bool": {
    "should": [
      { "match": { "content": { "query": "示例品牌发布会", "boost": 0.00125 } } },
      { "match": { "title": { "query": "示例品牌发布会", "boost": 0.00125 } } }
    ],
    "minimum_should_match": 1
  }
}
```

这一层产生的分数不超过 `0.1`，正常结果足够时不会影响排序；只有在结果不足时，才会把这些低分数据带出来。


# 用 explain 验证评分


`explain` 接口可以解释某条文档为什么得到这个分数，适合核对权重是否按预期生效：

```json
GET /demo-post-index/_explain/1
{
  "query": {
    "match": { "title": "示例品牌" }
  }
}
```

也可以直接在搜索请求里加 `"explain": true`。返回结果会逐层列出：

- `idf` 的 `docFreq`、`docCount`；
- `tfNorm` 的 `freq`、`k1`、`b`、`fieldLength`、`avgFieldLength`；
- 各层 `boost` 的乘积关系。

排查时重点看两件事：基础分是否主要来自预期的查询块，以及 `function_score` 的自定义分是否落在设计区间内。


# 注意事项


1. **权重是业务参数，不是算法真理**。上线前最好做人工评估或 A/B，别只看分数高低。
2. **自定义分范围要可控**。乘法模型下，自定义分翻倍等于整体翻倍，区间一旦失控就会盖过相关性。
3. **`must_not` 不参与评分**。它只负责过滤，别指望用它调整排序。
4. **分片会影响 IDF**。`docCount`、`docFreq` 都是分片级统计，跨索引直接比较分数要谨慎。
5. **字段长度和分词器影响很大**。长文本建议截断或拆字段，否则 TF 会被稀释。
6. 文中的索引名、站点、文档和权重均为示例，实际配置以业务为准。


# 参考资料


- [Function score query（Elasticsearch 6.8）](https://www.elastic.co/guide/en/elasticsearch/reference/6.8/query-dsl-function-score-query.html)
- [Explain API（Elasticsearch 6.8）](https://www.elastic.co/guide/en/elasticsearch/reference/6.8/search-explain.html)
- [Practical BM25 - Part 2: The BM25 Algorithm and its Variables](https://www.elastic.co/blog/practical-bm25-part-2-the-bm25-algorithm-and-its-variables)
