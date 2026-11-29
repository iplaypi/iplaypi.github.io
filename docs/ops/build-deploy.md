# 构建、部署与发布

> 适用：改 CI、发布内容、排查部署失败、回滚。
> 上游：`AGENTS.md` → 红线 1/4/8/10
> 最后核对：2026-11-30

## 1. 分支模型

| 分支 | 角色 | 是否可改 |
| --- | --- | --- |
| `source` | Hexo 源站：文章、主题、配置、构建脚本 | ✅ 唯一可编辑分支 |
| `master` | 纯部署产物（渲染后的静态站点） | ❌ 禁止本地修改/提交 |

- `master` 由 CI **每次构建后整体覆盖并强推**，提交信息固定为 `Auto Builder at YYYY-MM-DD HH:MM`。
- 绝不手工编辑 `master`，绝不向 `master` 发起普通提交；改内容只能改 `source`。
- 主站文件 `CNAME`、`LICENSE`、`README.md`、`index.php` 构建时由 `source` 复制进 `master`，`public/` 里没有它们。

## 2. 变更评审与发布流程

默认所有变更走 PR 合入 `source`，`source` 不接受日常直推。

> **草稿/未发布文章闸门（强制）**：`source/_drafts/` 以及任何尚未公开的新文章，在用户人工审核通过前**只留本地**。流程固定为：本地预览（`npx hexo server --draft -p 4000`）→ 用户明确确认 → commit / push 草稿（固定产出）→ 开 PR。确认前禁止 `git push`、禁止创建远程分支、禁止开 PR；确认后再改正文、标题或 front-matter 需重新确认。草稿 PR 合并后再开 `post-<id>` 转正，转正 PR 必须删除 `_drafts` 副本。本闸门仅适用于文章内容；管理规范、CI 等变更按常规 PR 流程。详见 [`../content/drafts.md`](../content/drafts.md) 第 2 节。

### 2.1 提 PR

**第一步永远是同步**（`AGENTS.md` 红线 12）：任何写操作之前先 fetch，确认基线是最新 `origin/source`。

```bash
git fetch origin --prune
git checkout source
git pull --ff-only origin source
git status -sb                    # 出现 "[behind N]" 就先拉，不要往下走
git checkout -b update_agents     # 分支命名见 2.2

# 改文章 / 配置 / 主题 / 文档
git add -A
git commit -m "<type>: <说明>"
git push -u origin update_agents
```

已有分支在半路落后时，先 `git rebase origin/source` 再推，不要带着旧基线开 PR：

```bash
git fetch origin --prune
git rebase origin/source
git push --force-with-lease origin <分支名>   # rebase 改写了历史，必须 force-with-lease
```

然后在 GitHub 网页创建 Pull Request：**base 必须是 `source`，不是 `master`**。
本机没装 `gh` 时用网页；装了可用 `gh pr create --base source --fill`。
创建后把链接发给用户并**停止**，等待审阅；不要自行合并。

> 复核基线：`git log --oneline -1 origin/source` 与 `git merge-base --is-ancestor origin/source HEAD && echo OK`。
> 若 PR 页面的 base sha 不是当前 `origin/source`，说明分支落后，先 rebase 再等人审。

> **反面案例（2026-11-30）**：`update_agents` 分支在用户合并 PR #181 后仍留在旧基线上继续提交，靠事后 `rebase` 才把第二个提交摘出来重开 PR #182。教训是**先 fetch 再动手**，而不是先开 PR 再补同步。

### 2.2 分支命名（强制）

| 场景 | 命名 | 示例 |
| --- | --- | --- |
| 更新管理规范（`AGENTS.md`、`docs/`） | `update_agents` | `update_agents` |
| 写草稿 | `draft-<文章id>` | `draft-2026112901` |
| 发布文章 | `post-<文章id>` | `post-2026112901` |
| 其他（修 CI、回滚、杂项） | `other-<主题>` | `other-revert-1a2b3c4` |

- `<文章id>` 即 front-matter 里的 10 位 `id`，不是日期串。
- `update_agents` 是固定名；合并时删除分支，下次可复用。
- 不接受 `codex/`、`feat/` 等其它前缀。

### 2.3 PR 规范

