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
exports.localSearch = void 0;
exports.searchRequest = searchRequest;
exports.searchResponse = searchResponse;
function searchRequest(value) {
    if (!value || typeof value.query !== 'string' || !value.query.trim() || value.query.length > 300 || !['web', 'news'].includes(value.kind) || ![undefined, 'd', 'w', 'm'].includes(value.timelimit) || !Number.isInteger(value.count) || value.count < 1 || value.count > 10)
        throw new Error('无效的搜索请求');
    return { query: value.query.trim(), kind: value.kind, timelimit: value.timelimit, count: value.count };
}
function searchResponse(response) {
    return __awaiter(this, void 0, void 0, function () {
        var reader, chunks, size, _a, done, value_1, value;
        var _b;
        return __generator(this, function (_c) {
            switch (_c.label) {
                case 0:
                    if (!!response.ok) return [3 /*break*/, 2];
                    return [4 /*yield*/, ((_b = response.body) === null || _b === void 0 ? void 0 : _b.cancel())];
                case 1:
                    _c.sent();
                    throw new Error(response.status === 429 ? '搜索服务繁忙，请稍后重试' : '搜索服务暂时不可用');
                case 2:
                    if (!response.body)
                        throw new Error('搜索服务响应无效');
                    reader = response.body.getReader(), chunks = [];
                    size = 0;
                    _c.label = 3;
                case 3:
                    _c.trys.push([3, , 8, 10]);
                    _c.label = 4;
                case 4: return [4 /*yield*/, reader.read()];
                case 5:
                    _a = _c.sent(), done = _a.done, value_1 = _a.value;
                    if (done)
                        return [3 /*break*/, 7];
                    size += value_1.length;
                    if (size > 128000)
                        throw new Error('搜索结果过大');
                    chunks.push(value_1);
                    _c.label = 6;
                case 6: return [3 /*break*/, 4];
                case 7: return [3 /*break*/, 10];
                case 8: return [4 /*yield*/, reader.cancel()];
                case 9:
                    _c.sent();
                    reader.releaseLock();
                    return [7 /*endfinally*/];
                case 10:
                    value = JSON.parse(Buffer.concat(chunks).toString('utf8'));
                    if (!Array.isArray(value.results) || value.results.length > 10)
                        throw new Error('搜索服务响应无效');
                    return [2 /*return*/, { provider: typeof value.provider === 'string' ? value.provider.slice(0, 80) : 'Search', results: value.results.filter(function (r) { return r && typeof r.title === 'string' && typeof r.url === 'string'; }).map(function (r) { return ({ title: r.title.slice(0, 300), url: r.url.slice(0, 2048), snippet: typeof r.snippet === 'string' ? r.snippet.slice(0, 2000) : '', publishedAt: typeof r.publishedAt === 'string' ? r.publishedAt.slice(0, 100) : undefined, publisher: typeof r.publisher === 'string' ? r.publisher.slice(0, 150) : undefined, dateLabel: typeof r.dateLabel === 'string' ? r.dateLabel.slice(0, 100) : undefined }); }) }];
            }
        });
    });
}
// Fixed private endpoint: neither clients nor model tools can choose an upstream URL.
var localSearch = function (value, signal) { return __awaiter(void 0, void 0, void 0, function () { var _a; return __generator(this, function (_b) {
    switch (_b.label) {
        case 0:
            _a = searchResponse;
            return [4 /*yield*/, fetch('http://127.0.0.1:7463/search', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(searchRequest(value)), redirect: 'error', signal: signal })];
        case 1: return [2 /*return*/, _a.apply(void 0, [_b.sent()])];
    }
}); }); };
exports.localSearch = localSearch;
