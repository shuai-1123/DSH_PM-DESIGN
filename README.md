# PM Design for DSH 0.1.17

[下载 Windows 安装包](https://github.com/shuai-1123/DSH_PM-DESIGN/releases/tag/v0.1.17) · [Windows 完整验收记录](https://github.com/shuai-1123/DSH_PM-DESIGN/actions/runs/51625437224)

独立 DSH 插件：Harness 原生聊天负责 AI，右侧项目卡片、原型和 PRD 工作区负责设计资料。默认本地存储，点击分享才上传已保存的项目快照；支持独立放大窗口和影响范围导航。

既有页面的小改动使用局部读取、精确补丁、正式预览和候选 ID 保存；版本、授权范围和账号检查保留。工具计时日志不保存正文与凭据。

Windows 安装和使用见 [docs/WINDOWS.md](docs/WINDOWS.md)。源代码修改只在本独立目录及其 vendor 快照中，原 PM Design 源码未写入。

MCP、Node.js 和运行依赖已内置；DSH 启用插件后自动连接，无需另外安装 MCP 插件或配置命令。首次使用需在 DSH 配置模型并登录账号。


入口为会话顶部「设计」按钮及右侧收纳标签。展开状态与工作区宽度在当前浏览器/DSH 客户端中保存，收起不会销毁编辑页面。

在线更新使用 GitHub Releases，发布仓库由 `update-source.json` 固定为 `shuai-1123/DSH_PM-DESIGN`。Windows x64 用户点击工作区顶部「检查更新」即可检查正式版本；下载校验完成后完全退出 DSH，等待约 3 秒再启动。项目数据库保存在插件外部，不随代码替换；旧插件目录保留为备份。首个 Release 未发布时会明确提示，不能把源码仓库当成已上线更新服务。

## 源码构建

此仓库仅包含独立 DSH 插件及其适配快照。`vendor/pm-design` 是独立快照，构建脚本不会修改原 PM Design 仓库。

使用 Node.js 22：

```sh
npm --prefix vendor/pm-design/apps/server install
npm --prefix vendor/pm-design/apps/web install
npm run build
npm test
```

`runtime`、依赖、数据库、模型凭据和历史测试附件不纳入 Git。安装包通过 Releases 单独分发；Windows 构建见 `scripts/build-windows.mjs`，在线更新约定见 [docs/GITHUB-UPDATES.md](docs/GITHUB-UPDATES.md)。

公开安装包不包含分享发布凭据。需要分享时，由管理员在用户 DSH 数据目录配置 `share-publisher.json`（`serverBaseUrl` 和 `publishKey`）；凭据只由本机服务读取，不通过构建环境编译进前端。未配置时本地设计功能正常，点击分享会显示配置提示。
