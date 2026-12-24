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
Object.defineProperty(exports, "__esModule", { value: true });
exports.signCosRequest = signCosRequest;
var node_crypto_1 = require("node:crypto");
var encode = function (s) { return encodeURIComponent(s).replace(/[!'()*]/g, function (c) { return '%' + c.charCodeAt(0).toString(16).toUpperCase(); }); };
/** Tencent COS XML Authorization: https://cloud.tencent.com/document/product/436/7778 */
function signCosRequest(config, key, method, date, extraHeaders, duration) {
    if (date === void 0) { date = new Date(); }
    if (extraHeaders === void 0) { extraHeaders = {}; }
    if (duration === void 0) { duration = 300; }
    if (key.startsWith('/') || /[\\\r\n]/.test(key) || key.split('/').some(function (part) { return !part || part === '.' || part === '..'; }))
        throw new Error('无效的 COS 对象路径');
    var host = "".concat(config.bucket, ".cos.").concat(config.region, ".myqcloud.com");
    var start = Math.floor(date.getTime() / 1000), keyTime = "".concat(start, ";").concat(start + duration);
    var headers = __assign(__assign({ 'content-type': 'application/octet-stream' }, Object.fromEntries(Object.entries(extraHeaders).map(function (_a) {
        var k = _a[0], v = _a[1];
        return [k.toLowerCase(), v];
    }))), { host: host });
    var keys = Object.keys(headers).sort();
    var canonical = "".concat(method.toLowerCase(), "\n/").concat(key, "\n\n").concat(keys.map(function (k) { return "".concat(encode(k).toLowerCase(), "=").concat(encode(headers[k])); }).join('&'), "\n");
    var stringToSign = "sha1\n".concat(keyTime, "\n").concat((0, node_crypto_1.createHash)('sha1').update(canonical).digest('hex'), "\n");
    var signKey = (0, node_crypto_1.createHmac)('sha1', config.accessKeySecret).update(keyTime).digest('hex');
    var signature = (0, node_crypto_1.createHmac)('sha1', signKey).update(stringToSign).digest('hex');
    headers.Authorization = "q-sign-algorithm=sha1&q-ak=".concat(config.accessKeyId, "&q-sign-time=").concat(keyTime, "&q-key-time=").concat(keyTime, "&q-header-list=").concat(keys.join(';'), "&q-url-param-list=&q-signature=").concat(signature);
    return { url: "https://".concat(host, "/").concat(key.split('/').map(encode).join('/')), headers: headers, canonical: canonical, signature: signature };
}
