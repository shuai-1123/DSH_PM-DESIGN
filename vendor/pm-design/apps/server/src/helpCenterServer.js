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
var express_1 = require("express");
var cors_1 = require("cors");
var better_sqlite3_1 = require("better-sqlite3");
var node_fs_1 = require("node:fs");
var node_path_1 = require("node:path");
var helpCenterRoutes_js_1 = require("./helpCenterRoutes.js");
var helpCenterAuth_js_1 = require("./helpCenterAuth.js");
var directory = process.env.PM_HELP_DATA_DIR || '/var/lib/pm-design-help';
node_fs_1.default.mkdirSync(directory, { recursive: true });
var db = new better_sqlite3_1.default(node_path_1.default.join(directory, 'help.sqlite'));
db.pragma('journal_mode = WAL');
db.pragma('busy_timeout = 5000');
var app = (0, express_1.default)();
app.disable('x-powered-by');
var allowedOrigins = new Set(['https://work.pmhub.fun', 'https://help.pmhub.fun', 'https://pmhub.fun', 'http://127.0.0.1:5173', 'http://localhost:5173', 'http://127.0.0.1:7458', 'http://localhost:7458']);
app.use((0, cors_1.default)({ origin: function (origin, callback) { return callback(null, Boolean(origin && allowedOrigins.has(origin))); }, methods: ['GET', 'POST', 'PUT', 'OPTIONS'], allowedHeaders: ['Authorization', 'Content-Type'], maxAge: 600 }));
app.use(express_1.default.json({ limit: '1mb' }));
var backup = function () { return __awaiter(void 0, void 0, void 0, function () { var folder, destination, temporary, files, _i, _a, file; return __generator(this, function (_b) {
    switch (_b.label) {
        case 0:
            folder = node_path_1.default.join(directory, 'backups');
            node_fs_1.default.mkdirSync(folder, { recursive: true });
            destination = node_path_1.default.join(folder, 'help-' + new Date().toISOString().slice(0, 10) + '.sqlite');
            temporary = destination + '.tmp-' + Date.now() + '-' + Math.random().toString(16).slice(2);
            return [4 /*yield*/, db.backup(temporary)];
        case 1:
            _b.sent();
            node_fs_1.default.renameSync(temporary, destination);
            files = node_fs_1.default.readdirSync(folder).filter(function (f) { return /^help-\d{4}-\d{2}-\d{2}\.sqlite$/.test(f); }).sort().reverse();
            for (_i = 0, _a = files.slice(7); _i < _a.length; _i++) {
                file = _a[_i];
                node_fs_1.default.unlinkSync(node_path_1.default.join(folder, file));
            }
            return [2 /*return*/];
    }
}); }); };
var routers = (0, helpCenterRoutes_js_1.createHelpCenterRouters)({ getDatabase: function () { return db; }, adminMiddleware: [(0, helpCenterAuth_js_1.helpAdminAuth)(process.env.PM_HELP_AUTH_BASE || 'https://work.pmhub.fun')], backup: function () { return __awaiter(void 0, void 0, void 0, function () { var error_1; return __generator(this, function (_a) {
        switch (_a.label) {
            case 0:
                _a.trys.push([0, 2, , 3]);
                return [4 /*yield*/, backup()];
            case 1:
                _a.sent();
                return [3 /*break*/, 3];
            case 2:
                error_1 = _a.sent();
                console.error('[help] backup failed', error_1);
                return [3 /*break*/, 3];
            case 3: return [2 /*return*/];
        }
    }); }); } });
app.get('/api/help/health', function (_req, res) { return res.json({ ok: true, service: 'pm-design-help' }); });
app.use('/api/help', routers.helpCenterRouter);
app.use('/api/admin/help', routers.adminHelpCenterRouter);
var web = node_path_1.default.resolve(process.env.PM_HELP_WEB_DIST || 'web');
app.use('/help-assets', express_1.default.static(web, { immutable: true, maxAge: '1y' }));
app.get(['/', '/help', '/help/*'], function (_req, res) { res.set('Cache-Control', 'no-cache'); res.sendFile(node_path_1.default.join(web, 'help.html')); });
app.use(function (_req, res) { return res.status(404).json({ error: 'Not found' }); });
var server = app.listen(Number(process.env.PM_HELP_PORT || 7471), '127.0.0.1', function () { return console.log('[help] listening on 127.0.0.1:' + String(process.env.PM_HELP_PORT || 7471)); });
for (var _i = 0, _a = ['SIGTERM', 'SIGINT']; _i < _a.length; _i++) {
    var signal = _a[_i];
    process.on(signal, function () { return server.close(function () { db.close(); process.exit(0); }); });
}
