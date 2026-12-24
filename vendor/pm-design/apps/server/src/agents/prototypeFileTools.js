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
exports.prototypeFileTools = void 0;
exports.prototypeFileToolsForExecutionPlan = prototypeFileToolsForExecutionPlan;
exports.createPrototypeFileExecutor = createPrototypeFileExecutor;
var contentLimits_cjs_1 = require("../../../desktop/src/contentLimits.cjs");
var node_fs_1 = require("node:fs");
var node_path_1 = require("node:path");
var node_crypto_1 = require("node:crypto");
var digest = function (text) { return (0, node_crypto_1.createHash)('sha256').update(text).digest('hex'); };
exports.prototypeFileTools = ['read_file', 'search_file', 'batch_edit_file', 'replace_in_file', 'write_file'].map(function (name) { return ({ type: 'function', function: { name: name, description: { read_file: '读取隔离文件，返回内容、行号和当前 sha256；可分段读取。', search_file: '在隔离文件中按文字搜索，返回匹配行和当前 sha256。', batch_edit_file: '优先使用：一次提交同一文件的多处代码替换，按顺序处理全部 edits，最后一次写入；失败项单独返回，不撤销成功项。多个表头、数据行和脚本修改应放在同一批次。', replace_in_file: '按唯一代码片段修改隔离文件；先读取并提供当前 sha256，成功后可继续读取。', write_file: '写入完整隔离文件；先读取并提供当前 sha256，禁止省略未修改内容。' }[name], parameters: { type: 'object', properties: { file: { type: 'string', enum: ['prototype.html', 'PRD.md', 'TASK.md'] }, sha256: { type: 'string' }, start_line: { type: 'integer' }, line_count: { type: 'integer' }, query: { type: 'string' }, edits: { type: 'array', items: { type: 'object', properties: { old_text: { type: 'string' }, new_text: { type: 'string' } }, required: ['old_text', 'new_text'] } }, old_text: { type: 'string' }, new_text: { type: 'string' }, content: { type: 'string' } }, required: ['file'] } } }); });
function prototypeFileToolsForExecutionPlan(enabled) {
    if (enabled === void 0) { enabled = false; }
    if (!enabled)
        return exports.prototypeFileTools;
    return exports.prototypeFileTools.map(function (tool) { return (__assign(__assign({}, tool), { function: __assign(__assign({}, tool.function), { parameters: __assign(__assign({}, tool.function.parameters), { properties: __assign(__assign({}, tool.function.parameters.properties), { file: { type: 'string', enum: ['prototype.html', 'PRD.md', 'TASK.md', 'execution-plan.json'] } }) }) }) })); });
}
function createPrototypeFileExecutor(root, allowPrd, allowExecutionPlan) {
    if (allowPrd === void 0) { allowPrd = false; }
    if (allowExecutionPlan === void 0) { allowExecutionPlan = false; }
    var realRoot = node_fs_1.default.realpathSync(root);
    var readHashes = new Map();
    return function (name, args) {
        if (!exports.prototypeFileTools.some(function (tool) { return tool.function.name === name; }))
            throw new Error('未知文件工具');
        var file = String(args.file || '');
        if (!__spreadArray(['prototype.html', 'PRD.md', 'TASK.md'], (allowExecutionPlan ? ['execution-plan.json'] : []), true).includes(file))
            throw new Error('仅允许操作本次隔离文件');
        var target = node_path_1.default.join(realRoot, file);
        if (node_fs_1.default.lstatSync(target).isSymbolicLink() || node_fs_1.default.realpathSync(target) !== target)
            throw new Error('隔离文件路径无效');
        var original = node_fs_1.default.readFileSync(target, 'utf8'), hash = digest(original);
        if (name === 'read_file' || name === 'search_file') {
            readHashes.set(file, hash);
            var lines = original.split('\n');
            if (name === 'search_file') {
                var query_1 = String(args.query || '');
                if (!query_1)
                    throw new Error('请提供搜索文字');
                return { file: file, sha256: hash, total_lines: lines.length, matches: lines.flatMap(function (text, index) { return text.includes(query_1) ? [{ line: index + 1, text: text }] : []; }).slice(0, 100) };
            }
            var start = Math.max(1, Math.floor(Number(args.start_line) || 1)), count = Math.min(500, Math.max(1, Math.floor(Number(args.line_count) || 200)));
            return { file: file, sha256: hash, total_lines: lines.length, start_line: start, content: lines.slice(start - 1, start - 1 + count).join('\n') };
        }
        if (file === 'TASK.md' || (file === 'PRD.md' && !allowPrd))
            throw new Error('该文件本轮只读');
        if (args.sha256 !== hash || readHashes.get(file) !== hash)
            throw new Error('文件已变化或尚未读取，请重新读取后继续修改');
        if (file === 'execution-plan.json' && typeof args.content === 'string' && Buffer.byteLength(args.content) > 65536)
            throw new Error('执行计划超过大小限制');
        var next;
        var batchResults;
        if (name === 'batch_edit_file') {
            if (!Array.isArray(args.edits) || !args.edits.length)
                throw new Error('必须提供非空 edits 数组');
            next = original;
            batchResults = [];
            for (var _i = 0, _a = args.edits.entries(); _i < _a.length; _i++) {
                var _b = _a[_i], index = _b[0], edit = _b[1];
                if (!edit || typeof edit.old_text !== 'string' || !edit.old_text || typeof edit.new_text !== 'string') {
                    batchResults.push({ index: index, status: 'invalid' });
                    continue;
                }
                var matches = next.split(edit.old_text).length - 1;
                if (matches !== 1) {
                    batchResults.push({ index: index, status: matches ? 'ambiguous' : 'not_found', matches: matches });
                    continue;
                }
                var start = next.indexOf(edit.old_text);
                next = next.slice(0, start) + edit.new_text + next.slice(start + edit.old_text.length);
                batchResults.push({ index: index, status: 'applied', matches: 1 });
            }
        }
        else if (name === 'write_file') {
            if (typeof args.content !== 'string' || !args.content.trim())
                throw new Error('必须提供完整文件内容');
            next = args.content;
        }
        else {
            if (typeof args.old_text !== 'string' || !args.old_text || typeof args.new_text !== 'string')
                throw new Error('必须提供 old_text 和 new_text');
            var first = original.indexOf(args.old_text);
            if (first < 0 || original.indexOf(args.old_text, first + args.old_text.length) >= 0)
                throw new Error('代码片段未唯一命中，请搜索并重新读取准确片段');
            next = original.slice(0, first) + args.new_text + original.slice(first + args.old_text.length);
        }
        if (Buffer.byteLength(next) > contentLimits_cjs_1.MAX_PROTOTYPE_FILE_BYTES)
            throw new Error('原型文件超过 10MiB，请缩小本次写入');
        if (next !== original) {
            var temporary = target + '.' + (0, node_crypto_1.randomUUID)() + '.tmp';
            try {
                node_fs_1.default.writeFileSync(temporary, next, { flag: 'wx' });
                node_fs_1.default.renameSync(temporary, target);
            }
            finally {
                if (node_fs_1.default.existsSync(temporary))
                    node_fs_1.default.unlinkSync(temporary);
            }
        }
        var after = digest(next);
        readHashes.set(file, after);
        return __assign({ file: file, sha256: after, changed: next !== original, bytes: Buffer.byteLength(next) }, (batchResults ? { edits: batchResults, applied: batchResults.filter(function (item) { return item.status === 'applied'; }).length, failed: batchResults.filter(function (item) { return item.status !== 'applied'; }).length } : {}));
    };
}
