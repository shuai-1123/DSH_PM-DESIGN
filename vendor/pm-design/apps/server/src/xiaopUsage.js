"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.XiaopUsageStore = void 0;
exports.parseTokenUsage = parseTokenUsage;
exports.tokenWeight = tokenWeight;
var node_crypto_1 = require("node:crypto");
var count = function (value) { return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : null; };
function parseTokenUsage(raw) {
    var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k;
    if (!raw || typeof raw !== 'object')
        return null;
    var input = count((_a = raw.prompt_tokens) !== null && _a !== void 0 ? _a : raw.input_tokens), output = count((_b = raw.completion_tokens) !== null && _b !== void 0 ? _b : raw.output_tokens);
    var total = (_c = count(raw.total_tokens)) !== null && _c !== void 0 ? _c : (input !== null && output !== null ? input + output : null);
    if (input === null && output === null && total === null)
        return null;
    return { input: input, output: output, total: total, cached: count((_f = (_e = (_d = raw.prompt_tokens_details) === null || _d === void 0 ? void 0 : _d.cached_tokens) !== null && _e !== void 0 ? _e : raw.prompt_cache_hit_tokens) !== null && _f !== void 0 ? _f : (_g = raw.input_tokens_details) === null || _g === void 0 ? void 0 : _g.cached_tokens), reasoning: count((_j = (_h = raw.completion_tokens_details) === null || _h === void 0 ? void 0 : _h.reasoning_tokens) !== null && _j !== void 0 ? _j : (_k = raw.output_tokens_details) === null || _k === void 0 ? void 0 : _k.reasoning_tokens) };
}
// Fallback only: ASCII characters / 4, other code points / 1.5. Never billed as reported usage.
function tokenWeight(text) { var _a; var weight = 0; for (var _i = 0, text_1 = text; _i < text_1.length; _i++) {
    var char = text_1[_i];
    weight += ((_a = char.codePointAt(0)) !== null && _a !== void 0 ? _a : 0) < 128 ? 0.25 : 2 / 3;
} return weight; }
var XiaopUsageStore = /** @class */ (function () {
    function XiaopUsageStore(db) {
        this.db = db;
        db.exec("CREATE TABLE IF NOT EXISTS xiaop_token_usage(\n id TEXT PRIMARY KEY,owner TEXT NOT NULL,user_id TEXT NOT NULL,conversation_id TEXT,run_id TEXT,turn_id TEXT,purpose TEXT NOT NULL,model TEXT,\n input_tokens INTEGER,output_tokens INTEGER,total_tokens INTEGER,cached_tokens INTEGER,reasoning_tokens INTEGER,\n estimated_input_tokens INTEGER,estimated_output_tokens INTEGER,estimate_method TEXT NOT NULL DEFAULT 'chars-v1',\n usage_source TEXT NOT NULL DEFAULT 'unavailable',status TEXT NOT NULL DEFAULT 'pending',created_at INTEGER NOT NULL,finished_at INTEGER);\n CREATE INDEX IF NOT EXISTS xiaop_token_usage_owner_time ON xiaop_token_usage(owner,created_at);\n ");
        var columns = new Set(db.prepare('PRAGMA table_info(xiaop_token_usage)').all().map(function (row) { return row.name; }));
        for (var _i = 0, _a = Object.entries({ conversation_id: 'TEXT', run_id: 'TEXT', turn_id: 'TEXT', cached_tokens: 'INTEGER', reasoning_tokens: 'INTEGER', estimate_method: "TEXT NOT NULL DEFAULT 'chars-v1'" }); _i < _a.length; _i++) {
            var _b = _a[_i], name_1 = _b[0], type = _b[1];
            if (!columns.has(name_1))
                db.exec("ALTER TABLE xiaop_token_usage ADD COLUMN ".concat(name_1, " ").concat(type));
        }
        db.exec('CREATE INDEX IF NOT EXISTS xiaop_token_usage_owner_conversation ON xiaop_token_usage(owner,conversation_id)');
    }
    XiaopUsageStore.prototype.start = function (identity) { var _a, _b, _c; var id = (0, node_crypto_1.randomUUID)(); this.db.prepare("INSERT INTO xiaop_token_usage(id,owner,user_id,conversation_id,run_id,turn_id,purpose,created_at) VALUES(?,?,?,?,?,?,?,?)").run(id, identity.owner, identity.userId, (_a = identity.conversationId) !== null && _a !== void 0 ? _a : null, (_b = identity.runId) !== null && _b !== void 0 ? _b : null, (_c = identity.turnId) !== null && _c !== void 0 ? _c : null, identity.purpose, Date.now()); return id; };
    XiaopUsageStore.prototype.request = function (owner, id, model, input) { this.db.prepare('UPDATE xiaop_token_usage SET model=?,estimated_input_tokens=? WHERE owner=? AND id=?').run(model, input, owner, id); };
    XiaopUsageStore.prototype.report = function (owner, id, usage) { this.db.prepare("UPDATE xiaop_token_usage SET input_tokens=COALESCE(?,input_tokens),output_tokens=COALESCE(?,output_tokens),total_tokens=COALESCE(?,total_tokens),cached_tokens=COALESCE(?,cached_tokens),reasoning_tokens=COALESCE(?,reasoning_tokens) WHERE owner=? AND id=?").run(usage.input, usage.output, usage.total, usage.cached, usage.reasoning, owner, id); };
    XiaopUsageStore.prototype.finish = function (owner, id, status, output) { this.db.prepare("UPDATE xiaop_token_usage SET status=?,finished_at=?,estimated_output_tokens=?,total_tokens=COALESCE(total_tokens,input_tokens+output_tokens),usage_source=CASE WHEN input_tokens IS NOT NULL AND output_tokens IS NOT NULL THEN 'reported' WHEN input_tokens IS NOT NULL OR output_tokens IS NOT NULL OR total_tokens IS NOT NULL THEN 'partial' WHEN estimated_input_tokens IS NOT NULL THEN 'estimated' ELSE 'unavailable' END WHERE owner=? AND id=? AND status='pending'").run(status, Date.now(), output, owner, id); };
    XiaopUsageStore.prototype.summary = function (owner) {
        return this.db.prepare("SELECT COUNT(*) AS requests, SUM(CASE WHEN status='pending' THEN 1 ELSE 0 END) AS pending_requests,\n SUM(CASE WHEN usage_source='reported' THEN 1 ELSE 0 END) AS reported_requests,\n SUM(CASE WHEN usage_source='estimated' THEN 1 ELSE 0 END) AS estimated_requests,\n SUM(CASE WHEN usage_source='partial' THEN 1 ELSE 0 END) AS partial_requests,\n SUM(input_tokens) AS reported_input_tokens,SUM(output_tokens) AS reported_output_tokens,SUM(total_tokens) AS reported_total_tokens,\n SUM(CASE WHEN usage_source='estimated' THEN estimated_input_tokens ELSE NULL END) AS fallback_input_tokens,\n SUM(CASE WHEN usage_source='estimated' THEN estimated_output_tokens ELSE NULL END) AS fallback_output_tokens\n FROM xiaop_token_usage WHERE owner=?").get(owner);
    };
    return XiaopUsageStore;
}());
exports.XiaopUsageStore = XiaopUsageStore;
