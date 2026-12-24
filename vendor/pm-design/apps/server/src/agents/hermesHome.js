"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ensureHermesChatHome = ensureHermesChatHome;
exports.patchHermesDisplayForChat = patchHermesDisplayForChat;
exports.patchHermesReasoningForRun = patchHermesReasoningForRun;
var node_fs_1 = require("node:fs");
var node_os_1 = require("node:os");
var node_path_1 = require("node:path");
var config_js_1 = require("../config.js");
/**
 * 为本产品对话单独准备一份 Hermes 家目录：
 * - 复用用户 ~/.hermes 的密钥 / 会话 / 技能（符号链接）
 * - 仅覆盖 config.yaml，强制打开思考过程与流式（不改用户自己的配置）
 */
function ensureHermesChatHome(mode) {
    var realHome = node_path_1.default.join(node_os_1.default.homedir(), ".hermes");
    var realConfig = node_path_1.default.join(realHome, "config.yaml");
    if (!node_fs_1.default.existsSync(realConfig))
        return null;
    var overlay = node_path_1.default.join(node_path_1.default.dirname(config_js_1.DATA_DIR), mode ? "hermes-chat-home-" + mode : "hermes-chat-home");
    try {
        node_fs_1.default.mkdirSync(overlay, { recursive: true });
    }
    catch (_a) {
        return null;
    }
    try {
        for (var _i = 0, _b = node_fs_1.default.readdirSync(realHome, { withFileTypes: true }); _i < _b.length; _i++) {
            var ent = _b[_i];
            if (ent.name === "config.yaml" || ent.name.startsWith("config.yaml.")) {
                continue;
            }
            var src = node_path_1.default.join(realHome, ent.name);
            var dst = node_path_1.default.join(overlay, ent.name);
            try {
                if (node_fs_1.default.existsSync(dst) || node_fs_1.default.lstatSync(dst).isSymbolicLink()) {
                    // 已有链接/文件则保留，避免每次重链打断正在跑的会话
                    continue;
                }
            }
            catch (_c) {
                /* dst 不存在，继续建链 */
            }
            try {
                node_fs_1.default.symlinkSync(src, dst);
            }
            catch (_d) {
                /* ignore single link failure */
            }
        }
    }
    catch (_e) {
        /* 目录扫描失败仍尽量写 config */
    }
    // 识图目录：保证真实 ~/.hermes/images 存在，且 overlay 能指到它
    // （若首次建 overlay 时还没有 images，之后复制的图 Hermes 会找不到）
    try {
        var imagesSrc = node_path_1.default.join(realHome, "images");
        node_fs_1.default.mkdirSync(imagesSrc, { recursive: true });
        var imagesDst = node_path_1.default.join(overlay, "images");
        var needLink = true;
        try {
            var st = node_fs_1.default.lstatSync(imagesDst);
            if (st.isSymbolicLink() || st.isDirectory())
                needLink = false;
        }
        catch (_f) {
            needLink = true;
        }
        if (needLink) {
            try {
                node_fs_1.default.symlinkSync(imagesSrc, imagesDst);
            }
            catch (_g) {
                /* ignore */
            }
        }
    }
    catch (_h) {
        /* ignore */
    }
    try {
        var raw = node_fs_1.default.readFileSync(realConfig, "utf8");
        var patched = patchHermesReasoningForRun(patchHermesDisplayForChat(raw), mode);
        var target = node_path_1.default.join(overlay, "config.yaml");
        if (!node_fs_1.default.existsSync(target) || node_fs_1.default.readFileSync(target, "utf8") !== patched)
            node_fs_1.default.writeFileSync(target, patched, "utf8");
    }
    catch (_j) {
        return null;
    }
    return overlay;
}
/** 仅改 display 展示项：打开推理过程与流式，其它配置原样保留 */
function patchHermesDisplayForChat(yamlText) {
    var s = String(yamlText || "");
    if (/show_reasoning:\s*false\b/.test(s)) {
        s = s.replace(/show_reasoning:\s*false\b/g, "show_reasoning: true");
    }
    else if (!/^\s*show_reasoning:\s*/m.test(s) && /^display:\s*$/m.test(s)) {
        s = s.replace(/^display:\s*$/m, "display:\n  show_reasoning: true");
    }
    // 顶层 display.streaming（平台嵌套项若已是 true/false 一并打开无害）
    s = s.replace(/(^display:\n(?:[ \t]+.+\n)*?[ \t]+streaming:\s*)false\b/m, "$1true");
    return s;
}
function patchHermesReasoningForRun(yaml, mode) {
    if (!mode)
        return yaml;
    var effort = mode === "light" ? "low" : "high";
    var value = yaml.replace(/^([ \t]*reasoning_effort:[ \t]*).*$/gm, "$1" + effort);
    var agent = value.match(/^agent:[ \t]*\r?$/m);
    if (agent) {
        var start = agent.index + agent[0].length;
        var end = value.slice(start).search(/\n[^\s#]/);
        var section = value.slice(start, end < 0 ? undefined : start + end);
        if (!/^\s+reasoning_effort:/m.test(section))
            value = value.slice(0, start) + "\n  reasoning_effort: " + effort + value.slice(start);
    }
    else if (!/^agent:/m.test(value))
        value += "\nagent:\n  reasoning_effort: " + effort + "\n";
    return value;
}
