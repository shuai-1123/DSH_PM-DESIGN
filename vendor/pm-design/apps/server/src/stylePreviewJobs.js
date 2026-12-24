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
exports.StylePreviewJobs = void 0;
var generationTimeout_js_1 = require("./generationTimeout.js");
var StylePreviewJobs = /** @class */ (function () {
    function StylePreviewJobs() {
        this.jobs = new Map();
    }
    StylePreviewJobs.prototype.has = function (userId) { return this.jobs.has(userId); };
    StylePreviewJobs.prototype.cancel = function (userId) { var _a; (_a = this.jobs.get(userId)) === null || _a === void 0 ? void 0 : _a.abort(); };
    StylePreviewJobs.prototype.run = function (userId_1, work_1, external_1) {
        return __awaiter(this, arguments, void 0, function (userId, work, external, timeoutMs) {
            var controller, timer, rejectAbort, release, onAbort, abort, stopped;
            var _this = this;
            if (timeoutMs === void 0) { timeoutMs = generationTimeout_js_1.AGENT_GENERATION_TIMEOUT_MS; }
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        if (this.has(userId))
                            throw new Error('已有预览任务正在运行');
                        controller = new AbortController();
                        this.jobs.set(userId, controller);
                        rejectAbort = function () { };
                        release = function () { if (_this.jobs.get(userId) === controller)
                            _this.jobs.delete(userId); };
                        onAbort = function () { release(); rejectAbort(new Error('预览生成已取消')); };
                        abort = function () { return controller.abort(); };
                        stopped = new Promise(function (_, reject) { rejectAbort = reject; });
                        controller.signal.addEventListener('abort', onAbort, { once: true });
                        external.addEventListener('abort', abort, { once: true });
                        timer = setTimeout(function () { rejectAbort(new Error("\u9884\u89C8\u751F\u6210\u8D85\u8FC7 ".concat(Math.ceil(timeoutMs / 60000), " \u5206\u949F\uFF0C\u5DF2\u505C\u6B62\u3002\u8BF7\u91CD\u8BD5\u6216\u5207\u6362\u667A\u80FD\u4F53\u3002"))); controller.abort(); }, timeoutMs);
                        if (external.aborted)
                            controller.abort();
                        _a.label = 1;
                    case 1:
                        _a.trys.push([1, , 3, 4]);
                        return [4 /*yield*/, Promise.race([stopped, Promise.resolve().then(function () { controller.signal.throwIfAborted(); return work(controller.signal); })])];
                    case 2: return [2 /*return*/, _a.sent()];
                    case 3:
                        clearTimeout(timer);
                        external.removeEventListener('abort', abort);
                        controller.signal.removeEventListener('abort', onAbort);
                        release();
                        return [7 /*endfinally*/];
                    case 4: return [2 /*return*/];
                }
            });
        });
    };
    return StylePreviewJobs;
}());
exports.StylePreviewJobs = StylePreviewJobs;
