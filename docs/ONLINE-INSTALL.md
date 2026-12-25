# PM Design DSH 0.1.19：原站点安装和更新

Windows x64 在线安装地址：

```text
https://pmhub.fun/dsh/install/0.1.19/pm-design-harness-0.1.19-win32-x64.tgz
```

在 DSH「插件 → 添加插件 → 包名或地址」粘贴，点击「安装」和「立即启用」，再完全退出并重启 DSH。

0.1.18 及更早版本内置旧源约束，需要从原站点安装 0.1.19 一次。已有包可在退出 DSH 后使用对应配置的终端替换：

```sh
dsh plugin --profile desktop add "https://pmhub.fun/dsh/install/0.1.19/pm-design-harness-0.1.19-win32-x64.tgz"
```

桌面配置需要已由 DSH 桌面应用初始化。Web 版使用 `--profile web`。CLI 的 add 可替换同名旧包，保留单个组合包入口；插件项目数据位于 DSH_HOME/storages/pm-design-app，不在插件代码目录内。不要删除数据目录。若界面提示已安装，也可仅移除旧插件代码后重新添加，保留数据。

新版本检查使用 https://pmhub.fun/dsh/updates/stable.json，更新包位于 https://pmhub.fun/dsh/install/。更新器不请求 GitHub，不使用外部回退，也不接受跨站重定向。下载后核对大小与完整 SHA256，完全退出 DSH 后备份并替换。网络中断、来源不符或校验失败不替换原代码。

MCP 和业务运行时已内置。登录后分享仍复用原分享服务，无需配置密钥；普通本地编辑不会自动上传。

发布验收记录： https://pmhub.fun/dsh/install/0.1.19/validation.json

## 已通过的验证

41 项回归通过。真实 Windows 已验证原站点完整下载、8 段合并、完整 SHA256、进程退出后替换、代码备份、SQLite 字节保留，以及重启后的项目、原型与 PRD；更新器记录的 GitHub 请求为 0。本轮未重复 DSH GUI 首次安装，也未发起真实模型推理。

覆盖旧插件时，如临时目录重命名到 `node_modules/@pm-design/harness-app` 报 EPERM，先保存设计并禁用旧插件，等待后台运行时退出后再安装；或完全退出 DSH 后使用上述 CLI 替换。保留数据目录。
