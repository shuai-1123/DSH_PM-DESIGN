# GitHub Releases 更新约定

发布仓库： https://github.com/shuai-1123/DSH_PM-DESIGN

## 发布

1. 将 package.json 与 src/client.mjs 的版本统一为稳定版本，例如 0.1.18。
2. 完成构建和测试，生成 Windows x64 完整包。
3. 创建同版本正式 Release，标签为 v0.1.18，上传 `pm-design-harness-0.1.18-win32-x64.zip` 及其 `.sha256` 附件。不要只上传 GitHub 自动生成的源码 ZIP。
4. GitHub API 的该附件必须提供 `digest: sha256:...`。客户端只接受当前仓库、当前平台、比本版更新的正式版本，拒绝缺失校验值、草稿和预发布包。

发布源码不等于发布安装包；首个正式 Release 发布前，更新入口会显示未发布原因。

## 安装过程

只读版本检查 → 用户点击下载更新 → 下载与大小/SHA256校验 → 安全解压并验证插件身份、版本和必要文件 → 复制独立更新程序 → 等待当前 DSH 进程完全退出 → 原插件改名为备份 → 暂存目录原子改名到原路径。

更新程序在外部数据目录运行，不使用将被替换的 Node.exe。替换失败会恢复原目录；结果保存在 `storages/pm-design-app/updates/state.json`。旧版备份用于恢复代码，不回滚项目数据库。下载和校验失败不会安排更新，也不会改现有安装目录。

此实现用于从文件夹安装的独立插件；请将插件解压到用户可写目录。关闭后等待约 3 秒再启动，避免新进程在替换前锁住文件。0.1.18 起，客户端从 https://pmhub.fun/dsh/updates/latest.json 读取版本清单，并从公开的 DSH_PM-DESIGN-releases 仓库下载安装包。源码仓库可以私有，用户无需 GitHub 账号或访问令牌。公开发行仓库仅用于二进制分发。旧版 0.1.17 仍使用源码仓库更新入口，转换私有前应先完成迁移升级。

## 验证边界

隔离目录验证下载、SHA256、暂存、替换、失败恢复及数据库字节不变；浏览器验证真实 DSH 的版本检查入口。0.1.18 已通过 GitHub Windows x64 环境的实际运行、公开下载、退出后替换、备份、数据保留和重启验收。

[Windows 完整验收记录](https://github.com/shuai-1123/DSH_PM-DESIGN/actions/runs/51634289337)

## 现有服务器

分享复用原分享服务，现有 Caddy 为受限发布路径补充服务器端凭据，继续验证用户登录和归属；不新增后端进程，也不修改原 PM Design 源码。ops/install-server-routes.py 配置代理与静态更新清单。scripts/publish-static-update.mjs 仅发布版本清单，安装包从公开发行仓库下载。服务器和客户端均不需要 GitHub 私有仓库令牌。

## 在线首次安装包

Windows ZIP 验收构建完成后，运行 `python3 scripts/pack-online-windows.py`，生成同版本的 `pm-design-harness-<version>-win32-x64.tgz` 与 SHA256 文件，并一同上传至公开的 `DSH_PM-DESIGN-releases` 正式 Release。包采用 npm/pnpm 识别的 `package/` 根目录，保留内置运行时与嵌套依赖，无安装生命周期脚本。不要使用会过滤内置 node_modules 的默认打包方式替代此脚本。

Windows Release QA 会使用该正式 tgz 地址：先执行 DSH CLI 安装，再在全新 DSH Web 插件管理页面粘贴地址安装并点击“立即启用”，然后对这个真实安装目录执行 MCP、Edge、字段回填、自动刷新及在线 ZIP 替换验收。
