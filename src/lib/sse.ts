type Listener = (data: string) => void;

class SSEEmitter {
  private listeners: Set<Listener> = new Set();

  subscribe(listener: Listener) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  broadcast(event: Record<string, unknown>) {
    const data = JSON.stringify(event);
    for (const listener of this.listeners) {
      try {
        listener(data);
      } catch {
        this.listeners.delete(listener);
      }
    }
  }
}

// Singleton — survives across API route invocations in the same process
const globalForSSE = globalThis as unknown as { __sseEmitter?: SSEEmitter };
export const sseEmitter = globalForSSE.__sseEmitter ?? new SSEEmitter();
globalForSSE.__sseEmitter = sseEmitter;
