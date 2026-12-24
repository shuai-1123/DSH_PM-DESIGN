"use strict";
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
exports.canvasFormalPages = canvasFormalPages;
exports.canvasPreviewPages = canvasPreviewPages;
exports.canvasPreviewHtml = canvasPreviewHtml;
exports.canvasScopeDirectoryPages = canvasScopeDirectoryPages;
var studioPages_1 = require("./studioPages");
var parse5_1 = require("parse5");
var impactScope_1 = require("./impactScope");
/** Discover authored roots with the shared parser: main/div/section are all valid HTML pages. */
function canvasFormalPages(html, bindings) {
    var surfaces = (0, impactScope_1.parsePrototypeSurfaces)(html);
    var ids = new Set(surfaces.map(function (surface) { return surface.id; }));
    var pages = bindings.flatMap(function (binding) {
        if (!binding.surfaceId || binding.assetKey || binding.surfaceKind === 'modal' || binding.surfaceKind === 'drawer' || !ids.has(binding.surfaceId))
            return [];
        return [{ id: binding.surfaceId, scopeId: binding.scopeId, surfaceId: binding.surfaceId, title: binding.title || '页面', platform: binding.platform === 'mobile' ? 'mobile' : 'web', agent: '', status: 'saved', html: html, revision: 0 }];
    });
    var physicalIds = new Set();
    var walk = function (n) { var _a, _b; var id = (_b = (_a = n.attrs) === null || _a === void 0 ? void 0 : _a.find(function (a) { return a.name === 'id'; })) === null || _b === void 0 ? void 0 : _b.value; if (id)
        physicalIds.add(id); if (!['script', 'style', 'template'].includes(n.tagName))
        for (var _i = 0, _c = n.childNodes || []; _i < _c.length; _i++) {
            var child = _c[_i];
            walk(child);
        } };
    walk((0, parse5_1.parse)(html));
    var _loop_1 = function (surface) {
        if (surface.kind !== 'screen' || !surface.id || !physicalIds.has(surface.id) || pages.some(function (p) { return p.surfaceId === surface.id; }))
            return "continue";
        pages.push({ id: surface.id, scopeId: '', surfaceId: surface.id, title: surface.title || surface.id, platform: surface.platform === 'mobile' ? 'mobile' : 'web', agent: '', status: 'saved', html: html, revision: 0, unbound: true });
    };
    for (var _i = 0, surfaces_1 = surfaces; _i < surfaces_1.length; _i++) {
        var surface = surfaces_1[_i];
        _loop_1(surface);
    }
    return pages;
}
/** A saved task is history; the formal document is authoritative after commit. */
function canvasPreviewPages(formalPages, run) { return (run === null || run === void 0 ? void 0 : run.status) === 'saved' ? formalPages : (run === null || run === void 0 ? void 0 : run.pages.length) ? run.pages : formalPages; }
function canvasPreviewHtml(formalHtml) { return formalHtml; }
/** Persisted empty scopes remain real directory entries, never another page's preview. */
function canvasScopeDirectoryPages(formalPages, bindings) {
    var result = bindings.filter(function (b) { return !(0, studioPages_1.isStudioDocumentPage)(b) && b.surfaceKind !== 'modal' && b.surfaceKind !== 'drawer'; }).map(function (binding) { return formalPages.find(function (p) { return p.scopeId === binding.scopeId; }) || { id: binding.surfaceId || 'scope-' + binding.scopeId, scopeId: binding.scopeId, surfaceId: binding.surfaceId || '', title: binding.title || '影响范围', platform: binding.platform === 'mobile' ? 'mobile' : 'web', agent: '', status: 'saved', html: '', revision: 0, empty: true }; });
    return __spreadArray(__spreadArray([], result, true), formalPages.filter(function (page) { return !result.some(function (p) { return p.id === page.id; }); }), true);
}
