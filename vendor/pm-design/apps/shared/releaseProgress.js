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
exports.RELEASE_STAGES = exports.RELEASE_PACKAGE_NAMES = void 0;
exports.createReleaseProgress = createReleaseProgress;
exports.parseReleaseProgress = parseReleaseProgress;
exports.updateReleaseProgress = updateReleaseProgress;
exports.releaseUploadSummary = releaseUploadSummary;
exports.completedReleaseProgress = completedReleaseProgress;
exports.RELEASE_PACKAGE_NAMES = { "mac-arm64": "Mac Apple Silicon", "mac-x64": "Mac Intel", "win-x64": "Windows x64" };
exports.RELEASE_STAGES = [["validating", "环境检查"], ["checking_deploy", "连接检查"], ["preparing", "准备版本"], ["packing_mac", "构建 Mac"], ["packing_windows", "构建 Windows"], ["validating_artifacts", "产物校验"], ["deploying", "上传文件"], ["verifying", "线上验证"], ["published", "发布完成"]];
function createReleaseProgress(now) {
    if (now === void 0) { now = new Date().toISOString(); }
    return { updatedAt: now, lastActivityAt: now, files: [], packages: { "mac-arm64": { status: "waiting", message: "等待构建" }, "mac-x64": { status: "waiting", message: "等待构建" }, "win-x64": { status: "waiting", message: "等待构建" } } };
}
function parseReleaseProgress(value) { try {
    var p_1 = typeof value === "string" ? JSON.parse(value) : value;
    if (!p_1 || !p_1.packages || !["mac-arm64", "mac-x64", "win-x64"].every(function (id) { return p_1.packages[id] && typeof p_1.packages[id].message === "string"; }) || !Array.isArray(p_1.files) || !p_1.files.every(function (f) { return typeof f.id === "string" && Number.isFinite(f.totalBytes) && Number.isFinite(f.bytes); }))
        return null;
    return p_1;
}
catch (_a) {
    return null;
} }
function updateReleaseProgress(previous, event, now) {
    if (now === void 0) { now = new Date().toISOString(); }
    var p = structuredClone(previous);
    p.updatedAt = now;
    if (event.type !== "heartbeat")
        p.lastActivityAt = now;
    if (event.type === "build" && event.packageId in p.packages && ["waiting", "building", "verifying", "ready"].includes(event.status))
        p.packages[event.packageId] = { status: event.status, message: String(event.message || "") };
    if (event.type === "upload-plan" && Array.isArray(event.files))
        p.files = event.files.map(function (_a) {
            var source = _a.source, file = __rest(_a, ["source"]);
            return (__assign(__assign({}, file), { bytes: 0, status: "waiting" }));
        });
    if (event.type === 'upload-stage' && ['updates', 'downloads', 'complete'].includes(event.step)) {
        p.uploadStep = event.step;
        if (event.updatesPublished === true)
            p.updatesPublished = true;
        if (event.step === 'complete') {
            for (var _i = 0, _a = p.files; _i < _a.length; _i++) {
                var file = _a[_i];
                file.bytes = file.totalBytes;
                file.status = 'complete';
                file.speed = '';
                file.eta = '';
            }
        }
    }
    var f = p.files.find(function (f) { return f.id === event.id; });
    if (f) {
        if (event.type === "file-start") {
            f.status = "uploading";
            f.attempt = event.attempt;
            f.bytes = 0;
            f.speed = "";
            f.eta = "";
        }
        if (event.type === "file-progress") {
            f.bytes = Math.min(f.totalBytes, Math.max(0, Number(event.bytes) || 0));
            f.speed = event.speed;
            f.eta = event.eta;
        }
        if (event.type === "file-complete") {
            f.status = "complete";
            f.bytes = f.totalBytes;
            f.speed = "";
            f.eta = "";
        }
        if (event.type === "file-retry") {
            f.status = "retrying";
            f.attempt = event.attempt;
            f.speed = "";
            f.eta = "";
        }
        if (event.type === "file-failed")
            f.status = "failed";
    }
    return p;
}
function releaseUploadSummary(progress, packageId) {
    var files = progress.files.filter(function (f) { return !packageId || f.packageId === packageId; });
    var total = files.reduce(function (n, f) { return n + f.totalBytes; }, 0), bytes = files.reduce(function (n, f) { return n + Math.min(f.totalBytes, f.bytes); }, 0);
    return { total: total, bytes: bytes, percent: total ? Math.min(100, Math.floor(bytes / total * 100)) : 0, completed: files.filter(function (f) { return f.status === "complete"; }).length, count: files.length };
}
/** Call only after successful deployment verification, or when rendering a published record. */
function completedReleaseProgress(progress, now) {
    if (now === void 0) { now = new Date().toISOString(); }
    var next = updateReleaseProgress(progress, { type: 'upload-stage', step: 'complete', updatesPublished: true }, now);
    next.stage = 'published';
    for (var _i = 0, _a = Object.keys(next.packages); _i < _a.length; _i++) {
        var id = _a[_i];
        next.packages[id] = { status: 'ready', message: '已发布' };
    }
    return next;
}
