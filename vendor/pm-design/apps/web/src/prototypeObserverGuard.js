"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PROTOTYPE_OBSERVER_GUARD = void 0;
exports.injectPrototypeObserverGuard = injectPrototypeObserverGuard;
/** Preview-only circuit breaker: recursive observer microtasks can prevent even
 * the first paint and timers from running. Limit deliveries within one task;
 * normal asynchronous updates get a fresh budget on the next timer turn. */
exports.PROTOTYPE_OBSERVER_GUARD = "(() => {\n  const NativeObserver = window.MutationObserver;\n  if (!NativeObserver) return;\n  window.MutationObserver = class extends NativeObserver {\n    constructor(callback) {\n      let deliveries = 0;\n      let resetScheduled = false;\n      super((records, observer) => {\n        if (!resetScheduled) {\n          resetScheduled = true;\n          setTimeout(() => { deliveries = 0; resetScheduled = false; }, 0);\n        }\n        if (++deliveries > 100) {\n          observer.disconnect();\n          console.warn('PM Design: stopped a recursive prototype MutationObserver to keep the preview responsive.');\n          return;\n        }\n        callback(records, observer);\n      });\n    }\n  };\n})();";
function injectPrototypeObserverGuard(html) {
    var script = '<script data-pm-observer-guard>' + exports.PROTOTYPE_OBSERVER_GUARD + '</script>';
    // Must run before any generated script, including scripts inside <head>.
    if (/<head\b[^>]*>/i.test(html))
        return html.replace(/<head\b[^>]*>/i, '$&' + script);
    if (/<html\b[^>]*>/i.test(html))
        return html.replace(/<html\b[^>]*>/i, '$&<head>' + script + '</head>');
    return script + html;
}
