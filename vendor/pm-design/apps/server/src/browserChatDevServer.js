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
Object.defineProperty(exports, "__esModule", { value: true });
/** Web-only test bridge; existing desktop/backend processes stay untouched. */
var express_1 = require("express");
var cors_1 = require("cors");
var node_stream_1 = require("node:stream");
var db_js_1 = require("./db.js");
var browserBridge_js_1 = require("./browserBridge.js");
var chat_js_1 = require("./routes/chat.js");
var xiaop_js_1 = require("./routes/xiaop.js");
(0, db_js_1.initDb)();
var app = (0, express_1.default)();
app.use((0, cors_1.default)());
app.use(express_1.default.json({ limit: '16mb' }));
app.get('/api/browser-chat-health', function (_req, res) { return res.json({ ok: true, mode: 'web-browser-chat' }); });
app.use('/api/browser-bridge', browserBridge_js_1.browserBridgeRouter);
app.use('/api/projects/:projectId/chat', chat_js_1.chatRouter);
app.use('/api/xiaop', xiaop_js_1.xiaopRouter);
app.use(function (req, res) { return __awaiter(void 0, void 0, void 0, function () {
    var abort, headers, _i, _a, _b, key, value, response, _c;
    return __generator(this, function (_d) {
        switch (_d.label) {
            case 0:
                abort = new AbortController();
                res.on('close', function () { if (!res.writableEnded)
                    abort.abort(); });
                _d.label = 1;
            case 1:
                _d.trys.push([1, 3, , 4]);
                headers = new Headers();
                for (_i = 0, _a = Object.entries(req.headers); _i < _a.length; _i++) {
                    _b = _a[_i], key = _b[0], value = _b[1];
                    if (value && !['host', 'connection', 'content-length', 'transfer-encoding', 'accept-encoding'].includes(key))
                        headers.set(key, Array.isArray(value) ? value.join(',') : value);
                }
                return [4 /*yield*/, fetch('http://127.0.0.1:7459' + req.originalUrl, __assign({ method: req.method, headers: headers, signal: abort.signal, redirect: 'manual' }, (!['GET', 'HEAD'].includes(req.method) && req.body !== undefined ? { body: JSON.stringify(req.body) } : {})))];
            case 2:
                response = _d.sent();
                res.status(response.status);
                response.headers.forEach(function (value, key) { if (!['content-length', 'content-encoding', 'transfer-encoding', 'connection'].includes(key))
                    res.setHeader(key, value); });
                if (response.body)
                    node_stream_1.Readable.fromWeb(response.body).on('error', function () { return res.destroy(); }).pipe(res);
                else
                    res.end();
                return [3 /*break*/, 4];
            case 3:
                _c = _d.sent();
                if (!res.headersSent)
                    res.status(502).json({ error: '本机服务暂不可用' });
                else
                    res.end();
                return [3 /*break*/, 4];
            case 4: return [2 /*return*/];
        }
    });
}); });
app.listen(7470, '127.0.0.1', function () { return console.log('Web browser chat bridge ready on 7470'); });
