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
exports.stripAcceptedSeal = stripAcceptedSeal;
exports.hasAcceptedPrototypeSeal = hasAcceptedPrototypeSeal;
exports.prototypeContentDigest = prototypeContentDigest;
exports.assertAcceptedPrototype = assertAcceptedPrototype;
exports.sealPrototypeSource = sealPrototypeSource;
exports.normalizePrototypeForAcceptance = normalizePrototypeForAcceptance;
exports.preparePrototypeForPersistence = preparePrototypeForPersistence;
var prototypeNodeIdentity_js_1 = require("../../web/src/prototypeNodeIdentity.js");
var node_crypto_1 = require("node:crypto");
var prototypeSanitize_js_1 = require("./prototypeSanitize.js");
var prototypeDomReferences_js_1 = require("./prototypeDomReferences.js");
/** Content integrity only; never an authorization or permission token. */
var sealPattern = /\n?<!--pm-preview-accepted:v1:([a-f0-9]{64})-->/g;
function stripAcceptedSeal(content) { return content.replace(sealPattern, ''); }
function hasAcceptedPrototypeSeal(content) { var hits = __spreadArray([], content.matchAll(sealPattern), true); return hits.length === 1 && hits[0][1] === prototypeContentDigest(stripAcceptedSeal(content)); }
function prototypeContentDigest(content) { return (0, node_crypto_1.createHash)('sha256').update(content).digest('hex'); }
function assertAcceptedPrototype(content, digest) {
    if (digest && prototypeContentDigest(content) !== digest)
        throw new Error('原型在交互验收后发生变化，需要重新验收，正式原型保持不变');
}
/** Stamp already prepared source without running AI-output styling/repair again.
 * Callers must validate this exact candidate before committing it. */
function sealPrototypeSource(content) {
    var clean = stripAcceptedSeal(content);
    return clean + '\n<!--pm-preview-accepted:v1:' + prototypeContentDigest(clean) + '-->';
}
function normalizePrototypeForAcceptance(content, base) {
    if (base === void 0) { base = ''; }
    var original = stripAcceptedSeal((0, prototypeNodeIdentity_js_1.stampPrototypeNodeIds)((0, prototypeSanitize_js_1.sanitizePrototypeCandidateSource)(stripAcceptedSeal(content))).html);
    // Retain the existing AST-based missing-node protection; it never changes layout.
    var repaired = (0, prototypeDomReferences_js_1.repairRemovedPrototypeDomReferences)(base, original);
    if (repaired.remainingReasons.length)
        throw new Error(repaired.remainingReasons.join('；'));
    var clean = stripAcceptedSeal(repaired.html);
    return clean + '\n<!--pm-preview-accepted:v1:' + prototypeContentDigest(clean) + '-->';
}
/** Persistence must not rewrite bytes that were already checked in the preview. */
function preparePrototypeForPersistence(before, content, digest) {
    assertAcceptedPrototype(content, digest);
    var prepared = digest
        ? { html: content, remainingReasons: (0, prototypeDomReferences_js_1.validateRemovedPrototypeDomReferences)(before, content) }
        : (0, prototypeDomReferences_js_1.repairRemovedPrototypeDomReferences)(before, content);
    if (prepared.remainingReasons.length)
        throw new Error(prepared.remainingReasons.join('；'));
    assertAcceptedPrototype(prepared.html, digest);
    return prepared.html;
}
