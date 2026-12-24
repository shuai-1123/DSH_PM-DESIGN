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
exports.normalizeKnowledgeRootPath = normalizeKnowledgeRootPath;
exports.getStoredKnowledgeRootRaw = getStoredKnowledgeRootRaw;
exports.getKnowledgeRootPath = getKnowledgeRootPath;
exports.isKnowledgeRootAvailable = isKnowledgeRootAvailable;
exports.setKnowledgeRootPath = setKnowledgeRootPath;
exports.clearKnowledgeRootPath = clearKnowledgeRootPath;
exports.getStoredTeamKnowledgeRootRaw = getStoredTeamKnowledgeRootRaw;
exports.setTeamKnowledgeRootPath = setTeamKnowledgeRootPath;
exports.clearTeamKnowledgeRootPath = clearTeamKnowledgeRootPath;
exports.pickKnowledgeFolderNative = pickKnowledgeFolderNative;
exports.stripBriefFiller = stripBriefFiller;
exports.getKnowledgeFolderSearchTerms = getKnowledgeFolderSearchTerms;
exports.stripYamlFrontmatter = stripYamlFrontmatter;
exports.knowledgeContentPreference = knowledgeContentPreference;
exports.isLowValueKnowledgeForRequirements = isLowValueKnowledgeForRequirements;
exports.makeKnowledgeBodyExcerpt = makeKnowledgeBodyExcerpt;
exports.readKnowledgeFolderBody = readKnowledgeFolderBody;
exports.searchKnowledgeFolderRoot = searchKnowledgeFolderRoot;
var node_child_process_1 = require("node:child_process");
var node_fs_1 = require("node:fs");
var node_os_1 = require("node:os");
var node_path_1 = require("node:path");
var node_util_1 = require("node:util");
var db_js_1 = require("./db.js");
var teams_js_1 = require("./teams.js");
var knowledge_js_1 = require("./knowledge.js");
var execFileAsync = (0, node_util_1.promisify)(node_child_process_1.execFile);
function ensureKnowledgeRootsTable() {
    (0, db_js_1.getDb)().exec("\n    CREATE TABLE IF NOT EXISTS knowledge_roots (\n      project_id TEXT NOT NULL DEFAULT '',\n      user_id TEXT NOT NULL,\n      root_path TEXT NOT NULL,\n      updated_at TEXT NOT NULL,\n      team_id TEXT NOT NULL DEFAULT '',\n      PRIMARY KEY (project_id, user_id),\n      FOREIGN KEY (user_id) REFERENCES users(id)\n    );\n  ");
    try {
        var cols = (0, db_js_1.getDb)()
            .prepare("PRAGMA table_info(knowledge_roots)")
            .all();
        if (!cols.some(function (c) { return c.name === "team_id"; })) {
            (0, db_js_1.getDb)().exec("ALTER TABLE knowledge_roots ADD COLUMN team_id TEXT NOT NULL DEFAULT ''");
        }
    }
    catch (_a) {
        /* ignore */
    }
}
function resolveRootTeamId(projectId, userId) {
    var pid = String(projectId || "").trim();
    if (pid) {
        var tid = (0, teams_js_1.getProjectTeamId)(pid);
        if (tid)
            return tid;
    }
    return (0, teams_js_1.getActiveTeamId)(userId);
}
/** 写入 knowledge_roots 时必须用真实 projects.id（旧表可能仍有 project_id 外键） */
function resolveRootProjectId(projectId, userId, teamId) {
    var pid = String(projectId || "").trim();
    if (pid && !pid.startsWith("team:"))
        return pid;
    return (0, knowledge_js_1.ensureTeamKnowledgeAnchor)(teamId, userId);
}
/** ~/Desktop/foo → 绝对路径 */
function normalizeKnowledgeRootPath(input) {
    var p = String(input || "").trim();
    if (!p)
        return "";
    if (p.startsWith("~/")) {
        p = node_path_1.default.join(node_os_1.default.homedir(), p.slice(2));
    }
    else if (p === "~") {
        p = node_os_1.default.homedir();
    }
    return node_path_1.default.resolve(p);
}
function assertFolder(absPath) {
    var resolved = normalizeKnowledgeRootPath(absPath);
    if (!resolved)
        throw new Error("请填写文件夹路径");
    if (!node_fs_1.default.existsSync(resolved)) {
        throw new Error("路径不存在，请检查是否拼写正确");
    }
    if (!node_fs_1.default.statSync(resolved).isDirectory()) {
        throw new Error("不是文件夹");
    }
    return resolved;
}
function getStoredKnowledgeRootRaw(projectId, userId) {
    var _a, _b;
    ensureKnowledgeRootsTable();
    var teamId = resolveRootTeamId(projectId, userId);
    // 优先按团队 + 用户
    var byTeam = (0, db_js_1.getDb)()
        .prepare("SELECT root_path as rootPath FROM knowledge_roots\n       WHERE team_id = ? AND user_id = ?\n       ORDER BY updated_at DESC LIMIT 1")
        .get(teamId, userId);
    if ((_a = byTeam === null || byTeam === void 0 ? void 0 : byTeam.rootPath) === null || _a === void 0 ? void 0 : _a.trim())
        return byTeam.rootPath.trim();
    // 兼容旧：按项目 + 用户
    if (projectId) {
        var row = (0, db_js_1.getDb)()
            .prepare("SELECT root_path as rootPath FROM knowledge_roots\n         WHERE project_id = ? AND user_id = ?")
            .get(projectId, userId);
        return ((_b = row === null || row === void 0 ? void 0 : row.rootPath) === null || _b === void 0 ? void 0 : _b.trim()) || null;
    }
    return null;
}
/** 返回可用路径；不存在或不是文件夹时返回 null */
function getKnowledgeRootPath(projectId, userId) {
    var p = getStoredKnowledgeRootRaw(projectId, userId);
    if (!p)
        return null;
    try {
        return assertFolder(p);
    }
    catch (_a) {
        return null;
    }
}
/** 已保存路径现在是否仍可访问 */
function isKnowledgeRootAvailable(rootPath) {
    var p = String(rootPath || "").trim();
    if (!p)
        return false;
    try {
        assertFolder(p);
        return true;
    }
    catch (_a) {
        return false;
    }
}
function setKnowledgeRootPath(projectId, userId, inputPath) {
    ensureKnowledgeRootsTable();
    var rootPath = assertFolder(inputPath);
    var teamId = resolveRootTeamId(projectId, userId);
    var pid = resolveRootProjectId(projectId, userId, teamId);
    (0, db_js_1.getDb)()
        .prepare("INSERT INTO knowledge_roots (project_id, user_id, root_path, updated_at, team_id)\n       VALUES (?, ?, ?, ?, ?)\n       ON CONFLICT(project_id, user_id) DO UPDATE SET\n         root_path = excluded.root_path,\n         updated_at = excluded.updated_at,\n         team_id = excluded.team_id")
        .run(pid, userId, rootPath, (0, db_js_1.nowIso)(), teamId);
    return { rootPath: rootPath };
}
function clearKnowledgeRootPath(projectId, userId) {
    ensureKnowledgeRootsTable();
    var teamId = resolveRootTeamId(projectId, userId);
    (0, db_js_1.getDb)()
        .prepare("DELETE FROM knowledge_roots WHERE team_id = ? AND user_id = ?")
        .run(teamId, userId);
    if (projectId) {
        (0, db_js_1.getDb)()
            .prepare("DELETE FROM knowledge_roots WHERE project_id = ? AND user_id = ?")
            .run(projectId, userId);
    }
}
/** 团队级：读写当前用户在该团队的本地知识根路径 */
function getStoredTeamKnowledgeRootRaw(teamId, userId) {
    var _a;
    ensureKnowledgeRootsTable();
    var row = (0, db_js_1.getDb)()
        .prepare("SELECT root_path as rootPath FROM knowledge_roots\n       WHERE team_id = ? AND user_id = ?\n       ORDER BY updated_at DESC LIMIT 1")
        .get(teamId, userId);
    return ((_a = row === null || row === void 0 ? void 0 : row.rootPath) === null || _a === void 0 ? void 0 : _a.trim()) || null;
}
function setTeamKnowledgeRootPath(teamId, userId, inputPath) {
    ensureKnowledgeRootsTable();
    var rootPath = assertFolder(inputPath);
    var pid = (0, knowledge_js_1.ensureTeamKnowledgeAnchor)(teamId, userId);
    (0, db_js_1.getDb)()
        .prepare("INSERT INTO knowledge_roots (project_id, user_id, root_path, updated_at, team_id)\n       VALUES (?, ?, ?, ?, ?)\n       ON CONFLICT(project_id, user_id) DO UPDATE SET\n         root_path = excluded.root_path,\n         updated_at = excluded.updated_at,\n         team_id = excluded.team_id")
        .run(pid, userId, rootPath, (0, db_js_1.nowIso)(), teamId);
    return { rootPath: rootPath };
}
function clearTeamKnowledgeRootPath(teamId, userId) {
    ensureKnowledgeRootsTable();
    (0, db_js_1.getDb)()
        .prepare("DELETE FROM knowledge_roots WHERE team_id = ? AND user_id = ?")
        .run(teamId, userId);
}
/** macOS 原生选文件夹；其它系统返回 null（请手填路径） */
function pickKnowledgeFolderNative() {
    return __awaiter(this, void 0, void 0, function () {
        var stdout, picked, _a;
        return __generator(this, function (_b) {
            switch (_b.label) {
                case 0:
                    if (process.platform !== "darwin")
                        return [2 /*return*/, null];
                    _b.label = 1;
                case 1:
                    _b.trys.push([1, 3, , 4]);
                    return [4 /*yield*/, execFileAsync("osascript", [
                            "-e",
                            'POSIX path of (choose folder with prompt "选择知识库文件夹")',
                        ])];
                case 2:
                    stdout = (_b.sent()).stdout;
                    picked = stdout.trim().replace(/\/$/, "");
                    return [2 /*return*/, picked || null];
                case 3:
                    _a = _b.sent();
                    return [2 /*return*/, null];
                case 4: return [2 /*return*/];
            }
        });
    });
}
var SKIP_DIR = /(^|\/)(\.git|target|node_modules)(\/|$)/i;
/** 过泛中文词：单独命中时噪音大，不当作检索词 */
var FOLDER_SEARCH_STOP = new Set([
    "管理",
    "功能",
    "系统",
    "模块",
    "一个",
    "一份",
    "帮我",
    "帮忙",
    "生成",
    "设计",
    "创建",
    "实现",
    "开发",
    "需要",
    "希望",
    "想要",
    "麻烦",
    "进行",
    "相关",
    "数据",
    "信息",
    "业务",
    "规则",
    "文档",
    "说明",
    "页面",
    "流程",
    "需求",
]);
/**
 * 已知业务词（加分用，不是唯一来源）。
 * 真正关键词主要靠下面的「后缀模式 / 去套话」，避免词表外需求抽不到。
 */
