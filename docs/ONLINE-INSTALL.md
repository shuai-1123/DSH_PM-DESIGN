# PM Design for DSH：在线安装（Windows x64）

在 DSH「插件 → 添加插件」的「包名或地址」输入框中粘贴：

```text
https://pmhub.fun/dsh/install/0.1.18/pm-design-harness-0.1.18-win32-x64.tgz
```

[GitHub 备用地址](https://github.com/shuai-1123/DSH_PM-DESIGN-releases/releases/download/v0.1.18/pm-design-harness-0.1.18-win32-x64.tgz)。原站点直连地址直接提供同一份安装包，不跳转 GitHub；SHA256 为 `26336e937919014b0fcb946d5eed5be58d8d457f5acfb6c857e322e1cc060387`。

选择安装，完成后点击「立即启用」，再重启 DSH。无需提前下载、解压、选择本地路径，也无需 GitHub 登录。此链接是插件包地址，不是 GitHub 仓库首页。

若所用 DSH 版本界面只有本地路径选择器，该选择器不能填写网址。可使用支持在线包的 DSH 插件管理界面，或在当前 DSH 配置对应的终端安装：

```sh
dsh plugin --profile web add "https://pmhub.fun/dsh/install/0.1.18/pm-design-harness-0.1.18-win32-x64.tgz"
```

上例对应 Web 配置；桌面应用已初始化的配置使用 `--profile desktop`，不要把插件装到与实际使用不同的配置。不要同时启用本地路径版和在线版，否则会重复启动同一数据空间。已有用户继续使用插件内的「检查更新」即可，不需要更换安装方式。

包内含 Windows Node.js、原型/PRD 工作区及 MCP。登录后直接分享；默认项目数据仍保存在 DSH 数据目录，更新和重新安装插件不迁移或删除项目。

`.tgz` 是首次在线安装包；`.zip` 保留供本地路径安装和插件内整包更新。两者来自同一份 0.1.18 Windows 构建。源码仓库可以私有，公开发行仓库必须保留公开。

## 验收

已通过 Windows x64、DSH Web 0.2.2-rc.1、Edge 环境的真实公开地址安装和界面“立即启用”，以及该安装目录内的 MCP 项目创建、原型/PRD 回填、新增字段自动刷新、放大预览、在线更新替换、备份与数据库保留。38 项回归通过。分享完整流程在原服务源码的隔离实例验证；本轮未发起真实模型推理或生产账号分享。

[公开验收记录](https://github.com/shuai-1123/DSH_PM-DESIGN-releases/releases/download/v0.1.18/online-install-validation-0.1.18.json)

## 原站点镜像验证

原站点地址返回 HTTP 200，支持 HTTP 206 分段下载，不重定向 GitHub。服务器完整文件 SHA256 与已通过 Windows 验收的 GitHub 包一致。此次仅增加独立插件静态镜像，未修改原 PM Design 源码、原应用服务或插件业务逻辑。
