# 本地环境与依赖

> 适用：新机器配环境、切换 Node、安装依赖、本地预览、检出 `master` 前后。
> 上游：`AGENTS.md` → 红线 2/3/4/7
> 最后核对：2026-11-29

## 1. 三条环境事实

1. **工具链是 2019 年的**：Hexo 3.9.0、`hexo-fs` 0.2.x、一批已废弃插件。不要「顺手升级」依赖，会连锁破坏主题渲染。
2. **Node 版本决定成败**：
   - Node 26（本机全局默认）→ `hexo` 直接崩溃（`TypeError: pangu.spacing is not a function`）；
   - Node 16 → `hexo server` 预览正常，但 `hexo generate` 会生成 **全站 0 字节文件**；
   - **Node 10.24.1 → 生成正常**（CI 使用该版本）。
3. **macOS 不区分大小写，`master` 产物区分大小写**：`tags/Java/` 与 `tags/java/` 本地只能存在一份，见第 5 节。

## 2. Node（fnm）

仓库根目录 `.node-version` 固定为 `16`（只用于预览），进入目录自动切换。

`~/.zshrc` 配置（**不要换成官方的 `fnm env --use-on-cd`，它有两个坑**）：

```zsh
eval "$(fnm env --shell zsh)"

_fnm_switch() {
  if [[ -f .node-version || -f .nvmrc ]]; then
    fnm use --silent-if-unchanged >/dev/null 2>&1
  else
    fnm use system >/dev/null 2>&1
  fi
  # zsh 会缓存命令路径，切换版本后必须重建哈希表，否则 node 仍指向旧版本
  rehash
}

autoload -U add-zsh-hook
add-zsh-hook -D chpwd _fnm_switch
add-zsh-hook chpwd _fnm_switch
_fnm_switch
```

两个坑：

- **必须有 `rehash`**：否则 `fnm current` 显示已切换，但 `node -v` 仍是旧版本（zsh 命令哈希缓存）。
- **离开项目目录要显式 `fnm use system`**：官方钩子只在「进入含版本文件的目录」时切换，`cd` 出去不会还原，会污染其他项目。

fnm 默认版本设为 `system`，保证其他项目继续使用系统 Node。

验证：

```bash
node -v          # v16.x
npx hexo version # hexo 3.9.0 / hexo-cli 2.0.0
```

## 3. 安装依赖

只用 `npm ci`，**不要用 `npm install`**（`npm install` 会重解析依赖，历史教训：`pangu` 会被升到 10.x 导致构建崩溃）。

```bash
npm ci --no-audit --no-fund
```

`package-lock.json` 的 `resolved` 必须全部是官方形态：

```
https://registry.npmjs.org/<包名>/-/<包名>-<版本>.tgz
```

**严禁**把 taobao 地址写回去。taobao 有两种不兼容形态，只换域名会 404：

```
taobao：https://registry.npm.taobao.org/hexo/download/hexo-3.9.0.tgz?cache=0&sync_timestamp=...
官方：  https://registry.npmjs.org/hexo/-/hexo-3.9.0.tgz
```

新版本 npm 会自动规范化脏 URL，所以**本地用 npm 8+ 测通不代表 CI（npm 6）能过**；验证依赖问题必须用 Node 10 + npm 6。

## 4. 本地预览

```bash
cd ~/iplaypi/code/workspace/iplaypi.github.io
npx hexo server -p 4000
```

- 预览是内存渲染、不落盘，**不受大小写碰撞影响**，`/tags/Java/` 与 `/tags/java/`（若同时存在）都能正确显示。
- 草稿需要额外加参数：`npx hexo server --draft -p 4000`，见 [`../content/drafts.md`](../content/drafts.md)。
- 本地**不要**依赖 `hexo generate` 的产物：Node 16 下全站 0 字节。需要真实产物用 Linux 容器或交给 CI。

## 5. macOS 大小写碰撞

### 现象

本地 `checkout master` 会看到警告：

```
以下路径发生碰撞（如：在不区分大小写的文件系统上的区分大小写的路径）
  'tags/Java/index.html'
  'tags/java/index.html'
```

### 风险

碰撞组里只有一个文件能落地，另一个内容被覆盖 → `git status` 出现「假修改」。
**此时任何 `git add -A` / `git commit -a` 都会把大写页面覆盖成小写内容，污染线上。**

### 处理原则

1. **本地不要 checkout `master`**，只在 `source` 上工作；需要看产物用 `git show origin/master:tags/Java/index.html`。
2. 若必须检出（例如排查历史），检出后立刻 `git status` 确认只有 `tags/` 下的假修改，并且**不要提交**。
3. 需要可用工作区时用 sparse-checkout 排除碰撞文件（已验证可用）：

```bash
git sparse-checkout init --no-cone
{ echo '/*'
  for p in Aria2/aria2 ElasticSearch/Elasticsearch GitHub/Github Hexo/hexo Java/java \
           JVM/jvm MapReduce/mapreduce Markdown/markdown Maven/maven NexT/Next \
           Shadowsocks/shadowsocks SSL/ssl VPS/vps Yarn/yarn; do
    echo "!/tags/${p%%/*}/index.html"; echo "!/tags/${p##*/}/index.html"
  done
} > /tmp/sp.txt
git sparse-checkout set --no-cone --stdin < /tmp/sp.txt
```

> 2026-11 已完成标签统一，此清单主要用于排查历史提交；无碰撞时可直接 `git sparse-checkout disable`。

## 6. 网络与代理（国内环境）

GitHub 直连被阻断（TCP 可建立但收不到数据）。Git 代理**只认 `http.<url>.proxy`**：

```bash
# 正确
git config --global 'http.https://github.com.proxy' 'socks5h://127.0.0.1:1080'

# 无效（Git 完全不读这个 section，等同没配）
git config --global 'https.https://github.com.proxy' 'socks5://127.0.0.1:1080'
```

- 用 `socks5h`（DNS 也走代理），避免域名被污染解析。
- 加 URL 作用域，避免 GitLab 内网仓库误走代理。
- 排查顺序：`curl --socks5-hostname 127.0.0.1:1080 https://github.com`（通）→ `curl https://github.com`（不通）→ 说明代理正常、直连被阻断。
- Docker 拉取慢时用镜像：`docker.1ms.run/library/<image>`。
