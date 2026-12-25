# Windows DSH 独立插件诊断修复 1.0.0

先保存工作，完全退出 DeepSeek Harness（包括托盘），解压整个 ZIP，双击 `PMDesign-DSH-Repair.exe` 或 `Repair.cmd`。只诊断可双击 `Diagnose.cmd`。无需管理员权限。不要直接在 ZIP 里运行。适用 Windows 10/11 x64，需要系统自带 Windows PowerShell 5.1 和 .NET Framework 4.8。EXE 内置了同包可审查的 PowerShell 实现，无需安装 Node/npm，不更改 PowerShell 执行策略。该工具尚未做商业代码签名，受企业应用管控时请联系管理员审查。

仅处理 `%USERPROFILE%\.dsh\profiles\desktop\node_modules\@pm-design\harness-app`（设置 DSH_HOME 时使用对应目录）。只修复已有插件注册，不负责首次安装或重新注册插件。

工具检查目录链接、权限、活动宿主和插件进程。从 `https://pmhub.fun/dsh/updates/stable.json` 获取 Windows 版本，仅从原站点下载，拒绝重定向，并核对大小、SHA256、包身份和版本。仅停止宿主已退出、父进程不存在、当前用户拥有且可执行文件路径精确匹配该插件的孤立 Node 进程；不结束 DSH 或其他 Node 程序。

旧插件完整保留为同目录 `harness-app.backup-repair-*`，再放入校验后的新代码。第二步失败自动恢复旧目录。新旧代码均不会删除。项目数据、附件、登录信息、DSH 注册文件和锁文件不写入；修复前后逐文件校验已知数据目录。不会读取或改动原 PM Design 源码。

本地日志与下载缓存位于 `%LOCALAPPDATA%\PMDesignDSHRepair`，日志不自动上传，不包含项目正文或配置密钥。诊断模式只写本工具日志，不联网，不改插件或停止进程。

遇到目录链接、宿主仍在运行、数据位于代码目录、权限不足、杀毒拦截或安全策略限制，会停止并保留诊断。工具不会修改 ACL、提权、绕过执行策略或关闭安全软件。若系统禁止运行脚本，请由管理员审查工具或使用单位批准的运行方式，不要降低系统安全策略。

修复后重新打开 DSH 并启用 PM Design。目录备份用于人工回退；确认工作正常之前请保留。该工具不会消除 Windows 权限/安全软件引起的所有 EPERM，也不修改 DSH 的 pnpm 安装器；以后更新建议使用插件自身“在线更新”，退出 DSH 后再替换代码。
