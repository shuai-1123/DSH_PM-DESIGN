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
exports.requireShareOwner = requireShareOwner;
/** Identity comes only from the operator-configured account server, never the payload. */
function requireShareOwner(req, res, next) {
    return __awaiter(this, void 0, void 0, function () {
        var authorization, base, url, response, data, _a;
        var _b, _c;
        return __generator(this, function (_d) {
            switch (_d.label) {
                case 0:
                    authorization = req.header('authorization') || '';
                    if (!authorization.startsWith('Bearer '))
                        return [2 /*return*/, res.status(401).json({ error: '请重新登录后管理分享链接', code: 'SHARE_ACCOUNT_REQUIRED' })];
                    _d.label = 1;
                case 1:
                    _d.trys.push([1, 4, , 5]);
                    base = (process.env.SHARE_AUTH_BASE_URL || 'https://work.pmhub.fun').replace(/\/$/, '');
                    url = new URL(base);
                    if (url.username || url.password || url.search || url.hash || !['https:', 'http:'].includes(url.protocol))
                        throw new Error('Invalid auth server');
                    return [4 /*yield*/, fetch("".concat(base, "/api/auth/me"), { headers: { Authorization: authorization }, redirect: 'error', signal: AbortSignal.timeout(10000) })];
                case 2:
                    response = _d.sent();
                    if (response.status === 401)
                        return [2 /*return*/, res.status(401).json({ error: '云端账号登录已过期，请重新登录', code: 'SHARE_ACCOUNT_EXPIRED' })];
                    if (response.status === 403)
                        return [2 /*return*/, res.status(403).json({ error: '云端账号暂无分享管理权限，请检查账号状态', code: 'SHARE_ACCOUNT_FORBIDDEN' })];
                    if (!response.ok)
                        return [2 /*return*/, res.status(503).json({ error: '暂时无法验证分享身份，请稍后重试', code: 'SHARE_AUTH_UNAVAILABLE' })];
                    return [4 /*yield*/, response.json()];
                case 3:
                    data = _d.sent();
                    if (typeof ((_b = data.user) === null || _b === void 0 ? void 0 : _b.id) !== 'string' || !data.user.id.trim())
                        return [2 /*return*/, res.status(503).json({ error: '暂时无法验证分享身份，请稍后重试', code: 'SHARE_AUTH_UNAVAILABLE' })];
                    if (((_c = req.body) === null || _c === void 0 ? void 0 : _c.ownerUserId) && req.body.ownerUserId !== data.user.id)
                        return [2 /*return*/, res.status(403).json({ error: '分享账号与登录身份不一致，请重新登录', code: 'SHARE_OWNER_MISMATCH' })];
                    res.locals.shareOwner = data.user.id;
                    next();
                    return [3 /*break*/, 5];
                case 4:
                    _a = _d.sent();
                    return [2 /*return*/, res.status(503).json({ error: '暂时无法验证分享身份，请稍后重试', code: 'SHARE_AUTH_UNAVAILABLE' })];
                case 5: return [2 /*return*/];
            }
        });
    });
}
