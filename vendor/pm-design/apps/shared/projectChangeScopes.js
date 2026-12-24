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
exports.newScopeChoiceId = void 0;
exports.projectNewScopeTitles = projectNewScopeTitles;
function projectNewScopeTitles(value) {
    if (typeof value !== "string")
        return [];
    return __spreadArray([], new Set(value.split(/[\n,，;；、]+/).map(function (s) { return s.trim(); }).filter(function (s) { return s && !/^\((?:skipped|none)\)$/i.test(s); })), true).slice(0, 20);
}
var newScopeChoiceId = function (title) { return "pending-new:".concat(encodeURIComponent(title)); };
exports.newScopeChoiceId = newScopeChoiceId;