| 项 | 规则 |
| --- | --- |
| 分支 | 按 2.2：`update_agents` / `draft-<id>` / `post-<id>` / `other-<主题>` |
| 基线 | 创建前 `git fetch` 并确认分支可追溯到当前 `origin/source`；落后须先 rebase |
| base | 固定 `source`；`master` 永不作为 base |
| 标题 | Conventional Commit 风格，如 `docs: 拆分 AGENTS.md 为 docs 规范库` |
| 描述 | 必含：变更内容 / 影响面 / 验证方式 / 回滚方式 |
| 合并 | **由用户手动 Squash merge**；Agent 只创建 PR，不合并、不开启 auto-merge；合并后删除分支 |
| 例外 | 草稿/未发布文章必须先过「本地预览 + 人工确认」闸门；除此之外无例外，紧急修复也走 PR |

### 2.4 合并即发布

- 合并到 `source` 后 GitHub Actions 自动构建并强推 `master`，约 3~5 分钟。
- **Agent 协作约定**：创建 PR 后立即把链接发给用户并停止，**不执行合并**（API / 网页 / auto-merge 都不行），由用户审阅后手动合并；不轮询 `master`、不等待 Actions 完成（用户明确要求除外）。
- 构建失败时 `master` 不会被改动（守卫步骤会拦住）。
- 提交信息用 Conventional Commit：`post:` 新文章 / `fix:` 修正 / `docs:` 文档 / `chore:` 杂项 / `ci:` 流水线 / `draft:` 草稿。

### 产物验证（按需，不要 checkout master）

```bash
git fetch origin master
git log --oneline -1 origin/master                    # 应为最新的 Auto Builder
git show origin/master/<id>.html | head -30           # 文章是否渲染
git show origin/master/tags/<Tag>/index.html | grep -c "<关键词>"
```

> 以上仅在用户要求或排查问题时执行；PR 合并后不做例行检查。

## 3. CI 配置

配置文件：`.github/workflows/deploy.yml`，触发：`push` 到 `source`，也支持 `workflow_dispatch`。

关键约束，改动时不要破坏：

| 配置 | 原因 |
| --- | --- |
| `runs-on: ubuntu-22.04` + `node-version: '10.24.1'` | 与历史可用环境一致；Node 16 生成空文件 |
| `npm ci` | 保证依赖版本与 lockfile 一致 |
| `test -s public/index.html` 守卫 | 产物为空直接失败，**绝不部署空白站** |
| 部署前清空 `master` 工作区 | 否则已删除的页面（如旧的大小写标签目录）会永久残留 |
| `git push --force origin HEAD:master` | 与历史部署方式一致，`master` 历史每次重置 |
| `concurrency: deploy-master` | 连续提交时取消上一次构建，避免并发强推 |

### 部署步骤在做什么

1. `git worktree add --detach /tmp/deploy origin/master`
2. `find /tmp/deploy -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +`（清空旧产物）
3. `cp -rf public/. /tmp/deploy/`，再补 `CNAME LICENSE README.md index.php`
4. `git commit -m "Auto Builder at ..."`，`git push --force origin HEAD:master`

> 「产物无变化则跳过部署」的判断实际不会触发：渲染出的页面内嵌 `<!-- build time:... -->`，
> 每次构建全部文件都会变，因此每次 push 都会在 `master` 新增一个提交。这是正常现象。

前置条件：仓库 **Settings → Actions → General → Workflow permissions** 必须是 **Read and write**，否则最后一步推送 403。

## 4. 回滚

```bash
git checkout source && git pull
git checkout -b other-revert-<short-sha>
git revert <bad-commit>
git push -u origin other-revert-<short-sha>
# 创建 PR（base = source），合并后 CI 自动覆盖 master
```

CI 重新构建后自动覆盖 `master`。**任何情况下都不要直接改 `master`。**

## 5. 关于 Travis CI

- 原 `.travis.yml` **已失效**：最后一次成功构建是 `2021-06-09`，之后 `source` 十余次提交均未触发构建。
  原因是 Travis 关停 `travis-ci.org` 并把开源项目改为额度制，与配置本身无关。
- 该文件仅作历史留存，**不要再改它**；所有 CI 改动都在 `.github/workflows/` 下。
- 删除计划见 [`../backlog/todo.md`](../backlog/todo.md)。
