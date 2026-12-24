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
exports.appendRemoteReviewReport = appendRemoteReviewReport;
/** An ambiguous write is reconciled by the round marker; optimistic appends preserve other editors. */
function appendRemoteReviewReport(io, id, report) {
    return __awaiter(this, void 0, void 0, function () {
        var marker, attempt, current, content, result, error_1, latest, _a;
        return __generator(this, function (_b) {
            switch (_b.label) {
                case 0:
                    marker = "<!-- review-space:".concat(id, " -->");
                    attempt = 0;
                    _b.label = 1;
                case 1:
                    if (!(attempt < 3)) return [3 /*break*/, 12];
                    return [4 /*yield*/, io.read()];
                case 2:
                    current = _b.sent();
                    if (current.content.includes(marker))
                        return [2 /*return*/, current];
                    content = [current.content, report].filter(Boolean).join('\n\n---\n\n');
                    result = void 0;
                    _b.label = 3;
                case 3:
                    _b.trys.push([3, 5, , 10]);
                    return [4 /*yield*/, io.write(content, current.revision)];
                case 4:
                    result = _b.sent();
                    return [3 /*break*/, 10];
                case 5:
                    error_1 = _b.sent();
                    _b.label = 6;
                case 6:
                    _b.trys.push([6, 8, , 9]);
                    return [4 /*yield*/, io.read()];
                case 7:
                    latest = _b.sent();
                    if (latest.content.includes(marker))
                        return [2 /*return*/, latest];
                    return [3 /*break*/, 9];
                case 8:
                    _a = _b.sent();
                    return [3 /*break*/, 9];
                case 9: throw error_1;
                case 10:
                    if (result.status === 409)
                        return [3 /*break*/, 11];
                    if (result.status < 200 || result.status >= 300 || !result.document)
                        throw new Error('团队评审文档尚未确认保存成功，请保留本轮结果后重试。');
                    return [2 /*return*/, result.document];
                case 11:
                    attempt++;
                    return [3 /*break*/, 1];
                case 12: throw new Error('团队评审文档正在被修改，已保留本轮结果，请稍后再完成评审。');
            }
        });
    });
}
