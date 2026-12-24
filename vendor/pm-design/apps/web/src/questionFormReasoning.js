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
exports.withReasoningMode = withReasoningMode;
var reasoningModes_1 = require("../../shared/reasoningModes");
function withReasoningMode(form, agent) {
    if (form.id !== 'change_scope')
        return form;
    var questions = form.questions.filter(function (q) { return q.id !== 'reasoningMode'; });
    if ((0, reasoningModes_1.supportsReasoningMode)(agent)) {
        var field = form.questions.find(function (q) { return q.id === 'reasoningMode'; }) || { id: 'reasoningMode', label: '推理模式', type: 'radio', defaultValue: 'light', options: [{ label: '轻量', value: 'light' }, { label: '全量', value: 'full' }] };
        var index = questions.findIndex(function (q) { return q.id === 'generationMode'; });
        questions.splice(index < 0 ? questions.length : index + 1, 0, field);
    }
    return __assign(__assign({}, form), { questions: questions });
}
