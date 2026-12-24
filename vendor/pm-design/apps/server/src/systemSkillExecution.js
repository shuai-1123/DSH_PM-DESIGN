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
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g = Object.create((typeof Iterator === "function" ? Iterator : Object).prototype);
    return g.next = verb(0), g["throw"] = verb(1), g["return"] = verb(2), typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (g && (g = 0, op[0] && (_ = 0)), _) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
};
var __asyncValues = (this && this.__asyncValues) || function (o) {
    if (!Symbol.asyncIterator) throw new TypeError("Symbol.asyncIterator is not defined.");
    var m = o[Symbol.asyncIterator], i;
    return m ? m.call(o) : (o = typeof __values === "function" ? __values(o) : o[Symbol.iterator](), i = {}, verb("next"), verb("throw"), verb("return"), i[Symbol.asyncIterator] = function () { return this; }, i);
    function verb(n) { i[n] = o[n] && function (v) { return new Promise(function (resolve, reject) { v = o[n](v), settle(resolve, reject, v.done, v.value); }); }; }
    function settle(resolve, reject, d, v) { Promise.resolve(v).then(function(v) { resolve({ value: v, done: d }); }, reject); }
};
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
exports.executionKinds = void 0;
exports.validateSkillExecution = validateSkillExecution;
exports.resolveExecutionSkill = resolveExecutionSkill;
exports.runSystemSkill = runSystemSkill;
exports.skillReceiptText = skillReceiptText;
exports.explicitlyRequestsSystemSkill = explicitlyRequestsSystemSkill;
exports.interpretSystemSkill = interpretSystemSkill;
exports.handleExplicitSystemSkill = handleExplicitSystemSkill;
var prototypeFreeDesign_js_1 = require("../../shared/prototypeFreeDesign.js");
var cloudDataBridge_js_1 = require("./cloudDataBridge.js");
var node_crypto_1 = require("node:crypto");
var skills_js_1 = require("./skills.js");
var skillTemplates_js_1 = require("./skillTemplates.js");
var xiaopTransport_js_1 = require("./xiaopTransport.js");
var xiaopIsolation_js_1 = require("./xiaopIsolation.js");
var hermesCloud_js_1 = require("./hermesCloud.js");
var config_js_1 = require("./config.js");
var xiaopDraft_js_1 = require("./xiaopDraft.js");
exports.executionKinds = ['requirements', 'prd', 'prototype'];
function validateSkillExecution(raw) {
    if (!raw || !exports.executionKinds.includes(raw.kind) || typeof raw.brief !== 'string' || !raw.brief.trim() || raw.brief.length > 100000 || !['draft', 'save'].includes(raw.mode))
        throw new Error('请选择需求分析、原型或 PRD，提供任务内容和输出方式');
    if (raw.projectId !== undefined && !/^[\w-]{1,100}$/.test(raw.projectId))
        throw new Error('设计编号无效');
    if (raw.mode === 'save' && !raw.projectId)
        throw new Error('保存前必须明确目标设计，不会自动创建项目');
    if (raw.templateId !== undefined && (typeof raw.templateId !== 'string' || !raw.templateId))
        throw new Error('模板编号无效');
    return { kind: raw.kind, brief: raw.brief, mode: raw.mode, projectId: raw.projectId, templateId: raw.templateId };
}
function resolveExecutionSkill(kind, userId, templateId, cloudTemplates) {
    var _a, _b;
    if (!exports.executionKinds.includes(kind))
        throw new Error('不支持的系统 Skill');
    if (templateId === prototypeFreeDesign_js_1.FREE_PROTOTYPE_DESIGN_ID) {
        if (kind !== 'prototype')
            throw new Error('自由设计仅适用于原型');
        return { content: prototypeFreeDesign_js_1.FREE_PROTOTYPE_DESIGN_PROMPT, receipt: { kind: kind, name: prototypeFreeDesign_js_1.FREE_PROTOTYPE_DESIGN_NAME, templateId: templateId, version: (0, node_crypto_1.createHash)('sha256').update(prototypeFreeDesign_js_1.FREE_PROTOTYPE_DESIGN_PROMPT).digest('hex').slice(0, 12) } };
    }
    var templates = cloudTemplates !== null && cloudTemplates !== void 0 ? cloudTemplates : (_a = (0, cloudDataBridge_js_1.getCloudBridge)()) === null || _a === void 0 ? void 0 : _a.skillTemplates;
    var template = templates ? (templateId ? templates.find(function (t) { return t.id === templateId && t.kind === kind; }) : templates.find(function (t) { return t.kind === kind && t.isDefault === 1; }) || templates.find(function (t) { return t.kind === kind; })) : (templateId ? (0, skillTemplates_js_1.getSkillTemplate)(undefined, templateId, userId) : null);
    if (templates && !template)
        throw new Error("团队 Skill 不存在，请刷新列表并检查团队服务版本");
    if (templateId && (!template || template.kind !== kind || !((_b = template.content) === null || _b === void 0 ? void 0 : _b.trim())))
        throw new Error('指定模板不存在、无权访问或类型不匹配，未降级执行');
    var content = template ? template.content : (0, skills_js_1.loadSkill)(kind);
    if (!content.trim())
        throw new Error('系统 Skill 内容为空，未执行');
    return { content: content, receipt: { kind: kind, name: (template === null || template === void 0 ? void 0 : template.name) || "\u7CFB\u7EDF".concat({ requirements: '需求分析', prd: 'PRD', prototype: '原型' }[kind], " Skill"), templateId: (template === null || template === void 0 ? void 0 : template.id) || null, version: (0, node_crypto_1.createHash)('sha256').update(content).digest('hex').slice(0, 12) } };
}
function ensureContext(req) { if (!req.xiaopContext) {
    var owner = (0, xiaopIsolation_js_1.isolationOwner)(req);
    req.xiaopContext = { owner: owner, conversationId: (0, xiaopIsolation_js_1.isolationStore)().register(owner, (0, node_crypto_1.randomUUID)()), runId: (0, node_crypto_1.randomUUID)() };
} }
function runSystemSkill(req_1, raw_1, signal_1) {
    return __awaiter(this, arguments, void 0, function (req, raw, signal, emit) {
        var input, cloudTemplates, response, skill, headers, _i, _a, key, value, projectName, base, response, data, response, saved, failure_1, content_1, _b, _c, _d, data, event_1, e_1_1, full, messages, result, unwrap, content, failure;
        var _e, e_1, _f, _g;
        var _h, _j, _k;
        if (emit === void 0) { emit = function () { }; }
        return __generator(this, function (_l) {
            switch (_l.label) {
                case 0:
                    input = validateSkillExecution(raw);
                    cloudTemplates = (_h = (0, cloudDataBridge_js_1.getCloudBridge)()) === null || _h === void 0 ? void 0 : _h.skillTemplates;
                    if (!(req.cloudDataBase && !cloudTemplates)) return [3 /*break*/, 2];
                    return [4 /*yield*/, (0, cloudDataBridge_js_1.cloudFetchJson)(req.cloudDataBase, req.cloudToken || "", "/api/skill-templates")];
                case 1:
                    response = _l.sent();
                    if (!response.ok || !Array.isArray(response.data.templates))
                        throw new Error(response.data.error || "无法读取团队 Skill");
                    cloudTemplates = response.data.templates;
                    _l.label = 2;
                case 2:
                    skill = resolveExecutionSkill(input.kind, req.user.id, input.templateId, cloudTemplates);
                    ensureContext(req);
                    headers = { 'Content-Type': 'application/json' };
                    for (_i = 0, _a = ['authorization', 'x-pm-cloud-data-base', 'x-pm-xiaop-token']; _i < _a.length; _i++) {
                        key = _a[_i];
                        value = req.get(key);
                        if (value)
                            headers[key] = value;
                    }
                    projectName = '';
                    if (!input.projectId) return [3 /*break*/, 5];
                    base = ((_j = req.cloudDataBase) === null || _j === void 0 ? void 0 : _j.replace(/\/$/, '')) || "http://127.0.0.1:".concat(config_js_1.PORT);
                    return [4 /*yield*/, fetch("".concat(base, "/api/projects/").concat(input.projectId), { headers: { Authorization: headers.authorization || '' }, signal: signal, redirect: 'error' })];
                case 3:
                    response = _l.sent();
                    if (!response.ok)
                        throw new Error('目标设计不存在或无权访问');
                    return [4 /*yield*/, response.json()];
                case 4:
                    data = _l.sent();
                    projectName = ((_k = data.project) === null || _k === void 0 ? void 0 : _k.name) || input.projectId;
                    if (raw.expectedProjectName && raw.expectedProjectName !== projectName)
                        throw new Error('指定设计名称与当前设计不一致，请切换或明确目标设计');
                    _l.label = 5;
                case 5:
                    emit(__assign(__assign({ type: 'skill' }, skill.receipt), { mode: input.mode, projectId: input.projectId || null }));
                    emit({ type: 'progress', message: "\u6B63\u5728\u4F7F\u7528".concat(skill.receipt.name, "\u2026") });
                    if (!(input.mode === 'save')) return [3 /*break*/, 19];
                    return [4 /*yield*/, fetch("http://127.0.0.1:".concat(config_js_1.PORT, "/api/projects/").concat(input.projectId, "/generate"), { method: 'POST', headers: headers, redirect: 'error', signal: signal, body: JSON.stringify({ kind: input.kind, brief: input.brief, templateId: input.templateId, systemSkill: true, systemSkillVersion: skill.receipt.version, useExisting: true }) })];
                case 6:
                    response = _l.sent();
                    if (!response.ok || !response.body)
                        throw new Error("Skill \u751F\u6210\u63A5\u53E3\u5931\u8D25\uFF08".concat(response.status, "\uFF09\uFF0C\u672A\u786E\u8BA4\u4FDD\u5B58"));
                    saved = false, failure_1 = '', content_1 = '';
                    _l.label = 7;
                case 7:
                    _l.trys.push([7, 12, 13, 18]);
                    _b = true, _c = __asyncValues((0, hermesCloud_js_1.readSse)(response.body));
                    _l.label = 8;
                case 8: return [4 /*yield*/, _c.next()];
                case 9:
                    if (!(_d = _l.sent(), _e = _d.done, !_e)) return [3 /*break*/, 11];
                    _g = _d.value;
                    _b = false;
                    data = _g;
                    event_1 = JSON.parse(data);
                    if (event_1.type === 'tool')
                        emit(event_1);
                    if (event_1.type === 'error')
                        failure_1 = event_1.message || '生成失败';
                    if (event_1.type === 'artifact')
                        content_1 = event_1.content || '';
                    if (event_1.type === 'saved')
                        saved = true;
                    _l.label = 10;
                case 10:
                    _b = true;
                    return [3 /*break*/, 8];
                case 11: return [3 /*break*/, 18];
                case 12:
                    e_1_1 = _l.sent();
                    e_1 = { error: e_1_1 };
                    return [3 /*break*/, 18];
                case 13:
                    _l.trys.push([13, , 16, 17]);
                    if (!(!_b && !_e && (_f = _c.return))) return [3 /*break*/, 15];
                    return [4 /*yield*/, _f.call(_c)];
                case 14:
                    _l.sent();
                    _l.label = 15;
                case 15: return [3 /*break*/, 17];
                case 16:
                    if (e_1) throw e_1.error;
                    return [7 /*endfinally*/];
                case 17: return [7 /*endfinally*/];
                case 18:
                    if (failure_1)
                        throw new Error(failure_1);
                    if (!saved)
                        throw new Error('生成未完成保存，请检查设计内容');
                    return [2 /*return*/, { content: content_1, receipt: __assign(__assign({}, skill.receipt), { saved: true, projectId: input.projectId, projectName: projectName }) }];
                case 19:
                    full = (0, skills_js_1.composePrompt)(input.kind, input.brief, undefined, undefined, skill.content, undefined, req.user.id).full;
                    messages = [{ role: 'system', content: full + '\n本次只生成草稿，不保存、不创建项目。直接返回文档正文，不调用工具，不添加 artifact 标签。' }, { role: 'user', content: input.brief }];
                    return [4 /*yield*/, (0, xiaopTransport_js_1.xiaopTurn)(req, messages, [], signal, function (text) { return emit({ type: 'delta', text: text }); })];
                case 20:
                    result = _l.sent();
                    unwrap = function (text) { return text.trim().replace(/^<artifact\b[^>]*>\s*/i, '').replace(/\s*<\/artifact>$/i, '').replace(/^```(?:html|markdown|md)\s*\n/i, '').replace(/\n```$/, ''); };
                    content = unwrap(result.content), failure = result.tool_calls.length ? '返回了不支持的工具' : (0, xiaopDraft_js_1.validateXiaopDraft)(input.kind, content);
                    if (!failure) return [3 /*break*/, 22];
                    emit({ type: 'progress', message: '正在按系统 Skill 校验并修正文档…' });
                    return [4 /*yield*/, (0, xiaopTransport_js_1.xiaopTurn)(req, __spreadArray(__spreadArray([], messages, true), [{ role: 'assistant', content: result.content }, { role: 'user', content: "\u6821\u9A8C\u5931\u8D25\uFF1A".concat(failure, "\u3002\u8BF7\u5B8C\u6574\u4FEE\u6B63\u6B63\u6587\uFF0C\u4E0D\u8C03\u7528\u5DE5\u5177\u3001\u4E0D\u58F0\u79F0\u4FDD\u5B58\u3002") }], false), [], signal, function () { })];
                case 21:
                    result = _l.sent();
                    content = unwrap(result.content);
                    failure = result.tool_calls.length ? '返回了不支持的工具' : (0, xiaopDraft_js_1.validateXiaopDraft)(input.kind, content);
                    _l.label = 22;
                case 22:
                    if (failure)
                        throw new Error('Skill 产物校验失败：' + failure);
                    return [2 /*return*/, { content: content, receipt: __assign(__assign({}, skill.receipt), { saved: false, projectId: input.projectId || null, projectName: projectName }) }];
            }
        });
    });
}
function skillReceiptText(receipt) { return "\u4F7F\u7528\uFF1A".concat(receipt.name, "\uFF08").concat(receipt.version, "\uFF09 \u00B7 ").concat(receipt.saved ? '已保存到「' + receipt.projectName + '」' : '草稿，未保存'); }
function explicitlyRequestsSystemSkill(text) { return /(?:系统\s*skill|系统技能|调用\s*skill|使用\s*skill)/i.test(text); }
function interpretSystemSkill(req, text, signal) {
    return __awaiter(this, void 0, void 0, function () {
        var result, value;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    ensureContext(req);
                    return [4 /*yield*/, (0, xiaopTransport_js_1.xiaopTurn)(req, [{ role: 'system', content: '识别明确的系统Skill任务，只返回JSON {"kind":"requirements|prd|prototype|unknown","save":false,"create":false,"targetName":"","question":""}。分析需求=requirements，写交互原型=prototype，写PRD=prd。只有明确要求保存、写入、修改已有设计或新建设计时save为true；明确新建设计/原型才create为true。targetName只能提取用户原文给出的设计名称，不能猜ID。单纯分析默认草稿。多种产物同时请求、类型不清则unknown并询问；新增需求池不是Skill生成任务。' }, { role: 'user', content: text }], [], signal, function () { })];
                case 1:
                    result = _a.sent();
                    value = JSON.parse(result.content.trim().replace(/^```json\s*/, '').replace(/\s*```$/, ''));
                    if (!value || !['requirements', 'prd', 'prototype', 'unknown'].includes(value.kind) || typeof value.save !== 'boolean' || typeof value.create !== 'boolean' || typeof value.targetName !== 'string' || typeof value.question !== 'string')
                        throw new Error('系统 Skill 意图不明确，请说明产物类型和是否保存');
                    return [2 /*return*/, value];
            }
        });
    });
}
// Explicit requests use semantic task selection, not keyword-based document type routing.
function handleExplicitSystemSkill(req, res, text, entry) {
    return __awaiter(this, void 0, void 0, function () {
        var controller, timer, send, heartbeat, intent, projectId, result, base, saved, error_1;
        var _a, _b, _c, _d;
        return __generator(this, function (_e) {
            switch (_e.label) {
                case 0:
                    if (!explicitlyRequestsSystemSkill(text))
                        return [2 /*return*/, false];
                    controller = new AbortController();
                    timer = setTimeout(function () { return controller.abort(); }, 1200000);
                    res.on('close', function () { if (!res.writableEnded)
                        controller.abort(); });
                    ensureContext(req);
                    res.set({ 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', 'X-Accel-Buffering': 'no' });
                    res.flushHeaders();
                    send = function (event) { if (!res.destroyed)
                        res.write("data: ".concat(JSON.stringify(event), "\n\n")); };
                    heartbeat = setInterval(function () { if (!res.destroyed)
                        res.write(': heartbeat\n\n'); }, 15000);
                    _e.label = 1;
                case 1:
                    _e.trys.push([1, 7, 8, 9]);
                    return [4 /*yield*/, interpretSystemSkill(req, text, controller.signal)];
                case 2:
                    intent = _e.sent();
                    projectId = req.params.projectId || ((_a = req.body) === null || _a === void 0 ? void 0 : _a.projectId);
                    if (!(intent.kind === 'unknown' || intent.create || (intent.save === true && !projectId))) return [3 /*break*/, 3];
                    send({ type: 'delta', text: intent.question || '请明确产物类型及保存到哪个设计；也可以指定仅输出草稿。' });
                    return [3 /*break*/, 6];
                case 3: return [4 /*yield*/, runSystemSkill(req, { kind: intent.kind, brief: text, mode: intent.save === true ? 'save' : 'draft', projectId: projectId, templateId: (_b = req.body) === null || _b === void 0 ? void 0 : _b.templateId, expectedProjectName: intent.targetName || undefined }, controller.signal, function (event) { if (event.type === 'delta' && entry === 'studio')
                        send(event);
                    else if (event.type === 'progress')
                        send({ type: 'delta', text: event.message + '\n' });
                    else if (event.type === 'skill' || event.type === 'tool')
                        send(event); })];
                case 4:
                    result = _e.sent();
                    if (entry === 'xiaop')
                        send({ type: 'draft', documentType: intent.kind, name: '系统 Skill 产物', content: result.content });
                    else if (result.receipt.saved)
                        send({ type: 'saved', documentType: intent.kind });
                    send({ type: 'delta', text: '\n' + skillReceiptText(result.receipt) });
                    if (!(entry === 'studio' && projectId)) return [3 /*break*/, 6];
                    base = ((_c = req.cloudDataBase) === null || _c === void 0 ? void 0 : _c.replace(/\/$/, '')) || "http://127.0.0.1:".concat(config_js_1.PORT);
                    return [4 /*yield*/, fetch("".concat(base, "/api/projects/").concat(projectId, "/chat/messages"), { method: 'POST', signal: controller.signal, redirect: 'error', headers: { Authorization: req.get('authorization') || '', 'Content-Type': 'application/json' }, body: JSON.stringify({ threadId: ((_d = req.body) === null || _d === void 0 ? void 0 : _d.threadId) || '', messages: [{ role: 'user', content: text }, { role: 'assistant', content: result.content + '\n\n' + skillReceiptText(result.receipt) }] }) })];
                case 5:
                    saved = _e.sent();
                    if (!saved.ok)
                        send({ type: 'delta', text: '\n文档执行结束，但聊天记录保存失败，请保留当前结果。' });
                    _e.label = 6;
                case 6: return [3 /*break*/, 9];
                case 7:
                    error_1 = _e.sent();
                    send({ type: 'error', message: error_1 instanceof Error ? error_1.message : '系统 Skill 执行失败' });
                    return [3 /*break*/, 9];
                case 8:
                    clearTimeout(timer);
                    clearInterval(heartbeat);
                    send(entry === 'xiaop' ? { type: 'done' } : { type: 'end', mode: 'chat' });
                    res.end();
                    return [7 /*endfinally*/];
                case 9: return [2 /*return*/, true];
            }
        });
    });
}
