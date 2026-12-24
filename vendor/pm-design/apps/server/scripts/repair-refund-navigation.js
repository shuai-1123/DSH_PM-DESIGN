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
Object.defineProperty(exports, "__esModule", { value: true });
var node_fs_1 = require("node:fs");
var strict_1 = require("node:assert/strict");
var prototypeSafety_js_1 = require("../src/prototypeSafety.js");
var base = process.env.PM_DESIGN_BASE_URL || 'http://127.0.0.1:7459';
var token = process.env.PM_DESIGN_TOKEN;
if (!token)
    throw Error('Missing PM Design token');
var path = '/api/projects/DRmxNgXy-z4G3o1mCy6Qf';
function req(suffix, body) {
    return __awaiter(this, void 0, void 0, function () {
        var r, d;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0: return [4 /*yield*/, fetch(base + path + suffix, __assign({ method: body ? 'POST' : 'GET', headers: { authorization: "Bearer ".concat(token), 'content-type': 'application/json' } }, (body ? { body: JSON.stringify(body) } : {})))];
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
        var plan, result, doc, surfaces, source, target, clean, aside, header, end, openEnd, inner, updated, merged, actual;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    if (!process.argv.includes('--apply')) return [3 /*break*/, 2];
                    plan = JSON.parse(node_fs_1.default.readFileSync('/tmp/pm-refund-navigation-plan.json', 'utf8'));
                    return [4 /*yield*/, req('/documents/mutation', { writes: [plan.write], reason: 'restore_refund_page_navigation' })];
                case 1:
                    result = _a.sent();
                    console.log(JSON.stringify(result.documents.map(function (d) { return ({ type: d.type, revision: d.revision }); })));
                    return [2 /*return*/];
                case 2: return [4 /*yield*/, req('/documents/prototype')];
                case 3:
                    doc = (_a.sent()).document;
                    surfaces = (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(doc.content);
                    source = surfaces.find(function (s) { return s.id === 'assessmentList'; });
                    target = surfaces.find(function (s) { return s.id === 'refundAdmin'; });
                    strict_1.default.ok(source && target);
                    strict_1.default.ok(!target.html.includes('class="sidebar"'), 'Already contains navigation');
                    clean = function (s) { return s.replace(/\sdata-pm-node-id="[^"]*"/g, ''); };
                    aside = clean(source.html.match(/<aside\b[\s\S]*?<\/aside>/)[0]).replace('menu-item active', 'menu-item').replace('</nav>', '<div class="menu-item active" onclick="showScreen(\'refundAdmin\')">返款管理</div></nav>');
                    header = clean(source.html.match(/<header\b[\s\S]*?<\/header>/)[0]).replace('测评管理 / <b>测评列表</b>', '测评管理 / <b>返款管理</b>');
                    end = target.html.lastIndexOf('</section>');
                    openEnd = target.html.indexOf('>');
                    inner = target.html.slice(openEnd + 1, end);
                    updated = target.html.slice(0, openEnd).replace(/\sstyle="[^"]*"/, '') + ' style="padding:0">' + "<div class=\"app\">".concat(aside, "<div class=\"main\">").concat(header, "<div class=\"content\">").concat(inner, "</div></div></div>") + target.html.slice(end);
                    merged = (0, prototypeSafety_js_1.mergePrototypeByAllowedScopes)(doc.content, updated, ['返款管理'], { targetSurfaceIds: ['refundAdmin'], allowPageChromeAddition: true });
                    strict_1.default.ok(merged.ok, merged.reason);
                    actual = (0, prototypeSafety_js_1.listPrototypeSurfacesDeep)(merged.html).find(function (s) { return s.id === 'refundAdmin'; });
                    strict_1.default.ok(actual.html.includes(inner), 'Original page content preserved');
                    strict_1.default.equal(merged.html.slice(0, target.start), doc.content.slice(0, target.start));
                    strict_1.default.equal(merged.html.slice(target.start + actual.html.length), doc.content.slice(target.start + target.html.length));
                    node_fs_1.default.writeFileSync('/tmp/pm-refund-navigation-before.json', JSON.stringify(doc));
                    node_fs_1.default.writeFileSync('/tmp/pm-refund-navigation-plan.json', JSON.stringify({ write: { type: 'prototype', content: merged.html, revision: doc.revision } }));
                    node_fs_1.default.writeFileSync('/tmp/pm-refund-navigation-preview.html', merged.html.replace('screen active', 'screen').replace('class="screen" id="refundAdmin"', 'class="screen active" id="refundAdmin"'));
                    console.log(JSON.stringify({ revision: doc.revision, delta: merged.html.length - doc.content.length, otherSurfacesUnchanged: true }));
                    return [2 /*return*/];
            }
        });
    });
}
main().catch(function (e) { console.error(e.message); process.exitCode = 1; });
