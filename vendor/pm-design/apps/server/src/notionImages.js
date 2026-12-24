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
exports.validateNotionImageUrl = validateNotionImageUrl;
exports.downloadNotionImage = downloadNotionImage;
var knowledgeImages_js_1 = require("./knowledgeImages.js");
function validateNotionImageUrl(value) {
    if (typeof value !== 'string' || value.length > 16000)
        throw new Error('图片链接无效');
    var url = new URL(value);
    var host = url.hostname.toLowerCase();
    var allowed = ['notion.so', 'notion.site', 'notion-static.com', 'notionusercontent.com']
        .some(function (domain) { return host === domain || host.endsWith('.' + domain); }) ||
        host === 'prod-files-secure.s3.us-west-2.amazonaws.com';
    if (url.protocol !== 'https:' || url.username || url.password || (url.port && url.port !== '443') || !allowed) {
        throw new Error('此图片链接不支持直接导入，请在 Notion 中复制图片本身，或下载后上传');
    }
    return url;
}
function downloadNotionImage(value) {
    return __awaiter(this, void 0, void 0, function () {
        var url, signal, redirects, response, location_1, max, reader, chunks, size, _a, done, chunk, bytes, _i, _b, mime_1;
        var _c, _d;
        return __generator(this, function (_e) {
            switch (_e.label) {
                case 0:
                    url = validateNotionImageUrl(value);
                    signal = AbortSignal.timeout(15000);
                    redirects = 0;
                    _e.label = 1;
                case 1:
                    if (!(redirects <= 4)) return [3 /*break*/, 17];
                    return [4 /*yield*/, fetch(url, { redirect: 'manual', signal: signal, headers: { Accept: 'image/png,image/jpeg,image/gif,image/webp' } })];
                case 2:
                    response = _e.sent();
                    if (![301, 302, 303, 307, 308].includes(response.status)) return [3 /*break*/, 4];
                    return [4 /*yield*/, ((_c = response.body) === null || _c === void 0 ? void 0 : _c.cancel())];
                case 3:
                    _e.sent();
                    location_1 = response.headers.get('location');
                    if (!location_1)
                        return [3 /*break*/, 17];
                    url = validateNotionImageUrl(new URL(location_1, url).href);
                    return [3 /*break*/, 16];
                case 4:
                    if (!(!response.ok || !response.body)) return [3 /*break*/, 6];
                    return [4 /*yield*/, ((_d = response.body) === null || _d === void 0 ? void 0 : _d.cancel())];
                case 5:
                    _e.sent();
                    throw new Error('Notion 图片链接已过期或需要登录，请重新复制图片，或下载后上传');
                case 6:
                    max = 8 * 1024 * 1024;
                    if (!(Number(response.headers.get('content-length')) > max)) return [3 /*break*/, 8];
                    return [4 /*yield*/, response.body.cancel()];
                case 7:
                    _e.sent();
                    throw new Error('图片不能超过 8MB');
                case 8:
                    reader = response.body.getReader();
                    chunks = [];
                    size = 0;
                    _e.label = 9;
                case 9:
                    _e.trys.push([9, , 13, 15]);
                    _e.label = 10;
                case 10:
                    if (!true) return [3 /*break*/, 12];
                    return [4 /*yield*/, reader.read()];
                case 11:
                    _a = _e.sent(), done = _a.done, chunk = _a.value;
                    if (done)
                        return [3 /*break*/, 12];
                    size += chunk.length;
                    if (size > max)
                        throw new Error('图片不能超过 8MB');
                    chunks.push(chunk);
                    return [3 /*break*/, 10];
                case 12: return [3 /*break*/, 15];
                case 13: return [4 /*yield*/, reader.cancel()];
                case 14:
                    _e.sent();
                    return [7 /*endfinally*/];
                case 15:
                    bytes = Buffer.concat(chunks);
                    // Notion storage can serve application/octet-stream; validate the bytes.
                    for (_i = 0, _b = ['png', 'jpeg', 'gif', 'webp']; _i < _b.length; _i++) {
                        mime_1 = _b[_i];
                        try {
                            return [2 /*return*/, (0, knowledgeImages_js_1.decodeKnowledgeImage)("data:image/".concat(mime_1, ";base64,").concat(bytes.toString('base64')))];
                        }
                        catch ( /* Try next signature. */_f) { /* Try next signature. */ }
                    }
                    throw new Error('链接未返回有效图片，请复制图片本身或下载后上传');
                case 16:
                    redirects++;
                    return [3 /*break*/, 1];
                case 17: throw new Error('图片链接跳转过多，请下载后上传');
            }
        });
    });
}
