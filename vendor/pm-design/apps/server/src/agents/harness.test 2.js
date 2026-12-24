"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g = Object.create((typeof Iterator === "function" ? Iterator : Object).prototype);
    return g.next = verb(0), g["throw"] = verb(1), g["return"] = verb(2), typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (g && (g = 0, op[0] && (_ = 0)), _) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
};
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
var strict_1 = require("node:assert/strict");
var node_fs_1 = require("node:fs");
var node_os_1 = require("node:os");
var node_path_1 = require("node:path");
var node_test_1 = require("node:test");
var harness_js_1 = require("./harness.js");
var prototypeWorkspace_js_1 = require("../prototypeWorkspace.js");
(0, node_test_1.test)('Harness reads only the configured key without executing dotenv content', function () {
    var dir = node_fs_1.default.mkdtempSync(node_path_1.default.join(node_os_1.default.tmpdir(), 'harness-env-test-'));
    var old = process.env.DEEPSEEK_API_KEY;
    delete process.env.DEEPSEEK_API_KEY;
    try {
        node_fs_1.default.writeFileSync(node_path_1.default.join(dir, '.env'), 'OTHER_SECRET=do-not-copy\nexport DEEPSEEK_API_KEY="test-key"\n');
        strict_1.default.deepEqual((0, harness_js_1.harnessEnvironment)(dir), { DEEPSEEK_API_KEY: 'test-key' });
        process.env.DEEPSEEK_API_KEY = 'environment-key';
        strict_1.default.deepEqual((0, harness_js_1.harnessEnvironment)(dir), {});
    }
    finally {
        if (old === undefined)
            delete process.env.DEEPSEEK_API_KEY;
        else
            process.env.DEEPSEEK_API_KEY = old;
        node_fs_1.default.rmSync(dir, { recursive: true, force: true });
    }
});
(0, node_test_1.test)('Harness reuses file-edit workspace and is independent of DeepSeek API', function () {
    strict_1.default.equal((0, harness_js_1.harnessWorkspace)('/tmp/explicit workspace'), '/tmp/explicit workspace');
    strict_1.default.equal((0, prototypeWorkspace_js_1.agentSupportsPrototypeSourceWorkspace)('harness'), true);
    strict_1.default.equal((0, prototypeWorkspace_js_1.agentSupportsPrototypeSourceWorkspace)('deepseek'), false);
});
(0, node_test_1.test)('cache detection ignores older incompatible CLI versions', function () {
    var home = node_fs_1.default.mkdtempSync(node_path_1.default.join(node_os_1.default.tmpdir(), 'harness-cache-test-'));
    try {
        var root = node_path_1.default.join(home, '.npm/_npx/test/node_modules');
        node_fs_1.default.mkdirSync(node_path_1.default.join(root, '@deepseek-ai/dsh'), { recursive: true });
        node_fs_1.default.mkdirSync(node_path_1.default.join(root, '.bin'));
        var bin = node_path_1.default.join(root, '.bin', process.platform === 'win32' ? 'dsh.cmd' : 'dsh');
        node_fs_1.default.writeFileSync(bin, '');
        var pkg = node_path_1.default.join(root, '@deepseek-ai/dsh/package.json');
        node_fs_1.default.writeFileSync(pkg, JSON.stringify({ version: '0.1.2-rc.1' }));
        strict_1.default.deepEqual((0, harness_js_1.findCachedHarness)(home), []);
        node_fs_1.default.writeFileSync(pkg, JSON.stringify({ version: '0.2.2-rc.1' }));
        strict_1.default.deepEqual((0, harness_js_1.findCachedHarness)(home), [bin]);
    }
    finally {
        node_fs_1.default.rmSync(home, { recursive: true, force: true });
    }
});
(0, node_test_1.test)('headless launch sends large prompts through stdin and writes the supplied workspace', function () { return __awaiter(void 0, void 0, void 0, function () {
    var spawnAgentProcess, loadAgentSettings, shouldUseAgentPromptStdin, dir, config, fake, child_1, output_1, closed_1, _a, _b;
    var _c, _d;
    return __generator(this, function (_e) {
        switch (_e.label) {
            case 0: return [4 /*yield*/, Promise.resolve().then(function () { return require('./spawn.js'); })];
            case 1:
                spawnAgentProcess = (_e.sent()).spawnAgentProcess;
                return [4 /*yield*/, Promise.resolve().then(function () { return require('./settings.js'); })];
            case 2:
                loadAgentSettings = (_e.sent()).loadAgentSettings;
                return [4 /*yield*/, Promise.resolve().then(function () { return require('./runner.js'); })];
            case 3:
                shouldUseAgentPromptStdin = (_e.sent()).shouldUseAgentPromptStdin;
                dir = node_fs_1.default.mkdtempSync(node_path_1.default.join(node_os_1.default.tmpdir(), 'harness-process-test-'));
                _e.label = 4;
            case 4:
                _e.trys.push([4, , 6, 7]);
                config = loadAgentSettings().harness;
                strict_1.default.deepEqual(config.args, ['--profile', 'headless', '--permission-mode', 'workspace-write', '--approval-policy', 'never']);
                strict_1.default.equal(shouldUseAgentPromptStdin({ agent: 'harness', configured: false }), true);
                node_fs_1.default.writeFileSync(node_path_1.default.join(dir, 'input.txt'), 'original');
                fake = node_path_1.default.join(dir, 'fake-cli.cjs');
                node_fs_1.default.writeFileSync(fake, "const fs=require('fs');let task='';process.stdin.on('data',c=>task+=c);process.stdin.on('end',()=>{if(!process.argv.includes('headless'))process.exit(2);fs.writeFileSync('output.txt',fs.readFileSync('input.txt','utf8')+':'+task.length);process.stdout.write('Completed');});");
                child_1 = spawnAgentProcess(process.execPath, __spreadArray([fake], config.args, true), { cwd: (0, harness_js_1.harnessWorkspace)(dir), stdio: ['pipe', 'pipe', 'pipe'] });
                output_1 = [];
                (_c = child_1.stdout) === null || _c === void 0 ? void 0 : _c.on('data', function (c) { return output_1.push(c); });
                closed_1 = new Promise(function (resolve, reject) { child_1.on('error', reject); child_1.on('close', resolve); });
                (_d = child_1.stdin) === null || _d === void 0 ? void 0 : _d.end('x'.repeat(100000));
                _b = (_a = strict_1.default).equal;
                return [4 /*yield*/, closed_1];
            case 5:
                _b.apply(_a, [_e.sent(), 0]);
                strict_1.default.equal(Buffer.concat(output_1).toString(), 'Completed');
                strict_1.default.equal(node_fs_1.default.readFileSync(node_path_1.default.join(dir, 'output.txt'), 'utf8'), 'original:100000');
                return [3 /*break*/, 7];
            case 6:
                node_fs_1.default.rmSync(dir, { recursive: true, force: true });
                return [7 /*endfinally*/];
            case 7: return [2 /*return*/];
        }
    });
}); });
