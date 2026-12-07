import type { VerifiedOfflinePracticeAdapter } from './spokenPracticeController';

// This bridge is not used by a production screen. The caller must verify parent
// consent and foreground state before pressing, and the native module must
// independently check permissions, focus and an installed on-device model.
export type AndroidOfflinePracticeModule = {
  start(attemptId: string): Promise<unknown>;
  cancel(attemptId: string): void | Promise<void>;
};

const bootId = Math.random().toString(36).slice(2);
let sequence = 0;

export function createAndroidOfflinePracticeAdapter(
  native: AndroidOfflinePracticeModule | null,
): VerifiedOfflinePracticeAdapter {
  return {
    begin(signal, finish) {
      const id = bootId + '-' + (++sequence).toString(36);
      let closed = false;
      let pending = false;

      function close() {
        if (closed) return;
        closed = true;
        signal.removeEventListener('abort', close);
        if (pending && native) {
          try { void Promise.resolve(native.cancel(id)).catch(() => {}); } catch { /* native deadline is the backstop */ }
          pending = false;
        }
      }

      if (!signal.aborted) signal.addEventListener('abort', close, { once: true });
      // Always let the controller install its cancellation handle before
      // finishing, even on missing-module and immediate-error paths.
      void Promise.resolve().then(async () => {
        if (closed || signal.aborted) return;
        let result: unknown;
        if (native) {
          pending = true;
          try {
            result = await native.start(id);
            pending = false; // Native contract: resolve only after releasing the mic.
          } catch {
            // A bridge error does not prove native never started. Cancel below.
          }
        }
        if (closed || signal.aborted) return;
        close();
        finish(result === 'matched' ? 'matched' : 'use-taps');
      });
      return { cancel: close, dispose: close };
    },
  };
}
