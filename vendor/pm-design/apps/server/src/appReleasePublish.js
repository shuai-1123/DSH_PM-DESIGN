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
exports.DEFAULT_UPDATE_FEED = void 0;
exports.canResumeReleaseUpload = canResumeReleaseUpload;
exports.parseSemver = parseSemver;
exports.isSemverGreater = isSemverGreater;
exports.assertPublishVersion = assertPublishVersion;
exports.assertLocalPackAllowed = assertLocalPackAllowed;
exports.readRootVersion = readRootVersion;
exports.assertReleaseJsonMetadata = assertReleaseJsonMetadata;
exports.parseUpdateManifestArtifacts = parseUpdateManifestArtifacts;
exports.parseUpdateManifestReleaseNotes = parseUpdateManifestReleaseNotes;
exports.assertReleaseArtifacts = assertReleaseArtifacts;
exports.assertRemoteRangeSupport = assertRemoteRangeSupport;
exports.verifyRemoteRelease = verifyRemoteRelease;
exports.getAppRelease = getAppRelease;
exports.runPublishPipeline = runPublishPipeline;
exports.recoverInterruptedAppReleases = recoverInterruptedAppReleases;
exports.startPublishPipeline = startPublishPipeline;
var atomic_release_file_mjs_1 = require("../../../scripts/atomic-release-file.mjs");
var node_string_decoder_1 = require("node:string_decoder");
var release_lock_mjs_1 = require("../../../scripts/release-lock.mjs");
var releaseProgress_js_1 = require("../../shared/releaseProgress.js");
var node_child_process_1 = require("node:child_process");
var node_crypto_1 = require("node:crypto");
var node_fs_1 = require("node:fs");
var node_path_1 = require("node:path");
var config_js_1 = require("./config.js");
var releaseServerMode_js_1 = require("./releaseServerMode.js");
var db_js_1 = require("./db.js");
var releaseItems_js_1 = require("./releaseItems.js");
exports.DEFAULT_UPDATE_FEED = "https://pmhub.fun/updates";
/** Resume only a failed upload with all three verified packages and the same source version. */
function canResumeReleaseUpload(release, current) {
    var _a;
    return Boolean(release.errorMessage.trim() && release.version === current &&
        ((_a = release.progress) === null || _a === void 0 ? void 0 : _a.files.some(function (file) { return file.totalBytes > 0; })) &&
        Object.values(release.progress.packages).length === 3 &&
        Object.values(release.progress.packages).every(function (item) { return item.status === 'ready'; }));
}
var publishingIds = new Set();
function parseSemver(version) {
    var m = /^(\d+)\.(\d+)\.(\d+)$/.exec(String(version || "").trim());
    if (!m)
        return null;
    return [Number(m[1]), Number(m[2]), Number(m[3])];
}
function isSemverGreater(a, b) {
    var left = parseSemver(a);
    var right = parseSemver(b);
    if (!left || !right)
        return false;
    for (var i = 0; i < 3; i++) {
        if (left[i] > right[i])
            return true;
        if (left[i] < right[i])
            return false;
    }
    return false;
}
/** Source version may already be bumped before packaging; only successful releases reserve a version. */
function assertPublishVersion(version, current, publishedVersions) {
    if (!parseSemver(version))
        throw new Error("版本号须为 x.y.z（如 0.1.1）");
    if (publishedVersions.includes(version))
        throw new Error("\u7248\u672C ".concat(version, " \u5DF2\u53D1\u5E03\u6210\u529F\uFF0C\u4E0D\u80FD\u91CD\u590D\u53D1\u5E03"));
    var newer = publishedVersions.filter(function (item) { return isSemverGreater(item, version); }).sort(function (a, b) { return isSemverGreater(a, b) ? -1 : 1; })[0];
    if (newer)
        throw new Error("\u7248\u672C\u53F7\u987B\u5927\u4E8E\u5DF2\u6210\u529F\u53D1\u5E03\u7248\u672C ".concat(newer, "\uFF0C\u4E0D\u80FD\u53D1\u5E03\u65E7\u7248\u672C"));
    if (version !== current && !isSemverGreater(version, current)) {
        throw new Error("\u7248\u672C\u53F7\u4E0D\u80FD\u4F4E\u4E8E\u5F53\u524D\u6E90\u7801\u7248\u672C ".concat(current, "\uFF1B\u5F53\u524D\u6E90\u7801\u7248\u672C\u5C1A\u672A\u53D1\u5E03\u65F6\u53EF\u4F7F\u7528\u76F8\u540C\u7248\u672C\u53F7"));
    }
}
/** 本机 monorepo + Mac + 显式开关才允许一键打包 */
function assertLocalPackAllowed() {
    if (String(process.env.PM_DESIGN_ALLOW_LOCAL_PACK || "").trim() !== "1") {
        throw new Error("当前服务未开启本机打包（PM_DESIGN_ALLOW_LOCAL_PACK=1）。云端 Ubuntu API 无法打 Mac 安装包：请在本机仓库执行 pnpm dev（或桌面开发壳指向本机 API），再在「版本」页发布。");
    }
    if (process.platform !== "darwin") {
        throw new Error("一键打包仅支持本机 Mac（electron-builder）。请在 Mac 上用本机仓库启动服务后再发布。");
    }
    (0, releaseServerMode_js_1.assertStableReleaseServer)();
    var pkgPath = node_path_1.default.join(config_js_1.ROOT, "package.json");
    var packScript = node_path_1.default.join(config_js_1.ROOT, "scripts/pack-desktop.mjs");
    if (!node_fs_1.default.existsSync(pkgPath) || !node_fs_1.default.existsSync(packScript)) {
        throw new Error("未找到可写的 monorepo（缺少 package.json 或 scripts/pack-desktop.mjs）。请确认本机仓库根目录，并用本机服务发布。");
    }
    try {
        node_fs_1.default.accessSync(config_js_1.ROOT, node_fs_1.default.constants.W_OK);
    }
    catch (_a) {
        throw new Error("仓库根目录不可写，无法改版本号并打包。请用本机可写仓库启动服务。");
    }
}
function readRootVersion(root) {
    if (root === void 0) { root = config_js_1.ROOT; }
    var pkg = JSON.parse(node_fs_1.default.readFileSync(node_path_1.default.join(root, "package.json"), "utf8"));
    return String(pkg.version || "0.0.0");
}
function writeRootVersion(version) {
    var pkgPath = node_path_1.default.join(config_js_1.ROOT, "package.json");
    var pkg = JSON.parse(node_fs_1.default.readFileSync(pkgPath, "utf8"));
    pkg.version = version;
    (0, atomic_release_file_mjs_1.writeReleaseFileAtomic)(pkgPath, "".concat(JSON.stringify(pkg, null, 2), "\n"));
}
function writeReleasesJson(version, notes, items) {
    var releasesPath = node_path_1.default.join(config_js_1.ROOT, "website/public/releases.json");
    var data = {};
    if (node_fs_1.default.existsSync(releasesPath)) {
        data = JSON.parse(node_fs_1.default.readFileSync(releasesPath, "utf8"));
    }
    var today = new Date().toISOString().slice(0, 10);
    var history = Array.isArray(data.history)
        ? data.history
        : [];
    data.history = __spreadArray([
        { version: version, updatedAt: today, notes: notes, items: items }
    ], history.filter(function (item) { return String((item === null || item === void 0 ? void 0 : item.version) || "") !== version; }), true).slice(0, 100);
    data.version = version;
    data.updatedAt = today;
    data.notes = notes;
    data.items = items;
    data.updateFeed = exports.DEFAULT_UPDATE_FEED;
    (0, atomic_release_file_mjs_1.writeReleaseFileAtomic)(releasesPath, "".concat(JSON.stringify(data, null, 2), "\n"));
}
function expectedReleasePackages(version) {
    return new Map([
        ["mac-arm64", "PM-Design-".concat(version, "-mac-arm64.dmg")],
        ["mac-x64", "PM-Design-".concat(version, "-mac-x64.dmg")],
        ["win-x64", "PM-Design-".concat(version, "-win-x64-setup.exe")],
    ]);
}
function assertReleaseJsonMetadata(releases, version, expectedNotes, label) {
    var _a, _b;
    if (label === void 0) { label = "releases.json"; }
    if (releases.version !== version) {
        throw new Error("".concat(label, " \u6700\u65B0\u7248\u672C\u672A\u66F4\u65B0\u4E3A v").concat(version));
    }
    var releaseNotes = String(releases.notes || "").trim();
    if (!releaseNotes)
        throw new Error("".concat(label, " \u7F3A\u5C11\u672C\u6B21\u66F4\u65B0\u8BF4\u660E"));
    if (expectedNotes != null && releaseNotes !== expectedNotes.trim()) {
        throw new Error("".concat(label, " \u7684\u6700\u65B0\u66F4\u65B0\u8BF4\u660E\u4E0E\u672C\u5730\u4E0D\u4E00\u81F4"));
    }
    var historyEntry = (_a = releases.history) === null || _a === void 0 ? void 0 : _a.find(function (item) { return item.version === version; });
    if (String((historyEntry === null || historyEntry === void 0 ? void 0 : historyEntry.notes) || "").trim() !== releaseNotes) {
        throw new Error("".concat(label, " \u672A\u6B63\u786E\u8BB0\u5F55 v").concat(version, " \u7684\u66F4\u65B0\u65E5\u5FD7"));
    }
    var _loop_1 = function (id, filename) {
        var pkg = (_b = releases.packages) === null || _b === void 0 ? void 0 : _b.find(function (item) { return item.id === id; });
        if (!pkg || pkg.filename !== filename || !pkg.sizeLabel || pkg.sizeLabel === "—") {
            throw new Error("".concat(label, " \u7684 ").concat(id, " \u4E0B\u8F7D\u4FE1\u606F\u672A\u66F4\u65B0\u4E3A v").concat(version));
        }
        if (pkg.sha256Url !== "./downloads/".concat(filename, ".sha256")) {
            throw new Error("".concat(label, " \u7684 ").concat(id, " \u672A\u7ED1\u5B9A\u5F53\u524D\u7248\u672C SHA-256 \u6821\u9A8C\u6587\u4EF6"));
        }
    };
    for (var _i = 0, _c = expectedReleasePackages(version); _i < _c.length; _i++) {
        var _d = _c[_i], id = _d[0], filename = _d[1];
        _loop_1(id, filename);
    }
}
function parseUpdateManifestArtifacts(manifest) {
    var artifacts = [];
    var current = null;
    for (var _i = 0, _a = manifest.split(/\r?\n/); _i < _a.length; _i++) {
        var line = _a[_i];
        var urlMatch = /^\s*-\s+url:\s*(.+?)\s*$/.exec(line);
        if (urlMatch) {
            if ((current === null || current === void 0 ? void 0 : current.url) &&
                current.sha512 &&
                Number.isFinite(current.size)) {
                artifacts.push(current);
            }
            current = { url: urlMatch[1].replace(/^["']|["']$/g, "") };
            continue;
        }
        if (!current)
            continue;
        var shaMatch = /^\s+sha512:\s*(\S+)\s*$/.exec(line);
        if (shaMatch) {
            current.sha512 = shaMatch[1].replace(/^["']|["']$/g, "");
            continue;
        }
        var sizeMatch = /^\s+size:\s*(\d+)\s*$/.exec(line);
        if (sizeMatch)
            current.size = Number(sizeMatch[1]);
    }
    if ((current === null || current === void 0 ? void 0 : current.url) && current.sha512 && Number.isFinite(current.size)) {
        artifacts.push(current);
    }
    return artifacts;
}
function parseUpdateManifestReleaseNotes(manifest) {
    var lines = manifest.split(/\r?\n/);
    var start = lines.findIndex(function (line) { return /^releaseNotes:\s*\|[-+]?\s*$/.test(line); });
    if (start < 0)
        return "";
    var noteLines = [];
    for (var i = start + 1; i < lines.length; i++) {
        var line = lines[i];
        if (line && !/^\s/.test(line))
            break;
        noteLines.push(line.replace(/^ {2}/, ""));
    }
    return noteLines.join("\n").trim();
}
function hashFile(filePath, algorithm, encoding) {
    var hash = node_crypto_1.default.createHash(algorithm);
    var fd = node_fs_1.default.openSync(filePath, "r");
    var buffer = Buffer.allocUnsafe(1024 * 1024);
    try {
        var bytesRead = 0;
        do {
            bytesRead = node_fs_1.default.readSync(fd, buffer, 0, buffer.length, null);
            if (bytesRead > 0)
                hash.update(buffer.subarray(0, bytesRead));
        } while (bytesRead > 0);
    }
    finally {
        node_fs_1.default.closeSync(fd);
    }
    return hash.digest(encoding);
}
function assertSha256Sidecar(filePath) {
    var _a;
    var sidecarPath = "".concat(filePath, ".sha256");
    if (!node_fs_1.default.existsSync(sidecarPath)) {
        throw new Error("\u7F3A\u5C11\u4E0B\u8F7D\u6821\u9A8C\u6587\u4EF6\uFF1A".concat(node_path_1.default.basename(sidecarPath)));
    }
    var declared = (_a = node_fs_1.default
        .readFileSync(sidecarPath, "utf8")
        .trim()
        .split(/\s+/)[0]) === null || _a === void 0 ? void 0 : _a.toLowerCase();
    var actual = hashFile(filePath, "sha256", "hex");
    if (!declared || declared !== actual) {
        throw new Error("".concat(node_path_1.default.basename(sidecarPath), " \u4E0E\u5B89\u88C5\u5305 SHA-256 \u4E0D\u4E00\u81F4"));
    }
}
function assertArtifactSignature(filePath) {
    var fd = node_fs_1.default.openSync(filePath, "r");
    try {
        var head = Buffer.alloc(4);
        node_fs_1.default.readSync(fd, head, 0, head.length, 0);
        if (/\.zip$/i.test(filePath) && head.subarray(0, 2).toString("ascii") !== "PK") {
            throw new Error("".concat(node_path_1.default.basename(filePath), " \u4E0D\u662F\u6709\u6548 ZIP \u6587\u4EF6"));
        }
        if (/\.exe$/i.test(filePath) && head.subarray(0, 2).toString("ascii") !== "MZ") {
            throw new Error("".concat(node_path_1.default.basename(filePath), " \u4E0D\u662F\u6709\u6548 Windows \u53EF\u6267\u884C\u6587\u4EF6"));
        }
        if (/\.dmg$/i.test(filePath)) {
            var size = node_fs_1.default.fstatSync(fd).size;
            var trailer = Buffer.alloc(Math.min(512, size));
            node_fs_1.default.readSync(fd, trailer, 0, trailer.length, size - trailer.length);
            if (!trailer.includes(Buffer.from("koly", "ascii"))) {
                throw new Error("".concat(node_path_1.default.basename(filePath), " \u7F3A\u5C11 DMG \u5C3E\u90E8\u7B7E\u540D"));
            }
        }
    }
    finally {
        node_fs_1.default.closeSync(fd);
    }
}
function assertManifestArtifact(manifestName, artifacts, updateDir, filename) {
    var matches = artifacts.filter(function (item) { return item.url === filename; });
    if (matches.length !== 1) {
        throw new Error("".concat(manifestName, " \u4E2D ").concat(filename, " \u5E94\u4E14\u53EA\u80FD\u51FA\u73B0\u4E00\u6B21\uFF0C\u5B9E\u9645 ").concat(matches.length, " \u6B21"));
    }
    var filePath = node_path_1.default.join(updateDir, filename);
    var actualSize = node_fs_1.default.statSync(filePath).size;
    if (matches[0].size !== actualSize) {
        throw new Error("".concat(manifestName, " \u4E2D ").concat(filename, " \u7684 size \u4E0E\u5B9E\u9645\u6587\u4EF6\u4E0D\u4E00\u81F4"));
    }
    var actualSha512 = hashFile(filePath, "sha512", "base64");
    if (matches[0].sha512 !== actualSha512) {
        throw new Error("".concat(manifestName, " \u4E2D ").concat(filename, " \u7684 SHA-512 \u4E0E\u5B9E\u9645\u6587\u4EF6\u4E0D\u4E00\u81F4"));
    }
}
function assertReleaseArtifacts(version, root) {
    if (root === void 0) { root = config_js_1.ROOT; }
    var releasesPath = node_path_1.default.join(root, "website/public/releases.json");
    var updateDir = node_path_1.default.join(root, "website/release/updates");
    var downloadDir = node_path_1.default.join(root, "website/release/downloads");
    var macManifestPath = node_path_1.default.join(updateDir, "latest-mac.yml");
    var winManifestPath = node_path_1.default.join(updateDir, "latest.yml");
    var required = [
        macManifestPath,
        winManifestPath,
        node_path_1.default.join(downloadDir, "PM-Design-".concat(version, "-mac-arm64.dmg")),
        node_path_1.default.join(downloadDir, "PM-Design-".concat(version, "-mac-x64.dmg")),
        node_path_1.default.join(downloadDir, "PM-Design-".concat(version, "-win-x64-setup.exe")),
        node_path_1.default.join(updateDir, "PM-Design-".concat(version, "-mac-arm64.zip")),
        node_path_1.default.join(updateDir, "PM-Design-".concat(version, "-mac-x64.zip")),
        node_path_1.default.join(updateDir, "PM-Design-".concat(version, "-win-x64-setup.exe")),
        node_path_1.default.join(updateDir, "PM-Design-".concat(version, "-mac-arm64.zip.blockmap")),
        node_path_1.default.join(updateDir, "PM-Design-".concat(version, "-mac-x64.zip.blockmap")),
        node_path_1.default.join(updateDir, "PM-Design-".concat(version, "-win-x64-setup.exe.blockmap")),
    ];
    var missing = required.filter(function (file) { return !node_fs_1.default.existsSync(file) || node_fs_1.default.statSync(file).size <= 0; });
    if (missing.length) {
        throw new Error("\u5B89\u88C5\u5305\u4EA7\u7269\u4E0D\u5B8C\u6574\uFF1A".concat(missing.map(function (file) { return node_path_1.default.basename(file); }).join("、")));
    }
    for (var _i = 0, _a = required.filter(function (item) { return /\.(zip|exe|dmg)$/i.test(item); }); _i < _a.length; _i++) {
        var file = _a[_i];
        assertArtifactSignature(file);
    }
    for (var _b = 0, _c = [macManifestPath, winManifestPath]; _b < _c.length; _b++) {
        var manifestPath = _c[_b];
        var manifest = node_fs_1.default.readFileSync(manifestPath, "utf8");
        if (!new RegExp("^version:\\s*[\"']?".concat(version.replace(/\./g, "\\."), "[\"']?\\s*$"), "m").test(manifest)) {
            throw new Error("".concat(node_path_1.default.basename(manifestPath), " \u7248\u672C\u4E0E v").concat(version, " \u4E0D\u4E00\u81F4"));
        }
    }
    var macManifest = node_fs_1.default.readFileSync(macManifestPath, "utf8");
    if (!macManifest.includes("PM-Design-".concat(version, "-mac-arm64.zip")) ||
        !macManifest.includes("PM-Design-".concat(version, "-mac-x64.zip"))) {
        throw new Error("latest-mac.yml 未同时绑定 Apple Silicon 与 Intel ZIP");
    }
    var winManifest = node_fs_1.default.readFileSync(winManifestPath, "utf8");
    if (!winManifest.includes("PM-Design-".concat(version, "-win-x64-setup.exe"))) {
        throw new Error("latest.yml 未绑定当前版本 Windows x64 安装程序");
    }
    var macArtifacts = parseUpdateManifestArtifacts(macManifest);
    var winArtifacts = parseUpdateManifestArtifacts(winManifest);
    for (var _d = 0, _e = [
        "PM-Design-".concat(version, "-mac-arm64.zip"),
        "PM-Design-".concat(version, "-mac-x64.zip"),
    ]; _d < _e.length; _d++) {
        var filename = _e[_d];
        assertManifestArtifact("latest-mac.yml", macArtifacts, updateDir, filename);
    }
    assertManifestArtifact("latest.yml", winArtifacts, updateDir, "PM-Design-".concat(version, "-win-x64-setup.exe"));
    for (var _f = 0, _g = [
        "PM-Design-".concat(version, "-mac-arm64.dmg"),
        "PM-Design-".concat(version, "-mac-x64.dmg"),
        "PM-Design-".concat(version, "-win-x64-setup.exe"),
    ]; _f < _g.length; _f++) {
        var filename = _g[_f];
        assertSha256Sidecar(node_path_1.default.join(downloadDir, filename));
    }
    var releases = JSON.parse(node_fs_1.default.readFileSync(releasesPath, "utf8"));
    var releaseNotes = String(releases.notes || "").trim();
    assertReleaseJsonMetadata(releases, version);
    for (var _h = 0, _j = [
        ["latest-mac.yml", macManifest],
        ["latest.yml", winManifest],
    ]; _h < _j.length; _h++) {
        var _k = _j[_h], name_1 = _k[0], manifest = _k[1];
        if (parseUpdateManifestReleaseNotes(manifest) !== releaseNotes) {
            throw new Error("".concat(name_1, " \u7684\u684C\u9762\u66F4\u65B0\u63D0\u9192\u5185\u5BB9\u4E0E\u5B98\u7F51\u66F4\u65B0\u65E5\u5FD7\u4E0D\u4E00\u81F4"));
        }
    }
    var escapedVersion = version.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    var duplicatePattern = new RegExp("^PM-Design-".concat(escapedVersion, "-.*\\s+\\d+\\.(?:zip|exe|dmg|blockmap)$"), "i");
    var duplicateArtifacts = node_fs_1.default
        .readdirSync(updateDir)
        .filter(function (name) { return duplicatePattern.test(name); });
    if (duplicateArtifacts.length) {
        throw new Error("\u53D1\u73B0\u5F53\u524D\u7248\u672C\u7684\u91CD\u590D\u4EA7\u7269\uFF1A".concat(duplicateArtifacts.join("、"), "\uFF1B\u8BF7\u6E05\u7406\u540E\u518D\u53D1\u5E03"));
    }
}
function fetchText(url) {
    return __awaiter(this, void 0, void 0, function () {
        var controller, timer, response;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    controller = new AbortController();
                    timer = setTimeout(function () { return controller.abort(); }, 20000);
                    _a.label = 1;
                case 1:
                    _a.trys.push([1, , 4, 5]);
                    return [4 /*yield*/, fetch(url, {
                            signal: controller.signal,
                            headers: { "cache-control": "no-cache" },
                        })];
                case 2:
                    response = _a.sent();
                    if (!response.ok)
                        throw new Error("".concat(response.status, " ").concat(response.statusText));
                    return [4 /*yield*/, response.text()];
                case 3: return [2 /*return*/, _a.sent()];
                case 4:
                    clearTimeout(timer);
                    return [7 /*endfinally*/];
                case 5: return [2 /*return*/];
            }
        });
    });
}
function assertRemoteFile(url, expectedSize) {
    return __awaiter(this, void 0, void 0, function () {
        var controller, timer, response, size;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    controller = new AbortController();
                    timer = setTimeout(function () { return controller.abort(); }, 20000);
                    _a.label = 1;
                case 1:
                    _a.trys.push([1, , 3, 4]);
                    return [4 /*yield*/, fetch(url, {
                            method: "HEAD",
                            signal: controller.signal,
                            headers: { "cache-control": "no-cache" },
                        })];
                case 2:
                    response = _a.sent();
                    if (!response.ok) {
                        throw new Error("".concat(response.status, " ").concat(response.statusText));
                    }
                    size = Number(response.headers.get("content-length") || 0);
                    if (size <= 0)
                        throw new Error("文件大小为 0");
                    if (expectedSize && size !== expectedSize) {
                        throw new Error("\u8FDC\u7AEF\u6587\u4EF6\u5927\u5C0F ".concat(size, " \u4E0E\u672C\u5730\u4EA7\u7269 ").concat(expectedSize, " \u4E0D\u4E00\u81F4"));
                    }
                    return [3 /*break*/, 4];
                case 3:
                    clearTimeout(timer);
                    return [7 /*endfinally*/];
                case 4: return [2 /*return*/];
            }
        });
    });
}
function assertRemoteRangeSupport(url) {
    return __awaiter(this, void 0, void 0, function () {
        var controller, timer, response, contentRange, contentType;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    controller = new AbortController();
                    timer = setTimeout(function () { return controller.abort(); }, 20000);
                    _a.label = 1;
                case 1:
                    _a.trys.push([1, , 4, 5]);
                    return [4 /*yield*/, fetch(url, {
                            signal: controller.signal,
                            headers: {
                                "cache-control": "no-cache",
                                range: "bytes=0-1023",
                            },
                        })];
                case 2:
                    response = _a.sent();
                    contentRange = response.headers.get("content-range") || "";
                    contentType = response.headers.get("content-type") || "";
                    if (response.status !== 206 || !/^bytes\s+0-1023\//i.test(contentRange)) {
                        throw new Error("\u66F4\u65B0\u670D\u52A1\u5668\u4E0D\u652F\u6301\u5DEE\u5206 Range\uFF1AHTTP ".concat(response.status, "\uFF0CContent-Range=").concat(contentRange || "缺失"));
                    }
                    if (/text\/html/i.test(contentType)) {
                        throw new Error("更新文件错误返回了 HTML 页面");
                    }
                    return [4 /*yield*/, response.arrayBuffer()];
                case 3:
                    _a.sent();
                    return [3 /*break*/, 5];
                case 4:
                    clearTimeout(timer);
                    return [7 /*endfinally*/];
                case 5: return [2 /*return*/];
            }
        });
    });
}
function parseManifestArtifactNames(manifest, version) {
    return Array.from(manifest.matchAll(/^\s*-?\s*url:\s*([^\s]+)\s*$/gm), function (match) { return match[1].replace(/^["']|["']$/g, ""); }).filter(function (name) { return name.includes("-".concat(version, "-")); });
}
function assertManifestVersion(manifest, version, label) {
    if (!new RegExp("^version:\\s*[\"']?".concat(version.replace(/\./g, "\\."), "[\"']?\\s*$"), "m").test(manifest)) {
        throw new Error("\u8FDC\u7AEF ".concat(label, " \u7248\u672C\u672A\u66F4\u65B0\u4E3A v").concat(version));
    }
}
function verifyRemoteRelease(version) {
    return __awaiter(this, void 0, void 0, function () {
        var origin, token, releasesText, releases, localReleases, releaseNotes, _i, _a, _b, filename, remoteShaText, remoteSha, localSha, macManifest, macArtifacts, _c, macArtifacts_1, name_2, remoteUrl, _d, _e, name_3, winManifest, winArtifacts, _f, winArtifacts_1, name_4, remoteUrl, winBlockmap, previousVersions, _g, previousVersions_1, previous, _h, _j, name_5, local, changelog;
        var _k, _l;
        return __generator(this, function (_m) {
            switch (_m.label) {
                case 0:
                    origin = String(process.env.PM_DESIGN_PUBLIC_ORIGIN || "https://pmhub.fun").replace(/\/$/, "");
                    token = Date.now();
                    return [4 /*yield*/, fetchText("".concat(origin, "/releases.json?t=").concat(token))];
                case 1:
                    releasesText = _m.sent();
                    releases = JSON.parse(releasesText);
                    localReleases = JSON.parse(node_fs_1.default.readFileSync(node_path_1.default.join(config_js_1.ROOT, "website/public/releases.json"), "utf8"));
                    releaseNotes = String(localReleases.notes || "").trim();
                    assertReleaseJsonMetadata(releases, version, releaseNotes, "远端 releases.json");
                    _i = 0, _a = expectedReleasePackages(version);
                    _m.label = 2;
                case 2:
                    if (!(_i < _a.length)) return [3 /*break*/, 6];
                    _b = _a[_i], filename = _b[1];
                    return [4 /*yield*/, assertRemoteFile("".concat(origin, "/downloads/").concat(filename), node_fs_1.default.statSync(node_path_1.default.join(config_js_1.ROOT, "website/release/downloads", filename)).size)];
                case 3:
                    _m.sent();
                    return [4 /*yield*/, fetchText("".concat(origin, "/downloads/").concat(filename, ".sha256?t=").concat(token))];
                case 4:
                    remoteShaText = _m.sent();
                    remoteSha = (_k = remoteShaText.trim().split(/\s+/)[0]) === null || _k === void 0 ? void 0 : _k.toLowerCase();
                    localSha = (_l = node_fs_1.default
                        .readFileSync(node_path_1.default.join(config_js_1.ROOT, "website/release/downloads", "".concat(filename, ".sha256")), "utf8")
                        .trim()
                        .split(/\s+/)[0]) === null || _l === void 0 ? void 0 : _l.toLowerCase();
                    if (!remoteSha || remoteSha !== localSha) {
                        throw new Error("\u8FDC\u7AEF ".concat(filename, ".sha256 \u4E0E\u672C\u5730\u4EA7\u7269\u4E0D\u4E00\u81F4"));
                    }
                    _m.label = 5;
                case 5:
                    _i++;
                    return [3 /*break*/, 2];
                case 6: return [4 /*yield*/, fetchText("".concat(origin, "/updates/latest-mac.yml?t=").concat(token))];
                case 7:
                    macManifest = _m.sent();
                    assertManifestVersion(macManifest, version, "latest-mac.yml");
                    if (parseUpdateManifestReleaseNotes(macManifest) !== releaseNotes) {
                        throw new Error("远端 latest-mac.yml 的更新提醒与官网日志不一致");
                    }
                    macArtifacts = parseManifestArtifactNames(macManifest, version);
                    if (!macArtifacts.some(function (name) { return name.includes("arm64.zip"); })) {
                        throw new Error("远端更新清单缺少 Apple Silicon ZIP");
                    }
                    if (!macArtifacts.some(function (name) { return name.includes("x64.zip"); })) {
                        throw new Error("远端更新清单缺少 Intel ZIP");
                    }
                    _c = 0, macArtifacts_1 = macArtifacts;
                    _m.label = 8;
                case 8:
                    if (!(_c < macArtifacts_1.length)) return [3 /*break*/, 12];
                    name_2 = macArtifacts_1[_c];
                    remoteUrl = "".concat(origin, "/updates/").concat(encodeURIComponent(name_2));
                    return [4 /*yield*/, assertRemoteFile(remoteUrl, node_fs_1.default.statSync(node_path_1.default.join(config_js_1.ROOT, "website/release/updates", name_2)).size)];
                case 9:
                    _m.sent();
                    if (!/\.zip$/i.test(name_2)) return [3 /*break*/, 11];
                    return [4 /*yield*/, assertRemoteRangeSupport(remoteUrl)];
                case 10:
                    _m.sent();
                    _m.label = 11;
                case 11:
                    _c++;
                    return [3 /*break*/, 8];
                case 12:
                    _d = 0, _e = [
                        "PM-Design-".concat(version, "-mac-arm64.zip.blockmap"),
                        "PM-Design-".concat(version, "-mac-x64.zip.blockmap"),
                    ];
                    _m.label = 13;
                case 13:
                    if (!(_d < _e.length)) return [3 /*break*/, 16];
                    name_3 = _e[_d];
                    return [4 /*yield*/, assertRemoteFile("".concat(origin, "/updates/").concat(encodeURIComponent(name_3)), node_fs_1.default.statSync(node_path_1.default.join(config_js_1.ROOT, "website/release/updates", name_3)).size)];
                case 14:
                    _m.sent();
                    _m.label = 15;
                case 15:
                    _d++;
                    return [3 /*break*/, 13];
                case 16: return [4 /*yield*/, fetchText("".concat(origin, "/updates/latest.yml?t=").concat(token))];
                case 17:
                    winManifest = _m.sent();
                    assertManifestVersion(winManifest, version, "latest.yml");
                    if (parseUpdateManifestReleaseNotes(winManifest) !== releaseNotes) {
                        throw new Error("远端 latest.yml 的更新提醒与官网日志不一致");
                    }
                    winArtifacts = parseManifestArtifactNames(winManifest, version);
                    if (!winArtifacts.some(function (name) { return /win-x64-setup\.exe$/i.test(name); })) {
                        throw new Error("远端 Windows 更新清单缺少 x64 安装程序");
                    }
                    _f = 0, winArtifacts_1 = winArtifacts;
                    _m.label = 18;
                case 18:
                    if (!(_f < winArtifacts_1.length)) return [3 /*break*/, 22];
                    name_4 = winArtifacts_1[_f];
                    remoteUrl = "".concat(origin, "/updates/").concat(encodeURIComponent(name_4));
                    return [4 /*yield*/, assertRemoteFile(remoteUrl, node_fs_1.default.statSync(node_path_1.default.join(config_js_1.ROOT, "website/release/updates", name_4)).size)];
                case 19:
                    _m.sent();
                    if (!/\.exe$/i.test(name_4)) return [3 /*break*/, 21];
                    return [4 /*yield*/, assertRemoteRangeSupport(remoteUrl)];
                case 20:
                    _m.sent();
                    _m.label = 21;
                case 21:
                    _f++;
                    return [3 /*break*/, 18];
                case 22:
                    winBlockmap = "PM-Design-".concat(version, "-win-x64-setup.exe.blockmap");
                    return [4 /*yield*/, assertRemoteFile("".concat(origin, "/updates/").concat(encodeURIComponent(winBlockmap)), node_fs_1.default.statSync(node_path_1.default.join(config_js_1.ROOT, "website/release/updates", winBlockmap)).size)];
                case 23:
                    _m.sent();
                    previousVersions = (localReleases.history || [])
                        .map(function (item) { return String(item.version || "").trim(); })
                        .filter(function (item) { return item && item !== version; })
                        .filter(function (item, index, all) { return all.indexOf(item) === index; })
                        .slice(0, 1);
                    _g = 0, previousVersions_1 = previousVersions;
                    _m.label = 24;
                case 24:
                    if (!(_g < previousVersions_1.length)) return [3 /*break*/, 29];
                    previous = previousVersions_1[_g];
                    _h = 0, _j = [
                        "PM-Design-".concat(previous, "-mac-arm64.zip.blockmap"),
                        "PM-Design-".concat(previous, "-mac-x64.zip.blockmap"),
                        "PM-Design-".concat(previous, "-win-x64-setup.exe.blockmap"),
                    ];
                    _m.label = 25;
                case 25:
                    if (!(_h < _j.length)) return [3 /*break*/, 28];
                    name_5 = _j[_h];
                    local = node_path_1.default.join(config_js_1.ROOT, "website/release/updates", name_5);
                    if (!node_fs_1.default.existsSync(local)) {
                        throw new Error("\u672C\u5730\u7F3A\u5C11\u5386\u53F2\u5DEE\u5206\u6587\u4EF6 ".concat(name_5));
                    }
                    return [4 /*yield*/, assertRemoteFile("".concat(origin, "/updates/").concat(encodeURIComponent(name_5)), node_fs_1.default.statSync(local).size)];
                case 26:
                    _m.sent();
                    _m.label = 27;
                case 27:
                    _h++;
                    return [3 /*break*/, 25];
                case 28:
                    _g++;
                    return [3 /*break*/, 24];
                case 29: return [4 /*yield*/, fetchText("".concat(origin, "/changelog.html?t=").concat(token))];
                case 30:
                    changelog = _m.sent();
                    if (!changelog.includes('id="release-history"')) {
                        throw new Error("远端更新日志页面不是新版动态页面");
                    }
                    return [2 /*return*/];
            }
        });
    });
}
function capturePublishSourceState() {
    return [
        "package.json",
        "pnpm-lock.yaml",
        "apps/desktop/package.json",
        "apps/desktop/src/update-config.json",
        "apps/web/share-builtin.json",
        "config/share-builtin.json",
        "website/public/releases.json",
    ].map(function (relativePath) {
        var filePath = node_path_1.default.join(config_js_1.ROOT, relativePath);
        return {
            filePath: filePath,
            content: node_fs_1.default.existsSync(filePath) ? node_fs_1.default.readFileSync(filePath) : null,
        };
    });
}
function restorePublishSourceState(snapshots) {
    for (var _i = 0, snapshots_1 = snapshots; _i < snapshots_1.length; _i++) {
        var snapshot = snapshots_1[_i];
        if (snapshot.content === null) {
            if (node_fs_1.default.existsSync(snapshot.filePath))
                node_fs_1.default.unlinkSync(snapshot.filePath);
            continue;
        }
        node_fs_1.default.mkdirSync(node_path_1.default.dirname(snapshot.filePath), { recursive: true });
        (0, atomic_release_file_mjs_1.writeReleaseFileAtomic)(snapshot.filePath, snapshot.content);
    }
}
function runNodeScript(scriptRel, args, envExtra, releaseId, lease) {
    return new Promise(function (resolve, reject) {
        var _a, _b, _c;
        var scriptPath = node_path_1.default.join(config_js_1.ROOT, scriptRel);
        var child = (0, node_child_process_1.spawn)(process.execPath, __spreadArray([node_path_1.default.join(config_js_1.ROOT, "scripts/release-worker.mjs"), String(process.pid), scriptPath], args, true), {
            cwd: config_js_1.ROOT,
            env: __assign(__assign({}, process.env), envExtra),
            stdio: ["ignore", "pipe", "pipe"],
        });
        if (child.pid)
            lease.setWorker(child.pid);
        var logDir = node_path_1.default.join(config_js_1.ROOT, "artifacts", "release-logs");
        node_fs_1.default.mkdirSync(logDir, { recursive: true });
        var logPath = node_path_1.default.join(logDir, "".concat(Date.now(), "-").concat(node_path_1.default.basename(scriptRel), ".log"));
        node_fs_1.default.writeFileSync(logPath, "", { mode: 384 });
        var state = (0, releaseProgress_js_1.parseReleaseProgress)((0, db_js_1.getDb)().prepare("SELECT progress_json FROM app_releases WHERE id=?").pluck().get(releaseId)) || (0, releaseProgress_js_1.createReleaseProgress)();
        state.logFile = node_path_1.default.basename(logPath);
        var save = function (event) {
            state = (0, releaseProgress_js_1.updateReleaseProgress)(state, event);
            var phase = event;
            if ((phase === null || phase === void 0 ? void 0 : phase.type) === 'upload-stage' && phase.message)
                (0, db_js_1.getDb)().prepare("UPDATE app_releases SET progress_message=? WHERE id=? AND status='publishing'").run(phase.message, releaseId);
            (0, db_js_1.getDb)().prepare("UPDATE app_releases SET progress_json=? WHERE id=? AND status='publishing'").run(JSON.stringify(state), releaseId);
        };
        var heartbeat = setInterval(function () { return save({ type: "heartbeat" }); }, 10000);
        var decoder = new node_string_decoder_1.StringDecoder("utf8");
        var pending = "";
        var readEvents = function (chunk) {
            pending += decoder.write(chunk);
            var lines = pending.split(/[\r\n]/);
            pending = lines.pop() || "";
            for (var _i = 0, lines_1 = lines; _i < lines_1.length; _i++) {
                var line = lines_1[_i];
                var start = line.indexOf("PM_RELEASE_EVENT ");
                if (start < 0)
                    continue;
                try {
                    save(JSON.parse(line.slice(start + 17)));
                }
                catch ( /* Non-protocol CLI output remains in the log. */_a) { /* Non-protocol CLI output remains in the log. */ }
            }
            if (pending.length > 65536)
                pending = pending.slice(-65536);
        };
        var cleaned = false;
        var clean = function () { if (cleaned)
            return; cleaned = true; clearInterval(heartbeat); lease.setWorker(null); };
        // Package managers often print the actual install error on stdout. Keep both streams.
        var stderr = "";
        var capture = function (buf) {
            node_fs_1.default.appendFileSync(logPath, buf);
            stderr += buf.toString();
            if (stderr.length > 24000)
                stderr = stderr.slice(-24000);
        };
        (_a = child.stderr) === null || _a === void 0 ? void 0 : _a.on("data", capture);
        (_b = child.stdout) === null || _b === void 0 ? void 0 : _b.on("data", capture);
        (_c = child.stdout) === null || _c === void 0 ? void 0 : _c.on("data", readEvents);
        child.on("error", function (err) { clean(); reject(err); });
        child.on("close", function (code) {
            clean();
            if (code === 0)
                resolve();
            else {
                reject(new Error("".concat(scriptRel, " \u9000\u51FA\u7801 ").concat(code, "\uFF1B\u5B8C\u6574\u65E5\u5FD7\uFF1A").concat(logPath, "\n").concat(stderr ? stderr.trim().slice(-1600) : "无输出")));
            }
        });
    });
}
function setReleaseStatus(id, status, extra) {
    var _a, _b, _c, _d;
    if (extra === null || extra === void 0 ? void 0 : extra.publishedAt) {
        var progress = (0, releaseProgress_js_1.parseReleaseProgress)((0, db_js_1.getDb)().prepare("SELECT progress_json FROM app_releases WHERE id=?").pluck().get(id));
        if (progress)
            (0, db_js_1.getDb)().prepare("UPDATE app_releases SET progress_json=? WHERE id=?").run(JSON.stringify((0, releaseProgress_js_1.completedReleaseProgress)(progress)), id);
        (0, db_js_1.getDb)()
            .prepare("UPDATE app_releases\n         SET status = ?, error_message = ?, published_at = ?,\n             progress_stage = ?, progress_message = ?\n         WHERE id = ?")
            .run(status, (_a = extra.errorMessage) !== null && _a !== void 0 ? _a : "", extra.publishedAt, status, (_b = extra.progressMessage) !== null && _b !== void 0 ? _b : "发布完成", id);
        return;
    }
    (0, db_js_1.getDb)()
        .prepare("UPDATE app_releases\n       SET status = ?, error_message = ?, progress_stage = ?, progress_message = ?\n       WHERE id = ?")
        .run(status, (_c = extra === null || extra === void 0 ? void 0 : extra.errorMessage) !== null && _c !== void 0 ? _c : "", status, (_d = extra === null || extra === void 0 ? void 0 : extra.progressMessage) !== null && _d !== void 0 ? _d : "", id);
}
function markBuiltPackages(id, ids) {
    var state = (0, releaseProgress_js_1.parseReleaseProgress)((0, db_js_1.getDb)().prepare("SELECT progress_json FROM app_releases WHERE id=?").pluck().get(id)) || (0, releaseProgress_js_1.createReleaseProgress)();
    for (var _i = 0, ids_1 = ids; _i < ids_1.length; _i++) {
        var packageId = ids_1[_i];
        state = (0, releaseProgress_js_1.updateReleaseProgress)(state, { type: "build", packageId: packageId, status: "ready", message: "构建及本地校验完成" });
    }
    (0, db_js_1.getDb)().prepare("UPDATE app_releases SET progress_json=? WHERE id=?").run(JSON.stringify(state), id);
}
function setReleaseProgress(id, stage, message) {
    var progress = (0, releaseProgress_js_1.parseReleaseProgress)((0, db_js_1.getDb)().prepare("SELECT progress_json FROM app_releases WHERE id=?").pluck().get(id)) || (0, releaseProgress_js_1.createReleaseProgress)();
    progress.stage = stage;
    progress.updatedAt = (0, db_js_1.nowIso)();
    progress.lastActivityAt = progress.updatedAt;
    (0, db_js_1.getDb)().prepare("UPDATE app_releases SET progress_json=? WHERE id=?").run(JSON.stringify(progress), id);
    (0, db_js_1.getDb)()
        .prepare("UPDATE app_releases\n       SET progress_stage = ?, progress_message = ?\n       WHERE id = ?")
        .run(stage, message, id);
}
function getAppRelease(id) {
    var row = (0, db_js_1.getDb)()
        .prepare("SELECT id, version, notes, items_json as itemsJson, status,\n              created_by as createdBy, created_at as createdAt,\n              published_at as publishedAt, error_message as errorMessage,\n              progress_stage as progressStage,\n              progress_message as progressMessage,\n              started_at as startedAt, progress_json as progressJson\n       FROM app_releases WHERE id = ?")
        .get(id);
    if (!row)
        return null;
    var itemsJson = row.itemsJson, progressJson = row.progressJson, release = __rest(row, ["itemsJson", "progressJson"]);
    return __assign(__assign({}, release), { items: (0, releaseItems_js_1.readReleaseItems)(itemsJson), progress: (0, releaseProgress_js_1.parseReleaseProgress)(progressJson) });
}
/**
 * 后台执行：升版本 → 写更新日志 → 打包 → 校验 → 部署官网与更新源 → 远端校验
 */
function runPublishPipeline(releaseId) {
    return __awaiter(this, void 0, void 0, function () {
        var sourceState, deploymentStarted, lease, runStep, release, resumeUpload, current, publishedVersions, err_1, message, rollbackMessage;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    if (publishingIds.has(releaseId))
                        return [2 /*return*/];
                    if (publishingIds.size > 0) {
                        setReleaseStatus(releaseId, "failed", {
                            errorMessage: "已有其他版本正在发布，请等待其完成后重试",
                            progressMessage: "发布任务未启动，未修改版本文件",
                        });
                        return [2 /*return*/];
                    }
                    publishingIds.add(releaseId);
                    sourceState = null;
                    deploymentStarted = false;
                    lease = null;
                    runStep = function (script, args, env) { return runNodeScript(script, args, env, releaseId, lease); };
                    _a.label = 1;
                case 1:
                    _a.trys.push([1, 8, 9, 10]);
                    release = getAppRelease(releaseId);
                    if (!release)
                        throw new Error("发版记录不存在");
                    lease = (0, release_lock_mjs_1.acquireReleaseLock)(config_js_1.ROOT);
                    if ((0, release_lock_mjs_1.isReleaseLockActive)(config_js_1.ROOT, "upload"))
                        throw new Error("已有独立上传仍在运行，请等待其退出后重试发布");
                    resumeUpload = canResumeReleaseUpload(release, readRootVersion()) &&
                        release.notes.trim() === String(JSON.parse(node_fs_1.default.readFileSync(node_path_1.default.join(config_js_1.ROOT, "website/public/releases.json"), "utf8")).notes || '').trim();
                    if (resumeUpload)
                        assertReleaseArtifacts(release.version);
                    (0, db_js_1.getDb)().prepare("UPDATE app_releases SET progress_json=? WHERE id=?").run(JSON.stringify(resumeUpload ? release.progress : (0, releaseProgress_js_1.createReleaseProgress)()), releaseId);
                    setReleaseProgress(releaseId, "validating", "正在校验本机发版环境…");
                    assertLocalPackAllowed();
                    current = readRootVersion();
                    publishedVersions = (0, db_js_1.getDb)().prepare("SELECT version FROM app_releases WHERE status = 'published'").all().map(function (item) { return item.version; });
                    assertPublishVersion(release.version, current, publishedVersions);
                    setReleaseProgress(releaseId, "checking_deploy", "正在检查 SSH 免密与官网目录权限…");
                    return [4 /*yield*/, runStep("scripts/deploy-website.mjs", ["--preflight"], {})];
                case 2:
                    _a.sent();
                    if (!!resumeUpload) return [3 /*break*/, 5];
                    setReleaseProgress(releaseId, "preparing", "正在写入版本号与官网更新日志…");
                    sourceState = capturePublishSourceState();
                    writeRootVersion(release.version);
                    writeReleasesJson(release.version, release.notes, release.items);
                    setReleaseProgress(releaseId, "packing_mac", "正在生成 Mac Apple Silicon 与 Intel 安装包…");
                    return [4 /*yield*/, runStep("scripts/pack-desktop.mjs", ["--mac-only"], { PM_DESIGN_UPDATE_FEED: exports.DEFAULT_UPDATE_FEED })];
                case 3:
                    _a.sent();
                    markBuiltPackages(releaseId, ["mac-arm64", "mac-x64"]);
                    setReleaseProgress(releaseId, "packing_windows", "正在交叉生成 Windows x64 安装包…");
                    return [4 /*yield*/, runStep("scripts/pack-desktop.mjs", ["--win-only"], { PM_DESIGN_UPDATE_FEED: exports.DEFAULT_UPDATE_FEED })];
                case 4:
                    _a.sent();
                    markBuiltPackages(releaseId, ["win-x64"]);
                    setReleaseProgress(releaseId, "validating_artifacts", "正在校验安装包、更新清单与更新日志…");
                    assertReleaseArtifacts(release.version);
                    _a.label = 5;
                case 5:
                    setReleaseProgress(releaseId, "deploying", "正在同步官网、下载页与桌面自动更新源…");
                    deploymentStarted = true;
                    return [4 /*yield*/, runStep("scripts/deploy-website.mjs", [], resumeUpload ? { PM_RELEASE_UPLOAD_KBPS: "8192" } : {})];
                case 6:
                    _a.sent();
                    setReleaseProgress(releaseId, "verifying", "正在验证线上更新日志和自动更新源…");
                    return [4 /*yield*/, verifyRemoteRelease(release.version)];
                case 7:
                    _a.sent();
                    setReleaseStatus(releaseId, "published", {
                        errorMessage: "",
                        publishedAt: (0, db_js_1.nowIso)(),
                        progressMessage: "官网更新日志、Mac/Windows 安装包和桌面更新源均已发布并验证",
                    });
                    return [3 /*break*/, 10];
                case 8:
                    err_1 = _a.sent();
                    message = err_1 instanceof Error ? err_1.message : String(err_1 || "发布失败");
                    if (sourceState && !deploymentStarted) {
                        try {
                            restorePublishSourceState(sourceState);
                            message = "".concat(message, "\uFF08\u90E8\u7F72\u5C1A\u672A\u5F00\u59CB\uFF0C\u5DF2\u81EA\u52A8\u6062\u590D\u7248\u672C\u6587\u4EF6\u4E0E\u66F4\u65B0\u65E5\u5FD7\uFF09");
                        }
                        catch (rollbackErr) {
                            rollbackMessage = rollbackErr instanceof Error ? rollbackErr.message : String(rollbackErr);
                            message = "".concat(message, "\uFF08\u81EA\u52A8\u6062\u590D\u5931\u8D25\uFF1A").concat(rollbackMessage, "\uFF09");
                        }
                    }
                    setReleaseStatus(releaseId, "failed", {
                        errorMessage: message.length > 2000 ? "".concat(message.slice(0, 300), "\n\u2026\n").concat(message.slice(-1690)) : message,
                        progressMessage: "发布失败，可修复后重试同一版本",
                    });
                    return [3 /*break*/, 10];
                case 9:
                    lease === null || lease === void 0 ? void 0 : lease.release();
                    publishingIds.delete(releaseId);
                    return [7 /*endfinally*/];
                case 10: return [2 /*return*/];
            }
        });
    });
}
function recoverInterruptedAppReleases() {
    if ((0, release_lock_mjs_1.isReleaseLockActive)(config_js_1.ROOT)) {
        setTimeout(recoverInterruptedAppReleases, 2500).unref();
        return;
    }
    (0, db_js_1.getDb)()
        .prepare("UPDATE app_releases\n       SET status = 'failed',\n           error_message = '\u672C\u673A\u670D\u52A1\u5728\u53D1\u5E03\u8FC7\u7A0B\u4E2D\u9000\u51FA\uFF0C\u53D1\u5E03\u72B6\u6001\u672A\u77E5\uFF1B\u8BF7\u68C0\u67E5\u7EBF\u4E0A\u7248\u672C\u540E\u91CD\u8BD5',\n           progress_stage = 'failed',\n           progress_message = '\u53D1\u5E03\u88AB\u670D\u52A1\u91CD\u542F\u4E2D\u65AD'\n       WHERE status = 'publishing'")
        .run();
}
function startPublishPipeline(releaseId) {
    void runPublishPipeline(releaseId);
}
