# 原站点在线更新约定（0.1.19 起）

客户端只使用 `https://pmhub.fun/dsh/updates/stable.json` 与 `https://pmhub.fun/dsh/install/`。运行时不读取 GitHub API、不回退 GitHub，也不跟随跨站重定向。源码仓库的可见性与更新无关。

构建 Windows ZIP 后，运行 `python3 scripts/pack-online-windows.py` 和 `node scripts/create-update-manifest.mjs`。确认测试通过后，运行 `node scripts/publish-static-update.mjs`。发布工具复用服务器已有安装包中的相同依赖，只同步差异文件；在服务器重建 ZIP/TGZ 后核对整个文件 SHA256，先原子发布完整文件，再原子发布 stable.json。失败时不切换清单。

数据默认位于 DSH_HOME/storages/pm-design-app，不放在插件代码中。更新先验证来源、大小、SHA256、ZIP 路径和插件身份，下载失败或校验失败保持现有代码；成功暂存后等待 DSH 进程退出，再备份并替换，失败恢复代码。

0.1.18 及以前的更新器内置旧源约束，无法通过服务器清单修改。需要从原站点安装新版一次，之后使用插件内“检查更新”。保留数据目录即可继续使用原项目。

Windows Release QA 从原站点获取完整文件，覆盖运行时、MCP、项目创建、候选回填、新增字段自动刷新、放大预览、原站点实际下载、退出后替换、备份与数据库字节保留。测试记录更新器的所有请求，并拒绝任何非原站点请求。
