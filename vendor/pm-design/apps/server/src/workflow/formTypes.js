"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.formatFormAnswers = formatFormAnswers;
/** 序列化成 Agent 可读的 [form answers — id] 文本（对齐 OD） */
function formatFormAnswers(formId, title, questions, answers) {
    var _a;
    var lines = ["[form answers \u2014 ".concat(formId, "]"), "\u8868\u5355\uFF1A".concat(title)];
    var _loop_1 = function (q) {
        var v = answers[q.id];
        var display = void 0;
        if (Array.isArray(v)) {
            display = v.length
                ? v
                    .map(function (value) {
                    var _a;
                    var opt = (_a = q.options) === null || _a === void 0 ? void 0 : _a.find(function (o) { return o.value === value || o.label === value; });
                    if (!opt)
                        return String(value);
                    return opt.value === opt.label
                        ? opt.label
                        : "".concat(opt.label, " [value: ").concat(opt.value, "]");
                })
                    .join(", ")
                : "(skipped)";
        }
        else if (typeof v === "boolean") {
            display = v ? "是" : "否";
        }
        else if (typeof v === "string" && v.trim()) {
            var opt = (_a = q.options) === null || _a === void 0 ? void 0 : _a.find(function (o) { return o.value === v || o.label === v; });
            display = opt
                ? opt.value === opt.label
                    ? opt.label
                    : "".concat(opt.label, " [value: ").concat(opt.value, "]")
                : v.trim();
        }
        else {
            display = "(skipped)";
        }
        lines.push("- ".concat(q.label, ": ").concat(display));
    };
    for (var _i = 0, questions_1 = questions; _i < questions_1.length; _i++) {
        var q = questions_1[_i];
        _loop_1(q);
    }
    return lines.join("\n");
}
