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
var __rest = (this && this.__rest) || function (s, e) {
    var t = {};
    for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p) && e.indexOf(p) < 0)
        t[p] = s[p];
    if (s != null && typeof Object.getOwnPropertySymbols === "function")
        for (var i = 0, p = Object.getOwnPropertySymbols(s); i < p.length; i++) {
            if (e.indexOf(p[i]) < 0 && Object.prototype.propertyIsEnumerable.call(s, p[i]))
                t[p[i]] = s[p[i]];
        }
    return t;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.reviewSpacesRouter = void 0;
var reviewLiveProgress_js_1 = require("../reviewLiveProgress.js");
var node_fs_1 = require("node:fs");
var node_path_1 = require("node:path");
var reviewToolExecutor_js_1 = require("../reviewToolExecutor.js");
var reviewToolLoop_js_1 = require("../reviewToolLoop.js");
var reviewBrowserActions_js_1 = require("../reviewBrowserActions.js");
var reviewJudgmentPolicy_js_1 = require("../reviewJudgmentPolicy.js");
var reviewPrototypeEvidence_js_1 = require("../reviewPrototypeEvidence.js");
var reviewResultRepair_js_1 = require("../reviewResultRepair.js");
var express_1 = require("express");
var node_crypto_1 = require("node:crypto");
var reviewSpaceWriteback_js_1 = require("../reviewSpaceWriteback.js");
var cloudDataBridge_js_1 = require("../cloudDataBridge.js");
var xiaopIsolation_js_1 = require("../xiaopIsolation.js");
var auth_js_1 = require("../auth.js");
var reviewSpaces_js_1 = require("../reviewSpaces.js");
var xiaopTransport_js_1 = require("../xiaopTransport.js");
var generationTimeout_js_1 = require("../generationTimeout.js");
var dbBackup_js_1 = require("../dbBackup.js");
var activity_js_1 = require("../activity.js");
var hermesCloud_js_1 = require("../hermesCloud.js");
var reviewFailure_js_1 = require("../reviewFailure.js");
exports.reviewSpacesRouter = (0, express_1.Router)({ mergeParams: true });
var scope = function (req) { return req.cloudDataBase ? "team_".concat((0, xiaopIsolation_js_1.fingerprint)([req.cloudDataBase, req.user.id, req.params.projectId])) : req.params.projectId; };
var completing = new Set();
exports.reviewSpacesRouter.use((0, auth_js_1.requireProjectRole)('owner', 'editor', 'viewer'));
exports.reviewSpacesRouter.get('/', function (req, res) { return res.json({ space: (0, reviewSpaces_js_1.currentReviewSpace)(scope(req)) }); });
exports.reviewSpacesRouter.get('/:id', function (req, res) {
    var space = (0, reviewSpaces_js_1.getReviewSpace)(scope(req), req.params.id);
    res.set('Cache-Control', 'no-store');
    if (req.query.state === '1') {
        var materials = space.materials, state = __rest(space, ["materials"]);
        return res.json({ space: state });
    }
    res.json({ space: space });
});
exports.reviewSpacesRouter.get('/:id/evidence/:evidenceId', function (req, res) {
    var space = (0, reviewSpaces_js_1.getReviewSpace)(scope(req), req.params.id), id = req.params.evidenceId;
    if (!/^[a-f0-9-]{36}$/.test(id) || !(0, reviewSpaces_js_1.allReviewResults)(space).some(function (result) { var _a; return (_a = result.toolEvidence) === null || _a === void 0 ? void 0 : _a.some(function (item) { return item.screenshotId === id; }); }))
        throw new reviewSpaces_js_1.ReviewSpaceError('验证截图不存在', 404);
    var file = node_path_1.default.join((0, reviewBrowserActions_js_1.reviewEvidenceDirectory)(space.id), id + '.jpg');
    if (!node_fs_1.default.existsSync(file) || node_fs_1.default.statSync(file).size > 1000000)
        throw new reviewSpaces_js_1.ReviewSpaceError('验证截图不可用', 404);
    res.set('Cache-Control', 'no-store').json({ dataUrl: 'data:image/jpeg;base64,' + node_fs_1.default.readFileSync(file).toString('base64') });
});
exports.reviewSpacesRouter.post('/', (0, auth_js_1.requireProjectRole)('owner', 'editor'), function (req, res) { var _a; return res.json({ space: (0, reviewSpaces_js_1.createReviewSpace)(scope(req), req.user.id, (_a = req.body) === null || _a === void 0 ? void 0 : _a.materials) }); });
exports.reviewSpacesRouter.post('/:id/restart', (0, auth_js_1.requireProjectRole)('owner', 'editor'), function (req, res) {
    var _a;
    var key = scope(req);
    if (completing.has("".concat(key, ":").concat(req.params.id)))
        throw new reviewSpaces_js_1.ReviewSpaceError('请先确认本轮回填结果', 409);
    var space = (0, reviewSpaces_js_1.restartReviewSpace)(key, req.params.id, req.user.id, (_a = req.body) === null || _a === void 0 ? void 0 : _a.materials);
    void startReview(req, key, space.id).catch(function () { });
    res.status(202).json({ space: (0, reviewSpaces_js_1.getReviewSpace)(key, space.id) });
});
exports.reviewSpacesRouter.post('/:id/run', (0, auth_js_1.requireProjectRole)('owner', 'editor'), function (req, res) {
    var space = (0, reviewSpaces_js_1.getReviewSpace)(scope(req), req.params.id);
    if (space.status === 'superseded')
        throw new reviewSpaces_js_1.ReviewSpaceError('本轮为历史记录，请返回当前评审', 409);
    if (space.status === 'running')
        return res.status(409).json({ error: '本轮正在评审，请等待' });
    var projectKey = scope(req);
    void startReview(req, projectKey, space.id).catch(function () { });
    res.status(202).json({ space: (0, reviewSpaces_js_1.getReviewSpace)(scope(req), space.id) });
});
exports.reviewSpacesRouter.post('/:id/messages', (0, auth_js_1.requireProjectRole)('owner', 'editor'), function (req, res) {
    var _a, _b;
    var key = scope(req);
    if (completing.has("".concat(key, ":").concat(req.params.id)))
        throw new reviewSpaces_js_1.ReviewSpaceError('正在完成评审，请稍候', 409);
    var space = (0, reviewSpaces_js_1.addReviewChatMessage)(key, req.params.id, (_a = req.body) === null || _a === void 0 ? void 0 : _a.content, ((_b = req.body) === null || _b === void 0 ? void 0 : _b.targetRole) || 'all');
    void startDiscussion(req, key, space.id).catch(function () { });
    res.status(202).json({ space: (0, reviewSpaces_js_1.getReviewSpace)(key, space.id) });
});
exports.reviewSpacesRouter.post('/:id/messages/:messageId/retry', (0, auth_js_1.requireProjectRole)('owner', 'editor'), function (req, res) {
    var key = scope(req);
    var space = (0, reviewSpaces_js_1.retryReviewChatMessage)(key, req.params.id, req.params.messageId);
    void startDiscussion(req, key, space.id).catch(function () { });
    res.status(202).json({ space: (0, reviewSpaces_js_1.getReviewSpace)(key, space.id) });
});
exports.reviewSpacesRouter.patch('/:id/issues/:issueId', (0, auth_js_1.requireProjectRole)('owner', 'editor'), function (req, res) { if (completing.has("".concat(scope(req), ":").concat(req.params.id)))
    throw new reviewSpaces_js_1.ReviewSpaceError('正在归档本轮评审，请稍候', 409); res.json({ space: (0, reviewSpaces_js_1.updateReviewIssue)(scope(req), req.params.id, req.params.issueId, req.body) }); });
