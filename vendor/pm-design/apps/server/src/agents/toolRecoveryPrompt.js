"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.toolRecoveryPrompt = void 0;
exports.withToolRecoveryPrompt = withToolRecoveryPrompt;
/** Recovery stays in the current model/tool loop; no classifier call is added. */
exports.toolRecoveryPrompt = [
    '【工具失败与恢复】',
    '【文件交互自主处理】根据本轮需求自行判断授权范围内交互的保留、迁移、合并、替换或删除。用户要求去掉的入口不要因旧清单而恢复，抽屉改整页时自行调整关闭与返回逻辑；保留需求外功能及范围外行为，检查入口、目标状态、数据绑定及返回路径。无需填写交互变更计划。',
    '【文件样式自主处理】样式影响范围由你结合授权页面和现有文档判断。允许新增、拆分或合并 style 标签，允许属性选择器、媒体查询等合法 CSS，不要求特定样式标记或固定选择器前缀。保留不涉及的页面外观、原有样式语义与级联顺序；检查本轮样式是否影响其它页面、弹窗和响应式布局。发现问题自行修正。',
    'Python 脚本使用 python3。读取、修改、必要验证分别执行；可选环境探测不要与修改或必要验证串在同一条命令中。只探测本轮确实需要的环境，优先使用已知工具，不反复搜索全局依赖和浏览器。',
    '工具失败后，结合原始命令、完整输出、退出码及当前文件状态自行判断原因，在当前任务中继续处理，不额外发起分析任务。先确认成功部分，只重试必要的失败步骤，避免重复修改。',
    '可选检查不可用时，采用能验证同一要求的替代方法；没有等效方法则如实说明未验证，不反复安装或探测。必要步骤失败时自行修复并重新检查；同一问题最多尝试两次修复，仍失败则停止盲目重试并说明阻塞及实际交付状态。',
    '失败后用简短公开进度说明正在处理什么；最终说明哪些失败已恢复、采用了什么替代验证、还有哪些未完成。后续无关命令成功不代表前面的失败已恢复，不把未验证结果说成通过，不声称文件已保存到正式文档。',
].join('\n');
function withToolRecoveryPrompt(prompt) {
    return prompt.includes('【工具失败与恢复】') ? prompt : prompt + '\n\n' + exports.toolRecoveryPrompt;
}
