# 真实 DeepSeek 两页面生成验收

本轮已有结果来自 macOS，不是 Windows。Windows Actions 工作流已准备，尚待 GitHub 设备授权后执行。

固定需求：订单列表、客户列表两个 Web 影响范围，含筛选/新增/编辑与完整 PRD；明确选用“中后台样式风格”，避免正常样式选择等待。使用真实 DSH 原生 Agent、真实 DeepSeek 官方模型、生产独立插件 0.1.21 和实际 MCP 工具。浏览器在正式回填之前打开，验证两个影响范围的原型、PRD自动显示，未点击刷新。

运行时：DSH 0.2.2-rc.1 要求 Node >=24.9，本轮宿主固定 Node24.22.3；插件内置 Node22.22.3 仅运行独立业务后台/MCP。不能把这两套运行时混为一谈。

| 模式 | 生成至正式回填 | 生成至右侧完整显示 | 预检 | 正式保存 |
| --- | ---: | ---: | ---: | ---: |
| default | 296.314 秒 | 298.091 秒 | 170 ms | 53 ms |
| low | 85.673 秒 | 86.949 秒 | 95 ms | 46 ms |

本轮每种模式各一次，生成内容体量不同，不能据此承诺固定收益或断言用户电脑的19分钟问题已解决。默认模式较长阶段内持续收到模型思考流，尚未提交预检；预检和正式保存都在百毫秒级。本轮两次完整生成未复现19分钟无结果。

脚本只记录时间、事件类型、工具名称、大小、用量及脱敏错误；不记录模型思考文本，不保存密钥，不上传原始会话日志。测试使用独立 DSH_HOME、临时项目数据库和新建测试项目。未操作用户原有项目或原 PM Design 源码。

Windows：`.github/workflows/windows-real-generation-qa.yml` 下载并核验原站点的生产Windows包，使用 Node24.22.3 和 DSH0.2.2-rc.1，在 windows-latest 顺序测试默认/low模式，并用 Edge 验证实时回填。CI 只通过临时 Actions Secret 注入授权，测试后应删除该临时 Secret。

本地执行：

```sh
node scripts/real-generation-qa.mjs --plugin-root /path/to/plugin --dsh-cli /path/to/dsh/lib/bin.js --effort default --out /path/to/output --browser
node scripts/real-generation-qa.mjs --plugin-root /path/to/plugin --dsh-cli /path/to/dsh/lib/bin.js --effort low --out /path/to/other-output --browser
```

宿主须满足 Node >=24.9，DeepSeek 凭据由环境提供，也可通过 `--credential-env-file` 读取已有配置，密钥不得写入命令参数。
