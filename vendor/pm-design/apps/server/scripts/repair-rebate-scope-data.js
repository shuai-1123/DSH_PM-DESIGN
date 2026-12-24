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
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g = Object.create((typeof Iterator === "function" ? Iterator : Object).prototype);
    return g.next = verb(0), g["throw"] = verb(1), g["return"] = verb(2), typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (g && (g = 0, op[0] && (_ = 0)), _) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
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
/** One-off revision-checked repair; writes only through the authenticated document API. */
var node_fs_1 = require("node:fs");
var prototypeSafety_ts_1 = require("../src/prototypeSafety.ts");
var projectId = 'DRmxNgXy-z4G3o1mCy6Qf';
var base = process.env.PM_DESIGN_BASE_URL;
var token = process.env.PM_DESIGN_TOKEN;
if (!base || !token)
    throw Error('Missing configured PM Design connection');
function request(path, body) {
    return __awaiter(this, void 0, void 0, function () {
        var r, d;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0: return [4 /*yield*/, fetch("".concat(base, "/api/projects/").concat(projectId).concat(path), __assign({ method: body ? 'POST' : 'GET', headers: { authorization: "Bearer ".concat(token), 'content-type': 'application/json' } }, (body ? { body: JSON.stringify(body) } : {})))];
                case 1:
                    r = _a.sent();
                    return [4 /*yield*/, r.json()];
                case 2:
                    d = _a.sent();
                    if (!r.ok)
                        throw Error(d.error || String(r.status));
                    return [2 /*return*/, d];
            }
        });
    });
}
function main() {
    return __awaiter(this, void 0, void 0, function () {
        var plan, saved, current, _a, prototype, prd, bindingDoc, surfaces, bindings, changed, html, _loop_1, _i, _b, surface, corrected, writes;
        var _c, _d;
        return __generator(this, function (_e) {
            switch (_e.label) {
                case 0:
                    if (!process.argv.includes('--apply')) return [3 /*break*/, 3];
                    plan = JSON.parse(node_fs_1.default.readFileSync('/tmp/pm-rebate-scope-repair.json', 'utf8'));
                    return [4 /*yield*/, request('/documents/mutation', { writes: plan.writes, reason: 'repair_prototype_surface_scope_metadata' })];
                case 1:
                    saved = _e.sent();
                    console.log(JSON.stringify({ saved: (_c = saved.documents) === null || _c === void 0 ? void 0 : _c.map(function (d) { return ({ type: d.type, revision: d.revision }); }) }));
                    return [4 /*yield*/, request('/documents/prototype')];
                case 2:
                    current = (_e.sent()).document;
                    console.log(JSON.stringify({ newModal: (0, prototypeSafety_ts_1.collectPrototypeSurfaceChoices)(current.content).find(function (c) { return c.id === 'newModal'; }) }));
                    return [2 /*return*/];
                case 3: return [4 /*yield*/, Promise.all([request('/documents/prototype'), request('/documents/prd'), request('/scope-bindings')])];
                case 4:
                    _a = _e.sent(), prototype = _a[0].document, prd = _a[1].document, bindingDoc = _a[2];
                    surfaces = (0, prototypeSafety_ts_1.listPrototypeSurfacesDeep)(prototype.content);
                    bindings = bindingDoc.bindings;
                    changed = [];
                    html = prototype.content;
                    _loop_1 = function (surface) {
                        if (!surface.id || bindings.some(function (b) { return b.surfaceId === surface.id; }))
                            return "continue";
                        var ancestor = surface.parentScreenId;
                        var seen = new Set();
                        var owner = void 0;
                        while (ancestor && !seen.has(ancestor)) {
                            seen.add(ancestor);
                            owner = bindings.find(function (b) { return b.surfaceId === ancestor; });
                            if (owner)
                                break;
                            ancestor = (_d = surfaces.find(function (s) { return s.id === ancestor; })) === null || _d === void 0 ? void 0 : _d.parentScreenId;
                        }
                        if (!owner || surface.scope === owner.title)
                            return "continue";
                        var opening = surface.html.match(/^<[^>]+>/)[0];
                        var escaped = owner.title.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
                        var updated = /\bdata-scope\s*=/.test(opening) ? opening.replace(/\bdata-scope\s*=\s*(["'])[\s\S]*?\1/, "data-scope=\"".concat(escaped, "\"")) : opening.replace(/>$/, " data-scope=\"".concat(escaped, "\">"));
                        html = html.slice(0, surface.start) + updated + html.slice(surface.start + opening.length);
                        changed.push({ id: surface.id, from: surface.scope, to: owner.title });
                    };
                    for (_i = 0, _b = __spreadArray([], surfaces, true).sort(function (a, b) { return b.start - a.start; }); _i < _b.length; _i++) {
                        surface = _b[_i];
                        _loop_1(surface);
                    }
                    corrected = prd.content.replace('| 进入新增测评单页面 / 表单 | 打开建单表单待填写 | 本原型未提供表单字段，以建单页为准 |', '| 打开新增测评单弹窗（newModal） | 展示建单表单待填写 | 弹窗属于“测评管理”的原型修改范围，字段以现有弹窗为准 |');
                    writes = [{ type: 'prototype', content: html, revision: prototype.revision }, { type: 'prd', content: corrected, revision: prd.revision }].filter(function (d) { return d.content !== (d.type === 'prototype' ? prototype.content : prd.content); });
                    node_fs_1.default.writeFileSync('/tmp/pm-rebate-scope-repair.json', JSON.stringify({ writes: writes }));
                    node_fs_1.default.writeFileSync('/tmp/pm-rebate-scope-before.json', JSON.stringify({ prototype: prototype, prd: prd, bindingDoc: bindingDoc }));
                    console.log(JSON.stringify({ projectId: projectId, changed: changed, preview: writes.map(function (d) { return ({ type: d.type, revision: d.revision, delta: d.content.length - (d.type === 'prototype' ? prototype.content.length : prd.content.length) }); }) }, null, 2));
                    return [2 /*return*/];
            }
        });
    });
}
main().catch(function (e) { console.error(e.message); process.exitCode = 1; });
