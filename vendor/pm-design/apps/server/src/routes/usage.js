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
Object.defineProperty(exports, "__esModule", { value: true });
exports.usageRouter = void 0;
var express_1 = require("express");
var auth_js_1 = require("../auth.js");
var db_js_1 = require("../db.js");
var xiaopIsolation_js_1 = require("../xiaopIsolation.js");
var usageReport_js_1 = require("../usageReport.js");
exports.usageRouter = (0, express_1.Router)();
exports.usageRouter.use(auth_js_1.authMiddleware);
exports.usageRouter.get('/', function (req, res, next) {
    var filter;
    try {
        filter = (0, usageReport_js_1.usageFilter)(req.query);
    }
    catch (error) {
        return res.status(400).json({ error: error.message });
    }
    try {
        var userId = req.user.id;
        res.setHeader('Cache-Control', 'no-store');
        res.json(__assign(__assign({}, (0, usageReport_js_1.usageReport)([{ db: (0, db_js_1.getDb)(), owner: userId, userId: userId }, { db: (0, xiaopIsolation_js_1.isolationStore)().db, owner: (0, xiaopIsolation_js_1.isolationOwner)(req), userId: userId }], filter)), { coverage: '覆盖文档生成、项目对话及本机小 P 已记录用量；远程小 P 网关及其他工具调用尚未合并。估算值不代表模型账单。' }));
    }
    catch (error) {
        next(error);
    }
});
