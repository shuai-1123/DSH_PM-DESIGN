# PM Design for DSH 0.1.19

独立 DSH 插件。Harness 原生对话负责 AI，右侧提供本地设计项目、原型和 PRD；内置业务运行时和 MCP。原 PM Design 源码保持不变。

[Windows x64 原站点在线安装包](https://pmhub.fun/dsh/install/0.1.19/pm-design-harness-0.1.19-win32-x64.tgz)。在 DSH“添加插件 → 包名或地址”中粘贴此地址，安装后点击“立即启用”并重启 DSH。

0.1.18 及更早版本需先通过原站点安装新版一次。移除旧插件代码时保留 DSH 数据目录；不要删除 `storages/pm-design-app`。

0.1.19 起，更新清单与完整安装包均从原站点下载，不回退 GitHub，并拒绝跨站重定向。支持分段下载，保留大小/SHA256 校验、退出后替换、失败恢复、代码备份与本地数据。

登录后直接分享当前已保存原型、PRD 和引用附件，复用原分享服务，无需手动配置密钥；日常编辑不会自动上传项目。

安装使用见 [docs/WINDOWS.md](docs/WINDOWS.md)，发布约定见 [docs/GITHUB-UPDATES.md](docs/GITHUB-UPDATES.md)。

## 源码构建

此目录及 vendor 快照为独立插件，构建不写入原 PM Design 仓库。使用 Node.js 22，安装快照内 server/web 的构建依赖后运行 `npm run build` 和 `npm test`。运行依赖、安装包与用户数据库不纳入 Git。
