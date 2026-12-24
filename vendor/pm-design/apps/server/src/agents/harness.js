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
exports.HARNESS_MODELS = void 0;
exports.findCachedHarness = findCachedHarness;
exports.harnessWorkspace = harnessWorkspace;
exports.harnessEnvironment = harnessEnvironment;
exports.harnessProcessEnv = harnessProcessEnv;
exports.harnessModelArgs = harnessModelArgs;
var node_fs_1 = require("node:fs");
var node_os_1 = require("node:os");
var node_path_1 = require("node:path");
var localPath_js_1 = require("./localPath.js");
var config_js_1 = require("../config.js");
/** Reuse the pinned npm cache without downloading or running npx during detection. */
function findCachedHarness(home) {
    if (home === void 0) { home = node_os_1.default.homedir(); }
    var root = node_path_1.default.join(home, ".npm", "_npx");
    try {
        return node_fs_1.default.readdirSync(root).flatMap(function (entry) {
            var modules = node_path_1.default.join(root, entry, "node_modules");
            try {
                var pkg = JSON.parse(node_fs_1.default.readFileSync(node_path_1.default.join(modules, "@deepseek-ai/dsh/package.json"), "utf8"));
                if (pkg.version !== "0.2.2-rc.1")
                    return [];
                var bin = node_path_1.default.join(modules, ".bin", process.platform === "win32" ? "dsh.cmd" : "dsh");
                return node_fs_1.default.existsSync(bin) ? [bin] : [];
            }
            catch (_a) {
                return [];
            }
        });
    }
    catch (_a) {
        return [];
    }
}
/** Source-edit requests receive the existing per-run workspace; chat stays out of app source. */
function harnessWorkspace(cwd) {
    if (cwd)
        return cwd;
    var directory = node_path_1.default.join(config_js_1.DATA_DIR, "harness-workspaces");
    node_fs_1.default.mkdirSync(directory, { recursive: true });
    return node_fs_1.default.mkdtempSync(node_path_1.default.join(directory, "chat-"));
}
/** Read only the key, never execute shell content or copy unrelated secrets. */
function harnessEnvironment(home) {
    var _a;
    if (home === void 0) { home = process.env.DSH_HOME || node_path_1.default.join(node_os_1.default.homedir(), ".dsh"); }
    if ((_a = process.env.PM_DESIGN_HARNESS_API_KEY) === null || _a === void 0 ? void 0 : _a.trim())
        return { DEEPSEEK_API_KEY: process.env.PM_DESIGN_HARNESS_API_KEY.trim() };
    try {
        var lines = node_fs_1.default.readFileSync(node_path_1.default.join(home, ".env"), "utf8").split(/\r?\n/);
        var key = "";
        for (var _i = 0, lines_1 = lines; _i < lines_1.length; _i++) {
            var line = lines_1[_i];
            var match = line.match(/^\s*(?:export\s+)?DEEPSEEK_API_KEY\s*=\s*(.*?)\s*$/);
            if (!match)
                continue;
            var value = match[1];
            key = /^(['"]).*\1$/.test(value) ? value.slice(1, -1) : value.replace(/\s+#.*$/, "").trim();
        }
        return key ? { DEEPSEEK_API_KEY: key } : {};
    }
    catch (_b) {
        return {};
    }
}
exports.HARNESS_MODELS = [
    { id: "deepseek-flash", label: "DeepSeek V4.1 Flash", provider: "deepseek-official" },
    { id: "deepseek-v4-pro", label: "DeepSeek V4 Pro", provider: "deepseek-official" },
];
function harnessProcessEnv() {
    var env = (0, localPath_js_1.getLocalAgentEnv)(harnessEnvironment());
    var candidates = [process.env.PM_DESIGN_HARNESS_NODE,
        node_path_1.default.join(config_js_1.ROOT, "harness-node", process.platform === "win32" ? "node.exe" : "bin/node"),
        node_path_1.default.join(config_js_1.ROOT, "release", "node-cache", "extract-node-v24.11.1-".concat(process.platform, "-").concat(process.arch), "node-v24.11.1-".concat(process.platform, "-").concat(process.arch), process.platform === "win32" ? "node.exe" : "bin/node")];
    var node = candidates.find(function (candidate) { return candidate && node_fs_1.default.existsSync(candidate); });
    if (node)
        env.PATH = node_path_1.default.dirname(node) + node_path_1.default.delimiter + env.PATH;
    return env;
}
/** A per-task overlay selects the model without mutating the user's Harness settings. */
function harnessModelArgs(args, model, reasoningEffort) {
    if (reasoningEffort === void 0) { reasoningEffort = "low"; }
    if (!model)
        return args;
    if (!exports.HARNESS_MODELS.some(function (item) { return item.id === model; }))
        throw new Error("不支持的 Harness 模型：" + model);
    var dir = node_path_1.default.join(config_js_1.DATA_DIR, "harness-models");
    node_fs_1.default.mkdirSync(dir, { recursive: true });
    var file = node_path_1.default.join(dir, model + "." + reasoningEffort + ".json");
    node_fs_1.default.writeFileSync(file, JSON.stringify([{ id: "agent-default-model", config: { provider: "deepseek-official", model: model, reasoningEffort: reasoningEffort } }]), { mode: 384 });
    return __spreadArray(["--patch", file], args, true);
}
