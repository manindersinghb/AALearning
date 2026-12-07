import { initialPractice, reducePractice } from './spokenPractice';
import type { Action, Attempt, Context, Outcome, Practice } from './spokenPractice';

export interface OfflinePracticeSession {
  cancel(): void;
  dispose(): void;
}

/** Platform implementations must independently prove on-device readiness before starting.
 * The adapter receives no learner identity and emits no audio, transcript, or score.
 * Honor abort while starting even before a session handle is available.
 */
export interface VerifiedOfflinePracticeAdapter {
  begin(signal: AbortSignal, finish: (result: Outcome) => void): OfflinePracticeSession | Promise<OfflinePracticeSession>;
}

type Run = {
  attempt: Attempt;
  abort: AbortController;
  timer?: ReturnType<typeof setTimeout>;
  session?: OfflinePracticeSession;
};

const listenLimitMs = 5000;

function release(session: OfflinePracticeSession) {
  try { session.cancel(); } catch { /* still dispose */ }
  try { session.dispose(); } catch { /* cleanup is best effort */ }
}

export function createSpokenPracticeController(
  adapter: VerifiedOfflinePracticeAdapter,
  initialContext: Context,
  onChange?: (state: Practice) => void,
) {
  let state = initialPractice;
  let context = { ...initialContext };
  let active: Run | undefined;
  let acquiring: Run | undefined;
  let disposed = false;

  function transition(action: Action) {
    const next = reducePractice(state, action);
    if (next === state) return;
    state = next;
    if (next.step !== 'listening' && active) {
      const run = active;
      active = undefined; // Reject callbacks even when cancellation calls back synchronously.
      if (run.timer !== undefined) clearTimeout(run.timer);
      run.abort.abort();
      if (run.session) release(run.session);
    }
    if (!disposed) onChange?.(state);
  }

  function settleAcquisition(run: Run, session?: OfflinePracticeSession) {
    if (acquiring === run) acquiring = undefined;
    if (active !== run || disposed) {
      if (session) release(session);
      return;
    }
    if (!session) {
      transition({ type: 'result', attempt: run.attempt, context, result: 'use-taps' });
      return;
    }
    run.session = session;
  }

  return {
    getState: () => state,
    press() {
      if (disposed || active || acquiring) return;
      const action = { type: 'press', context } as const;
      const next = reducePractice(state, action);
      if (next.step !== 'listening') {
        transition(action);
        return;
      }
      const run: Run = { attempt: next.attempt, abort: new AbortController() };
      active = acquiring = run;
      run.timer = setTimeout(() => {
        if (active === run) transition({ type: 'timeout', attempt: run.attempt });
      }, listenLimitMs);
      transition(action);
      if (active !== run) {
        settleAcquisition(run);
        return;
      }

      try {
        const handle = adapter.begin(run.abort.signal, result => {
          // Do not accept results until an active, cancellable handle is installed.
          if (active !== run || !run.session || disposed) return;
          transition({ type: 'result', attempt: run.attempt, context, result });
        });
        // Install direct handles synchronously after begin returns; await pending handles.
        if ('then' in handle) {
          void Promise.resolve(handle).then(
            session => settleAcquisition(run, session),
            () => settleAcquisition(run),
          );
        } else {
          settleAcquisition(run, handle);
        }
      } catch {
        settleAcquisition(run);
      }
    },
    updateContext(next: Context) {
      if (disposed) return;
      const unchanged = context.learner === next.learner && context.consent === next.consent
        && context.foreground === next.foreground && context.readiness === next.readiness;
      if (unchanged) return;
      context = { ...next };
      transition({ type: 'context', context });
    },
    stop() {
      if (!disposed) transition({ type: 'dismiss' });
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      transition({ type: 'dismiss' });
    },
  };
}