var BUSINESS_THEME_KEYS = [
    "发运计划",
    "销售订单",
    "发货通知",
    "头程出运",
    "出运到入库",
    "采购计划",
    "在途跟踪",
    "发运",
    "出运",
    "头程",
    "海运",
    "调拨",
    "出库",
    "入库",
    "库存",
    "物流",
    "承运",
    "装车",
    "在途",
    "签收",
    "看板",
    "计划员",
    "仓管",
    "审核",
    "成本",
    "毛利",
    "分摊",
    "对账",
    "结算",
];
/**
 * 去掉口语套话，露出产品名。
 * 例：帮生成订舱订柜页面 → 订舱订柜；帮我生成一个订单管理 → 订单管理
 */
function stripBriefFiller(text) {
    return String(text || "")
        .replace(/\s+/g, "")
        .replace(/^(我|我们)?(想|要|需要|希望)?(帮我|帮忙|帮|请|麻烦)?(生成|做|写|设计|创建|实现|开发)?(一个|一份|个|下|套)?/, "")
        .replace(/(的)?(功能|模块|系统|需求|页面|流程)?$/g, "")
        .replace(/的$/g, "")
        .trim();
}
/** 主题后缀：从该字往前取 2～6 字，组成「发运计划」「成本管理」 */
var THEME_SUFFIXES = [
    "管理系统",
    "管理",
    "计划",
    "订单",
    "出库",
    "入库",
    "调拨",
    "看板",
    "跟踪",
    "审核",
    "库存",
    "物流",
    "分摊",
    "成本",
    "毛利",
    "对账",
    "结算",
    "配置",
    "规则",
    "流程",
    "列表",
    "详情",
    "通知",
    "单据",
    "核算",
    "比对",
    "同步",
    "审批",
    "授信",
];
/** 前缀像套话则丢掉（避免「我需要做一个发运计划」） */
function looksLikeFillerTheme(term) {
    return /^(我|我们|要|想|需|需要|希望|帮|请|麻烦|生|做|写|设|创|实|开|一个|一份|支持|包含|进行|相关|还有|以及|然后)/.test(term);
}
/**
 * 开放式抽主题：从后缀往前截，不靠整句左贪婪。
 * 「我需要做一个发运计划管理」→ 发运计划 / 发运计划管理 / 计划管理
 */
