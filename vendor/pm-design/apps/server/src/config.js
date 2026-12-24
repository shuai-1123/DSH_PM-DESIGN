"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BASE_SYSTEM_PROMPT = exports.PUBLIC_SHARE_BASE_URL = exports.SHARE_PUBLISH_SECRET = exports.JWT_SECRET = exports.HOST = exports.PORT = exports.WEB_DIST_DIR = exports.AGENT_SECRETS_PATH = exports.AGENT_SETTINGS_PATH = exports.SKILLS_DIR = exports.PROJECTS_DIR = exports.DB_PATH = exports.DATA_DIR = exports.ROOT = void 0;
exports.isCloudSyncedPath = isCloudSyncedPath;
var sessionSecret_js_1 = require("./sessionSecret.js");
var node_fs_1 = require("node:fs");
var node_path_1 = require("node:path");
var node_url_1 = require("node:url");
var __dirname = node_path_1.default.dirname((0, node_url_1.fileURLToPath)(import.meta.url));
/** apps/server */
var SERVER_ROOT = node_path_1.default.resolve(__dirname, "..");
/** monorepo root（桌面打包可用 PM_DESIGN_ROOT 覆盖） */
exports.ROOT = process.env.PM_DESIGN_ROOT
    ? node_path_1.default.resolve(process.env.PM_DESIGN_ROOT)
    : node_path_1.default.resolve(SERVER_ROOT, "../..");
/** 读取仓库根目录 .env（不覆盖已有环境变量）——须在读取 DATA_DIR 等之前调用 */
function loadRootEnv() {
    try {
        var envPath = node_path_1.default.join(exports.ROOT, ".env");
        if (!node_fs_1.default.existsSync(envPath))
            return;
        for (var _i = 0, _a = node_fs_1.default.readFileSync(envPath, "utf8").split("\n"); _i < _a.length; _i++) {
            var line = _a[_i];
            var text = line.trim();
            if (!text || text.startsWith("#"))
                continue;
            var eq = text.indexOf("=");
            if (eq <= 0)
                continue;
            var key = text.slice(0, eq).trim();
            var value = text.slice(eq + 1).trim();
            if ((value.startsWith('"') && value.endsWith('"')) ||
                (value.startsWith("'") && value.endsWith("'"))) {
                value = value.slice(1, -1);
            }
            if (process.env[key] == null || process.env[key] === "") {
                process.env[key] = value;
            }
        }
    }
    catch (_b) {
        /* ignore */
    }
}
loadRootEnv();
exports.DATA_DIR = process.env.PM_DESIGN_DATA_DIR
    ? node_path_1.default.resolve(process.env.PM_DESIGN_DATA_DIR)
    : node_path_1.default.join(exports.ROOT, "data");
exports.DB_PATH = node_path_1.default.join(exports.DATA_DIR, "pm-design.sqlite");
exports.PROJECTS_DIR = node_path_1.default.join(exports.DATA_DIR, "projects");
exports.SKILLS_DIR = process.env.PM_DESIGN_SKILLS_DIR
    ? node_path_1.default.resolve(process.env.PM_DESIGN_SKILLS_DIR)
    : node_path_1.default.join(exports.ROOT, "skills");
exports.AGENT_SETTINGS_PATH = node_path_1.default.join(exports.DATA_DIR, "agent-settings.json");
/** Agent 密钥单独保存，避免随普通设置接口下发到前端。 */
exports.AGENT_SECRETS_PATH = node_path_1.default.join(exports.DATA_DIR, "agent-secrets.json");
/** 前端静态资源目录（桌面打包用） */
exports.WEB_DIST_DIR = process.env.PM_DESIGN_WEB_DIST
    ? node_path_1.default.resolve(process.env.PM_DESIGN_WEB_DIST)
    : node_path_1.default.resolve(SERVER_ROOT, "../web/dist");
/** 是否落在 iCloud / 云同步目录（SQLite 易损坏） */
function isCloudSyncedPath(p) {
    var n = node_path_1.default.resolve(p).replace(/\\/g, "/").toLowerCase();
    return (n.includes("/mobile documents/") ||
        n.includes("/com~apple~clouddocs/") ||
        n.includes("/icloud") ||
        n.includes("/dropbox/") ||
        n.includes("/google drive/") ||
        n.includes("/onedrive/"));
}
if (isCloudSyncedPath(exports.DATA_DIR)) {
    console.warn("[pm-design] \u8B66\u544A\uFF1A\u6570\u636E\u76EE\u5F55\u5728\u4E91\u540C\u6B65\u8DEF\u5F84\u5185\uFF0CSQLite \u6781\u6613\u635F\u574F\u5BFC\u81F4\u63A5\u53E3 500\uFF1A\n  ".concat(exports.DATA_DIR, "\n  \u8BF7\u5728\u4ED3\u5E93\u6839\u76EE\u5F55 .env \u8BBE\u7F6E PM_DESIGN_DATA_DIR \u5230\u672C\u673A\u8DEF\u5F84\uFF08\u5982 ~/Library/Application Support/PM-Design/data\uFF09"));
}
exports.PORT = Number(process.env.PORT || 7458);
/** 监听地址：云端 Nginx 反代时用 127.0.0.1；需要直连时可设 0.0.0.0 */
exports.HOST = String(process.env.HOST || "127.0.0.1").trim() || "127.0.0.1";
exports.JWT_SECRET = (0, sessionSecret_js_1.loadSessionSecret)(exports.DATA_DIR, process.env.JWT_SECRET);
/**
 * 远程发布分享用的密钥。桌面端/本机在「设置」里填写同一串，
 * POST /api/share/publish 时带上，服务器才会接收快照。
 */
exports.SHARE_PUBLISH_SECRET = String(process.env.SHARE_PUBLISH_SECRET || "").trim();
/**
 * 对外分享链接的根地址（可选）。例如 https://pm.example.com
 * 未设置时，发布接口用请求 Host 推断。
 */
exports.PUBLIC_SHARE_BASE_URL = String(process.env.PUBLIC_SHARE_BASE_URL || "")
    .trim()
    .replace(/\/$/, "");
exports.BASE_SYSTEM_PROMPT = "\u4F60\u662F\u4EA7\u54C1\u6587\u6863\u4E0E\u539F\u578B\u751F\u6210\u5F15\u64CE\u3002\n\u89C4\u5219\uFF1A\n1. \u6700\u7EC8\u53EF\u4EA4\u4ED8\u4EA7\u7269\u5FC5\u987B\u653E\u5728\u5E26 type \u7684\u6807\u7B7E\u4E2D\uFF0C\u4F8B\u5982\uFF1A\n   <artifact type=\"requirements\">\u2026</artifact>\n   <artifact type=\"prd\">\u2026</artifact>\n   <artifact type=\"prototype\">\u2026</artifact>\n2. \u9664 brief \u56DE\u5E94\u5916\uFF0C\u4E0D\u8981\u8F93\u51FA\u591A\u4F59\u89E3\u91CA\u3002\n3. \u8BED\u8A00\u4F7F\u7528\u7B80\u4F53\u4E2D\u6587\u3002\n4. \u4EA7\u7269\u53EA\u63CF\u8FF0\u7528\u6237 Brief \u4E2D\u7684\u4E1A\u52A1\u4EA7\u54C1\uFF1B\u7981\u6B62\u5728 PRD / \u539F\u578B / \u9700\u6C42\u6E05\u5355\u6B63\u6587\u51FA\u73B0\u300CPM Design\u300D\u300Cpm-design\u300D\u7B49\u672C\u5DE5\u5177\u54C1\u724C\u540D\u3002\n";
