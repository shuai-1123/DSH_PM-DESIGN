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
var prototypeInlineVisibility_js_1 = require("../src/prototypeInlineVisibility.js");
var base = 'http://127.0.0.1:7459';
var token = process.env.PM_DESIGN_TOKEN;
if (!token)
    throw Error('Missing local token');
var path = '/api/projects/iPLye7JxgfqOSpSsyodeC';
function request(s, body) {
    return __awaiter(this, void 0, void 0, function () { var r, d; return __generator(this, function (_a) {
        switch (_a.label) {
            case 0: return [4 /*yield*/, fetch(base + path + s, __assign({ method: body ? 'POST' : 'GET', headers: { authorization: "Bearer ".concat(token), 'content-type': 'application/json' } }, (body ? { body: JSON.stringify(body) } : {})))];
            case 1:
                r = _a.sent();
                return [4 /*yield*/, r.json()];
            case 2:
                d = _a.sent();
                if (!r.ok)
                    throw Error(d.error || String(r.status));
                return [2 /*return*/, d];
        }
    }); });
}
var doc = (await request('/documents/prototype')).document;
strict_1.default.ok(doc.content.includes('id="compDataModal"'));
// Limit the data repair to the three competitor open/close handlers.
var content = doc.content.replace(/onclick="[^"]*"/g, function (attr) { return attr.includes("getElementById('compDataModal')") ? (0, prototypeInlineVisibility_js_1.repairInlineSurfaceVisibility)("<div id=\"compDataModal\" class=\"modal\"></div><div id=\"compDataModalOverlay\" class=\"modal-overlay\"></div><button ".concat(attr, "></button>")).match(/onclick="[^"]*"/)[0] : attr; });
if (content === doc.content) {
    console.log(JSON.stringify({ revision: doc.revision, status: 'Already repaired by read-time sanitation' }));
    process.exit(0);
}
node_fs_1.default.writeFileSync('/tmp/competitor-visibility-backup.json', JSON.stringify(doc));
node_fs_1.default.writeFileSync('/tmp/competitor-visibility-plan.json', JSON.stringify({ type: 'prototype', content: content, revision: doc.revision }));
console.log(JSON.stringify({ beforeRevision: doc.revision, delta: content.length - doc.content.length }));
if (process.argv.includes('--apply')) {
    var out = await request('/documents/mutation', { writes: [{ type: 'prototype', content: content, revision: doc.revision }], reason: 'repair_competitor_visibility' });
    console.log(JSON.stringify(out.documents.map(function (d) { return ({ type: d.type, revision: d.revision }); })));
}
