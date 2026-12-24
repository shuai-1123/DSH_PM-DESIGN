"use strict";
var __spreadArray = (this && this.__spreadArray) || function (to, from, pack) {
    if (pack || arguments.length === 2) for (var i = 0, l = from.length, ar; i < l; i++) {
        if (ar || !(i in from)) {
            if (!ar) ar = Array.prototype.slice.call(from, 0, i);
            ar[i] = from[i];
        }
    }
    return to.concat(ar || Array.prototype.slice.call(from));
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.freeChatExecutionTask = freeChatExecutionTask;
var prototypeProgressiveDelivery_js_1 = require("./prototypeProgressiveDelivery.js");
/** Business decisions belong to the model; the host owns project access and atomic storage. */
function freeChatExecutionTask(intent, target, files) {
    if (files === void 0) { files = false; }
    return __spreadArray(__spreadArray(['【自由对话自主执行：本轮最高优先级】',
        '用户要求：' + intent,
        '结合完整对话、当前项目文档、原型和用户资料，自行决定本轮修改目标、关联页面、交互、样式、脚本及实现步骤。当前预览页面和会话绑定只是指代参考，不是固定修改边界。用户明确要求的删除、替换、迁移、合并应直接完成；未涉及的内容和行为自行保持。',
        '不要求用户填写表单或选择 Skill，不要求固定交互计划、页面类型、CSS 写法或旧入口清单。需要跨页面依赖时自行处理，不改其它项目。缺少确实必要的业务口径时用普通对话询问，不猜测、不生成修改表单。',
        '自行检查真实操作、数据、导航、返回及响应式影响。收到文件或运行检查错误时保留正确改动，只修失败部分后再验；不为消除警告恢复用户明确删除的内容。',
        '调整页面身份或布局时同步处理导航、父子归属、数据和脚本引用，未涉及的稳定 ID 与绑定保持不变。',
        '本轮交付类型：' + target + '。读取已有完整内容，按需求形成完整候选；不得用局部章节或页面片段覆盖全文。',
        files ? '直接编辑完整 prototype.html' + (target === 'both' ? ' 与完整 PRD.md' : '，PRD.md 仅作参考') + '，回复只写摘要，宿主验收并保存。' : target === 'prd_only' ? '输出完整 <artifact type="prd">，不顺带修改原型。' : target === 'both' ? '输出完整 <artifact type="prototype"> 和 <artifact type="prd">，宿主验收并保存。' : '输出完整 <artifact type="prototype">，不顺带修改 PRD。'], (files && target !== 'prd_only' ? [prototypeProgressiveDelivery_js_1.PROGRESSIVE_PROTOTYPE_DELIVERY] : []), true), ['只报告实际完成和验证的结果，不声称尚未发生的保存。项目权限、版本冲突、完整文件及运行错误检查仍由宿主处理。'], false).join('\n');
}
