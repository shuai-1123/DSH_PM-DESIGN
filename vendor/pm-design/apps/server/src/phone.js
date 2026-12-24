"use strict";
/** 中国大陆手机号：1 开头第二位 3–9，共 11 位 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.normalizeChinaMobile = normalizeChinaMobile;
exports.isChinaMobile = isChinaMobile;
exports.assertChinaMobile = assertChinaMobile;
function normalizeChinaMobile(raw) {
    var s = String(raw || "")
        .trim()
        .replace(/[\s\-()]/g, "");
    if (s.startsWith("+86"))
        s = s.slice(3);
    else if (/^86\d{11}$/.test(s))
        s = s.slice(2);
    return s;
}
function isChinaMobile(raw) {
    return /^1[3-9]\d{9}$/.test(normalizeChinaMobile(raw));
}
function assertChinaMobile(raw) {
    var phone = normalizeChinaMobile(raw);
    if (!isChinaMobile(phone)) {
        throw new Error("请输入正确的中国大陆手机号");
    }
    return phone;
}
