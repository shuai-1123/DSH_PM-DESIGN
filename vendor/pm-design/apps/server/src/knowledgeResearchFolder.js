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
Object.defineProperty(exports, "__esModule", { value: true });
exports.folderResearchTools = folderResearchTools;
var promises_1 = require("node:fs/promises");
var node_path_1 = require("node:path");
function folderResearchTools(rootPath, signal) {
    var root = promises_1.default.realpath(rootPath);
    var files;
    var permitted = function (name) { return /\.(?:md|markdown|txt|json|ya?ml|sql|csv|xml|html?|ts|tsx|js|jsx|java|py|go|rs|vue)$/i.test(name) && !/(?:^|\/)(?:\.env(?:\.|$)|.*\.(?:pem|key))/.test(name); };
    function read(name) {
        return __awaiter(this, void 0, void 0, function () {
            var base, rel, full, stat, content, _a;
            return __generator(this, function (_b) {
                switch (_b.label) {
                    case 0:
                        signal.throwIfAborted();
                        return [4 /*yield*/, root];
                    case 1:
                        base = _b.sent();
                        rel = name.replace(/^\.\//, '').split('#')[0];
                        if (!permitted(rel) || rel.split(/[\\/]/).some(function (x) { return x === '..'; }))
                            return [2 /*return*/, null];
                        _b.label = 2;
                    case 2:
                        _b.trys.push([2, 6, , 7]);
                        return [4 /*yield*/, promises_1.default.realpath(node_path_1.default.resolve(base, rel))];
                    case 3:
                        full = _b.sent();
                        if (!full.startsWith(base + node_path_1.default.sep))
                            return [2 /*return*/, null];
                        return [4 /*yield*/, promises_1.default.stat(full)];
                    case 4:
                        stat = _b.sent();
                        if (!stat.isFile() || stat.size > 8 * 1024 * 1024)
                            return [2 /*return*/, null];
                        return [4 /*yield*/, promises_1.default.readFile(full, 'utf8')];
                    case 5:
                        content = _b.sent();
                        if (content.includes('\0'))
                            return [2 /*return*/, null];
                        return [2 /*return*/, { id: rel, path: rel, title: node_path_1.default.basename(rel), content: content }];
                    case 6:
                        _a = _b.sent();
                        return [2 /*return*/, null];
                    case 7: return [2 /*return*/];
                }
            });
        });
    }
    function list() {
        return __awaiter(this, void 0, void 0, function () { function walk(dir) {
            return __awaiter(this, void 0, void 0, function () { var _i, _a, entry, full; return __generator(this, function (_b) {
                switch (_b.label) {
                    case 0:
                        signal.throwIfAborted();
                        _i = 0;
                        return [4 /*yield*/, promises_1.default.readdir(dir, { withFileTypes: true })];
                    case 1:
                        _a = _b.sent();
                        _b.label = 2;
                    case 2:
                        if (!(_i < _a.length)) return [3 /*break*/, 6];
                        entry = _a[_i];
                        if (++entries > 12000)
                            return [2 /*return*/];
                        if (entry.isSymbolicLink() || ['.git', 'node_modules', 'dist', 'build', '.venv'].includes(entry.name))
                            return [3 /*break*/, 5];
                        full = node_path_1.default.join(dir, entry.name);
                        if (!entry.isDirectory()) return [3 /*break*/, 4];
                        return [4 /*yield*/, walk(full)];
                    case 3:
                        _b.sent();
                        return [3 /*break*/, 5];
                    case 4:
                        if (permitted(entry.name))
                            found.push(node_path_1.default.relative(base, full).split(node_path_1.default.sep).join('/'));
                        _b.label = 5;
                    case 5:
                        _i++;
                        return [3 /*break*/, 2];
                    case 6: return [2 /*return*/];
                }
            }); });
        } var found, entries, base; return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    found = [];
                    entries = 0;
                    return [4 /*yield*/, root];
                case 1:
                    base = _a.sent();
                    return [4 /*yield*/, walk(base)];
                case 2:
                    _a.sent();
                    return [2 /*return*/, found.sort()];
            }
        }); });
    }
    return { read: function (id, p) { return read(p || id); }, search: function (terms) {
            return __awaiter(this, void 0, void 0, function () { var results, bytes, _loop_1, _i, _a, rel, state_1; return __generator(this, function (_b) {
                switch (_b.label) {
                    case 0:
                        files !== null && files !== void 0 ? files : (files = list());
                        results = [];
                        bytes = 0;
                        _loop_1 = function (rel) {
                            var doc, body;
                            return __generator(this, function (_c) {
                                switch (_c.label) {
                                    case 0: return [4 /*yield*/, read(rel)];
                                    case 1:
                                        doc = _c.sent();
                                        if (!(doc === null || doc === void 0 ? void 0 : doc.content))
                                            return [2 /*return*/, "continue"];
                                        bytes += Buffer.byteLength(doc.content);
                                        if (bytes > 128 * 1024 * 1024)
                                            return [2 /*return*/, "break"];
                                        body = (doc.path + ' ' + doc.content).toLowerCase();
                                        if (terms.every(function (term) { return body.includes(term.toLowerCase()); })) {
                                            results.push({ id: doc.id, path: doc.path, title: doc.title, excerpt: doc.content.slice(0, 300) });
                                            if (results.length >= 20)
                                                return [2 /*return*/, "break"];
                                        }
                                        return [2 /*return*/];
                                }
                            });
                        };
                        _i = 0;
                        return [4 /*yield*/, files];
                    case 1:
                        _a = _b.sent();
                        _b.label = 2;
                    case 2:
                        if (!(_i < _a.length)) return [3 /*break*/, 5];
                        rel = _a[_i];
                        return [5 /*yield**/, _loop_1(rel)];
                    case 3:
                        state_1 = _b.sent();
                        if (state_1 === "break")
                            return [3 /*break*/, 5];
                        _b.label = 4;
                    case 4:
                        _i++;
                        return [3 /*break*/, 2];
                    case 5: return [2 /*return*/, results];
                }
            }); });
        } };
}
