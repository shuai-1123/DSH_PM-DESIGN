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
exports.nextChatThreadTitle = nextChatThreadTitle;
/** Continue the selected conversation's number; avoid reusing a title in the project. */
function nextChatThreadTitle(currentTitle, scopeTitle, existingTitles) {
    var numberOf = function (title) {
        var match = title.trim().match(/^对话\s*(\d+)(?:\s*[-－—]|$)/);
        var value = match ? Number(match[1]) : 0;
        return Number.isSafeInteger(value) && value > 0 ? value : 0;
    };
    var current = numberOf(currentTitle);
    var number = (current || Math.max.apply(Math, __spreadArray([0], existingTitles.map(numberOf), false))) + 1;
    var suffix = scopeTitle.trim() ? "-".concat(scopeTitle.trim()) : '';
    var used = new Set(existingTitles.map(function (title) { return title.trim(); }));
    while (used.has("\u5BF9\u8BDD".concat(number).concat(suffix)))
        number++;
    return "\u5BF9\u8BDD".concat(number).concat(suffix);
}
