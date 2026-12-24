"use strict";
var _a;
Object.defineProperty(exports, "__esModule", { value: true });
var node_fs_1 = require("node:fs");
var parse5_1 = require("parse5");
var base = 'http://127.0.0.1:7459', id = 'Fb6T8KrY3LF-ivw8V_sTc';
var headers = {}, document;
if (process.argv.includes('--offline'))
    document = { content: node_fs_1.default.readFileSync('/tmp/pm-order123.html', 'utf8'), revision: 2 };
else {
    var session = await fetch(base + '/api/auth/local-plugin-session', { headers: { 'X-PM-Design-Plugin': 'agent-plugin' } });
    if (!session.ok)
        throw new Error('Plugin session unavailable ' + session.status);
    var token = (await session.json()).token;
    headers = { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' };
    var res = await fetch(base + '/api/projects/' + id + '/documents/prototype', { headers: headers });
    if (!res.ok)
        throw new Error('Read failed ' + res.status);
    document = (await res.json()).document;
}
node_fs_1.default.writeFileSync('/tmp/pm-order123-before-repair.html', document.content);
var root = (0, parse5_1.parse)(document.content);
var ids = new Set(['productPlaceholder', 'customerPlaceholder', 'dashboardPlaceholder', 'settingPlaceholder']);
function attr(n, k) { var _a, _b; return (_b = (_a = n.attrs) === null || _a === void 0 ? void 0 : _a.find(function (a) { return a.name === k; })) === null || _b === void 0 ? void 0 : _b.value; }
function walk(n) { if (n.childNodes) {
    n.childNodes = n.childNodes.filter(function (child) { return !ids.has(attr(child, 'id')) && !ids.has(attr(child, 'data-screen')); });
    n.childNodes.forEach(walk);
} }
walk(root);
var html = (0, parse5_1.serialize)(root).replace("orderList:'orderList',productPlaceholder:'product',customerPlaceholder:'customer',dashboardPlaceholder:'dashboard',settingPlaceholder:'setting'", "orderList:'orderList',orderDetail:'orderList'");
node_fs_1.default.writeFileSync('/tmp/pm-order123-repaired.html', html);
console.log(JSON.stringify({ revision: document.revision, removedPlaceholderPages: 4, kept: ['订单列表', '订单详情', '新建/编辑订单', '发起退款'] }));
if (process.argv.includes('--save') && !process.argv.includes('--offline')) {
    var saved = await fetch(base + '/api/projects/' + id + '/documents/prototype', { method: 'PUT', headers: headers, body: JSON.stringify({ content: html, revision: document.revision }) });
    var data = await saved.json();
    if (!saved.ok)
        throw new Error(data.error || 'Save failed');
    console.log(JSON.stringify({ saved: true, revision: (_a = data.document) === null || _a === void 0 ? void 0 : _a.revision }));
}
