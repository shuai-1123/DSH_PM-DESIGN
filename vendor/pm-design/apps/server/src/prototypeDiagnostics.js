"use strict";
var __assign = (this && this.__assign) || function () {
    __assign = Object.assign || function(t) {
        for (var s, i = 1, n = arguments.length; i < n; i++) {
            s = arguments[i];
            for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p))
                t[p] = s[p];
        }
        return t;
    };
    return __assign.apply(this, arguments);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.prototypeFailureDiagnosis = prototypeFailureDiagnosis;
exports.prototypeRepairGuidance = prototypeRepairGuidance;
exports.shouldRepairPrototypeFailure = shouldRepairPrototypeFailure;
exports.redactPrototypeDiagnostic = redactPrototypeDiagnostic;
exports.recordPrototypeDiagnostic = recordPrototypeDiagnostic;
var node_fs_1 = require("node:fs");
var node_path_1 = require("node:path");
function classifyPrototypeFailure(reason) {
    var _a;
    if (/预览提取遗漏|独立预览.*依赖.*未完整保留|合并.*(?:丢失|遗漏)/.test(reason))
        return { code: 'HOST_DELIVERY_INTEGRITY_FAILED', summary: '宿主预览或合并结果不完整', action: '候选已保留，正式原型未覆盖；需要检查宿主的合并与预览处理，不通过重画业务页面修复。' };
    var issue = (_a = String(reason).match(/\[(INTERACTION_[A-Z_]+)\]/)) === null || _a === void 0 ? void 0 : _a[1];
    if (issue && /UNRESOLVED|AMBIGUOUS/.test(issue))
        return { code: issue, summary: "交互定位或验证条件尚未确认", action: "候选结果已保留，正式原型未覆盖；请补充控件定位或前置条件后重新验证。" };
    if (issue)
        return { code: issue, summary: "本轮交互未达到预期结果", action: "请按执行详情修复对应操作，保留已完成内容后重新验证。" };
    var text = String(reason || '');
    if (/Codex.*(?:实时通道.*超时|没有有效输出|生成已达到总时限)/.test(text))
        return { code: 'AGENT_STREAM_TIMEOUT', summary: '智能体输出中断或达到时限', action: '已收到的组件和草稿保留；可继续生成未完成页面，不通过重画页面修复通道问题。' };
    if (/桌面预览连接|验收适配器|App 内置预览验收暂不可用/.test(text))
        return { code: 'PREVIEW_UNAVAILABLE', summary: '桌面预览验收环境异常', action: '已跳过浏览器检查并保留 AI 结果；本次结果未经浏览器验证。' };
    if (/超时|Timeout/i.test(text))
        return { code: 'PREVIEW_TIMEOUT', summary: '预览检查超时', action: '可稍后重试；重复出现时请查看执行详情。' };
    if (/浏览器不可用|浏览器不(?:支持|可用)|验收浏览器|预览服务/.test(text))
        return { code: 'PREVIEW_UNAVAILABLE', summary: '预览检查服务暂不可用', action: '请在预览服务恢复后重试。' };
    if (/版本|revision|冲突|已更新/i.test(text))
        return { code: 'REVISION_CONFLICT', summary: '正式原型在处理期间已有更新', action: '请刷新最新版本后重新提交修改。' };
    if (/已有交互保护失败/.test(text))
        return { code: 'INTERACTION_PRESERVATION_FAILED', summary: '已有交互发生变化，尚未通过保护检查', action: '系统会结合原始需求自动修正；需求内的迁移、合并、替换或删除由 AI 判断，需求外的交互仍须保留。' };
    if (/范围|越界|未授权|授权.*(?:找不到|无法定位)/.test(text))
        return { code: 'SCOPE_VALIDATION_FAILED', summary: '修改范围或目标页面未能确认', action: '请核对所选页面和修改范围后重试。' };
    if (/交互|函数|按钮|TypeError|ReferenceError|addEventListener|点击/i.test(text))
        return { code: 'INTERACTION_VALIDATION_FAILED', summary: '页面交互检查未通过', action: '请查看执行详情中的具体检查项，再继续修复。' };
    if (/样式|CSS|布局|视口|弹窗|遮罩/i.test(text))
        return { code: 'LAYOUT_VALIDATION_FAILED', summary: '页面布局或弹窗显示检查未通过', action: '请查看执行详情中的具体检查项，再继续修复。' };
    if (/没有(?:写入|修改)|无法读取|未返回|未得到|缺少.*产物|无.*产物/.test(text))
        return { code: 'DELIVERY_MISSING', summary: '没有得到可保存的原型修改结果', action: '请继续本轮修改，完成源码编辑后再提交。' };
    return { code: 'PROTOTYPE_VALIDATION_FAILED', summary: '原型最终检查未通过', action: '请查看执行详情中的诊断记录，再继续本轮修改。' };
}
function prototypeFailureDiagnosis(reason) {
    var diagnosis = classifyPrototypeFailure(reason);
    var outcome = diagnosis.code === 'HOST_DELIVERY_INTEGRITY_FAILED' ? 'host-integrity' : /UNRESOLVED|AMBIGUOUS/.test(diagnosis.code) ? 'unverifiable' : /PREVIEW_UNAVAILABLE|PREVIEW_TIMEOUT|AGENT_STREAM_TIMEOUT/.test(diagnosis.code) ? 'environment' : 'failed';
    return __assign(__assign({}, diagnosis), { outcome: outcome, repairStrategy: outcome === 'host-integrity' ? 'repair-host' : outcome === 'unverifiable' ? 'locate' : outcome === 'environment' ? 'retry-environment' : diagnosis.code === 'REVISION_CONFLICT' ? 'refresh' : 'repair' });
}
/** Never ask the model to redraw a page to repair a locator or unavailable browser. */
function prototypeRepairGuidance(reason, previousReason) {
    if (previousReason === void 0) { previousReason = ''; }
    var diagnosis = prototypeFailureDiagnosis(reason);
    if (diagnosis.outcome === 'host-integrity')
        return '【宿主交付异常】保留智能体候选，检查宿主合并和预览提取链路；不得要求智能体重画页面来适配错误的提取逻辑。';
    if (diagnosis.outcome === 'environment')
        return '【验收环境异常】保留当前候选，不通过重画页面解决浏览器或网络环境问题；不得声称已验证。';
    if (diagnosis.outcome === 'unverifiable')
        return '【交互定位定向修复】这不是已经证实的业务交互失败。核对计划中的页面归属、data-parent-screen、aria-label、triggerId 以及 setup 前置操作；只修复定位和必要入口，不能添加无关业务操作、改写验收计划或重画页面。' + (reason === previousReason ? '同一定位问题再次出现，请先核对候选源码和关联弹窗，不重复生成相同内容。' : '');
    return '【交付定向修复】只修复当前报错的源码、依赖或保存问题；业务实现与自检遵循原任务计划，保留其他页面和已有交互，不扩大授权范围，不增加验收项目。' + (reason === previousReason ? '同一错误再次出现，先验证实际绑定与目标状态，再做最小修改。' : '');
}
function shouldRepairPrototypeFailure(reason) { var d = prototypeFailureDiagnosis(reason); return d.outcome !== 'environment' && d.outcome !== 'host-integrity' && d.code !== 'REVISION_CONFLICT'; }
/** Safe enough for authenticated run history; never include source fragments or credentials. */
function redactPrototypeDiagnostic(value) { return String(value || '').replace(/<[^>]*>/g, '[源码片段]').replace(/https?:\/\/[^\s，。；）)]+/g, '[地址]').replace(/(?:\/(?:Users|home|private|var|tmp)\/|[A-Za-z]:\\)[^\s，。；）)]+/g, '[本地路径]').replace(/((?:authorization|api[_-]?key|accessKeySecret|secretKey|token|password)\s*[:=]\s*)(?:Bearer\s+)?[^\s,;]+/gi, '$1[已隐藏]').slice(0, 3000); }
function recordPrototypeDiagnostic(directory, input) {
    var _a;
    var diagnosis = prototypeFailureDiagnosis(input.reason);
    var record = __assign(__assign({ at: new Date().toISOString(), runId: input.runId, stage: input.stage, round: input.round }, diagnosis), { context: (_a = redactPrototypeDiagnostic(input.reason).match(/（页面=([^；]+)；操作=([^）]+)）/)) === null || _a === void 0 ? void 0 : _a.slice(1), reason: redactPrototypeDiagnostic(input.reason) });
    if (directory)
        try {
            var file = node_path_1.default.join(directory, 'validation-diagnostics.jsonl');
            if (!node_fs_1.default.existsSync(file) || node_fs_1.default.statSync(file).size < 1024 * 1024)
                node_fs_1.default.appendFileSync(file, JSON.stringify(record) + '\n', { mode: 384 });
        }
        catch (error) {
            console.warn('[prototype-diagnostic-write]', error instanceof Error ? error.name : 'write-error');
        }
    return record;
}
