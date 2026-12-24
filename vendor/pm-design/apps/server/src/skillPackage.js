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
var __asyncValues = (this && this.__asyncValues) || function (o) {
    if (!Symbol.asyncIterator) throw new TypeError("Symbol.asyncIterator is not defined.");
    var m = o[Symbol.asyncIterator], i;
    return m ? m.call(o) : (o = typeof __values === "function" ? __values(o) : o[Symbol.iterator](), i = {}, verb("next"), verb("throw"), verb("return"), i[Symbol.asyncIterator] = function () { return this; }, i);
    function verb(n) { i[n] = o[n] && function (v) { return new Promise(function (resolve, reject) { v = o[n](v), settle(resolve, reject, v.done, v.value); }); }; }
    function settle(resolve, reject, d, v) { Promise.resolve(v).then(function(v) { resolve({ value: v, done: d }); }, reject); }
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
exports.readSkillFromGithub = readSkillFromGithub;
exports.readSkillFromZip = readSkillFromZip;
var skillPackageFiles_js_1 = require("../../shared/skillPackageFiles.js");
// @ts-ignore unzipper exposes this buffer-only implementation without TypeScript declarations.
var directory_js_1 = require("unzipper/lib/Open/directory.js");
var node_stream_1 = require("node:stream");
function openZip(buffer) { return (0, directory_js_1.default)({ size: function () { return Promise.resolve(buffer.length); }, stream: function (offset, length) { var stream = new node_stream_1.PassThrough(); stream.end(buffer.subarray(offset, length ? offset + length : undefined)); return stream; } }); }
// 部分网络访问 raw.githubusercontent.com 较慢；导入允许单个请求等待最多 5 分钟。
var GITHUB_REQUEST_TIMEOUT_MS = 5 * 60000;
var GITHUB_DOWNLOAD_CONCURRENCY = 6;
function parseGithub(input) {
    var _a;
    var raw = input.trim().replace(/\.git$/i, "");
    var m = raw.match(/github\.com\/([^/]+)\/([^/#?]+)/i) || raw.match(/^([^/\s]+)\/([^/\s]+)$/);
    if (!m)
        throw new Error("请输入 GitHub 仓库地址或 owner/repo");
    var branchPath = raw.match(/github\.com\/[^/]+\/[^/]+\/(?:tree|blob)\/([^/]+)(?:\/(.*))?$/);
    return { owner: m[1], repo: m[2], ref: branchPath ? decodeURIComponent(branchPath[1]) : undefined, entry: (_a = branchPath === null || branchPath === void 0 ? void 0 : branchPath[2]) === null || _a === void 0 ? void 0 : _a.replace(/\/SKILL\.md$/i, '') };
}
function resolveSkillEntry(paths, repoName) {
    if (repoName === void 0) { repoName = ""; }
    var candidates = paths.filter(function (p) { return /(^|\/)SKILL\.md$/i.test(p); });
    if (!candidates.length)
        throw new Error("压缩包中未找到 SKILL.md");
    var preferred = ["SKILL.md", "skills/SKILL.md", repoName ? "skills/".concat(repoName, "/SKILL.md") : "", repoName ? "".concat(repoName, "/SKILL.md") : ""];
    return preferred.find(function (p) { return p && candidates.some(function (x) { return x.toLowerCase() === p.toLowerCase(); }); }) || __spreadArray([], candidates, true).sort(function (a, b) { return a.split("/").length - b.split("/").length || a.localeCompare(b); })[0];
}
function createImportedSkill(input, fallbackName, meta) {
    var _a, _b, _c, _d;
    var packageFiles = (0, skillPackageFiles_js_1.validateSkillPackageFiles)(input), files = (0, skillPackageFiles_js_1.instructionSkillFiles)(packageFiles);
    var entry = files["SKILL.md"] || "";
    var metadataEntry = entry.replace(/^\uFEFF/, '');
    var frontName = (_b = (_a = metadataEntry.match(/^---[\s\S]*?\nname:\s*["']?([^\n"']+)/m)) === null || _a === void 0 ? void 0 : _a[1]) === null || _b === void 0 ? void 0 : _b.trim();
    var frontDesc = (_d = (_c = metadataEntry.match(/^---[\s\S]*?\ndescription:\s*["']?([^\n"']+)/m)) === null || _c === void 0 ? void 0 : _c[1]) === null || _d === void 0 ? void 0 : _d.trim();
    return { name: frontName || fallbackName, description: frontDesc || meta.description || "", entryContent: entry, files: files, packageFiles: packageFiles, sourceType: meta.sourceType, sourceUrl: meta.sourceUrl || "", sourceRef: meta.sourceRef || "" };
}
function isRetryableGithubError(error) {
    if (!(error instanceof Error))
        return false;
    return error.name === "AbortError" || error.name === "TimeoutError" || /fetch failed|network|socket|timeout|aborted/i.test(error.message);
}
function githubFetch(url_1) {
    return __awaiter(this, arguments, void 0, function (url, init, label, deadline) {
        var lastError, attempt, remaining, response, error_1;
        if (init === void 0) { init = {}; }
        if (label === void 0) { label = "GitHub 数据"; }
        if (deadline === void 0) { deadline = Date.now() + GITHUB_REQUEST_TIMEOUT_MS; }
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    attempt = 0;
                    _a.label = 1;
                case 1:
                    if (!(attempt < 2)) return [3 /*break*/, 6];
                    _a.label = 2;
                case 2:
                    _a.trys.push([2, 4, , 5]);
                    remaining = Math.max(1, deadline - Date.now());
                    return [4 /*yield*/, fetch(url, __assign(__assign({}, init), { headers: __assign({ "User-Agent": "PM-Design-Skill-Importer" }, (init.headers || {})), signal: AbortSignal.timeout(remaining) }))];
                case 3:
                    response = _a.sent();
                    if (response.ok)
                        return [2 /*return*/, response];
                    if (response.status === 404)
                        throw new Error(label === "仓库信息" ? "未找到公开仓库" : "".concat(label, "\u4E0D\u5B58\u5728"));
                    if (response.status === 403)
                        throw new Error("GitHub 访问频率受限，请稍后重试");
                    if (response.status < 500 || attempt === 1)
                        throw new Error("".concat(label, "\u4E0B\u8F7D\u5931\u8D25\uFF08HTTP ").concat(response.status, "\uFF09"));
                    return [3 /*break*/, 5];
                case 4:
                    error_1 = _a.sent();
                    lastError = error_1;
                    if (!isRetryableGithubError(error_1) || attempt === 1 || Date.now() >= deadline)
                        return [3 /*break*/, 6];
                    return [3 /*break*/, 5];
                case 5:
                    attempt += 1;
                    return [3 /*break*/, 1];
                case 6:
                    if (isRetryableGithubError(lastError))
                        throw new Error("".concat(label, "\u4E0B\u8F7D\u8D85\u65F6\uFF0C\u8BF7\u68C0\u67E5\u7F51\u7EDC\u540E\u91CD\u8BD5"));
                    throw lastError instanceof Error ? lastError : new Error("".concat(label, "\u4E0B\u8F7D\u5931\u8D25"));
            }
        });
    });
}
function githubJson(url, label, deadline) {
    return __awaiter(this, void 0, void 0, function () {
        var response;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0: return [4 /*yield*/, githubFetch(url, { headers: { Accept: "application/vnd.github+json" } }, label, deadline)];
                case 1:
                    response = _a.sent();
                    return [2 /*return*/, response.json()];
            }
        });
    });
}
function mapConcurrent(items, limit, worker) {
    return __awaiter(this, void 0, void 0, function () {
        function run() {
            return __awaiter(this, void 0, void 0, function () {
                var index, _a, _b;
                return __generator(this, function (_c) {
                    switch (_c.label) {
                        case 0:
                            if (!(cursor < items.length)) return [3 /*break*/, 2];
                            index = cursor;
                            cursor += 1;
                            _a = output;
                            _b = index;
                            return [4 /*yield*/, worker(items[index])];
                        case 1:
                            _a[_b] = _c.sent();
                            return [3 /*break*/, 0];
                        case 2: return [2 /*return*/];
                    }
                });
            });
        }
        var output, cursor;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    output = new Array(items.length);
                    cursor = 0;
                    return [4 /*yield*/, Promise.all(Array.from({ length: Math.min(limit, items.length) }, function () { return run(); }))];
                case 1:
                    _a.sent();
                    return [2 /*return*/, output];
            }
        });
    });
}
function filePayload(buffer) { var content; try {
    content = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(buffer);
    if (content.includes('\0'))
        throw Error();
    return { encoding: 'utf8', content: content };
}
catch (_a) {
    return { encoding: 'base64', content: buffer.toString('base64') };
} }
function boundedBuffer(response) {
    return __awaiter(this, void 0, void 0, function () { var chunks, bytes, reader, _a, value, done; var _b; return __generator(this, function (_c) {
        switch (_c.label) {
            case 0:
                chunks = [];
                bytes = 0;
                reader = (_b = response.body) === null || _b === void 0 ? void 0 : _b.getReader();
                if (!reader)
                    throw new Error('文件下载无内容');
                _c.label = 1;
            case 1:
                _c.trys.push([1, , 5, 7]);
                _c.label = 2;
            case 2:
                if (!true) return [3 /*break*/, 4];
                return [4 /*yield*/, reader.read()];
            case 3:
                _a = _c.sent(), value = _a.value, done = _a.done;
                if (done)
                    return [3 /*break*/, 4];
                bytes += value.length;
                if (bytes > skillPackageFiles_js_1.MAX_SKILL_PACKAGE_BYTES)
                    throw new Error('Skill 文件包不能超过 12MB');
                chunks.push(value);
                return [3 /*break*/, 2];
            case 4: return [2 /*return*/, Buffer.concat(chunks)];
            case 5: return [4 /*yield*/, reader.cancel().catch(function () { })];
            case 6:
                _c.sent();
                return [7 /*endfinally*/];
            case 7: return [2 /*return*/];
        }
    }); });
}
function readSkillFromGithub(input) {
    return __awaiter(this, void 0, void 0, function () {
        var deadline, _a, owner, repo, ref, entry, info, branch, commit, pinned, tree, blobs, paths, entryPath, rootPrefix, selected, downloaded, packageFiles, _i, downloaded_1, file;
        var _this = this;
        return __generator(this, function (_b) {
            switch (_b.label) {
                case 0:
                    deadline = Date.now() + GITHUB_REQUEST_TIMEOUT_MS;
                    _a = parseGithub(input), owner = _a.owner, repo = _a.repo, ref = _a.ref, entry = _a.entry;
                    return [4 /*yield*/, githubJson("https://api.github.com/repos/".concat(owner, "/").concat(repo), '仓库信息', deadline)];
                case 1:
                    info = _b.sent();
                    branch = ref || String(info.default_branch || 'main');
                    return [4 /*yield*/, githubJson("https://api.github.com/repos/".concat(owner, "/").concat(repo, "/commits/").concat(encodeURIComponent(branch)), '仓库版本', deadline)];
                case 2:
                    commit = _b.sent();
                    pinned = String(commit.sha || '');
                    if (!pinned)
                        throw new Error('无法读取 GitHub 仓库版本');
                    return [4 /*yield*/, githubJson("https://api.github.com/repos/".concat(owner, "/").concat(repo, "/git/trees/").concat(encodeURIComponent(pinned), "?recursive=1"), '仓库文件列表', deadline)];
                case 3:
                    tree = _b.sent();
                    if (tree.truncated)
                        throw new Error('仓库目录过大，请改为导入单个 Skill ZIP');
                    blobs = (Array.isArray(tree.tree) ? tree.tree : []).filter(function (x) { return x.type === 'blob'; });
                    paths = blobs.map(function (x) { return String(x.path || ''); });
                    try {
                        entryPath = entry ? resolveSkillEntry(paths.filter(function (p) { return p.startsWith(entry.replace(/\/$/, '') + '/'); }), repo) : resolveSkillEntry(paths, repo);
                    }
                    catch (_c) {
                        throw new Error('仓库指定目录中未找到 SKILL.md');
                    }
                    rootPrefix = entryPath.slice(0, -'SKILL.md'.length);
                    selected = blobs.filter(function (x) { return String(x.path).startsWith(rootPrefix); });
                    if (selected.length > skillPackageFiles_js_1.MAX_SKILL_PACKAGE_FILES)
                        throw new Error("Skill \u6587\u4EF6\u8FC7\u591A\uFF0C\u6700\u591A ".concat(skillPackageFiles_js_1.MAX_SKILL_PACKAGE_FILES, " \u4E2A"));
                    if (selected.reduce(function (n, x) { return n + Number(x.size || 0); }, 0) > skillPackageFiles_js_1.MAX_SKILL_PACKAGE_BYTES)
                        throw new Error('Skill 文件包不能超过 12MB');
                    return [4 /*yield*/, mapConcurrent(selected, GITHUB_DOWNLOAD_CONCURRENCY, function (file) { return __awaiter(_this, void 0, void 0, function () {
                            var relativePath, raw, _a;
                            var _b;
                            return __generator(this, function (_c) {
                                switch (_c.label) {
                                    case 0:
                                        relativePath = String(file.path).slice(rootPrefix.length);
                                        if (!(0, skillPackageFiles_js_1.safeSkillFilePath)(relativePath))
                                            throw new Error('Skill 文件路径无效');
                                        raw = "https://raw.githubusercontent.com/".concat(owner, "/").concat(repo, "/").concat(encodeURIComponent(pinned), "/").concat(String(file.path).split('/').map(encodeURIComponent).join('/'));
                                        _b = { path: relativePath.toLowerCase() === 'skill.md' ? 'SKILL.md' : relativePath };
                                        _a = boundedBuffer;
                                        return [4 /*yield*/, githubFetch(raw, {}, file.path, deadline)];
                                    case 1: return [4 /*yield*/, _a.apply(void 0, [_c.sent()])];
                                    case 2: return [2 /*return*/, (_b.buffer = _c.sent(), _b)];
                                }
                            });
                        }); })];
                case 4:
                    downloaded = _b.sent();
                    packageFiles = Object.create(null);
                    for (_i = 0, downloaded_1 = downloaded; _i < downloaded_1.length; _i++) {
                        file = downloaded_1[_i];
                        if (packageFiles[file.path])
                            throw new Error('Skill 包内文件路径重复');
                        packageFiles[file.path] = filePayload(file.buffer);
                    }
                    return [2 /*return*/, createImportedSkill(packageFiles, repo, { sourceType: 'github', sourceUrl: "https://github.com/".concat(owner, "/").concat(repo), sourceRef: pinned, description: String(info.description || '') })];
            }
        });
    });
}
function readSkillFromZip(archive_1) {
    return __awaiter(this, arguments, void 0, function (archive, fileName) {
        var directory, _a, entries, fallback, entryPath, rootPrefix, selected, packageFiles, total, _i, selected_1, item, chunks, stream, _b, stream_1, stream_1_1, part, chunk, e_1_1, relative, key;
        var _c, e_1, _d, _e;
        if (fileName === void 0) { fileName = 'skill.zip'; }
        return __generator(this, function (_f) {
            switch (_f.label) {
                case 0:
                    if (!archive.length)
                        throw new Error('请选择 ZIP 压缩包');
                    if (archive.length > skillPackageFiles_js_1.MAX_SKILL_PACKAGE_BYTES)
                        throw new Error('ZIP 压缩包不能超过 12MB');
                    _f.label = 1;
                case 1:
                    _f.trys.push([1, 3, , 4]);
                    return [4 /*yield*/, openZip(archive)];
                case 2:
                    directory = _f.sent();
                    return [3 /*break*/, 4];
                case 3:
                    _a = _f.sent();
                    throw new Error('ZIP 压缩包无法解压或已损坏');
                case 4:
                    entries = (directory.files || []).filter(function (entry) { return entry.type !== 'Directory'; }).map(function (entry) { return ({ entry: entry, path: String(entry.path || '').replace(/\\/g, '/').replace(/^\.\//, '') }); });
                    if (entries.some(function (item) { return !(0, skillPackageFiles_js_1.safeSkillFilePath)(item.path); }))
                        throw new Error('ZIP 包含无效文件路径');
                    fallback = fileName.replace(/\.zip$/i, '') || '外部 Skill';
                    entryPath = resolveSkillEntry(entries.map(function (x) { return x.path; }), fallback);
                    rootPrefix = entryPath.slice(0, -'SKILL.md'.length);
                    selected = entries.filter(function (item) { return item.path.startsWith(rootPrefix); });
                    if (selected.length > skillPackageFiles_js_1.MAX_SKILL_PACKAGE_FILES)
                        throw new Error("Skill \u6587\u4EF6\u8FC7\u591A\uFF0C\u6700\u591A ".concat(skillPackageFiles_js_1.MAX_SKILL_PACKAGE_FILES, " \u4E2A"));
                    packageFiles = Object.create(null);
                    total = 0;
                    _i = 0, selected_1 = selected;
                    _f.label = 5;
                case 5:
                    if (!(_i < selected_1.length)) return [3 /*break*/, 19];
                    item = selected_1[_i];
                    if (Number(item.entry.uncompressedSize) > skillPackageFiles_js_1.MAX_SKILL_PACKAGE_BYTES - total)
                        throw new Error('Skill 文件包不能超过 12MB');
                    chunks = [];
                    stream = item.entry.stream();
                    _f.label = 6;
                case 6:
                    _f.trys.push([6, 11, 12, 17]);
                    _b = true, stream_1 = (e_1 = void 0, __asyncValues(stream));
                    _f.label = 7;
                case 7: return [4 /*yield*/, stream_1.next()];
                case 8:
                    if (!(stream_1_1 = _f.sent(), _c = stream_1_1.done, !_c)) return [3 /*break*/, 10];
                    _e = stream_1_1.value;
                    _b = false;
                    part = _e;
                    chunk = Buffer.from(part);
                    total += chunk.length;
                    if (total > skillPackageFiles_js_1.MAX_SKILL_PACKAGE_BYTES) {
                        stream.destroy();
                        throw new Error('Skill 文件包不能超过 12MB');
                    }
                    chunks.push(chunk);
                    _f.label = 9;
                case 9:
                    _b = true;
                    return [3 /*break*/, 7];
                case 10: return [3 /*break*/, 17];
                case 11:
                    e_1_1 = _f.sent();
                    e_1 = { error: e_1_1 };
                    return [3 /*break*/, 17];
                case 12:
                    _f.trys.push([12, , 15, 16]);
                    if (!(!_b && !_c && (_d = stream_1.return))) return [3 /*break*/, 14];
                    return [4 /*yield*/, _d.call(stream_1)];
                case 13:
                    _f.sent();
                    _f.label = 14;
                case 14: return [3 /*break*/, 16];
                case 15:
                    if (e_1) throw e_1.error;
                    return [7 /*endfinally*/];
                case 16: return [7 /*endfinally*/];
                case 17:
                    relative = item.path.slice(rootPrefix.length);
                    key = relative.toLowerCase() === 'skill.md' ? 'SKILL.md' : relative;
                    if (packageFiles[key])
                        throw new Error('Skill 包内文件路径重复');
                    packageFiles[key] = filePayload(Buffer.concat(chunks));
                    _f.label = 18;
                case 18:
                    _i++;
                    return [3 /*break*/, 5];
                case 19: return [2 /*return*/, createImportedSkill(packageFiles, fallback, { sourceType: 'zip', sourceRef: fileName })];
            }
        });
    });
}
