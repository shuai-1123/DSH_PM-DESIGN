"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.stripPrdChangeLog = stripPrdChangeLog;
/** 兼容旧文档：历史版本曾把变更记录嵌入 PRD，读取和分享时统一剔除。 */
var BLOCK = /<!-- pm-prd-change-log:start -->[\s\S]*?<!-- pm-prd-change-log:end -->/g;
function stripPrdChangeLog(markdown) {
    return markdown.replace(BLOCK, '').trimEnd();
}