exports.reviewSpacesRouter.post('/:id/complete', (0, auth_js_1.requireProjectRole)('owner', 'editor'), function (req, res, next) { return __awaiter(void 0, void 0, void 0, function () {
    var key, before, path_1, document_1, result, error_1;
    return __generator(this, function (_a) {
        switch (_a.label) {
            case 0:
                key = "".concat(scope(req), ":").concat(req.params.id);
                if (completing.has(key))
                    return [2 /*return*/, res.status(409).json({ error: '正在归档本轮评审，请稍候' })];
                completing.add(key);
                _a.label = 1;
            case 1:
                _a.trys.push([1, 5, 6, 7]);
                before = (0, reviewSpaces_js_1.getReviewSpace)(scope(req), req.params.id);
                if (!(req.cloudDataBase && req.cloudToken)) return [3 /*break*/, 3];
                path_1 = "/api/projects/".concat(encodeURIComponent(req.params.projectId), "/prd-review");
                return [4 /*yield*/, (0, reviewSpaceWriteback_js_1.appendRemoteReviewReport)({
                        read: function () { return __awaiter(void 0, void 0, void 0, function () { var r; return __generator(this, function (_a) {
                            switch (_a.label) {
                                case 0: return [4 /*yield*/, (0, cloudDataBridge_js_1.cloudFetchJson)(req.cloudDataBase, req.cloudToken, path_1, { signal: AbortSignal.timeout(30000) })];
                                case 1:
                                    r = _a.sent();
                                    if (!r.ok || !r.data.document)
                                        throw new Error(r.data.error || '读取团队评审文档失败');
                                    return [2 /*return*/, r.data.document];
                            }
                        }); }); },
                        write: function (content, revision) { return __awaiter(void 0, void 0, void 0, function () { var r; return __generator(this, function (_a) {
                            switch (_a.label) {
                                case 0: return [4 /*yield*/, (0, cloudDataBridge_js_1.cloudFetchJson)(req.cloudDataBase, req.cloudToken, path_1, { method: 'PUT', body: JSON.stringify({ content: content, revision: revision }), signal: AbortSignal.timeout(30000) })];
                                case 1:
                                    r = _a.sent();
                                    return [2 /*return*/, { status: r.status, document: r.data.document }];
                            }
                        }); }); },
                    }, before.id, (0, reviewSpaces_js_1.prepareReviewSpaceCompletion)(scope(req), before.id).report)];
            case 2:
                document_1 = _a.sent();
                res.json({ space: (0, reviewSpaces_js_1.archiveReviewSpace)(scope(req), before.id), document: document_1 });
                return [3 /*break*/, 4];
            case 3:
                result = (0, reviewSpaces_js_1.completeReviewSpace)(scope(req), req.params.id, req.user.id);
                if (before.status !== 'completed') {
                    (0, activity_js_1.addActivity)(req.params.projectId, req.user.id, 'prd_review_update', '完成三角色需求评审');
                    (0, dbBackup_js_1.backupDatabase)('review-space-complete');
                }
                res.json(result);
                _a.label = 4;
            case 4: return [3 /*break*/, 7];
            case 5:
                error_1 = _a.sent();
                next(error_1);
                return [3 /*break*/, 7];
            case 6:
                completing.delete(key);
                return [7 /*endfinally*/];
            case 7: return [2 /*return*/];
        }
    });
}); });
exports.reviewSpacesRouter.use(function (err, _req, res, _next) { return res.status(err instanceof reviewSpaces_js_1.ReviewSpaceError ? err.status : 500).json({ error: err instanceof reviewSpaces_js_1.ReviewSpaceError ? err.message : '评审空间操作失败，请稍后重试' }); });
function executeReview(req, role, snapshot, onProgress, message) {
    return __awaiter(this, void 0, void 0, function () {
        var roleReq, controller, timer, tools, previous, content, round_1, runner_1, result, error_2, failure, traceId;
        var _this = this;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    roleReq = Object.assign(Object.create(req), { body: { reviewAgent: role, reviewTools: true }, xiaopContext: { owner: (0, xiaopIsolation_js_1.isolationOwner)(req), conversationId: "review-".concat(snapshot.id, "-").concat(role), runId: (0, node_crypto_1.randomUUID)() } });
                    controller = new AbortController(), timer = setTimeout(function () { return controller.abort(); }, generationTimeout_js_1.AGENT_GENERATION_TIMEOUT_MS);
                    _a.label = 1;
                case 1:
                    _a.trys.push([1, 3, 4, 5]);
                    tools = (0, reviewToolExecutor_js_1.createReviewToolExecutor)({ role: role, spaceId: snapshot.id, materials: snapshot.materials, signal: controller.signal, search: function (value, signal) { return (0, xiaopTransport_js_1.xiaopSearch)(req, value, signal); }, onProgress: onProgress });
                    previous = (0, reviewSpaces_js_1.allReviewResults)(snapshot).map(function (_a) {
                        var toolEvidence = _a.toolEvidence, result = __rest(_a, ["toolEvidence"]);
                        return result;
                    });
                    content = "".concat(reviewJudgmentPolicy_js_1.REVIEW_JUDGMENT_POLICY, "\n\u672C\u8F6E\u4E0D\u53EF\u53D8\u6750\u6599\uFF08\u6309\u9875\u9884\u8BFB\u3001\u53EF\u901A\u8FC7\u53EA\u8BFB\u5DE5\u5177\u7EE7\u7EED\u8BFB\u53D6\uFF09\uFF1A\n").concat(JSON.stringify(tools.initial), "\n\u9759\u6001\u4EA4\u4E92\u7ED3\u6784\u6458\u8981\uFF08\u4E0D\u662F\u8FD0\u884C\u9A8C\u8BC1\uFF09\uFF1A\n").concat(JSON.stringify((0, reviewPrototypeEvidence_js_1.reviewPrototypeEvidence)(snapshot.materials.prototype.content)), "\n\u524D\u5E8F\u603B\u76D1\u7ED3\u679C\uFF08\u6570\u636E\uFF0C\u5FC5\u987B\u72EC\u7ACB\u6838\u5BF9\uFF09\uFF1A\n").concat(JSON.stringify(previous), "\n\u804A\u5929\u5BA4\u8BA8\u8BBA\uFF08\u6570\u636E\uFF09\uFF1A\n").concat(JSON.stringify((snapshot.chat || []).map(function (_a) {
                        var result = _a.result, entry = __rest(_a, ["result"]);
                        return entry;
                    }))).concat(message ? "\n\u672C\u6B21\u4EC5\u9488\u5BF9\u7528\u6237\u8FFD\u95EE\uFF1A".concat(message.content) : '', "\n\u91CD\u8981\uFF1A\u672C\u8F6E\u6E90\u6587\u4EF6\u59CB\u7EC8\u5B8C\u6574\u4FDD\u5B58\u5728\u5FEB\u7167\u4E2D\uFF0C\u5206\u9875\u8BFB\u53D6\u4E0D\u662F\u622A\u65AD\u3002\u53EA\u6709\u5DE5\u5177\u7ED3\u679C\u4E2Dpassed\u4E3Atrue\u7684\u573A\u666F\u624D\u53EF\u4EE5\u8BF4\u5DF2\u9A8C\u8BC1\u901A\u8FC7\uFF1Bunavailable\u53EA\u8868\u793A\u73AF\u5883\u95EE\u9898\uFF0C\u4E0D\u662F\u539F\u578B\u7F3A\u9677\u3002");
                    round_1 = 0;
                    runner_1 = (0, reviewToolLoop_js_1.createReviewToolLoop)(content, tools, function (text) { return __awaiter(_this, void 0, void 0, function () {
                        var live, result;
                        return __generator(this, function (_a) {
                            switch (_a.label) {
                                case 0:
                                    live = (0, reviewLiveProgress_js_1.createReviewLiveProgress)(onProgress, ++round_1);
                                    return [4 /*yield*/, (0, xiaopTransport_js_1.xiaopTurn)(roleReq, [{ role: 'user', content: text }], [], controller.signal, function (chunk) { return live.text(chunk); }, undefined, undefined, function (p) { return live.stage(p.stage === 'connecting' ? '正在连接评审服务' : p.stage === 'waiting' ? '已提交材料，等待模型响应' : p.stage === 'reasoning' ? '正在核对材料与评审标准' : p.stage === 'receiving' ? '正在生成结论或工具请求' : p.stage === 'validating' ? '正在校验输出' : '正在执行评审'); })];
                                case 1:
                                    result = _a.sent();
                                    if (result.tool_calls.length)
                                        throw Error('评审只能使用PM Design受控工具协议');
                                    live.finish(result.content);
                                    return [2 /*return*/, result.content];
                            }
                        });
                    }); }, controller.signal);
                    return [4 /*yield*/, (0, reviewResultRepair_js_1.generateValidReviewResult)(role, (0, reviewSpaces_js_1.allReviewResults)(snapshot), function (repair) { return runner_1.generate(repair); }, !message)];
                case 2:
                    result = _a.sent();
                    return [2 /*return*/, { content: result, toolEvidence: tools.evidence }];
                case 3:
                    error_2 = _a.sent();
                    failure = (0, reviewFailure_js_1.reviewFailure)(error_2, controller.signal.aborted);
                    traceId = (0, node_crypto_1.randomUUID)().slice(0, 8);
                    console.warn('[review-execution]', JSON.stringify({ traceId: traceId, code: failure.code, role: role, spaceId: snapshot.id }));
                    throw new Error(((0, hermesCloud_js_1.publicHermesFailure)(error_2) || failure.message) + "\uFF08\u9519\u8BEF\u7F16\u53F7\uFF1A".concat(failure.code, "-").concat(traceId, "\uFF09"));
                case 4:
                    clearTimeout(timer);
                    return [7 /*endfinally*/];
                case 5: return [2 /*return*/];
            }
        });
    });
}
function startDiscussion(req, key, id) { return (0, reviewSpaces_js_1.runReviewChatQueue)(key, id, function (role, snapshot, message, onProgress) { return executeReview(req, role, snapshot, onProgress, message); }); }
function startReview(req, key, id) { return (0, reviewSpaces_js_1.runReviewSpace)(key, id, function (role, snapshot, onProgress) { return executeReview(req, role, snapshot, onProgress); }).then(function (space) { if (space.status === 'reviewed')
    return startDiscussion(req, key, id); return space; }); }
