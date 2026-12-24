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
exports.createStreamEventBuffer = createStreamEventBuffer;
/** Coalesce adjacent text before persistence and SSE delivery. Control events are
 * barriers: text is always durable and delivered before reset/save/end. */
function createStreamEventBuffer(emit, intervalMs, maxChars) {
    if (intervalMs === void 0) { intervalMs = 100; }
    if (maxChars === void 0) { maxChars = 4096; }
    var pending;
    var chunks = [];
    var size = 0;
    var timer;
    var cancel = function () {
        if (timer)
            clearTimeout(timer);
        timer = undefined;
        pending = undefined;
        chunks = [];
        size = 0;
    };
    var flush = function () {
        var event = pending ? __assign(__assign({}, pending), { text: chunks.join("") }) : undefined;
        cancel();
        if (event)
            emit(event);
    };
    return {
        push: function (event) {
            if (event.type !== "delta" && event.type !== "thinking") {
                flush();
                emit(event);
                return;
            }
            if (pending && pending.type !== event.type)
                flush();
            var text = String(event.text || "");
            if (!text)
                return;
            pending || (pending = event);
            chunks.push(text);
            size += text.length;
            if (size >= maxChars)
                flush();
            else
                timer || (timer = setTimeout(flush, intervalMs));
        },
        flush: flush,
        cancel: cancel,
    };
}
