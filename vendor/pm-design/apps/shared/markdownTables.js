"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.repairListWrappedTables = repairListWrappedTables;
/** Recover only complete GFM tables accidentally prefixed as separate list items.
 * This is presentation compatibility: it does not save or rewrite documents. */
function repairListWrappedTables(markdown) {
    var lines = markdown.split(/\r?\n/), out = [];
    var fence = '', fenceSize = 0, changed = false;
    var unwrap = function (line) { var _a; return (_a = line.match(/^[-*+][ \t]+(\|.*\|)[ \t]*$/)) === null || _a === void 0 ? void 0 : _a[1]; };
    var cells = function (row) { return row.slice(1, -1).split(/(?<!\\)\|/).map(function (cell) { return cell.trim(); }); };
    for (var i = 0; i < lines.length; i++) {
        var line = lines[i], marker = line.match(/^ {0,3}(`{3,}|~{3,})/);
        if (fence) {
            out.push(line);
            if (marker && marker[1][0] === fence && marker[1].length >= fenceSize && line.slice(marker[0].length).trim() === '')
                fence = '';
            continue;
        }
        if (marker) {
            fence = marker[1][0];
            fenceSize = marker[1].length;
            out.push(line);
            continue;
        }
        var header = unwrap(line), separator = i + 1 < lines.length ? unwrap(lines[i + 1]) : undefined;
        if (header && separator) {
            var columns = cells(header).length, dividers = cells(separator);
            if (columns >= 2 && dividers.length === columns && dividers.every(function (cell) { return /^:?-{3,}:?$/.test(cell); })) {
                var rows = [header, separator];
                var end = i + 2;
                while (end < lines.length) {
                    var row = unwrap(lines[end]);
                    if (!row || cells(row).length !== columns)
                        break;
                    rows.push(row);
                    end++;
                }
                changed = true;
                if (out.length && out[out.length - 1].trim())
                    out.push('');
                out.push.apply(out, rows);
                i = end - 1;
                continue;
            }
        }
        out.push(line);
    }
    return changed ? out.join('\n') : markdown;
}
