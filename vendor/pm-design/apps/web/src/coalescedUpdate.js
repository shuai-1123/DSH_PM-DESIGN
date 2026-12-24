"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createCoalescedUpdate = createCoalescedUpdate;
/** Bound expensive stream parsing to one update per interval. Always flush before
 * processing a terminal event; cancellation discards pending preview work. */
function createCoalescedUpdate(update, intervalMs) {
    if (intervalMs === void 0) { intervalMs = 200; }
    var timer;
    var pending = false;
    var last = -Infinity;
    var flush = function () {
        if (timer !== undefined)
            clearTimeout(timer);
        timer = undefined;
        if (!pending)
            return;
        pending = false;
        last = Date.now();
        update();
    };
    return {
        schedule: function () {
            pending = true;
            var remaining = intervalMs - (Date.now() - last);
            if (remaining <= 0)
                flush();
            else if (timer === undefined)
                timer = setTimeout(flush, remaining);
        },
        flush: flush,
        cancel: function () {
            if (timer !== undefined)
                clearTimeout(timer);
            timer = undefined;
            pending = false;
        },
    };
}