function extractPatternThemes(text) {
    var src = String(text || "");
    var out = [];
    for (var _i = 0, THEME_SUFFIXES_1 = THEME_SUFFIXES; _i < THEME_SUFFIXES_1.length; _i++) {
        var suf = THEME_SUFFIXES_1[_i];
        var from = 0;
        while (from < src.length) {
            var i = src.indexOf(suf, from);
            if (i < 0)
                break;
            // 「创建计划」「包含审核」——后缀紧前是动词则跳过，避免假主题
            if (i > 0 && /[创做写含支从与和的及把将]/.test(src[i - 1])) {
                from = i + suf.length;
                continue;
            }
            // 中文前缀 2/4/6 字 + 后缀（从近到远，优先短主题）
            for (var _a = 0, _b = [2, 4, 6]; _a < _b.length; _a++) {
                var n = _b[_a];
                var start = i - n;
                if (start < 0)
                    continue;
                var prefix = src.slice(start, i);
                if (!/^[\u4e00-\u9fff]+$/.test(prefix))
                    continue;
                if (looksLikeFillerTheme(prefix))
                    continue;
                var term = prefix + suf;
                if (term.length >= 2 &&
                    term.length <= 12 &&
                    !FOLDER_SEARCH_STOP.has(term) &&
                    !looksLikeFillerTheme(term)) {
                    out.push(term);
                }
            }
            // 后缀本身若是具体业务词也可留（计划太泛则跳过）
            if (suf.length >= 2 && !FOLDER_SEARCH_STOP.has(suf) && suf !== "计划") {
                out.push(suf);
            }
            from = i + suf.length;
        }
    }
    return out;
}
/** 从长描述里抽出检索主题：去套话核心 → 后缀模式 → 词表加分 → 模块名 */
function extractBusinessThemes(text) {
    var raw = String(text || "").trim();
    if (!raw)
        return [];
    var out = [];
    var firstClause = raw.split(/[,，、；;。！？!?\n]/)[0] || raw;
    var core = stripBriefFiller(firstClause);
    // 1) 首句去套话后的核心名（最像产品名）
    if (core.length >= 2 && core.length <= 16 && !looksLikeFillerTheme(core)) {
        out.push(core);
    }
    // 2) 开放后缀模式（在原文 + 核心名上抽，词表外也能中）
    out.push.apply(out, extractPatternThemes(core));
    out.push.apply(out, extractPatternThemes(raw));
    // 3) 已知业务词加分
    for (var _i = 0, BUSINESS_THEME_KEYS_1 = BUSINESS_THEME_KEYS; _i < BUSINESS_THEME_KEYS_1.length; _i++) {
        var key = BUSINESS_THEME_KEYS_1[_i];
        if (raw.includes(key))
            out.push(key);
    }
    // 4) 英文模块名
    for (var _a = 0, _b = raw.match(/\b(?:TMS|OMS|SCM|WMS|ERP|CRM|FMS)\b/gi) || []; _a < _b.length; _a++) {
        var m = _b[_a];
        out.push(m.toUpperCase());
    }
    return __spreadArray([], new Set(out.filter(function (t) { return t.length >= 2 && !FOLDER_SEARCH_STOP.has(t); })), true);
}
/**
 * 从需求描述直接抽检索词（关键词匹配，不是语义模型）。
 * 主路径：对中文原文做 2～4 字滑窗 → 在知识库正文里找包含这些词的文档。
 * 辅路径：业务主题词 / 英文模块名加分排序。不依赖「先正则剥套话再搜」。
 */
