"use strict";
var __extends = (this && this.__extends) || (function () {
    var extendStatics = function (d, b) {
        extendStatics = Object.setPrototypeOf ||
            ({ __proto__: [] } instanceof Array && function (d, b) { d.__proto__ = b; }) ||
            function (d, b) { for (var p in b) if (Object.prototype.hasOwnProperty.call(b, p)) d[p] = b[p]; };
        return extendStatics(d, b);
    };
    return function (d, b) {
        if (typeof b !== "function" && b !== null)
            throw new TypeError("Class extends value " + String(b) + " is not a constructor or null");
        extendStatics(d, b);
        function __() { this.constructor = d; }
        d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
    };
})();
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
var __spreadArray = (this && this.__spreadArray) || function (to, from, pack) {
    if (pack || arguments.length === 2) for (var i = 0, l = from.length, ar; i < l; i++) {
        if (ar || !(i in from)) {
            if (!ar) ar = Array.prototype.slice.call(from, 0, i);
            ar[i] = from[i];
        }
    }
    return to.concat(ar || Array.prototype.slice.call(from));
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ChatAttachmentError = void 0;
exports.prepareChatAttachments = prepareChatAttachments;
var node_fs_1 = require("node:fs");
var node_os_1 = require("node:os");
var node_path_1 = require("node:path");
var attachments_js_1 = require("./attachments.js");
var cloudDataBridge_js_1 = require("./cloudDataBridge.js");
var teamServerTrust_js_1 = require("./teamServerTrust.js");
var teamDataServer_js_1 = require("./teamDataServer.js");
var ChatAttachmentError = /** @class */ (function (_super) {
    __extends(ChatAttachmentError, _super);
    function ChatAttachmentError() {
        return _super !== null && _super.apply(this, arguments) || this;
    }
    return ChatAttachmentError;
}(Error));
exports.ChatAttachmentError = ChatAttachmentError;
var MAX_BYTES = 8 * 1024 * 1024;
var download = function (cloud, apiPath, signal) { return (0, teamDataServer_js_1.publicTeamBytes)(cloud.base, apiPath, {
    headers: { Authorization: "Bearer " + cloud.token },
    signal: signal,
    maxBytes: MAX_BYTES,
}); };
function filenameFromHeaders(headers, fallback) {
    var _a, _b;
    var disposition = headers["content-disposition"] || "";
    var encoded = (_a = disposition.match(/filename\*\s*=\s*UTF-8''([^;\r\n]+)/i)) === null || _a === void 0 ? void 0 : _a[1];
    var name = ((_b = disposition.match(/filename\s*=\s*"([^"]+)"/i)) === null || _b === void 0 ? void 0 : _b[1]) || fallback;
    if (encoded) {
        try {
            name = decodeURIComponent(encoded);
        }
        catch (_c) { }
    }
    return node_path_1.default.basename(name).replace(/[^\w.\u4e00-\u9fff()-]+/g, "_").slice(0, 200) || fallback;
}
/** Resolve the explicitly attached files in the same project/authority as the chat.
 * Team files are request-scoped; never read an identically named local attachment.
 * No agent starts with silently missing inputs. */
function prepareChatAttachments(input_1) {
    return __awaiter(this, arguments, void 0, function (input, dependencies) {
        var ids, rows, imagePaths, directory, cleanup, writeImage, cloud, _i, ids_1, id, result, error_1, mime_1, filename, row, local, _a, local_1, row, file, bytes, error_2;
        var _b, _c, _d;
        if (dependencies === void 0) { dependencies = {}; }
        return __generator(this, function (_e) {
            switch (_e.label) {
                case 0:
                    ids = __spreadArray([], new Set(input.ids.filter(Boolean)), true).slice(0, 8);
                    rows = [];
                    imagePaths = [];
                    directory = "";
                    cleanup = function () { if (directory) {
                        node_fs_1.default.rmSync(directory, { recursive: true, force: true });
                        directory = "";
                    } };
                    writeImage = function (row, bytes) {
                        if (!(0, attachments_js_1.isImageAttachment)(row))
                            return;
                        if (!bytes.length)
                            throw new ChatAttachmentError("参考图片为空，请重新上传后重试");
                        if (!directory)
                            directory = node_fs_1.default.mkdtempSync(node_path_1.default.join(dependencies.tempRoot || node_os_1.default.tmpdir(), "pm-chat-input-"));
                        var target = node_path_1.default.join(directory, String(imagePaths.length) + "_" + node_path_1.default.basename(row.filename));
                        node_fs_1.default.writeFileSync(target, bytes, { mode: 384 });
                        imagePaths.push(target);
                    };
                    _e.label = 1;
                case 1:
                    _e.trys.push([1, 11, , 12]);
                    if (!input.cloud) return [3 /*break*/, 9];
                    cloud = input.cloud;
                    if (cloud.projectId !== input.projectId)
                        throw new ChatAttachmentError("附件所属项目与当前任务不一致");
                    if (!(0, cloudDataBridge_js_1.isTrustedCloudBase)(cloud.base) && !(0, teamServerTrust_js_1.trustedTeamServerSession)(cloud.base, cloud.token)) {
                        throw new ChatAttachmentError("附件服务器不在当前可信团队会话中，请重新连接团队");
                    }
                    _i = 0, ids_1 = ids;
                    _e.label = 2;
                case 2:
                    if (!(_i < ids_1.length)) return [3 /*break*/, 8];
                    id = ids_1[_i];
                    (_b = input.signal) === null || _b === void 0 ? void 0 : _b.throwIfAborted();
                    result = void 0;
                    _e.label = 3;
                case 3:
                    _e.trys.push([3, 5, , 6]);
                    return [4 /*yield*/, (dependencies.download || download)(cloud, "/api/projects/" + encodeURIComponent(input.projectId) + "/attachments/" + encodeURIComponent(id) + "/file", input.signal)];
                case 4:
                    result = _e.sent();
                    return [3 /*break*/, 6];
                case 5:
                    error_1 = _e.sent();
                    (_c = input.signal) === null || _c === void 0 ? void 0 : _c.throwIfAborted();
                    throw new ChatAttachmentError("团队附件下载失败：" + (error_1 instanceof Error ? error_1.message : "连接中断"));
                case 6:
                    if (!result.ok)
                        throw new ChatAttachmentError(result.status === 401 ? "团队会话已过期，无法读取参考附件，请重新登录后重试" :
                            result.status === 403 ? "当前账号无权读取参考附件" :
                                result.status === 404 ? "参考附件不存在或已删除，请重新上传后重试" :
                                    "团队附件读取失败（HTTP " + result.status + "），请稍后重试");
                    if (result.data.length > MAX_BYTES)
                        throw new ChatAttachmentError("附件超过 8MB，请压缩后重新上传");
                    mime_1 = (result.headers["content-type"] || "application/octet-stream").split(";")[0];
                    filename = filenameFromHeaders(result.headers, "attachment-" + rows.length);
                    row = { id: id, projectId: input.projectId, filename: filename, mime: mime_1, size: result.data.length,
                        extractedText: /^text\/|application\/json/.test(mime_1) || /\.(txt|md|csv|json|xml|html)$/i.test(filename)
                            ? result.data.toString("utf8").slice(0, 100000) : "", createdAt: "" };
                    rows.push(row);
                    writeImage(row, result.data);
                    _e.label = 7;
                case 7:
                    _i++;
                    return [3 /*break*/, 2];
                case 8: return [3 /*break*/, 10];
                case 9:
                    local = (0, attachments_js_1.getAttachmentsByIds)(input.projectId, ids);
                    if (local.length !== ids.length)
                        throw new ChatAttachmentError("参考附件不存在或已删除，请重新上传后重试");
                    for (_a = 0, local_1 = local; _a < local_1.length; _a++) {
                        row = local_1[_a];
                        if (!row.storagePath)
                            throw new ChatAttachmentError("参考附件缺少文件路径，请重新上传后重试");
                        file = (0, attachments_js_1.getAttachmentAbsolutePath)(input.projectId, row.storagePath);
                        bytes = void 0;
                        try {
                            if (node_fs_1.default.statSync(file).size > MAX_BYTES)
                                throw new Error("文件超过 8MB");
                            bytes = node_fs_1.default.readFileSync(file);
                        }
                        catch (_f) {
                            throw new ChatAttachmentError("参考附件文件不可读取，请重新上传后重试");
                        }
                        rows.push(row);
                        writeImage(row, bytes);
                    }
                    _e.label = 10;
                case 10:
                    if (/【截图还原硬规则】|本轮已附带用户首轮截图/.test(input.message) && !imagePaths.length) {
                        throw new ChatAttachmentError("本轮要求依据截图生成，但未收到可读取的参考图片，请重新附图后重试");
                    }
                    (_d = input.signal) === null || _d === void 0 ? void 0 : _d.throwIfAborted();
                    return [2 /*return*/, { rows: rows, imagePaths: imagePaths, cleanup: cleanup }];
                case 11:
                    error_2 = _e.sent();
                    cleanup();
                    throw error_2;
                case 12: return [2 /*return*/];
            }
        });
    });
}
