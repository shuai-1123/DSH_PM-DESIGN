/** Preview-only circuit breaker: recursive observer microtasks can prevent even
 * the first paint and timers from running. Limit deliveries within one task;
 * normal asynchronous updates get a fresh budget on the next timer turn. */
export const PROTOTYPE_OBSERVER_GUARD = `(() => {
  const NativeObserver = window.MutationObserver;
  if (!NativeObserver) return;
  window.MutationObserver = class extends NativeObserver {
    constructor(callback) {
      let deliveries = 0;
      let resetScheduled = false;
      super((records, observer) => {
        if (!resetScheduled) {
          resetScheduled = true;
          setTimeout(() => { deliveries = 0; resetScheduled = false; }, 0);
        }
        if (++deliveries > 100) {
          observer.disconnect();
          console.warn('PM Design: stopped a recursive prototype MutationObserver to keep the preview responsive.');
          return;
        }
        callback(records, observer);
      });
    }
  };
})();`;

export function injectPrototypeObserverGuard(html: string): string {
  const script = '<script data-pm-observer-guard>' + PROTOTYPE_OBSERVER_GUARD + '</script>';
  // Must run before any generated script, including scripts inside <head>.
  if (/<head\b[^>]*>/i.test(html)) return html.replace(/<head\b[^>]*>/i, '$&' + script);
  if (/<html\b[^>]*>/i.test(html)) return html.replace(/<html\b[^>]*>/i, '$&<head>' + script + '</head>');
  return script + html;
}
