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
exports.registerStorageSkills = registerStorageSkills;
var officialSkillUpdates_js_1 = require("../officialSkillUpdates.js");
var legacySkillFileView_js_1 = require("../../../shared/legacySkillFileView.js");
var officialSkillPackages_js_1 = require("../officialSkillPackages.js");
var skillPackageFiles_js_1 = require("../../../shared/skillPackageFiles.js");
var prototypePromptPolicy_js_1 = require("../prototypePromptPolicy.js");
var unifiedPrototypeSkill_js_1 = require("../../../shared/unifiedPrototypeSkill.js");
var prototypeStyles_js_1 = require("../../../web/src/prototypeStyles.js");
var styleTokenSchema_js_1 = require("../styleTokenSchema.js");
var workflowSkillImport_js_1 = require("../workflowSkillImport.js");
var express_1 = require("express");
var node_crypto_1 = require("node:crypto");
var officialSkills_generated_js_1 = require("./officialSkills.generated.js");
var skillPackage_js_1 = require("../skillPackage.js");
function registerStorageSkills(app, db, identity, projectRole) {
    db.exec("CREATE TABLE IF NOT EXISTS skill_templates(id TEXT PRIMARY KEY,kind TEXT NOT NULL,name TEXT NOT NULL,description TEXT NOT NULL,content TEXT NOT NULL,is_default INTEGER NOT NULL,created_by TEXT,created_at TEXT NOT NULL,updated_at TEXT NOT NULL,revision INTEGER NOT NULL DEFAULT 1);\n CREATE UNIQUE INDEX IF NOT EXISTS skill_one_default ON skill_templates(kind) WHERE is_default=1;\n CREATE TABLE IF NOT EXISTS external_skills(id TEXT PRIMARY KEY,payload TEXT NOT NULL,revision INTEGER NOT NULL DEFAULT 1);");
    if (!db.prepare('PRAGMA table_info(skill_templates)').all().some(function (c) { return c.name === 'package_files_json'; }))
        db.exec("ALTER TABLE skill_templates ADD COLUMN package_files_json TEXT NOT NULL DEFAULT '{}'");
    (0, officialSkillUpdates_js_1.ensureOfficialSkillSchema)(db);
    var kinds = ['requirements', 'prd', 'prototype', 'prd_review'];
    var now = function () { return new Date().toISOString(); }, id = function () { return (0, node_crypto_1.randomUUID)().replaceAll('-', ''); };
    var fail = function (status, message) { throw Object.assign(new Error(message), { status: status }); };
    var validateSkillPackageFiles = function (input) { try {
        return (0, skillPackageFiles_js_1.validateSkillPackageFiles)(input);
    }
    catch (e) {
        return fail(400, e instanceof Error ? e.message : '文件包无效');
    } };
    var compileSkillPackage = function (input) { try {
        return (0, skillPackageFiles_js_1.compileSkillPackage)(input);
    }
    catch (e) {
        return fail(400, e instanceof Error ? e.message : 'Skill 正文无效');
    } };
    var transaction = function (fn) { db.exec('BEGIN IMMEDIATE'); try {
        var value = fn();
        db.exec('COMMIT');
        return value;
    }
    catch (e) {
        db.exec('ROLLBACK');
        throw e;
    } };
    // Per-kind markers prevent restarts/upgrades from replacing team edits or resurrecting deleted content.
    transaction(function () {
        for (var _i = 0, officialSkills_1 = officialSkills_generated_js_1.officialSkills; _i < officialSkills_1.length; _i++) {
            var seed = officialSkills_1[_i];
            var marker = 'official-skill-seeded:' + seed.kind;
            if (db.prepare('SELECT 1 FROM storage_meta WHERE key=?').get(marker))
                continue;
            if (!db.prepare('SELECT 1 FROM skill_templates WHERE kind=?').get(seed.kind)) {
                var time = now();
                db.prepare('INSERT INTO skill_templates(id,kind,name,description,content,is_default,created_by,created_at,updated_at,revision,package_files_json) VALUES(?,?,?,?,?,?,?,?,?,1,?)').run('official-' + seed.kind, seed.kind, seed.name, '官方初始版本，可按团队需要维护', seed.content, 1, null, time, time, JSON.stringify(seed.packageFiles));
                (0, officialSkillUpdates_js_1.markOfficialSkill)(db, 'official-' + seed.kind, 'official');
            }
            db.prepare('INSERT INTO storage_meta(key,value) VALUES(?,?)').run(marker, '1');
        }
    });
    var one = function (key) { return db.prepare('SELECT * FROM skill_templates WHERE id=?').get(key); };
    var map = function (v) { return (__assign(__assign({ officialUpdate: (0, officialSkillUpdates_js_1.officialSkillUpdateInfo)(v), id: v.id, projectId: null, kind: v.kind, name: v.name, description: v.description, content: v.content }, (0, legacySkillFileView_js_1.editableSavedSkillPackage)(v.kind, v.package_files_json, v.content)), { isBuiltin: 0, isDefault: v.is_default, createdBy: v.created_by, createdAt: v.created_at, updatedAt: v.updated_at, revision: v.revision })); };
    var kind = function (v) { if (typeof v !== 'string' || !kinds.includes(v))
        fail(400, 'kind 无效'); return v; };
    var text = function (v, max) { if (typeof v !== 'string' || v.length > max)
        fail(400, 'Skill 字段格式或长度无效'); return v.trim(); };
    var revision = function (input, current) { if (!Number.isSafeInteger(input.revision) || input.revision !== current)
        fail(409, 'Skill 已更新，请刷新后重试'); };
    var router = express_1.default.Router({ mergeParams: true });
    router.use(function (req, _res, next) {
        var _a;
        var baseRule = ((_a = db.prepare("SELECT content FROM skill_templates WHERE kind='prototype' ORDER BY is_default DESC,updated_at DESC LIMIT 1").get()) === null || _a === void 0 ? void 0 : _a.content) || officialSkills_generated_js_1.officialSkills.find(function (s) { return s.kind === 'prototype'; }).content;
        var custom = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='style_templates'").get() ? db.prepare('SELECT * FROM style_templates').all() : [];
        var styles = __spreadArray(__spreadArray([], prototypeStyles_js_1.PROTOTYPE_STYLES.map(function (s) { return ({ key: s.id, name: s.name, description: s.summary, prompt: s.prompt }); }), true), custom.map(function (s) { var tokens = {}; try {
            tokens = JSON.parse(s.tokens_json || '{}');
        }
        catch (_a) { } return { key: 'user:' + s.id, name: s.name, description: s.summary, prompt: (0, styleTokenSchema_js_1.tokensToPrompt)(s.name, (0, styleTokenSchema_js_1.normalizeStyleTokens)(tokens), s.extra_code || '') }; }), true);
        transaction(function () {
            for (var _i = 0, styles_1 = styles; _i < styles_1.length; _i++) {
                var style = styles_1[_i];
                var marker = 'unified-prototype-style:' + style.key;
                if (db.prepare('SELECT 1 FROM storage_meta WHERE key=?').get(marker))
                    continue;
                var key = 'unified-style-' + (0, node_crypto_1.createHash)('sha256').update(style.key).digest('hex').slice(0, 24), time = now();
                var legacy = (0, unifiedPrototypeSkill_js_1.completePrototypeSkill)(style.name, (0, prototypePromptPolicy_js_1.prototypeSkillContent)(baseRule), style.prompt);
                var files = (0, officialSkillPackages_js_1.officialSkillPackageForContent)('prototype', legacy);
                db.prepare('INSERT OR IGNORE INTO skill_templates(id,kind,name,description,content,is_default,created_by,created_at,updated_at,revision,package_files_json) VALUES(?,?,?,?,?,?,?,?,?,1,?)').run(key, 'prototype', style.name, style.description || '由旧样式整合的完整原型 Skill', files ? compileSkillPackage(files) : legacy, 0, identity(req).user.id, time, time, JSON.stringify(files || {}));
                db.prepare('INSERT INTO storage_meta(key,value) VALUES(?,?)').run(marker, key);
            }
            if (!db.prepare('SELECT 1 FROM storage_meta WHERE key=?').get('unified-prototype-default-v1')) {
                var official = officialSkills_generated_js_1.officialSkills.find(function (s) { return s.kind === 'prototype'; }).content;
                var admin = 'unified-style-' + (0, node_crypto_1.createHash)('sha256').update('oms_admin').digest('hex').slice(0, 24);
                // Adding compatibility variants never changes the chosen default.
                db.prepare('INSERT INTO storage_meta(key,value) VALUES(?,?)').run('unified-prototype-default-v1', '1');
            }
        });
        transaction(function () { for (var _i = 0, _a = db.prepare("SELECT * FROM skill_templates").all(); _i < _a.length; _i++) {
            var row = _a[_i];
            (0, officialSkillUpdates_js_1.migrateOfficialSkillRow)(db, row, true);
        } });
        next();
    });
    router.get('/official', function (req, res) { res.set('Cache-Control', 'no-store'); res.json({ skill: (0, officialSkillUpdates_js_1.latestOfficialSkill)(kind(req.query.kind)) }); });
    router.post('/official/:kind/copy', function (req, res) { var _a; if (identity(req).role !== 'owner')
        fail(403, '仅团长可另存官方 Skill'); var seed = (0, officialSkillUpdates_js_1.latestOfficialSkill)(kind(req.params.kind)); if (((_a = req.body) === null || _a === void 0 ? void 0 : _a.version) !== seed.version)
        fail(409, '官方 Skill 已更新，请重新打开对比'); var time = now(), key = id(); transaction(function () { db.prepare('INSERT INTO skill_templates(id,kind,name,description,content,is_default,created_by,created_at,updated_at,revision,package_files_json) VALUES(?,?,?,?,?,0,?,?,?,1,?)').run(key, seed.kind, seed.name + '（官方新版）', '由用户另存的官方版本', seed.content, identity(req).user.id, time, time, JSON.stringify(seed.packageFiles)); (0, officialSkillUpdates_js_1.markOfficialSkill)(db, key, 'official'); }); res.status(201).json({ template: map(one(key)) }); });
    router.post('/:templateId/official-rollback', function (req, res) { if (identity(req).role !== 'owner')
        fail(403, '仅团长可恢复官方 Skill'); var row = one(req.params.templateId); if (!row)
        fail(404, 'Skill 不存在'); transaction(function () { var _a; return (0, officialSkillUpdates_js_1.rollbackOfficialSkill)(db, row, String(((_a = req.body) === null || _a === void 0 ? void 0 : _a.digest) || ''), true); }); res.json({ template: map(one(row.id)) }); });
    router.get('/selection', function (req, res) { var _a; var list = db.prepare('SELECT * FROM skill_templates WHERE kind=? ORDER BY is_default DESC,updated_at DESC').all(kind(req.query.kind)); res.json({ templateId: ((_a = list[0]) === null || _a === void 0 ? void 0 : _a.id) || '' }); });
    router.get('/options', function (req, res) { var list = db.prepare('SELECT * FROM skill_templates WHERE kind=? ORDER BY is_default DESC,updated_at DESC').all(kind(req.query.kind)); res.json({ templates: list.map(function (v) { var _a = map(v), content = _a.content, packageFiles = _a.packageFiles, packageFilesDerived = _a.packageFilesDerived, rest = __rest(_a, ["content", "packageFiles", "packageFilesDerived"]); return rest; }) }); });
    var ext = function (key) { var row = db.prepare('SELECT * FROM external_skills WHERE id=?').get(key); return row ? __assign(__assign({}, JSON.parse(row.payload)), { revision: row.revision }) : null; };
    function externalInput(input, old) {
        var _a, _b, _c, _d, _e, _f;
        var name = text((_b = (_a = input.name) !== null && _a !== void 0 ? _a : old === null || old === void 0 ? void 0 : old.name) !== null && _b !== void 0 ? _b : '', 200);
        var packageFiles = validateSkillPackageFiles(input.packageFiles || __assign(__assign({}, ((old === null || old === void 0 ? void 0 : old.packageFiles) || Object.fromEntries(Object.entries((old === null || old === void 0 ? void 0 : old.files) || input.files || {}).map(function (_a) {
            var p = _a[0], content = _a[1];
            return [p, { encoding: 'utf8', content: content }];
        })))), { 'SKILL.md': { encoding: 'utf8', content: (_d = (_c = input.entryContent) !== null && _c !== void 0 ? _c : old === null || old === void 0 ? void 0 : old.entryContent) !== null && _d !== void 0 ? _d : '' } }));
        var entryContent = packageFiles['SKILL.md'].content;
        if (!name)
            fail(400, '请填写 Skill 名称');
        var files = (0, skillPackageFiles_js_1.instructionSkillFiles)(packageFiles);
        return { name: name, description: text((_f = (_e = input.description) !== null && _e !== void 0 ? _e : old === null || old === void 0 ? void 0 : old.description) !== null && _f !== void 0 ? _f : '', 20000), entryContent: entryContent, files: files, packageFiles: packageFiles, entryFile: 'SKILL.md', sourceType: input.sourceType || (old === null || old === void 0 ? void 0 : old.sourceType) || 'manual', sourceUrl: input.sourceUrl || (old === null || old === void 0 ? void 0 : old.sourceUrl) || '', sourceRef: input.sourceRef || (old === null || old === void 0 ? void 0 : old.sourceRef) || '', contentHash: (0, node_crypto_1.createHash)('sha256').update(JSON.stringify(Object.entries(packageFiles).sort())).digest('hex') };
    }
    function createExternal(input) { var value = __assign(__assign({}, externalInput(input)), { id: id(), createdAt: now(), updatedAt: now() }); db.prepare('INSERT INTO external_skills VALUES(?,?,1)').run(value.id, JSON.stringify(value)); return ext(value.id); }
    router.get('/external', function (_req, res) { return res.json({ skills: db.prepare('SELECT id FROM external_skills ORDER BY id').all().map(function (v) { return ext(v.id); }) }); });
    router.post('/external', function (req, res) { return res.status(201).json({ skill: createExternal(req.body) }); });
    var imports = new Set();
    function importing(fn) {
        var _this = this;
        return function (req, res, next) { return __awaiter(_this, void 0, void 0, function () {
            var user, _a, _b, _c, e_1;
            var _d;
            return __generator(this, function (_e) {
                switch (_e.label) {
                    case 0:
                        user = identity(req).user.id;
                        if (imports.has(user) || imports.size >= 4)
                            return [2 /*return*/, next(Object.assign(new Error('正在导入 Skill，请稍后重试'), { status: 429 }))];
                        imports.add(user);
                        _e.label = 1;
                    case 1:
                        _e.trys.push([1, 3, 4, 5]);
                        _b = (_a = res.status(201)).json;
                        _d = {};
                        _c = createExternal;
                        return [4 /*yield*/, fn(req)];
                    case 2:
                        _b.apply(_a, [(_d.skill = _c.apply(void 0, [_e.sent()]), _d)]);
                        return [3 /*break*/, 5];
                    case 3:
                        e_1 = _e.sent();
                        next(Object.assign(e_1 instanceof Error ? e_1 : new Error('导入失败'), { status: 400 }));
                        return [3 /*break*/, 5];
                    case 4:
                        imports.delete(user);
                        return [7 /*endfinally*/];
                    case 5: return [2 /*return*/];
                }
            });
        }); };
    }
    router.post('/external/import', importing(function (req) { var _a; return (0, skillPackage_js_1.readSkillFromGithub)(text((_a = req.body) === null || _a === void 0 ? void 0 : _a.repository, 2000)); }));
    router.post('/external/import-zip', express_1.default.raw({ type: 'application/zip', limit: '12mb' }), importing(function (req) { return (0, skillPackage_js_1.readSkillFromZip)(Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0), decodeURIComponent(String(req.header('x-skill-file-name') || 'skill.zip'))); }));
    router.get('/external/:skillId', function (req, res) { var value = ext(req.params.skillId); if (!value)
        fail(404, '外部 Skill 不存在'); res.json({ skill: value }); });
    router.put('/external/:skillId', function (req, res) { var old = ext(req.params.skillId); if (!old)
        fail(404, '外部 Skill 不存在'); revision(req.body, old.revision); var value = __assign(__assign(__assign({}, old), externalInput(req.body, old)), { updatedAt: now() }); delete value.revision; db.prepare('UPDATE external_skills SET payload=?,revision=revision+1 WHERE id=?').run(JSON.stringify(value), old.id); res.json({ skill: ext(old.id) }); });
    router.delete('/external/:skillId', function (req, res) { if (!db.prepare('DELETE FROM external_skills WHERE id=?').run(req.params.skillId).changes)
        fail(404, '外部 Skill 不存在'); res.json({ ok: true }); });
    router.get('/', function (req, res) {
        var _a;
        var filter = req.query.kind ? ' WHERE kind=?' : '', args = req.query.kind ? [kind(req.query.kind)] : [];
        res.json({ templates: (_a = db.prepare('SELECT * FROM skill_templates' + filter + ' ORDER BY kind,is_default DESC,updated_at DESC')).all.apply(_a, args).map(map) });
    });
    function saveImported(req, input) { var key = id(), time = now(); db.prepare('INSERT INTO skill_templates(id,kind,name,description,content,is_default,created_by,created_at,updated_at,revision,package_files_json) VALUES(?,?,?,?,?,?,?,?,?,1,?)').run(key, input.kind, input.name, input.description, input.content, 0, identity(req).user.id, time, time, JSON.stringify(input.packageFiles)); (0, officialSkillUpdates_js_1.markOfficialSkill)(db, key, 'imported'); return map(one(key)); }
    var workflowImports = new Set();
    function importWorkflow(zip) {
        var _this = this;
        return function (req, res, next) { return __awaiter(_this, void 0, void 0, function () { var user, input, e_2; var _a; return __generator(this, function (_b) {
            switch (_b.label) {
                case 0:
                    user = identity(req).user.id;
                    if (workflowImports.has(user) || workflowImports.size >= 4)
                        return [2 /*return*/, next(Object.assign(new Error('正在导入 Skill，请稍后重试'), { status: 429 }))];
                    workflowImports.add(user);
                    _b.label = 1;
                case 1:
                    _b.trys.push([1, 3, 4, 5]);
                    return [4 /*yield*/, (0, workflowSkillImport_js_1.readWorkflowSkillImport)(zip ? req.query.kind : (_a = req.body) === null || _a === void 0 ? void 0 : _a.kind, zip ? { fileName: decodeURIComponent(String(req.header('x-skill-file-name') || 'skill.zip')) } : req.body || {}, zip ? (Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0)) : undefined)];
                case 2:
                    input = _b.sent();
                    res.status(201).json({ template: saveImported(req, input) });
                    return [3 /*break*/, 5];
                case 3:
                    e_2 = _b.sent();
                    next(Object.assign(e_2 instanceof Error ? e_2 : new Error('导入失败'), { status: 400 }));
                    return [3 /*break*/, 5];
                case 4:
                    workflowImports.delete(user);
                    return [7 /*endfinally*/];
                case 5: return [2 /*return*/];
            }
        }); }); };
    }
    router.post('/import', importWorkflow(false));
    router.post('/import-zip', express_1.default.raw({ type: 'application/zip', limit: '12mb' }), importWorkflow(true));
    router.get('/execution', function (req, res) { var row = one(String(req.query.templateId || '')); if (!row || row.kind !== req.query.kind)
        fail(404, '所选 Skill 不存在或用途不匹配，请重新选择'); var value = map(row); res.set('Cache-Control', 'no-store'); res.json({ skill: { id: value.id, name: value.name, kind: value.kind, content: value.content, packageFiles: value.packageFiles } }); });
    router.get('/:templateId', function (req, res) { var row = one(req.params.templateId); if (!row)
        fail(404, '模版不存在'); res.json({ template: map(row) }); });
    router.post('/', function (_req, res) { return res.status(403).json({ error: '四类系统 Skill 不允许新增，请在外部扩展 Skill 中新增或导入' }); });
    router.put('/:templateId', function (req, res) {
        var _a, _b, _c;
        var row = one(req.params.templateId);
        if (!row)
            fail(404, '模版不存在');
        revision(req.body, row.revision);
        var contentInput = req.body.content === undefined ? undefined : text(req.body.content, 2 * 1024 * 1024);
        var currentPackage = (0, legacySkillFileView_js_1.editableSavedSkillPackage)(row.kind, row.package_files_json, row.content);
        var packageFiles = req.body.packageFiles ? validateSkillPackageFiles(req.body.packageFiles) : currentPackage.packageFilesDerived ? undefined : currentPackage.packageFiles;
        if (!req.body.packageFiles && packageFiles && contentInput !== undefined)
            packageFiles = validateSkillPackageFiles(__assign(__assign({}, packageFiles), ((0, skillPackageFiles_js_1.recoverLegacySkillPackage)(contentInput) || { 'SKILL.md': { encoding: 'utf8', content: contentInput } })));
        var name = text((_a = req.body.name) !== null && _a !== void 0 ? _a : row.name, 200), description = text((_b = req.body.description) !== null && _b !== void 0 ? _b : row.description, 20000), content = text(packageFiles ? compileSkillPackage(packageFiles) : ((_c = req.body.content) !== null && _c !== void 0 ? _c : row.content), 2 * 1024 * 1024);
        if (!name || !content)
            fail(400, 'Skill 名称和内容不能为空');
        if (req.body.kind !== undefined && req.body.kind !== row.kind)
            fail(400, '不能修改系统 Skill 类型');
        transaction(function () { if (req.body.setDefault === false && row.is_default)
            fail(400, '请将其他同类 Skill 设为默认'); if (req.body.setDefault === true)
            db.prepare('UPDATE skill_templates SET is_default=0 WHERE kind=? AND id<>?').run(row.kind, row.id); db.prepare('UPDATE skill_templates SET name=?,description=?,content=?,package_files_json=?,updated_at=?,revision=revision+1,is_default=? WHERE id=?').run(name, description, content, JSON.stringify(packageFiles || {}), now(), req.body.setDefault === true ? 1 : row.is_default, row.id); });
        res.json({ template: map(one(row.id)) });
    });
    router.delete('/:templateId', function (_req, res) { return res.status(403).json({ error: '系统 Skill 不允许删除' }); });
    app.use('/api/skill-templates', router);
    app.use('/api/projects/:projectId/skill-templates', function (req, _res, next) { projectRole(req, req.params.projectId); next(); }, router);
}
