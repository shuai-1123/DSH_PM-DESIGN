"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GenerationArtifactCache = void 0;
exports.generationCacheKey = generationCacheKey;
var node_crypto_1 = require("node:crypto");
var MAX_BYTES = 2000000, TTL = 30 * 60000;
function generationCacheKey(identity) { return (0, node_crypto_1.createHash)('sha256').update(JSON.stringify(['validated-prototype-v1', identity])).digest('hex'); }
/** Exact context keys; never cache CLI execution, errors, partial streams or credentials. */
var GenerationArtifactCache = /** @class */ (function () {
    function GenerationArtifactCache(db) {
        this.db = db;
        db.exec('CREATE TABLE IF NOT EXISTS generation_artifact_cache(owner TEXT NOT NULL,cache_key TEXT NOT NULL,content TEXT NOT NULL,created_at INTEGER NOT NULL,PRIMARY KEY(owner,cache_key))');
    }
    GenerationArtifactCache.prototype.get = function (owner, key, now) {
        if (now === void 0) { now = Date.now(); }
        var row = this.db.prepare('SELECT content FROM generation_artifact_cache WHERE owner=? AND cache_key=? AND created_at>?').get(owner, key, now - TTL);
        return (row === null || row === void 0 ? void 0 : row.content) || null;
    };
    GenerationArtifactCache.prototype.delete = function (owner, key) { this.db.prepare('DELETE FROM generation_artifact_cache WHERE owner=? AND cache_key=?').run(owner, key); };
    GenerationArtifactCache.prototype.put = function (owner, key, content, now) {
        var _this = this;
        if (now === void 0) { now = Date.now(); }
        if (Buffer.byteLength(content) > MAX_BYTES)
            return;
        this.db.transaction(function () {
            _this.db.prepare('DELETE FROM generation_artifact_cache WHERE created_at<=?').run(now - TTL);
            _this.db.prepare('INSERT OR REPLACE INTO generation_artifact_cache VALUES(?,?,?,?)').run(owner, key, content, now);
            _this.db.prepare('DELETE FROM generation_artifact_cache WHERE rowid NOT IN (SELECT rowid FROM generation_artifact_cache ORDER BY created_at DESC,rowid DESC LIMIT 32)').run();
        })();
    };
    return GenerationArtifactCache;
}());
exports.GenerationArtifactCache = GenerationArtifactCache;
