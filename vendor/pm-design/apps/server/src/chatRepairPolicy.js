"use strict";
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
exports.isExpiredAgentSessionError = isExpiredAgentSessionError;
exports.mergeChatRepairDeliveries = mergeChatRepairDeliveries;
var documents_js_1 = require("./documents.js");
var prototypeOperations_js_1 = require("./prototypeOperations.js");
/** Authentication, billing, transport and process failures cannot be fixed by forgetting a session. */
function isExpiredAgentSessionError(error) {
    var message = error instanceof Error ? error.message : String(error);
    if (/401|403|402|429|insufficient.balance|unauthori[sz]ed|rate.limit|timed? ?out|timeout|ECONN|ENOTFOUND|network|余额|超时|限流/i.test(message))
        return false;
    return /(?:session|conversation|thread|会话)[^\n]{0,100}(?:expired|not found|does not exist|invalid|unknown|过期|不存在|无效)|(?:invalid|unknown|expired)[ -](?:session|conversation|thread)|no (?:such )?session/i.test(message);
}
/** A correction only owns missing documents; already accepted artifacts survive unchanged. */
function mergeChatRepairDeliveries(previous, repair, missing) {
    var wanted = new Set(missing);
    var preserved = new Map((0, documents_js_1.parseArtifactBlocks)(previous).filter(function (block) { return !wanted.has(block.type); }).map(function (block) { return [block.type, block]; }));
    var types = ['prototype', 'prd', 'requirements', 'prototype-operations'];
    var allowed = new Set(missing);
    if (wanted.has('prototype'))
        allowed.add('prototype-operations');
    var fresh = (0, documents_js_1.stripArtifactBlocksByType)(repair, types.filter(function (type) { return !allowed.has(type); })).text;
    var prior = __spreadArray([], preserved.values(), true).map(function (block) { return "<artifact type=\"".concat(block.type, "\">\n").concat(block.content, "\n</artifact>"); });
    if (!wanted.has('prototype')) {
        var operations = (0, prototypeOperations_js_1.parsePrototypeOperationEnvelope)(previous);
        if (operations === null || operations === void 0 ? void 0 : operations.ok)
            prior.push("<artifact type=\"prototype-operations\">".concat(JSON.stringify(operations.envelope), "</artifact>"));
    }
    return __spreadArray([fresh], prior, true).filter(Boolean).join('\n\n');
}
