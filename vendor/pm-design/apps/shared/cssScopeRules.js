"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.mapCssRuleSelectors = mapCssRuleSelectors;
exports.dedupeCssRuleBlocks = dedupeCssRuleBlocks;
/** Rewrite rule selectors without flattening conditional CSS or keyframes. */
function mapCssRuleSelectors(css, transform) {
    // Delimiters inside comments, strings, attributes and functions are not rules.
    function boundary(start, end, stops) {
        var quote = '', depth = 0;
        for (var i = start; i < end; i++) {
            var ch = css[i];
            if (ch === '\\') {
                i++;
                continue;
            }
            if (quote) {
                if (ch === quote)
                    quote = '';
                continue;
            }
            if (ch === '"' || ch === "'") {
                quote = ch;
                continue;
            }
            if (ch === '/' && css[i + 1] === '*') {
                var close_1 = css.indexOf('*/', i + 2);
                i = close_1 < 0 ? end : close_1 + 1;
                continue;
            }
            if (ch === '(' || ch === '[')
                depth++;
            else if (ch === ')' || ch === ']')
                depth--;
            else if (!depth && stops.includes(ch))
                return i;
        }
        return end;
    }
    function rules(start, end, context) {
        if (context === void 0) { context = ""; }
        var out = [];
        var pos = start;
        while (pos < end) {
            var open_1 = boundary(pos, end, '{;');
            if (open_1 === end)
                break;
            var header = css.slice(pos, open_1).replace(/\/\*[\s\S]*?\*\//g, '').trim();
            if (css[open_1] === ';') {
                if (header.startsWith('@'))
                    out.push(header + ';');
                pos = open_1 + 1;
                continue;
            }
            var close_2 = open_1 + 1, level = 1;
            while (level && close_2 < end) {
                close_2 = boundary(close_2, end, '{}');
                if (close_2 === end)
                    break;
                level += css[close_2] === '{' ? 1 : -1;
                if (level)
                    close_2++;
            }
            if (level)
                break; // Do not turn malformed conditional rules into global CSS.
            var body = css.slice(open_1 + 1, close_2);
            if (/^@(?:media|supports|container|layer|document|scope|starting-style)\b/i.test(header)) {
                out.push("".concat(header, "{").concat(rules(open_1 + 1, close_2, context + "\n" + header), "}"));
            }
            else if (header.startsWith('@')) {
                out.push("".concat(header, "{").concat(body, "}"));
            }
            else {
                var selectors = [];
                var from = pos;
                while (from < open_1) {
                    var comma = boundary(from, open_1, ',');
                    var scoped = transform(css.slice(from, comma).replace(/\/\*[\s\S]*?\*\//g, '').trim(), context, body);
                    if (scoped)
                        selectors.push(scoped);
                    from = comma + 1;
                }
                if (selectors.length)
                    out.push("".concat(selectors.join(', '), "{").concat(body, "}"));
            }
            pos = close_2 + 1;
        }
        return out.join('\n');
    }
    return rules(0, css.length);
}
/** Remove exact repeated rule blocks at their earlier positions, keeping cascade order.
 * Layer declarations and unknown at-rules remain untouched because first appearance
 * can be significant. Never merge declarations or selectors with different bodies. */
function dedupeCssRuleBlocks(css) {
    var chunks = [];
    var start = 0, depth = 0, quote = '', comment = false, brackets = 0;
    for (var i = 0; i < css.length; i++) {
        var ch = css[i];
        if (comment) {
            if (ch === '*' && css[i + 1] === '/') {
                comment = false;
                i++;
            }
            continue;
        }
        if (ch === '\\') {
            i++;
            continue;
        }
        if (quote) {
            if (ch === quote)
                quote = '';
            continue;
        }
        if (ch === '/' && css[i + 1] === '*') {
            comment = true;
            i++;
            continue;
        }
        if (ch === '"' || ch === "'") {
            quote = ch;
            continue;
        }
        if (ch === '(' || ch === '[')
            brackets++;
        if (ch === ')' || ch === ']')
            brackets--;
        if (brackets)
            continue;
        if (ch === '{')
            depth++;
        if (ch === '}')
            depth--;
        if (depth < 0 || brackets < 0)
            return css;
        if (depth === 0 && (ch === '}' || ch === ';')) {
            var text = css.slice(start, i + 1).trim();
            var key = text.replace(/^(?:\s*\/\*[\s\S]*?\*\/)+\s*/, '').trim();
            var safe = ch === '}' && (!key.startsWith('@') || /^@(media|supports|container)\b/i.test(key) && !/@(?:layer|import|namespace|property)\b/i.test(key));
            chunks.push({ text: text, key: safe ? key : null });
            start = i + 1;
        }
    }
    if (depth || brackets || quote || comment)
        return css;
    var seen = new Set();
    var kept = [];
    for (var i = chunks.length - 1; i >= 0; i--) {
        var _a = chunks[i], text = _a.text, key = _a.key;
        if (key && seen.has(key))
            continue;
        if (key)
            seen.add(key);
        kept.push(text);
    }
    if (kept.length === chunks.length)
        return css;
    return kept.reverse().join('\n') + css.slice(start);
}
