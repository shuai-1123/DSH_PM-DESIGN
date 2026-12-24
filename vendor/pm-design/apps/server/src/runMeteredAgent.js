"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.runMeteredAgent = runMeteredAgent;
var node_crypto_1 = require("node:crypto");
var runner_js_1 = require("./agents/runner.js");
var settings_js_1 = require("./agents/settings.js");
var db_js_1 = require("./db.js");
var xiaopUsage_js_1 = require("./xiaopUsage.js");
var meteredGeneration_js_1 = require("./meteredGeneration.js");
function runMeteredAgent(options, userId, runId) {
    var _a;
    if (runId === void 0) { runId = (0, node_crypto_1.randomUUID)(); }
    var store;
    try {
        store = new xiaopUsage_js_1.XiaopUsageStore((0, db_js_1.getDb)());
    }
    catch (_b) {
        console.warn('[usage] ledger unavailable; generation continues');
        return (0, runner_js_1.runGeneration)(options);
    }
    return (0, meteredGeneration_js_1.meteredGeneration)({ store: store, userId: userId, runId: runId, model: options.agent === 'demo' ? 'demo' : (options.model || ((_a = (0, settings_js_1.loadAgentSettings)()[options.agent]) === null || _a === void 0 ? void 0 : _a.model) || "".concat(options.agent, "\uFF08\u672A\u62A5\u544A\u6A21\u578B\uFF09")),
        prompt: options.prompt, signal: options.signal, generate: function () { return (0, runner_js_1.runGeneration)(options); },
    });
}
