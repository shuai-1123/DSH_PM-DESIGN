"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CodexConnectionTracker = void 0;
/** Read lifecycle markers only; never forward raw stderr, prompts or credentials. */
var CodexConnectionTracker = /** @class */ (function () {
    function CodexConnectionTracker() {
        this.stdout = '';
        this.stderr = '';
        this.state = 'preparing';
    }
    CodexConnectionTracker.prototype.feed = function (chunk, stream) {
        var _a;
        this[stream] += chunk;
        var lines = this[stream].split(/\r?\n/);
        this[stream] = lines.pop() || '';
        var events = [];
        for (var _i = 0, lines_1 = lines; _i < lines_1.length; _i++) {
            var line = lines_1[_i];
            var message = line;
            var response = false;
            if (stream === 'stdout') {
                try {
                    var e = JSON.parse(line);
                    message = e.type === 'error' ? String(e.message || '') : '';
                    response = (/^item\.(started|updated|completed)$/.test(e.type) && ((_a = e.item) === null || _a === void 0 ? void 0 : _a.type) !== 'error') || e.type === 'turn.completed';
                }
                catch (_b) {
                    response = /^(thinking|codex|exec)\s*$/.test(line.trim());
                }
            }
            if (/Reconnecting\.\.\.|stream disconnected - retrying sampling request/i.test(message)) {
                if (this.state !== 'reconnecting')
                    events.push({ type: 'connection', state: 'reconnecting' });
                this.state = 'reconnecting';
            }
            else if (response && this.state !== 'connected') {
                events.push({ type: 'connection', state: this.state === 'reconnecting' ? 'recovered' : 'connected' });
                this.state = 'connected';
            }
        }
        this[stream] = this[stream].slice(-4096);
        return events;
    };
    return CodexConnectionTracker;
}());
exports.CodexConnectionTracker = CodexConnectionTracker;
