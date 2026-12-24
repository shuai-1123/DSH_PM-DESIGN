"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GenerationTimingStore = void 0;
/** Only bounded aggregate timing samples; no prompts, document text or credentials. */
var GenerationTimingStore = /** @class */ (function () {
    function GenerationTimingStore(db) {
        this.db = db;
        db.exec('CREATE TABLE IF NOT EXISTS generation_timing_samples(id INTEGER PRIMARY KEY,profile TEXT NOT NULL,phase TEXT NOT NULL,duration INTEGER NOT NULL,created_at INTEGER NOT NULL);CREATE INDEX IF NOT EXISTS generation_timing_profile ON generation_timing_samples(profile,phase,id)');
    }
    GenerationTimingStore.prototype.read = function (profile, phase) { return this.db.prepare('SELECT duration FROM generation_timing_samples WHERE profile=? AND phase=? ORDER BY id DESC LIMIT 20').all(profile, phase).map(function (row) { return row.duration; }); };
    GenerationTimingStore.prototype.record = function (profile, phase, duration) {
        var _this = this;
        if (!Number.isFinite(duration) || duration < 0)
            return;
        this.db.transaction(function () {
            _this.db.prepare('INSERT INTO generation_timing_samples(profile,phase,duration,created_at) VALUES(?,?,?,?)').run(profile, phase, Math.round(duration), Date.now());
            _this.db.prepare('DELETE FROM generation_timing_samples WHERE profile=? AND phase=? AND id NOT IN (SELECT id FROM generation_timing_samples WHERE profile=? AND phase=? ORDER BY id DESC LIMIT 20)').run(profile, phase, profile, phase);
            _this.db.prepare('DELETE FROM generation_timing_samples WHERE id NOT IN (SELECT id FROM generation_timing_samples ORDER BY id DESC LIMIT 10000)').run();
        })();
    };
    return GenerationTimingStore;
}());
exports.GenerationTimingStore = GenerationTimingStore;
