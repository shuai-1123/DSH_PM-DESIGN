/** Coalesce adjacent text before persistence and SSE delivery. Control events are
 * barriers: text is always durable and delivered before reset/save/end. */
export function createStreamEventBuffer(
  emit: (event: Record<string, unknown>) => void,
  intervalMs = 100,
  maxChars = 4096,
) {
  let pending: Record<string, unknown> | undefined;
  let chunks: string[] = [];
  let size = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const cancel = () => {
    if (timer) clearTimeout(timer);
    timer = undefined;
    pending = undefined;
    chunks = [];
    size = 0;
  };
  const flush = () => {
    const event = pending ? { ...pending, text: chunks.join("") } : undefined;
    cancel();
    if (event) emit(event);
  };
  return {
    push(event: Record<string, unknown>) {
      if (event.type !== "delta" && event.type !== "thinking") {
        flush();
        emit(event);
        return;
      }
      if (pending && pending.type !== event.type) flush();
      const text = String(event.text || "");
      if (!text) return;
      pending ||= event;
      chunks.push(text);
      size += text.length;
      if (size >= maxChars) flush();
      else timer ||= setTimeout(flush, intervalMs);
    },
    flush,
    cancel,
  };
}
