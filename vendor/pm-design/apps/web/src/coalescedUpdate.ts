/** Bound expensive stream parsing to one update per interval. Always flush before
 * processing a terminal event; cancellation discards pending preview work. */
export function createCoalescedUpdate(update: () => void, intervalMs = 200) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let pending = false;
  let last = -Infinity;
  const flush = () => {
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
    if (!pending) return;
    pending = false;
    last = Date.now();
    update();
  };
  return {
    schedule() {
      pending = true;
      const remaining = intervalMs - (Date.now() - last);
      if (remaining <= 0) flush();
      else if (timer === undefined) timer = setTimeout(flush, remaining);
    },
    flush,
    cancel() {
      if (timer !== undefined) clearTimeout(timer);
      timer = undefined;
      pending = false;
    },
  };
}
