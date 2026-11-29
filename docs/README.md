# 文档索引

本目录是仓库的规范库。`AGENTS.md` 只保留红线与路由，具体流程按需加载到这里。

> `docs/` 位于仓库根目录、不在 `source_dir`（`source/`）内，**不会被 Hexo 渲染或部署**。

## 文档地图

| 文档 | 解决什么问题 | 什么时候读 | 最后核对 |
| --- | --- | --- | --- |
| [`ops/environment.md`](ops/environment.md) | Node/fnm 切换、`npm ci`、lockfile、本地预览、macOS 大小写碰撞、代理 | 新机器配环境、切 Node、装依赖、`npm ci` 报错、本地检出 `master` 前 | 2026-11-29 |
| [`ops/build-deploy.md`](ops/build-deploy.md) | 分支模型、PR 评审规范、GitHub Actions、`master` 覆盖机制、发布与回滚 | 改 CI、发布、排查部署失败、需要回滚 | 2026-11-30 |
| [`ops/troubleshooting.md`](ops/troubleshooting.md) | 症状 → 原因 → 处理 速查表 | 构建/部署/环境报错，先查这里 | 2026-11-29 |
| [`content/writing.md`](content/writing.md) | 写作流程、两条轨道与审核闸门、front-matter 规范、正文结构、发布前自检 | 新写文章、修改文章元数据 | 2026-11-30 |
| [`content/drafts.md`](content/drafts.md) | 草稿目录、人工审核闸门、草稿→转正两段式流程、预览边界、`hexo publish` 的坑、老稿转正与曝光补偿 | 写草稿、把 `_drafts` 旧稿转正 | 2026-11-30 |
| [`content/taxonomy.md`](content/taxonomy.md) | 标签大小写强制清单、分类映射、检查脚本 | 新增/修改标签或分类前 | 2026-11-29 |
| [`backlog/todo.md`](backlog/todo.md) | 三项有意延后的待办（百度推送、旧标签 301、删 `.travis.yml`） | 规划下一步工作时 | 2026-11-29 |
| [`backlog/known-issues.md`](backlog/known-issues.md) | 已知但暂不处理的问题 | 看到 Dependabot 告警、想升级依赖前 | 2026-11-29 |

## 阅读路径

| 场景 | 顺序 |
| --- | --- |
| 第一次接手仓库 | `AGENTS.md` → `ops/environment.md` → `ops/build-deploy.md` |
| 写一篇新文章（含直接发 `_posts`） | `content/writing.md`（第 1、2、5 节 + 审核闸门）→ `content/taxonomy.md` → `ops/build-deploy.md`（发布段） |
| 把草稿转正 | `content/drafts.md`（第 2 节闸门 + 第 4 节与草稿 PR 衔接）→ `content/writing.md`（自检） |
| 改 CI / 部署 | `ops/build-deploy.md` → `ops/troubleshooting.md` |
| 线上出问题 | `ops/troubleshooting.md` → `ops/build-deploy.md`（回滚段） |

## 维护规则

1. **单一事实来源**：同一规则只写在最合适的一篇文档里，其他位置用链接指过去，不复制正文。
2. **改流程必须改文档**：调整构建、部署、标签、写作规则时，同一次提交内更新对应文档，并刷新「最后核对」日期。
3. **新增文档必须登记**：在本文件的地图里加一行，否则视为不存在。
4. **`AGENTS.md` 只放红线和路由**：任何超过 3 行的操作步骤都下沉到本目录。
5. **命令必须可执行**：文档里的命令要能在当前仓库直接跑通，不接受伪代码。
6. **动手前先同步**：任何改动之前 `git fetch origin --prune` 并确认基线是最新 `origin/source`；分支落后先 `rebase`，不要基于旧基线开 PR（详见 `AGENTS.md` 红线 12、`ops/build-deploy.md` 2.1）。
