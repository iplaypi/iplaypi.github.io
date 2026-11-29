# 故障速查

> 适用：构建、部署、本地环境报错。先在本表定位，再跳到对应文档。
> 上游：`AGENTS.md` → 红线 2/3/4
> 最后核对：2026-11-29

## 速查表

| 现象 | 原因 | 处理 |
| --- | --- | --- |
| `TypeError: pangu.spacing is not a function` | 默认 Node 26 跑 Hexo 3.9 | 切到 Node 16（预览）/ Node 10（生成） |
| `hexo generate` 全站 0 字节 | Node 16+ 与 `hexo-fs 0.2.x` 不兼容 | 用 Node 10，或交给 CI |
| `npm ci` 报 `E404 ... /<pkg>/download/...` | lockfile 里是 taobao 风格路径 | 改回 `/<pkg>/-/<pkg>-<ver>.tgz` |
| `npm ci` 报 `CERT_HAS_EXPIRED` | 旧 registry 域名证书过期 | 同上，统一 npmjs |
| `npm ci` 后构建报 `pangu` 相关错误 | 用了 `npm install` 重解析依赖 | 改用 `npm ci` |
| Actions 最后一步 403 | Workflow permissions 是只读 | Settings → Actions → General 改为 Read and write |
| `git push` 要用户名密码 | 本机没有 GitHub 凭据 | 配 PAT（`credential.helper osxkeychain`）或 SSH key |
| 本地 `git status` 出现 `tags/` 假修改 | 检出 `master` 触发大小写碰撞 | 回到 `source`，或按 sparse-checkout 处理 |
| 新文章 URL 是 `Tue Mar 10 2020 ... GMT+0800 ...html` | front-matter `id` 写成了日期串 | 改成 10 位 `YYYYMMDDNN` |
| 标签页出现 `/tags/Java/` 和 `/tags/java/` 两份 | 标签大小写不一致 | 按标签清单统一，见 `../content/taxonomy.md` |
| 文章不出现在首页/归档靠前位置 | `date` 保留的是旧写作日期 | 属预期；按曝光补偿处理，见 `../content/drafts.md` |

## 分场景深入

| 场景 | 看这里 |
| --- | --- |
| Node 切换、fnm、rehash、依赖安装 | [`environment.md`](environment.md) |
| lockfile 与 registry 规范 | [`environment.md`](environment.md) 第 3 节 |
| macOS 大小写碰撞 | [`environment.md`](environment.md) 第 5 节 |
| 代理与 GitHub 直连问题 | [`environment.md`](environment.md) 第 6 节 |
| CI 配置、部署机制、回滚 | [`build-deploy.md`](build-deploy.md) |
| front-matter / id 规范 | [`../content/writing.md`](../content/writing.md) |
| 草稿转正 | [`../content/drafts.md`](../content/drafts.md) |

## 网络排查顺序

```bash
curl --socks5-hostname 127.0.0.1:1080 https://github.com   # 通
curl https://github.com                                    # 不通
# → 代理正常，直连被阻断；Git 代理配置见 environment.md 第 6 节
```
