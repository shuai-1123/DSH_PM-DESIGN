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
exports.demoGenerate = demoGenerate;
exports.parsePatchPrototypeMessage = parsePatchPrototypeMessage;
exports.isVisualOnlyPatch = isVisualOnlyPatch;
exports.demoSyncPrdSection = demoSyncPrdSection;
exports.demoPatchPrototype = demoPatchPrototype;
var impactScopes_js_1 = require("./impactScopes.js");
function mdCell(value) {
    return String(value || "")
        .replace(/\r?\n/g, " ")
        .replace(/\|/g, "\\|")
        .trim();
}
function digestValue(digest, label) {
    var line = String(digest || "")
        .split(/\r?\n/)
        .find(function (item) { return item.trim().startsWith("".concat(label, "\uFF1A")); });
    return line ? line.trim().slice(label.length + 1).trim() : "";
}
function splitDigestItems(value) {
    return String(value || "")
        .split(/[、，]/)
        .map(function (item) { return item.trim(); })
        .filter(Boolean);
}
function gfmTable(headers, rows) {
    return __spreadArray([
        "| ".concat(headers.map(mdCell).join(" | "), " |"),
        "| ".concat(headers.map(function () { return "---"; }).join(" | "), " |")
    ], rows.map(function (row) { return "| ".concat(row.map(mdCell).join(" | "), " |"); }), true).join("\n");
}
function digestSliceForScope(digest, scopeTitle) {
    var chunks = String(digest || "").split(/\n\s*---\s*\n/g);
    return (chunks.find(function (chunk) { return digestValue(chunk, "影响范围") === scopeTitle; }) || chunks[0] || "").trim();
}
function demoPrdScopeSection(name, digest, chapterIndex) {
    var platform = digestValue(digest, "端") || "Web端";
    var surfaceKind = digestValue(digest, "形态") || "页面";
    var menuRows = String(digest || "")
        .split(/\r?\n/)
        .map(function (line) { var _a, _b; return (_b = (_a = line.match(/^\s*-\s*(?:一级|二级(?:（未挂父级）)?)：(.+)$/)) === null || _a === void 0 ? void 0 : _a[1]) === null || _b === void 0 ? void 0 : _b.trim(); })
        .filter(function (value) { return Boolean(value); });
    var bottomMenus = splitDigestItems(digestValue(digest, "底部菜单"));
    var entryNames = __spreadArray(__spreadArray([], menuRows, true), bottomMenus, true);
    var queryRows = splitDigestItems(digestValue(digest, "查询条件")).map(function (item) {
        var match = item.match(/^(.+?)（(.+?)）(?:\[(.+)\])?$/);
        return match
            ? [match[1], match[2], "否", match[3] || "-"]
            : [item, "待确认", "否", "-"];
    });
    var listRows = [];
    var operationRows = [];
    for (var _i = 0, _a = String(digest || "").matchAll(/列表「([^」]*)」：列\s*([^；\n]+)(?:；行操作\s*([^；\n]+))?/g); _i < _a.length; _i++) {
        var match = _a[_i];
        var listName = match[1] || "数据列表";
        for (var _b = 0, _c = splitDigestItems(match[2] || ""); _b < _c.length; _b++) {
            var column = _c[_b];
            listRows.push([column, "".concat(listName, "\u5C55\u793A\u5B57\u6BB5"), "与原型一致"]);
        }
        for (var _d = 0, _e = splitDigestItems(match[3] || ""); _d < _e.length; _d++) {
            var action = _e[_d];
            operationRows.push([action, "列表记录可操作", "执行对应业务动作", "反馈操作结果"]);
        }
    }
    for (var _f = 0, _g = splitDigestItems(digestValue(digest, "操作项")); _f < _g.length; _f++) {
        var action = _g[_f];
        var label = action.replace(/（[\s\S]*$/, "").trim() || action;
        operationRows.unshift([
            label,
            "".concat(name).concat(surfaceKind, "\u53EF\u64CD\u4F5C"),
            action,
            "打开对应页面或弹窗",
        ]);
    }
    var dialogRows = String(digest || "")
        .split(/\r?\n/)
        .map(function (line) {
        var match = line.match(/^(弹窗|表单)「([^」]+)」：(.+)$/);
        return match ? [match[2], match[1], match[3]] : null;
    })
        .filter(function (row) { return Boolean(row); });
    var numeral = ["四", "五", "六", "七", "八", "九", "十"][chapterIndex] || "".concat(chapterIndex + 4);
    var sections = [
        "## ".concat(numeral, "\u3001").concat(name),
        "\u5F62\u6001\uFF1A".concat(surfaceKind),
        "",
        "### 1、功能入口",
        gfmTable(["入口", "说明"], (entryNames.length ? entryNames : [name]).map(function (entry) { return [
            entry,
            "\u901A\u8FC7\u300C".concat(entry, "\u300D\u8FDB\u5165").concat(name).concat(surfaceKind),
        ]; })),
    ];
    if (queryRows.length) {
        sections.push("", "### 2、查询条件", gfmTable(["字段", "控件", "是否必填", "选项/说明"], queryRows));
    }
    if (listRows.length) {
        sections.push("", "### 3、功能列表", gfmTable(["字段", "说明", "备注"], listRows));
    }
    if (operationRows.length) {
        sections.push("", "### 4、操作说明", gfmTable(["操作", "操作前", "操作中", "操作后"], operationRows));
    }
    if (dialogRows.length) {
        sections.push("", "### 6、弹窗 & 表单说明", gfmTable(["名称", "类型", "字段、内容与操作"], dialogRows));
    }
    sections.push("", "### 7、验收标准", gfmTable(["验收项", "验收标准"], [
        ["原型一致性", "查询、列表、操作及弹窗字段与原型保持一致"],
        ["主流程", "".concat(name).concat(surfaceKind, "\u7684\u4E3B\u6D41\u7A0B\u53EF\u4EE5\u5B8C\u6574\u6267\u884C")],
        ["异常反馈", "加载、空数据和操作失败时提供明确提示"],
    ]), "", "> \u751F\u6210\u4F9D\u636E\uFF1A".concat(platform).concat(surfaceKind, "\u539F\u578B\u7ED3\u6784\u3002"));
    return sections.join("\n");
}
/** 无本机 Agent 时的演示生成，便于本地快速体验 */
function demoGenerate(kind, brief, related) {
    var _a, _b;
    var title = brief.trim().split("\n")[0].slice(0, 40) || "未命名需求";
    if (kind === "requirements") {
        return "<artifact type=\"requirements\">\n# \u9700\u6C42\u6E05\u5355 \u00B7 ".concat(title, "\n\n## \u4E00\u53E5\u8BDD\u76EE\u6807\n\u628A\u300C").concat(title, "\u300D\u505A\u6210\u53EF\u8BC4\u5BA1\u3001\u53EF\u843D\u5730\u7684\u4EA7\u54C1\u65B9\u6848\u3002\n\n## \u7528\u6237\u4E0E\u573A\u666F\n- \u6838\u5FC3\u7528\u6237\uFF1A\u5F85\u8865\u5145\n- \u5173\u952E\u573A\u666F\uFF1A\u5F85\u8865\u5145\n\n## \u5F71\u54CD\u8303\u56F4\n- \u9996\u9875\u6982\u89C8\n- \u6838\u5FC3\u6D41\u7A0B\u9875\n- \u8BBE\u7F6E\u4E0E\u6743\u9650\n\n## \u9700\u6C42\u6E05\u5355\n### P0\n- [ ] \u6838\u5FC3\u4E3B\u6D41\u7A0B\u53EF\u7528\n- [ ] \u5173\u952E\u6570\u636E\u53EF\u67E5\u770B / \u53EF\u64CD\u4F5C\n- [ ] \u57FA\u7840\u6743\u9650\u4E0E\u9519\u8BEF\u63D0\u793A\n\n### P1\n- [ ] \u6B21\u8981\u5165\u53E3\u4E0E\u8F85\u52A9\u80FD\u529B\n- [ ] \u5217\u8868\u7B5B\u9009 / \u641C\u7D22\n\n### P2\n- [ ] \u4F53\u9A8C\u589E\u5F3A\u4E0E\u8FD0\u8425\u4F4D\n\n## \u4E0D\u505A\u8303\u56F4\n- \u590D\u6742\u5B9E\u65F6\u534F\u540C\n- \u539F\u751F App \u6253\u5305\n\n## \u5F85\u51B3\u95EE\u9898\uFF08\u6587\u6863\u5185\u5907\u6CE8\u5373\u53EF\uFF0C\u4E0D\u5F39\u8868\u5355\uFF09\n- \u5E73\u53F0\uFF1AWeb / \u79FB\u52A8\u7AEF\uFF1F\n- \u662F\u5426\u9700\u8981\u767B\u5F55\uFF1F\n\n> \u539F\u59CB Brief\uFF1A").concat(brief.trim(), "\n</artifact>");
    }
    if (kind === "prd") {
        var fromDigest = ((related === null || related === void 0 ? void 0 : related.scopeTitles) || [])
            .map(function (s) { return String(s || "").trim(); })
            .filter(Boolean);
        var scopes = (0, impactScopes_js_1.parseImpactScopeTitles)((related === null || related === void 0 ? void 0 : related.requirements) || "");
        var scopeTitles = fromDigest.length > 0
            ? fromDigest
            : scopes.length > 0
                ? scopes
                : ["首页概览", "核心流程页", "设置与权限"];
        var scopeBrief_1 = String((related === null || related === void 0 ? void 0 : related.scopeBrief) || "").trim();
        var prototypeDigest_1 = String((related === null || related === void 0 ? void 0 : related.prototypeDigest) || "").trim();
        var sourceNote_1 = scopeBrief_1
            ? "根据需求描述生成"
            : prototypeDigest_1
                ? "根据当前页面原型结构生成"
                : "按需求清单「影响范围」拆章生成";
        var scopeSections = scopeTitles
            .map(function (name, index) {
            var digest = prototypeDigest_1
                ? digestSliceForScope(prototypeDigest_1, name)
                : [
                    "\u5F71\u54CD\u8303\u56F4\uFF1A".concat(name),
                    "形态：页面",
                    "端：Web端",
                    scopeBrief_1 ? "\u64CD\u4F5C\u9879\uFF1A".concat(scopeBrief_1.slice(0, 500)) : "",
                ]
                    .filter(Boolean)
                    .join("\n");
            return demoPrdScopeSection(name, digest, index);
        })
            .join("\n\n");
        var projectTitle = ((_b = (_a = brief.match(/项目「([^」]+)」/)) === null || _a === void 0 ? void 0 : _a[1]) === null || _b === void 0 ? void 0 : _b.trim()) || title;
        var impactRows = scopeTitles.map(function (name) {
            var digest = prototypeDigest_1
                ? digestSliceForScope(prototypeDigest_1, name)
                : "";
            var port = /移动端/.test(digestValue(digest, "端")) ? "移动端" : "PC 端";
            return [port, name, "".concat(sourceNote_1, "\u5E76\u8865\u9F50\u4EA4\u4E92\u4E0E\u9A8C\u6536\u89C4\u5219")];
        });
        return "<artifact type=\"prd\">\n# ".concat(projectTitle, "\n\n## \u4E00\u3001\u9700\u6C42\u80CC\u666F\n\u672C PRD ").concat(sourceNote_1, "\uFF0C\u7528\u4E8E\u5C06\u73B0\u6709\u539F\u578B\u6C89\u6DC0\u4E3A\u53EF\u5F00\u53D1\u3001\u53EF\u6D4B\u8BD5\u3001\u53EF\u9A8C\u6536\u7684\u4EA7\u54C1\u89C4\u5219\u3002\n\n## \u4E09\u3001\u5F71\u54CD\u8303\u56F4\n").concat(gfmTable(["端口", "影响功能模块", "影响点"], impactRows), "\n\n").concat(scopeSections, "\n\n## \u98CE\u9669\u4E0E\u5F85\u51B3\u4E8B\u9879\n").concat(gfmTable(["事项", "说明"], [
            ["权限", "页面与操作权限需结合账号角色进一步确认"],
            ["状态流转", "涉及审批或处理状态时，需由研发与业务共同确认状态机"],
        ]), "\n</artifact>");
    }
    if (kind === "prd_review") {
        var prd = String((related === null || related === void 0 ? void 0 : related.prd) || brief || "").trim();
        var scopes = (0, impactScopes_js_1.parseImpactScopeTitles)(prd);
        return "<artifact type=\"prd_review\">\n# \u9700\u6C42\u8BC4\u5BA1\u62A5\u544A \u00B7 ".concat(title, "\n\n## \u8BC4\u5BA1\u7ED3\u8BBA\n\u5EFA\u8BAE\u8865\u5145\u540E\u901A\u8FC7\u3002\u672C\u7ED3\u679C\u4E3A\u6F14\u793A\u6A21\u5F0F\uFF0C\u7528\u4E8E\u9A8C\u8BC1\u9700\u6C42\u8BC4\u5BA1 Skill \u7684\u7ED3\u6784\u4E0E\u5448\u73B0\u3002\n\n## \u5B8C\u6574\u6027\u68C0\u67E5\n").concat(gfmTable(["检查项", "结果", "说明"], [
            ["背景与目标", /背景|目标/.test(prd) ? "通过" : "待补充", "需能说明业务问题与预期结果"],
            ["影响范围", scopes.length ? "通过" : "待补充", scopes.length ? scopes.join("、") : "未识别到明确影响范围"],
            ["交互与状态", /交互|状态|弹窗|页面/.test(prd) ? "通过" : "待补充", "需覆盖主流程、空态、异常与权限"],
            ["验收标准", /验收/.test(prd) ? "通过" : "待补充", "建议为各影响范围补充可验证的验收条件"],
        ]), "\n\n## \u5F85\u4FEE\u6539\u9879\n- \u6838\u5BF9\u5F71\u54CD\u8303\u56F4\u6807\u9898\u4E0E\u539F\u578B data-scope \u662F\u5426\u4E00\u81F4\u3002\n- \u8865\u9F50\u5F02\u5E38\u3001\u6743\u9650\u548C\u8FB9\u754C\u573A\u666F\u7684\u9A8C\u6536\u6807\u51C6\u3002\n\n## \u98CE\u9669\u63D0\u793A\n- \u6D4B\u8BD5\u6A21\u5F0F\u4E0D\u4F1A\u6539\u5199\u6216\u4FDD\u5B58\u6B63\u5F0F PRD\u3002\n</artifact>");
    }
    var safeTitle = escapeHtml(title);
    var safeBrief = escapeHtml(brief.trim()).replace(/\n/g, "<br/>");
    var fromPrd = extractPrdScopeTitles((related === null || related === void 0 ? void 0 : related.prd) || "");
    var fromReq = (0, impactScopes_js_1.parseImpactScopeTitles)((related === null || related === void 0 ? void 0 : related.requirements) || "");
    var screenTitles = fromPrd.length > 0
        ? fromPrd
        : fromReq.length > 0
            ? fromReq
            : ["首页概览", "核心流程页", "设置与权限"];
    var styleId = detectPrototypeStyleId(brief);
    if (styleId === "oms_admin") {
        return demoOmsPrototype(safeTitle, title, safeBrief, screenTitles);
    }
    if (styleId === "marketing") {
        return demoMarketingPrototype(safeTitle, title, safeBrief, screenTitles);
    }
    var tabs = screenTitles
        .map(function (name, i) {
        return "      <button class=\"tab".concat(i === 0 ? " active" : "", "\" data-screen=\"s").concat(i, "\">").concat(escapeHtml(name), "</button>");
    })
        .join("\n");
    var screens = screenTitles
        .map(function (name, i) { return "    <section class=\"screen".concat(i === 0 ? " active" : "", "\" id=\"s").concat(i, "\" data-scope=\"").concat(escapeHtml(name), "\">\n      <div class=\"").concat(i === 0 ? "hero" : i === screenTitles.length - 1 ? "brief" : "grid", "\">\n        ").concat(i === 0
        ? "<div>\u6F14\u793A\u6A21\u5F0F\u539F\u578B</div>\n        <h1>".concat(escapeHtml(name), "</h1>\n        <p>\u5BF9\u5E94 PRD \u7AE0\u8282\u300C").concat(escapeHtml(name), "\u300D\u3002Brief\uFF1A").concat(safeBrief || "（空）", "</p>\n        <div class=\"cta\">\u5F00\u59CB\u4F53\u9A8C</div>")
        : i === screenTitles.length - 1
            ? "<strong>".concat(escapeHtml(name), "</strong><br/><br/>").concat(safeBrief || "（空）")
            : "<div class=\"card\"><h3>".concat(escapeHtml(name), "</h3><p>\u5BF9\u5E94 PRD \u7AE0\u8282\uFF0C\u53EF\u5728\u6B64\u8865\u5145\u5217\u8868\u4E0E\u64CD\u4F5C\u3002</p></div>\n        <div class=\"card\"><h3>\u5173\u952E\u64CD\u4F5C</h3><p>\u65B0\u5EFA / \u7B5B\u9009 / \u5BFC\u51FA\uFF08\u6309\u4E1A\u52A1\u6539\uFF09</p></div>\n        <div class=\"card\"><h3>\u72B6\u6001</h3><p>\u7A7A\u6001\u3001\u52A0\u8F7D\u3001\u9519\u8BEF\u63D0\u793A\u3002</p></div>"), "\n      </div>\n    </section>"); })
        .join("\n");
    return "<artifact type=\"prototype\">\n<!DOCTYPE html>\n<html lang=\"zh-CN\">\n<head>\n  <meta charset=\"UTF-8\" />\n  <meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\" />\n  <title>".concat(safeTitle, " \u00B7 \u539F\u578B</title>\n  <style>\n    :root {\n      --bg: #f4f3f1;\n      --ink: #1c2430;\n      --accent: #0f6e56;\n      --panel: #ffffff;\n      --line: #e0ddd6;\n    }\n    * { box-sizing: border-box; }\n    body {\n      margin: 0;\n      font-family: \"PingFang SC\", \"Noto Sans SC\", sans-serif;\n      color: var(--ink);\n      background: var(--bg);\n      min-height: 100vh;\n    }\n    header {\n      padding: 20px 28px 12px;\n      display: flex;\n      justify-content: space-between;\n      align-items: center;\n      gap: 16px;\n      flex-wrap: wrap;\n      background: var(--panel);\n      border-bottom: 1px solid var(--line);\n    }\n    .brand { font-size: 20px; font-weight: 700; }\n    .tabs { display: flex; gap: 8px; flex-wrap: wrap; }\n    .tab {\n      border: 1px solid var(--line);\n      background: var(--panel);\n      padding: 8px 14px;\n      border-radius: 8px;\n      cursor: pointer;\n      font: inherit;\n    }\n    .tab.active { background: var(--accent); color: white; border-color: var(--accent); }\n    main { padding: 20px 28px 40px; }\n    .screen { display: none; }\n    .screen.active { display: block; animation: fade 280ms ease; }\n    @keyframes fade { from { opacity: 0; transform: translateY(4px);} to { opacity: 1; transform: none;} }\n    .hero {\n      background: var(--panel);\n      border: 1px solid var(--line);\n      border-radius: 12px;\n      padding: 32px;\n      min-height: 220px;\n      display: grid;\n      gap: 12px;\n      align-content: end;\n    }\n    .hero h1 { margin: 0; font-size: 32px; line-height: 1.2; }\n    .hero p { margin: 0; opacity: 0.85; max-width: 52ch; }\n    .cta {\n      display: inline-flex; width: fit-content;\n      background: var(--accent); color: white;\n      padding: 10px 16px; border-radius: 8px; font-weight: 600;\n    }\n    .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; margin-top: 8px; }\n    .card {\n      background: var(--panel); border: 1px solid var(--line);\n      border-radius: 10px; padding: 18px; min-height: 120px;\n    }\n    .card h3 { margin: 0 0 8px; }\n    .brief {\n      background: var(--panel); border: 1px dashed var(--line);\n      border-radius: 10px; padding: 18px; line-height: 1.7;\n    }\n    @media (max-width: 800px) {\n      .grid { grid-template-columns: 1fr; }\n      header, main { padding-left: 16px; padding-right: 16px; }\n      .hero h1 { font-size: 24px; }\n    }\n  </style>\n</head>\n<body>\n  <header>\n    <div class=\"brand\">PM \u539F\u578B \u00B7 ").concat(safeTitle, "</div>\n    <div class=\"tabs\">\n").concat(tabs, "\n    </div>\n  </header>\n  <main>\n").concat(screens, "\n  </main>\n  <script>\n    const tabs = document.querySelectorAll('.tab');\n    const screens = document.querySelectorAll('.screen');\n    tabs.forEach(tab => tab.addEventListener('click', () => {\n      tabs.forEach(t => t.classList.remove('active'));\n      screens.forEach(s => s.classList.remove('active'));\n      tab.classList.add('active');\n      document.getElementById(tab.dataset.screen).classList.add('active');\n    }));\n  </script>\n</body>\n</html>\n</artifact>");
}
function detectPrototypeStyleId(brief) {
    var m = brief.match(/【样式模版】id=([a-z0-9_]+)/i);
    if (m)
        return m[1];
    if (/oms_admin|OMS 中后台/i.test(brief))
        return "oms_admin";
    if (/marketing|营销展示/i.test(brief))
        return "marketing";
    if (/workspace_light|浅色工作台/i.test(brief))
        return "workspace_light";
    // 演示默认跟产品推荐一致：OMS
    return "oms_admin";
}
function demoOmsPrototype(safeTitle, title, safeBrief, screenTitles) {
    var nav = screenTitles
        .map(function (name, i) {
        return "      <button class=\"nav-item tab".concat(i === 0 ? " active" : "", "\" data-screen=\"s").concat(i, "\">").concat(escapeHtml(name), "</button>");
    })
        .join("\n");
    var screens = screenTitles
        .map(function (name, i) {
        var rows = [1, 2, 3]
            .map(function (n) {
            return "<tr><td>".concat(n, "</td><td><a href=\"#\">ERP-").concat(1000 + i * 10 + n, "</a></td><td>\u5E73\u53F0A</td><td><button class=\"link\">\u8BE6\u60C5</button></td></tr>");
        })
            .join("");
        return "      <section class=\"screen".concat(i === 0 ? " active" : "", "\" id=\"s").concat(i, "\" data-scope=\"").concat(escapeHtml(name), "\">\n        <div class=\"status-tabs\">\n          <button class=\"st active\">\u5168\u90E8</button>\n          <button class=\"st\">\u5F85\u5904\u7406</button>\n          <button class=\"st\">\u5F85\u53D1\u8D27</button>\n        </div>\n        <div class=\"filters\">\n          <label>\u5E73\u53F0\u8BA2\u5355\u53F7 <input placeholder=\"\u8BF7\u8F93\u5165\" /></label>\n          <label>\u5E73\u53F0 <select><option>\u5168\u90E8</option></select></label>\n          <label>SKU <input placeholder=\"\u8BF7\u8F93\u5165\" /></label>\n          <label>\u65E5\u671F <input type=\"date\" /></label>\n          <div class=\"filter-actions\">\n            <button class=\"btn-primary\" type=\"button\">\u641C\u7D22</button>\n            <button class=\"btn-reset\" type=\"button\">\u91CD\u7F6E</button>\n          </div>\n        </div>\n        <div class=\"toolbar-row\">\n          <strong>").concat(escapeHtml(name), "</strong>\n          <button type=\"button\">\u5BFC\u51FA</button>\n        </div>\n        <table class=\"data-table\">\n          <thead><tr><th>#</th><th>ERP \u5355\u53F7</th><th>\u5E73\u53F0</th><th>\u64CD\u4F5C</th></tr></thead>\n          <tbody>").concat(rows, "</tbody>\n        </table>\n        <div class=\"pager\">\u5171 3 \u6761 \u00B7 50 \u6761/\u9875</div>\n        <p class=\"hint\">\u6F14\u793A\uFF1A").concat(safeBrief || escapeHtml(title), "</p>\n      </section>");
    })
        .join("\n");
    return "<artifact type=\"prototype\">\n<!DOCTYPE html>\n<html lang=\"zh-CN\">\n<head>\n  <meta charset=\"UTF-8\" />\n  <meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\" />\n  <title>".concat(safeTitle, " \u00B7 OMS \u539F\u578B</title>\n  <style>\n    :root { --primary:#1677ff; --side:#001529; --bg:#f0f2f5; --ink:#1f1f1f; }\n    * { box-sizing: border-box; }\n    body { margin:0; font-family:\"PingFang SC\",\"Microsoft YaHei\",sans-serif; color:var(--ink); background:var(--bg); }\n    .shell { display:grid; grid-template-columns:200px 1fr; min-height:100vh; }\n    .sidebar { background:var(--side); color:#fff; padding:16px 0; }\n    .logo { padding:8px 20px 20px; font-weight:700; font-size:15px; }\n    .nav-item {\n      display:block; width:100%; text-align:left; border:0; background:transparent;\n      color:rgba(255,255,255,.75); padding:10px 20px; font:inherit; cursor:pointer;\n      border-left:3px solid transparent;\n    }\n    .nav-item.active { background:rgba(22,119,255,.25); color:#fff; border-left-color:var(--primary); }\n    .main { display:flex; flex-direction:column; min-width:0; }\n    .topbar {\n      height:48px; background:#fff; border-bottom:1px solid #e8e8e8;\n      display:flex; align-items:center; justify-content:space-between; padding:0 20px; font-size:13px;\n    }\n    .content { padding:16px 20px 28px; }\n    .screen { display:none; }\n    .screen.active { display:block; }\n    .status-tabs { display:flex; gap:18px; margin-bottom:12px; border-bottom:1px solid #e8e8e8; }\n    .st { border:0; background:none; padding:10px 0; font:inherit; cursor:pointer; color:#666; }\n    .st.active { color:var(--primary); border-bottom:2px solid var(--primary); margin-bottom:-1px; }\n    .filters {\n      background:#fff; border-radius:4px; padding:16px; display:grid;\n      grid-template-columns:repeat(4,1fr); gap:12px 16px; margin-bottom:12px;\n    }\n    .filters label { display:grid; gap:6px; font-size:12px; color:#666; }\n    .filters input, .filters select {\n      border:1px solid #d9d9d9; border-radius:4px; padding:6px 10px; font:inherit;\n    }\n    .filter-actions { grid-column:1/-1; display:flex; gap:8px; }\n    .btn-primary { background:var(--primary); color:#fff; border:0; border-radius:4px; padding:6px 16px; cursor:pointer; }\n    .btn-reset { background:#fff; color:#cf1322; border:1px solid #ffa39e; border-radius:4px; padding:6px 16px; cursor:pointer; }\n    .toolbar-row { display:flex; justify-content:space-between; align-items:center; margin:8px 0; }\n    .data-table { width:100%; border-collapse:collapse; background:#fff; font-size:13px; }\n    .data-table th { background:#e6f4ff; text-align:left; padding:10px 12px; font-weight:600; }\n    .data-table td { padding:10px 12px; border-bottom:1px solid #f0f0f0; }\n    .data-table a, .link { color:var(--primary); background:none; border:0; cursor:pointer; font:inherit; }\n    .pager { text-align:right; margin-top:10px; font-size:12px; color:#666; }\n    .hint { margin-top:16px; font-size:12px; color:#999; }\n    @media (max-width:900px) {\n      .shell { grid-template-columns:1fr; }\n      .sidebar { display:flex; flex-wrap:wrap; gap:4px; padding:8px; }\n      .filters { grid-template-columns:1fr 1fr; }\n    }\n  </style>\n</head>\n<body>\n  <div class=\"shell\">\n    <aside class=\"sidebar\">\n      <div class=\"logo\">OMS \u8BA2\u5355\u7BA1\u7406\u7CFB\u7EDF</div>\n").concat(nav, "\n    </aside>\n    <div class=\"main\">\n      <div class=\"topbar\">\n        <span>\u539F\u578B\u9884\u89C8 \u00B7 ").concat(safeTitle, "</span>\n        <span>UTC+8 \u00B7 \u6F14\u793A\u7528\u6237</span>\n      </div>\n      <div class=\"content\">\n").concat(screens, "\n      </div>\n    </div>\n  </div>\n  <script>\n    const tabs = document.querySelectorAll('.tab');\n    const screens = document.querySelectorAll('.screen');\n    tabs.forEach(tab => tab.addEventListener('click', () => {\n      tabs.forEach(t => t.classList.remove('active'));\n      screens.forEach(s => s.classList.remove('active'));\n      tab.classList.add('active');\n      document.getElementById(tab.dataset.screen).classList.add('active');\n    }));\n  </script>\n</body>\n</html>\n</artifact>");
}
function demoMarketingPrototype(safeTitle, title, safeBrief, screenTitles) {
    var tabs = screenTitles
        .map(function (name, i) {
        return "      <button class=\"tab".concat(i === 0 ? " active" : "", "\" data-screen=\"s").concat(i, "\">").concat(escapeHtml(name), "</button>");
    })
        .join("\n");
    var screens = screenTitles
        .map(function (name, i) { return "    <section class=\"screen".concat(i === 0 ? " active" : "", "\" id=\"s").concat(i, "\" data-scope=\"").concat(escapeHtml(name), "\">\n      <div class=\"hero\">\n        <h1>").concat(escapeHtml(name), "</h1>\n        <p>").concat(safeBrief || escapeHtml(title), "</p>\n        <button type=\"button\">\u7ACB\u5373\u4E86\u89E3</button>\n      </div>\n    </section>"); })
        .join("\n");
    return "<artifact type=\"prototype\">\n<!DOCTYPE html>\n<html lang=\"zh-CN\">\n<head>\n  <meta charset=\"UTF-8\" />\n  <title>".concat(safeTitle, " \u00B7 \u8425\u9500\u539F\u578B</title>\n  <style>\n    body { margin:0; font-family:\"PingFang SC\",sans-serif; background:#0b1f17; color:#f4fff8; }\n    header { display:flex; justify-content:space-between; padding:20px 32px; align-items:center; }\n    .tab { background:transparent; border:1px solid #2a5a45; color:#cfe8db; padding:8px 14px; border-radius:999px; cursor:pointer; }\n    .tab.active { background:#1f6f57; border-color:#1f6f57; color:#fff; }\n    .screen { display:none; } .screen.active { display:block; }\n    .hero { min-height:70vh; display:grid; align-content:center; gap:16px; padding:48px 32px; }\n    .hero h1 { font-size:48px; margin:0; max-width:14ch; }\n    .hero button { width:fit-content; border:0; background:#fff; color:#0b1f17; padding:12px 20px; border-radius:10px; font-weight:600; }\n  </style>\n</head>\n<body>\n  <header>\n    <strong>").concat(safeTitle, "</strong>\n    <div>").concat(tabs, "</div>\n  </header>\n  <main>").concat(screens, "</main>\n  <script>\n    document.querySelectorAll('.tab').forEach(tab => tab.addEventListener('click', () => {\n      document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));\n      document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));\n      tab.classList.add('active');\n      document.getElementById(tab.dataset.screen).classList.add('active');\n    }));\n  </script>\n</body>\n</html>\n</artifact>");
}
/** 从 PRD 抽出疑似影响范围的 ## 标题（排除通用章节） */
function extractPrdScopeTitles(prd) {
    var skip = /^(背景与目标|用户与场景|需求范围|功能需求|用户流程|验收标准|风险与待决|全局规则|非功能|概述|简介)/;
    var out = [];
    var seen = new Set();
    for (var _i = 0, _a = (prd || "").split(/\r?\n/); _i < _a.length; _i++) {
        var line = _a[_i];
        var m = line.match(/^##\s+(.+?)\s*$/);
        if (!m)
            continue;
        var title = m[1].replace(/^\d+[.\u3001\s]+/, "").trim();
        if (!title || skip.test(title))
            continue;
        var key = title.replace(/\s+/g, "").toLowerCase();
        if (seen.has(key))
            continue;
        seen.add(key);
        out.push(title);
    }
    return out;
}
function escapeHtml(s) {
    return s
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;");
}
function escapeAttr(s) {
    return escapeHtml(s).replaceAll("'", "&#39;");
}
/** 解析 [patch — prototype] 消息里的字段 */
function parsePatchPrototypeMessage(message) {
    var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l, _m, _o, _p, _q, _r, _s, _t;
    if (!message.trim().startsWith("[patch — prototype]"))
        return null;
    var instruction = ((_b = (_a = message.match(/用户要求：\n([\s\S]+)$/)) === null || _a === void 0 ? void 0 : _a[1]) === null || _b === void 0 ? void 0 : _b.trim()) || "";
    var outerHTML = ((_d = (_c = message.match(/HTML片段：\n([\s\S]*?)\n\n用户要求：/)) === null || _c === void 0 ? void 0 : _c[1]) === null || _d === void 0 ? void 0 : _d.trim()) || "";
    var label = ((_f = (_e = message.match(/选中：\S+「([^」]*)」/)) === null || _e === void 0 ? void 0 : _e[1]) === null || _f === void 0 ? void 0 : _f.trim()) || "";
    var selector = ((_h = (_g = message.match(/选择器：(.+)/)) === null || _g === void 0 ? void 0 : _g[1]) === null || _h === void 0 ? void 0 : _h.trim()) || "";
    var scope = ((_k = (_j = message.match(/当前屏：(.+)/)) === null || _j === void 0 ? void 0 : _j[1]) === null || _k === void 0 ? void 0 : _k.trim()) || "";
    var blockId = ((_m = (_l = message.match(/组件blockId：([^\s\n]+)/)) === null || _l === void 0 ? void 0 : _l[1]) === null || _m === void 0 ? void 0 : _m.trim()) || "";
    var changeTarget = "both";
    var targetLine = ((_p = (_o = message.match(/改动目标：\s*(\S+)/)) === null || _o === void 0 ? void 0 : _o[1]) === null || _p === void 0 ? void 0 : _p.trim()) || "";
    if (targetLine === "prototype_only" ||
        /只改原型/.test(message.slice(0, 400))) {
        changeTarget = "prototype_only";
    }
    else if (targetLine === "prd_only" ||
        /只改\s*PRD/i.test(message.slice(0, 400))) {
        changeTarget = "prd_only";
    }
    else if (targetLine === "both") {
        changeTarget = "both";
    }
    var generationMode = "components";
    var modeTagged = message.match(/【生成模式】\s*(?:generationMode\s*=\s*)?(library|components|free)/i);
    if (((_q = modeTagged === null || modeTagged === void 0 ? void 0 : modeTagged[1]) === null || _q === void 0 ? void 0 : _q.toLowerCase()) === "free")
        generationMode = "free";
    else if (((_r = modeTagged === null || modeTagged === void 0 ? void 0 : modeTagged[1]) === null || _r === void 0 ? void 0 : _r.toLowerCase()) === "library")
        generationMode = "library";
    else if (/实际生效：free|因选区无系统组件已降级/.test(message)) {
        generationMode = "free";
    }
    else if (/生成模式：\s*free|AI自由生成/.test(message.slice(0, 800))) {
        generationMode = "free";
    }
    var scopes = [];
    var scopeBlock = (_s = message.match(/影响范围(?:[（(]仅改这些[）)])?[:：]\n([\s\S]*?)(?:\n\n|当前屏：)/)) === null || _s === void 0 ? void 0 : _s[1];
    if (scopeBlock) {
        for (var _i = 0, _u = scopeBlock.split("\n"); _i < _u.length; _i++) {
            var line = _u[_i];
            var m = line.match(/^\s*(?:\d+\.\s*)?(.+?)\s*$/);
            var t = (_t = m === null || m === void 0 ? void 0 : m[1]) === null || _t === void 0 ? void 0 : _t.trim();
            if (t)
                scopes.push(t);
        }
    }
    if (!scopes.length && scope && scope !== "（未命名）") {
        scopes.push(scope);
    }
    return {
        instruction: instruction,
        outerHTML: outerHTML,
        label: label,
        selector: selector,
        scope: scope,
        changeTarget: changeTarget,
        scopes: scopes,
        generationMode: generationMode,
        blockId: blockId,
    };
}
/** 纯视觉调整：不同步 PRD；否则视为内容变更 */
function isVisualOnlyPatch(instruction) {
    var t = instruction.trim();
    if (!t)
        return true;
    var content = /文案|文字|标题|按钮|字段|筛|状态|流程|新增|删除|去掉|加上|改成|改为|改叫|显示|隐藏|逻辑|验收|权限|模块|功能|入口|列表列|表头|选项|提示语|空态|错误提示/;
    var visual = /颜色|配色|圆角|间距|阴影|字号|字体大小|背景|边框|样式|视觉|动画|渐变|对齐|留白|描边|透明度|大小调整|加粗样式/;
    if (content.test(t))
        return false;
    if (visual.test(t))
        return true;
    // 含糊时按内容变更处理，避免文档落后
    return false;
}
/**
 * 演示模式：在对应 ## 章节追加一条点选同步说明（最小改动）。
 */
function demoSyncPrdSection(prd, scope, instruction, label) {
    var body = (prd || "").trim();
    var note = "- \u539F\u578B\u70B9\u9009\u540C\u6B65\uFF1A".concat(instruction).concat(label ? "\uFF08\u9009\u4E2D\u300C".concat(label, "\u300D\uFF09") : "");
    if (!body) {
        var title = scope && scope !== "（未命名）" ? scope : "核心流程页";
        return "# PRD\uFF08\u6F14\u793A\u540C\u6B65\uFF09\n\n## ".concat(title, "\n\n### \u5173\u952E\u4FE1\u606F\u4E0E\u64CD\u4F5C\n").concat(note, "\n");
    }
    if (scope && scope !== "（未命名）") {
        var re = new RegExp("(^##\\s+".concat(escapeRegExp(scope), "\\s*$)([\\s\\S]*?)(?=^##\\s+|$)"), "m");
        if (re.test(body)) {
            return body.replace(re, function (_all, heading, section) {
                if (/原型点选同步/.test(section) && section.includes(instruction)) {
                    return "".concat(heading).concat(section);
                }
                var trimmed = section.replace(/\s*$/, "");
                return "".concat(heading).concat(trimmed, "\n\n### \u539F\u578B\u70B9\u9009\u540C\u6B65\n").concat(note, "\n\n");
            });
        }
    }
    // 找不到对应章：附在文末
    return "".concat(body.replace(/\s*$/, ""), "\n\n## ").concat(scope || "未匹配章节", "\n\n### \u539F\u578B\u70B9\u9009\u540C\u6B65\n").concat(note, "\n");
}
function escapeRegExp(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
/**
 * 演示模式局部改原型：只返回选中片段的 prototype-patch（由服务端合并进现有原型）。
 */
function demoPatchPrototype(currentHtml, message, currentPrd) {
    var _a;
    if (currentPrd === void 0) { currentPrd = ""; }
    var parsed = parsePatchPrototypeMessage(message);
    var instruction = (parsed === null || parsed === void 0 ? void 0 : parsed.instruction) || "局部调整";
    var visualOnly = isVisualOnlyPatch(instruction);
    var html = (currentHtml || "")
        .replace(/^<artifact[^>]*>/i, "")
        .replace(/<\/artifact>\s*$/i, "")
        .trim();
    if (!html) {
        return "\u6F14\u793A\u6A21\u5F0F\uFF1A\u5C1A\u65E0\u539F\u578B\u53EF\u4FEE\u6539\u3002\u8BF7\u5148\u751F\u6210\u539F\u578B\u3002";
    }
    var note = escapeAttr(instruction.slice(0, 80));
    var snippet = ((_a = parsed === null || parsed === void 0 ? void 0 : parsed.outerHTML) === null || _a === void 0 ? void 0 : _a.replace(/…$/, "").trim()) || "";
    var patchFrag = "";
    var applied = false;
    if (snippet && html.includes(snippet)) {
        patchFrag = snippet.replace(/^(<[a-zA-Z][a-zA-Z0-9]*)\b/, "$1 data-pm-patched=\"1\" title=\"\u6F14\u793A\u5DF2\u6807\u8BB0\u4FEE\u6539\uFF1A".concat(note, "\""));
        applied = true;
    }
    else if (snippet) {
        var head = snippet.slice(0, Math.min(120, snippet.length));
        if (html.includes(head)) {
            patchFrag = snippet.replace(/^(<[a-zA-Z][a-zA-Z0-9]*)\b/, "$1 data-pm-patched=\"1\" title=\"\u6F14\u793A\u5DF2\u6807\u8BB0\u4FEE\u6539\uFF1A".concat(note, "\""));
            applied = Boolean(patchFrag) && patchFrag !== snippet;
            if (!applied && patchFrag)
                applied = true;
        }
    }
    if (!applied || !patchFrag) {
        return "\u6F14\u793A\u6A21\u5F0F\u672A\u80FD\u7CBE\u786E\u5B9A\u4F4D\u9009\u4E2D HTML\uFF0C\u70B9\u9009\u5916\u5185\u5BB9\u672A\u6539\u52A8\u3002\u8BF7\u91CD\u65B0\u70B9\u9009\u540E\u518D\u8BD5\u3002\u8BF7\u6C42\uFF1A".concat(escapeHtml(instruction));
    }
    var reply = "\u5DF2\u6309\u6F14\u793A\u6A21\u5F0F\u66F4\u65B0\u9009\u4E2D\u533A\u57DF\uFF08\u300C".concat(escapeHtml((parsed === null || parsed === void 0 ? void 0 : parsed.label) || "元素"), "\u300D\uFF09\uFF1A").concat(escapeHtml(instruction));
    var prdArtifact = "";
    if (!visualOnly) {
        var nextPrd = demoSyncPrdSection(currentPrd, (parsed === null || parsed === void 0 ? void 0 : parsed.scope) || "", instruction, (parsed === null || parsed === void 0 ? void 0 : parsed.label) || "");
        prdArtifact = "\n\n<artifact type=\"prd\">\n".concat(nextPrd, "\n</artifact>");
        reply += "。已同步更新 PRD（演示：在对应章节追加说明）。";
    }
    else {
        reply += "。仅视觉调整，PRD 未改。";
    }
    return "".concat(reply, "\n\n<artifact type=\"prototype-patch\">\n").concat(patchFrag, "\n</artifact>").concat(prdArtifact);
}
