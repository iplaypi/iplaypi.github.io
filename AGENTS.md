# AGENTS.md — iplaypi.github.io

个人博客 <https://www.playpi.org>，Hexo 3.9.0 + NexT，GitHub Pages。
本文件是**入口和红线清单**，不是手册。操作细节在 `docs/`，按路由表按需读取。

## 红线（每次会话都适用）

1. **只在 `source` 分支工作**。`master` 是 CI 产物，由 Actions 每次强推覆盖；禁止本地编辑、提交、checkout。
2. **不升级、不新增依赖**。Hexo 3.9 / `hexo-fs` 0.2.x / 2019 工具链，升级会连锁破坏主题渲染。
3. **依赖只用 `npm ci`**，禁止 `npm install`；`package-lock.json` 只允许 `registry.npmjs.org` 形态的 URL。
4. **Node 版本**：预览用 16，构建用 10.24.1；Node 16 下禁止 `hexo generate`（产物全 0 字节）。
5. **标签大小写**：`Aria2` `Elasticsearch` `GitHub` `Hexo` `Java` `JVM` `HTTP` `SSL` `VPS` `MapReduce` `Markdown` `Maven` `Yarn` `Shadowsocks` `Serializable`。禁止 `/tags/Java/` 与 `/tags/java/` 并存。
6. **文章 front-matter**：`id` 必须是 10 位数字且 `YYYYMMDD` 与 `date` 同日；`date` 保留原写作日期，`updated` 记发布/修订时间。
7. **不 checkout `master`**：macOS 大小写不敏感，`tags/Java` 与 `tags/java` 会互相覆盖，`git add -A` 会污染线上。
8. **不碰 `.travis.yml`**：已失效，仅作历史留存；CI 改动只在 `.github/workflows/` 下。
9. **变更默认走 PR 合入 `source`**：base 固定 `source`（不是 `master`），Squash 合并后删除分支；合并即触发构建。分支名：管理规范 `update_agents`、草稿 `draft-<文章id>`、发文 `post-<文章id>`、其他 `other-<主题>`。
10. **草稿/未发布文章先本地预览，人工确认后才 push/PR**（「未发布文章」含直接写在 `_posts/` 里的新文章，push ≠ 上线）：审核前内容只留本地（草稿在 `source/_drafts/`，直接成文的在 `source/_posts/`）；先本地预览（`npx hexo server --draft -p 4000`，`_posts` 新文章可省略 `--draft`）并取得用户明确确认，才可 commit/push 并开 PR。确认前禁止 `git push`、禁止建远程分支、禁止 PR；确认后正文再改，须重新确认。确认通过后先提交把产出固定：草稿轨道 push `draft-<id>`，其 PR 合并后再开 `post-<id>` 转正（须删 `_drafts` 副本）；直接成文轨道直接 push `post-<id>` 开 PR。**仅约束文章内容；更新 `AGENTS.md`、`docs/`、CI 等管理变更照常走 PR。**细节见 `docs/content/drafts.md` 第 2、4 节。
11. **PR 后即时通知，不合并、不跟踪部署**：创建 PR 后立即把链接发给用户并停止；**不执行合并**（API、网页、auto-merge 都不行），由用户审阅后手动合并；不轮询 `master`、不等待 Actions 完成，除非用户明确要求。
12. **每次动手前先同步**：任何写操作（改文件、建分支、提交、开 PR）之前，先 `git fetch origin --prune`，确认当前基线是最新 `origin/source`；本地落后就 `pull` / `rebase` / 重建分支，**禁止基于旧基线改代码或开 PR**。

发布 = PR 合入 `source`；回滚 = `git revert` 开 PR 合入。任何情况下都不直接改 `master`。

## 项目速览

| 项 | 值 |
| --- | --- |
| 站点 | <https://www.playpi.org>（`CNAME` 自定义域名） |
| 框架 | Hexo 3.9.0 + NexT（`themes/next`） |
| 构建 | GitHub Actions：`ubuntu-22.04` + Node `10.24.1` + `npm ci` + `hexo generate` |
| 分支 | `source`（唯一可编辑）/ `master`（自动生成的部署产物） |
| 内容 | `source/_posts/` 145 篇；`source/_drafts/` 28 篇草稿（不部署） |
| URL | `permalink: :id.html`，`id` 为 10 位数字 |
| 文档 | `docs/`（本文件的路由目标，不会被 Hexo 发布） |

## 文档路由

| 你要做的事 | 读这个 |
| --- | --- |
| 配环境、切 Node、装依赖、本地预览 | [`docs/ops/environment.md`](docs/ops/environment.md) |
| 改 CI、发布、验证产物、回滚 | [`docs/ops/build-deploy.md`](docs/ops/build-deploy.md) |
| 报错但不知道原因 | [`docs/ops/troubleshooting.md`](docs/ops/troubleshooting.md) |
| 写新文章、改 front-matter、发布前自检 | [`docs/content/writing.md`](docs/content/writing.md) |
| 写草稿、把 `_drafts` 旧稿转正 | [`docs/content/drafts.md`](docs/content/drafts.md) |
| 新增/修改标签或分类 | [`docs/content/taxonomy.md`](docs/content/taxonomy.md) |
| 规划下一步工作 | [`docs/backlog/todo.md`](docs/backlog/todo.md) |
| 看到 Dependabot 告警 / 想升级依赖 | [`docs/backlog/known-issues.md`](docs/backlog/known-issues.md) |

完整索引与阅读路径见 [`docs/README.md`](docs/README.md)。

**规则**：动 CI、部署、标签、front-matter 之前，先读对应文档；不要凭记忆操作。

## 最常用命令

```bash
# 本地预览（Node 16，内存渲染，不落盘）
npx hexo server -p 4000

# 预览草稿
npx hexo server --draft -p 4000

# 安装依赖（仅首次或依赖变更后）
npm ci --no-audit --no-fund

# 提 PR（base 选 source）；草稿/未发布文章须先本地预览并经用户确认
git fetch origin --prune          # 红线 12：动手前先同步
git checkout source && git pull --ff-only origin source
git checkout -b update_agents     # 命名见 docs/ops/build-deploy.md 2.2
git add -A && git commit -m "<type>: <说明>"
git push -u origin update_agents
# 然后在 GitHub 创建 PR：base = source

# 验证线上产物（不要 checkout master）
git fetch origin master
git log --oneline -1 origin/master
git show origin/master/<id>.html | head -30
```

## 文档维护

1. **单一事实来源**：同一规则只写一处，其他位置链过去。
2. **改流程必须改文档**：同一次提交内更新对应 `docs/` 文件，并刷新「最后核对」日期。
3. **新增文档必须登记**：[`docs/README.md`](docs/README.md) 的地图里加一行。
4. **本文件 ≤ 120 行**：任何超过 3 步的操作流程下沉到 `docs/`，这里只留红线和路由。
