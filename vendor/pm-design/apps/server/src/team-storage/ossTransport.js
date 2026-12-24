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
exports.ossRequest = void 0;
exports.validateOssConfig = validateOssConfig;
exports.signOssRequest = signOssRequest;
exports.objectStorageAddressAllowed = objectStorageAddressAllowed;
exports.objectStorageRequestError = objectStorageRequestError;
var cosSigner_js_1 = require("./cosSigner.js");
var node_crypto_1 = require("node:crypto");
var node_https_1 = require("node:https");
var promises_1 = require("node:dns/promises");
var node_net_1 = require("node:net");
var invalid = function (message) { throw Object.assign(new Error(message), { status: 400 }); };
function validateOssConfig(input, previous) {
    var _a, _b, _c;
    if (!input || typeof input !== 'object' || Array.isArray(input))
        invalid('对象存储配置无效');
    var provider = (_a = input.provider) !== null && _a !== void 0 ? _a : 'oss';
    if (!['oss', 'cos'].includes(provider))
        invalid('对象存储类型无效');
    var cos = provider === 'cos';
    var bucket = String(input.bucket || '').trim(), region = String(input.region || '').trim();
    if (cos && !/^[a-z0-9][a-z0-9-]{0,49}-[0-9]{5,20}$/.test(bucket))
        invalid('COS Bucket 需包含 APPID 后缀，例如 examplebucket-1250000000');
    if (!cos && !/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(bucket))
        invalid('Bucket 应为 3–63 位小写字母、数字或短横线，不含域名');
    if (!/^[a-z][a-z0-9]*(?:-[a-z0-9]+)+$/.test(region) || region.length > 64)
        invalid(cos ? 'Region 格式无效，例如 ap-guangzhou' : 'Region 格式无效，例如 cn-hangzhou');
    var expected = cos ? "https://".concat(bucket, ".cos.").concat(region, ".myqcloud.com") : "https://oss-".concat(region, ".aliyuncs.com");
    var endpoint = String(input.endpoint || expected).trim().replace(/\/$/, '');
    if (endpoint !== expected)
        invalid(cos ? '请填写与 Bucket、Region 一致的腾讯云 COS HTTPS 域名，例如 https://examplebucket-1250000000.cos.ap-guangzhou.myqcloud.com' : '请填写与 Region 一致的阿里云 OSS 公网 Endpoint，不含 Bucket');
    var prefix = String((_b = input.prefix) !== null && _b !== void 0 ? _b : 'pm-design').trim().replace(/^\/+|\/+$/g, '');
    if (!prefix || prefix.length > 200 || !/^[A-Za-z0-9/_-]+$/.test(prefix) || prefix.split('/').some(function (part) { return !part || part === '.' || part === '..'; }))
        invalid('目录前缀只能包含字母、数字、短横线、下划线和单个斜杠');
    var accessKeyId = String(input.accessKeyId || '').trim();
    if (!/^[A-Za-z0-9]{8,128}$/.test(accessKeyId))
        invalid(cos ? 'SecretId 格式无效' : 'AccessKey ID 格式无效');
    var sameIdentity = previous && ((_c = previous.provider) !== null && _c !== void 0 ? _c : 'oss') === provider && previous.bucket === bucket && previous.region === region && previous.accessKeyId === accessKeyId;
    var accessKeySecret = String(input.accessKeySecret || '').trim() || (sameIdentity ? previous.accessKeySecret : '');
    if (!accessKeySecret || accessKeySecret.length > 256 || /[\r\n]/.test(accessKeySecret))
        invalid(cos ? '请填写 SecretKey；更换存储类型、Bucket、Region 或 SecretId 时需重新填写' : '请填写 AccessKey Secret；更换存储类型、Bucket、Region 或 AccessKey ID 时需重新填写');
    return { provider: provider, bucket: bucket, region: region, endpoint: endpoint, prefix: prefix, accessKeyId: accessKeyId, accessKeySecret: accessKeySecret };
}
var hash = function (s) { return (0, node_crypto_1.createHash)('sha256').update(s).digest('hex'); };
var hmac = function (key, s) { return (0, node_crypto_1.createHmac)('sha256', key).update(s).digest(); };
var encode = function (s) { return encodeURIComponent(s).replace(/[!'()*]/g, function (c) { return '%' + c.charCodeAt(0).toString(16).toUpperCase(); }); };
/** OSS V4 uses /bucket/key as its canonical URI, even for virtual-host requests. */
function signOssRequest(config, key, method, date, extraHeaders) {
    if (date === void 0) { date = new Date(); }
    if (extraHeaders === void 0) { extraHeaders = {}; }
    if (key.startsWith('/') || key.split('/').some(function (part) { return !part || part === '.' || part === '..'; }))
        throw new Error('无效的 OSS 对象路径');
    var stamp = date.toISOString().replace(/[:-]|\.\d{3}/g, ''), day = stamp.slice(0, 8), scope = "".concat(day, "/").concat(config.region, "/oss/aliyun_v4_request");
    var headers = __assign(__assign({ 'content-type': 'application/octet-stream' }, extraHeaders), { 'x-oss-date': stamp, 'x-oss-content-sha256': 'UNSIGNED-PAYLOAD' });
    var additional = Object.keys(headers).filter(function (k) { return !['content-type', 'content-md5'].includes(k) && !k.startsWith('x-oss-'); }).sort().join(';');
    var canonicalHeaders = Object.keys(headers).sort().map(function (k) { return "".concat(k.toLowerCase(), ":").concat(headers[k].trim(), "\n"); }).join('');
    var canonical = [method, '/' + __spreadArray([config.bucket], key.split('/'), true).map(encode).join('/'), '', canonicalHeaders, additional, 'UNSIGNED-PAYLOAD'].join('\n');
    var signingKey = hmac(hmac(hmac(hmac('aliyun_v4' + config.accessKeySecret, day), config.region), 'oss'), 'aliyun_v4_request');
    var signature = hmac(signingKey, ['OSS4-HMAC-SHA256', stamp, scope, hash(canonical)].join('\n')).toString('hex');
    headers.Authorization = "OSS4-HMAC-SHA256 Credential=".concat(config.accessKeyId, "/").concat(scope, ", ").concat(additional ? 'AdditionalHeaders=' + additional + ', ' : '', "Signature=").concat(signature);
    return { url: "https://".concat(config.bucket, ".oss-").concat(config.region, ".aliyuncs.com/").concat(key.split('/').map(encode).join('/')), headers: headers, canonical: canonical, signature: signature };
}
function publicIPv4(address) { var _a = address.split('.').map(Number), a = _a[0], b = _a[1], c = _a[2]; return a > 0 && a < 224 && a !== 10 && a !== 127 && !(a === 169 && b === 254) && !(a === 172 && b >= 16 && b <= 31) && !(a === 192 && (b === 168 || b === 0 || b === 2)) && !(a === 100 && b >= 64 && b <= 127) && !(a === 198 && (b === 18 || b === 19 || b === 51 && c === 100)) && !(a === 203 && b === 0 && c === 113); }
/** COS VPC smart DNS uses this documented VIP. Permit it only for the validated
 * standard COS bucket hostname; keep TLS verification, DNS pinning and no redirects.
 * https://cloud.tencent.com/document/product/436/31315
 */
function objectStorageAddressAllowed(config, hostname, address) {
    validateOssConfig(config);
    var cos = config.provider === 'cos';
    var expected = cos ? "".concat(config.bucket, ".cos.").concat(config.region, ".myqcloud.com") : "".concat(config.bucket, ".oss-").concat(config.region, ".aliyuncs.com");
    if (hostname !== expected || (0, node_net_1.isIP)(address) !== 4)
        return false;
    return publicIPv4(address) || cos && address === '169.254.0.47';
}
/** Keep public failure details and an HTTP status; never expose response bodies or credentials. */
function objectStorageRequestError(provider, status, dns) {
    if (dns === void 0) { dns = false; }
    var label = provider === 'cos' ? 'COS' : 'OSS';
    var message = dns ? "".concat(label, " \u57DF\u540D\u89E3\u6790\u5931\u8D25\uFF0C\u8BF7\u68C0\u67E5 Bucket\u3001Region \u548C\u670D\u52A1\u5668 DNS") :
        status === 403 ? "".concat(label, " \u62D2\u7EDD\u8BBF\u95EE\uFF0C\u8BF7\u68C0\u67E5\u8BBF\u95EE\u5BC6\u94A5\u548C Bucket \u8BFB\u5199\u5220\u9664\u6743\u9650") :
            status === 404 ? "".concat(label, " Bucket \u6216\u5BF9\u8C61\u4E0D\u5B58\u5728\uFF0C\u8BF7\u68C0\u67E5 Bucket \u548C Region") :
                status ? "".concat(label, " \u8BF7\u6C42\u5931\u8D25\uFF08HTTP ").concat(status, "\uFF09\uFF0C\u8BF7\u68C0\u67E5\u5B58\u50A8\u914D\u7F6E\u548C\u670D\u52A1\u72B6\u6001") :
                    "".concat(label, " \u7F51\u7EDC\u8BF7\u6C42\u5931\u8D25\uFF0C\u8BF7\u68C0\u67E5\u56E2\u961F\u670D\u52A1\u5668\u51FA\u7AD9\u7F51\u7EDC\u548C Bucket \u533A\u57DF");
    return Object.assign(new Error(message), { status: status && status >= 400 && status <= 599 ? status : 502 });
}
var ossRequest = function (config, key, method, body) { return __awaiter(void 0, void 0, void 0, function () {
    var label, signed, target, addresses, _a, address, attempt, error_1, e;
    return __generator(this, function (_b) {
        switch (_b.label) {
            case 0:
                // Whitelist before DNS; pin the approved address while retaining TLS hostname validation.
                validateOssConfig(config);
                label = config.provider === 'cos' ? 'COS' : 'OSS';
                signed = (config.provider === 'cos' ? cosSigner_js_1.signCosRequest : signOssRequest)(config, key, method), target = new URL(signed.url);
                _b.label = 1;
            case 1:
                _b.trys.push([1, 3, , 4]);
                return [4 /*yield*/, (0, promises_1.lookup)(target.hostname, { all: true, family: 4 })];
            case 2:
                addresses = _b.sent();
                return [3 /*break*/, 4];
            case 3:
                _a = _b.sent();
                throw objectStorageRequestError(config.provider || 'oss', undefined, true);
            case 4:
                if (!addresses.length || addresses.some(function (a) { return !objectStorageAddressAllowed(config, target.hostname, a.address); }))
                    throw Object.assign(new Error("".concat(label, " Endpoint \u89E3\u6790\u5230\u4E0D\u5141\u8BB8\u8BBF\u95EE\u7684\u5730\u5740\uFF0C\u8BF7\u68C0\u67E5 DNS \u6216\u8054\u7CFB\u7BA1\u7406\u5458")), { status: 502 });
                address = addresses[0].address;
                attempt = 0;
                _b.label = 5;
            case 5:
                if (!(attempt < 2)) return [3 /*break*/, 11];
                _b.label = 6;
            case 6:
                _b.trys.push([6, 8, , 10]);
                return [4 /*yield*/, new Promise(function (resolve, reject) {
                        var request = (0, node_https_1.request)(target, { method: method, headers: __assign(__assign({}, signed.headers), (body ? { 'content-length': String(body.length) } : {})), signal: AbortSignal.timeout(15000), lookup: (function (_host, opts, callback) { return (opts === null || opts === void 0 ? void 0 : opts.all) ? callback(null, [{ address: address, family: 4 }]) : callback(null, address, 4); }) }, function (response) {
                            var status = response.statusCode || 0;
                            if (status < 200 || status >= 300) {
                                response.resume();
                                reject(Object.assign(new Error(status === 403 ? "".concat(label, " \u62D2\u7EDD\u8BBF\u95EE\uFF0C\u8BF7\u68C0\u67E5\u8BBF\u95EE\u5BC6\u94A5\u548C Bucket \u8BFB\u5199\u5220\u9664\u6743\u9650") : status === 404 ? "".concat(label, " Bucket \u6216\u5BF9\u8C61\u4E0D\u5B58\u5728\uFF0C\u8BF7\u68C0\u67E5\u914D\u7F6E") : "".concat(label, " \u8BF7\u6C42\u5931\u8D25\uFF08HTTP ").concat(status, "\uFF09")), { status: status, retryable: [408, 429, 500, 502, 503, 504].includes(status) }));
                                return;
                            }
                            var chunks = [];
                            var size = 0;
                            response.on('data', function (chunk) { size += chunk.length; if (size > 64 * 1024 * 1024) {
                                request.destroy(new Error("".concat(label, " \u54CD\u5E94\u8D85\u8FC7 64 MB")));
                                return;
                            } chunks.push(chunk); });
                            response.on('error', reject);
                            response.on('end', function () { return resolve(Buffer.concat(chunks)); });
                        });
                        request.on('error', reject);
                        request.end(method === 'PUT' ? body : undefined);
                    })];
            case 7: return [2 /*return*/, _b.sent()];
            case 8:
                error_1 = _b.sent();
                e = error_1;
                if (method === 'DELETE' && e.status === 404)
                    return [2 /*return*/, Buffer.alloc(0)];
                if (attempt === 1 || e.status && !e.retryable)
                    throw objectStorageRequestError(config.provider || 'oss', e.status);
                return [4 /*yield*/, new Promise(function (resolve) { return setTimeout(resolve, 200); })];
            case 9:
                _b.sent();
                return [3 /*break*/, 10];
            case 10:
                attempt++;
                return [3 /*break*/, 5];
            case 11: throw objectStorageRequestError(config.provider || 'oss');
        }
    });
}); };
exports.ossRequest = ossRequest;
