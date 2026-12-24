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
Object.defineProperty(exports, "__esModule", { value: true });
exports.createHelpCenterRouters = createHelpCenterRouters;
var express_1 = require("express");
var nanoid_1 = require("nanoid");
var helpCenter_js_1 = require("../../shared/helpCenter.js");
function createHelpCenterRouters(_a) {
    var _this = this;
    var getDatabase = _a.getDatabase, adminMiddleware = _a.adminMiddleware, _b = _a.backup, backup = _b === void 0 ? function () { return __awaiter(_this, void 0, void 0, function () { return __generator(this, function (_a) {
        return [2 /*return*/];
    }); }); } : _b;
    var nowIso = function () { return new Date().toISOString(); };
    function database() {
        var db = getDatabase();
        db.exec("CREATE TABLE IF NOT EXISTS help_documents(id TEXT PRIMARY KEY,slug TEXT NOT NULL UNIQUE,title TEXT NOT NULL,section TEXT NOT NULL,content TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'draft',sortOrder INTEGER NOT NULL DEFAULT 0,revision INTEGER NOT NULL DEFAULT 1,updatedAt TEXT NOT NULL);CREATE TABLE IF NOT EXISTS help_meta(key TEXT PRIMARY KEY);");
        if (!db.prepare("SELECT key FROM help_meta WHERE key='starter-v1'").get())
            db.transaction(function () {
                if (db.prepare("SELECT key FROM help_meta WHERE key='starter-v1'").get())
                    return;
                var seed = db.prepare("INSERT OR IGNORE INTO help_documents(id,slug,title,section,content,status,sortOrder,updatedAt) VALUES(?,?,?,?,?,'published',?,?)");
                for (var _i = 0, _a = [
                    ['getting-started', '开始使用 PM Design', '快速入门', '# 开始使用 PM Design\n\nPM Design 是为产品经理设计的 AI 产品设计工具。\n\n1. 登录后进入「设计」，创建新的设计。\n2. 填写名称和需求描述，进入工作台。\n3. 使用小P或工作台生成需求分析、原型和 PRD。\n4. 检查生成内容，再保存到对应设计。', 10],
                    ['xiaop', '使用小P', '功能指南', '# 使用小P\n\n在左侧菜单进入「小P」，输入你要解决的问题。\n\n可以选择需求分析、原型设计、PRD 输出等 Skill。回复会逐步显示，生成文档可在右侧成果区查看。\n\n生成内容请先检查，再使用「创建设计」或「保存至」保留到设计中。', 20],
                    ['updates', '客户端更新', '常见问题', '# 客户端更新\n\n发现新版本后，按客户端更新提示下载并安装。请等待更新包校验完成。\n\n若网络中断导致更新失败，可以稍后重试，或到 [官网下载页](https://pmhub.fun/download.html) 选择对应系统与芯片的安装包。\n\n重新安装时请保留原有用户数据目录。', 40],
                ]; _i < _a.length; _i++) {
                    var _b = _a[_i], slug = _b[0], title = _b[1], section = _b[2], content = _b[3], order = _b[4];
                    seed.run((0, nanoid_1.nanoid)(), slug, title, section, content, order, nowIso());
                }
                db.prepare("INSERT INTO help_meta(key) VALUES('starter-v1')").run();
            })();
        // Retire the former starter article once, retaining its content for administrators.
        if (!db.prepare("SELECT key FROM help_meta WHERE key='retire-drawings-v1'").get())
            db.transaction(function () {
                if (db.prepare("SELECT key FROM help_meta WHERE key='retire-drawings-v1'").get())
                    return;
                db.prepare("UPDATE help_documents SET status='draft',revision=revision+1,updatedAt=? WHERE slug='drawings' AND status='published'").run(nowIso());
                db.prepare("INSERT INTO help_meta(key) VALUES('retire-drawings-v1')").run();
            })();
        return db;
    }
    var helpCenterRouter = (0, express_1.Router)();
    helpCenterRouter.use(function (_req, res, next) { res.set('Cache-Control', 'no-store'); next(); });
    helpCenterRouter.get('/', function (_req, res) { return res.json({ documents: database().prepare("SELECT id,slug,title,section,sortOrder,updatedAt FROM help_documents WHERE status='published' ORDER BY sortOrder,title").all() }); });
    helpCenterRouter.get('/:slug', function (req, res) { var document = database().prepare("SELECT * FROM help_documents WHERE slug=? AND status='published'").get(req.params.slug); if (!document)
        return res.status(404).json({ error: '文档不存在或尚未发布' }); res.json({ document: document }); });
    var adminHelpCenterRouter = (0, express_1.Router)();
    adminHelpCenterRouter.use.apply(adminHelpCenterRouter, adminMiddleware);
    adminHelpCenterRouter.use(function (_req, res, next) { res.set('Cache-Control', 'no-store'); next(); });
    adminHelpCenterRouter.get('/', function (_req, res) { return res.json({ documents: database().prepare('SELECT * FROM help_documents ORDER BY sortOrder,title').all() }); });
    adminHelpCenterRouter.post('/', function (req, res) { return __awaiter(_this, void 0, void 0, function () {
        var input, db, id, error_1;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    _a.trys.push([0, 2, , 3]);
                    input = (0, helpCenter_js_1.helpInput)(req.body || {}), db = database();
                    if (db.prepare('SELECT id FROM help_documents WHERE slug=?').get(input.slug))
                        return [2 /*return*/, res.status(409).json({ error: '链接标识已存在' })];
                    id = (0, nanoid_1.nanoid)();
                    db.prepare('INSERT INTO help_documents(id,slug,title,section,content,status,sortOrder,updatedAt) VALUES(?,?,?,?,?,?,?,?)').run(id, input.slug, input.title, input.section, input.content, input.status, input.sortOrder, nowIso());
                    return [4 /*yield*/, backup('help-create')];
                case 1:
                    _a.sent();
                    res.status(201).json({ document: db.prepare('SELECT * FROM help_documents WHERE id=?').get(id) });
                    return [3 /*break*/, 3];
                case 2:
                    error_1 = _a.sent();
                    res.status(400).json({ error: error_1 instanceof Error ? error_1.message : '保存失败' });
                    return [3 /*break*/, 3];
                case 3: return [2 /*return*/];
            }
        });
    }); });
    adminHelpCenterRouter.put('/:id', function (req, res) { return __awaiter(_this, void 0, void 0, function () {
        var input, db, previous, result, error_2;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    _a.trys.push([0, 2, , 3]);
                    input = (0, helpCenter_js_1.helpInput)(req.body || {}), db = database(), previous = db.prepare('SELECT * FROM help_documents WHERE id=?').get(req.params.id);
                    if (!previous)
                        return [2 /*return*/, res.status(404).json({ error: '文档不存在' })];
                    if (previous.slug !== input.slug)
                        return [2 /*return*/, res.status(400).json({ error: '已创建文档的链接标识不能修改' })];
                    if (!Number.isInteger(req.body.revision) || req.body.revision < 1)
                        return [2 /*return*/, res.status(400).json({ error: '请刷新后重新保存' })];
                    result = db.prepare('UPDATE help_documents SET title=?,section=?,content=?,status=?,sortOrder=?,revision=revision+1,updatedAt=? WHERE id=? AND revision=?').run(input.title, input.section, input.content, input.status, input.sortOrder, nowIso(), req.params.id, req.body.revision);
                    if (!result.changes)
                        return [2 /*return*/, res.status(409).json({ error: '文档已被其他管理员修改，请重新打开后编辑' })];
                    return [4 /*yield*/, backup('help-update')];
                case 1:
                    _a.sent();
                    res.json({ document: db.prepare('SELECT * FROM help_documents WHERE id=?').get(req.params.id) });
                    return [3 /*break*/, 3];
                case 2:
                    error_2 = _a.sent();
                    res.status(400).json({ error: error_2 instanceof Error ? error_2.message : '保存失败' });
                    return [3 /*break*/, 3];
                case 3: return [2 /*return*/];
            }
        });
    }); });
    return { helpCenterRouter: helpCenterRouter, adminHelpCenterRouter: adminHelpCenterRouter };
}
