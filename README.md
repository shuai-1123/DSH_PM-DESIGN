# PM Design for DSH 0.1.28

独立 DSH 插件。Harness 原生对话负责 AI，右侧提供本地设计项目、原型和 PRD；内置业务运行时和 MCP。原 PM Design 源码保持不变。

[Windows 主安装包 0.1.28（内置自动诊断修复）](https://pmhub.fun/dsh/install/0.1.28/pm-design-harness-0.1.28-win32-x64.zip)：完全退出 DSH，解压并双击 `Install-PMDesign.cmd`。首次安装、覆盖安装均不需另下修复工具；只注册本插件，保留项目、其他插件及旧代码备份。

[DSH 原生地址安装包](https://pmhub.fun/dsh/install/0.1.28/pm-design-harness-0.1.28-win32-x64.tgz)仍可在“添加插件 → 包名或地址”使用。这个宿主安装步骤早于插件执行，若它报 EPERM，请使用主安装包中的安装入口；独立插件不能拦截尚未加载时的宿主错误。

0.1.20 起，在线更新自带修复组件，遇到文件占用自动诊断、重试和失败回滚。业务/MCP 运行时使用本地版本缓存，减少对安装目录的 exe/DLL 占用。更新只从原站点下载并验证 SHA256，无 GitHub 回退；仍需保存工作并完全退出 DSH 后替换。旧版第一次升级沿用旧更新器，受阻时运行主安装包即可。

登录后直接分享当前已保存原型、PRD 和引用附件，复用原分享服务，无需手动配置密钥；日常编辑不会自动上传项目。

安装使用见 [docs/WINDOWS.md](docs/WINDOWS.md)，发布约定见 [docs/GITHUB-UPDATES.md](docs/GITHUB-UPDATES.md)。

## 源码构建

此目录及 vendor 快照为独立插件，构建不写入原 PM Design 仓库。使用 Node.js 22，安装快照内 server/web 的构建依赖后运行 `npm run build` 和 `npm test`。运行依赖、安装包与用户数据库不纳入 Git。

## 原型默认轻量思考

0.1.22 起，原型任务通过 DSH 会话级接口自动使用 low，结束后恢复原模式；不改全局默认。需要当前 DeepSeek 模型声明支持 low，且 DSH 提供 Agent 模型选择与生命周期接口。接口或能力不可用时，工具结果会明确提示，不能误报已启用。

## 首次生成关系确认

默认一页一个影响范围，在 Harness 对话确认后生成；允许合并页面。普通字段修改不重复确认。项目资料支持需求背景、思维导图和流程图，内置 MCP 可直接创建。发现在线更新时按钮显示红点。
