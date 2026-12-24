"use strict";
var __assign = (this && this.__assign) || function () {
    __assign = Object.assign || function(t) {
        for (var s, i = 1, n = arguments.length; i < n; i++) {
            s = arguments[i];
            for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p))
                t[p] = s[p];
        }
        return t;
    };
    return __assign.apply(this, arguments);
};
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
Object.defineProperty(exports, "__esModule", { value: true });
exports.PlaywrightMcpClient = void 0;
exports.mcpJson = mcpJson;
var node_child_process_1 = require("node:child_process");
var node_fs_1 = require("node:fs");
var node_os_1 = require("node:os");
var node_path_1 = require("node:path");
/** Each requirement conversation owns one stdio MCP process and one extension client. */
var PlaywrightMcpClient = /** @class */ (function () {
    function PlaywrightMcpClient(name, cli) {
        if (cli === void 0) { cli = process.env.PM_DESIGN_PLAYWRIGHT_MCP_CLI || ''; }
        this.name = name;
        this.cli = cli;
        this.sequence = 0;
        this.buffer = '';
        this.pending = new Map();
        this.closed = false;
        this.directory = node_fs_1.default.mkdtempSync(node_path_1.default.join(node_os_1.default.tmpdir(), 'pm-playwright-'));
    }
    PlaywrightMcpClient.prototype.initialize = function () {
        return __awaiter(this, void 0, void 0, function () {
            var env, list, names, _i, _a, name_1;
            var _this = this;
            var _b;
            return __generator(this, function (_c) {
                switch (_c.label) {
                    case 0:
                        if (!this.cli || !node_fs_1.default.existsSync(this.cli))
                            throw Error('Playwright MCP 尚未安装，请配置本机测试运行环境');
                        env = __assign({}, process.env);
                        delete env.PLAYWRIGHT_MCP_EXTENSION_TOKEN;
                        this.child = (0, node_child_process_1.spawn)(process.execPath, [this.cli, '--extension', '--browser', 'msedge', '--background', '--session-name', this.name, '--session-color', 'blue', '--no-webmcp', '--codegen', 'none', '--image-responses', 'allow', '--output-dir', this.directory, '--timeout-action', '10000', '--timeout-navigation', '30000'], { cwd: this.directory, env: env, stdio: 'pipe' });
                        this.child.stderr.on('data', function () { });
                        this.child.stdout.on('data', function (data) { var _a; _this.buffer += data; if (_this.buffer.length > 16000000) {
                            _this.close();
                            return;
                        } var end; while ((end = _this.buffer.indexOf('\n')) >= 0) {
                            var line = _this.buffer.slice(0, end);
                            _this.buffer = _this.buffer.slice(end + 1);
                            var event_1 = void 0;
                            try {
                                event_1 = JSON.parse(line);
                            }
                            catch (_b) {
                                continue;
                            }
                            if (event_1.method && event_1.id !== undefined) {
                                (_a = _this.child) === null || _a === void 0 ? void 0 : _a.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: event_1.id, error: { code: -32601, message: 'Client method not available' } }) + '\n');
                                continue;
                            }
                            var request = _this.pending.get(event_1.id);
                            if (!request)
                                continue;
                            _this.pending.delete(event_1.id);
                            if (event_1.error)
                                request.reject(Error(String(event_1.error.message || 'MCP 请求失败')));
                            else
                                request.resolve(event_1.result);
                        } });
                        this.child.once('error', function () { return _this.close(); });
                        this.child.once('exit', function () { return _this.close(); });
                        return [4 /*yield*/, this.request('initialize', { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'PM Design Web', version: '1.0' } }, undefined, 15000)];
                    case 1:
                        _c.sent();
                        this.child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n');
                        return [4 /*yield*/, this.request('tools/list', {}, undefined, 15000)];
                    case 2:
                        list = _c.sent();
                        names = new Set((_b = list.tools) === null || _b === void 0 ? void 0 : _b.map(function (t) { return t.name; }));
                        for (_i = 0, _a = ['browser_evaluate', 'browser_click', 'browser_type', 'browser_select_option', 'browser_take_screenshot']; _i < _a.length; _i++) {
                            name_1 = _a[_i];
                            if (!names.has(name_1))
                                throw Error('Playwright MCP 版本与网页工具不兼容');
                        }
                        return [2 /*return*/];
                }
            });
        });
    };
    PlaywrightMcpClient.prototype.request = function (method_1, params_1, signal_1) {
        return __awaiter(this, arguments, void 0, function (method, params, signal, timeout) {
            var id;
            var _this = this;
            if (timeout === void 0) { timeout = 45000; }
            return __generator(this, function (_a) {
                signal === null || signal === void 0 ? void 0 : signal.throwIfAborted();
                if (this.closed || !this.child)
                    throw Error('Playwright 连接已断开，请重新连接');
                id = ++this.sequence;
                return [2 /*return*/, new Promise(function (resolve, reject) {
                        var abort = function () { var current = _this.pending.get(id); _this.pending.delete(id); current === null || current === void 0 ? void 0 : current.reject(Error('网页操作已停止，连接已断开，请重新连接')); _this.close(); };
                        var timer = setTimeout(function () { var current = _this.pending.get(id); _this.pending.delete(id); current === null || current === void 0 ? void 0 : current.reject(Error('网页操作超时，执行结果未知，请重新连接并核对页面')); _this.close(); }, timeout);
                        var cleanup = function () { clearTimeout(timer); signal === null || signal === void 0 ? void 0 : signal.removeEventListener('abort', abort); };
                        _this.pending.set(id, { resolve: function (x) { cleanup(); resolve(x); }, reject: function (e) { cleanup(); reject(e); } });
                        signal === null || signal === void 0 ? void 0 : signal.addEventListener('abort', abort, { once: true });
                        _this.child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: id, method: method, params: params }) + '\n', function (error) { if (error) {
                            var p = _this.pending.get(id);
                            _this.pending.delete(id);
                            p === null || p === void 0 ? void 0 : p.reject(Error('MCP 通道已断开'));
                        } });
                    })];
            });
        });
    };
    PlaywrightMcpClient.prototype.call = function (name, args, signal, timeout) {
        return __awaiter(this, void 0, void 0, function () {
            var result;
            var _a;
            return __generator(this, function (_b) {
                switch (_b.label) {
                    case 0: return [4 /*yield*/, this.request('tools/call', { name: name, arguments: args }, signal, timeout)];
                    case 1:
                        result = _b.sent();
                        if (result.isError)
                            throw Error(((_a = result.content) === null || _a === void 0 ? void 0 : _a.filter(function (c) { return c.type === 'text'; }).map(function (c) { return c.text; }).join('\n').slice(0, 800)) || 'Playwright 网页操作失败');
                        return [2 /*return*/, result];
                }
            });
        });
    };
    PlaywrightMcpClient.prototype.close = function () { var _a; if (this.closed)
        return; this.closed = true; (_a = this.child) === null || _a === void 0 ? void 0 : _a.kill('SIGTERM'); for (var _i = 0, _b = this.pending.values(); _i < _b.length; _i++) {
        var pending = _b[_i];
        pending.reject(Error('Playwright 连接已断开，请重新连接'));
    } this.pending.clear(); node_fs_1.default.rmSync(this.directory, { recursive: true, force: true }); };
    return PlaywrightMcpClient;
}());
exports.PlaywrightMcpClient = PlaywrightMcpClient;
function mcpJson(result) {
    var text = (result.content || []).filter(function (c) { return c.type === 'text'; }).map(function (c) { return c.text || ''; }).join('\n');
    var content = text.includes('### Result\n') ? text.split('### Result\n')[1].split(/\n### /)[0].trim() : text.trim();
    try {
        return JSON.parse(content.replace(/^```(?:json)?\s*/, '').replace(/\s*```$/, ''));
    }
    catch (_a) {
        throw Error('Playwright 未返回有效的页面数据');
    }
}