function expandFolderSearchTerms(query) {
    var raw = String(query || "").trim();
    // Question filler must not outrank the actual business subject.
    var subject = raw.replace(/(?:的)?(?:核心)?(?:业务)?(?:逻辑|规则|流程)(?:是)?(?:什么|怎样|怎么样)[？?。]*$/, "").trim();
    var q = subject.length >= 2 ? subject : raw;
    if (!q)
        return [];
    var compactZh = (q.match(/[\u4e00-\u9fff]+/g) || []).join("");
    var themes = extractBusinessThemes(q);
    var ordered = [];
    for (var _i = 0, _a = themes.slice(0, 8); _i < _a.length; _i++) {
        var th = _a[_i];
        ordered.push(th);
        if (th.length >= 4 &&
            th.length <= 8 &&
            !/^[A-Z]{2,6}$/.test(th) &&
            !looksLikeFillerTheme(th)) {
            ordered.push(th.slice(0, 2));
            ordered.push(th.slice(0, 4));
        }
    }
    // 直接从用户原句滑窗抽词：帮生成订舱订柜页面 → …订舱、订柜…
    var scan = compactZh.slice(0, 48);
    if (scan.length >= 2) {
        if (scan.length <= 12 && !looksLikeFillerTheme(scan))
            ordered.push(scan);
        for (var n = 2; n <= Math.min(4, scan.length); n++) {
            for (var i = 0; i + n <= scan.length; i++) {
                var g = scan.slice(i, i + n);
                if (FOLDER_SEARCH_STOP.has(g) || looksLikeFillerTheme(g))
                    continue;
                ordered.push(g);
            }
        }
    }
    for (var _b = 0, _c = q.split(/[\s,，、；;。！？!?\-_/|]+/); _b < _c.length; _b++) {
        var t = _c[_b];
        var w = t.trim();
        if (w.length >= 2 &&
            w.length <= 16 &&
            !FOLDER_SEARCH_STOP.has(w) &&
            !looksLikeFillerTheme(w)) {
            ordered.push(w);
        }
    }
    return __spreadArray([], new Set(ordered.filter(function (t) { return t.length >= 2 && !FOLDER_SEARCH_STOP.has(t); })), true).slice(0, 20);
}
/** 导出供排查：某段需求描述会抽出哪些检索词 */
function getKnowledgeFolderSearchTerms(query) {
    return expandFolderSearchTerms(query);
}
/** 去掉 Markdown YAML frontmatter，避免摘要从 title/链路元数据开始 */
function stripYamlFrontmatter(text) {
    var raw = String(text || "");
    if (!raw.startsWith("---"))
        return raw;
    var end = raw.indexOf("\n---", 3);
    if (end < 0)
        return raw;
    return raw.slice(end + 4).replace(/^\s+/, "");
}
/**
 * 按「内容本身」评估对需求分析的参考价值（与用户文件夹目录无关）。
 * 只看标题/正文信号：业务规则、状态、流程加分；纯源码扫描/表结构降权。
 */
