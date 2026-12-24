"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GenerationPageCheckpoints = void 0;
/** Persist accepted page results independently of the short-lived whole-generation cache. */
var GenerationPageCheckpoints = /** @class */ (function () {
    function GenerationPageCheckpoints(db) {
        this.db = db;
        db.exec('CREATE TABLE IF NOT EXISTS generation_page_checkpoints(owner TEXT NOT NULL,context_key TEXT NOT NULL,page_key TEXT NOT NULL,content TEXT NOT NULL,updated_at INTEGER NOT NULL,PRIMARY KEY(owner,context_key,page_key))');
    }
    GenerationPageCheckpoints.prototype.cache = function (owner, context, page) {
        var _this = this;
        return {
            get: function () { var row = _this.db.prepare('SELECT content FROM generation_page_checkpoints WHERE owner=? AND context_key=? AND page_key=?').get(owner, context, page); return (row === null || row === void 0 ? void 0 : row.content) || null; },
            put: function (content) { if (Buffer.byteLength(content) > 2000000)
                throw Error('页面检查点超过 2 MB，请拆分页面'); _this.db.prepare('INSERT OR REPLACE INTO generation_page_checkpoints VALUES(?,?,?,?,?)').run(owner, context, page, content, Date.now()); },
            delete: function () { _this.db.prepare('DELETE FROM generation_page_checkpoints WHERE owner=? AND context_key=? AND page_key=?').run(owner, context, page); }
        };
    };
    return GenerationPageCheckpoints;
}());
exports.GenerationPageCheckpoints = GenerationPageCheckpoints;
