"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.QUESTION_TYPE_LABELS = void 0;
exports.newQuestion = newQuestion;
exports.QUESTION_TYPE_LABELS = {
    radio: "单选",
    checkbox: "多选",
    select: "下拉",
    text: "单行文本",
    textarea: "多行文本",
    switch: "开关",
};
function newQuestion(type) {
    if (type === void 0) { type = "radio"; }
    var id = "q_".concat(Math.random().toString(36).slice(2, 8));
    var base = {
        id: id,
        label: "新问题",
        type: type,
        required: false,
    };
    if (type === "radio" || type === "checkbox" || type === "select") {
        base.options = [
            { label: "选项 A", value: "a" },
            { label: "选项 B", value: "b" },
        ];
        base.defaultValue = type === "checkbox" ? ["a"] : "a";
    }
    if (type === "switch")
        base.defaultValue = true;
    return base;
}
