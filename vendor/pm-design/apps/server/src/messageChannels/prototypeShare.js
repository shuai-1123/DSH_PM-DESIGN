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
exports.channelShareConfig = channelShareConfig;
exports.publishChannelPrototype = publishChannelPrototype;
var share_builtin_json_1 = require("../../../web/share-builtin.json");
function channelShareConfig() {
    return { baseUrl: String(process.env.PM_DESIGN_SHARE_SERVER || share_builtin_json_1.default.serverBaseUrl || '').trim().replace(/\/$/, ''), publishKey: String(process.env.PM_DESIGN_SHARE_PUBLISH_KEY || share_builtin_json_1.default.publishKey || '').trim() };
}
/** Called only after a prototype Skill confirms saving. Read through the user's
 * authenticated project API, never directly query another user's project rows. */
function publishChannelPrototype(ownerUserId_1, projectId_1, read_1, signal_1) {
    return __awaiter(this, arguments, void 0, function (ownerUserId, projectId, read, signal, config, authorization, teamBase) {
        var project, doc, team, base, scopes, response, data;
        var _a, _b, _c, _d, _e;
        if (config === void 0) { config = channelShareConfig(); }
        if (authorization === void 0) { authorization = ""; }
        if (teamBase === void 0) { teamBase = ""; }
        return __generator(this, function (_f) {
            switch (_f.label) {
                case 0:
                    if (!ownerUserId || !projectId)
                        throw new Error('缺少分享身份或项目');
                    return [4 /*yield*/, read("/api/projects/".concat(projectId))];
                case 1:
                    project = _f.sent();
                    return [4 /*yield*/, read("/api/projects/".concat(projectId, "/documents/prototype"))];
                case 2:
                    doc = _f.sent();
                    if (!((_b = (_a = doc.document) === null || _a === void 0 ? void 0 : _a.content) === null || _b === void 0 ? void 0 : _b.trim()))
                        throw new Error('已保存的原型为空');
                    if (teamBase) {
                        team = new URL(teamBase);
                        if (team.protocol !== 'https:' || team.username || team.password || team.origin !== teamBase.replace(/\/$/, ''))
                            throw new Error('团队预览地址无效');
                        // Data has already been committed to this authenticated team server. Never
                        // copy team content to the personal publishing service or expose its token.
                        team.searchParams.set('project', projectId);
                        return [2 /*return*/, team.toString()];
                    }
                    base = new URL(config.baseUrl);
                    if (!['https:', 'http:'].includes(base.protocol) || base.username || base.password || !config.publishKey)
                        throw new Error('未配置有效的原型分享服务');
                    return [4 /*yield*/, read("/api/projects/".concat(projectId, "/scope-bindings"))];
                case 3:
                    scopes = _f.sent();
                    return [4 /*yield*/, fetch("".concat(config.baseUrl, "/api/share/publish"), { method: 'POST', redirect: 'error', signal: AbortSignal.any([signal, AbortSignal.timeout(30000)]), headers: { 'Content-Type': 'application/json', 'X-Share-Publish-Key': config.publishKey, Authorization: authorization }, body: JSON.stringify({ ownerUserId: ownerUserId, projectId: projectId, prototypeOnly: true, projectName: ((_c = project.project) === null || _c === void 0 ? void 0 : _c.name) || '原型预览', projectDescription: ((_d = project.project) === null || _d === void 0 ? void 0 : _d.description) || '', documents: { prototype: { content: doc.document.content, revision: doc.document.revision }, requirements: { content: '', revision: 0 }, prd: { content: '', revision: 0 } }, bindings: scopes.bindings || [], navOrder: scopes.navOrder || [] }) })];
                case 4:
                    response = _f.sent();
                    return [4 /*yield*/, response.json()];
                case 5:
                    data = _f.sent();
                    if (!response.ok || typeof ((_e = data.share) === null || _e === void 0 ? void 0 : _e.token) !== 'string' || !/^[\w-]+$/.test(data.share.token))
                        throw new Error('分享服务发布失败');
                    // Build the URL from trusted configuration, not an arbitrary response URL.
                    return [2 /*return*/, "".concat(config.baseUrl, "/share/").concat(encodeURIComponent(data.share.token))];
            }
        });
    });
}
