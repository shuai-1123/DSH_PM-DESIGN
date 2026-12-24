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
exports.listExternalSkills = listExternalSkills;
exports.getExternalSkill = getExternalSkill;
exports.createExternalSkill = createExternalSkill;
exports.updateExternalSkill = updateExternalSkill;
exports.deleteExternalSkill = deleteExternalSkill;
exports.importExternalSkillFromGithub = importExternalSkillFromGithub;
exports.importExternalSkillFromZip = importExternalSkillFromZip;
exports.compileExternalSkill = compileExternalSkill;
var skillPackageFiles_js_1 = require("../../shared/skillPackageFiles.js");
var node_crypto_1 = require("node:crypto");
var nanoid_1 = require("nanoid");
var db_js_1 = require("./db.js");
var teams_js_1 = require("./teams.js");
var skillPackage_js_1 = require("./skillPackage.js");
function hashFiles(files) {
    return node_crypto_1.default.createHash("sha256").update(JSON.stringify(Object.entries(files).sort())).digest("hex");
}
function mapRow(row) {
    var files = {};
    try {
        files = JSON.parse(String(row.files_json || "{}"));
    }
    catch (_a) {
        files = {};
    }
    return { id: String(row.id), name: String(row.name), description: String(row.description || ""), sourceType: String(row.source_type || "manual"), sourceUrl: String(row.source_url || ""), sourceRef: String(row.source_ref || ""), entryFile: String(row.entry_file || "SKILL.md"), entryContent: String(row.entry_content || ""), files: files, packageFiles: (0, skillPackageFiles_js_1.storedSkillPackage)(row.package_files_json, String(row.entry_content || "")) || (0, skillPackageFiles_js_1.validateSkillPackageFiles)(Object.fromEntries(Object.entries(__assign(__assign({}, files), { 'SKILL.md': String(row.entry_content || '') })).map(function (_a) {
            var p = _a[0], content = _a[1];
            return [p, { encoding: 'utf8', content: content }];
        }))), contentHash: String(row.content_hash || ""), createdAt: String(row.created_at), updatedAt: String(row.updated_at) };
}
function listExternalSkills(userId) {
    var teamId = (0, teams_js_1.getActiveTeamId)(userId);
    return (0, db_js_1.getDb)().prepare("SELECT * FROM external_skills WHERE team_id = ? ORDER BY updated_at DESC").all(teamId).map(mapRow);
}
function getExternalSkill(userId, id) {
    var row = (0, db_js_1.getDb)().prepare("SELECT * FROM external_skills WHERE id = ? AND team_id = ?").get(id, (0, teams_js_1.getActiveTeamId)(userId));
    return row ? mapRow(row) : null;
}
function createExternalSkill(userId, input) {
    var name = input.name.trim(), entry = input.entryContent.trim();
    if (!name || !entry)
        throw new Error("请填写 Skill 名称和 SKILL.md 内容");
    var packageFiles = (0, skillPackageFiles_js_1.validateSkillPackageFiles)(input.packageFiles || Object.fromEntries(Object.entries(__assign(__assign({}, input.files), { 'SKILL.md': entry })).map(function (_a) {
        var p = _a[0], content = _a[1];
        return [p, { encoding: 'utf8', content: content }];
    })));
    var files = (0, skillPackageFiles_js_1.instructionSkillFiles)(packageFiles);
    var actualEntry = packageFiles['SKILL.md'].content;
    var id = (0, nanoid_1.nanoid)(), t = (0, db_js_1.nowIso)();
    (0, db_js_1.getDb)().prepare("INSERT INTO external_skills (id,team_id,name,description,source_type,source_url,source_ref,entry_file,entry_content,files_json,content_hash,created_by,created_at,updated_at,package_files_json) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)").run(id, (0, teams_js_1.getActiveTeamId)(userId), name, String(input.description || "").trim(), input.sourceType || "manual", input.sourceUrl || "", input.sourceRef || "", "SKILL.md", actualEntry, JSON.stringify(files), hashFiles(packageFiles), userId, t, t, JSON.stringify(packageFiles));
    return getExternalSkill(userId, id);
}
function updateExternalSkill(userId, id, input) {
    var _a, _b, _c, _d, _e;
    var old = getExternalSkill(userId, id);
    if (!old)
        throw new Error("外部 Skill 不存在");
    var entry = (_b = (_a = input.entryContent) === null || _a === void 0 ? void 0 : _a.trim()) !== null && _b !== void 0 ? _b : old.entryContent;
    if (!entry)
        throw new Error("SKILL.md 不能为空");
    var packageFiles = (0, skillPackageFiles_js_1.validateSkillPackageFiles)(input.packageFiles || __assign(__assign({}, old.packageFiles), { 'SKILL.md': { encoding: 'utf8', content: entry } }));
    var files = (0, skillPackageFiles_js_1.instructionSkillFiles)(packageFiles);
    (0, db_js_1.getDb)().prepare("UPDATE external_skills SET name=?,description=?,entry_content=?,files_json=?,package_files_json=?,content_hash=?,source_type='manual',updated_at=? WHERE id=? AND team_id=?").run(((_c = input.name) === null || _c === void 0 ? void 0 : _c.trim()) || old.name, (_e = (_d = input.description) === null || _d === void 0 ? void 0 : _d.trim()) !== null && _e !== void 0 ? _e : old.description, packageFiles['SKILL.md'].content, JSON.stringify(files), JSON.stringify(packageFiles), hashFiles(packageFiles), (0, db_js_1.nowIso)(), id, (0, teams_js_1.getActiveTeamId)(userId));
    return getExternalSkill(userId, id);
}
function deleteExternalSkill(userId, id) {
    var used = (0, db_js_1.getDb)().prepare("SELECT 1 FROM advice_documents WHERE external_skill_id=? LIMIT 1").get(id);
    if (used)
        throw new Error("该 Skill 已生成建议文档，暂不能删除");
    (0, db_js_1.getDb)().prepare("DELETE FROM external_skills WHERE id=? AND team_id=?").run(id, (0, teams_js_1.getActiveTeamId)(userId));
}
function importExternalSkillFromGithub(userId, input) {
    return __awaiter(this, void 0, void 0, function () { var _a, _b; return __generator(this, function (_c) {
        switch (_c.label) {
            case 0:
                _a = createExternalSkill;
                _b = [userId];
                return [4 /*yield*/, (0, skillPackage_js_1.readSkillFromGithub)(input)];
            case 1: return [2 /*return*/, _a.apply(void 0, _b.concat([_c.sent()]))];
        }
    }); });
}
function importExternalSkillFromZip(userId_1, archive_1) {
    return __awaiter(this, arguments, void 0, function (userId, archive, fileName) {
        var _a, _b;
        if (fileName === void 0) { fileName = "skill.zip"; }
        return __generator(this, function (_c) {
            switch (_c.label) {
                case 0:
                    _a = createExternalSkill;
                    _b = [userId];
                    return [4 /*yield*/, (0, skillPackage_js_1.readSkillFromZip)(archive, fileName)];
                case 1: return [2 /*return*/, _a.apply(void 0, _b.concat([_c.sent()]))];
            }
        });
    });
}
/** 只组装与当前建议任务相关的资源，避免把整个 Skill 包塞入上下文。 */
function compileExternalSkill(skill, sourceType, instruction) {
    if (instruction === void 0) { instruction = ""; }
    var wanted = new Set([skill.entryFile]);
    var all = Object.keys(skill.files);
    var text = "".concat(sourceType, " ").concat(instruction).toLowerCase();
    var add = function (needle) { return all.filter(function (p) { return p.toLowerCase().includes(needle); }).forEach(function (p) { return wanted.add(p); }); };
    add("output-template");
    add("review-loop");
    if (/需求|prd|prototype|原型|review|评审|工程|接口|系统/.test(text))
        add("engineering");
    if (/adr/.test(text)) {
        add("adr-docs");
        add("adr-template");
    }
    if (/context|上下文/.test(text)) {
        add("context-docs");
        add("context-template");
    }
    var parts = __spreadArray([], wanted, true).filter(function (p) { return skill.files[p]; }).map(function (p) { return "\n--- Skill \u8D44\u6E90\uFF1A".concat(p, " ---\n").concat(skill.files[p]); });
    return parts.join("\n").slice(0, 48000);
}
