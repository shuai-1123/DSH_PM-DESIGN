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
var _a;
Object.defineProperty(exports, "__esModule", { value: true });
/** Synthetic opt-in cloud model integration; never opens the user's database or installed desktop. */
var node_child_process_1 = require("node:child_process");
var node_fs_1 = require("node:fs");
var node_path_1 = require("node:path");
var strict_1 = require("node:assert/strict");
var reviewToolExecutor_js_1 = require("./reviewToolExecutor.js");
var reviewToolLoop_js_1 = require("./reviewToolLoop.js");
var reviewResultRepair_js_1 = require("./reviewResultRepair.js");
var reviewSpaces_js_1 = require("./reviewSpaces.js");
if (process.env.PM_REVIEW_LIVE_SMOKE !== '1')
    throw Error('Set PM_REVIEW_LIVE_SMOKE=1 explicitly');
var out = node_path_1.default.resolve('../../artifacts/review-tools-dev-20261119');
function remote(value) {
    return __awaiter(this, void 0, void 0, function () { return __generator(this, function (_a) {
        return [2 /*return*/, new Promise(function (resolve, reject) { var child = (0, node_child_process_1.spawn)('ssh', ['-o', 'BatchMode=yes', '-o', 'ConnectTimeout=10', 'ubuntu@pmhub.fun', 'PM_REVIEW_SKILLS_DIR=/home/ubuntu/pm-design-xiaop-runtime/skills node /home/ubuntu/pm-review-tools-stage-20261119/model-proxy-smoke.mjs'], { stdio: ['pipe', 'pipe', 'pipe'] }); var stdout = '', stderr = ''; var timer = setTimeout(function () { return child.kill(); }, 200000); child.stdout.on('data', function (c) { return stdout += c; }); child.stderr.on('data', function (c) { return stderr += c; }); child.on('error', reject); child.on('close', function (code) { clearTimeout(timer); if (code !== 0)
                return reject(Error('Cloud smoke failed: ' + stderr.slice(-1000))); try {
                resolve(JSON.parse(stdout));
            }
            catch (e) {
                reject(e);
            } }); child.stdin.end(JSON.stringify(value)); })];
    }); });
}
var materials = { requirements: '这是已有系统的增量需求，本期只新增邮箱校验；记录页原有列表不改动。', prd: { revision: 3, content: '# 新增邮箱校验\n背景：客服常录错邮箱，导致联系失败。\n价值：阻止错误邮箱提交。\n范围：仅聊天页邮箱弹窗新增非空、格式校验；记录列表和case详情不修改，无需重新绘制。\n用户点添加邮箱打开弹窗，关闭不保存；输入为空或格式无效时确认不关闭，显示“邮箱无效”；正确邮箱确认后关闭弹窗，在聊天页显示该邮箱。\n技术：继续使用现有客户邮箱字段。只有确认有效邮箱后服务端更新该客户邮箱，成功再重读显示；失败保留弹窗和输入并允许重试。历史空邮箱仍允许为空，旧字段不迁移。影响范围仅该邮箱编辑入口。' }, prototype: { revision: 8, content: "<html><head><style>.screen{display:none}.screen.active{display:block}#emailModal{display:none}#emailModal.show{display:block}</style></head><body><section class=\"screen active\" id=\"chat\" data-title=\"\u804A\u5929\u9875\"><button id=\"openEmail\" onclick=\"document.getElementById('emailModal').classList.add('show')\">\u6DFB\u52A0\u90AE\u7BB1</button><p id=\"savedEmail\"></p><div id=\"emailModal\" role=\"dialog\"><input id=\"email\" aria-label=\"\u5BA2\u6237\u90AE\u7BB1\" type=\"email\" required><span id=\"emailError\" hidden>\u90AE\u7BB1\u65E0\u6548</span><button id=\"closeEmail\" onclick=\"document.getElementById('emailModal').classList.remove('show')\">\u5173\u95ED</button><button id=\"saveEmail\" onclick=\"if(!document.getElementById('email').checkValidity())document.getElementById('emailError').hidden=false;else {document.getElementById('savedEmail').textContent=document.getElementById('email').value;document.getElementById('emailModal').classList.remove('show')}\">\u786E\u8BA4</button></div></section><section class=\"screen\" id=\"records\" data-title=\"\u8BB0\u5F55\u9875\"><h1>\u5DF2\u6709\u8BB0\u5F55\u5217\u8868</h1><table><tr><th>case ID</th><th>\u5BA2\u670D</th></tr><tr><td>\u793A\u4F8B\u8BB0\u5F55</td><td>\u865A\u6784\u5BA2\u670D</td></tr></table></section></body></html>" } };
var previous = [];
var summaries = [];
var _loop_1 = function (role) {
    var controller = new AbortController();
    var executor = (0, reviewToolExecutor_js_1.createReviewToolExecutor)({ role: role, spaceId: 'synthetic-cloud-tools', materials: materials, signal: controller.signal, search: function (value) { return remote({ search: value }); }, onProgress: function (text) { return console.log(JSON.stringify({ role: role, stage: text })); } });
    var turns = 0;
    var base = "\u672C\u6B21\u4E3A\u5408\u6210\u6750\u6599\u5DE5\u5177\u8054\u8C03\uFF0C\u5FC5\u987B\u5B9E\u9645\u8C03\u7528\u81F3\u5C11\u4E00\u6B21read_snapshot_page\u8BFB\u53D6records\u9875\uFF0C\u4E0D\u80FD\u628A\u521D\u59CB\u9884\u8BFB\u8BEF\u8BA4\u4E3A\u4E3B\u52A8\u5DE5\u5177\u8C03\u7528\u3002".concat(role === 'technical' ? '技术总监还请用通用关键词查询一次公开资料作为可选实现参考，不将外部资料当作项目事实。' : '产品/测试总监必须实际调用verify_prototype_actions验证聊天页邮箱弹窗的一条完整场景，可选择无效邮箱或正确邮箱，不要只读代码。', "\u5B8C\u6210\u540E\u8F93\u51FA\u672C\u89D2\u8272\u5168\u90E8\u68C0\u67E5\u9879\u7684\u5B8C\u6574\u8BC4\u5BA1JSON\uFF0C\u6587\u5B57\u7B80\u6D01\uFF0Cissues\u81F3\u591A\u4E24\u9879\uFF0Cquestions/scenarios\u4E3A\u7A7A\uFF0C\u539F\u578B\u662F\u79BB\u7EBF\u6F14\u793A\uFF0C\u4E0D\u5C06\u7F3A\u5C11\u771F\u5B9E\u63A5\u53E3\u8BEF\u5224\u4E3A\u529F\u80FD\u4E0D\u53EF\u5B9E\u73B0\u3002\n\u6750\u6599\u6570\u636E\uFF1A").concat(JSON.stringify(executor.initial), "\n\u9700\u6C42\u8303\u56F4\uFF1A").concat(materials.requirements, "\n\u524D\u5E8F\u7ED3\u679C\uFF1A").concat(JSON.stringify(previous));
    var loop = (0, reviewToolLoop_js_1.createReviewToolLoop)(base, executor, function (content) { return __awaiter(void 0, void 0, void 0, function () { var reply; return __generator(this, function (_a) {
        switch (_a.label) {
            case 0:
                turns++;
                console.log(JSON.stringify({ role: role, stage: 'cloud-model', turn: turns }));
                return [4 /*yield*/, remote({ role: role, content: content })];
            case 1:
                reply = (_a.sent()).content;
                node_fs_1.default.writeFileSync(node_path_1.default.join(out, "cloud-live-".concat(role, "-turn-").concat(turns, ".txt")), reply);
                return [2 /*return*/, reply];
        }
    }); }); });
    var raw = await (0, reviewResultRepair_js_1.generateValidReviewResult)(role, previous, function (r) { return loop.generate(r); });
    node_fs_1.default.writeFileSync(node_path_1.default.join(out, "cloud-live-".concat(role, ".json")), JSON.stringify({ raw: raw, evidence: executor.evidence }, null, 2));
    var result = (0, reviewSpaces_js_1.parseReviewResult)(raw, role, previous);
    strict_1.default.ok(executor.evidence.some(function (e) { return e.name === 'read_snapshot_page' && e.status === 'success'; }));
    if (role !== 'technical')
        strict_1.default.ok(executor.evidence.some(function (e) { return e.name === 'verify_prototype_actions' && e.status === 'success'; }), 'Expected a real passing browser scenario');
    else
        strict_1.default.ok(executor.evidence.some(function (e) { return e.name === 'search_public_web' && e.status === 'success'; }), 'Expected live existing search service');
    previous.push(result);
    summaries.push({ role: role, model: 'deepseek-v4.1-flash-1017', turns: turns, verdict: result.verdict, checks: (_a = result.checks) === null || _a === void 0 ? void 0 : _a.length, evidence: executor.evidence.map(function (_a) {
            var name = _a.name, status = _a.status, summary = _a.summary;
            return ({ name: name, status: status, summary: summary });
        }) });
    node_fs_1.default.writeFileSync(node_path_1.default.join(out, 'cloud-live-summary.json'), JSON.stringify(summaries, null, 2));
    console.log(JSON.stringify({ role: role, completed: true, turns: turns, verdict: result.verdict }));
};
for (var _i = 0, _b = ['product', 'technical', 'qa']; _i < _b.length; _i++) {
    var role = _b[_i];
    _loop_1(role);
}
