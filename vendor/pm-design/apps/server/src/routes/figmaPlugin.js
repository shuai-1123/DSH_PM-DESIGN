"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.figmaPluginRouter = void 0;
var express_1 = require("express");
var node_fs_1 = require("node:fs");
var node_path_1 = require("node:path");
var auth_js_1 = require("../auth.js");
var config_js_1 = require("../config.js");
var zipStore_js_1 = require("../zipStore.js");
exports.figmaPluginRouter = (0, express_1.Router)();
exports.figmaPluginRouter.use(auth_js_1.authMiddleware);
var PLUGIN_DIR = node_path_1.default.join(config_js_1.ROOT, "tools/figma-plugin-pm-design");
var PLUGIN_FILES = [
    "manifest.json",
    "code.js",
    "ui.html",
    "README.md",
    "vendor/html-to-figma-browser.js",
];
exports.figmaPluginRouter.get("/info", function (_req, res) {
    var ok = node_fs_1.default.existsSync(node_path_1.default.join(PLUGIN_DIR, "manifest.json"));
    var name = "PM Design → Figma";
    try {
        var man = JSON.parse(node_fs_1.default.readFileSync(node_path_1.default.join(PLUGIN_DIR, "manifest.json"), "utf8"));
        if (man.name)
            name = man.name;
    }
    catch (_a) {
        /* ignore */
    }
    res.json({
        available: ok,
        name: name,
        files: PLUGIN_FILES,
        importHint: "Figma → Plugins → Development → Import plugin from manifest… → 选解压后的 manifest.json",
    });
});
exports.figmaPluginRouter.get("/download", function (req, res) {
    if (!node_fs_1.default.existsSync(node_path_1.default.join(PLUGIN_DIR, "manifest.json"))) {
        return res.status(404).json({
            error: "插件文件不存在，请确认仓库内 tools/figma-plugin-pm-design 完整",
        });
    }
    try {
        var entries = [];
        for (var _i = 0, PLUGIN_FILES_1 = PLUGIN_FILES; _i < PLUGIN_FILES_1.length; _i++) {
            var rel = PLUGIN_FILES_1[_i];
            var full = node_path_1.default.join(PLUGIN_DIR, rel);
            if (!node_fs_1.default.existsSync(full)) {
                return res.status(404).json({ error: "\u7F3A\u5C11\u63D2\u4EF6\u6587\u4EF6\uFF1A".concat(rel) });
            }
            entries.push({
                name: "figma-plugin-pm-design/".concat(rel),
                data: node_fs_1.default.readFileSync(full),
            });
        }
        var zip = (0, zipStore_js_1.buildZipStore)(entries);
        res.setHeader("Content-Type", "application/zip");
        res.setHeader("Content-Disposition", 'attachment; filename="pm-design-figma-plugin.zip"');
        res.send(zip);
    }
    catch (err) {
        console.error("[figma-plugin] zip failed", err);
        res.status(500).json({ error: "打包下载失败" });
    }
});
