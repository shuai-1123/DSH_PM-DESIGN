"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.likeValue = exports.pageInfo = void 0;
exports.pagination = pagination;
function pagination(query, defaultSize) {
    if (defaultSize === void 0) { defaultSize = 50; }
    var integer = function (value, fallback) { if (value === undefined)
        return fallback; var text = String(value); if (!/^\d+$/.test(text) || !Number.isSafeInteger(Number(text)) || Number(text) < 1)
        throw Object.assign(new Error('分页参数无效'), { status: 400 }); return Number(text); };
    var page = integer(query.page, 1), pageSize = Math.min(integer(query.pageSize, defaultSize), 100), offset = (page - 1) * pageSize;
    if (!Number.isSafeInteger(offset))
        throw Object.assign(new Error('分页参数过大'), { status: 400 });
    return { page: page, pageSize: pageSize, offset: offset, q: String(query.q || '').trim().slice(0, 200) };
}
var pageInfo = function (page, pageSize, total) { return ({ page: page, pageSize: pageSize, total: total, hasMore: page * pageSize < total }); };
exports.pageInfo = pageInfo;
var likeValue = function (q) { return '%' + q.replace(/[\\%_]/g, function (character) { return '\\' + character; }) + '%'; };
exports.likeValue = likeValue;
