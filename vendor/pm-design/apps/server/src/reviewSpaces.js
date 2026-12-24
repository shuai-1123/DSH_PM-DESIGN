"use strict";
var __extends = (this && this.__extends) || (function () {
    var extendStatics = function (d, b) {
        extendStatics = Object.setPrototypeOf ||
            ({ __proto__: [] } instanceof Array && function (d, b) { d.__proto__ = b; }) ||
            function (d, b) { for (var p in b) if (Object.prototype.hasOwnProperty.call(b, p)) d[p] = b[p]; };
        return extendStatics(d, b);
    };
    return function (d, b) {
        if (typeof b !== "function" && b !== null)
            throw new TypeError("Class extends value " + String(b) + " is not a constructor or null");
        extendStatics(d, b);
        function __() { this.constructor = d; }
        d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
    };
})();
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
exports.ReviewResultFormatError = exports.ReviewSpaceError = void 0;
exports.getReviewSpace = getReviewSpace;
exports.currentReviewSpace = currentReviewSpace;
exports.createReviewSpace = createReviewSpace;
exports.restartReviewSpace = restartReviewSpace;
exports.reviewMaterialsText = reviewMaterialsText;
exports.parseReviewResult = parseReviewResult;
exports.runReviewSpace = runReviewSpace;
exports.addReviewChatMessage = addReviewChatMessage;
exports.retryReviewChatMessage = retryReviewChatMessage;
exports.runReviewChatQueue = runReviewChatQueue;
exports.updateReviewIssue = updateReviewIssue;
exports.allReviewResults = allReviewResults;
exports.renderReviewReport = renderReviewReport;
exports.prepareReviewSpaceCompletion = prepareReviewSpaceCompletion;
exports.archiveReviewSpace = archiveReviewSpace;
exports.completeReviewSpace = completeReviewSpace;
var reviewLiveProgress_js_1 = require("./reviewLiveProgress.js");
var node_crypto_1 = require("node:crypto");
var db_js_1 = require("./db.js");
var prdReviews_js_1 = require("./prdReviews.js");
var reviewSpace_js_1 = require("../../shared/reviewSpace.js");
var ReviewSpaceError = /** @class */ (function (_super) {
    __extends(ReviewSpaceError, _super);
    function ReviewSpaceError(message, status) {
        if (status === void 0) { status = 400; }
        var _this = _super.call(this, message) || this;
        _this.status = status;
        return _this;
    }
    return ReviewSpaceError;
}(Error));
exports.ReviewSpaceError = ReviewSpaceError;
var active = new Set();
var activeChat = new Set();
function table() { (0, db_js_1.getDb)().exec("CREATE TABLE IF NOT EXISTS review_spaces (id TEXT PRIMARY KEY,project_id TEXT NOT NULL,state TEXT NOT NULL,created_at TEXT NOT NULL); CREATE INDEX IF NOT EXISTS review_spaces_project ON review_spaces(project_id,created_at)"); }
function persist(space) { space.updatedAt = (0, db_js_1.nowIso)(); (0, db_js_1.getDb)().prepare('UPDATE review_spaces SET state=? WHERE id=? AND project_id=?').run(JSON.stringify(space), space.id, space.projectId); return space; }
function getReviewSpace(projectId, id) {
    table();
    var row = (0, db_js_1.getDb)().prepare('SELECT state FROM review_spaces WHERE id=? AND project_id=?').get(id, projectId);
    if (!row)
        throw new ReviewSpaceError('评审空间不存在', 404);
    var space = JSON.parse(row.state);
    if (space.status === 'running' && !active.has(space.id)) {
        space.status = 'failed';
        space.error = '评审服务曾中断，已保留前序结果，请继续评审。';
        persist(space);
    }
    if (space.chatBusy && !activeChat.has(space.id)) {
        space.chatBusy = false;
        space.chatRole = undefined;
        space.chatError = '讨论回复曾中断，请重试该条消息。';
        for (var _i = 0, _a = space.chat || []; _i < _a.length; _i++) {
            var message = _a[_i];
            if (message.state === 'answering') {
                message.state = 'failed';
                message.error = space.chatError;
            }
        }
        persist(space);
    }
    return space;
}
function currentReviewSpace(projectId) {
    table();
    var row = (0, db_js_1.getDb)().prepare("SELECT id FROM review_spaces WHERE project_id=? AND json_extract(state,'$.status') NOT IN ('completed','superseded') ORDER BY created_at DESC LIMIT 1").get(projectId);
    return row ? getReviewSpace(projectId, row.id) : null;
}
function createReviewSpace(projectId, userId, materials) {
    table();
    return (0, db_js_1.getDb)().transaction(function () {
        var existing = currentReviewSpace(projectId);
        if (existing)
            return existing;
        for (var _i = 0, _a = ['prd', 'prototype']; _i < _a.length; _i++) {
            var key = _a[_i];
            var item = materials === null || materials === void 0 ? void 0 : materials[key];
            if (!item || typeof item.content !== 'string' || item.content.length > 10 * 1024 * 1024 || !Number.isInteger(item.revision) || item.revision < 0)
                throw new ReviewSpaceError('无效的评审材料或版本');
        }
        if (!materials.prd.content.trim() && !materials.prototype.content.trim())
            throw new ReviewSpaceError('请先准备原型或PRD');
        if (materials.requirements !== undefined && (typeof materials.requirements !== 'string' || materials.requirements.length > 300000))
            throw new ReviewSpaceError('需求说明过长');
        // Keep the exact snapshot. Only embedded binary assets are excluded from model input.
        reviewMaterialsText(materials);
        var timestamp = (0, db_js_1.nowIso)();
        var space = { id: (0, node_crypto_1.randomUUID)(), projectId: projectId, createdBy: userId, createdAt: timestamp, updatedAt: timestamp, status: 'ready', materials: materials, results: [], progress: '材料已就绪', error: '' };
        (0, db_js_1.getDb)().prepare('INSERT INTO review_spaces(id,project_id,state,created_at) VALUES(?,?,?,?)').run(space.id, projectId, JSON.stringify(space), timestamp);
        return space;
    })();
}
function restartReviewSpace(projectId, id, userId, materials) {
    return (0, db_js_1.getDb)().transaction(function () {
        var previous = getReviewSpace(projectId, id), current = currentReviewSpace(projectId);
        if (previous.status === 'superseded' || current && current.id !== id)
            throw new ReviewSpaceError('本轮已有更新的评审，请返回当前评审', 409);
        if (active.has(id) || activeChat.has(id) || previous.status === 'running' || previous.chatBusy)
            throw new ReviewSpaceError('请等待本轮评审或回复结束后再重新评审', 409);
        if (previous.report && previous.status !== 'completed')
            throw new ReviewSpaceError('请先确认本轮回填结果，再重新评审', 409);
        if (previous.status !== 'completed') {
            previous.status = 'superseded';
            persist(previous);
        }
        var next = createReviewSpace(projectId, userId, materials);
        next.previousSpaceId = previous.id;
        persist(next);
        previous.supersededBy = next.id;
        persist(previous);
        return next;
    })();
}
function reviewMaterialsText(materials) {
    var prototype = materials.prototype.content.replace(/data:(?:image|font|application|audio|video)\/[^\s"'<>)]*/gi, '[内嵌二进制资源已省略，未检查该资源的视觉内容]');
    var text = JSON.stringify(__assign(__assign({}, materials), { prototype: __assign(__assign({}, materials.prototype), { content: prototype }) }));
    return text;
}
function requiredText(value, key, max) {
    if (max === void 0) { max = 4000; }
    if (typeof value !== 'string' || !value.trim() || value.length > max)
        throw new Error("\u8BC4\u5BA1\u7ED3\u679C\u7F3A\u5C11\u6709\u6548\u7684".concat(key));
    return value.trim();
}
function textList(value, key) { if (!Array.isArray(value) || value.length > 40)
    throw new Error("\u8BC4\u5BA1\u7ED3\u679C\u7684".concat(key, "\u683C\u5F0F\u65E0\u6548")); return value.map(function (item) { return requiredText(item, key); }); }
var ReviewResultFormatError = /** @class */ (function (_super) {
    __extends(ReviewResultFormatError, _super);
    function ReviewResultFormatError() {
        return _super !== null && _super.apply(this, arguments) || this;
    }
    return ReviewResultFormatError;
}(Error));
exports.ReviewResultFormatError = ReviewResultFormatError;
function parseReviewResult(raw, role, previous) {
    try {
        return parseReviewResultValue(raw, role, previous);
    }
    catch (error) {
        throw new ReviewResultFormatError(error instanceof SyntaxError ? '评审结果不是完整JSON' : error instanceof Error ? error.message : '评审结果格式无效');
    }
}
function parseReviewResultValue(raw, role, previous) {
    var text = raw.trim().replace(/^```(?:json)?\s*/, '').replace(/\s*```$/, '');
    var value = JSON.parse(text);
    if (!value || !['通过', '有条件通过', '不通过'].includes(value.verdict) || !Array.isArray(value.issues) || value.issues.length > 40)
        throw new Error('评审结果格式无效，请重试当前总监');
    var previousIds = new Set(previous.flatMap(function (result) { return result.issues.map(function (issue) { return issue.id; }); }));
    var issues = value.issues.map(function (item, index) {
        if (!item || !['阻塞项', '重要问题', '优化建议'].includes(item.severity) || !['prd', 'prototype', 'both'].includes(item.source))
            throw new Error('评审问题的级别或来源无效');
        var reference = typeof item.relatedIssueId === 'string' ? item.relatedIssueId.trim() : '';
        var relatedIssueId = previousIds.has(reference) ? reference : undefined;
        return __assign(__assign({ id: "".concat(role, "-").concat(index + 1), role: role, title: requiredText(item.title, '问题标题', 300), severity: item.severity, source: item.source, location: requiredText(item.location, '位置', 500), evidence: requiredText(item.evidence, '证据'), impact: requiredText(item.impact, '影响'), suggestion: requiredText(item.suggestion, '建议') }, (relatedIssueId ? { relatedIssueId: relatedIssueId } : {})), { status: '待处理', note: '' });
    });
    var questions = textList(value.questions, '待确认事项');
    var checks;
    if (value.checks !== undefined) {
        var criteria = reviewSpace_js_1.REVIEW_CRITERIA[role];
        var byId_1 = new Map();
        if (!Array.isArray(value.checks) || value.checks.length > 40)
            throw new Error('逐项评审结论格式无效');
        var statusAliases = { '通过': '通过', '已通过': '通过', '有缺口': '有缺口', '不通过': '有缺口', '未通过': '有缺口', '待确认': '待确认', '需确认': '待确认', '待核实': '待确认', '不适用': '不适用' };
        var _loop_1 = function (item) {
            var rawId = typeof (item === null || item === void 0 ? void 0 : item.id) === 'string' ? item.id.trim() : '';
            var id = rawId.toLowerCase().replace(/_/g, '-');
            var title = typeof (item === null || item === void 0 ? void 0 : item.title) === 'string' ? item.title.trim() : '';
            var criterion = criteria.find(function (entry) { return entry.id === id; }) || criteria.find(function (entry) { return entry.title === rawId || entry.title === title; });
            var statusText = typeof (item === null || item === void 0 ? void 0 : item.status) === 'string' ? item.status.trim() : '';
            var status_1 = Object.hasOwn(statusAliases, statusText) ? statusAliases[statusText] : undefined;
            if (!criterion)
                throw new Error('逐项评审结论包含未知检查项，请使用本角色清单中的id');
            if (!status_1)
                throw new Error('逐项评审结论包含无效状态，只能使用通过、有缺口、待确认、不适用');
            var detail = requiredText(item.detail, '逐项评审依据', 3000), existing = byId_1.get(criterion.id);
            if (existing) {
                if (existing.status !== status_1)
                    throw new Error('同一检查项存在相互冲突的状态，请依据事实统一判断，不得机械取较严重状态');
                if (existing.detail !== detail)
                    existing.detail = requiredText("".concat(existing.detail, "\n").concat(detail), '逐项评审依据', 3000);
            }
            else
                byId_1.set(criterion.id, { id: criterion.id, title: criterion.title, status: status_1, detail: detail });
        };
        for (var _i = 0, _a = value.checks; _i < _a.length; _i++) {
            var item = _a[_i];
            _loop_1(item);
        }
        var parsedChecks = criteria.flatMap(function (criterion) { var check = byId_1.get(criterion.id); return check ? [check] : []; });
        checks = parsedChecks;
    }
    var hasBlocker = issues.some(function (issue) { return issue.severity === '阻塞项'; });
    var hasRequiredGap = issues.some(function (issue) { return issue.severity === '重要问题'; }) || (checks === null || checks === void 0 ? void 0 : checks.some(function (check) { return check.status === '有缺口' || check.status === '待确认'; }));
    if (value.verdict === '不通过' && !hasBlocker)
        throw new Error('总体判为不通过但没有有证据的阻塞项，请统一总体结论与问题级别');
    if ((checks === null || checks === void 0 ? void 0 : checks.length) && !hasBlocker && !hasRequiredGap) {
        if (questions.length)
            throw new Error('检查项全部通过但另有未归类待确认问题，请将必要待确认归入相关检查项，优化建议不能冒充必要缺口');
        if (value.verdict === '有条件通过')
            throw new Error('检查项全部通过且无重要问题，不应仅因优化建议判有条件通过，请依据事实统一结论');
    }
    var verdict = value.verdict === '不通过' || issues.some(function (issue) { return issue.severity === '阻塞项'; }) ? '不通过' : issues.some(function (issue) { return issue.severity === '重要问题'; }) || questions.length || (checks === null || checks === void 0 ? void 0 : checks.some(function (check) { return check.status === '有缺口' || check.status === '待确认'; })) || value.verdict !== '通过' ? '有条件通过' : '通过';
    return __assign(__assign({}, (checks ? { checks: checks } : {})), { createdAt: (0, db_js_1.nowIso)(), role: role, verdict: verdict, summary: requiredText(value.summary, '结论'), coverage: requiredText(value.coverage, '检查范围'), issues: issues, questions: questions, scenarios: textList(value.scenarios, '测试场景') });
}
function parseReviewExecution(raw, role, previous) { var result = parseReviewResult(typeof raw === 'string' ? raw : raw.content, role, previous); if (typeof raw !== 'string')
    result.toolEvidence = raw.toolEvidence; return result; }
function runReviewSpace(projectId, id, execute) {
    return __awaiter(this, void 0, void 0, function () {
        var space, _loop_2, _i, _a, role, error_1, latest;
        return __generator(this, function (_b) {
            switch (_b.label) {
                case 0:
                    space = getReviewSpace(projectId, id);
                    if (space.status === 'superseded')
                        throw new ReviewSpaceError('本轮为历史记录，请返回当前评审', 409);
                    if (active.has(id) || space.status === 'running')
                        throw new ReviewSpaceError('本轮正在评审，请等待', 409);
                    if (space.status === 'completed' || space.status === 'reviewed')
                        return [2 /*return*/, space];
                    active.add(id);
                    space.status = 'running';
                    space.error = '';
                    persist(space);
                    _b.label = 1;
                case 1:
                    _b.trys.push([1, 6, 7, 8]);
                    _loop_2 = function (role) {
                        var writer, raw, result, latest;
                        return __generator(this, function (_c) {
                            switch (_c.label) {
                                case 0:
                                    space.chat = getReviewSpace(projectId, id).chat;
                                    space.currentRole = role.id;
                                    space.progressStartedAt = (0, db_js_1.nowIso)();
                                    space.progress = "".concat(role.name, "\u6B63\u5728\u5206\u6790");
                                    persist(space);
                                    writer = (0, reviewLiveProgress_js_1.createReviewProgressWriter)(function (text) { var fresh = getReviewSpace(projectId, id); fresh.progress = text; persist(fresh); });
                                    raw = void 0;
                                    _c.label = 1;
                                case 1:
                                    _c.trys.push([1, , 3, 4]);
                                    return [4 /*yield*/, execute(role.id, space, function (text) { return writer.update(text); })];
                                case 2:
                                    raw = _c.sent();
                                    return [3 /*break*/, 4];
                                case 3:
                                    writer.close();
                                    return [7 /*endfinally*/];
                                case 4:
                                    result = parseReviewExecution(raw, role.id, space.results);
                                    latest = getReviewSpace(projectId, id);
                                    space.results = latest.results;
                                    space.chat = latest.chat;
                                    space.results.push(result);
                                    persist(space);
                                    return [2 /*return*/];
                            }
                        });
                    };
                    _i = 0, _a = reviewSpace_js_1.REVIEW_ROLES.slice(space.results.length);
                    _b.label = 2;
                case 2:
                    if (!(_i < _a.length)) return [3 /*break*/, 5];
                    role = _a[_i];
                    return [5 /*yield**/, _loop_2(role)];
                case 3:
                    _b.sent();
                    _b.label = 4;
                case 4:
                    _i++;
                    return [3 /*break*/, 2];
                case 5:
                    space.status = 'reviewed';
                    space.currentRole = undefined;
                    space.progress = '三位总监已完成，请确认并完成评审';
                    persist(space);
                    return [3 /*break*/, 8];
                case 6:
                    error_1 = _b.sent();
                    latest = getReviewSpace(projectId, id);
                    space.results = latest.results;
                    space.chat = latest.chat;
                    space.status = 'failed';
                    space.error = error_1 instanceof Error ? error_1.message : '评审失败，请重试';
                    space.progress = '评审已暂停';
                    persist(space);
                    return [3 /*break*/, 8];
                case 7:
                    active.delete(id);
                    return [7 /*endfinally*/];
                case 8: return [2 /*return*/, space];
            }
        });
    });
}
function addReviewChatMessage(projectId, id, content, targetRole) {
    if (targetRole === void 0) { targetRole = 'all'; }
    return (0, db_js_1.getDb)().transaction(function () {
        var space = getReviewSpace(projectId, id);
        if (space.status === 'completed' || space.status === 'superseded')
            throw new ReviewSpaceError('本轮已归档，请发起新一轮评审', 409);
        if (space.report)
            throw new ReviewSpaceError('本轮已开始回填，请先重试完成评审以确认保存结果', 409);
        if (typeof content !== 'string' || !content.trim() || content.length > 6000)
            throw new ReviewSpaceError('请输入6000字以内的补充或问题');
        if (targetRole !== 'all' && !reviewSpace_js_1.REVIEW_ROLES.some(function (role) { return role.id === targetRole; }))
            throw new ReviewSpaceError('请选择有效的讨论对象');
        if ((space.chat || []).length >= 80)
            throw new ReviewSpaceError('本轮讨论已达到上限，请完成后发起新一轮评审');
        var message = { id: (0, node_crypto_1.randomUUID)(), author: 'user', content: content.trim(), createdAt: (0, db_js_1.nowIso)(), targetRole: targetRole, state: 'queued' };
        space.chat = __spreadArray(__spreadArray([], (space.chat || []), true), [message], false);
        space.report = undefined;
        space.completedAt = undefined;
        return persist(space);
    })();
}
function retryReviewChatMessage(projectId, id, messageId) {
    var _a;
    var space = getReviewSpace(projectId, id);
    if (space.status === 'completed' || space.status === 'superseded')
        throw new ReviewSpaceError('本轮已归档', 409);
    if (space.report)
        throw new ReviewSpaceError('本轮已开始回填，请先确认保存结果', 409);
    var message = (_a = space.chat) === null || _a === void 0 ? void 0 : _a.find(function (item) { return item.id === messageId && item.author === 'user'; });
    if (!message || message.state !== 'failed')
        throw new ReviewSpaceError('这条消息无需重试', 409);
    message.state = 'queued';
    message.error = undefined;
    space.chatError = '';
    return persist(space);
}
function runReviewChatQueue(projectId, id, execute) {
    return __awaiter(this, void 0, void 0, function () {
        var space, _loop_3, state_1;
        var _a, _b;
        return __generator(this, function (_c) {
            switch (_c.label) {
                case 0:
                    space = getReviewSpace(projectId, id);
                    if (activeChat.has(id) || space.status !== 'reviewed')
                        return [2 /*return*/, space];
                    activeChat.add(id);
                    _c.label = 1;
                case 1:
                    _c.trys.push([1, , 5, 6]);
                    _loop_3 = function () {
                        var message, roles, _loop_4, _i, roles_1, role, current, error_2, current;
                        return __generator(this, function (_d) {
                            switch (_d.label) {
                                case 0:
                                    space = getReviewSpace(projectId, id);
                                    message = (_a = space.chat) === null || _a === void 0 ? void 0 : _a.find(function (item) { return item.author === 'user' && item.state === 'queued'; });
                                    if (!message)
                                        return [2 /*return*/, "break"];
                                    message.state = 'answering';
                                    space.chatBusy = true;
                                    space.chatError = '';
                                    persist(space);
                                    roles = message.targetRole === 'all' ? reviewSpace_js_1.REVIEW_ROLES : reviewSpace_js_1.REVIEW_ROLES.filter(function (role) { return role.id === message.targetRole; });
                                    _d.label = 1;
                                case 1:
                                    _d.trys.push([1, 6, , 7]);
                                    _loop_4 = function (role) {
                                        var writer, raw, result;
                                        return __generator(this, function (_e) {
                                            switch (_e.label) {
                                                case 0:
                                                    space = getReviewSpace(projectId, id);
                                                    if ((_b = space.chat) === null || _b === void 0 ? void 0 : _b.some(function (reply) { return reply.replyTo === message.id && reply.role === role.id; }))
                                                        return [2 /*return*/, "continue"];
                                                    space.chatRole = role.id;
                                                    space.progressStartedAt = (0, db_js_1.nowIso)();
                                                    space.progress = "".concat(role.name, "\u6B63\u5728\u56DE\u590D");
                                                    persist(space);
                                                    writer = (0, reviewLiveProgress_js_1.createReviewProgressWriter)(function (text) { var fresh = getReviewSpace(projectId, id); fresh.progress = text; persist(fresh); });
                                                    raw = void 0;
                                                    _e.label = 1;
                                                case 1:
                                                    _e.trys.push([1, , 3, 4]);
                                                    return [4 /*yield*/, execute(role.id, space, message, function (text) { return writer.update(text); })];
                                                case 2:
                                                    raw = _e.sent();
                                                    return [3 /*break*/, 4];
                                                case 3:
                                                    writer.close();
                                                    return [7 /*endfinally*/];
                                                case 4:
                                                    result = parseReviewExecution(raw, role.id, allReviewResults(space));
                                                    result.issues = result.issues.map(function (issue, index) { return (__assign(__assign({}, issue), { id: "".concat(role.id, "-").concat(message.id.slice(0, 8), "-").concat(index + 1) })); });
                                                    space = getReviewSpace(projectId, id);
                                                    space.chat.push({ id: (0, node_crypto_1.randomUUID)(), author: 'agent', content: result.summary, createdAt: (0, db_js_1.nowIso)(), role: role.id, replyTo: message.id, result: result });
                                                    persist(space);
                                                    return [2 /*return*/];
                                            }
                                        });
                                    };
                                    _i = 0, roles_1 = roles;
                                    _d.label = 2;
                                case 2:
                                    if (!(_i < roles_1.length)) return [3 /*break*/, 5];
                                    role = roles_1[_i];
                                    return [5 /*yield**/, _loop_4(role)];
                                case 3:
                                    _d.sent();
                                    _d.label = 4;
                                case 4:
                                    _i++;
                                    return [3 /*break*/, 2];
                                case 5:
                                    space = getReviewSpace(projectId, id);
                                    current = space.chat.find(function (item) { return item.id === message.id; });
                                    current.state = 'answered';
                                    current.error = undefined;
                                    persist(space);
                                    return [3 /*break*/, 7];
                                case 6:
                                    error_2 = _d.sent();
                                    space = getReviewSpace(projectId, id);
                                    current = space.chat.find(function (item) { return item.id === message.id; });
                                    current.state = 'failed';
                                    current.error = error_2 instanceof Error ? error_2.message : '回复失败，请重试';
                                    space.chatError = current.error;
                                    persist(space);
                                    return [2 /*return*/, "break"];
                                case 7: return [2 /*return*/];
                            }
                        });
                    };
                    _c.label = 2;
                case 2:
                    if (!true) return [3 /*break*/, 4];
                    return [5 /*yield**/, _loop_3()];
                case 3:
                    state_1 = _c.sent();
                    if (state_1 === "break")
                        return [3 /*break*/, 4];
                    return [3 /*break*/, 2];
                case 4: return [3 /*break*/, 6];
                case 5:
                    space = getReviewSpace(projectId, id);
                    space.chatBusy = false;
                    space.chatRole = undefined;
                    persist(space);
                    activeChat.delete(id);
                    return [7 /*endfinally*/];
                case 6: return [2 /*return*/, space];
            }
        });
    });
}
function updateReviewIssue(projectId, id, issueId, patch) {
    return (0, db_js_1.getDb)().transaction(function () {
        var space = getReviewSpace(projectId, id);
        if (space.status === 'completed' || space.status === 'superseded')
            throw new ReviewSpaceError('本轮已归档，不能修改', 409);
        if (space.report)
            throw new ReviewSpaceError('本轮已开始回填，请先确认保存结果', 409);
        if (!['待处理', '已采纳', '暂不采纳'].includes(patch.status) || typeof patch.note !== 'string' || patch.note.length > 4000)
            throw new ReviewSpaceError('无效的处理状态或说明');
        var issue = allReviewResults(space).flatMap(function (result) { return result.issues; }).find(function (item) { return item.id === issueId; });
        if (!issue)
            throw new ReviewSpaceError('问题不存在', 404);
        issue.status = patch.status;
        issue.note = patch.note;
        space.report = undefined;
        space.completedAt = undefined;
        return persist(space);
    })();
}
function allReviewResults(space) { return __spreadArray(__spreadArray([], space.results, true), (space.chat || []).flatMap(function (message) { return message.result ? [message.result] : []; }), true); }
function verdict(space) { var results = allReviewResults(space); return results.some(function (r) { return r.verdict === '不通过'; }) ? '不通过' : results.some(function (r) { return r.verdict === '有条件通过'; }) ? '有条件通过' : '通过'; }
var roleName = function (id) { return reviewSpace_js_1.REVIEW_ROLES.find(function (role) { return role.id === id; }).name; };
var reviewTime = function (value) { return new Date(value).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai', hour12: false }); };
function renderReviewReport(space) {
    var _a;
    var grouped = new Map();
    for (var _i = 0, _b = allReviewResults(space); _i < _b.length; _i++) {
        var result = _b[_i];
        var _loop_5 = function (issue) {
            var key = issue.relatedIssueId || issue.id;
            var root = ((_a = __spreadArray([], grouped.entries(), true).find(function (_a) {
                var items = _a[1];
                return items.some(function (item) { return item.id === key; });
            })) === null || _a === void 0 ? void 0 : _a[0]) || key;
            grouped.set(root, __spreadArray(__spreadArray([], (grouped.get(root) || []), true), [issue], false));
        };
        for (var _c = 0, _d = result.issues; _c < _d.length; _c++) {
            var issue = _d[_c];
            _loop_5(issue);
        }
    }
    var sections = allReviewResults(space).map(function (r) { var _a, _b; return "### ".concat(roleName(r.role), "\uFF1A").concat(r.verdict, "\n\n").concat(r.summary).concat(((_a = r.toolEvidence) === null || _a === void 0 ? void 0 : _a.length) ? '\n\n工具核验记录：\n' + r.toolEvidence.map(function (item) { return "- ".concat(item.label, "\uFF1A").concat(item.summary); }).join('\n') : '').concat(((_b = r.checks) === null || _b === void 0 ? void 0 : _b.length) ? '\n\n' + r.checks.map(function (check) { return "#### ".concat(check.title, "\n\n**").concat(check.status, "**\n\n").concat(check.detail); }).join('\n\n') : '', "\n\n").concat(r.questions.length ? '待确认与分歧：\n' + r.questions.map(function (q) { return '- ' + q; }).join('\n') : '', "\n\n").concat(r.scenarios.length ? '关键验收与测试场景：\n' + r.scenarios.map(function (q) { return '- ' + q; }).join('\n') : ''); });
    var issues = __spreadArray([], grouped.values(), true).map(function (items) { return "### ".concat(items[0].id, " \u00B7 ").concat(items[0].title, "\n\n") + items.map(function (i) { return "**".concat(roleName(i.role), " \u00B7 ").concat(i.severity, " \u00B7 ").concat(i.status, "**\n\n\u4F4D\u7F6E\uFF1A").concat(i.source === 'prd' ? 'PRD' : i.source === 'prototype' ? '原型' : '原型与 PRD', " / ").concat(i.location, "\n\n\u4F9D\u636E\uFF1A").concat(i.evidence, "\n\n\u5F71\u54CD\uFF1A").concat(i.impact, "\n\n\u5EFA\u8BAE\uFF1A").concat(i.suggestion, "\n\n").concat(i.note ? '用户说明：' + i.note + '\n\n' : ''); }).join(''); });
    return "<!-- review-space:".concat(space.id, " -->\n## \u8BC4\u5BA1\u8F6E\u6B21 \u00B7 ").concat(reviewTime(space.createdAt), "\n\n- \u7EFC\u5408\u7ED3\u8BBA\uFF1A").concat(verdict(space), "\n- \u539F\u578B\u7248\u672C\uFF1A").concat(space.materials.prototype.revision, "\uFF1BPRD\u7248\u672C\uFF1A").concat(space.materials.prd.revision).concat(space.materials.prd.draft ? '（含未保存草稿）' : '', "\n- \u6750\u6599\uFF1A").concat(space.materials.prototype.content.trim() ? '已包含原型' : '缺少原型', "\uFF1B").concat(space.materials.prd.content.trim() ? '已包含PRD' : '缺少PRD', "\n- \u5B8C\u6210\u65F6\u95F4\uFF1A").concat(reviewTime(space.completedAt || (0, db_js_1.nowIso)()), "\n\n## \u8BC4\u5BA1\u601D\u8003\n\n").concat(sections.join('\n\n')).concat((space.chat || []).some(function (message) { return message.author === 'user'; }) ? '\n\n## 用户补充与追问\n\n' + (space.chat || []).filter(function (message) { return message.author === 'user'; }).map(function (message) { return "- ".concat(message.content).concat(message.state === 'answered' ? '' : '（未完成回复）'); }).join('\n') : '', "\n\n## \u7EDF\u4E00\u95EE\u9898\u4E0E\u5EFA\u8BAE\uFF08").concat(issues.length, "\u9879\uFF09\n\n").concat(issues.join('\n\n') || '未发现需要记录的问题。');
}
function prepareReviewSpaceCompletion(projectId, id) {
    var space = getReviewSpace(projectId, id);
    if (space.chatBusy || (space.chat || []).some(function (message) { return message.author === 'user' && message.state !== 'answered'; }))
        throw new ReviewSpaceError('请等待讨论回复完成，失败的回复可单独重试', 409);
    if (space.status !== 'reviewed' && space.status !== 'completed')
        throw new ReviewSpaceError('请等待三位总监全部完成评审', 409);
    if (!space.report) {
        space.completedAt = (0, db_js_1.nowIso)();
        space.report = renderReviewReport(space);
        persist(space);
    }
    return space;
}
function archiveReviewSpace(projectId, id) { var space = getReviewSpace(projectId, id); if (space.status !== 'completed') {
    space.status = 'completed';
    persist(space);
} return space; }
function completeReviewSpace(projectId, id, userId) {
    return (0, db_js_1.getDb)().transaction(function () {
        var space = getReviewSpace(projectId, id);
        if (space.status === 'completed')
            return { space: space, document: (0, prdReviews_js_1.getPrdReview)(projectId) };
        if (space.chatBusy || (space.chat || []).some(function (message) { return message.author === 'user' && message.state !== 'answered'; }))
            throw new ReviewSpaceError('请等待讨论回复完成，失败的回复可单独重试', 409);
        if (space.status !== 'reviewed' || space.results.length !== 3)
            throw new ReviewSpaceError('请等待三位总监全部完成评审', 409);
        space.completedAt = (0, db_js_1.nowIso)();
        space.report = renderReviewReport(space);
        // Read and append inside one transaction: concurrent edits are never overwritten.
        var current = (0, prdReviews_js_1.getPrdReview)(projectId);
        var document = (0, prdReviews_js_1.savePrdReview)(projectId, [current.content, space.report].filter(Boolean).join('\n\n---\n\n'), userId);
        space.status = 'completed';
        persist(space);
        return { space: space, document: document };
    })();
}
