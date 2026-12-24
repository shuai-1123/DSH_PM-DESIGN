"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.adminAccountsRouter = void 0;
var express_1 = require("express");
var auth_js_1 = require("../auth.js");
var db_js_1 = require("../db.js");
var adminAccounts_js_1 = require("../adminAccounts.js");
exports.adminAccountsRouter = (0, express_1.Router)();
exports.adminAccountsRouter.use(auth_js_1.authMiddleware, auth_js_1.requireAccountAdmin);
exports.adminAccountsRouter.get('/', function (req, res) {
    res.set('Cache-Control', 'no-store');
    res.json((0, adminAccounts_js_1.listAdminAccounts)((0, db_js_1.getDb)(), String(req.query.search || ''), Number(req.query.page) || 1));
});
