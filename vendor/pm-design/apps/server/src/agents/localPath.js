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
exports.findCursorAgentBinaries = findCursorAgentBinaries;
exports.getLocalAgentPath = getLocalAgentPath;
exports.getLocalAgentEnv = getLocalAgentEnv;
exports.getLocalRuntimeInfo = getLocalRuntimeInfo;
/**
 * 本机 PATH 增强：装在本机 → 服务扫 PATH。
 * GUI / IDE 启动的 Node 往往拿不到终端里的 PATH，这里补上常见 CLI 安装目录。
 */
var node_fs_1 = require("node:fs");
var node_os_1 = require("node:os");
var node_path_1 = require("node:path");
function uniqueKeepOrder(items) {
    var seen = new Set();
    var out = [];
    for (var _i = 0, items_1 = items; _i < items_1.length; _i++) {
        var item = items_1[_i];
        var t = item.trim();
        if (!t || seen.has(t))
            continue;
        seen.add(t);
        out.push(t);
    }
    return out;
}
function homeBinCandidates() {
    var home = node_os_1.default.homedir();
    var npmGlobal = (function () {
        try {
            // 常见：~/.npm-global/bin 或 npm prefix -g
            return [
                node_path_1.default.join(home, ".npm-global", "bin"),
                node_path_1.default.join(home, ".npm", "bin"),
            ];
        }
        catch (_a) {
            return [];
        }
    })();
    // Windows：Cursor Agent 安装脚本常写入 LocalAppData
    var winLocal = process.env.LOCALAPPDATA ||
        (process.env.USERPROFILE
            ? node_path_1.default.join(process.env.USERPROFILE, "AppData", "Local")
            : "");
    var winRoaming = process.env.APPDATA ||
        (process.env.USERPROFILE
            ? node_path_1.default.join(process.env.USERPROFILE, "AppData", "Roaming")
            : "");
    var pnpmHome = process.env.PNPM_HOME || "";
    var programFiles = process.env.ProgramFiles || "";
    var programFilesX86 = process.env["ProgramFiles(x86)"] || "";
    var nvmHome = process.env.NVM_HOME || "";
    var nvmSymlink = process.env.NVM_SYMLINK || "";
    var voltaHome = process.env.VOLTA_HOME || "";
    return __spreadArray(__spreadArray([
        node_path_1.default.join(home, ".local", "bin"),
        node_path_1.default.join(home, ".hermes", "bin"),
        node_path_1.default.join(home, "bin"),
        node_path_1.default.join(home, ".cargo", "bin"),
        node_path_1.default.join(home, ".volta", "bin"),
        node_path_1.default.join(home, ".asdf", "shims"),
        node_path_1.default.join(home, ".fnm", "current", "bin"),
        node_path_1.default.join(home, ".nvm", "current", "bin"),
        node_path_1.default.join(home, "Library", "pnpm"),
        node_path_1.default.join(home, ".pnpm")
    ], npmGlobal, true), [
        // Cursor App 自带 CLI（macOS）
        "/Applications/Cursor.app/Contents/Resources/app/bin",
        node_path_1.default.join(home, "Applications", "Cursor.app", "Contents", "Resources", "app", "bin"),
        // Windows 常见
        winLocal ? node_path_1.default.join(winLocal, "cursor-agent") : "",
        winLocal ? node_path_1.default.join(winLocal, "Programs", "cursor", "resources", "app", "bin") : "",
        // Windows npm / pnpm 全局 shim（codex.cmd 通常位于 Roaming\\npm）
        winRoaming ? node_path_1.default.join(winRoaming, "npm") : "",
        winLocal ? node_path_1.default.join(winLocal, "pnpm") : "",
        pnpmHome,
        // codex.cmd 最终仍要启动 node.exe。Electron 从桌面启动时拿到的 PATH
        // 可能没有安装器后来写入的 Node/nvm/Volta 目录，导致 shim 可见但执行失败。
        programFiles ? node_path_1.default.join(programFiles, "nodejs") : "",
        programFilesX86 ? node_path_1.default.join(programFilesX86, "nodejs") : "",
        winLocal ? node_path_1.default.join(winLocal, "Programs", "nodejs") : "",
        nvmHome,
        nvmSymlink,
        voltaHome ? node_path_1.default.join(voltaHome, "bin") : "",
        // Homebrew
        "/opt/homebrew/bin",
        "/opt/homebrew/sbin",
        "/usr/local/bin",
        "/usr/local/sbin",
        // Linux 常见
        "/usr/bin",
        "/bin",
    ], false).filter(function (p) {
        if (!p)
            return false;
        try {
            return node_fs_1.default.existsSync(p);
        }
        catch (_a) {
            return false;
        }
    });
}
/**
 * 直接扫描 Cursor Agent 版本目录（换机器 / GUI 启动时 PATH 里常常没有 agent）。
 * 安装脚本：~/.local/share/cursor-agent/versions/<ver>/cursor-agent
 */
