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
exports.DYNAMIC_MARK_RUNTIME = exports.MARK_SURFACE_SELECTOR = void 0;
exports.setDynamicPrototypeMark = setDynamicPrototypeMark;
/** Source-backed page roots supported by both the picker and mark persistence. */
exports.MARK_SURFACE_SELECTOR = '.screen,[data-screen],.modal,.drawer,dialog[id],[role="dialog"],main[id],[data-scope-id][id],[data-scope][id],[data-pm-surface-kind][id]';
exports.DYNAMIC_MARK_RUNTIME = "(function(){\n  if(window.__pmDynamicMarksInstalled)return;\n  window.__pmDynamicMarksInstalled=true;\n  function apply(){\n    document.querySelectorAll('[data-pm-dynamic-marks]').forEach(function(root){\n      var rules;try{rules=JSON.parse(root.getAttribute('data-pm-dynamic-marks')||'[]');}catch(e){return;}\n      if(!Array.isArray(rules))return;\n      rules.forEach(function(rule){\n        var el=root;\n        for(var i=0;i<rule.path.length&&el;i++)el=el.children[rule.path[i]];\n        if(!el||el.tagName.toLowerCase()!==rule.tag)return;\n        var text=el.textContent||'', allowed=text===rule.text;\n        if(!allowed){\n          try{allowed=JSON.parse(root.getAttribute('data-pm-text-overrides')||'[]').some(function(edit){return JSON.stringify(edit.path)===JSON.stringify(rule.path)&&(text===edit.text||text===edit.originalText);});}catch(e){}\n        }\n        if(!allowed)return;\n        el.setAttribute('data-pm-mark','1');\n        el.setAttribute('data-pm-mark-id',rule.markId);\n      });\n    });\n  }\n  window.__pmApplyDynamicMarks=apply;\n  new MutationObserver(apply).observe(document.documentElement,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['data-pm-dynamic-marks','data-pm-text-overrides']});\n  apply();\n})();";
/** Persist metadata on the existing source ancestor; never freeze a rendered table. */
function setDynamicPrototypeMark(doc, target, marked, markId, surfaceId) {
    var _a;
    if (!target.path.length || target.path.length > 40 ||
        !target.path.every(function (i) { return Number.isInteger(i) && i >= 0 && i < 10000; }))
        return false;
    var root = Array.from(doc.querySelectorAll('[data-pm-node-id]')).find(function (el) {
        return el.getAttribute('data-pm-node-id') === target.nodeId;
    });
    if (!root || (surfaceId && ((_a = root.closest(exports.MARK_SURFACE_SELECTOR)) === null || _a === void 0 ? void 0 : _a.id) !== surfaceId))
        return false;
    var rules;
    try {
        rules = JSON.parse(root.getAttribute('data-pm-dynamic-marks') || '[]');
    }
    catch (_b) {
        return false;
    }
    if (!Array.isArray(rules))
        return false;
    rules = rules.filter(function (rule) { return JSON.stringify(rule.path) !== JSON.stringify(target.path); });
    if (marked)
        rules.push(__assign(__assign({}, target), { markId: markId }));
    if (rules.length)
        root.setAttribute('data-pm-dynamic-marks', JSON.stringify(rules));
    else
        root.removeAttribute('data-pm-dynamic-marks');
    if (marked && !doc.getElementById('pm-dynamic-mark-runtime')) {
        var script = doc.createElement('script');
        script.id = 'pm-dynamic-mark-runtime';
        script.textContent = exports.DYNAMIC_MARK_RUNTIME;
        doc.body.appendChild(script);
    }
    return true;
}
