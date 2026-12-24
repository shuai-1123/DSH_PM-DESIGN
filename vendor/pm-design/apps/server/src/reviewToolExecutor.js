"use strict";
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
Object.defineProperty(exports, "__esModule", { value: true });
exports.publicReviewSearchQuery = publicReviewSearchQuery;
exports.createReviewToolExecutor = createReviewToolExecutor;
var node_crypto_1 = require("node:crypto");
var reviewTools_js_1 = require("../../shared/reviewTools.js");
var reviewSnapshotReader_js_1 = require("./reviewSnapshotReader.js");
var reviewBrowserActions_js_1 = require("./reviewBrowserActions.js");
var xiaopPrivacy_js_1 = require("./xiaopPrivacy.js");
var xiaopWeb_js_1 = require("./xiaopWeb.js");
function publicReviewSearchQuery(value, materials) {
    if (typeof value !== 'string' || !value.trim() || value.length > 200 || /[\r\n<>{}]|https?:|[\w.+-]+@[\w.-]+|\d{6,}|\b(?:Bearer|Basic)\b/i.test(value))
        throw Error('仅允许不含客户资料、编号或内部地址的通用公开关键词');
    var query = value.trim();
    if ((0, xiaopPrivacy_js_1.xiaopPrivacy)().clean(query) !== query)
        throw Error('搜索关键词含敏感信息，未向搜索服务发送');
    if (query.length >= 16 && [materials.prd.content, materials.requirements || ''].some(function (text) { return text.includes(query); }))
        throw Error('不能将本轮需求原文提交外部搜索，请改用简短通用关键词');
    return query;
}
function createReviewToolExecutor(options) {
    var materials = structuredClone(options.materials), reader = (0, reviewSnapshotReader_js_1.createReviewSnapshotReader)(materials), evidence = [];
    var materialDigest = (0, node_crypto_1.createHash)('sha256').update(JSON.stringify(materials)).digest('hex');
    function execute(name, args) {
        return __awaiter(this, void 0, void 0, function () {
            var tool, id, record, result, query, count, controller_1, timer, response, plan_1, error_1;
            var _a;
            return __generator(this, function (_b) {
                switch (_b.label) {
                    case 0:
                        options.signal.throwIfAborted();
                        if (!(0, reviewTools_js_1.reviewToolNames)(options.role).includes(name))
                            return [2 /*return*/, { ok: false, outcome: 'not_authorized', error: '该角色未获此工具权限，未执行' }];
                        tool = name, id = (0, node_crypto_1.randomUUID)(), record = { id: id, name: tool, label: reviewTools_js_1.REVIEW_TOOL_LABELS[tool], status: 'success', summary: '', createdAt: new Date().toISOString(), materialDigest: materialDigest, prototypeRevision: materials.prototype.revision, prdRevision: materials.prd.revision };
                        (_a = options.onProgress) === null || _a === void 0 ? void 0 : _a.call(options, record.label);
                        _b.label = 1;
                    case 1:
                        _b.trys.push([1, 12, , 13]);
                        if (!(tool === 'list_snapshot_pages')) return [3 /*break*/, 2];
                        result = reader.list();
                        return [3 /*break*/, 11];
                    case 2:
                        if (!(tool === 'read_snapshot_page')) return [3 /*break*/, 3];
                        result = reader.page(args);
                        return [3 /*break*/, 11];
                    case 3:
                        if (!(tool === 'read_snapshot_document')) return [3 /*break*/, 4];
                        result = reader.document(args);
                        return [3 /*break*/, 11];
                    case 4:
                        if (!(tool === 'search_public_web')) return [3 /*break*/, 9];
                        query = publicReviewSearchQuery(args.query, materials), count = args.count === undefined ? 5 : args.count;
                        if (!Number.isInteger(count) || Number(count) < 1 || Number(count) > 5)
                            throw Error('搜索数量应为1到5');
                        controller_1 = new AbortController(), timer = setTimeout(function () { return controller_1.abort(); }, 26000);
                        _b.label = 5;
                    case 5:
                        _b.trys.push([5, , 7, 8]);
                        return [4 /*yield*/, options.search({ query: query, kind: 'web', count: Number(count) }, AbortSignal.any([options.signal, controller_1.signal]))];
                    case 6:
                        response = _b.sent();
                        result = { query: query, provider: response.provider, results: response.results.filter(function (hit) { try {
                                (0, xiaopWeb_js_1.publicUrl)(hit.url);
                                return true;
                            }
                            catch (_a) {
                                return false;
                            } }), scope: '公开搜索摘要，未阅读全文；不能替代本项目事实' };
                        return [3 /*break*/, 8];
                    case 7:
                        clearTimeout(timer);
                        return [7 /*endfinally*/];
                    case 8: return [3 /*break*/, 11];
                    case 9:
                        plan_1 = (0, reviewBrowserActions_js_1.reviewBrowserPlan)(args);
                        if (!reader.list().pages.some(function (page) { return page.id === plan_1.pageId && page.kind === 'screen'; }))
                            throw Error('请从本轮快照中的整页开始验证，再通过真实操作打开弹窗');
                        return [4 /*yield*/, (options.browser || reviewBrowserActions_js_1.verifyReviewPrototype)(materials.prototype.content, plan_1, options.spaceId, id, options.signal)];
                    case 10:
                        result = _b.sent();
                        record.screenshotId = result.screenshotId;
                        record.status = result.outcome === 'unavailable' ? 'unavailable' : result.passed ? 'success' : 'failed';
                        record.details = result;
                        _b.label = 11;
                    case 11:
                        if (tool === 'list_snapshot_pages')
                            record.summary = "\u5DF2\u8BFB\u53D6 ".concat(result.pages.length, " \u4E2A\u9875\u9762/\u5F39\u7A97\u7684\u7ED3\u6784\u6E05\u5355");
                        else if (tool === 'read_snapshot_page')
                            record.summary = "\u5DF2\u8BFB\u53D6\u300C".concat(result.title, "\u300D").concat(result.part, "\uFF0C").concat(result.offset, "\u2014").concat(result.offset + result.content.length, "/").concat(result.totalCharacters, "\u5B57\u7B26");
                        else if (tool === 'read_snapshot_document')
                            record.summary = "\u5DF2\u8BFB\u53D6".concat(args.kind === 'prd' ? 'PRD' : '需求背景', "\uFF0C").concat(result.offset, "\u2014").concat(result.offset + result.content.length, "/").concat(result.totalCharacters, "\u5B57\u7B26");
                        else if (tool === 'search_public_web') {
                            record.summary = "\u516C\u5F00\u641C\u7D22\u8FD4\u56DE ".concat(result.results.length, " \u6761\u6765\u6E90");
                            record.details = { query: result.query, provider: result.provider, sources: result.results.map(function (hit) { return ({ title: hit.title, url: hit.url }); }) };
                        }
                        else
                            record.summary = result.passed ? '本场景的操作及断言均通过' : result.outcome === 'unavailable' ? '浏览器环境不可用，未完成验证' : result.outcome === 'assertion_failed' ? '已执行操作，部分断言未满足' : "\u64CD\u4F5C\u672A\u5B8C\u6210\uFF1A".concat(result.message || '请核对场景和控件');
                        evidence.push(record);
                        return [2 /*return*/, { ok: record.status === 'success', evidenceId: id, materialDigest: materialDigest, prototypeRevision: materials.prototype.revision, prdRevision: materials.prd.revision, result: result }];
                    case 12:
                        error_1 = _b.sent();
                        options.signal.throwIfAborted();
                        record.status = tool === 'search_public_web' && !(error_1 instanceof Error && /关键词|数量|原文/.test(error_1.message)) ? 'unavailable' : 'failed';
                        record.summary = (0, xiaopPrivacy_js_1.xiaopPrivacy)().clean(error_1 instanceof Error ? error_1.message : '工具执行未完成').slice(0, 500);
                        evidence.push(record);
                        return [2 /*return*/, { ok: false, outcome: record.status === 'unavailable' ? 'unavailable' : 'invalid_or_failed_request', error: record.summary, evidenceId: id }];
                    case 13: return [2 /*return*/];
                }
            });
        });
    }
    var pages = reader.list();
    var initial = { materialDigest: materialDigest, prototypeRevision: materials.prototype.revision, prdRevision: materials.prd.revision, pages: pages, prd: reader.document({ kind: 'prd', limit: 12000 }), requirements: reader.document({ kind: 'requirements', limit: 4000 }), initialPageStructures: pages.pages.filter(function (page) { return page.kind === 'screen'; }).map(function (page) { return reader.page({ pageId: page.id, part: 'structure', limit: 6000 }); }), note: '本轮完整原型保留在不可变快照中；这里只按页预读结构，不在开头堆积整份样式。每段返回nextOffset，更多结构、脚本和样式使用只读工具继续读取，未读部分不能断言缺失。' };
    return { execute: execute, evidence: evidence, initial: initial, materialDigest: materialDigest };
}
