# PM Design for DSH：在线安装（Windows x64）

在 DSH「插件 → 添加插件」的「包名或地址」输入框中粘贴：

```text
https://github.com/shuai-1123/DSH_PM-DESIGN-releases/releases/download/v0.1.18/pm-design-harness-0.1.18-win32-x64.tgz
```

选择安装，完成后点击「立即启用」，再重启 DSH。无需提前下载、解压、选择本地路径，也无需 GitHub 登录。此链接是插件包地址，不是 GitHub 仓库首页。

若所用 DSH 版本界面只有本地路径选择器，该选择器不能填写网址。可使用支持在线包的 DSH 插件管理界面，或在当前 DSH 配置对应的终端安装：

```sh
dsh plugin --profile web add "https://github.com/shuai-1123/DSH_PM-DESIGN-releases/releases/download/v0.1.18/pm-design-harness-0.1.18-win32-x64.tgz"
```

上例对应 Web 配置；桌面应用已初始化的配置使用 `--profile desktop`，不要把插件装到与实际使用不同的配置。不要同时启用本地路径版和在线版，否则会重复启动同一数据空间。已有用户继续使用插件内的「检查更新」即可，不需要更换安装方式。

包内含 Windows Node.js、原型/PRD 工作区及 MCP。登录后直接分享；默认项目数据仍保存在 DSH 数据目录，更新和重新安装插件不迁移或删除项目。

`.tgz` 是首次在线安装包；`.zip` 保留供本地路径安装和插件内整包更新。两者来自同一份 0.1.18 Windows 构建。源码仓库可以私有，公开发行仓库必须保留公开。
