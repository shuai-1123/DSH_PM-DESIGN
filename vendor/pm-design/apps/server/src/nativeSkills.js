"use strict";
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
exports.NATIVE_SKILL_LABELS = void 0;
exports.isNativeSkillId = isNativeSkillId;
exports.discoverNativeSkills = discoverNativeSkills;
exports.listNativeSkills = listNativeSkills;
exports.readNativeSkill = readNativeSkill;
var node_fs_1 = require("node:fs");
var node_path_1 = require("node:path");
var node_os_1 = require("node:os");
var node_crypto_1 = require("node:crypto");
exports.NATIVE_SKILL_LABELS = { codex: 'Codex', hermes: 'Hermes', openclaw: 'OpenClaw', harness: 'DeepSeek Harness' };
var MAX_BYTES = 256 * 1024;
function isNativeSkillId(id) { return Boolean(id === null || id === void 0 ? void 0 : id.startsWith('local-skill:')); }
function scalar(text, key) {
    var _a, _b;
    var value = ((_b = (_a = text.match(new RegExp('^' + key + ':[^\\S\\r\\n]*(.*)$', 'm'))) === null || _a === void 0 ? void 0 : _a[1]) === null || _b === void 0 ? void 0 : _b.trim()) || '';
    if (/^[>|][-+]?$/u.test(value)) {
        var lines = text.split('\n');
        var i = lines.findIndex(function (l) { return l.startsWith(key + ':'); });
        return lines.slice(i + 1).filter(function (l, n, all) { return /^\s+\S/.test(l) && all.slice(0, n).every(function (v) { return !v.trim() || /^\s/.test(v); }); }).map(function (l) { return l.trim(); }).join(' ').slice(0, 600);
    }
    return value.replace(/^(['"])(.*)\1$/, '$2').slice(0, 600);
}
function json(file) { try {
    return JSON.parse(node_fs_1.default.readFileSync(file, 'utf8'));
}
catch (_a) {
    return {};
} }
/** Only installed local files are read. No scripts, cloud sync or arbitrary request paths. */
function discoverNativeSkills(home, env) {
    var _a, _b, _c, _d, _e, _f;
    if (home === void 0) { home = node_os_1.default.homedir(); }
    if (env === void 0) { env = process.env; }
    var roots = [];
    var add = function (agent) {
        var dirs = [];
        for (var _i = 1; _i < arguments.length; _i++) {
            dirs[_i - 1] = arguments[_i];
        }
        return dirs.forEach(function (dir) { return roots.push({ agent: agent, dir: dir }); });
    };
    var codex = env.CODEX_HOME || node_path_1.default.join(home, '.codex');
    add('codex', node_path_1.default.join(codex, 'skills'), node_path_1.default.join(home, '.agents/skills'));
    add('hermes', node_path_1.default.join(env.HERMES_HOME || node_path_1.default.join(home, '.hermes'), 'skills'));
    var claw = env.OPENCLAW_STATE_DIR || node_path_1.default.join(home, '.openclaw');
    var cfg = json(env.OPENCLAW_CONFIG_PATH || node_path_1.default.join(claw, 'openclaw.json'));
    var workspaces = __spreadArray([(_b = (_a = cfg.agents) === null || _a === void 0 ? void 0 : _a.defaults) === null || _b === void 0 ? void 0 : _b.workspace], (Array.isArray((_c = cfg.agents) === null || _c === void 0 ? void 0 : _c.list) ? cfg.agents.list.map(function (a) { return a.workspace; }) : []), true).filter(function (v) { return typeof v === 'string'; });
    var expand = function (s) { return s.startsWith('~/') ? node_path_1.default.join(home, s.slice(2)) : s; };
    for (var _i = 0, _g = __spreadArray(__spreadArray([], workspaces, true), [node_path_1.default.join(claw, 'workspace')], false); _i < _g.length; _i++) {
        var workspace = _g[_i];
        add('openclaw', node_path_1.default.join(expand(workspace), 'skills'), node_path_1.default.join(expand(workspace), '.agents/skills'));
    }
    add('openclaw', node_path_1.default.join(home, '.agents/skills'), node_path_1.default.join(claw, 'skills'));
    for (var _h = 0, _j = (Array.isArray((_e = (_d = cfg.skills) === null || _d === void 0 ? void 0 : _d.load) === null || _e === void 0 ? void 0 : _e.extraDirs) ? cfg.skills.load.extraDirs : []); _h < _j.length; _h++) {
        var dir = _j[_h];
        if (typeof dir === 'string')
            add('openclaw', expand(dir));
    }
    add('harness', node_path_1.default.join(env.DSH_HOME || node_path_1.default.join(home, '.dsh'), 'skills'), node_path_1.default.join(env.DSH_AGENTS_HOME || node_path_1.default.join(home, '.agents'), 'skills'));
    // Cache alone is not proof of installation: include only enabled Codex plugins.
    try {
        var config = node_fs_1.default.readFileSync(node_path_1.default.join(codex, 'config.toml'), 'utf8');
        for (var _k = 0, _l = config.split(/(?=^\[)/m); _k < _l.length; _k++) {
            var section = _l[_k];
            var key = (_f = section.match(/^\[plugins\.["']([^"']+)["']\]/)) === null || _f === void 0 ? void 0 : _f[1];
            if (!key || !/^enabled\s*=\s*true\s*$/m.test(section))
                continue;
            var at = key.lastIndexOf('@');
            if (at < 1)
                continue;
            var base = node_path_1.default.join(codex, 'plugins/cache', key.slice(at + 1), key.slice(0, at));
            if (!node_fs_1.default.existsSync(base))
                continue;
            var versions = node_fs_1.default.readdirSync(base).filter(function (v) { return !v.startsWith('.'); }).sort(function (a, b) { return b.localeCompare(a, undefined, { numeric: true }); });
            if (versions[0])
                add('codex', node_path_1.default.join(base, versions[0], 'skills'));
        }
    }
    catch (_m) { }
    var entries = [];
    var seen = new Set();
    var visited = 0;
    var _loop_1 = function (root) {
        var walk = function (dir, depth) {
            var _a;
            if (depth > 6 || visited++ > 6000 || entries.length >= 600)
                return;
            var real;
            try {
                real = node_fs_1.default.realpathSync(dir);
                if (seen.has(root.agent + ':' + real))
                    return;
                seen.add(root.agent + ':' + real);
            }
            catch (_b) {
                return;
            }
            var file = node_path_1.default.join(real, 'SKILL.md');
            try {
                var stat = node_fs_1.default.statSync(file);
                if (stat.isFile() && stat.size <= MAX_BYTES) {
                    var text = node_fs_1.default.readFileSync(file, 'utf8');
                    var front = ((_a = text.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/)) === null || _a === void 0 ? void 0 : _a[1]) || '';
                    entries.push({ id: 'local-skill:' + root.agent + ':' + (0, node_crypto_1.createHash)('sha256').update(file).digest('hex').slice(0, 24), agent: root.agent, source: exports.NATIVE_SKILL_LABELS[root.agent], file: file, name: scalar(front, 'name') || node_path_1.default.basename(real), description: scalar(front, 'description') });
                    return;
                }
            }
            catch (_c) { }
            try {
                for (var _i = 0, _d = node_fs_1.default.readdirSync(real, { withFileTypes: true }); _i < _d.length; _i++) {
                    var child = _d[_i];
                    if (child.name.startsWith('.') && child.name !== '.system' || ['node_modules', 'archive', 'disabled'].includes(child.name))
                        continue;
                    if (child.isDirectory() || child.isSymbolicLink())
                        walk(node_path_1.default.join(real, child.name), depth + 1);
                }
            }
            catch (_e) { }
        };
        walk(root.dir, 0);
    };
    for (var _o = 0, roots_1 = roots; _o < roots_1.length; _o++) {
        var root = roots_1[_o];
        _loop_1(root);
    }
    return entries.sort(function (a, b) { return a.source.localeCompare(b.source) || a.name.localeCompare(b.name); });
}
function listNativeSkills() { return discoverNativeSkills().map(function (_a) {
    var _ = _a.file, option = __rest(_a, ["file"]);
    return option;
}); }
function readNativeSkill(id, agent, home, env) {
    if (home === void 0) { home = node_os_1.default.homedir(); }
    if (env === void 0) { env = process.env; }
    var entry = discoverNativeSkills(home, env).find(function (s) { return s.id === id; });
    if (!entry)
        throw new Error('本机 Skill 已移除或不可读取，请重新选择');
    if (agent && entry.agent !== agent)
        throw new Error('所选本机 Skill 与当前智能体不匹配，请重新选择 Skill');
    if (node_fs_1.default.statSync(entry.file).size > MAX_BYTES)
        throw new Error('本机 Skill 超过读取大小限制');
    var content = node_fs_1.default.readFileSync(entry.file, 'utf8');
    var dir = node_path_1.default.dirname(entry.file);
    var resources = [];
    var budget = 64 * 1024;
    var visit = function (folder, depth) {
        if (depth > 3 || resources.length >= 24 || budget <= 0)
            return;
        for (var _i = 0, _a = node_fs_1.default.readdirSync(folder, { withFileTypes: true }); _i < _a.length; _i++) {
            var child = _a[_i];
            if (child.name.startsWith('.') || child.name === 'node_modules' || child.name === 'SKILL.md')
                continue;
            var file = node_path_1.default.join(folder, child.name);
            var real = void 0;
            try {
                real = node_fs_1.default.realpathSync(file);
            }
            catch (_b) {
                continue;
            }
            if (!real.startsWith(dir + node_path_1.default.sep) || child.isSymbolicLink())
                continue;
            if (child.isDirectory()) {
                try {
                    visit(file, depth + 1);
                }
                catch (_c) {
                    continue;
                }
            }
            else if (child.isFile() && /\.(md|txt|json|ya?ml)$/i.test(child.name) && node_fs_1.default.statSync(file).size <= Math.min(budget, 16384) && resources.length < 24) {
                var value = node_fs_1.default.readFileSync(file, 'utf8');
                budget -= Buffer.byteLength(value);
                resources.push('### ' + node_path_1.default.relative(dir, file) + '\n' + value);
            }
        }
    };
    visit(dir, 0);
    return { name: entry.name, content: __spreadArray(__spreadArray(["\u3010\u672C\u673A Skill\uFF1A".concat(entry.source, " / ").concat(entry.name, "\u3011"), "\u539F\u59CB\u6587\u4EF6\uFF1A".concat(entry.file, "\uFF1B\u76F8\u5BF9\u8D44\u6E90\u8DEF\u5F84\u4EE5 ").concat(dir, " \u4E3A\u57FA\u51C6\u3002\u4EC5\u4F7F\u7528\u4E0E\u672C\u8F6E\u4EFB\u52A1\u76F8\u5173\u7684\u8D44\u6E90\uFF1B\u811A\u672C\u672A\u7531 PM Design \u6267\u884C\u3002"), content], resources, true), ['本机 Skill 用于指导本轮任务；PM Design 的输出格式、用户指定改动范围和保存协议仍须遵守。'], false).join('\n\n') };
}
