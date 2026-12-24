"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EXECUTION_RUNTIME = exports.PROTOTYPE_EXECUTION_TIMEOUT_MS = void 0;
exports.instrumentPrototypeScript = instrumentPrototypeScript;
exports.guardPrototypeExecution = guardPrototypeExecution;
var acorn_1 = require("acorn");
var CALL = ';window.__pmExecutionCheck();';
function instrumentPrototypeScript(source) {
    if (source.includes('__pmExecutionCheck'))
        return source;
    var root;
    try {
        root = (0, acorn_1.parse)(source, { ecmaVersion: 'latest', sourceType: 'script', allowReturnOutsideFunction: true });
    }
    catch (_a) {
        try {
            root = (0, acorn_1.parse)(source, { ecmaVersion: 'latest', sourceType: 'module' });
        }
        catch (_b) {
            return source;
        }
    }
    var inserts = [];
    var walk = function (node) {
        if (!node || typeof node !== 'object')
            return;
        if (['ForStatement', 'ForInStatement', 'ForOfStatement', 'WhileStatement', 'DoWhileStatement'].includes(node.type)) {
            var body = node.body;
            if (body.type === 'BlockStatement')
                inserts.push({ at: body.start + 1, text: CALL });
            else
                inserts.push({ at: body.start, text: '{' + CALL }, { at: body.end, text: '}' });
        }
        if (['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression'].includes(node.type)) {
            if (node.body.type === 'BlockStatement') {
                var at = node.body.start + 1;
                for (var _i = 0, _a = node.body.body; _i < _a.length; _i++) {
                    var statement = _a[_i];
                    if (!statement.directive)
                        break;
                    at = statement.end;
                }
                inserts.push({ at: at, text: CALL });
            }
            else
                inserts.push({ at: node.body.start, text: '(window.__pmExecutionCheck(),(' }, { at: node.body.end, text: '))' });
        }
        for (var _b = 0, _c = Object.entries(node); _b < _c.length; _b++) {
            var _d = _c[_b], key = _d[0], value = _d[1];
            if (key === 'start' || key === 'end')
                continue;
            if (Array.isArray(value))
                value.forEach(walk);
            else if (value && typeof value === 'object')
                walk(value);
        }
    };
    walk(root);
    var output = source;
    for (var _i = 0, _c = inserts.sort(function (a, b) { return b.at - a.at; }); _i < _c.length; _i++) {
        var edit = _c[_i];
        output = output.slice(0, edit.at) + edit.text + output.slice(edit.at);
    }
    return output;
}
exports.PROTOTYPE_EXECUTION_TIMEOUT_MS = 30 * 60 * 1000;
exports.EXECUTION_RUNTIME = "(()=>{let count=0,start=0;const report=message=>parent.postMessage({type:'pm-runtime-hint',text:'\u9884\u89C8\u811A\u672C\uFF1A'+String(message).slice(0,200)},'*');Object.defineProperty(window,'__pmExecutionCheck',{value:()=>{if(count===0){start=performance.now();setTimeout(()=>{count=0;},0);}if(++count%256===0&&performance.now()-start>".concat(exports.PROTOTYPE_EXECUTION_TIMEOUT_MS, "){report('\u6267\u884C\u8D85\u8FC7 30 \u5206\u949F\uFF0C\u5DF2\u4E2D\u65AD\u957F\u5FAA\u73AF\uFF0C\u8BF7\u7F29\u5C0F\u6570\u636E\u91CF\u6216\u4FEE\u590D\u903B\u8F91');throw Error('PM_PREVIEW_EXECUTION_TIMEOUT');}},writable:false,configurable:false});window.addEventListener('error',event=>report(event.message));window.addEventListener('unhandledrejection',event=>report(event.reason&&event.reason.message||'\u5F02\u6B65\u6267\u884C\u5931\u8D25'));})();");
/** Defense against accidental long loops; not a substitute for the iframe sandbox. */
function guardPrototypeExecution(html, options) {
    if (options === void 0) { options = {}; }
    if (/data-pm-execution-guard/.test(html))
        return html;
    var result = html.replace(/(<script\b[^>]*>)([\s\S]*?)(<\/script>)/gi, function (all, open, body, close) { return /\bsrc\s*=|type=["'](?:application\/json|application\/ld\+json)/i.test(open) ? all : open + instrumentPrototypeScript(body) + close; });
    result = result.replace(/(\bon[a-z]+\s*=\s*)(["'])([\s\S]*?)\2/gi, function (all, prefix, quote, body) { var decoded = body.replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, '&'); var guarded = instrumentPrototypeScript(decoded); if (guarded === decoded)
        return all; return prefix + quote + guarded.replace(/&/g, '&amp;').replace(quote === '"' ? /"/g : /'/g, quote === '"' ? '&quot;' : '&#39;') + quote; });
    if (!options.preserveAuthorDom)
        result = result.replace(/<img\b[^>]*>/gi, function (tag) { return /\bloading\s*=/.test(tag) ? tag : tag.replace(/\s*\/?>$/, ' loading="lazy" decoding="async">'); });
    var prefix = '<meta http-equiv="Content-Security-Policy" content="connect-src &#39;none&#39;; form-action &#39;none&#39;; object-src &#39;none&#39;; base-uri &#39;none&#39;"><script data-pm-execution-guard>' + exports.EXECUTION_RUNTIME + '</script>';
    if (/<head\b[^>]*>/i.test(result))
        return result.replace(/<head\b[^>]*>/i, '$&' + prefix);
    if (/<html\b[^>]*>/i.test(result))
        return result.replace(/<html\b[^>]*>/i, '$&<head>' + prefix + '</head>');
    return prefix + result;
}
