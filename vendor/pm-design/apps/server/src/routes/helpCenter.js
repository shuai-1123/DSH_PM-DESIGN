"use strict";
var _a;
Object.defineProperty(exports, "__esModule", { value: true });
exports.adminHelpCenterRouter = exports.helpCenterRouter = void 0;
var helpCenterRoutes_js_1 = require("../helpCenterRoutes.js");
var db_js_1 = require("../db.js");
var auth_js_1 = require("../auth.js");
var dbBackup_js_1 = require("../dbBackup.js");
exports.helpCenterRouter = (_a = (0, helpCenterRoutes_js_1.createHelpCenterRouters)({ getDatabase: db_js_1.getDb, adminMiddleware: [auth_js_1.authMiddleware, auth_js_1.requireAccountAdmin], backup: dbBackup_js_1.backupDatabase }), _a.helpCenterRouter), exports.adminHelpCenterRouter = _a.adminHelpCenterRouter;
