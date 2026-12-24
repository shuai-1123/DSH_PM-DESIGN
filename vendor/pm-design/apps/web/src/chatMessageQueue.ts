export type QueuedMessage<T> = { id: string; text: string; context: T };
export type MessageQueueState<T> = { items: QueuedMessage<T>[]; paused: boolean; resume: QueuedMessage<T> | null; active?: QueuedMessage<T> | null; awaitingConfirmation?: boolean };

/** Pause only has meaning when there is queued work or an explicitly suspended request. */
function normalizeQueueState<T>(state: MessageQueueState<T>): MessageQueueState<T> {
  return state.paused && !state.items.length && !state.resume ? { ...state, paused: false } : state;
}

/** A suspended request waits for an explicit resume and does not block a new turn. */
export function shouldQueueComposerSubmission<T>(
  state: MessageQueueState<T>,
  runtime: { busy: boolean; cancelling: boolean; sending: boolean },
) {
  if (runtime.busy || runtime.cancelling || runtime.sending) return true;
  if (state.resume) return false;
  return state.items.length > 0;
}
/** Pending messages survive navigation/refresh in this browser tab, isolated by account and conversation. */
export function createMessageQueues<T>() {
  const states = new Map<string, MessageQueueState<T>>();
  const listeners = new Set<() => void>();
  const get = (key: string): MessageQueueState<T> => {
    if (!states.has(key)) {
      let state: MessageQueueState<T> = { items: [], paused: false, resume: null };
      try { const saved = JSON.parse(sessionStorage.getItem('pm-chat-queue:' + key) || 'null');
        if (saved && Array.isArray(saved.items)) state = { items: saved.items, paused: Boolean(saved.paused), resume: saved.resume || null, active: saved.active || null, awaitingConfirmation: Boolean(saved.awaitingConfirmation) };
      } catch { /* unavailable storage */ }
      states.set(key, normalizeQueueState(state));
    }
    return states.get(key)!;
  };
  const update = (key: string, change: (state: MessageQueueState<T>) => MessageQueueState<T>) => {
    const next = normalizeQueueState(change(get(key))); states.set(key, next);
    try { sessionStorage.setItem('pm-chat-queue:' + key, JSON.stringify(next)); } catch { /* keep in memory */ }
    for (const listener of listeners) listener();
  };
  return { get, update, subscribe(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; },
    enqueue(key: string, message: QueuedMessage<T>) { update(key, s => ({ ...s, items: [...s.items, message] })); },
    edit(key: string, id: string, text: string) { update(key,s=>({...s,items:s.items.map(m=>m.id===id?{...m,text}:m)})); },
    remove(key: string, id: string) { update(key,s=>({...s,items:s.items.filter(m=>m.id!==id)})); },
    takeImmediate(key: string, id: string) {
      const item = get(key).items.find(m => m.id === id);
      if (!item?.text.trim()) return null;
      update(key,s=>({...s,items:s.items.filter(m=>m.id!==id),paused:false,resume:null,awaitingConfirmation:false}));
      return item;
    },
    move(key: string, id: string, offset: number) { update(key,s=>{const items=[...s.items],i=items.findIndex(m=>m.id===id),j=i+offset;if(i<0||j<0||j>=items.length)return s;[items[i],items[j]]=[items[j],items[i]];return {...s,items};}); },
    take(key: string) { const s=get(key);if(s.paused||s.awaitingConfirmation||!s.items[0]?.text.trim())return null;const item=s.items[0];update(key,s=>({...s,items:s.items.slice(1)}));return item; },
  };
}