function knowledgeContentPreference(opts) {
    var title = String(opts.title || "");
    var body = stripYamlFrontmatter(String(opts.body || "")).slice(0, 4000);
    var name = String(opts.relativePath || "").split("/").pop() || "";
    var head = "".concat(title, "\n").concat(name, "\n").concat(body.slice(0, 800));
    var s = 0;
    // 业务向正文
    if (/业务规则|状态流转|履约|审批|角色|流程|口径|规则索引/.test(head))
        s += 36;
    if (/状态|审核|下单|出库|入库|订单|计划/.test(body))
        s += 10;
    // 可读说明文（中文密度）
    var zh = (body.match(/[\u4e00-\u9fff]/g) || []).length;
    if (zh > 200)
        s += 8;
    if (zh > 800)
        s += 6;
    // 源码扫描 / 纯结构类：对「结合需求做分析」价值低
    if (/源码结构|页面链路|code-scan|扫描范围|source_revision/.test(head))
        s -= 50;
    if (/^[\s\[{"]*(?:name|type|meaning)"/m.test(body) && body.includes('"nullable"'))
        s -= 28; // DDL JSON 字段表
    if (/SKILL\.md|codex-skills|references\/projects\//i.test(name + title))
        s -= 20;
    return s;
}
/** 正文对需求分析参考价值过低（仍按内容判断，不看目录） */
function isLowValueKnowledgeForRequirements(opts) {
    return knowledgeContentPreference(opts) <= -20;
}
/** 从正文抽与检索词相关的较长片段（已去 frontmatter） */
function makeKnowledgeBodyExcerpt(text, query, maxLen) {
    if (maxLen === void 0) { maxLen = 2200; }
    var body = stripYamlFrontmatter(text);
    if (!body.trim())
        return "";
    var terms = expandFolderSearchTerms(query);
    var lower = body.toLowerCase();
    var idx = -1;
    for (var _i = 0, terms_1 = terms; _i < terms_1.length; _i++) {
        var t = terms_1[_i];
        var i = lower.indexOf(t.toLowerCase());
        if (i >= 0 && (idx < 0 || i < idx))
            idx = i;
    }
    // 没命中词时从正文标题后开始，避免再掉进元数据
    if (idx < 0) {
        var h = body.search(/^#\s+/m);
        var start_1 = h >= 0 ? h : 0;
        return body.slice(start_1, start_1 + maxLen).trim();
    }
    var start = Math.max(0, idx - 120);
    return body.slice(start, start + maxLen).trim();
}
/** 读取知识库文件夹中某相对路径的正文摘录（供自动引用写入 pm-kb-cite） */
function readKnowledgeFolderBody(rootPath, relativePath, query, maxLen) {
    if (maxLen === void 0) { maxLen = 2500; }
    var root;
    try {
        root = assertFolder(rootPath);
    }
    catch (_a) {
        return "";
    }
    var rel = String(relativePath || "").replace(/\\/g, "/");
    if (!rel || rel.includes(".."))
        return "";
    var full = node_path_1.default.join(root, rel);
    var resolved = node_path_1.default.resolve(full);
    if (!resolved.startsWith(node_path_1.default.resolve(root) + node_path_1.default.sep) && resolved !== node_path_1.default.resolve(root)) {
        return "";
    }
    try {
        var stat = node_fs_1.default.statSync(resolved);
        if (!stat.isFile() || stat.size > 400000)
            return "";
        var text = node_fs_1.default.readFileSync(resolved, "utf8");
        return makeKnowledgeBodyExcerpt(text, query, maxLen);
    }
    catch (_b) {
        return "";
    }
}
/** 无 Hermes 时：在文件夹内做简单关键词扫描（兜底） */
function searchKnowledgeFolderRoot(rootPath_1, query_1) {
    return __awaiter(this, arguments, void 0, function (rootPath, query, limit, excerptLength, signal) {
        var root, _a, terms, hits, maxHits, walk;
        var _this = this;
        if (limit === void 0) { limit = 6; }
        if (excerptLength === void 0) { excerptLength = 900; }
        return __generator(this, function (_b) {
            switch (_b.label) {
                case 0:
                    if (signal === null || signal === void 0 ? void 0 : signal.aborted)
                        return [2 /*return*/, []];
                    _b.label = 1;
                case 1:
                    _b.trys.push([1, 3, , 4]);
                    root = normalizeKnowledgeRootPath(rootPath);
                    return [4 /*yield*/, node_fs_1.default.promises.stat(root)];
                case 2:
                    if (!(_b.sent()).isDirectory())
                        return [2 /*return*/, []];
                    return [3 /*break*/, 4];
                case 3:
                    _a = _b.sent();
                    return [2 /*return*/, []];
                case 4:
                    terms = expandFolderSearchTerms(query);
                    if (!terms.length)
                        return [2 /*return*/, []];
                    hits = [];
                    maxHits = Math.max(0, Math.min(100, Math.floor(limit) || 0));
                    if (!maxHits)
                        return [2 /*return*/, []];
                    walk = function (dir) { return __awaiter(_this, void 0, void 0, function () {
                        var entries, _a, _i, entries_1, ent, full, rel, text, stat, _b, body, lower, title, titleLower, contribs, ti, t, tl, w, isTheme, rankBoost, c, score, excerpt;
                        return __generator(this, function (_c) {
                            switch (_c.label) {
                                case 0:
                                    if (signal === null || signal === void 0 ? void 0 : signal.aborted)
                                        return [2 /*return*/];
                                    _c.label = 1;
                                case 1:
                                    _c.trys.push([1, 3, , 4]);
                                    return [4 /*yield*/, node_fs_1.default.promises.readdir(dir, { withFileTypes: true })];
                                case 2:
                                    entries = _c.sent();
                                    return [3 /*break*/, 4];
                                case 3:
                                    _a = _c.sent();
                                    return [2 /*return*/];
                                case 4:
                                    _i = 0, entries_1 = entries;
                                    _c.label = 5;
                                case 5:
                                    if (!(_i < entries_1.length)) return [3 /*break*/, 14];
                                    ent = entries_1[_i];
                                    if (signal === null || signal === void 0 ? void 0 : signal.aborted)
                                        return [2 /*return*/];
                                    if (ent.isSymbolicLink())
                                        return [3 /*break*/, 13];
                                    full = node_path_1.default.join(dir, ent.name);
                                    rel = node_path_1.default.relative(root, full).replace(/\\/g, "/");
                                    if (SKIP_DIR.test(rel))
                                        return [3 /*break*/, 13];
                                    if (!ent.isDirectory()) return [3 /*break*/, 7];
                                    return [4 /*yield*/, walk(full)];
                                case 6:
                                    _c.sent();
                                    return [3 /*break*/, 13];
                                case 7:
                                    if (!/\.(md|markdown|txt|sql|json)$/i.test(ent.name))
                                        return [3 /*break*/, 13];
                                    if (ent.name.length > 200)
                                        return [3 /*break*/, 13];
                                    text = "";
                                    _c.label = 8;
                                case 8:
                                    _c.trys.push([8, 11, , 12]);
                                    return [4 /*yield*/, node_fs_1.default.promises.stat(full)];
                                case 9:
                                    stat = _c.sent();
                                    if (stat.size > 400000)
                                        return [3 /*break*/, 13];
                                    return [4 /*yield*/, node_fs_1.default.promises.readFile(full, { encoding: "utf8", signal: signal })];
                                case 10:
                                    text = _c.sent();
                                    return [3 /*break*/, 12];
                                case 11:
                                    _b = _c.sent();
                                    return [3 /*break*/, 13];
                                case 12:
                                    body = stripYamlFrontmatter(text);
                                    lower = body.toLowerCase();
                                    title = ent.name.replace(/\.(md|markdown|txt|sql|json)$/i, "");
                                    titleLower = title.toLowerCase();
                                    contribs = [];
                                    for (ti = 0; ti < terms.length; ti++) {
                                        t = terms[ti];
                                        tl = t.toLowerCase();
                                        w = Math.min(Math.max(t.length, 2), 4);
                                        isTheme = BUSINESS_THEME_KEYS.includes(t) || /^[A-Z]{2,6}$/.test(t);
                                        rankBoost = isTheme ? 1.6 : ti < 4 ? 1.2 : 0.8;
                                        c = 0;
                                        if (titleLower.includes(tl))
                                            c += w * 4 * rankBoost;
                                        if (lower.includes(tl))
                                            c += w * 2 * rankBoost;
                                        if (c > 0)
                                            contribs.push(c);
                                    }
                                    contribs.sort(function (a, b) { return b - a; });
                                    score = contribs.slice(0, 3).reduce(function (s, n) { return s + n; }, 0);
                                    score += knowledgeContentPreference({ title: title, body: body, relativePath: rel });
                                    if (contribs.length < 1 || score < 4)
                                        return [3 /*break*/, 13];
                                    excerpt = makeKnowledgeBodyExcerpt(text, query, Math.min(6000, Math.max(900, excerptLength)));
                                    hits.push({
                                        title: title,
                                        relativePath: rel,
                                        score: score,
                                        excerpt: excerpt,
                                    });
                                    // Keep only the best evidence, rather than retaining excerpts for every match.
                                    hits.sort(function (a, b) { return b.score - a.score; });
                                    if (hits.length > maxHits)
                                        hits.length = maxHits;
                                    _c.label = 13;
                                case 13:
                                    _i++;
                                    return [3 /*break*/, 5];
                                case 14: return [2 /*return*/];
                            }
                        });
                    }); };
                    return [4 /*yield*/, walk(root)];
                case 5:
                    _b.sent();
                    if (signal === null || signal === void 0 ? void 0 : signal.aborted)
                        return [2 /*return*/, []];
                    hits.sort(function (a, b) { return b.score - a.score; });
                    return [2 /*return*/, hits.slice(0, maxHits).map(function (_a) {
                            var title = _a.title, relativePath = _a.relativePath, excerpt = _a.excerpt;
                            return ({
                                title: title,
                                relativePath: relativePath,
                                excerpt: excerpt,
                            });
                        })];
            }
        });
    });
}
