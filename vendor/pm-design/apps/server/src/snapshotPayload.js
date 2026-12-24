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
exports.readSnapshotBindings = readSnapshotBindings;
exports.installSnapshotWriteGuard = installSnapshotWriteGuard;
exports.repairSnapshotPageFields = repairSnapshotPageFields;
/** Snapshot persistence must not use UI binding normalization: it is a lossless archive. */
function readSnapshotBindings(json) {
    var _a;
    var value = JSON.parse(json);
    var bindings = Array.isArray(value) ? value :
        (value && typeof value === 'object' && !('bindings' in value) ? [] : value === null || value === void 0 ? void 0 : value.bindings);
    var navOrder = Array.isArray(value) ? [] : ((_a = value === null || value === void 0 ? void 0 : value.navOrder) !== null && _a !== void 0 ? _a : []);
    if (!Array.isArray(bindings) || bindings.some(function (item) { return !item || typeof item !== 'object' || Array.isArray(item); }) ||
        !Array.isArray(navOrder) || navOrder.some(function (item) { return typeof item !== 'string'; })) {
        throw new Error('无法记录快照：页面数据格式无效，未写入不完整快照');
    }
    return { bindings: bindings, navOrder: navOrder };
}
/** Persisted guard also protects a shared database from an already-running old binary.
 * Only reject fields dropped from the exact current binding revision; do not invent
 * content for legacy source records that were already incomplete. */
function installSnapshotWriteGuard(db) {
    db.exec("CREATE TRIGGER IF NOT EXISTS snapshot_binding_fields_insert_v1\n    BEFORE INSERT ON project_snapshots\n    WHEN EXISTS (\n      SELECT 1 FROM scope_bindings s,\n        json_each(CASE WHEN json_type(s.bindings_json) = 'array' THEN s.bindings_json\n          ELSE json_extract(s.bindings_json, '$.bindings') END) original,\n        json_each(NEW.snapshot_json, '$.bindings') captured\n      WHERE s.project_id = NEW.project_id\n        AND s.revision = json_extract(NEW.snapshot_json, '$.bindingsRevision')\n        AND json_extract(original.value, '$.scopeId') = json_extract(captured.value, '$.scopeId')\n        AND (\n          (json_type(original.value, '$.pageKind') IS NOT NULL AND json_type(captured.value, '$.pageKind') IS NULL)\n          OR (json_type(original.value, '$.pageContent') IS NOT NULL AND json_type(captured.value, '$.pageContent') IS NULL)\n          OR (json_type(original.value, '$.assetKey') IS NOT NULL AND json_type(captured.value, '$.assetKey') IS NULL)\n        )\n    ) BEGIN SELECT RAISE(ABORT, 'Snapshot writer omitted page payload fields; update the writer'); END;");
}
var pageFields = ['pageKind', 'pageContent', 'assetKey'];
var own = function (value, key) { return Object.prototype.hasOwnProperty.call(value, key); };
var stable = function (value) { return JSON.stringify(value, function (_key, item) {
    return item && typeof item === 'object' && !Array.isArray(item)
        ? Object.fromEntries(Object.keys(item).sort().map(function (key) { return [key, item[key]]; })) : item;
}); };
var core = function (binding) { return stable(Object.fromEntries(Object.entries(binding).filter(function (_a) {
    var key = _a[0];
    return !pageFields.includes(key);
}))); };
/** Caller must supply snapshots from the same project. No current-data fallback:
 * only a complete, unambiguous copy of the identical binding revision is evidence. */
function repairSnapshotPageFields(target, candidates) {
    if (!Array.isArray(target === null || target === void 0 ? void 0 : target.bindings) || !Number.isInteger(target.bindingsRevision))
        return null;
    var donors = candidates.filter(function (item) { return (item === null || item === void 0 ? void 0 : item.bindingsRevision) === target.bindingsRevision && Array.isArray(item.bindings); });
    var changed = false;
    var bindings = target.bindings.map(function (binding) {
        if (pageFields.every(function (key) { return own(binding, key); }))
            return binding;
        var matches = donors.flatMap(function (item) { return item.bindings; }).filter(function (item) {
            return item.scopeId === binding.scopeId && core(item) === core(binding) &&
                ['background', 'flowchart', 'mindmap', 'board'].includes(item.pageKind) && typeof item.pageContent === 'string' &&
                pageFields.every(function (key) { return own(item, key); }) &&
                pageFields.every(function (key) { return !own(binding, key) || stable(binding[key]) === stable(item[key]); });
        });
        if (!matches.length || new Set(matches.map(function (item) { return stable(pageFields.map(function (key) { return item[key]; })); })).size !== 1)
            return binding;
        changed = true;
        return __assign(__assign({}, binding), Object.fromEntries(pageFields.filter(function (key) { return !own(binding, key); }).map(function (key) { return [key, matches[0][key]]; })));
    });
    return changed ? __assign(__assign({}, target), { bindings: bindings }) : null;
}
