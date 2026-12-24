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
exports.pluginImportPreviews = exports.PluginImportPreviews = exports.importRequestDigest = void 0;
exports.prepareCompleteFileImport = prepareCompleteFileImport;
var prototypeNodeIdentity_js_1 = require("../../web/src/prototypeNodeIdentity.js");
var node_crypto_1 = require("node:crypto");
var node_fs_1 = require("node:fs");
var node_os_1 = require("node:os");
var node_path_1 = require("node:path");
var prototypeWorkspace_js_1 = require("./prototypeWorkspace.js");
var prototypeAcceptedContent_js_1 = require("./prototypeAcceptedContent.js");
var stable = function (value) { return Array.isArray(value) ? value.map(stable) : value && typeof value === 'object' ? Object.fromEntries(Object.keys(value).sort().map(function (key) { return [key, stable(value[key])]; })) : value; };
var importRequestDigest = function (body) { var _a, _b; return (0, node_crypto_1.createHash)('sha256').update(JSON.stringify(stable({ writes: body.writes, binding: (_a = body.binding) !== null && _a !== void 0 ? _a : null, prototypeScope: (_b = body.prototypeScope) !== null && _b !== void 0 ? _b : null, reason: body.reason, importProtocol: body.importProtocol }))).digest('hex'); };
exports.importRequestDigest = importRequestDigest;
// Process-local receipts deliberately expire across service restarts. No database
// or project contents are changed by a preview. Cached bytes are exactly those verified.
var PluginImportPreviews = /** @class */ (function () {
    function PluginImportPreviews(now) {
        if (now === void 0) { now = function () { return Date.now(); }; }
        this.now = now;
        this.entries = new Map();
    }
    PluginImportPreviews.prototype.prune = function () { for (var _i = 0, _a = this.entries; _i < _a.length; _i++) {
        var _b = _a[_i], id = _b[0], item = _b[1];
        if (item.expires <= this.now())
            this.entries.delete(id);
    } };
    PluginImportPreviews.prototype.issue = function (owner, project, body, data) {
        this.prune();
        var size = Buffer.byteLength(JSON.stringify(data));
        if (size > 64 * 1024 * 1024)
            throw new Error('预检候选过大');
        var total = __spreadArray([], this.entries.values(), true).reduce(function (n, e) { return n + e.size; }, 0);
        while (this.entries.size && (this.entries.size >= 32 || total + size > 128 * 1024 * 1024)) {
            var key = this.entries.keys().next().value;
            total -= this.entries.get(key).size;
            this.entries.delete(key);
        }
        var id = (0, node_crypto_1.randomUUID)(), expires = this.now() + 30 * 60000;
        this.entries.set(id, { owner: owner, project: project, hash: (0, exports.importRequestDigest)(body), expires: expires, data: structuredClone(data), size: size });
        return { previewId: id, expiresAt: new Date(expires).toISOString(), candidateDigests: data.writes.map(function (w) { return ({ type: w.type, digest: (0, node_crypto_1.createHash)('sha256').update(w.content).digest('hex'), baseRevision: w.expectedRevision }); }) };
    };
    PluginImportPreviews.prototype.read = function (id, owner, project, body) {
        this.prune();
        var entry = this.entries.get(id);
        if (!entry || entry.owner !== owner || entry.project !== project)
            throw new Error('预检凭据无效或已过期，请重新预检');
        if (entry.hash !== (0, exports.importRequestDigest)(body))
            throw new Error('候选内容、版本或授权范围与预检不一致，请重新预检');
        return structuredClone(entry.data);
    };
    PluginImportPreviews.prototype.consume = function (id) { this.entries.delete(id); };
    return PluginImportPreviews;
}());
exports.PluginImportPreviews = PluginImportPreviews;
exports.pluginImportPreviews = new PluginImportPreviews();
function prepareCompleteFileImport(base, candidate, scope) {
    var _a, _b, _c, _d;
    if (!scope || (!scope.wholeDocument && !((_a = scope.surfaceIds) === null || _a === void 0 ? void 0 : _a.length) && !((_b = scope.scopes) === null || _b === void 0 ? void 0 : _b.length)))
        throw new Error('请明确本次影响范围 scopes；精确定位可选 surfaceIds，整份文档导入需明确 wholeDocument');
    if (scope.wholeDocument && (((_c = scope.surfaceIds) === null || _c === void 0 ? void 0 : _c.length) || ((_d = scope.scopes) === null || _d === void 0 ? void 0 : _d.length)))
        throw new Error('整份导入和局部范围不能同时选择');
    var root = node_fs_1.default.mkdtempSync(node_path_1.default.join(node_os_1.default.tmpdir(), 'pm-plugin-preview-'));
    try {
        var workspace = (0, prototypeWorkspace_js_1.preparePrototypeSourceWorkspace)({ projectId: 'plugin', runId: 'preview', baseRevision: 0, currentHtml: base, task: '按用户授权范围回填完整文件', allowedScopes: scope.scopes || [], allowedSurfaceIds: scope.surfaceIds || [], allowMissingSurfaceCreation: scope.allowMissingSurfaceCreation === true, completeFileDelivery: true, workspaceRoot: root });
        if (base === candidate)
            return (0, prototypeAcceptedContent_js_1.sealPrototypeSource)((0, prototypeNodeIdentity_js_1.stampPrototypeNodeIds)((0, prototypeAcceptedContent_js_1.stripAcceptedSeal)(candidate)).html);
        var result = (0, prototypeWorkspace_js_1.validatePrototypeCandidate)(workspace, candidate, { writePreview: false });
        if (!result.ok)
            throw new Error(result.reason);
        return result.html;
    }
    finally {
        node_fs_1.default.rmSync(root, { recursive: true, force: true });
    }
}
