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
var __rest = (this && this.__rest) || function (s, e) {
    var t = {};
    for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p) && e.indexOf(p) < 0)
        t[p] = s[p];
    if (s != null && typeof Object.getOwnPropertySymbols === "function")
        for (var i = 0, p = Object.getOwnPropertySymbols(s); i < p.length; i++) {
            if (e.indexOf(p[i]) < 0 && Object.prototype.propertyIsEnumerable.call(s, p[i]))
                t[p[i]] = s[p[i]];
        }
    return t;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.migrateTeamObjectStorage = migrateTeamObjectStorage;
exports.storageConfig = storageConfig;
exports.storageStatus = storageStatus;
exports.validateStorage = validateStorage;
exports.signedObjectRequest = signedObjectRequest;
exports.isPublicStorageAddress = isPublicStorageAddress;
exports.testStorage = testStorage;
exports.saveStorage = saveStorage;
exports.teamStorageSnapshot = teamStorageSnapshot;
exports.syncTeamStorage = syncTeamStorage;
exports.startTeamStorageSync = startTeamStorageSync;
exports.checkTeamStorageConnection = checkTeamStorageConnection;
var promises_1 = require("node:dns/promises");
var node_https_1 = require("node:https");
var node_net_1 = require("node:net");
var node_crypto_1 = require("node:crypto");
var db_js_1 = require("./db.js");
var config_js_1 = require("./config.js");
var key = (0, node_crypto_1.createHash)('sha256').update("team-storage:".concat(config_js_1.JWT_SECRET)).digest();
function encrypt(value) { var iv = (0, node_crypto_1.randomBytes)(12), cipher = (0, node_crypto_1.createCipheriv)('aes-256-gcm', key, iv); return Buffer.concat([iv, cipher.update(JSON.stringify(value)), cipher.final(), cipher.getAuthTag()]).toString('base64'); }
function decrypt(value) { var b = Buffer.from(value, 'base64'), d = (0, node_crypto_1.createDecipheriv)('aes-256-gcm', key, b.subarray(0, 12)); d.setAuthTag(b.subarray(-16)); return JSON.parse(Buffer.concat([d.update(b.subarray(12, -16)), d.final()]).toString()); }
function migrateTeamObjectStorage() {
    var db = (0, db_js_1.getDb)();
    db.exec("CREATE TABLE IF NOT EXISTS team_object_storage(team_id TEXT PRIMARY KEY,config TEXT NOT NULL,revision INTEGER NOT NULL DEFAULT 1,synced_revision INTEGER NOT NULL DEFAULT 0,last_synced_at TEXT,last_error TEXT,updated_at TEXT NOT NULL,FOREIGN KEY(team_id) REFERENCES teams(id) ON DELETE CASCADE);");
    // SQLite triggers keep the upload queue durable across crashes and catch AI/background writes too.
    var tables = db.prepare("SELECT name FROM pragma_table_list WHERE schema='main' AND type='table' AND name NOT LIKE 'sqlite_%'").all();
    var _loop_1 = function (name_1) {
        if (!/^[a-z_]+$/.test(name_1) || ['team_object_storage', 'team_data_servers', 'team_server_deployment'].includes(name_1))
            return "continue";
        var cols = db.prepare("PRAGMA table_info(\"".concat(name_1, "\")")).all();
        var scope = cols.some(function (c) { return c.name === 'team_id'; }) ? 'team_id' : cols.some(function (c) { return c.name === 'project_id'; }) ? 'project_id' : name_1 === 'teams' ? 'id' : null;
        if (!scope)
            return "continue";
        for (var _a = 0, _b = ['INSERT', 'UPDATE', 'DELETE']; _a < _b.length; _a++) {
            var event_1 = _b[_a];
            var aliases = event_1 === 'INSERT' ? ['NEW'] : event_1 === 'DELETE' ? ['OLD'] : ['OLD', 'NEW'];
            var ids = aliases.map(function (a) { return scope === 'project_id' ? "(SELECT team_id FROM projects WHERE id=".concat(a, ".project_id)") : "".concat(a, ".").concat(scope); }).join(',');
            db.exec("CREATE TRIGGER IF NOT EXISTS \"object_storage_".concat(name_1, "_").concat(event_1.toLowerCase(), "\" AFTER ").concat(event_1, " ON \"").concat(name_1, "\" BEGIN UPDATE team_object_storage SET revision=revision+1 WHERE team_id IN (").concat(ids, "); END;"));
        }
    };
    for (var _i = 0, tables_1 = tables; _i < tables_1.length; _i++) {
        var name_1 = tables_1[_i].name;
        _loop_1(name_1);
    }
}
function storageConfig(teamId) { var r = (0, db_js_1.getDb)().prepare('SELECT config FROM team_object_storage WHERE team_id=?').get(teamId); return r ? decrypt(r.config) : null; }
function storageStatus(teamId, owner) {
    if (owner === void 0) { owner = false; }
    var r = (0, db_js_1.getDb)().prepare('SELECT revision,synced_revision AS syncedRevision,last_synced_at AS lastSyncedAt,last_error AS lastError,updated_at AS updatedAt FROM team_object_storage WHERE team_id=?').get(teamId);
    var c = storageConfig(teamId);
    if (!c)
        return { configured: false };
    var accessKeyId = c.accessKeyId, accessKeySecret = c.accessKeySecret, publicConfig = __rest(c, ["accessKeyId", "accessKeySecret"]);
    return __assign(__assign(__assign({ configured: true }, publicConfig), (owner ? { accessKeyId: accessKeyId, hasSecret: Boolean(accessKeySecret) } : {})), r);
}
function validateStorage(input, previous) {
    var _a, _b;
    if (previous === void 0) { previous = null; }
    if (!['oss', 'cos', 's3'].includes(input.provider || ''))
        throw new Error('请选择 OSS、COS 或 S3');
    var endpoint = new URL(String(input.endpoint || '').trim());
    if (endpoint.protocol !== 'https:' || (endpoint.port && endpoint.port !== '443') || endpoint.hostname === 'localhost' || endpoint.hostname.endsWith('.local') || endpoint.hostname.endsWith('.internal') || (0, node_net_1.isIP)(endpoint.hostname) !== 0 || endpoint.username || endpoint.password || endpoint.search || endpoint.hash || endpoint.pathname !== '/')
        throw new Error('Endpoint 必须是 HTTPS 根地址');
    if (!/^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/.test(input.bucket || ''))
        throw new Error('请填写有效的 Bucket 名称');
    var prefix = String(input.prefix || 'pm-design').replace(/^\/+|\/+$/g, '');
    if (!/^[a-zA-Z0-9/_-]+$/.test(prefix) || prefix.split('/').includes('..'))
        throw new Error('存储前缀只允许字母、数字、斜杠、下划线和短横线');
    var identity = previous && previous.provider === input.provider && previous.endpoint === endpoint.origin && previous.bucket === input.bucket && previous.accessKeyId === input.accessKeyId;
    var secret = String(input.accessKeySecret || '').trim() || (identity ? previous.accessKeySecret : '');
    if (!((_a = input.accessKeyId) === null || _a === void 0 ? void 0 : _a.trim()) || !secret)
        throw new Error('请填写访问密钥 ID 和 Secret');
    var region = ((_b = input.region) === null || _b === void 0 ? void 0 : _b.trim()) || '';
    if (!/^[a-z0-9-]+$/.test(region))
        throw new Error('请填写有效的 Region');
    return { provider: input.provider, endpoint: endpoint.origin, bucket: input.bucket, region: region, prefix: prefix, accessKeyId: input.accessKeyId.trim(), accessKeySecret: secret, pathStyle: input.provider === 's3' && Boolean(input.pathStyle) };
}
var hash = function (alg, value) { return (0, node_crypto_1.createHash)(alg).update(value).digest('hex'); };
var hmac = function (alg, key, value) { return (0, node_crypto_1.createHmac)(alg, key).update(value).digest(); };
var encode = function (s) { return encodeURIComponent(s).replace(/[!'()*]/g, function (c) { return "%".concat(c.charCodeAt(0).toString(16).toUpperCase()); }); };
function signedObjectRequest(config, teamId, name, method, body, date) {
    if (body === void 0) { body = ''; }
    if (date === void 0) { date = new Date(); }
    var objectKey = "".concat(config.prefix, "/teams/").concat(teamId, "/").concat(name);
    var base = new URL(config.endpoint);
    if (!config.pathStyle && !base.hostname.startsWith("".concat(config.bucket, ".")))
        base.hostname = "".concat(config.bucket, ".").concat(base.hostname);
    base.pathname = '/' + (config.pathStyle ? "".concat(config.bucket, "/") : '') + objectKey.split('/').map(encode).join('/');
    var headers = { 'content-type': 'application/json' };
    if (config.provider === 'oss') {
        headers.Date = date.toUTCString();
        var canonical = "".concat(method, "\n\napplication/json\n").concat(headers.Date, "\n/").concat(config.bucket, "/").concat(objectKey);
        headers.Authorization = "OSS ".concat(config.accessKeyId, ":").concat(hmac('sha1', config.accessKeySecret, canonical).toString('base64'));
    }
    else if (config.provider === 'cos') {
        var now = Math.floor(date.getTime() / 1000), time = "".concat(now - 60, ";").concat(now + 600);
        var canonical = "".concat(method.toLowerCase(), "\n").concat(base.pathname, "\n\nhost=").concat(encode(base.host), "\n");
        var signingKey = hmac('sha1', config.accessKeySecret, time).toString('hex');
        var signature = hmac('sha1', signingKey, "sha1\n".concat(time, "\n").concat(hash('sha1', canonical), "\n")).toString('hex');
        headers.Authorization = "q-sign-algorithm=sha1&q-ak=".concat(config.accessKeyId, "&q-sign-time=").concat(time, "&q-key-time=").concat(time, "&q-header-list=host&q-url-param-list=&q-signature=").concat(signature);
    }
    else {
        var stamp = date.toISOString().replace(/[:-]|\.\d{3}/g, ''), day = stamp.slice(0, 8), scope = "".concat(day, "/").concat(config.region, "/s3/aws4_request");
        headers['x-amz-date'] = stamp;
        headers['x-amz-content-sha256'] = hash('sha256', body);
        var signed = 'host;x-amz-content-sha256;x-amz-date';
        var canonical = "".concat(method, "\n").concat(base.pathname, "\n\nhost:").concat(base.host, "\nx-amz-content-sha256:").concat(headers['x-amz-content-sha256'], "\nx-amz-date:").concat(stamp, "\n\n").concat(signed, "\n").concat(headers['x-amz-content-sha256']);
        var derived = hmac('sha256', hmac('sha256', hmac('sha256', hmac('sha256', "AWS4".concat(config.accessKeySecret), day), config.region), 's3'), 'aws4_request');
        var signature = hmac('sha256', derived, "AWS4-HMAC-SHA256\n".concat(stamp, "\n").concat(scope, "\n").concat(hash('sha256', canonical))).toString('hex');
        headers.Authorization = "AWS4-HMAC-SHA256 Credential=".concat(config.accessKeyId, "/").concat(scope, ", SignedHeaders=").concat(signed, ", Signature=").concat(signature);
    }
    return { url: base.href, headers: headers };
}
function isPublicStorageAddress(address) {
    if ((0, node_net_1.isIP)(address) !== 4)
        return false;
    var _a = address.split('.').map(Number), a = _a[0], b = _a[1], c = _a[2];
    return !(a === 0 || a === 10 || a === 127 || a >= 224 || a === 169 && b === 254 || a === 172 && b >= 16 && b <= 31 || a === 192 && (b === 168 || b === 0 || b === 2) || a === 100 && b >= 64 && b <= 127 || a === 198 && (b === 18 || b === 19 || b === 51 && c === 100) || a === 203 && b === 0 && c === 113);
}
function objectRequest(c_1, teamId_1, name_2, method_1) {
    return __awaiter(this, arguments, void 0, function (c, teamId, name, method, body) {
        var _a, url, headers, target, addresses, pinned;
        var _this = this;
        if (body === void 0) { body = ''; }
        return __generator(this, function (_b) {
            switch (_b.label) {
                case 0:
                    _a = signedObjectRequest(c, teamId, name, method, body), url = _a.url, headers = _a.headers, target = new URL(url);
                    return [4 /*yield*/, (0, promises_1.lookup)(target.hostname, { all: true, family: 4 })];
                case 1:
                    addresses = _b.sent();
                    if (!addresses.length || addresses.some(function (a) { return !isPublicStorageAddress(a.address); }))
                        throw new Error('对象存储 Endpoint 必须解析到公网地址');
                    pinned = addresses[0].address;
                    return [4 /*yield*/, new Promise(function (resolve, reject) {
                            var req = (0, node_https_1.request)(target, { method: method, headers: headers, signal: AbortSignal.timeout(30000), lookup: (function (_host, options, callback) { return (options === null || options === void 0 ? void 0 : options.all) ? callback(null, [{ address: pinned, family: 4 }]) : callback(null, pinned, 4); }) }, function (res) {
                                if (!res.statusCode || res.statusCode < 200 || res.statusCode >= 300) {
                                    res.resume();
                                    reject(new Error("\u5BF9\u8C61\u5B58\u50A8\u8BF7\u6C42\u5931\u8D25\uFF08HTTP ".concat(res.statusCode, "\uFF09\uFF0C\u8BF7\u68C0\u67E5 Endpoint\u3001Region\u3001Bucket \u548C\u8BFB\u5199\u6743\u9650")));
                                    return;
                                }
                                var chunks = [];
                                var size = 0;
                                res.on('data', function (chunk) { size += chunk.length; if (size > 1024 * 1024) {
                                    req.destroy(new Error('对象存储响应过大'));
                                    return;
                                } chunks.push(chunk); });
                                res.on('error', reject);
                                res.on('end', function () { return resolve({ text: function () { return __awaiter(_this, void 0, void 0, function () { return __generator(this, function (_a) {
                                        return [2 /*return*/, Buffer.concat(chunks).toString('utf8')];
                                    }); }); } }); });
                            });
                            req.on('error', reject);
                            req.end(method === 'PUT' ? body : undefined);
                        })];
                case 2: return [2 /*return*/, _b.sent()];
            }
        });
    });
}
function testStorage(c_1, teamId_1) {
    return __awaiter(this, arguments, void 0, function (c, teamId, transport) {
        var name, body;
        if (transport === void 0) { transport = objectRequest; }
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    name = "connection-test/".concat((0, node_crypto_1.randomBytes)(8).toString('hex'), ".json"), body = JSON.stringify({ test: true, teamId: teamId, at: (0, db_js_1.nowIso)() });
                    return [4 /*yield*/, transport(c, teamId, name, 'PUT', body)];
                case 1:
                    _a.sent();
                    return [4 /*yield*/, transport(c, teamId, name, 'GET')];
                case 2: return [4 /*yield*/, (_a.sent()).text()];
                case 3:
                    if ((_a.sent()) !== body)
                        throw new Error('对象存储读回校验失败');
                    return [2 /*return*/];
            }
        });
    });
}
function saveStorage(teamId, c) { (0, db_js_1.getDb)().prepare("INSERT INTO team_object_storage(team_id,config,updated_at) VALUES(?,?,?) ON CONFLICT(team_id) DO UPDATE SET config=excluded.config,revision=revision+1,synced_revision=0,last_error=NULL,updated_at=excluded.updated_at").run(teamId, encrypt(c), (0, db_js_1.nowIso)()); }
function teamStorageSnapshot(teamId) {
    var db = (0, db_js_1.getDb)(), tables = {};
    var names = db.prepare("SELECT name FROM pragma_table_list WHERE schema='main' AND type='table' AND name NOT LIKE 'sqlite_%'").all();
    for (var _i = 0, names_1 = names; _i < names_1.length; _i++) {
        var name_2 = names_1[_i].name;
        if (!/^[a-z_]+$/.test(name_2) || ['team_object_storage', 'team_data_servers', 'team_server_deployment'].includes(name_2))
            continue;
        var cols = db.prepare("PRAGMA table_info(\"".concat(name_2, "\")")).all();
        if (cols.some(function (c) { return c.name === 'team_id'; }))
            tables[name_2] = db.prepare("SELECT * FROM \"".concat(name_2, "\" WHERE team_id=?")).all(teamId);
        else if (cols.some(function (c) { return c.name === 'project_id'; }))
            tables[name_2] = db.prepare("SELECT * FROM \"".concat(name_2, "\" WHERE project_id IN (SELECT id FROM projects WHERE team_id=?)")).all(teamId);
    }
    tables.team = db.prepare('SELECT id,name,kind,created_by,created_at,updated_at FROM teams WHERE id=?').all(teamId);
    return { format: 'pm-design-team-v1', teamId: teamId, exportedAt: (0, db_js_1.nowIso)(), tables: tables };
}
var running = new Map();
function syncTeamStorage(teamId, transport) {
    var _this = this;
    if (transport === void 0) { transport = objectRequest; }
    var current = running.get(teamId);
    if (current)
        return current;
    var work = (function () { return __awaiter(_this, void 0, void 0, function () {
        var db, row, c, snapshot, e_1;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    db = (0, db_js_1.getDb)(), row = db.prepare('SELECT revision FROM team_object_storage WHERE team_id=?').get(teamId), c = storageConfig(teamId);
                    if (!row || !c)
                        return [2 /*return*/];
                    snapshot = db.transaction(function () { return teamStorageSnapshot(teamId); })();
                    _a.label = 1;
                case 1:
                    _a.trys.push([1, 3, , 4]);
                    return [4 /*yield*/, transport(c, teamId, 'workspace.json', 'PUT', JSON.stringify(snapshot))];
                case 2:
                    _a.sent();
                    db.prepare('UPDATE team_object_storage SET synced_revision=?,last_synced_at=?,last_error=NULL WHERE team_id=?').run(row.revision, (0, db_js_1.nowIso)(), teamId);
                    return [3 /*break*/, 4];
                case 3:
                    e_1 = _a.sent();
                    db.prepare('UPDATE team_object_storage SET last_error=? WHERE team_id=?').run(e_1 instanceof Error ? e_1.message : '云端同步失败', teamId);
                    throw e_1;
                case 4: return [2 /*return*/];
            }
        });
    }); })();
    running.set(teamId, work);
    void work.finally(function () { return running.delete(teamId); }).catch(function () { });
    return work;
}
function startTeamStorageSync() { var timer = setInterval(function () { var rows = (0, db_js_1.getDb)().prepare('SELECT team_id FROM team_object_storage WHERE revision>synced_revision').all(); for (var _i = 0, rows_1 = rows; _i < rows_1.length; _i++) {
    var r = rows_1[_i];
    void syncTeamStorage(r.team_id).catch(function () { });
} }, 5000); timer.unref(); }
/** A saved address is insufficient: verify the current credentials can still write and read. */
function checkTeamStorageConnection(teamId_1) {
    return __awaiter(this, arguments, void 0, function (teamId, probe) {
        var config, _a;
        if (probe === void 0) { probe = testStorage; }
        return __generator(this, function (_b) {
            switch (_b.label) {
                case 0:
                    config = storageConfig(teamId);
                    if (!config)
                        throw new Error('该团队尚未配置云端，请联系团长完成对象存储配置');
                    _b.label = 1;
                case 1:
                    _b.trys.push([1, 3, , 4]);
                    return [4 /*yield*/, probe(config, teamId)];
                case 2:
                    _b.sent();
                    return [3 /*break*/, 4];
                case 3:
                    _a = _b.sent();
                    throw new Error('团队云端未联通，无法进入团队版，请联系团长检查存储配置或网络');
                case 4: return [2 /*return*/];
            }
        });
    });
}
