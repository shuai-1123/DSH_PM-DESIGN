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
Object.defineProperty(exports, "__esModule", { value: true });
exports.restoreSnapshotBindings = restoreSnapshotBindings;
/** Older snapshot writers omitted manual-page payload fields. Absence is not
 * an intentional blank; retain the matching current payload by stable scope ID. */
function restoreSnapshotBindings(snapshot, current) {
    var byId = new Map(current.map(function (binding) { return [binding.scopeId, binding]; }));
    return snapshot.map(function (binding) {
        var previous = byId.get(binding.scopeId);
        var omitted = !Object.prototype.hasOwnProperty.call(binding, 'pageKind') &&
            !Object.prototype.hasOwnProperty.call(binding, 'pageContent');
        if (!omitted)
            return binding;
        var manual = /^page-manual-(?:background|flowchart|mindmap|board)-/.test(binding.scopeId) ||
            ['background', 'flowchart', 'mindmap', 'board'].includes((previous === null || previous === void 0 ? void 0 : previous.pageKind) || '');
        if (!manual)
            return binding;
        if (!(previous === null || previous === void 0 ? void 0 : previous.pageKind) || typeof previous.pageContent !== 'string') {
            throw new Error('该旧快照未包含「' + binding.title + '」的页面资料，请选择完整快照恢复；当前数据未更改');
        }
        return __assign(__assign({}, binding), { pageKind: previous.pageKind, pageContent: previous.pageContent, assetKey: previous.assetKey });
    });
}
