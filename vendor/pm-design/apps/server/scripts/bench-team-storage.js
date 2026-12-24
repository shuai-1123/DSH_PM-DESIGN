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
var _a;
Object.defineProperty(exports, "__esModule", { value: true });
/** Publisher-only load test. Always uses a disposable database and mock account service. */
var server_js_1 = require("../src/team-storage/server.js");
var node_sqlite_1 = require("node:sqlite");
var node_fs_1 = require("node:fs");
var node_os_1 = require("node:os");
var node_path_1 = require("node:path");
var jsonwebtoken_1 = require("jsonwebtoken");
var count = Number(process.env.BENCH_PROJECTS || 1000), requests = Number(process.env.BENCH_REQUESTS || 1000), concurrency = Number(process.env.BENCH_CONCURRENCY || 32);
if (![count, requests, concurrency].every(function (value) { return Number.isSafeInteger(value) && value > 0; }) || count > 10000 || requests > 10000 || concurrency > 128)
    throw new Error('Benchmark bounds invalid');
var directory = (0, node_fs_1.mkdtempSync)(node_path_1.default.join((0, node_os_1.tmpdir)(), 'pm-storage-bench-'));
var platformCalls = 0, serverId = '';
var owner = { id: 'owner01', username: 'owner01', displayName: 'Owner', edition: 'team' };
var storage = (0, server_js_1.createStorageApp)({ dataDir: directory, pairingKey: 'benchmark-only-'.repeat(5), platformBase: 'https://platform.test', platformFetch: (function (_url, init) { return __awaiter(void 0, void 0, void 0, function () { var claims; return __generator(this, function (_a) {
        switch (_a.label) {
            case 0:
                platformCalls++;
                return [4 /*yield*/, new Promise(function (resolve) { return setTimeout(resolve, 10); })];
            case 1:
                _a.sent();
                claims = jsonwebtoken_1.default.decode(JSON.parse(String(init === null || init === void 0 ? void 0 : init.body)).token);
                return [2 /*return*/, new Response(JSON.stringify({ user: __assign(__assign({}, owner), { id: claims.sub, username: claims.sub }), role: claims.sub === owner.id ? 'owner' : 'member', team: { id: 'team001', name: 'Benchmark', ownerId: owner.id }, server: { serverId: serverId } }))];
        }
    }); }); }) });
