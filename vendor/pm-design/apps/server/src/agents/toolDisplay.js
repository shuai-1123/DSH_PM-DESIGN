"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.safeToolName = safeToolName;
exports.describeToolCall = describeToolCall;
/** Display only tool identity and a small allowlisted operation summary, never raw arguments. */
function safeToolName(value) {
    return typeof value === 'string' ? value.replace(/[^a-zA-Z0-9_.:-]/g, ' ').trim().slice(0, 80) || 'Tool' : 'Tool';
}
function fileLabel(value) {
    if (typeof value !== 'string')
        return '';
    var name = value.replace(/\\/g, '/').split('/').at(-1) || '';
    if (!/^[\p{L}\p{N}_. ()-]{1,80}\.(?:html?|css|[cm]?[jt]sx?|json|md|txt|ya?ml|png|jpe?g|webp|svg|py|sh)$/iu.test(name))
        return '';
    if (/token|secret|password|credential|api.?key|\.env|sk-[a-z0-9]/i.test(name))
        return '';
    return name;
}
var commands = { node: '运行脚本', nodejs: '运行脚本', python: '运行脚本', python3: '运行脚本', bash: '执行脚本', sh: '执行脚本', zsh: '执行脚本', npm: '运行项目命令', pnpm: '运行项目命令', npx: '运行项目工具', yarn: '运行项目命令', rg: '搜索文件', grep: '搜索内容', find: '查找文件', ls: '列出文件', cat: '读取文件', head: '读取文件', tail: '读取文件', sed: '处理文本', wc: '统计内容', curl: '请求接口', git: '执行版本操作', tsc: '检查类型', playwright: '浏览器验证', chromium: '浏览器验证', chrome: '浏览器验证', mkdir: '创建目录', cp: '复制文件', mv: '移动文件', rm: '删除文件', pwd: '查看工作目录' };
// Tokenize only enough shell syntax to identify executables. Never execute or expose shell source.
function shellTokens(command) {
    return (command.slice(0, 16000).match(/"(?:\\.|[^"\\])*"|'[^']*'|&&|\|\||[;|\n]|[^\s;|&]+/g) || []).slice(0, 100).map(function (t) { return /^['"]/.test(t) ? t.slice(1, -1) : t; });
}
function commandLabel(value, depth) {
    var _a;
    if (depth === void 0) { depth = 0; }
    if (typeof value !== 'string' || depth > 2)
        return '';
    var tokens = shellTokens(value);
    var start = 0;
    if (tokens[0] !== 'cd' && tokens.some(function (t) { return [';', '&&', '||', '|', '\n'].includes(t); }))
        return '多步骤命令（含读取、执行或检测）';
    // A leading directory change is setup, not the substantive tool operation.
    if (tokens[0] === 'cd') {
        var i = tokens.indexOf('&&');
        if (i < 0)
            return '';
        start = i + 1;
    }
    var executable = ((_a = (tokens[start] || '').replace(/\\/g, '/').split('/').at(-1)) === null || _a === void 0 ? void 0 : _a.replace(/\.exe$/i, '')) || '';
    if (!Object.hasOwn(commands, executable))
        return '';
    var args = tokens.slice(start + 1);
    if (/^(bash|sh|zsh)$/.test(executable) && /^-[a-z]*c[a-z]*$/.test(args[0] || ''))
        return commandLabel(args[1], depth + 1) || "".concat(executable, "\uFF08\u6267\u884C\u811A\u672C\uFF09");
    var file = /^(node|nodejs|python3?|bash|sh|zsh)$/.test(executable) ? fileLabel(args[0]) : '';
    return "".concat(executable).concat(file ? ' ' + file : '', "\uFF08").concat(commands[executable], "\uFF09");
}
function describeToolCall(name, input) {
    var _a, _b, _c, _d, _e;
    var tool = safeToolName(name), kind = tool.replace(/ToolCall$/, '').replace(/[^a-z]/gi, '').toLowerCase();
    var args = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
    if (/^(bash|shell|exec|execute|executecommand|runcommand|commandexecution)$/.test(kind)) {
        var detail = commandLabel((_b = (_a = args.command) !== null && _a !== void 0 ? _a : args.cmd) !== null && _b !== void 0 ? _b : args.script);
        return detail ? "".concat(tool, " \u00B7 ").concat(detail) : tool;
    }
    if (/^(read|readfile|write|writefile|edit|editfile|applypatch|readimage|viewimage)$/.test(kind)) {
        var file = fileLabel((_e = (_d = (_c = args.path) !== null && _c !== void 0 ? _c : args.file_path) !== null && _d !== void 0 ? _d : args.filePath) !== null && _e !== void 0 ? _e : args.filename);
        return file ? "".concat(tool, " \u00B7 ").concat(file) : tool;
    }
    return tool;
}
