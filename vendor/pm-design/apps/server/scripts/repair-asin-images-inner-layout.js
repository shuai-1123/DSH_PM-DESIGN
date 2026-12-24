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
var _a;
Object.defineProperty(exports, "__esModule", { value: true });
var node_fs_1 = require("node:fs");
var parse5_1 = require("parse5");
var project = 'aOXknrqYDzxgWHjPD6XeV';
var token = process.env.PM_DESIGN_TOKEN;
if (!token)
    throw Error('Missing local session');
function req(path, body) {
    return __awaiter(this, void 0, void 0, function () {
        var r, data;
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0: return [4 /*yield*/, fetch("http://127.0.0.1:7458/api/projects/".concat(project).concat(path), __assign({ method: body ? 'POST' : 'GET', headers: { authorization: "Bearer ".concat(token), 'content-type': 'application/json' } }, (body ? { body: JSON.stringify(body) } : {})))];
                case 1:
                    r = _a.sent();
                    return [4 /*yield*/, r.json()];
                case 2:
                    data = _a.sent();
                    if (!r.ok)
                        throw Error(data.error || "HTTP ".concat(r.status));
                    return [2 /*return*/, data];
            }
        });
    });
}
var doc = (await req('/documents/prototype')).document;
var ast = (0, parse5_1.parse)(doc.content, { sourceCodeLocationInfo: true });
var nodes = [];
function walk(n) { nodes.push(n); for (var _i = 0, _a = n.childNodes || []; _i < _a.length; _i++) {
    var child = _a[_i];
    walk(child);
} }
walk(ast);
var attr = function (n, key) { var _a, _b; return (_b = (_a = n.attrs) === null || _a === void 0 ? void 0 : _a.find(function (a) { return a.name === key; })) === null || _b === void 0 ? void 0 : _b.value; };
var root = nodes.find(function (n) { return attr(n, 'id') === 'pm-创建ASIN-新增站点图片-vbr3'; });
if (!root)
    throw Error('Missing target root');
if (doc.content.includes('data-pm-asin-layout="1"'))
    throw Error('Already repaired');
var children = root.childNodes.filter(function (n) { return n.tagName; });
var side = children.find(function (n) { return attr(n, 'class') === 'oms-sidebar'; });
var main = children.find(function (n) { return attr(n, 'class') === 'oms-main'; });
if (!side || !main || children.indexOf(main) !== children.indexOf(side) + 1)
    throw Error('Unexpected page structure');
var start = side.sourceCodeLocation.startOffset;
var end = main.sourceCodeLocation.endOffset;
var wrapper = '<div data-pm-asin-layout="1" style="display:flex!important;flex-direction:row!important;flex:1 1 auto;width:100%;height:100%;min-width:0;min-height:0;overflow:hidden">';
var content = doc.content.slice(0, start) + wrapper + doc.content.slice(start, end) + '</div>' + doc.content.slice(end);
node_fs_1.default.writeFileSync('/tmp/asin-images-inner-layout-before.json', JSON.stringify(doc));
node_fs_1.default.writeFileSync('/tmp/asin-images-inner-layout-after.html', content);
if (!process.argv.includes('--save')) {
    console.log(JSON.stringify({ project: project, revision: doc.revision, before: doc.content.length, after: content.length, change: 'Wrap existing sidebar and main; preserve their exact HTML' }));
}
else {
    var result = await req('/documents/mutation', { writes: [{ type: 'prototype', content: content, revision: doc.revision }], reason: 'repair_asin_images_installed_desktop_layout' });
    var check = (await req('/documents/prototype')).document;
    if (!check.content.includes('data-pm-asin-layout="1"') || !check.content.includes('display:flex!important;flex-direction:row!important;flex:1 1 auto'))
        throw Error('Saved wrapper missing');
    console.log(JSON.stringify({ verified: true, revision: check.revision, saved: (_a = result.documents) === null || _a === void 0 ? void 0 : _a.map(function (d) { return ({ type: d.type, revision: d.revision }); }) }));
}