function findCursorAgentBinaries() {
    var home = node_os_1.default.homedir();
    var roots = [
        node_path_1.default.join(home, ".local", "share", "cursor-agent", "versions"),
        process.env.LOCALAPPDATA
            ? node_path_1.default.join(process.env.LOCALAPPDATA, "cursor-agent", "versions")
            : "",
        process.env.USERPROFILE
            ? node_path_1.default.join(process.env.USERPROFILE, "AppData", "Local", "cursor-agent", "versions")
            : "",
    ].filter(Boolean);
    var found = [];
    var _loop_1 = function (root) {
        try {
            if (!node_fs_1.default.existsSync(root))
                return "continue";
            var versions = node_fs_1.default
                .readdirSync(root)
                .filter(function (name) {
                try {
                    return node_fs_1.default.statSync(node_path_1.default.join(root, name)).isDirectory();
                }
                catch (_a) {
                    return false;
                }
            })
                // 版本目录名通常带日期，倒序优先新版
                .sort()
                .reverse();
            for (var _d = 0, versions_1 = versions; _d < versions_1.length; _d++) {
                var ver = versions_1[_d];
                for (var _e = 0, _f = ["cursor-agent", "agent", "cursor-agent.cmd", "agent.cmd"]; _e < _f.length; _e++) {
                    var binName = _f[_e];
                    var bin = node_path_1.default.join(root, ver, binName);
                    try {
                        if (node_fs_1.default.existsSync(bin) && !found.includes(bin))
                            found.push(bin);
                    }
                    catch (_g) {
                        /* ignore */
                    }
                }
            }
        }
        catch (_h) {
            /* ignore */
        }
    };
    for (var _i = 0, roots_1 = roots; _i < roots_1.length; _i++) {
        var root = roots_1[_i];
        _loop_1(root);
    }
    // 常见软链 / 安装脚本落点
    for (var _a = 0, _b = [
        node_path_1.default.join(home, ".local", "bin", "agent"),
        node_path_1.default.join(home, ".local", "bin", "cursor-agent"),
    ]; _a < _b.length; _a++) {
        var link = _b[_a];
        try {
            if (node_fs_1.default.existsSync(link) && !found.includes(link))
                found.push(link);
        }
        catch (_c) {
            /* ignore */
        }
    }
    return found;
}
/** 合并 process.env.PATH 与本机常见 CLI 目录 */
function getLocalAgentPath() {
    var sep = node_path_1.default.delimiter;
    var current = (process.env.PATH || "").split(sep);
    return uniqueKeepOrder(__spreadArray(__spreadArray([], current, true), homeBinCandidates(), true)).join(sep);
}
/** spawn / which 用的环境变量（含增强 PATH + HOME） */
function getLocalAgentEnv(extra) {
    return __assign(__assign(__assign({}, process.env), extra), { HOME: process.env.HOME || process.env.USERPROFILE || node_os_1.default.homedir(), PATH: getLocalAgentPath() });
}
function getLocalRuntimeInfo() {
    return {
        mode: "local",
        label: "本机模式",
        hint: "软件跑在你电脑上，支持 DeepSeek API，并自动扫描本机 AI 智能体 CLI（Hermes / Codex / Cursor / OpenClaw）",
        hostname: node_os_1.default.hostname(),
        platform: process.platform,
        pathPreview: getLocalAgentPath().split(node_path_1.default.delimiter).slice(0, 8),
    };
}
