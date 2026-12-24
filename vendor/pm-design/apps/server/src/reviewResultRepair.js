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
exports.generateValidReviewResult = generateValidReviewResult;
var reviewFailure_js_1 = require("./reviewFailure.js");
var reviewSpace_js_1 = require("../../shared/reviewSpace.js");
var reviewSpaces_js_1 = require("./reviewSpaces.js");
/** One bounded format correction, preserving original evidence and verdict. Network failures are not retried. */
function generateValidReviewResult(role_1, previous_1, generate_1) {
    return __awaiter(this, arguments, void 0, function (role, previous, generate, fullReview) {
        var validate, raw, error_1, instruction, repaired;
        if (fullReview === void 0) { fullReview = true; }
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    validate = function (raw) {
                        var result = (0, reviewSpaces_js_1.parseReviewResult)(raw, role, previous);
                        if (fullReview && reviewSpace_js_1.REVIEW_CRITERIA[role].some(function (item) { var _a; return !((_a = result.checks) === null || _a === void 0 ? void 0 : _a.some(function (check) { return check.id === item.id; })); }))
                            throw new reviewSpaces_js_1.ReviewResultFormatError('首轮评审缺少本角色必需的检查项，请按清单完整输出checks');
                        return raw;
                    };
                    return [4 /*yield*/, generate()];
                case 1:
                    raw = _a.sent();
                    _a.label = 2;
                case 2:
                    _a.trys.push([2, 3, , 5]);
                    return [2 /*return*/, validate(raw)];
                case 3:
                    error_1 = _a.sent();
                    if (!(error_1 instanceof reviewSpaces_js_1.ReviewResultFormatError))
                        throw error_1;
                    instruction = "\u4E0A\u4E00\u6B21\u8F93\u51FA\u5B58\u5728\u7ED3\u6784\u683C\u5F0F\u95EE\u9898\uFF1A".concat(error_1.message, "\u3002\u8BF7\u53EA\u4FEE\u6B63JSON\u7ED3\u6784\u3001\u68C0\u67E5\u9879id\u548C\u72B6\u6001\u8868\u8FBE\uFF0C\u4FDD\u7559\u539F\u6709\u4E8B\u5B9E\u3001\u8BC1\u636E\u3001\u7F3A\u53E3\u548C\u4E0D\u786E\u5B9A\u6027\uFF0C\u4E0D\u5F97\u4E3A\u4E86\u901A\u8FC7\u6821\u9A8C\u628A\u6709\u7F3A\u53E3\u6539\u6210\u901A\u8FC7\uFF0C\u4E0D\u5F97\u7F16\u9020\u4E8B\u5B9E\u3002\u68C0\u67E5\u9879\u6E05\u5355\uFF1A").concat(JSON.stringify(reviewSpace_js_1.REVIEW_CRITERIA[role]), "\u3002checks\u4F7F\u7528\u6E05\u5355id\uFF0C\u72B6\u6001\u53EA\u80FD\u4E3A\u901A\u8FC7/\u6709\u7F3A\u53E3/\u5F85\u786E\u8BA4/\u4E0D\u9002\u7528\uFF1B\u540C\u4E00\u68C0\u67E5\u9879\u53EA\u51FA\u73B0\u4E00\u6B21\uFF0C\u5408\u5E76\u5176\u4F9D\u636E\uFF1B").concat(fullReview ? '本次是首轮，完整覆盖本角色全部检查项。' : '本次是追问，只保留涉及的检查项。', "verdict\u53EA\u80FD\u4E3A\u901A\u8FC7/\u6709\u6761\u4EF6\u901A\u8FC7/\u4E0D\u901A\u8FC7\u3002\u4FDD\u7559summary\u3001coverage\u3001issues\u3001questions\u3001scenarios\u5B57\u6BB5\u53CA\u539F\u6709\u6709\u7528\u5185\u5BB9\uFF0C\u8F93\u51FA\u4E00\u4E2A\u5B8C\u6574JSON\u5BF9\u8C61\u3002");
                    console.warn('[review-result-format]', JSON.stringify({ role: role, phase: 'repair', reason: error_1.message }));
                    return [4 /*yield*/, generate({ raw: raw, instruction: instruction })];
                case 4:
                    repaired = _a.sent();
                    try {
                        return [2 /*return*/, validate(repaired)];
                    }
                    catch (second) {
                        if (!(second instanceof reviewSpaces_js_1.ReviewResultFormatError))
                            throw second;
                        console.warn('[review-result-format]', JSON.stringify({ role: role, phase: 'repair-failed', reason: second.message }));
                        throw new reviewFailure_js_1.ReviewExecutionError('REVIEW_RESULT_FORMAT', 'AI评审内容暂未整理完整，已保留前序结果，请重试当前总监');
                    }
                    return [3 /*break*/, 5];
                case 5: return [2 /*return*/];
            }
        });
    });
}
