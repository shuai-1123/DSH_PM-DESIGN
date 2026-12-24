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
exports.publicTeamAddress = publicTeamAddress;
exports.resolvePublicTeamAddress = resolvePublicTeamAddress;
var promises_1 = require("node:dns/promises");
var node_https_1 = require("node:https");
var node_net_1 = require("node:net");
function publicTeamAddress(ip) { if ((0, node_net_1.isIP)(ip) !== 4)
    return false; var _a = ip.split('.').map(Number), a = _a[0], b = _a[1], c = _a[2]; return !(a === 0 || a === 10 || a === 127 || a >= 224 || a === 169 && b === 254 || a === 172 && b >= 16 && b <= 31 || a === 192 && (b === 168 || b === 0 || b === 2) || a === 100 && b >= 64 && b <= 127 || a === 198 && (b === 18 || b === 19 || b === 51 && c === 100) || a === 203 && b === 0 && c === 113); }
var fakeAddress = function (ip) { return (0, node_net_1.isIP)(ip) === 4 && /^198\.(18|19)\./.test(ip); };
/** The resolver itself uses a pinned public IP and verified TLS. No credentials,
 * redirects or system DNS are involved in this Fake-IP-only fallback. */
function encryptedLookup(host, signal) {
    return __awaiter(this, void 0, void 0, function () {
        var url;
        return __generator(this, function (_a) {
            url = new URL('https://cloudflare-dns.com/dns-query');
            url.searchParams.set('name', host);
            url.searchParams.set('type', 'A');
            return [2 /*return*/, new Promise(function (resolve, reject) {
                    var req = (0, node_https_1.request)(url, { method: 'GET', headers: { Accept: 'application/dns-json' }, signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(6000)]) : AbortSignal.timeout(6000), lookup: (function (_host, opts, cb) { return (opts === null || opts === void 0 ? void 0 : opts.all) ? cb(null, [{ address: '1.1.1.1', family: 4 }]) : cb(null, '1.1.1.1', 4); }) }, function (res) {
                        var size = 0;
                        var chunks = [];
                        res.on('data', function (chunk) { size += chunk.length; if (size > 32768) {
                            req.destroy(new Error('DNS response too large'));
                            return;
                        } chunks.push(chunk); });
                        res.on('error', reject);
                        res.on('end', function () { try {
                            if (res.statusCode !== 200)
                                throw new Error('DNS response failed');
                            var data = JSON.parse(Buffer.concat(chunks).toString());
                            if (data.Status !== 0)
                                throw new Error('DNS lookup failed');
                            resolve((data.Answer || []).filter(function (a) { return a.type === 1; }).map(function (a) { return String(a.data); }));
                        }
                        catch (e) {
                            reject(e);
                        } });
                    });
                    req.on('error', reject);
                    req.end();
                })];
        });
    });
}
function resolvePublicTeamAddress(host_1, signal_1) {
    return __awaiter(this, arguments, void 0, function (host, signal, deps) {
        var addresses, _a;
        var _this = this;
        if (deps === void 0) { deps = { lookup: function (host) { return __awaiter(_this, void 0, void 0, function () { return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0: return [4 /*yield*/, (0, promises_1.lookup)(host, { all: true, family: 4 })];
                    case 1: return [2 /*return*/, (_a.sent()).map(function (a) { return a.address; })];
                }
            }); }); }, encryptedLookup: encryptedLookup }; }
        return __generator(this, function (_b) {
            switch (_b.label) {
                case 0: return [4 /*yield*/, deps.lookup(host)];
                case 1:
                    addresses = _b.sent();
                    if (!(addresses.length && addresses.every(fakeAddress))) return [3 /*break*/, 5];
                    _b.label = 2;
                case 2:
                    _b.trys.push([2, 4, , 5]);
                    return [4 /*yield*/, deps.encryptedLookup(host, signal)];
                case 3:
                    addresses = _b.sent();
                    return [3 /*break*/, 5];
                case 4:
                    _a = _b.sent();
                    throw new Error("\u56E2\u961F\u57DF\u540D ".concat(host, " \u88AB\u4EE3\u7406\u89E3\u6790\u4E3A\u865A\u62DF IP\uFF0C\u4E14\u65E0\u6CD5\u53D6\u5F97\u771F\u5B9E\u516C\u7F51\u5730\u5740\uFF1B\u8BF7\u5173\u95ED\u4EE3\u7406\u7684 Fake-IP \u6A21\u5F0F\u6216\u5C06\u8BE5\u57DF\u540D\u52A0\u5165\u771F\u5B9E DNS \u89E3\u6790\u89C4\u5219"));
                case 5:
                    if (!addresses.length || addresses.some(function (ip) { return !publicTeamAddress(ip); }))
                        throw new Error("\u56E2\u961F\u57DF\u540D ".concat(host, " \u672A\u89E3\u6790\u5230\u516C\u7F51\u5730\u5740\uFF0C\u8BF7\u68C0\u67E5\u670D\u52A1\u5668 DNS \u914D\u7F6E\uFF1B\u56E2\u961F\u670D\u52A1\u5668\u9700\u8981\u516C\u5F00\u53EF\u8BBF\u95EE\u7684 HTTPS \u5730\u5740"));
                    return [2 /*return*/, addresses[0]];
            }
        });
    });
}
