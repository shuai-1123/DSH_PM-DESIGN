"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.publishKeyMatches = publishKeyMatches;
exports.snapshotReferencesAttachment = snapshotReferencesAttachment;
exports.sendShareFile = sendShareFile;
exports.sendShareJson = sendShareJson;
var node_crypto_1 = require("node:crypto");
var node_zlib_1 = require("node:zlib");
/** Fixed-size digests avoid both length exceptions and prefix comparisons. */
function publishKeyMatches(candidate, expected) {
    return Boolean(candidate && expected) && (0, node_crypto_1.timingSafeEqual)((0, node_crypto_1.createHash)('sha256').update(candidate).digest(), (0, node_crypto_1.createHash)('sha256').update(expected).digest());
}
/** A snapshot never grants access to arbitrary live project attachments. */
function snapshotReferencesAttachment(payload, projectId, token, id) {
    var _a;
    if ((_a = payload.projectFiles) === null || _a === void 0 ? void 0 : _a.some(function (file) { return file.id === id; }))
        return true;
    var source = JSON.stringify([payload.documents, payload.scopes]);
    for (var _i = 0, _b = source.matchAll(/\/api\/(projects|share)\/([A-Za-z0-9_-]+)\/attachments\/([A-Za-z0-9_-]+)(?=\/|[?"'\s\\]|$)/g); _i < _b.length; _i++) {
        var match = _b[_i];
        if (match[3] === id && ((match[1] === 'projects' && match[2] === projectId) || (match[1] === 'share' && match[2] === token)))
            return true;
    }
    return false;
}
function sendShareFile(res, file, download) {
    if (download === void 0) { download = false; }
    var mime = String(file.mime || 'application/octet-stream').split(';')[0].trim().toLowerCase();
    if (mime === 'application/octet-stream') {
        var ext = file.filename.toLowerCase().split('.').pop() || '';
        var images = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', avif: 'image/avif', svg: 'image/svg+xml' };
        mime = images[ext] || mime;
    }
    var inline = /^(?:image\/(?:png|jpeg|gif|webp|avif|svg\+xml)|audio\/[a-z0-9.+-]+|video\/[a-z0-9.+-]+|application\/pdf)$/.test(mime);
    res.setHeader('Content-Type', inline ? mime : 'application/octet-stream');
    res.setHeader('Content-Disposition', "".concat(download || !inline ? 'attachment' : 'inline', "; filename*=UTF-8''").concat(encodeURIComponent(file.filename)));
    res.setHeader('X-Content-Type-Options', 'nosniff');
    // SVG remains renderable as an image; direct navigation cannot execute script,
    // submit forms or contact external origins. Also applies to mislabeled files.
    res.setHeader('Content-Security-Policy', "sandbox; default-src 'none'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'");
    res.setHeader('Referrer-Policy', 'no-referrer');
    // Revalidate through the enabled/expiry gate before returning 304. Never allow
    // a CDN to keep serving revoked content for a day.
    res.setHeader('Cache-Control', 'private, no-cache, must-revalidate');
    res.setHeader('ETag', "\"".concat((0, node_crypto_1.createHash)('sha256').update(file.bytes).digest('hex'), "\""));
    return res.send(file.bytes);
}
/** Serialize once; compression is async so large snapshots do not block I/O. */
function sendShareJson(req, res, payload) {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.vary('Accept-Encoding');
    var json = JSON.stringify(payload);
    if (Buffer.byteLength(json) < 1024 || req.acceptsEncodings('gzip') !== 'gzip') {
        res.send(json);
        return;
    }
    (0, node_zlib_1.gzip)(json, { level: node_zlib_1.constants.Z_BEST_SPEED }, function (error, compressed) {
        if (res.destroyed || res.writableEnded)
            return;
        if (error) {
            res.send(json);
            return;
        }
        res.setHeader('Content-Encoding', 'gzip');
        res.send(compressed);
    });
}