var server = storage.app.listen(0, '127.0.0.1');
await new Promise(function (resolve) { return server.once('listening', resolve); });
var origin = 'http://127.0.0.1:' + server.address().port;
try {
    var pair_1 = await (await fetch(origin + '/api/team-server/pair', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ teamId: 'team001', teamName: 'Benchmark', ownerId: owner.id, platformBase: 'https://platform.test', pairingKey: 'benchmark-only-'.repeat(5) }) })).json();
    serverId = pair_1.serverId;
    var db = new node_sqlite_1.DatabaseSync(node_path_1.default.join(directory, 'pm-design.sqlite'));
    var now = new Date().toISOString();
    var html = '<!doctype html><html><head><style>.screen{color:#123}</style></head><body><section id="page" class="screen active"><h1>订单</h1>' + ('<div class="row">订单信息与业务字段</div>'.repeat(700)) + '</section></body></html>';
    db.exec('BEGIN');
    var insertProject = db.prepare('INSERT INTO projects VALUES(?,?,?,?,?,?,?)'), insertDocument = db.prepare('INSERT INTO documents VALUES(?,?,?,?,?,?)'), insertState = db.prepare('INSERT INTO project_state VALUES(?,1)'), insertLibrary = db.prepare('INSERT INTO library_items VALUES(?,?,?,?,?,?,?,?)');
    for (var index = 0; index < count; index++) {
        var id = 'project' + String(index).padStart(6, '0');
        insertProject.run(id, 'Design ' + index, 'Synthetic performance fixture', owner.id, now, now, 'project');
        insertState.run(id);
        for (var _i = 0, _b = ['requirements', 'prd', 'prototype', 'prd_review']; _i < _b.length; _i++) {
            var type = _b[_i];
            insertDocument.run(id, type, type === 'prototype' ? html : '# ' + type, 0, owner.id, now);
        }
        var sourceRevision = JSON.stringify(['prd', 'prd_review', 'prototype', 'requirements'].map(function (type) { return ({ type: type, revision: 0 }); })) + ':0';
        insertLibrary.run('library' + index, id, 'scope' + index, null, JSON.stringify({ sourceRevision: sourceRevision, title: 'Template ' + index, aliases: ['Template ' + index], kind: 'screen', platform: 'web', prototypeMode: 'ai', html: html, sourceProjectId: id, sourceProjectName: 'Design ' + index, sourceScopeId: 'scope' + index, sourceSurfaceId: 'page', surfaceIds: ['page'], contentHash: 'fixture' }), owner.id, now, now);
    }
    db.exec('COMMIT');
    db.close();
    var tokens_1 = Array.from({ length: 16 }, function (_, index) { return jsonwebtoken_1.default.sign({ tid: 'team001', sid: serverId, purpose: 'team-data' }, pair_1.secret, { subject: 'member' + index, issuer: 'https://platform.test', audience: serverId, algorithm: 'HS256', expiresIn: '1h' }); });
    var measurements_1 = [], failures_1 = {};
    var next_1 = 0, bytes_1 = 0, writes_1 = 0;
    var started = performance.now(), rssStart = process.memoryUsage().rss;
    await Promise.all(Array.from({ length: concurrency }, function (_, worker) { return __awaiter(void 0, void 0, void 0, function () {
        var index, project, kind, route, method, before, response, _a, error_1, key;
        return __generator(this, function (_b) {
            switch (_b.label) {
                case 0:
                    if (!(next_1 < requests)) return [3 /*break*/, 6];
                    index = next_1++, project = 'project' + String(index % count).padStart(6, '0'), kind = index % 5;
                    route = kind === 0 ? '/api/projects?page=1&pageSize=12' : kind === 1 ? '/api/prototype-library?page=1&pageSize=50' : kind === 2 ? '/api/viewer/projects/' + project : '/api/projects/' + project + '/documents/prototype';
                    method = kind === 4 ? 'PUT' : 'GET';
                    if (method === 'PUT')
                        writes_1++;
                    before = performance.now();
                    _b.label = 1;
                case 1:
                    _b.trys.push([1, 4, , 5]);
                    return [4 /*yield*/, fetch(origin + route, { method: method, headers: { Authorization: 'Bearer ' + tokens_1[worker % tokens_1.length], 'Content-Type': 'application/json' }, body: method === 'PUT' ? JSON.stringify({ revision: 0, content: 'Generated content ' + index }) : undefined, signal: AbortSignal.timeout(30000) })];
                case 2:
                    response = _b.sent();
                    _a = bytes_1;
                    return [4 /*yield*/, response.arrayBuffer()];
                case 3:
                    bytes_1 = _a + (_b.sent()).byteLength;
                    if (!response.ok)
                        failures_1[String(response.status)] = (failures_1[String(response.status)] || 0) + 1;
                    return [3 /*break*/, 5];
                case 4:
                    error_1 = _b.sent();
                    key = error_1 instanceof Error ? error_1.name : 'error';
                    failures_1[key] = (failures_1[key] || 0) + 1;
                    return [3 /*break*/, 5];
                case 5:
                    measurements_1.push(performance.now() - before);
                    return [3 /*break*/, 0];
                case 6: return [2 /*return*/];
            }
        });
    }); }));
    var seconds = (performance.now() - started) / 1000;
    measurements_1.sort(function (a, b) { return a - b; });
    var percentile = function (q) { return Math.round(measurements_1[Math.min(measurements_1.length - 1, Math.floor(measurements_1.length * q))]); };
    var result = { environment: { node: process.version, platform: process.platform, arch: process.arch, cpu: (_a = (0, node_os_1.cpus)()[0]) === null || _a === void 0 ? void 0 : _a.model, logicalCpus: (0, node_os_1.cpus)().length }, fixture: { projects: count, libraryItems: count, prototypeBytes: Buffer.byteLength(html), concurrency: concurrency, requests: requests, writes: writes_1, mockPlatformLatencyMs: 10 }, result: { seconds: Number(seconds.toFixed(2)), requestsPerSecond: Number((requests / seconds).toFixed(1)), p50Ms: percentile(.5), p95Ms: percentile(.95), p99Ms: percentile(.99), failures: failures_1, platformCalls: platformCalls, downloadBytes: bytes_1, rssStartMiB: Math.round(rssStart / Math.pow(1024, 2)), rssEndMiB: Math.round(process.memoryUsage().rss / Math.pow(1024, 2)) } };
    console.log(JSON.stringify(result, null, 2));
    var output = process.env.BENCH_REPORT;
    if (output) {
        (0, node_fs_1.mkdirSync)(node_path_1.default.dirname(output), { recursive: true });
        (0, node_fs_1.writeFileSync)(output, JSON.stringify(result, null, 2));
    }
    if (Object.keys(failures_1).length)
        process.exitCode = 1;
}
finally {
    await new Promise(function (resolve) { return server.close(function () { return resolve(); }); });
    storage.close();
    (0, node_fs_1.rmSync)(directory, { recursive: true, force: true });
}
