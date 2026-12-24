"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OPENCLAW_PROGRESS_PRELOAD = void 0;
exports.openClawProgressEnv = openClawProgressEnv;
exports.openClawLocalProgressArgs = openClawLocalProgressArgs;
var node_fs_1 = require("node:fs");
var node_path_1 = require("node:path");
var node_url_1 = require("node:url");
var config_js_1 = require("../config.js");
/** Subscribe inside the isolated CLI process through OpenClaw's exported SDK. */
exports.OPENCLAW_PROGRESS_PRELOAD = "\nconst main = process.argv[1] || '';\nif (process.env.PM_DESIGN_OPENCLAW_PROGRESS_SDK && (main === process.env.PM_DESIGN_OPENCLAW_PROGRESS_ENTRY || main.startsWith(process.env.PM_DESIGN_OPENCLAW_PROGRESS_ROOT))) {\n  try {\n    const sdk = await import(process.env.PM_DESIGN_OPENCLAW_PROGRESS_SDK);\n    if (typeof sdk.onAgentEvent === 'function') {\n      let owner;\n      sdk.onAgentEvent(event => {\n        if (!event || !['tool','assistant','reasoning','lifecycle'].includes(event.stream)) return;\n        if (typeof event.runId !== 'string') return;\n        owner ||= event.runId;\n        if (event.runId !== owner) return;\n        const raw = event.data || {};\n        const data = event.stream === 'tool'\n          ? {phase:raw.phase,name:raw.name,toolCallId:raw.toolCallId,isError:raw.isError}\n          : event.stream === 'lifecycle'\n            ? {phase:raw.phase}\n            : {text:raw.text,delta:raw.delta};\n        process.stdout.write(JSON.stringify({stream:event.stream,data}) + '\\n');\n      });\n    }\n  } catch { process.stderr.write('[pm-openclaw-progress] SDK initialization unavailable\\n'); }\n}\n";
function openClawProgressEnv(command, args, dataDir) {
    var _a;
    if (dataDir === void 0) { dataDir = config_js_1.DATA_DIR; }
    if (!args.includes('exec') && !args.includes('--local'))
        return {};
    try {
        var dir = node_path_1.default.dirname(node_fs_1.default.realpathSync(command));
        for (var level = 0; level < 5; level++, dir = node_path_1.default.dirname(dir)) {
            var manifest = node_path_1.default.join(dir, 'package.json');
            if (!node_fs_1.default.existsSync(manifest))
                continue;
            var pkg = JSON.parse(node_fs_1.default.readFileSync(manifest, 'utf8'));
            if (pkg.name !== 'openclaw')
                continue;
            var entry = (_a = pkg.exports) === null || _a === void 0 ? void 0 : _a['./plugin-sdk/agent-harness-runtime'];
            var target = typeof entry === 'string' ? entry : (entry === null || entry === void 0 ? void 0 : entry.default) || (entry === null || entry === void 0 ? void 0 : entry.import);
            if (typeof target !== 'string')
                return {};
            var sdk = node_path_1.default.resolve(dir, target);
            if (!sdk.startsWith(dir + node_path_1.default.sep) || !node_fs_1.default.existsSync(sdk))
                return {};
            var root = node_path_1.default.join(dataDir, 'runtime-bridges');
            node_fs_1.default.mkdirSync(root, { recursive: true });
            var preload = node_path_1.default.join(root, 'openclaw-progress.mjs');
            if (!node_fs_1.default.existsSync(preload) || node_fs_1.default.readFileSync(preload, 'utf8') !== exports.OPENCLAW_PROGRESS_PRELOAD)
                node_fs_1.default.writeFileSync(preload, exports.OPENCLAW_PROGRESS_PRELOAD, { mode: 384 });
            return {
                NODE_OPTIONS: [process.env.NODE_OPTIONS || '', '--import=' + (0, node_url_1.pathToFileURL)(preload).href].filter(Boolean).join(' '),
                PM_DESIGN_OPENCLAW_PROGRESS_SDK: (0, node_url_1.pathToFileURL)(sdk).href,
                PM_DESIGN_OPENCLAW_PROGRESS_ENTRY: command,
                PM_DESIGN_OPENCLAW_PROGRESS_ROOT: dir + node_path_1.default.sep,
            };
        }
    }
    catch (_b) { }
    return {};
}
/** Progress collection must never change execution mode: modern OpenClaw rejects
 * embedded --local while a Gateway owns the same state directory. Preserve explicit
 * user arguments; SDK progress remains available for isolated exec/local runs. */
function openClawLocalProgressArgs(_command, args, _configPath, _dataDir) {
    if (_dataDir === void 0) { _dataDir = config_js_1.DATA_DIR; }
    return args;
}
