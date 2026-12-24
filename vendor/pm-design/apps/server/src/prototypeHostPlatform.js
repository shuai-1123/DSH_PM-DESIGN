"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.platformBindingsFromJson = platformBindingsFromJson;
exports.prepareHostPlatformWrite = prepareHostPlatformWrite;
var prototypePlatformSource_1 = require("../../shared/prototypePlatformSource");
var prototypeAcceptedContent_1 = require("./prototypeAcceptedContent");
function platformBindingsFromJson(source) {
    try {
        var data = JSON.parse(source || '[]');
        var rows = Array.isArray(data) ? data : data && Array.isArray(data.bindings) ? data.bindings : [];
        return rows.filter(function (row) { return Boolean(row) && typeof row === 'object'; });
    }
    catch (_a) {
        return [];
    }
}
/** Validate the accepted business bytes first. Only host-owned platform metadata
 * may be added afterwards; refresh its integrity seal without changing business code. */
function prepareHostPlatformWrite(content, digest, bindings) {
    (0, prototypeAcceptedContent_1.assertAcceptedPrototype)(content, digest);
    var stamped = (0, prototypePlatformSource_1.stampBoundPrototypePlatforms)(content, bindings);
    if (stamped === content)
        return { content: content, acceptedPrototypeDigest: digest };
    var next = (0, prototypeAcceptedContent_1.hasAcceptedPrototypeSeal)(content) ? (0, prototypeAcceptedContent_1.sealPrototypeSource)(stamped) : stamped;
    return { content: next, acceptedPrototypeDigest: digest ? (0, prototypeAcceptedContent_1.prototypeContentDigest)(next) : undefined };
}
