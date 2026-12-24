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
exports.markdownFile = markdownFile;
exports.fileBytes = fileBytes;
exports.markdownBoundary = markdownBoundary;
exports.readableMarkdown = readableMarkdown;
exports.chatMarkdown = chatMarkdown;
exports.attachmentError = attachmentError;
exports.feishuPost = feishuPost;
exports.dingFile = dingFile;
exports.weixinFileItem = weixinFileItem;
exports.singleMessageBody = singleMessageBody;
var node_crypto_1 = require("node:crypto");
function markdownFile(content) {
    var _a;
    var title = ((_a = content.match(/^#{1,6}\s+(.+)$/m)) === null || _a === void 0 ? void 0 : _a[1]) || 'PM Design 文档';
    return { name: (title.replace(/[<>:"/\\|?*\x00-\x1f]/g, '').replace(/\.+$/, '').slice(0, 70) || '文档') + '.md', content: content };
}
function fileBytes(file) { var bytes = Buffer.from(file.content, 'utf8'); if (!bytes.length || bytes.length > 2 * 1024 * 1024)
    throw new Error('Markdown 文件为空或超过 2 MB'); return bytes; }
// Retain complete paragraphs while streaming, especially fenced code and tables.
function markdownBoundary(text, final) {
    if (final === void 0) { final = false; }
    var offset = 0, last = 0, fence = '';
    for (var _i = 0, _a = text.split(/(?<=\n)/); _i < _a.length; _i++) {
        var line = _a[_i];
        offset += line.length;
        var match = line.match(/^\s*(`{3,}|~{3,})/);
        if (match) {
            if (!fence)
                fence = match[1];
            else if (match[1][0] === fence[0] && match[1].length >= fence.length)
                fence = '';
        }
        if (!fence && /^\s*\n$/.test(line) && offset <= 1200)
            last = offset;
    }
    if (final && text.length <= 1200)
        return text.length;
    if (last)
        return last;
    // Large blocks remain intact in the attachment; text fallback keeps replies bounded.
    return text.length > 6000 || final ? Math.min(1200, text.length) : 0;
}
function readableMarkdown(text) { return text.replace(/^\s*(`{3,}|~{3,})[^\n]*$/gm, '').replace(/`([^`\n]+)`/g, '$1').replace(/^#{1,6}\s+(.+)$/gm, '【$1】').replace(/\*\*([^*]+)\*\*/g, '$1').replace(/!\[([^\]]*)\]\([^)]*\)/g, '[图片：$1]').replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1（$2）').replace(/^\s*[-*]\s+/gm, '• ').replace(/^\|?[\s:|-]+\|\s*$/gm, '').replace(/^\|(.+)\|\s*$/gm, function (_line, row) { return row.split('|').map(function (cell) { return cell.trim(); }).join(' ｜ '); }); }
// Chat clients render wide tables poorly; retain source unchanged in the attachment.
function chatMarkdown(text) {
    return text.replace(/<\/?artifact\b[^>]*>/gi, '').replace(/<!--[^]*?-->/g, '')
        .replace(/```mermaid\s*\n([^]*?)```/gi, function (_all, source) {
        var labels = __spreadArray([], source.matchAll(/\b[A-Za-z][\w]*\s*\[([^\]\n]+)\]/g), true).map(function (m) { return m[1]; });
        return '**流程节点**\n\n' + (labels.length ? __spreadArray([], new Set(labels), true).map(function (label) { return '• ' + label; }).join('\n') : '完整流程图见 Markdown 附件。') + '\n\n> 分支和连线保留在 .md 附件中。';
    })
        .replace(/(^\|[^\n]+\|[ \t]*\n\|[ :|\-]+\|[ \t]*\n(?:\|[^\n]*\|[ \t]*(?:\n|$))+)/gm, function (table) {
        var rows = table.trim().split('\n').map(function (row) { return row.trim().replace(/^\||\|$/g, '').split('|').map(function (cell) { return cell.trim(); }); });
        var headers = rows[0];
        return rows.slice(2).map(function (row, index) { return '**' + (index + 1) + '. ' + row[0] + '**' + row.slice(1).map(function (cell, i) { return cell ? '\n' + headers[i + 1] + '：' + cell : ''; }).join(''); }).join('\n\n');
    }).replace(/^(#{1,6} .+)$/gm, '\n$1\n').replace(/\n{3,}/g, '\n\n').trim();
}
function attachmentError(error) {
    var _a, _b, _c;
    var value = error;
    var code = (_c = (_b = (_a = value === null || value === void 0 ? void 0 : value.response) === null || _a === void 0 ? void 0 : _a.data) === null || _b === void 0 ? void 0 : _b.code) !== null && _c !== void 0 ? _c : value === null || value === void 0 ? void 0 : value.code;
    if (code === 99991672)
        return '飞书应用缺少“上传图片和文件”权限（im:resource:upload）。请在飞书开放平台开通并发布应用版本，再发送 /导出 重发，无需重新生成。';
    return '附件发送失败' + (typeof code === 'number' ? '（错误码 ' + code + '）' : '') + '，正文已保留。可发送 /导出 重试；若持续失败，请检查渠道文件权限和网络。';
}
function feishuPost(text) { return { zh_cn: { title: '', content: [[{ tag: 'md', text: chatMarkdown(text) }]] } }; }
function dingFile(file, appId, secret, target, signal) {
    return __awaiter(this, void 0, void 0, function () {
        var json, bytes, token, form, media, modern;
        var _this = this;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    json = function (url_1) {
                        var args_1 = [];
                        for (var _i = 1; _i < arguments.length; _i++) {
                            args_1[_i - 1] = arguments[_i];
                        }
                        return __awaiter(_this, __spreadArray([url_1], args_1, true), void 0, function (url, init) {
                            var r, data;
                            if (init === void 0) { init = {}; }
                            return __generator(this, function (_a) {
                                switch (_a.label) {
                                    case 0: return [4 /*yield*/, fetch(url, __assign(__assign({}, init), { redirect: 'error', signal: AbortSignal.any([signal, AbortSignal.timeout(30000)]) }))];
                                    case 1:
                                        r = _a.sent();
                                        return [4 /*yield*/, r.json()];
                                    case 2:
                                        data = _a.sent();
                                        if (!r.ok || data.errcode || data.code)
                                            throw new Error('钉钉文件发送失败，请检查机器人文件发送权限');
                                        return [2 /*return*/, data];
                                }
                            });
                        });
                    };
                    bytes = fileBytes(file);
                    return [4 /*yield*/, json('https://oapi.dingtalk.com/gettoken?' + new URLSearchParams({ appkey: appId, appsecret: secret }))];
                case 1:
                    token = _a.sent();
                    if (!token.access_token)
                        throw new Error('钉钉授权失败');
                    form = new FormData();
                    form.append('media', new Blob([new Uint8Array(bytes)], { type: 'application/octet-stream' }), file.name);
                    return [4 /*yield*/, json('https://oapi.dingtalk.com/media/upload?' + new URLSearchParams({ access_token: token.access_token, type: 'file' }), { method: 'POST', body: form })];
                case 2:
                    media = _a.sent();
                    if (!media.media_id)
                        throw new Error('钉钉文件上传失败');
                    return [4 /*yield*/, json('https://api.dingtalk.com/v1.0/oauth2/accessToken', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ appKey: appId, appSecret: secret }) })];
                case 3:
                    modern = _a.sent();
                    if (!modern.accessToken)
                        throw new Error('钉钉机器人授权失败');
                    return [4 /*yield*/, json('https://api.dingtalk.com/v1.0/robot/' + (target.privateChat ? 'oToMessages/batchSend' : 'groupMessages/send'), { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-acs-dingtalk-access-token': modern.accessToken }, body: JSON.stringify(__assign({ robotCode: target.robotCode || appId, msgKey: 'sampleFile', msgParam: JSON.stringify({ mediaId: media.media_id, fileName: file.name, fileType: 'md' }) }, (target.privateChat ? { userIds: [target.sender] } : { openConversationId: target.conversation }))) })];
                case 4:
                    _a.sent();
                    return [2 /*return*/];
            }
        });
    });
}
function weixinFileItem(file, to, request, signal) {
    return __awaiter(this, void 0, void 0, function () {
        var bytes, key, filekey, cipher, encrypted, result, url, uploaded, param;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    bytes = fileBytes(file), key = (0, node_crypto_1.randomBytes)(16), filekey = (0, node_crypto_1.randomBytes)(16).toString('hex');
                    cipher = (0, node_crypto_1.createCipheriv)('aes-128-ecb', key, null);
                    encrypted = Buffer.concat([cipher.update(bytes), cipher.final()]);
                    return [4 /*yield*/, request('/ilink/bot/getuploadurl', { filekey: filekey, media_type: 3, to_user_id: to, rawsize: bytes.length, rawfilemd5: (0, node_crypto_1.createHash)('md5').update(bytes).digest('hex'), filesize: encrypted.length, no_need_thumb: true, aeskey: key.toString('hex') })];
                case 1:
                    result = _a.sent();
                    if (!result.upload_full_url && !result.upload_param)
                        throw new Error('微信未返回文件上传地址');
                    url = new URL(result.upload_full_url || 'https://novac2c.cdn.weixin.qq.com/upload?' + new URLSearchParams({ encrypted_query_param: result.upload_param, filekey: filekey }));
                    if (url.protocol !== 'https:' || url.username || url.password || url.port || !(url.hostname === 'novac2c.cdn.weixin.qq.com' || url.hostname.endsWith('.cdn.weixin.qq.com')))
                        throw new Error('微信文件上传地址无效');
                    return [4 /*yield*/, fetch(url, { method: 'POST', redirect: 'error', signal: AbortSignal.any([signal, AbortSignal.timeout(40000)]), headers: { 'Content-Type': 'application/octet-stream' }, body: new Uint8Array(encrypted) })];
                case 2:
                    uploaded = _a.sent();
                    param = uploaded.headers.get('x-encrypted-param');
                    if (!uploaded.ok || !param)
                        throw new Error('微信文件上传失败');
                    return [2 /*return*/, { type: 4, file_item: { file_name: file.name, len: String(bytes.length), media: { encrypt_query_param: param, aes_key: Buffer.from(key.toString('hex')).toString('base64'), encrypt_type: 1 } } }];
            }
        });
    });
}
// Conservative payload budgets, including JSON escaping and presentation expansion.
function singleMessageBody(output, platform) {
    var budget = platform === 'feishu' ? 24000 : 3500;
    var size = function (value) { return Buffer.byteLength(JSON.stringify(platform === 'feishu' ? feishuPost(value) : { text: platform === 'weixin' ? readableMarkdown(value) : value }), 'utf8'); };
    if (size(output) <= budget)
        return { text: output, shortened: false };
    var notice = '\n\n正文较长，此处展示节选，完整内容请查看 .md 附件。';
    var prefix = '';
    for (var _i = 0, output_1 = output; _i < output_1.length; _i++) {
        var char = output_1[_i];
        if (size(prefix + char + notice) > budget)
            break;
        prefix += char;
    }
    var boundary = prefix.lastIndexOf('\n\n');
    if (boundary > prefix.length / 2)
        prefix = prefix.slice(0, boundary);
    return { text: prefix + notice, shortened: true };
}
