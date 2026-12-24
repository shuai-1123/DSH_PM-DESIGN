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
exports.bindNewGeneratedScreens = bindNewGeneratedScreens;
var prototypePlatform_js_1 = require("../../shared/prototypePlatform.js");
var parse5_1 = require("parse5");
var prototypeSafety_js_1 = require("./prototypeSafety.js");
/** Add only newly generated real screen roots. Never remove or rename existing directory entries. */
function bindNewGeneratedScreens(before, after, directory) {
    var physical = new Set(), platforms = new Map();
    var walk = function (n) { var _a, _b; var id = (_b = (_a = n.attrs) === null || _a === void 0 ? void 0 : _a.find(function (a) { return a.name === 'id'; })) === null || _b === void 0 ? void 0 : _b.value; if (id) {
        physical.add(id);
        platforms.set(id, (0, prototypePlatform_js_1.resolvePrototypePlatform)(Object.fromEntries((n.attrs || []).map(function (a) { return [a.name, a.value]; }))));
    } if (!['script', 'style', 'template'].includes(n.tagName))
        for (var _i = 0, _c = n.childNodes || []; _i < _c.length; _i++) {
            var child = _c[_i];
            walk(child);
        } };
    walk((0, parse5_1.parse)(after));
    var previous = new Set((0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(before).map(function (s) { return s.id; }));
    var screens = (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(after).filter(function (s) { return s.kind === 'screen' && s.id && physical.has(s.id) && !previous.has(s.id); });
    var bindings = directory.bindings.map(function (b) { return (__assign({}, b)); }), navOrder = __spreadArray([], directory.navOrder, true);
    var _loop_1 = function (screen_1) {
        var id = screen_1.id, platform = platforms.get(id), title = String(screen_1.scope || id).trim();
        if (bindings.some(function (b) { return b.surfaceId === id; }) || screens.filter(function (s) { return s.scope === screen_1.scope; }).length > 1)
            return "continue";
        var blank = bindings.filter(function (b) { return !b.surfaceId && b.title === title; });
        if (blank.length === 1) {
            Object.assign(blank[0], __assign({ surfaceId: id, surfaceKind: 'screen', prototypeMode: 'ai' }, (platform ? { platform: platform } : {})));
            return "continue";
        }
        if (bindings.some(function (b) { return b.title === title; }))
            return "continue";
        var scopeId = 'screen-' + id;
        if (bindings.some(function (b) { return b.scopeId === scopeId; }))
            scopeId += '-generated';
        bindings.push(__assign({ scopeId: scopeId, title: title, surfaceId: id, surfaceKind: 'screen', manual: true, source: 'manual', prototypeMode: 'ai' }, (platform ? { platform: platform } : {})));
        navOrder.push(scopeId);
    };
    for (var _i = 0, screens_1 = screens; _i < screens_1.length; _i++) {
        var screen_1 = screens_1[_i];
        _loop_1(screen_1);
    }
    return { bindings: bindings, navOrder: navOrder };
}
