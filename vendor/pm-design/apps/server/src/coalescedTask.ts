/** Serialize expensive work and merge queued requests. Requests arriving during a
 * run are covered by a trailing run, so its earlier snapshot cannot lose writes. */
export function coalescedTask<Input, Output>(run: (input: Input) => Promise<Output>) {
  type Waiter = {resolve: (value: Output) => void; reject: (error: unknown) => void};
  let pending: {input: Input; waiters: Waiter[]} | undefined;
  let running = false;
  async function drain() {
    while (pending) {
      const batch = pending;
      pending = undefined;
      try {
        const result = await run(batch.input);
        for (const waiter of batch.waiters) waiter.resolve(result);
      } catch (error) {
        for (const waiter of batch.waiters) waiter.reject(error);
      }
    }
    running = false;
  }
  return (input: Input): Promise<Output> => new Promise((resolve, reject) => {
    if (pending) { pending.input = input; pending.waiters.push({resolve, reject}); }
    else pending = {input, waiters: [{resolve, reject}]};
    if (!running) { running = true; queueMicrotask(() => { void drain(); }); }
  });
}
