---
name: pm-design-prototype
description: PM Design 官方 Skill，同一套规则覆盖 Web 与移动端原型及各端组件视觉规范。
---
# PM Design 官方 Skill

同一个 Skill 可同时生成 Web 与移动端原型，按每个页面的平台分别应用规范。按当前用户需求完成原型任务。先确认目标、已有材料与本轮允许修改的范围，再使用下列参考文件。

## 文件目录
- `references/platforms.md`：多端页面范围、平台身份与验收
- `references/styles/shared.md`：共用原则、Token、状态、响应式和自检
- `references/styles/web.md`：Web 布局与组件适配
- `references/styles/mobile.md`：移动端布局与组件适配
- `references/delivery.md`：输出与交付要求
- `references/generation.md`：生成方法
- `references/interaction.md`：交互设计规则与示例
- `references/layout.md`：页面结构与布局参考

- `references/styles/foundation.md`：基础参数组织与继承
- `references/styles/list.md`：列表
- `references/styles/detail.md`：详情
- `references/styles/notice-dialog.md`：提示弹窗
- `references/styles/form-dialog.md`：表单弹窗
- `references/styles/query.md`：查询条件
- `references/styles/buttons.md`：按钮

## 使用方式
- 生成与修改使用同一份当前 Skill；先读 shared.md，再读当前端与本轮组件文件，按需应用，不叠加另一套主题。
- 各文件共同组成一个 Skill；生成时使用当前编辑后的文件内容，不能只读取本入口。
- 模板与示例中的业务、菜单、字段和值只是示例，必须换成本轮需求，不据此扩大业务范围。
- 原型内部菜单与影响范围共用同一个业务切页函数。切换菜单页时同时显示目标页面并同步当前菜单高亮，清除同组旧高亮，必要时展开父菜单。独立非菜单页无需新增入口。交付前实际跨页切换并返回，检查页面和菜单高亮是否一致。
- 本轮用户明确要求、截图和所选组件视觉规则优先于通用布局示例；已有原型在授权范围内延续原有视觉。
- 系统的权限、范围、保存与文件交付协议由宿主程序维护，本 Skill 的编辑不改变这些协议。
- 完成后按自检文件检查；缺少必要信息时明确列出，不编造事实。
