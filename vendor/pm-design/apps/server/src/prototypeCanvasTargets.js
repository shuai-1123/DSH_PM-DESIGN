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
exports.resolveCanvasTargets = resolveCanvasTargets;
/** Resolve only the current confirmed inventory; existing identities are never regenerated. */
function resolveCanvasTargets(pages, bindings, actualIds) {
    var used = new Set(), titles = new Set();
    return pages.map(function (page) {
        if (!page || typeof page.title !== 'string' || !page.title.trim() || page.title.length > 100)
            throw Error('请填写有效的页面名称');
        var title = page.title.trim(), sameTitle = bindings.filter(function (b) { return b.title === title; });
        var bound = page.scopeId ? bindings.find(function (b) { return b.scopeId === page.scopeId; }) : page.surfaceId ? bindings.find(function (b) { return b.surfaceId === page.surfaceId; }) : sameTitle.length === 1 ? sameTitle[0] : undefined;
        if (page.scopeId && !bound || page.surfaceId && (!actualIds.has(page.surfaceId) && (bound === null || bound === void 0 ? void 0 : bound.surfaceId) !== page.surfaceId) || bound && page.surfaceId && bound.surfaceId !== page.surfaceId)
            throw Error('确认的页面绑定已失效，请重新确认影响范围');
        if (!bound && sameTitle.length)
            throw Error('页面名称对应多个范围，请明确已有页面绑定');
        var surfaceId = (bound === null || bound === void 0 ? void 0 : bound.surfaceId) || page.surfaceId || page.requestedId, scopeId = bound === null || bound === void 0 ? void 0 : bound.scopeId;
        if (page.requestedId && !bound && (!/^page_[a-zA-Z0-9_-]{1,80}$/.test(page.requestedId) || actualIds.has(page.requestedId)))
            throw Error('新页面标识已占用，请重新确认范围');
        if (bound && bound.surfaceKind && bound.surfaceKind !== 'screen')
            throw Error('弹窗和抽屉请保留在所属页面影响范围中');
        if (surfaceId && used.has(surfaceId) || titles.has(title))
            throw Error('本次影响范围包含重复页面');
        if (surfaceId)
            used.add(surfaceId);
        titles.add(title);
        return __assign(__assign({}, page), { title: (bound === null || bound === void 0 ? void 0 : bound.title) || title, surfaceId: surfaceId, scopeId: scopeId, platform: (bound === null || bound === void 0 ? void 0 : bound.platform) || page.platform, existing: Boolean(surfaceId && actualIds.has(surfaceId)) });
    });
}
