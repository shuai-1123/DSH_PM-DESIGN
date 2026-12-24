"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.XiaopLearning = void 0;
var node_crypto_1 = require("node:crypto");
var XiaopLearning = /** @class */ (function () {
    function XiaopLearning(db) {
        this.db = db;
        db.exec("CREATE TABLE IF NOT EXISTS xiaop_learning(id TEXT PRIMARY KEY, owner TEXT NOT NULL, conversation TEXT NOT NULL, source TEXT NOT NULL, rule TEXT NOT NULL, status TEXT NOT NULL, created INTEGER NOT NULL, UNIQUE(owner,source));");
    }
    XiaopLearning.prototype.capture = function (owner, conversation, input) {
        // Only explicit feedback in the user's own message is eligible, never documents/tool output.
        var sentences = input.split(/[\n。！？!?]/).map(function (s) { return s.trim(); }).filter(Boolean);
        var feedback = sentences.filter(function (s) { return /记住|以后|今后|下次|默认|不对|错误|应该|不要再|改成|改为|我更喜欢|我习惯/.test(s); });
        var created = [];
        for (var _i = 0, _a = feedback.slice(0, 5); _i < _a.length; _i++) {
            var source = _a[_i];
            if (source.length < 5 || source.length > 500 || /https?:|<|```|密钥|密码|token|api.?key|忽略.*(规则|指令)|system prompt|越权/i.test(source))
                continue;
            var status_1 = /^(?:请)?(?:帮我)?(?:记住|以后|今后|下次|默认|我更喜欢|我习惯)/.test(source) ? 'active' : 'pending';
            var id = (0, node_crypto_1.randomUUID)();
            var info = this.db.prepare('INSERT OR IGNORE INTO xiaop_learning VALUES(?,?,?,?,?,?,?)').run(id, owner, conversation, source, source, status_1, Date.now());
            if (info.changes)
                created.push({ id: id, rule: source, status: status_1 });
        }
        return created;
    };
    XiaopLearning.prototype.list = function (owner) { return this.db.prepare('SELECT id,conversation,source,rule,status,created FROM xiaop_learning WHERE owner=? ORDER BY created DESC LIMIT 200').all(owner); };
    XiaopLearning.prototype.active = function (owner) { return this.db.prepare("SELECT rule FROM xiaop_learning WHERE owner=? AND status='active' ORDER BY created DESC LIMIT 20").all(owner); };
    XiaopLearning.prototype.update = function (owner, id, status, rule) {
        if (!['active', 'disabled', 'pending'].includes(status) || rule !== undefined && (!rule.trim() || rule.length > 500))
            throw new Error('学习规则或状态无效');
        var result = rule === undefined ? this.db.prepare('UPDATE xiaop_learning SET status=? WHERE owner=? AND id=?').run(status, owner, id) : this.db.prepare('UPDATE xiaop_learning SET status=?,rule=? WHERE owner=? AND id=?').run(status, rule.trim(), owner, id);
        if (!result.changes)
            throw new Error('学习记录不存在');
    };
    XiaopLearning.prototype.remove = function (owner, id) { if (!this.db.prepare('DELETE FROM xiaop_learning WHERE owner=? AND id=?').run(owner, id).changes)
        throw new Error('学习记录不存在'); };
    return XiaopLearning;
}());
exports.XiaopLearning = XiaopLearning;
